import React, { useState, useEffect, useCallback } from 'react';
import { Radio, Undo2, History, RotateCcw, X, Trophy, Download, PlusCircle, Share2, Check, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { supabase } from './supabaseClient';

export default function Scoreboard({ onNav, currentRole = 'organizer' }) {
  const [matchStatus, setMatchStatus] = useState('live');
  const [teamNameA, setTeamNameA] = useState('Pigilam CC');
  const [teamNameB, setTeamNameB] = useState('Opponent XI');
  
  const [battingTeam, setBattingTeam] = useState('A');
  const [currentInnings, setCurrentInnings] = useState(1);
  const [maxOvers, setMaxOvers] = useState(20);
  const [target, setTarget] = useState(null);
  const [matchVenue, setMatchVenue] = useState('');

  const [scoreA, setScoreA] = useState({ runs: 0, wickets: 0, balls: 0 });
  const [scoreB, setScoreB] = useState({ runs: 0, wickets: 0, balls: 0 });

  const [players, setPlayers] = useState([]);
  const [striker, setStriker] = useState({ id: 'guest-1', name: 'Batter 1', runs: 0, balls: 0, isStriker: true, isGuest: true });
  const [nonStriker, setNonStriker] = useState({ id: 'guest-2', name: 'Batter 2', runs: 0, balls: 0, isStriker: false, isGuest: true });
  const [bowler, setBowler] = useState({ id: 'guest-3', name: 'Bowler 1', overs: 0, balls: 0, runs: 0, wickets: 0, wides: 0, isGuest: true });

  const [ballHistory, setBallHistory] = useState([]);
  const [history, setHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  const [viewInnings, setViewInnings] = useState(1);
  const [liveMatchId, setLiveMatchId] = useState(null);

  // Free Hit state
  const [isFreeHit, setIsFreeHit] = useState(false);

  // Wicket Modal state
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState('Bowled');
  const [fielderName, setFielderName] = useState('');

  // PDF generation state
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Milestone Alert & Share Link states
  const [milestoneAlert, setMilestoneAlert] = useState(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const isPublicLiveView =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('live') === 'true';

  const isOrganizer = currentRole === 'organizer' && !isPublicLiveView;

  // Auto-hide milestone alert after 6 seconds
  useEffect(() => {
    if (!milestoneAlert) return;
    const timer = setTimeout(() => {
      setMilestoneAlert(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [milestoneAlert]);

  const handleShareLiveLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?live=true`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = shareUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy live link:', err);
    }
  };

  // Automatic Match Result Calculation
  const getMatchResult = () => {
    if (currentInnings !== 2 || target === null) return null;

    const chasingTeam = battingTeam === 'A' ? 'A' : 'B';
    const defendingTeam = chasingTeam === 'A' ? 'B' : 'A';
    const chasingScore = chasingTeam === 'A' ? scoreA : scoreB;
    const defendingScore = defendingTeam === 'A' ? scoreA : scoreB;
    const chasingName = chasingTeam === 'A' ? teamNameA : teamNameB;
    const defendingName = defendingTeam === 'A' ? teamNameA : teamNameB;
    const totalBallsAllowed = maxOvers * 6;

    // Chasing team reached or surpassed target
    if (chasingScore.runs >= target) {
      const wicketsLeft = Math.max(0, 10 - chasingScore.wickets);
      return {
        isFinished: true,
        isTie: false,
        winner: chasingName,
        message: `${chasingName} WON THE MATCH by ${wicketsLeft} wicket${wicketsLeft !== 1 ? 's' : ''}!`,
      };
    }

    // Innings ended (overs finished or all out)
    const isInningsComplete = chasingScore.balls >= totalBallsAllowed || chasingScore.wickets >= 10;
    if (isInningsComplete) {
      if (chasingScore.runs === defendingScore.runs) {
        return {
          isFinished: true,
          isTie: true,
          winner: null,
          message: 'MATCH TIED!',
        };
      }
      const runsMargin = defendingScore.runs - chasingScore.runs;
      return {
        isFinished: true,
        isTie: false,
        winner: defendingName,
        message: `${defendingName} WON THE MATCH by ${runsMargin} run${runsMargin !== 1 ? 's' : ''}!`,
      };
    }

    return null;
  };

  const matchResult = getMatchResult();
  const isMatchFinished = Boolean(matchResult?.isFinished);

  // Download Full Match (1st & 2nd Innings combined) as a single PDF
  const downloadHistoryPDF = async () => {
    if (ballHistory.length === 0 || generatingPdf) return;
    setGeneratingPdf(true);

    // Wait briefly so the off-screen combined report renders completely
    setTimeout(async () => {
      const input = document.getElementById('full-match-pdf-export');
      if (!input) {
        setGeneratingPdf(false);
        return;
      }

      try {
        const canvas = await html2canvas(input, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

        let heightLeft = pdfHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
          position = heightLeft - pdfHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
          heightLeft -= pageHeight;
        }

        const fileName = `${teamNameA}-vs-${teamNameB}-full-match.pdf`.replace(/\s+/g, '-');
        pdf.save(fileName);
      } catch (err) {
        console.error('Error generating PDF:', err);
      } finally {
        setGeneratingPdf(false);
      }
    }, 100);
  };

  const applyBallHistoryState = useCallback((historyArray) => {
    const safeHistory = Array.isArray(historyArray) ? historyArray : [];
    setBallHistory(safeHistory);

    let rA = 0, wA = 0, bA = 0;
    let rB = 0, wB = 0, bB = 0;
    let hasInnings2 = false;

    safeHistory.forEach((ball) => {
      const isPenaltyExtra = ball.isWide || ball.isNoBall;
      const addRuns = (ball.runs || 0) + (isPenaltyExtra ? 1 : 0);
      const addWkt = ball.isWicket ? 1 : 0;
      const addBall = isPenaltyExtra ? 0 : 1;

      if (ball.innings === 1) {
        rA += addRuns; wA += addWkt; bA += addBall;
      } else {
        hasInnings2 = true;
        rB += addRuns; wB += addWkt; bB += addBall;
      }
    });

    setScoreA({ runs: rA, wickets: Math.min(wA, 10), balls: bA });
    setScoreB({ runs: rB, wickets: Math.min(wB, 10), balls: bB });

    if (hasInnings2) {
      setCurrentInnings(2);
      setBattingTeam('B');
      setTarget(rA + 1);
    } else {
      setCurrentInnings(1);
      setBattingTeam('A');
      setTarget(null);
    }

    const lastBall = safeHistory[safeHistory.length - 1];
    setIsFreeHit(Boolean(lastBall && lastBall.isNoBall));
  }, []);

  useEffect(() => {
    async function fetchInitialData() {
      const { data: playersData, error: playersErr } = await supabase.from('players').select('id, name');
      if (playersData && !playersErr) {
        setPlayers(playersData);
        if (playersData.length > 0) {
          setStriker(prev => ({ ...prev, id: playersData[0].id, name: playersData[0].name, isGuest: false }));
          if (playersData.length > 1) {
            setNonStriker(prev => ({ ...prev, id: playersData[1].id, name: playersData[1].name, isGuest: false }));
          }
          if (playersData.length > 2) {
            setBowler(prev => ({ ...prev, id: playersData[2].id, name: playersData[2].name, isGuest: false }));
          }
        }
      }

      try {
        const { data: matchData, error: matchErr } = await supabase
          .from('matches')
          .select('*')
          .neq('status', 'cancelled')
          .neq('status', 'scheduled')
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!matchErr && matchData) {
          if (matchData.team_a) setTeamNameA(matchData.team_a);
          if (matchData.team_b) setTeamNameB(matchData.team_b);
          if (matchData.overs) setMaxOvers(matchData.overs);
          if (matchData.status) setMatchStatus(matchData.status);
          if (matchData.venue) setMatchVenue(matchData.venue);
        }

        const { data: liveData, error: liveErr } = await supabase
          .from('live_scores')
          .select('*')
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (liveErr) return;

        if (liveData) {
          const isDifferentMatch = matchData && liveData.match_id && liveData.match_id !== matchData.id;
          const isOlderScore = matchData && liveData.updated_at && matchData.created_at && new Date(liveData.updated_at) < new Date(matchData.created_at);

          if (isDifferentMatch || isOlderScore) {
            await supabase
              .from('live_scores')
              .update({ ball_history: [] })
              .eq('id', liveData.id);
            setLiveMatchId(liveData.id);
            applyBallHistoryState([]);
            setViewInnings(1);
          } else {
            setLiveMatchId(liveData.id);
            if (Array.isArray(liveData.ball_history)) {
              applyBallHistoryState(liveData.ball_history);
              const hasInnings2 = liveData.ball_history.some(b => b.innings === 2);
              setViewInnings(hasInnings2 ? 2 : 1);
            }
          }
        }
      } catch (err) {
        console.error('Error loading latest match/live_scores:', err.message);
      }
    }

    fetchInitialData();
  }, [applyBallHistoryState]);

  useEffect(() => {
    const channel = supabase
      .channel('live-scores-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'live_scores' },
        (payload) => {
          const updatedRow = payload.new;
          if (!updatedRow) return;

          if (updatedRow.id) setLiveMatchId(updatedRow.id);
          if (Array.isArray(updatedRow.ball_history)) {
            applyBallHistoryState(updatedRow.ball_history);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [applyBallHistoryState]);

  const saveBallHistoryToDB = async (updatedBallHistory) => {
    try {
      setSaving(true);
      if (liveMatchId) {
        await supabase
          .from('live_scores')
          .update({ ball_history: updatedBallHistory })
          .eq('id', liveMatchId);
      } else {
        const { data } = await supabase
          .from('live_scores')
          .insert([{ ball_history: updatedBallHistory }])
          .select()
          .single();
        if (data) setLiveMatchId(data.id);
      }
    } catch (err) {
      console.error('Error saving ball_history:', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStartNextMatch = async () => {
    try {
      if (liveMatchId) {
        await supabase
          .from('live_scores')
          .update({ ball_history: [] })
          .eq('id', liveMatchId);
      }
    } catch (err) {
      console.error('Error clearing live score for next match:', err.message);
    }
    applyBallHistoryState([]);
    setHistory([]);
    setViewInnings(1);
    setMilestoneAlert(null);
    onNav('new-match');
  };

  const handlePlayerChange = (e, targetType) => {
    if (!isOrganizer) return;
    const val = e.target.value;

    if (val === 'guest') {
      const guestObj = { id: `guest-${Date.now()}`, name: '', isGuest: true };
      if (targetType === 'striker') setStriker(prev => ({ ...prev, ...guestObj }));
      if (targetType === 'nonStriker') setNonStriker(prev => ({ ...prev, ...guestObj }));
      if (targetType === 'bowler') setBowler(prev => ({ ...prev, ...guestObj }));
      return;
    }

    const selectedPlayer = players.find(p => String(p.id) === String(val));
    if (selectedPlayer) {
      if (targetType === 'striker') setStriker(prev => ({ ...prev, id: selectedPlayer.id, name: selectedPlayer.name, isGuest: false }));
      if (targetType === 'nonStriker') setNonStriker(prev => ({ ...prev, id: selectedPlayer.id, name: selectedPlayer.name, isGuest: false }));
      if (targetType === 'bowler') setBowler(prev => ({ ...prev, id: selectedPlayer.id, name: selectedPlayer.name, isGuest: false }));
    }
  };

  const syncPlayerStatsToDB = async (playerId, isGuest, updates) => {
    if (isGuest || !playerId || String(playerId).startsWith('guest-')) return;

    try {
      setSaving(true);
      const { data: existing, error: fetchError } = await supabase
        .from('player_stats')
        .select('*')
        .eq('player_id', playerId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existing) {
        await supabase
          .from('player_stats')
          .update({
            runs: Math.max(0, existing.runs + (updates.runs || 0)),
            balls_faced: Math.max(0, existing.balls_faced + (updates.balls_faced || 0)),
            wickets: Math.max(0, existing.wickets + (updates.wickets || 0)),
            balls_bowled: Math.max(0, existing.balls_bowled + (updates.balls_bowled || 0)),
            wides: Math.max(0, existing.wides + (updates.wides || 0)),
          })
          .eq('player_id', playerId);
      } else {
        await supabase.from('player_stats').insert([
          {
            player_id: playerId,
            matches: 1,
            runs: Math.max(0, updates.runs || 0),
            balls_faced: Math.max(0, updates.balls_faced || 0),
            wickets: Math.max(0, updates.wickets || 0),
            balls_bowled: Math.max(0, updates.balls_bowled || 0),
            wides: Math.max(0, updates.wides || 0),
          },
        ]);
      }
    } catch (err) {
      console.error('Error syncing stats:', err.message);
    } finally {
      setSaving(false);
    }
  };

  const pushToHistory = (dbRollbacks = []) => {
    setHistory(prev => [
      ...prev,
      {
        scoreA: { ...scoreA },
        scoreB: { ...scoreB },
        striker: { ...striker },
        nonStriker: { ...nonStriker },
        bowler: { ...bowler },
        battingTeam,
        currentInnings,
        target,
        isFreeHit,
        ballHistory: [...ballHistory],
        dbRollbacks,
      }
    ]);
  };

  const handleBall = async (
    runs,
    isWide = false,
    isNoBall = false,
    isWicket = false,
    isBye = false,
    isLegBye = false,
    wicketMeta = null
  ) => {
    if (!isOrganizer || isMatchFinished) return;

    const isPenaltyExtra = isWide || isNoBall;
    const isLegalBall = !isPenaltyExtra;
    const batterRunsToAdd = (isBye || isLegBye) ? 0 : runs;
    const wasFreeHit = isFreeHit;

    const nextFreeHit = isNoBall ? true : (isWide ? isFreeHit : false);
    setIsFreeHit(nextFreeHit);

    const dbRollbacks = [
      {
        playerId: bowler.id,
        isGuest: bowler.isGuest,
        updates: {
          wickets: isWicket ? -1 : 0,
          balls_bowled: isLegalBall ? -1 : 0,
          wides: isWide ? -1 : 0,
        },
      },
    ];

    if (!isPenaltyExtra) {
      dbRollbacks.push({
        playerId: striker.id,
        isGuest: striker.isGuest,
        updates: {
          runs: -batterRunsToAdd,
          balls_faced: -1,
        },
      });
    }

    pushToHistory(dbRollbacks);

    const currentScore = battingTeam === 'A' ? scoreA : scoreB;
    const nextScore = {
      runs: currentScore.runs + runs + (isPenaltyExtra ? 1 : 0),
      wickets: isWicket ? Math.min(currentScore.wickets + 1, 10) : currentScore.wickets,
      balls: currentScore.balls + (isLegalBall ? 1 : 0),
    };

    if (battingTeam === 'A') setScoreA(nextScore);
    else setScoreB(nextScore);

    const prevBatterRuns = striker.runs;
    const updatedStriker = isPenaltyExtra
      ? { ...striker }
      : { ...striker, runs: striker.runs + batterRunsToAdd, balls: striker.balls + 1 };

    // Check Batting Milestones (50 / 100)
    if (!isPenaltyExtra && batterRunsToAdd > 0) {
      const batterDisplayName = striker.name || 'Batter';
      if (prevBatterRuns < 100 && updatedStriker.runs >= 100) {
        setMilestoneAlert({
          title: `💯 CENTURY! ${batterDisplayName}`,
          subtitle: `Reached ${updatedStriker.runs} runs off ${updatedStriker.balls} balls!`,
        });
      } else if (prevBatterRuns < 50 && updatedStriker.runs >= 50) {
        setMilestoneAlert({
          title: `🔥 HALF-CENTURY! ${batterDisplayName}`,
          subtitle: `Reached ${updatedStriker.runs} runs off ${updatedStriker.balls} balls!`,
        });
      }
    }

    const isOverEnd = isLegalBall && nextScore.balls > 0 && nextScore.balls % 6 === 0;
    const isOddRun = isLegalBall && runs % 2 !== 0;

    let nextStriker = updatedStriker;
    let nextNonStriker = { ...nonStriker };

    if (isWicket) {
      nextStriker = { id: `guest-${Date.now()}`, name: 'New Batter', runs: 0, balls: 0, isStriker: true, isGuest: true };
    } else if (isOverEnd && isOddRun) {
      nextStriker = updatedStriker;
    } else if (isOverEnd || isOddRun) {
      nextStriker = { ...nextNonStriker, isStriker: true };
      nextNonStriker = { ...updatedStriker, isStriker: false };
    }

    setStriker(nextStriker);
    setNonStriker(nextNonStriker);

    const currentBowlerName = bowler.name || 'Guest Bowler';

    if (isOverEnd) {
      setBowler(prev => ({
        ...prev,
        id: `guest-${Date.now()}`,
        name: 'New Bowler',
        overs: 0,
        balls: 0,
        runs: 0,
        wickets: 0,
        wides: 0,
        isGuest: true,
      }));
    } else {
      setBowler(prev => {
        let newBalls = prev.balls;
        let newOvers = prev.overs;

        if (isLegalBall) {
          newBalls += 1;
          if (newBalls === 6) {
            newOvers += 1;
            newBalls = 0;
          }
        }
        const bowlerRunsToAdd = (isBye || isLegBye) ? 0 : runs + (isPenaltyExtra ? 1 : 0);
        return {
          ...prev,
          balls: newBalls,
          overs: newOvers,
          runs: prev.runs + bowlerRunsToAdd,
          wickets: prev.wickets + (isWicket ? 1 : 0),
          wides: prev.wides + (isWide ? 1 : 0),
        };
      });
    }

    const currentOverNumber = Math.floor(currentScore.balls / 6) + 1;
    const ballInOver = isPenaltyExtra ? (currentScore.balls % 6) : (currentScore.balls % 6) + 1;
    
    const newBallEntry = {
      id: Date.now(),
      innings: currentInnings,
      over: currentOverNumber,
      ball: ballInOver,
      runs,
      isWide,
      isNoBall,
      isWicket,
      isBye,
      isLegBye,
      isFreeHit: wasFreeHit,
      wicketType: isWicket ? (wicketMeta?.wicketType || 'Out') : null,
      fielder: isWicket ? (wicketMeta?.fielder || '') : '',
      batter: striker.name || 'Guest Batter',
      bowler: currentBowlerName,
      batterIsGuest: striker.isGuest,
      bowlerIsGuest: bowler.isGuest,
    };

    const updatedBallHistory = [...ballHistory, newBallEntry];
    setBallHistory(updatedBallHistory);

    // Check Bowling Hat-trick (3 consecutive legal balls with bowler wickets)
    if (isWicket && wicketMeta?.wicketType !== 'Run Out') {
      const bowlerLegalBalls = updatedBallHistory.filter(
        b => b.innings === currentInnings && b.bowler === currentBowlerName && !b.isWide && !b.isNoBall
      );
      if (bowlerLegalBalls.length >= 3) {
        const lastThree = bowlerLegalBalls.slice(-3);
        const isHatTrick = lastThree.every(b => b.isWicket && b.wicketType !== 'Run Out');
        if (isHatTrick) {
          setMilestoneAlert({
            title: `🎩 HAT-TRICK! ${currentBowlerName}`,
            subtitle: '3 wickets in 3 consecutive deliveries!',
          });
        }
      }
    }

    await saveBallHistoryToDB(updatedBallHistory);

    await syncPlayerStatsToDB(bowler.id, bowler.isGuest, {
      wickets: isWicket ? 1 : 0,
      balls_bowled: isLegalBall ? 1 : 0,
      wides: isWide ? 1 : 0,
    });

    if (!isPenaltyExtra) {
      await syncPlayerStatsToDB(striker.id, striker.isGuest, {
        runs: batterRunsToAdd,
        balls_faced: 1,
      });
    }
  };

  const handleConfirmWicket = async (e) => {
    e.preventDefault();
    const needsFielderCheck = ['Caught', 'Run Out', 'Stumped'].includes(wicketType);
    const meta = {
      wicketType,
      fielder: needsFielderCheck ? fielderName.trim() : '',
    };
    setShowWicketModal(false);
    setFielderName('');
    await handleBall(0, false, false, true, false, false, meta);
  };

  const handleUndo = async () => {
    if (!isOrganizer || history.length === 0) return;

    const lastState = history[history.length - 1];

    setScoreA(lastState.scoreA);
    setScoreB(lastState.scoreB);
    setStriker(lastState.striker);
    setNonStriker(lastState.nonStriker);
    setBowler(lastState.bowler);
    setBattingTeam(lastState.battingTeam);
    setCurrentInnings(lastState.currentInnings);
    setViewInnings(lastState.currentInnings);
    setTarget(lastState.target);
    setIsFreeHit(Boolean(lastState.isFreeHit));
    setBallHistory(lastState.ballHistory);

    setHistory(prev => prev.slice(0, -1));

    await saveBallHistoryToDB(lastState.ballHistory);

    if (lastState.dbRollbacks && lastState.dbRollbacks.length > 0) {
      for (const rollback of lastState.dbRollbacks) {
        await syncPlayerStatsToDB(rollback.playerId, rollback.isGuest, rollback.updates);
      }
    }
  };

  const handleResetMatch = async () => {
    if (!isOrganizer) return;
    if (window.confirm("Match history will be cleared. Continue?")) {
      setScoreA({ runs: 0, wickets: 0, balls: 0 });
      setScoreB({ runs: 0, wickets: 0, balls: 0 });
      setBallHistory([]);
      setHistory([]);
      setCurrentInnings(1);
      setViewInnings(1);
      setBattingTeam('A');
      setTarget(null);
      setIsFreeHit(false);
      setMilestoneAlert(null);
      
      try {
        setSaving(true);
        if (liveMatchId) {
          await supabase
            .from('live_scores')
            .update({ ball_history: [] })
            .eq('id', liveMatchId);
        }
      } catch (err) {
        console.error('Error resetting match:', err.message);
      } finally {
        setSaving(false);
      }
    }
  };

  const switchInnings = () => {
    if (!isOrganizer) return;
    pushToHistory([]);
    setIsFreeHit(false);
    if (currentInnings === 1) {
      const firstInningsRuns = battingTeam === 'A' ? scoreA.runs : scoreB.runs;
      setTarget(firstInningsRuns + 1);
      setCurrentInnings(2);
      setViewInnings(2);
      setBattingTeam(prev => (prev === 'A' ? 'B' : 'A'));
    } else {
      setCurrentInnings(1);
      setViewInnings(1);
      setTarget(null);
      setBattingTeam(prev => (prev === 'A' ? 'B' : 'A'));
    }
  };

  const calcRunRate = (runs, balls) => {
    if (!balls || balls === 0) return '0.00';
    return ((runs * 6) / balls).toFixed(2);
  };

  const calcStrikeRate = (runs, balls) => {
    if (!balls || balls === 0) return '0.00';
    return ((runs / balls) * 100).toFixed(1);
  };

  const formatOvers = (balls) => {
    const overs = Math.floor(balls / 6);
    const remBalls = balls % 6;
    return `${overs}.${remBalls} / ${maxOvers}.0`;
  };

  const buildAnalyticsData = () => {
    const oversMap = {};
    let maxOverSeen = 0;

    ballHistory.forEach((b) => {
      const ov = b.over || 1;
      if (ov > maxOverSeen) maxOverSeen = ov;
      if (!oversMap[ov]) {
        oversMap[ov] = { runs1: 0, wkts1: 0, runs2: 0, wkts2: 0 };
      }
      const isPenalty = b.isWide || b.isNoBall;
      const runsToAdd = (b.runs || 0) + (isPenalty ? 1 : 0);
      if (b.innings === 1) {
        oversMap[ov].runs1 += runsToAdd;
        if (b.isWicket) oversMap[ov].wkts1 += 1;
      } else {
        oversMap[ov].runs2 += runsToAdd;
        if (b.isWicket) oversMap[ov].wkts2 += 1;
      }
    });

    const overByOver = [];
    const wormData = [];
    let cum1 = 0;
    let cum2 = 0;
    const hasInn1 = ballHistory.some(b => b.innings === 1);
    const hasInn2 = ballHistory.some(b => b.innings === 2);

    for (let ov = 1; ov <= maxOverSeen; ov++) {
      const row = oversMap[ov] || { runs1: 0, wkts1: 0, runs2: 0, wkts2: 0 };
      cum1 += row.runs1;
      cum2 += row.runs2;

      overByOver.push({
        over: `Ov ${ov}`,
        runs: viewInnings === 1 ? row.runs1 : row.runs2,
        wickets: viewInnings === 1 ? row.wkts1 : row.wkts2,
      });

      const wormPoint = { over: `Ov ${ov}` };
      if (hasInn1) wormPoint[teamNameA] = cum1;
      if (hasInn2) wormPoint[teamNameB] = cum2;
      wormData.push(wormPoint);
    }

    return { overByOver, wormData, hasInn1, hasInn2 };
  };

  const renderTargetInfo = () => {
    if (currentInnings !== 2 || target === null) return null;

    if (matchResult?.isFinished) {
      return (
        <div
          style={{
            ...styles.winBanner,
            ...(matchResult.isTie ? styles.tieBanner : {}),
          }}
        >
          <div style={styles.winBannerText}>
            <Trophy size={20} />
            <span>{matchResult.message}</span>
          </div>
          {isOrganizer && (
            <button
              type="button"
              style={styles.nextMatchBtn}
              onClick={handleStartNextMatch}
            >
              <PlusCircle size={16} /> Start Next Match
            </button>
          )}
        </div>
      );
    }

    const chasingScore = battingTeam === 'A' ? scoreA : scoreB;
    const runsNeeded = target - chasingScore.runs;
    const ballsRemaining = maxOvers * 6 - chasingScore.balls;
    const rrr = ballsRemaining > 0 ? calcRunRate(runsNeeded, ballsRemaining) : '0.00';

    return (
      <div style={styles.targetBox}>
        Target: <strong>{target}</strong> • Need <strong>{runsNeeded}</strong> run{runsNeeded !== 1 ? 's' : ''} in <strong>{Math.max(0, ballsRemaining)}</strong> ball{ballsRemaining !== 1 ? 's' : ''} • RRR: <strong>{rrr}</strong>
      </div>
    );
  };

  const renderBatterStats = (searchInnings) => {
    const batterMap = {};
    let totalRuns = 0;
    let totalWickets = 0;

    ballHistory
      .filter(item => item.innings === searchInnings)
      .forEach(ball => {
        const isPenaltyExtra = ball.isWide || ball.isNoBall;
        const isByeOrLegBye = ball.isBye || ball.isLegBye;
        const addRuns = (ball.runs || 0) + (isPenaltyExtra ? 1 : 0);
        totalRuns += addRuns;
        if (ball.isWicket) totalWickets += 1;

        const name = ball.batter || 'Guest Batter';
        if (!batterMap[name]) {
          batterMap[name] = {
            runs: 0, balls: 0, ones: 0, twos: 0, threes: 0, fours: 0, sixes: 0, isOut: false,
          };
        }

        if (!isPenaltyExtra) {
          batterMap[name].balls += 1;
          if (!isByeOrLegBye) {
            batterMap[name].runs += ball.runs || 0;
            if (ball.runs === 1) batterMap[name].ones += 1;
            if (ball.runs === 2) batterMap[name].twos += 1;
            if (ball.runs === 3) batterMap[name].threes += 1;
            if (ball.runs === 4) batterMap[name].fours += 1;
            if (ball.runs === 6) batterMap[name].sixes += 1;
          }
        }
        if (ball.isWicket) batterMap[name].isOut = true;
      });

    const batters = Object.keys(batterMap);
    const teamAvg = totalWickets > 0 ? (totalRuns / totalWickets).toFixed(2) : totalRuns.toFixed(2);

    return { batters, batterMap, teamAvg };
  };

  const renderBowlerStats = (searchInnings) => {
    const bowlerMap = {};
    ballHistory
      .filter(item => item.innings === searchInnings)
      .forEach(ball => {
        const name = ball.bowler || 'Guest Bowler';
        if (!bowlerMap[name]) bowlerMap[name] = { balls: 0, runs: 0, wickets: 0, wides: 0 };
        
        const isPenaltyExtra = ball.isWide || ball.isNoBall;
        const isByeOrLegBye = ball.isBye || ball.isLegBye;
        const addRuns = isByeOrLegBye ? 0 : (ball.runs || 0) + (isPenaltyExtra ? 1 : 0);
        
        bowlerMap[name].runs += addRuns;
        if (ball.isWicket) bowlerMap[name].wickets += 1;
        if (ball.isWide) bowlerMap[name].wides += 1;
        if (!isPenaltyExtra) bowlerMap[name].balls += 1;
      });

    return Object.keys(bowlerMap).map(name => {
      const stats = bowlerMap[name];
      const overs = Math.floor(stats.balls / 6);
      const remBalls = stats.balls % 6;
      const economy = calcRunRate(stats.runs, stats.balls);
      return (
        <div key={name} style={styles.statRow}>
          <span style={{ fontWeight: '600', color: '#111827', flex: 2 }}>{name}</span>
          <span style={{ flex: 1, textAlign: 'right' }}>{overs}.{remBalls} Ov</span>
          <span style={{ flex: 1, textAlign: 'right' }}>{stats.runs} R</span>
          <span style={{ flex: 1, textAlign: 'right', color: '#991b1b', fontWeight: '600' }}>{stats.wickets} W</span>
          <span style={{ flex: 1, textAlign: 'right', color: '#1e40af', fontWeight: '600' }}>Econ: {economy}</span>
        </div>
      );
    });
  };

  const renderHistory = (searchInnings) => {
    const oversMap = {};
    ballHistory
      .filter(item => item.innings === searchInnings)
      .forEach(item => {
        if (!oversMap[item.over]) oversMap[item.over] = [];
        oversMap[item.over].push(item);
      });

    return Object.keys(oversMap)
      .sort((a, b) => Number(a) - Number(b))
      .map(overNum => {
        const overBalls = oversMap[overNum];
        const bowlerName = overBalls[0]?.bowler || 'Unknown';
        const wicketsList = overBalls
          .filter(b => b.isWicket)
          .map(b => {
            const detail = b.wicketType
              ? ` - ${b.wicketType}${b.fielder ? ` (${b.fielder})` : ''}`
              : '';
            return `${b.batter}${detail}`;
          });

        return (
          <div key={overNum} style={styles.overGroup}>
            <div style={styles.overHeader}>
              <h4 style={styles.overHeading}>Over {overNum}</h4>
              <span style={styles.bowlerName}>
                Bowler Name: <strong>{bowlerName}</strong>
              </span>
            </div>

            <div style={styles.ballsContainer}>
              {overBalls.map(b => (
                <span
                  key={b.id}
                  style={{
                    ...styles.ballBadge,
                    ...(b.isWicket
                      ? styles.wicketBall
                      : (b.isWide || b.isNoBall || b.isBye || b.isLegBye)
                        ? styles.extraBall
                        : {})
                  }}
                >
                  {b.isFreeHit && <span style={styles.fhTag}>FH </span>}
                  {b.isWide || b.isNoBall
                    ? `1 ${b.isWide ? 'Wd' : 'Nb'}`
                    : b.isBye
                      ? `${b.runs}B`
                      : b.isLegBye
                        ? `${b.runs}Lb`
                        : `${b.runs}${b.isWicket ? 'W' : ''}`}
                  {b.isWicket && (
                    <span style={styles.wicketBatter}>
                      {' '}({b.batter}{b.wicketType ? ` - ${b.wicketType}` : ''}{b.fielder ? ` by ${b.fielder}` : ''})
                    </span>
                  )}
                </span>
              ))}
            </div>

            {wicketsList.length > 0 && (
              <div style={styles.wicketsSummary}>
                Wickets: <strong>{wicketsList.join(', ')}</strong>
              </div>
            )}
          </div>
        );
      });
  };

  // Reusable component block to render a full innings summary (for PDF export)
  const renderInningsReportBlock = (innNum, teamLabel, scoreObj) => {
    const { batters, batterMap, teamAvg } = renderBatterStats(innNum);
    const bowlersUI = renderBowlerStats(innNum);
    const historyUI = renderHistory(innNum);

    return (
      <div style={styles.pdfInningsBlock}>
        <div style={styles.pdfInningsHeader}>
          <h3 style={{ margin: 0, color: '#0e2418', fontSize: '16px' }}>
            Innings {innNum}: {teamLabel}
          </h3>
          <span style={{ fontWeight: '800', fontSize: '16px', color: '#0e2418' }}>
            {scoreObj.runs}/{scoreObj.wickets} ({formatOvers(scoreObj.balls)})
          </span>
        </div>

        <div style={styles.statsSection}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h4 style={{ ...styles.statsHeader, margin: 0 }}>Batting Summary (Innings {innNum})</h4>
            <span style={{ fontSize: '12px', color: '#374151' }}>Innings Avg: <strong>{teamAvg}</strong></span>
          </div>
          {batters.length > 0 ? (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.thLeft}>Batter</th>
                  <th style={styles.th}>R</th>
                  <th style={styles.th}>B</th>
                  <th style={styles.th}>SR</th>
                  <th style={styles.th}>Avg</th>
                  <th style={styles.th}>1s</th>
                  <th style={styles.th}>2s</th>
                  <th style={styles.th}>3s</th>
                  <th style={styles.th}>4s</th>
                  <th style={styles.th}>6s</th>
                </tr>
              </thead>
              <tbody>
                {batters.map(name => {
                  const s = batterMap[name];
                  const avgDisplay = s.isOut ? s.runs.toFixed(1) : `${s.runs}*`;
                  return (
                    <tr key={name}>
                      <td style={styles.tdLeft}>
                        <strong>{name}</strong> {!s.isOut && <span style={{ fontSize: '11px', color: '#166534' }}>(not out)</span>}
                      </td>
                      <td style={styles.td}><strong>{s.runs}</strong></td>
                      <td style={styles.td}>{s.balls}</td>
                      <td style={styles.td}>{calcStrikeRate(s.runs, s.balls)}</td>
                      <td style={styles.td}>{avgDisplay}</td>
                      <td style={styles.td}>{s.ones}</td>
                      <td style={styles.td}>{s.twos}</td>
                      <td style={styles.td}>{s.threes}</td>
                      <td style={styles.td}>{s.fours}</td>
                      <td style={styles.td}>{s.sixes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>No batting data yet for Innings {innNum}.</p>
          )}
        </div>

        <div style={styles.statsSection}>
          <h4 style={styles.statsHeader}>Bowling Summary (Innings {innNum})</h4>
          <div style={styles.statsList}>
            {bowlersUI.length > 0 ? (
              bowlersUI
            ) : (
              <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>No bowling data yet for Innings {innNum}.</p>
            )}
          </div>
        </div>

        <h4 style={{ margin: '12px 0 8px 0', fontSize: '14px', color: '#111827' }}>
          Ball-by-Ball History (Innings {innNum})
        </h4>
        {historyUI.length > 0 ? (
          <div style={styles.oversList}>{historyUI}</div>
        ) : (
          <p style={styles.emptyHistory}>No balls bowled yet in Innings {innNum}.</p>
        )}
      </div>
    );
  };

  const { batters: viewBatters, batterMap: viewBatterMap, teamAvg: viewTeamAvg } = renderBatterStats(viewInnings);
  const { overByOver, wormData, hasInn1, hasInn2 } = buildAnalyticsData();
  const currentBowlerBalls = bowler.overs * 6 + bowler.balls;
  const needsFielder = ['Caught', 'Run Out', 'Stumped'].includes(wicketType);

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <div style={styles.logoBox}>🏏</div>
          <div>
            <div style={styles.brandTitle}>PIGILAM</div>
            <div style={styles.brandSub}>CRICKET CLUB</div>
          </div>
        </div>

        <div style={styles.navSection}>{isOrganizer ? 'ORGANIZER MENU' : 'PLAYER MENU'}</div>

        <nav style={styles.navList}>
          <div style={styles.navItem} onClick={() => onNav('dashboard')}>Dashboard</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('new-match')}>+ New Match</div>}
          <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav('scoreboard')}>
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={styles.navItem} onClick={() => onNav('tournaments')}>Tournaments</div>
          <div style={styles.navItem} onClick={() => onNav('points-table')}>Points Table</div>
          <div style={styles.navItem} onClick={() => onNav('roster')}>Player Roster</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('teams')}>Team Division</div>}
          <div style={styles.navItem} onClick={() => onNav('schedule')}>Schedule</div>
          <div style={styles.navItem} onClick={() => onNav('leaderboard')}>Leaderboard</div>
          <div style={styles.navItem} onClick={() => onNav('stats')}>Player Stats</div>
          <div style={styles.navItem} onClick={() => onNav('history')}>Match History</div>
          <div style={styles.navItem} onClick={() => onNav('profile')}>My Profile</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('users')}>User Management</div>}
        </nav>
      </aside>

      <main style={styles.main}>
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={isMatchFinished ? styles.statusDone : styles.statusLive}>
                <Radio size={12} /> {isMatchFinished ? 'COMPLETED' : matchStatus.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={handleShareLiveLink}
                style={linkCopied ? styles.shareBtnCopied : styles.shareBtn}
              >
                {linkCopied ? <Check size={13} /> : <Share2 size={13} />}
                {linkCopied ? 'Live Link Copied!' : 'Share Live Link'}
              </button>
            </div>
            <span>
              Innings {currentInnings}
              {matchVenue ? ` • Venue: ${matchVenue}` : ''}
              {saving ? ' • Saving...' : ''}
            </span>
            {isOrganizer && (
              <div>
                <label style={{ fontSize: '12px', marginRight: '6px' }}>Max Overs:</label>
                <input 
                  type="number" 
                  min="1" 
                  max="50" 
                  value={maxOvers} 
                  onChange={(e) => setMaxOvers(parseInt(e.target.value, 10) || 1)}
                  style={{ width: '50px', padding: '2px 6px', borderRadius: '4px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db' }}
                />
              </div>
            )}
          </div>

          {/* Milestone Alert Banner (50 / 100 / Hat-trick) */}
          {milestoneAlert && (
            <div style={styles.milestoneBanner}>
              <div style={styles.milestoneContent}>
                <Sparkles size={18} />
                <div>
                  <div style={{ fontWeight: '800', fontSize: '15px' }}>{milestoneAlert.title}</div>
                  <div style={{ fontSize: '12px', opacity: 0.9 }}>{milestoneAlert.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                style={styles.milestoneCloseBtn}
                onClick={() => setMilestoneAlert(null)}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {!isMatchFinished && isFreeHit && (
            <div style={styles.freeHitBanner}>
              ⚡ FREE HIT! Next delivery is a Free Hit (only Run Out applies).
            </div>
          )}

          {renderTargetInfo()}

          <div style={{ ...styles.teamRow, ...(battingTeam === 'A' ? styles.battingHighlight : {}) }}>
            <div>
              {isOrganizer ? (
                <input type="text" value={teamNameA} onChange={(e) => setTeamNameA(e.target.value)} style={styles.teamInput} />
              ) : (
                <h2 style={styles.teamName}>{teamNameA}</h2>
              )}
              <p style={styles.metaText}>
                Overs: {formatOvers(scoreA.balls)} &nbsp;|&nbsp; CRR: <strong>{calcRunRate(scoreA.runs, scoreA.balls)}</strong>
              </p>
            </div>
            <div style={styles.scoreBox}>{scoreA.runs}/{scoreA.wickets}</div>
          </div>

          <div style={{ ...styles.teamRow, ...(battingTeam === 'B' ? styles.battingHighlight : {}) }}>
            <div>
              {isOrganizer ? (
                <input type="text" value={teamNameB} onChange={(e) => setTeamNameB(e.target.value)} style={styles.teamInput} />
              ) : (
                <h2 style={styles.teamName}>{teamNameB}</h2>
              )}
              <p style={styles.metaText}>
                Overs: {formatOvers(scoreB.balls)} &nbsp;|&nbsp; CRR: <strong>{calcRunRate(scoreB.runs, scoreB.balls)}</strong>
              </p>
            </div>
            <div style={styles.scoreBox}>{scoreB.runs}/{scoreB.wickets}</div>
          </div>

          <div style={styles.creaseSection}>
            <div style={styles.batterBox}>
              <strong>Batters</strong>
              <div style={styles.row}>
                <span>Striker ★:</span>
                {isOrganizer ? (
                  <>
                    <select 
                      value={striker.isGuest ? 'guest' : striker.id} 
                      onChange={(e) => handlePlayerChange(e, 'striker')} 
                      style={styles.selectField}
                    >
                      <option value="guest">+ Guest / Custom Player</option>
                      {players.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    {striker.isGuest && (
                      <input 
                        type="text" 
                        placeholder="Type name..."
                        value={striker.name} 
                        onChange={(e) => setStriker({ ...striker, name: e.target.value })} 
                        style={styles.inputField} 
                      />
                    )}
                  </>
                ) : (
                  <span style={{ fontWeight: '600', color: '#111827' }}>{striker.name || 'Batter 1'}</span>
                )}
              </div>
              <div style={styles.statText}>
                {striker.runs} ({striker.balls}) | SR: <strong>{calcStrikeRate(striker.runs, striker.balls)}</strong>
              </div>
              
              <div style={styles.row}>
                <span>Non-Striker:</span>
                {isOrganizer ? (
                  <>
                    <select 
                      value={nonStriker.isGuest ? 'guest' : nonStriker.id} 
                      onChange={(e) => handlePlayerChange(e, 'nonStriker')} 
                      style={styles.selectField}
                    >
                      <option value="guest">+ Guest / Custom Player</option>
                      {players.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    {nonStriker.isGuest && (
                      <input 
                        type="text" 
                        placeholder="Type name..."
                        value={nonStriker.name} 
                        onChange={(e) => setNonStriker({ ...nonStriker, name: e.target.value })} 
                        style={styles.inputField} 
                      />
                    )}
                  </>
                ) : (
                  <span style={{ fontWeight: '600', color: '#111827' }}>{nonStriker.name || 'Batter 2'}</span>
                )}
              </div>
              <div style={styles.statText}>
                {nonStriker.runs} ({nonStriker.balls}) | SR: <strong>{calcStrikeRate(nonStriker.runs, nonStriker.balls)}</strong>
              </div>
            </div>

            <div style={styles.bowlerBox}>
              <strong>Bowler</strong>
              <div style={styles.row}>
                <span>Name:</span>
                {isOrganizer ? (
                  <>
                    <select 
                      value={bowler.isGuest ? 'guest' : bowler.id} 
                      onChange={(e) => handlePlayerChange(e, 'bowler')} 
                      style={styles.selectField}
                    >
                      <option value="guest">+ Guest / Custom Player</option>
                      {players.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    {bowler.isGuest && (
                      <input 
                        type="text" 
                        placeholder="Type name..."
                        value={bowler.name} 
                        onChange={(e) => setBowler({ ...bowler, name: e.target.value })} 
                        style={styles.inputField} 
                      />
                    )}
                  </>
                ) : (
                  <span style={{ fontWeight: '600', color: '#111827' }}>{bowler.name || 'Bowler 1'}</span>
                )}
              </div>
              <div style={styles.statText}>
                Overs: {bowler.overs}.{bowler.balls} | Runs: {bowler.runs} | Wickets: {bowler.wickets} | Wides: {bowler.wides} | Econ: <strong>{calcRunRate(bowler.runs, currentBowlerBalls)}</strong>
              </div>
            </div>
          </div>

          {isOrganizer && (
            <div style={styles.actionsContainer}>
              <div style={styles.btnGroup}>
                <button disabled={isMatchFinished} style={{...styles.btn, opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(0)}>0 (Dot)</button>
                <button disabled={isMatchFinished} style={{...styles.btn, opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(1)}>1 Run</button>
                <button disabled={isMatchFinished} style={{...styles.btn, opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(2)}>2 Runs</button>
                <button disabled={isMatchFinished} style={{...styles.btn, opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(3)}>3 Runs</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#fef08a', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(4)}>4 (Four)</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#b7e849', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(6)}>6 (Six)</button>
              </div>

              <div style={styles.btnGroup}>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#f3e8ff', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(0, true, false, false, false, false)}>Wide</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#f3e8ff', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(0, false, true, false, false, false)}>No Ball</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(1, false, false, false, true, false)}>+1 Bye</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(2, false, false, false, true, false)}>+2 Byes</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(3, false, false, false, true, false)}>+3 Byes</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(4, false, false, false, true, false)}>+4 Byes</button>
              </div>

              <div style={styles.btnGroup}>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#ccfbf1', color: '#115e59', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(1, false, false, false, false, true)}>+1 Lb</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#ccfbf1', color: '#115e59', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(2, false, false, false, false, true)}>+2 Lb</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#ccfbf1', color: '#115e59', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(3, false, false, false, false, true)}>+3 Lb</button>
                <button disabled={isMatchFinished} style={{...styles.btn, backgroundColor: '#ccfbf1', color: '#115e59', opacity: isMatchFinished ? 0.5 : 1}} onClick={() => handleBall(4, false, false, false, false, true)}>+4 Lb</button>

                <button
                  disabled={isMatchFinished}
                  style={{...styles.btn, backgroundColor: '#fee2e2', color: '#991b1b', fontWeight: '700', opacity: isMatchFinished ? 0.5 : 1}}
                  onClick={() => {
                    setWicketType(isFreeHit ? 'Run Out' : 'Bowled');
                    setFielderName('');
                    setShowWicketModal(true);
                  }}
                >
                  WICKET
                </button>
                <button 
                  style={{
                    ...styles.undoBtn, 
                    opacity: history.length === 0 ? 0.5 : 1,
                    cursor: history.length === 0 ? 'not-allowed' : 'pointer'
                  }} 
                  onClick={handleUndo}
                  disabled={history.length === 0}
                >
                  <Undo2 size={16} /> Undo ({history.length})
                </button>
                <button 
                  style={{
                    ...styles.resetBtn, 
                    opacity: ballHistory.length === 0 ? 0.5 : 1,
                    cursor: ballHistory.length === 0 ? 'not-allowed' : 'pointer'
                  }} 
                  onClick={handleResetMatch}
                  disabled={ballHistory.length === 0}
                >
                  <RotateCcw size={16} /> Reset
                </button>
              </div>

              <button style={styles.inningsBtn} onClick={switchInnings}>
                {currentInnings === 1 ? 'Start 2nd Innings (Set Target)' : 'Switch to 1st Innings'}
              </button>
            </div>
          )}

          <div id="history-section" style={styles.historySection}>
            <div style={styles.historyHeaderRow}>
              <div style={styles.historyHeader}>
                <History size={16} />
                <h3 style={{ margin: 0 }}>Innings Details</h3>
              </div>
              <div style={styles.tabGroup}>
                <button 
                  style={{ ...styles.tabBtn, ...(viewInnings === 1 ? styles.activeTab : {}) }} 
                  onClick={() => setViewInnings(1)}
                >
                  1st Innings
                </button>
                <button 
                  style={{ ...styles.tabBtn, ...(viewInnings === 2 ? styles.activeTab : {}) }} 
                  onClick={() => setViewInnings(2)}
                >
                  2nd Innings
                </button>
                <button
                  type="button"
                  style={{
                    ...styles.pdfBtn,
                    opacity: ballHistory.length === 0 || generatingPdf ? 0.5 : 1,
                    cursor: ballHistory.length === 0 || generatingPdf ? 'not-allowed' : 'pointer',
                  }}
                  onClick={downloadHistoryPDF}
                  disabled={ballHistory.length === 0 || generatingPdf}
                >
                  <Download size={14} /> {generatingPdf ? 'Generating PDF...' : 'Download Full PDF'}
                </button>
              </div>
            </div>

            {/* Graphical Analytics Section */}
            {overByOver.length > 0 && (
              <div style={styles.chartsGrid}>
                <div style={styles.chartCard}>
                  <h4 style={styles.statsHeader}>Runs per Over (Innings {viewInnings})</h4>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={overByOver}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="over" fontSize={12} />
                      <YAxis allowDecimals={false} fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="runs" name="Runs" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={styles.chartCard}>
                  <h4 style={styles.statsHeader}>Worm Graph (Run Progression)</h4>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={wormData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="over" fontSize={12} />
                      <YAxis allowDecimals={false} fontSize={12} />
                      <Tooltip />
                      <Legend />
                      {hasInn1 && (
                        <Line
                          type="monotone"
                          dataKey={teamNameA}
                          stroke="#0e2418"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      )}
                      {hasInn2 && (
                        <Line
                          type="monotone"
                          dataKey={teamNameB}
                          stroke="#84cc16"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div style={styles.statsSection}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h4 style={{ ...styles.statsHeader, margin: 0 }}>Batting Summary (Innings {viewInnings})</h4>
                <span style={{ fontSize: '12px', color: '#374151' }}>Innings Avg: <strong>{viewTeamAvg}</strong></span>
              </div>
              {viewBatters.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.thLeft}>Batter</th>
                        <th style={styles.th}>R</th>
                        <th style={styles.th}>B</th>
                        <th style={styles.th}>SR</th>
                        <th style={styles.th}>Avg</th>
                        <th style={styles.th}>1s</th>
                        <th style={styles.th}>2s</th>
                        <th style={styles.th}>3s</th>
                        <th style={styles.th}>4s</th>
                        <th style={styles.th}>6s</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewBatters.map(name => {
                        const s = viewBatterMap[name];
                        const avgDisplay = s.isOut ? s.runs.toFixed(1) : `${s.runs}*`;
                        return (
                          <tr key={name}>
                            <td style={styles.tdLeft}>
                              <strong>{name}</strong> {!s.isOut && <span style={{ fontSize: '11px', color: '#166534' }}>(not out)</span>}
                            </td>
                            <td style={styles.td}><strong>{s.runs}</strong></td>
                            <td style={styles.td}>{s.balls}</td>
                            <td style={styles.td}>{calcStrikeRate(s.runs, s.balls)}</td>
                            <td style={styles.td}>{avgDisplay}</td>
                            <td style={styles.td}>{s.ones}</td>
                            <td style={styles.td}>{s.twos}</td>
                            <td style={styles.td}>{s.threes}</td>
                            <td style={styles.td}>{s.fours}</td>
                            <td style={styles.td}>{s.sixes}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>No batting data yet for Innings {viewInnings}.</p>
              )}
            </div>

            <div style={styles.statsSection}>
              <h4 style={styles.statsHeader}>Bowling Summary (Innings {viewInnings})</h4>
              <div style={styles.statsList}>
                {renderBowlerStats(viewInnings).length > 0 ? (
                  renderBowlerStats(viewInnings)
                ) : (
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>No bowling data yet for Innings {viewInnings}.</p>
                )}
              </div>
            </div>

            <h4 style={{ margin: '16px 0 8px 0', fontSize: '14px', color: '#111827' }}>
              Ball-by-Ball History (Innings {viewInnings})
            </h4>
            {renderHistory(viewInnings).length > 0 ? (
              <div style={styles.oversList}>{renderHistory(viewInnings)}</div>
            ) : (
              <p style={styles.emptyHistory}>No balls bowled yet in Innings {viewInnings}.</p>
            )}
          </div>
        </div>

        {/* Off-screen Full Match Report (1st + 2nd Innings combined for single PDF export) */}
        {generatingPdf && (
          <div id="full-match-pdf-export" style={styles.pdfExportContainer}>
            <div style={styles.pdfTitleBanner}>
              <h2 style={{ margin: 0, fontSize: '22px', color: '#b7e849' }}>
                {teamNameA} vs {teamNameB}
              </h2>
              <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#e5e7eb' }}>
                {matchVenue ? `Venue: ${matchVenue} • ` : ''}Max Overs: {maxOvers}
              </p>
              {matchResult?.isFinished && (
                <div style={{ marginTop: '10px', fontSize: '15px', fontWeight: '800', color: '#ffffff' }}>
                  🏆 {matchResult.message}
                </div>
              )}
            </div>

            {renderInningsReportBlock(1, teamNameA, scoreA)}
            {(hasInn2 || currentInnings === 2) && renderInningsReportBlock(2, teamNameB, scoreB)}
          </div>
        )}

        {/* Wicket Details Modal */}
        {showWicketModal && (
          <div style={styles.modalBackdrop} onClick={() => setShowWicketModal(false)}>
            <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <h2 style={styles.modalTitle}>Record Wicket</h2>
                <button
                  type="button"
                  style={styles.closeBtn}
                  onClick={() => setShowWicketModal(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleConfirmWicket} style={styles.modalForm}>
                <div style={styles.modalGroup}>
                  <label style={styles.modalLabel}>Out Batter</label>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#0e2418' }}>
                    {striker.name || 'Guest Batter'}
                  </div>
                </div>

                <div style={styles.modalGroup}>
                  <label style={styles.modalLabel}>Wicket Type *</label>
                  <select
                    value={wicketType}
                    onChange={(e) => setWicketType(e.target.value)}
                    style={styles.modalSelect}
                  >
                    <option value="Bowled">Bowled</option>
                    <option value="Caught">Caught</option>
                    <option value="LBW">LBW</option>
                    <option value="Run Out">Run Out</option>
                    <option value="Stumped">Stumped</option>
                    <option value="Hit Wicket">Hit Wicket</option>
                  </select>
                </div>

                {needsFielder && (
                  <div style={styles.modalGroup}>
                    <label style={styles.modalLabel}>Fielder Name (Optional)</label>
                    <input
                      type="text"
                      list="fielder-suggestions"
                      placeholder="Type or select fielder name..."
                      value={fielderName}
                      onChange={(e) => setFielderName(e.target.value)}
                      style={styles.modalInput}
                    />
                    <datalist id="fielder-suggestions">
                      {players.map(p => (
                        <option key={p.id} value={p.name} />
                      ))}
                    </datalist>
                  </div>
                )}

                <div style={styles.modalActions}>
                  <button
                    type="button"
                    style={styles.cancelBtn}
                    onClick={() => setShowWicketModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" style={styles.confirmWicketBtn}>
                    Confirm Wicket
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f5f7f4',
    fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  sidebar: {
    width: '240px',
    backgroundColor: '#0e2418',
    color: '#ffffff',
    padding: '24px 16px 90px 16px',
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '28px',
    paddingLeft: '8px',
  },
  logoBox: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#1a3a28',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
  },
  brandTitle: {
    fontWeight: '800',
    fontSize: '18px',
    letterSpacing: '0.8px',
  },
  brandSub: {
    fontSize: '10px',
    color: '#86efac',
    letterSpacing: '1.2px',
  },
  navSection: {
    fontSize: '11px',
    color: '#6b8e78',
    letterSpacing: '0.8px',
    marginBottom: '10px',
    paddingLeft: '12px',
    fontWeight: '600',
  },
  navList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  navItem: {
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '14px',
    color: '#d1d5db',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navItemActive: {
    backgroundColor: '#b7e849',
    color: '#0e2418',
    fontWeight: '700',
  },
  liveDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#ef4444',
  },
  main: { flex: 1, padding: '28px 40px', maxWidth: '1060px' },
  card: { backgroundColor: '#fff', padding: '28px', borderRadius: '16px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#e5e7eb' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', color: '#6b7280', marginBottom: '20px' },
  statusLive: { backgroundColor: '#fee2e2', color: '#991b1b', padding: '4px 12px', borderRadius: '999px', fontSize: '11px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' },
  statusDone: { backgroundColor: '#dcfce7', color: '#166534', padding: '4px 12px', borderRadius: '999px', fontSize: '11px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' },
  shareBtn: { backgroundColor: '#f3f4f6', color: '#0e2418', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', padding: '4px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' },
  shareBtnCopied: { backgroundColor: '#dcfce7', color: '#166534', borderWidth: '1px', borderStyle: 'solid', borderColor: '#86efac', padding: '4px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' },
  milestoneBanner: { backgroundColor: '#0e2418', color: '#b7e849', borderWidth: '2px', borderStyle: 'solid', borderColor: '#84cc16', padding: '12px 16px', borderRadius: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' },
  milestoneContent: { display: 'flex', alignItems: 'center', gap: '10px' },
  milestoneCloseBtn: { background: 'rgba(255,255,255,0.12)', color: '#ffffff', borderWidth: '0px', borderStyle: 'none', borderRadius: '6px', padding: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  freeHitBanner: { backgroundColor: '#fef9c3', color: '#854d0e', borderWidth: '1px', borderStyle: 'solid', borderColor: '#fde047', padding: '10px 16px', borderRadius: '10px', marginBottom: '16px', fontSize: '14px', fontWeight: '700', textAlign: 'center' },
  targetBox: { backgroundColor: '#eff6ff', color: '#1e40af', borderWidth: '1px', borderStyle: 'solid', borderColor: '#bfdbfe', padding: '10px 16px', borderRadius: '10px', marginBottom: '16px', fontSize: '14px', textAlign: 'center' },
  winBanner: { backgroundColor: '#0e2418', color: '#b7e849', borderWidth: '2px', borderStyle: 'solid', borderColor: '#84cc16', padding: '16px 18px', borderRadius: '12px', marginBottom: '16px', fontSize: '16px', fontWeight: '800', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', letterSpacing: '0.4px' },
  winBannerText: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' },
  nextMatchBtn: { padding: '8px 18px', backgroundColor: '#b7e849', color: '#0e2418', borderWidth: '0px', borderStyle: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' },
  tieBanner: { backgroundColor: '#fef3c7', color: '#92400e', borderColor: '#f59e0b' },
  teamRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '12px', backgroundColor: '#f9fafb', marginBottom: '12px', borderWidth: '2px', borderStyle: 'solid', borderColor: 'transparent' },
  battingHighlight: { backgroundColor: '#f0fdf4', borderColor: '#b7e849' },
  teamName: { margin: 0, fontSize: '18px', color: '#111827' },
  teamInput: { fontSize: '18px', fontWeight: '700', padding: '2px 8px', borderRadius: '6px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db' },
  metaText: { fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' },
  scoreBox: { fontSize: '32px', fontWeight: '800', color: '#0e2418' },
  creaseSection: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '24px 0', padding: '16px', borderRadius: '12px', backgroundColor: '#f5f7f4' },
  batterBox: { display: 'flex', flexDirection: 'column', gap: '8px' },
  bowlerBox: { display: 'flex', flexDirection: 'column', gap: '8px' },
  row: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' },
  inputField: { padding: '4px 8px', borderRadius: '4px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', fontSize: '13px', width: '120px' },
  selectField: { padding: '4px 8px', borderRadius: '4px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', fontSize: '13px', backgroundColor: '#fff' },
  statText: { fontSize: '13px', color: '#374151', marginBottom: '4px' },
  actionsContainer: { borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: '#e5e7eb', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '14px' },
  btnGroup: { display: 'flex', flexWrap: 'wrap', gap: '10px' },
  btn: { padding: '10px 16px', borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', backgroundColor: '#fff', fontWeight: '600', cursor: 'pointer' },
  undoBtn: { padding: '10px 16px', borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#f59e0b', backgroundColor: '#fef3c7', color: '#92400e', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' },
  resetBtn: { padding: '10px 16px', borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#e11d48', backgroundColor: '#ffe4e6', color: '#9f1239', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' },
  inningsBtn: { padding: '10px 16px', backgroundColor: '#0e2418', color: '#b7e849', borderWidth: '0px', borderStyle: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', alignSelf: 'flex-start' },
  historySection: { marginTop: '30px', borderTopWidth: '2px', borderTopStyle: 'solid', borderTopColor: '#e5e7eb', paddingTop: '20px' },
  historyHeaderRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' },
  historyHeader: { display: 'flex', alignItems: 'center', gap: '8px', color: '#111827' },
  tabGroup: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  tabBtn: { padding: '6px 14px', fontSize: '12px', fontWeight: '600', borderRadius: '6px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', backgroundColor: '#fff', color: '#374151', cursor: 'pointer' },
  activeTab: { backgroundColor: '#0e2418', color: '#b7e849', borderColor: '#0e2418' },
  pdfBtn: { padding: '6px 14px', fontSize: '12px', fontWeight: '700', borderRadius: '6px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#0e2418', backgroundColor: '#e0f2fe', color: '#0369a1', display: 'inline-flex', alignItems: 'center', gap: '6px' },
  pdfExportContainer: { position: 'fixed', top: '-99999px', left: '0px', width: '900px', backgroundColor: '#ffffff', padding: '24px', zIndex: -1 },
  pdfTitleBanner: { backgroundColor: '#0e2418', padding: '18px 22px', borderRadius: '12px', marginBottom: '20px', textAlign: 'center' },
  pdfInningsBlock: { marginBottom: '24px', paddingBottom: '16px', borderBottomWidth: '2px', borderBottomStyle: 'solid', borderBottomColor: '#e5e7eb' },
  pdfInningsHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', backgroundColor: '#f0fdf4', borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#b7e849', marginBottom: '12px' },
  chartsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '18px' },
  chartCard: { padding: '14px', borderRadius: '10px', backgroundColor: '#f9fafb', borderWidth: '1px', borderStyle: 'solid', borderColor: '#e5e7eb' },
  statsSection: { marginBottom: '16px', padding: '12px', borderRadius: '10px', backgroundColor: '#f5f7f4', borderWidth: '1px', borderStyle: 'solid', borderColor: '#e5e7eb' },
  statsHeader: { margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#111827' },
  statsList: { display: 'flex', flexDirection: 'column', gap: '6px' },
  statRow: { display: 'flex', justifyContent: 'space-between', padding: '6px 12px', backgroundColor: '#fff', borderRadius: '6px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#e5e7eb', fontSize: '13px' },
  table: { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '6px', overflow: 'hidden', fontSize: '12px' },
  thLeft: { textAlign: 'left', padding: '8px 10px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: '#e5e7eb', color: '#4b5563', fontWeight: '700' },
  th: { textAlign: 'right', padding: '8px 8px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: '#e5e7eb', color: '#4b5563', fontWeight: '700' },
  tdLeft: { textAlign: 'left', padding: '8px 10px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: '#f3f4f6', color: '#111827' },
  td: { textAlign: 'right', padding: '8px 8px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: '#f3f4f6', color: '#374151' },
  oversList: { display: 'flex', flexDirection: 'column', gap: '12px' },
  overGroup: { padding: '12px', borderRadius: '8px', backgroundColor: '#f9fafb', borderWidth: '1px', borderStyle: 'solid', borderColor: '#e5e7eb' },
  overHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  overHeading: { margin: 0, fontSize: '14px', fontWeight: '700', color: '#111827' },
  bowlerName: { fontSize: '13px', color: '#4b5563' },
  ballsContainer: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' },
  ballBadge: { padding: '6px 10px', borderRadius: '6px', backgroundColor: '#fff', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', fontWeight: '600', fontSize: '13px', color: '#111827', display: 'inline-flex', alignItems: 'center', gap: '4px' },
  fhTag: { fontSize: '10px', fontWeight: '800', color: '#854d0e', backgroundColor: '#fef08a', padding: '1px 4px', borderRadius: '4px' },
  wicketBall: { backgroundColor: '#fee2e2', color: '#991b1b', borderColor: '#f87171' },
  extraBall: { backgroundColor: '#f3e8ff', color: '#6b21a8', borderColor: '#c084fc' },
  wicketBatter: { fontSize: '11px', color: '#991b1b', fontWeight: '700' },
  wicketsSummary: { marginTop: '8px', fontSize: '12px', color: '#991b1b' },
  emptyHistory: { color: '#6b7280', fontSize: '14px', fontStyle: 'italic' },
  modalBackdrop: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' },
  modal: { backgroundColor: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '400px', width: '100%', boxShadow: '0 8px 24px rgba(0,0,0,0.16)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  modalTitle: { margin: 0, fontSize: '18px', fontWeight: '800', color: '#0e2418' },
  closeBtn: { background: '#f3f4f6', borderWidth: '0px', borderStyle: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#374151' },
  modalForm: { display: 'flex', flexDirection: 'column', gap: '14px' },
  modalGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  modalLabel: { fontSize: '13px', fontWeight: '600', color: '#374151' },
  modalSelect: { padding: '10px 12px', borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', fontSize: '14px', backgroundColor: '#fff' },
  modalInput: { padding: '10px 12px', borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#d1d5db', fontSize: '14px' },
  modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' },
  cancelBtn: { padding: '8px 16px', backgroundColor: '#f3f4f6', borderWidth: '0px', borderStyle: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' },
  confirmWicketBtn: { padding: '8px 16px', backgroundColor: '#dc2626', color: '#fff', borderWidth: '0px', borderStyle: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' },
};
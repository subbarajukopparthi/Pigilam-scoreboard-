import React, { useState, useEffect } from 'react';
import { Radio, Undo2, History, RotateCcw } from 'lucide-react';
import { supabase } from './supabaseClient';

export default function Scoreboard({ onNav, currentRole = 'organizer' }) {
  const [matchStatus, setMatchStatus] = useState('live');
  const [teamNameA, setTeamNameA] = useState('Pigilam CC');
  const [teamNameB, setTeamNameB] = useState('Opponent XI');
  
  const [battingTeam, setBattingTeam] = useState('A');
  const [currentInnings, setCurrentInnings] = useState(1);
  const [maxOvers, setMaxOvers] = useState(20);
  const [target, setTarget] = useState(null);

  const [scoreA, setScoreA] = useState({ runs: 0, wickets: 0, balls: 0 });
  const [scoreB, setScoreB] = useState({ runs: 0, wickets: 0, balls: 0 });

  const [players, setPlayers] = useState([]);
  const [striker, setStriker] = useState({ id: 'guest-1', name: 'Batter 1', runs: 0, balls: 0, isStriker: true, isGuest: true });
  const [nonStriker, setNonStriker] = useState({ id: 'guest-2', name: 'Batter 2', runs: 0, balls: 0, isStriker: false, isGuest: true });
  const [bowler, setBowler] = useState({ id: 'guest-3', name: 'Bowler 1', overs: 0, balls: 0, runs: 0, wickets: 0, wides: 0, isGuest: true });

  const [ballHistory, setBallHistory] = useState([]);
  const [history, setHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  // Tab state to view 1st or 2nd innings bowling, batting, and history
  const [viewInnings, setViewInnings] = useState(1);

  const [liveMatchId, setLiveMatchId] = useState(null);

  const isOrganizer = currentRole === 'organizer';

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
        const { data: liveData, error: liveErr } = await supabase
          .from('live_scores')
          .select('*')
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (liveErr) {
          console.error('Load live_scores error:', liveErr.message);
          return;
        }

        if (liveData) {
          setLiveMatchId(liveData.id);
          if (Array.isArray(liveData.ball_history)) {
            setBallHistory(liveData.ball_history);

            let rA = 0, wA = 0, bA = 0;
            let rB = 0, wB = 0, bB = 0;
            let hasInnings2 = false;

            liveData.ball_history.forEach(ball => {
              const isPenaltyExtra = ball.isWide || ball.isNoBall;
              const isExtra = isPenaltyExtra || ball.isBye;
              const addRuns = (ball.runs || 0) + (isPenaltyExtra ? 1 : 0);
              const addWkt = ball.isWicket ? 1 : 0;
              const addBall = isExtra ? 0 : 1;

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
              setViewInnings(2);
              setBattingTeam('B');
              setTarget(rA + 1);
            }
          }
        }
      } catch (err) {
        console.error('Error loading live_scores:', err.message);
      }
    }

    fetchInitialData();
  }, []);

  const saveBallHistoryToDB = async (updatedBallHistory) => {
    try {
      setSaving(true);
      if (liveMatchId) {
        const { error } = await supabase
          .from('live_scores')
          .update({ ball_history: updatedBallHistory })
          .eq('id', liveMatchId);
        if (error) console.error('Update error:', error.message);
      } else {
        const { data, error } = await supabase
          .from('live_scores')
          .insert([{ ball_history: updatedBallHistory }])
          .select()
          .single();

        if (error) console.error('Insert error:', error.message);
        if (!error && data) {
          setLiveMatchId(data.id);
        }
      }
    } catch (err) {
      console.error('Error saving ball_history to Supabase:', err.message);
    } finally {
      setSaving(false);
    }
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
    if (isGuest || !playerId || String(playerId).startsWith('guest-')) {
      return;
    }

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
      console.error('Error syncing player stats to Supabase:', err.message);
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
        ballHistory: [...ballHistory],
        dbRollbacks,
      }
    ]);
  };

  const handleBall = async (runs, isWide = false, isNoBall = false, isWicket = false, isBye = false) => {
    if (!isOrganizer) return;

    const isPenaltyExtra = isWide || isNoBall;
    const isExtra = isPenaltyExtra || isBye;
    const batterRunsToAdd = isBye ? 0 : runs;

    const dbRollbacks = [
      {
        playerId: bowler.id,
        isGuest: bowler.isGuest,
        updates: {
          wickets: isWicket ? -1 : 0,
          balls_bowled: isExtra ? 0 : -1,
          wides: isWide ? -1 : 0,
        },
      },
    ];

    if (!isExtra) {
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
      balls: currentScore.balls + (isExtra ? 0 : 1),
    };

    if (battingTeam === 'A') {
      setScoreA(nextScore);
    } else {
      setScoreB(nextScore);
    }

    const updatedStriker = isExtra
      ? { ...striker }
      : { ...striker, runs: striker.runs + batterRunsToAdd, balls: striker.balls + 1 };

    const isOverEnd = !isExtra && nextScore.balls > 0 && nextScore.balls % 6 === 0;
    const isOddRun = !isExtra && runs % 2 !== 0;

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

        if (!isExtra) {
          newBalls += 1;
          if (newBalls === 6) {
            newOvers += 1;
            newBalls = 0;
          }
        }

        // Byes are not charged to the bowler's runs conceded
        const bowlerRunsToAdd = isBye ? 0 : runs + (isPenaltyExtra ? 1 : 0);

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
    const ballInOver = isExtra ? (currentScore.balls % 6) : (currentScore.balls % 6) + 1;
    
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
      batter: striker.name || 'Guest Batter',
      bowler: bowler.name || 'Guest Bowler',
      batterIsGuest: striker.isGuest,
      bowlerIsGuest: bowler.isGuest,
    };

    const updatedBallHistory = [...ballHistory, newBallEntry];
    setBallHistory(updatedBallHistory);

    await saveBallHistoryToDB(updatedBallHistory);

    await syncPlayerStatsToDB(bowler.id, bowler.isGuest, {
      wickets: isWicket ? 1 : 0,
      balls_bowled: isExtra ? 0 : 1,
      wides: isWide ? 1 : 0,
    });

    if (!isExtra) {
      await syncPlayerStatsToDB(striker.id, striker.isGuest, {
        runs: batterRunsToAdd,
        balls_faced: 1,
      });
    }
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
      
      try {
        setSaving(true);
        if (liveMatchId) {
          await supabase
            .from('live_scores')
            .update({ ball_history: [] })
            .eq('id', liveMatchId);
        }
      } catch (err) {
        console.error('Error clearing history:', err.message);
      } finally {
        setSaving(false);
      }
    }
  };

  const switchInnings = () => {
    if (!isOrganizer) return;
    pushToHistory([]);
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

  // Helper Calculations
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

  const renderTargetInfo = () => {
    if (currentInnings !== 2 || target === null) return null;
    const chasingScore = battingTeam === 'A' ? scoreA : scoreB;
    const runsNeeded = target - chasingScore.runs;
    const ballsRemaining = maxOvers * 6 - chasingScore.balls;
    const rrr = ballsRemaining > 0 ? calcRunRate(runsNeeded, ballsRemaining) : '0.00';

    if (runsNeeded <= 0) {
      return (
        <div style={{ ...styles.targetBox, backgroundColor: '#dcfce7', color: '#166534', borderColor: '#86efac' }}>
          Target: <strong>{target}</strong> — {battingTeam === 'A' ? teamNameA : teamNameB} won!
        </div>
      );
    }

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
        const isExtra = isPenaltyExtra || ball.isBye;
        const addRuns = (ball.runs || 0) + (isPenaltyExtra ? 1 : 0);
        totalRuns += addRuns;
        if (ball.isWicket) totalWickets += 1;

        const name = ball.batter || 'Guest Batter';
        if (!batterMap[name]) {
          batterMap[name] = {
            runs: 0,
            balls: 0,
            ones: 0,
            twos: 0,
            threes: 0,
            fours: 0,
            sixes: 0,
            isOut: false,
          };
        }

        if (!isExtra) {
          batterMap[name].balls += 1;
          batterMap[name].runs += ball.runs || 0;
          if (ball.runs === 1) batterMap[name].ones += 1;
          if (ball.runs === 2) batterMap[name].twos += 1;
          if (ball.runs === 3) batterMap[name].threes += 1;
          if (ball.runs === 4) batterMap[name].fours += 1;
          if (ball.runs === 6) batterMap[name].sixes += 1;
        }
        if (ball.isWicket) {
          batterMap[name].isOut = true;
        }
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
        if (!bowlerMap[name]) {
          bowlerMap[name] = { balls: 0, runs: 0, wickets: 0, wides: 0 };
        }
        
        const isPenaltyExtra = ball.isWide || ball.isNoBall;
        const isExtra = isPenaltyExtra || ball.isBye;
        const addRuns = ball.isBye ? 0 : (ball.runs || 0) + (isPenaltyExtra ? 1 : 0);
        
        bowlerMap[name].runs += addRuns;
        if (ball.isWicket) bowlerMap[name].wickets += 1;
        if (ball.isWide) bowlerMap[name].wides += 1;
        
        if (!isExtra) {
          bowlerMap[name].balls += 1;
        }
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
          .map(b => b.batter);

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
                    ...(b.isWicket ? styles.wicketBall : (b.isWide || b.isNoBall || b.isBye) ? styles.extraBall : {})
                  }}
                >
                  {b.isWide || b.isNoBall
                    ? `1 ${b.isWide ? 'Wd' : 'Nb'}`
                    : b.isBye
                      ? `${b.runs}B`
                      : `${b.runs}${b.isWicket ? 'W' : ''}`}
                  {b.isWicket && <span style={styles.wicketBatter}> ({b.batter})</span>}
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

  const { batters: viewBatters, batterMap: viewBatterMap, teamAvg: viewTeamAvg } = renderBatterStats(viewInnings);
  const currentBowlerBalls = bowler.overs * 6 + bowler.balls;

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
            <span style={styles.statusLive}><Radio size={12} /> {matchStatus.toUpperCase()}</span>
            <span>Innings {currentInnings} {saving ? '• Saving...' : ''}</span>
            {isOrganizer && (
              <div>
                <label style={{ fontSize: '12px', marginRight: '6px' }}>Max Overs:</label>
                <input 
                  type="number" 
                  min="1" 
                  max="50" 
                  value={maxOvers} 
                  onChange={(e) => setMaxOvers(parseInt(e.target.value, 10) || 1)}
                  style={{ width: '50px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #d1d5db' }}
                />
              </div>
            )}
          </div>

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
                <button style={styles.btn} onClick={() => handleBall(0)}>0 (Dot)</button>
                <button style={styles.btn} onClick={() => handleBall(1)}>1 Run</button>
                <button style={styles.btn} onClick={() => handleBall(2)}>2 Runs</button>
                <button style={styles.btn} onClick={() => handleBall(3)}>3 Runs</button>
                <button style={{...styles.btn, backgroundColor: '#fef08a'}} onClick={() => handleBall(4)}>4 (Four)</button>
                <button style={{...styles.btn, backgroundColor: '#b7e849'}} onClick={() => handleBall(6)}>6 (Six)</button>
              </div>

              <div style={styles.btnGroup}>
                <button style={{...styles.btn, backgroundColor: '#f3e8ff'}} onClick={() => handleBall(0, true, false, false, false)}>Wide</button>
                <button style={{...styles.btn, backgroundColor: '#f3e8ff'}} onClick={() => handleBall(0, false, true, false, false)}>No Ball</button>
                <button style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1'}} onClick={() => handleBall(1, false, false, false, true)}>+1 Bye</button>
                <button style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1'}} onClick={() => handleBall(2, false, false, false, true)}>+2 Byes</button>
                <button style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1'}} onClick={() => handleBall(3, false, false, false, true)}>+3 Byes</button>
                <button style={{...styles.btn, backgroundColor: '#e0f2fe', color: '#0369a1'}} onClick={() => handleBall(4, false, false, false, true)}>+4 Byes</button>
                <button style={{...styles.btn, backgroundColor: '#fee2e2', color: '#991b1b'}} onClick={() => handleBall(0, false, false, true, false)}>WICKET</button>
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

          {/* Innings 1 and 2 tabs */}
          <div style={styles.historySection}>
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
              </div>
            </div>

            {/* Batting Summary */}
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

            {/* Bowling Summary */}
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

            {/* Ball-by-Ball History */}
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
  card: { backgroundColor: '#fff', padding: '28px', borderRadius: '16px', border: '1px solid #e5e7eb' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#6b7280', marginBottom: '20px' },
  statusLive: { backgroundColor: '#fee2e2', color: '#991b1b', padding: '4px 12px', borderRadius: '999px', fontSize: '11px', fontWeight: '800' },
  targetBox: { backgroundColor: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', padding: '10px 16px', borderRadius: '10px', marginBottom: '16px', fontSize: '14px', textAlign: 'center' },
  teamRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '12px', backgroundColor: '#f9fafb', marginBottom: '12px' },
  battingHighlight: { backgroundColor: '#f0fdf4', border: '2px solid #b7e849' },
  teamName: { margin: 0, fontSize: '18px', color: '#111827' },
  teamInput: { fontSize: '18px', fontWeight: '700', padding: '2px 8px', borderRadius: '6px', border: '1px solid #d1d5db' },
  metaText: { fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' },
  scoreBox: { fontSize: '32px', fontWeight: '800', color: '#0e2418' },
  creaseSection: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '24px 0', padding: '16px', borderRadius: '12px', backgroundColor: '#f5f7f4' },
  batterBox: { display: 'flex', flexDirection: 'column', gap: '8px' },
  bowlerBox: { display: 'flex', flexDirection: 'column', gap: '8px' },
  row: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' },
  inputField: { padding: '4px 8px', borderRadius: '4px', border: '1px solid #d1d5db', fontSize: '13px', width: '120px' },
  selectField: { padding: '4px 8px', borderRadius: '4px', border: '1px solid #d1d5db', fontSize: '13px', backgroundColor: '#fff' },
  statText: { fontSize: '13px', color: '#374151', marginBottom: '4px' },
  actionsContainer: { borderTop: '1px solid #e5e7eb', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' },
  btnGroup: { display: 'flex', flexWrap: 'wrap', gap: '10px' },
  btn: { padding: '10px 16px', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: '#fff', fontWeight: '600', cursor: 'pointer' },
  undoBtn: { padding: '10px 16px', borderRadius: '8px', border: '1px solid #f59e0b', backgroundColor: '#fef3c7', color: '#92400e', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' },
  resetBtn: { padding: '10px 16px', borderRadius: '8px', border: '1px solid #e11d48', backgroundColor: '#ffe4e6', color: '#9f1239', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' },
  inningsBtn: { padding: '10px 16px', backgroundColor: '#0e2418', color: '#b7e849', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', alignSelf: 'flex-start' },
  historySection: { marginTop: '30px', borderTop: '2px solid #e5e7eb', paddingTop: '20px' },
  historyHeaderRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' },
  historyHeader: { display: 'flex', alignItems: 'center', gap: '8px', color: '#111827' },
  tabGroup: { display: 'flex', gap: '8px' },
  tabBtn: { padding: '6px 14px', fontSize: '12px', fontWeight: '600', borderRadius: '6px', border: '1px solid #d1d5db', backgroundColor: '#fff', color: '#374151', cursor: 'pointer' },
  activeTab: { backgroundColor: '#0e2418', color: '#b7e849', borderColor: '#0e2418' },
  statsSection: { marginBottom: '16px', padding: '12px', borderRadius: '10px', backgroundColor: '#f5f7f4', border: '1px solid #e5e7eb' },
  statsHeader: { margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#111827' },
  statsList: { display: 'flex', flexDirection: 'column', gap: '6px' },
  statRow: { display: 'flex', justifyContent: 'space-between', padding: '6px 12px', backgroundColor: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '13px' },
  table: { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '6px', overflow: 'hidden', fontSize: '12px' },
  thLeft: { textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e5e7eb', color: '#4b5563', fontWeight: '700' },
  th: { textAlign: 'right', padding: '8px 8px', borderBottom: '1px solid #e5e7eb', color: '#4b5563', fontWeight: '700' },
  tdLeft: { textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #f3f4f6', color: '#111827' },
  td: { textAlign: 'right', padding: '8px 8px', borderBottom: '1px solid #f3f4f6', color: '#374151' },
  oversList: { display: 'flex', flexDirection: 'column', gap: '12px' },
  overGroup: { padding: '12px', borderRadius: '8px', backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' },
  overHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  overHeading: { margin: 0, fontSize: '14px', fontWeight: '700', color: '#111827' },
  bowlerName: { fontSize: '13px', color: '#4b5563' },
  ballsContainer: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' },
  ballBadge: { padding: '6px 10px', borderRadius: '6px', backgroundColor: '#fff', border: '1px solid #d1d5db', fontWeight: '600', fontSize: '13px', color: '#111827', display: 'inline-flex', alignItems: 'center', gap: '4px' },
  wicketBall: { backgroundColor: '#fee2e2', color: '#991b1b', borderColor: '#f87171' },
  extraBall: { backgroundColor: '#f3e8ff', color: '#6b21a8', borderColor: '#c084fc' },
  wicketBatter: { fontSize: '11px', color: '#991b1b', fontWeight: '700' },
  wicketsSummary: { marginTop: '8px', fontSize: '12px', color: '#991b1b' },
  emptyHistory: { color: '#6b7280', fontSize: '14px', fontStyle: 'italic' }
};
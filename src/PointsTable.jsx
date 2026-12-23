import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, RefreshCw, Award } from 'lucide-react';
import { supabase } from './supabaseClient';

export default function PointsTable({ onNav, currentRole = 'organizer' }) {
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState('all');
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const isOrganizer = currentRole === 'organizer';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: tourneyData }, { data: matchData }] = await Promise.all([
        supabase.from('tournaments').select('*').order('id', { ascending: false }),
        supabase.from('matches').select('*').order('id', { ascending: false }),
      ]);

      setTournaments(tourneyData || []);
      setMatches(matchData || []);
    } catch (err) {
      console.error('Error loading points table data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Helper: convert overs (e.g. 19.3) or balls into decimal overs for NRR
  const toDecimalOvers = (oversVal, ballsVal, maxOvers, wickets) => {
    if (wickets >= 10 && maxOvers > 0) {
      return Number(maxOvers);
    }
    if (typeof ballsVal === 'number' && ballsVal > 0) {
      return ballsVal / 6;
    }
    if (oversVal !== undefined && oversVal !== null) {
      const str = String(oversVal);
      if (str.includes('.')) {
        const [ov, rem] = str.split('.').map(Number);
        return (ov || 0) + (rem || 0) / 6;
      }
      return Number(oversVal) || 0;
    }
    return Number(maxOvers) || 0;
  };

  // Compute Points Table + NRR
  const buildStandings = () => {
    const table = {};

    const ensureTeam = (teamName) => {
      if (!teamName) return;
      if (!table[teamName]) {
        table[teamName] = {
          team: teamName,
          played: 0,
          won: 0,
          lost: 0,
          tied: 0,
          points: 0,
          runsFor: 0,
          oversFor: 0,
          runsAgainst: 0,
          oversAgainst: 0,
        };
      }
    };

    // Pre-populate teams if a specific tournament is selected
    if (selectedTournamentId !== 'all') {
      const activeTourney = tournaments.find(
        (t) => String(t.id) === String(selectedTournamentId)
      );
      if (activeTourney && Array.isArray(activeTourney.teams)) {
        activeTourney.teams.forEach((teamName) => ensureTeam(teamName));
      }
    }

    const filteredMatches = matches.filter((m) => {
      if (selectedTournamentId !== 'all') {
        return String(m.tournament_id) === String(selectedTournamentId);
      }
      return true;
    });

    filteredMatches.forEach((m) => {
      const teamA = m.team_a;
      const teamB = m.team_b;
      if (!teamA || !teamB) return;

      ensureTeam(teamA);
      ensureTeam(teamB);

      const status = (m.status || '').toLowerCase();
      const isCompleted = status === 'completed' || status === 'finished';
      if (!isCompleted) return;

      const runsA = Number(m.runs_a ?? m.team_a_runs ?? m.score_a ?? 0);
      const runsB = Number(m.runs_b ?? m.team_b_runs ?? m.score_b ?? 0);
      const wktsA = Number(m.wickets_a ?? m.team_a_wickets ?? 0);
      const wktsB = Number(m.wickets_b ?? m.team_b_wickets ?? 0);
      const maxOvers = Number(m.overs ?? 20);

      const oversA = toDecimalOvers(m.overs_a ?? m.team_a_overs, m.balls_a, maxOvers, wktsA);
      const oversB = toDecimalOvers(m.overs_b ?? m.team_b_overs, m.balls_b, maxOvers, wktsB);

      table[teamA].played += 1;
      table[teamB].played += 1;

      table[teamA].runsFor += runsA;
      table[teamA].oversFor += oversA;
      table[teamA].runsAgainst += runsB;
      table[teamA].oversAgainst += oversB;

      table[teamB].runsFor += runsB;
      table[teamB].oversFor += oversB;
      table[teamB].runsAgainst += runsA;
      table[teamB].oversAgainst += oversA;

      const explicitWinner = m.winner;
      if (explicitWinner === teamA || (!explicitWinner && runsA > runsB)) {
        table[teamA].won += 1;
        table[teamA].points += 2;
        table[teamB].lost += 1;
      } else if (explicitWinner === teamB || (!explicitWinner && runsB > runsA)) {
        table[teamB].won += 1;
        table[teamB].points += 2;
        table[teamA].lost += 1;
      } else {
        table[teamA].tied += 1;
        table[teamB].tied += 1;
        table[teamA].points += 1;
        table[teamB].points += 1;
      }
    });

    return Object.values(table)
      .map((row) => {
        const forRate = row.oversFor > 0 ? row.runsFor / row.oversFor : 0;
        const againstRate = row.oversAgainst > 0 ? row.runsAgainst / row.oversAgainst : 0;
        const nrr = row.played > 0 ? forRate - againstRate : 0;
        return { ...row, nrr };
      })
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.nrr !== a.nrr) return b.nrr - a.nrr;
        return b.won - a.won;
      });
  };

  const standings = buildStandings();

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
          <div style={styles.navItem} onClick={() => onNav && onNav('dashboard')}>Dashboard</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('new-match')}>+ New Match</div>}
          <div style={styles.navItem} onClick={() => onNav && onNav('scoreboard')}>
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('tournaments')}>Tournaments</div>
          <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav && onNav('points-table')}>
            Points Table
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('roster')}>Player Roster</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('teams')}>Team Division</div>}
          <div style={styles.navItem} onClick={() => onNav && onNav('schedule')}>Schedule</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('leaderboard')}>Leaderboard</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('stats')}>Player Stats</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('history')}>Match History</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('profile')}>My Profile</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('users')}>User Management</div>}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.headerRow}>
          <div>
            <h1 style={styles.pageTitle}>Points Table & NRR</h1>
            <p style={styles.pageSubtitle}>Automatic standings, points, and Net Run Rate calculation</p>
          </div>
          <div style={styles.controls}>
            <select
              value={selectedTournamentId}
              onChange={(e) => setSelectedTournamentId(e.target.value)}
              style={styles.select}
            >
              <option value="all">All Completed Matches</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <button type="button" style={styles.refreshBtn} onClick={fetchData}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        </div>

        <div style={styles.card}>
          {loading ? (
            <p style={styles.emptyText}>Loading standings...</p>
          ) : standings.length === 0 ? (
            <div style={styles.emptyState}>
              <Trophy size={44} color="#9ca3af" />
              <p style={styles.emptyText}>
                No completed matches or tournament teams found yet.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.thLeft}>Pos</th>
                    <th style={styles.thLeft}>Team</th>
                    <th style={styles.th}>P</th>
                    <th style={styles.th}>W</th>
                    <th style={styles.th}>L</th>
                    <th style={styles.th}>T/NR</th>
                    <th style={styles.th}>NRR</th>
                    <th style={styles.th}>Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row, idx) => {
                    const isLeader = idx === 0 && row.played > 0;
                    const nrrFormatted =
                      row.nrr > 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3);

                    return (
                      <tr key={row.team} style={isLeader ? styles.leaderRow : undefined}>
                        <td style={styles.tdLeft}>
                          <span style={isLeader ? styles.rankBadgeTop : styles.rankBadge}>
                            {idx + 1}
                          </span>
                        </td>
                        <td style={styles.tdLeft}>
                          <div style={styles.teamCell}>
                            <strong>{row.team}</strong>
                            {isLeader && <Award size={15} color="#15803d" />}
                          </div>
                        </td>
                        <td style={styles.td}>{row.played}</td>
                        <td style={{ ...styles.td, color: '#15803d', fontWeight: '600' }}>{row.won}</td>
                        <td style={{ ...styles.td, color: '#b91c1c' }}>{row.lost}</td>
                        <td style={styles.td}>{row.tied}</td>
                        <td
                          style={{
                            ...styles.td,
                            fontWeight: '600',
                            color: row.nrr >= 0 ? '#15803d' : '#b91c1c',
                          }}
                        >
                          {nrrFormatted}
                        </td>
                        <td style={{ ...styles.td, fontWeight: '800', color: '#0e2418', fontSize: '15px' }}>
                          {row.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div style={styles.legend}>
            <span><strong>P:</strong> Played</span>
            <span><strong>W:</strong> Won (2 pts)</span>
            <span><strong>L:</strong> Lost (0 pts)</span>
            <span><strong>T/NR:</strong> Tie / No Result (1 pt)</span>
            <span><strong>NRR:</strong> Net Run Rate</span>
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
  main: {
    flex: 1,
    padding: '28px 40px 90px 40px',
    maxWidth: '1060px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '14px',
    marginBottom: '24px',
  },
  pageTitle: {
    fontSize: '26px',
    fontWeight: '800',
    color: '#0e2418',
    margin: 0,
  },
  pageSubtitle: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '4px 0 0 0',
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  select: {
    padding: '9px 14px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    backgroundColor: '#ffffff',
    fontSize: '14px',
    fontWeight: '600',
    color: '#0e2418',
  },
  refreshBtn: {
    padding: '9px 14px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    fontWeight: '700',
    fontSize: '13px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  emptyState: {
    padding: '48px 0',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: '15px',
    margin: 0,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '14px',
  },
  thLeft: {
    textAlign: 'left',
    padding: '12px 14px',
    borderBottom: '2px solid #e5e7eb',
    color: '#4b5563',
    fontWeight: '700',
    fontSize: '12px',
    textTransform: 'uppercase',
  },
  th: {
    textAlign: 'right',
    padding: '12px 14px',
    borderBottom: '2px solid #e5e7eb',
    color: '#4b5563',
    fontWeight: '700',
    fontSize: '12px',
    textTransform: 'uppercase',
  },
  tdLeft: {
    textAlign: 'left',
    padding: '14px',
    borderBottom: '1px solid #f3f4f6',
    color: '#111827',
  },
  td: {
    textAlign: 'right',
    padding: '14px',
    borderBottom: '1px solid #f3f4f6',
    color: '#374151',
  },
  leaderRow: {
    backgroundColor: '#f0fdf4',
  },
  teamCell: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  rankBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    fontWeight: '700',
    fontSize: '12px',
  },
  rankBadgeTop: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    fontWeight: '800',
    fontSize: '12px',
  },
  legend: {
    marginTop: '18px',
    paddingTop: '14px',
    borderTop: '1px solid #f3f4f6',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '16px',
    fontSize: '12px',
    color: '#6b7280',
  },
};
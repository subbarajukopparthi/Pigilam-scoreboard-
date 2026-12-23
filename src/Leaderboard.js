import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabaseClient';

export default function Leaderboard({ onNav, currentRole = 'organizer' }) {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('runs'); // 'runs' or 'wickets'

  const isOrganizer = currentRole === 'organizer';

  const fetchLeaderboard = useCallback(async (sortField) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('player_stats')
        .select(`
          id,
          matches,
          runs,
          wickets,
          balls_faced,
          players:player_id (name, photo)
        `)
        .order(sortField, { ascending: false });

      if (error) {
        console.error('Error fetching leaderboard:', error);
      } else {
        setLeaderboard(data || []);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(sortBy);
  }, [sortBy, fetchLeaderboard]);

  const getRankBadgeStyle = (index) => {
    if (index === 0) return { backgroundColor: '#b7e849', color: '#0e2418' }; // #1
    if (index === 1) return { backgroundColor: '#e5e7eb', color: '#111827' }; // #2
    if (index === 2) return { backgroundColor: '#fde68a', color: '#92400e' }; // #3
    return { backgroundColor: 'transparent', color: '#374151' };
  };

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

        <div style={styles.navSection}>
          {isOrganizer ? 'ORGANIZER MENU' : 'PLAYER MENU'}
        </div>

        <nav style={styles.navList}>
          <div style={styles.navItem} onClick={() => onNav && onNav('dashboard')}>
            Dashboard
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav && onNav('new-match')}>
              + New Match
            </div>
          )}
          <div
            style={{ ...styles.navItem, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            onClick={() => onNav && onNav('scoreboard')}
          >
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('tournaments')}>
            Tournaments
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('roster')}>
            Player Roster
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav && onNav('teams')}>
              Team Division
            </div>
          )}
          <div style={styles.navItem} onClick={() => onNav && onNav('schedule')}>
            Schedule
          </div>
          <div
            style={{ ...styles.navItem, ...styles.navItemActive }}
            onClick={() => onNav && onNav('leaderboard')}
          >
            Leaderboard
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('stats')}>
            Player Stats
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('history')}>
            Match History
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('profile')}>
            My Profile
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav && onNav('users')}>
              User Management
            </div>
          )}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.topBar}>
          <span style={{ color: '#6b7280' }}>Clubhouse &rsaquo; </span>
          <strong style={{ color: '#111827' }}>Leaderboard</strong>
        </div>

        <div style={styles.headerRow}>
          <div>
            <div style={styles.titleRow}>
              <h1 style={styles.pageTitle}>Player Leaderboard</h1>
              <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
                {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
              </span>
            </div>
            <p style={styles.pageSubtitle}>
              Top Pigilam Cricket Club performers, runs, wickets, and strike rates.
            </p>
          </div>

          {/* Sort Tabs */}
          <div style={styles.tabGroup}>
            <button
              onClick={() => setSortBy('runs')}
              style={sortBy === 'runs' ? styles.tabActive : styles.tab}
            >
              🏏 Top Runs
            </button>
            <button
              onClick={() => setSortBy('wickets')}
              style={sortBy === 'wickets' ? styles.tabActive : styles.tab}
            >
              🎯 Top Wickets
            </button>
          </div>
        </div>

        <div style={styles.card}>
          {loading ? (
            <p style={{ color: '#6b7280', margin: 0 }}>Loading Pigilam Leaderboard...</p>
          ) : leaderboard.length === 0 ? (
            <p style={{ color: '#6b7280', margin: 0 }}>
              No player stats available yet. Stats will appear as matches are completed.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Rank</th>
                    <th style={styles.th}>Player</th>
                    <th style={styles.th}>Matches</th>
                    <th style={styles.th}>Runs</th>
                    <th style={styles.th}>Wickets</th>
                    <th style={styles.th}>Strike Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((stat, index) => {
                    const playerName = stat.players?.name || 'Unknown Player';
                    const playerPhoto = stat.players?.photo;
                    const sr = stat.balls_faced > 0 
                      ? ((stat.runs / stat.balls_faced) * 100).toFixed(1) 
                      : '0.0';

                    return (
                      <tr key={stat.id}>
                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.rankBadge,
                              ...getRankBadgeStyle(index),
                            }}
                          >
                            #{index + 1}
                          </span>
                        </td>
                        <td style={styles.tdBold}>
                          <div style={styles.playerCell}>
                            {playerPhoto ? (
                              <img
                                src={playerPhoto}
                                alt={playerName}
                                style={styles.avatar}
                              />
                            ) : (
                              <div style={styles.avatarFallback}>
                                {playerName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span>{playerName}</span>
                          </div>
                        </td>
                        <td style={styles.td}>{stat.matches || 0}</td>
                        <td style={sortBy === 'runs' ? styles.tdHighlight : styles.td}>
                          {stat.runs || 0}
                        </td>
                        <td style={sortBy === 'wickets' ? styles.tdHighlight : styles.td}>
                          {stat.wickets || 0}
                        </td>
                        <td style={styles.td}>{sr}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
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
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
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
    marginBottom: '10px',
    paddingLeft: '12px',
    fontWeight: '600',
    letterSpacing: '0.8px',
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
  topBar: {
    fontSize: '14px',
    marginBottom: '18px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '24px',
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '6px',
  },
  pageTitle: {
    margin: 0,
    fontSize: '26px',
    fontWeight: '800',
    color: '#0e2418',
  },
  pageSubtitle: {
    margin: 0,
    fontSize: '14px',
    color: '#6b7280',
  },
  orgBadge: {
    fontSize: '11px',
    fontWeight: '700',
    padding: '4px 10px',
    borderRadius: '999px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    letterSpacing: '0.5px',
  },
  plrBadge: {
    fontSize: '11px',
    fontWeight: '700',
    padding: '4px 10px',
    borderRadius: '999px',
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    letterSpacing: '0.5px',
  },
  tabGroup: {
    display: 'flex',
    gap: '8px',
  },
  tab: {
    padding: '9px 16px',
    backgroundColor: '#ffffff',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
  },
  tabActive: {
    padding: '9px 16px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: '1px solid #0e2418',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '700',
    fontSize: '13px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    padding: '12px',
    borderBottom: '2px solid #e5e7eb',
    fontSize: '12px',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  td: {
    padding: '12px',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '14px',
    color: '#374151',
    verticalAlign: 'middle',
  },
  tdBold: {
    padding: '12px',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
    verticalAlign: 'middle',
  },
  tdHighlight: {
    padding: '12px',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '15px',
    fontWeight: '800',
    color: '#0e2418',
    verticalAlign: 'middle',
  },
  playerCell: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  avatar: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '1px solid #e5e7eb',
  },
  avatarFallback: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '13px',
    flexShrink: 0,
  },
  rankBadge: {
    padding: '4px 10px',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '12px',
    display: 'inline-block',
  },
};
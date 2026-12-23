import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function PlayerStats({ onNav, currentRole = 'organizer' }) {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  const isOrganizer = currentRole === 'organizer';

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase
        .from('player_stats')
        .select(`
          id,
          matches,
          runs,
          wickets,
          players:player_id (name, role, photo)
        `)
        .order('runs', { ascending: false });

      if (error) console.error('Error fetching stats:', error);
      else setStats(data || []);
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // 1. Batsman (Runs)
  const topRuns = [...stats]
    .sort((a, b) => (b.runs || 0) - (a.runs || 0))
    .slice(0, 5);
  const maxRuns = Math.max(...topRuns.map((s) => s.runs || 0), 1);

  // 2. Bowler (Wickets)
  const topWickets = [...stats]
    .sort((a, b) => (b.wickets || 0) - (a.wickets || 0))
    .slice(0, 5);
  const maxWickets = Math.max(...topWickets.map((s) => s.wickets || 0), 1);

  // 3. Match (Matches Played)
  const topMatches = [...stats]
    .sort((a, b) => (b.matches || 0) - (a.matches || 0))
    .slice(0, 5);
  const maxMatches = Math.max(...topMatches.map((s) => s.matches || 0), 1);

  const sidebar = (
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
        <div style={styles.navItem} onClick={() => onNav && onNav('scoreboard')}>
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
        <div style={styles.navItem} onClick={() => onNav && onNav('leaderboard')}>
          Leaderboard
        </div>
        <div
          style={{ ...styles.navItem, ...styles.navItemActive }}
          onClick={() => onNav && onNav('stats')}
        >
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
  );

  if (loading) {
    return (
      <div style={styles.layout}>
        {sidebar}
        <main style={styles.main}>
          <div style={{ padding: '16px 0', color: '#0e2418', fontSize: '15px' }}>
            Loading Pigilam Player Stats...
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={styles.layout}>
      {sidebar}

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.topBar}>
          <span style={{ color: '#6b7280' }}>Clubhouse &rsaquo; </span>
          <strong style={{ color: '#111827' }}>Player Stats</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>Player Statistics</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Performance overview of all Pigilam Cricket Club players.
          </p>
        </div>

        {/* 3 Charts Section: Batsman, Bowler, Match */}
        {stats.length > 0 && (
          <div style={styles.chartsGrid}>
            {/* 1. Batsman Chart */}
            <div style={styles.chartCard}>
              <h3 style={styles.chartTitle}>Top Run Scorers (Batsman)</h3>
              <div style={styles.chartList}>
                {topRuns.map((stat) => {
                  const name = stat.players?.name || 'Unknown';
                  const runs = stat.runs || 0;
                  const pct = Math.round((runs / maxRuns) * 100);
                  return (
                    <div key={`runs-${stat.id}`} style={styles.chartRow}>
                      <div style={styles.chartLabelRow}>
                        <span style={styles.chartPlayerName}>{name}</span>
                        <span style={styles.chartValue}>{runs} runs</span>
                      </div>
                      <div style={styles.barTrack}>
                        <div
                          style={{
                            ...styles.barFillRuns,
                            width: `${runs > 0 ? Math.max(pct, 6) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Bowler Chart */}
            <div style={styles.chartCard}>
              <h3 style={styles.chartTitle}>Top Wicket Takers (Bowler)</h3>
              <div style={styles.chartList}>
                {topWickets.map((stat) => {
                  const name = stat.players?.name || 'Unknown';
                  const wickets = stat.wickets || 0;
                  const pct = Math.round((wickets / maxWickets) * 100);
                  return (
                    <div key={`wkts-${stat.id}`} style={styles.chartRow}>
                      <div style={styles.chartLabelRow}>
                        <span style={styles.chartPlayerName}>{name}</span>
                        <span style={styles.chartValue}>{wickets} wkts</span>
                      </div>
                      <div style={styles.barTrack}>
                        <div
                          style={{
                            ...styles.barFillWickets,
                            width: `${wickets > 0 ? Math.max(pct, 6) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Match Chart */}
            <div style={styles.chartCard}>
              <h3 style={styles.chartTitle}>Most Matches Played (Match)</h3>
              <div style={styles.chartList}>
                {topMatches.map((stat) => {
                  const name = stat.players?.name || 'Unknown';
                  const matches = stat.matches || 0;
                  const pct = Math.round((matches / maxMatches) * 100);
                  return (
                    <div key={`matches-${stat.id}`} style={styles.chartRow}>
                      <div style={styles.chartLabelRow}>
                        <span style={styles.chartPlayerName}>{name}</span>
                        <span style={styles.chartValue}>{matches} mat</span>
                      </div>
                      <div style={styles.barTrack}>
                        <div
                          style={{
                            ...styles.barFillMatches,
                            width: `${matches > 0 ? Math.max(pct, 6) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Squad Stats ({stats.length})</h2>
          {stats.length === 0 ? (
            <p style={{ color: '#6b7280', margin: 0 }}>
              No player statistics available yet. Stats will appear as matches are completed.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Player</th>
                    <th style={styles.th}>Role</th>
                    <th style={styles.th}>Matches</th>
                    <th style={styles.th}>Runs</th>
                    <th style={styles.th}>Wickets</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((stat) => {
                    const playerName = stat.players?.name || 'Unknown';
                    const playerPhoto = stat.players?.photo;
                    return (
                      <tr key={stat.id}>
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
                        <td style={styles.td}>
                          <span style={styles.roleTag}>
                            {stat.players?.role || 'Player'}
                          </span>
                        </td>
                        <td style={styles.td}>{stat.matches || 0}</td>
                        <td style={styles.tdHighlight}>{stat.runs || 0}</td>
                        <td style={styles.td}>{stat.wickets || 0}</td>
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
  topBar: {
    fontSize: '14px',
    marginBottom: '18px',
  },
  header: {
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
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '20px',
    marginBottom: '24px',
  },
  chartCard: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '20px 24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  chartTitle: {
    margin: '0 0 16px 0',
    fontSize: '15px',
    fontWeight: '700',
    color: '#0e2418',
  },
  chartList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  chartRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  chartLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
  },
  chartPlayerName: {
    fontWeight: '600',
    color: '#111827',
  },
  chartValue: {
    fontWeight: '700',
    color: '#0e2418',
  },
  barTrack: {
    width: '100%',
    height: '10px',
    backgroundColor: '#f3f4f6',
    borderRadius: '999px',
    overflow: 'hidden',
  },
  barFillRuns: {
    height: '100%',
    backgroundColor: '#0e2418',
    borderRadius: '999px',
    transition: 'width 0.4s ease',
  },
  barFillWickets: {
    height: '100%',
    backgroundColor: '#84cc16',
    borderRadius: '999px',
    transition: 'width 0.4s ease',
  },
  barFillMatches: {
    height: '100%',
    backgroundColor: '#0284c7',
    borderRadius: '999px',
    transition: 'width 0.4s ease',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardTitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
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
  roleTag: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
  },
};
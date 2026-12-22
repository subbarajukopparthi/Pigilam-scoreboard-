import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function PlayerProfile({ playerId, onNav, currentRole = 'organizer' }) {
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('batting');
  const [loading, setLoading] = useState(true);
  const [battingStats, setBattingStats] = useState({
    matches: 0,
    runs: 0,
    average: '0.0',
    strikeRate: '0.0',
  });
  const [bowlingStats, setBowlingStats] = useState({
    wickets: 0,
    economy: '0.0',
    bestFigure: '-',
  });
  const [recentInnings, setRecentInnings] = useState([]);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchProfileData();
  }, [playerId]);

  const fetchProfileData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = playerId || user?.id;

      // 1. Fetch Profile Info
      let profileData = null;
      if (targetUserId) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', targetUserId)
          .maybeSingle();
        profileData = data;
      }

      setProfile({
        full_name: profileData?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Player',
        phone: profileData?.phone || '',
        role: profileData?.role || (isOrganizer ? 'Organizer' : 'Player'),
        avatar_url: profileData?.avatar_url || null,
      });

      // 2. Fetch Real Player Stats (Batting & Bowling)
      if (targetUserId) {
        const { data: statsData, error: statsError } = await supabase
          .from('player_stats')
          .select('*')
          .eq('player_id', targetUserId)
          .order('created_at', { ascending: false });

        if (!statsError && statsData && statsData.length > 0) {
          const totalMatches = statsData.length;
          const totalRuns = statsData.reduce((sum, s) => sum + (Number(s.runs) || 0), 0);
          const totalBalls = statsData.reduce((sum, s) => sum + (Number(s.balls) || 0), 0);
          const outs = statsData.filter((s) => s.is_out).length;
          const avg = outs > 0 ? (totalRuns / outs).toFixed(1) : totalRuns.toFixed(1);
          const sr = totalBalls > 0 ? ((totalRuns / totalBalls) * 100).toFixed(1) : '0.0';

          const totalWickets = statsData.reduce((sum, s) => sum + (Number(s.wickets) || 0), 0);
          const totalRunsConceded = statsData.reduce((sum, s) => sum + (Number(s.runs_conceded) || 0), 0);
          const totalOvers = statsData.reduce((sum, s) => sum + (Number(s.overs_bowled) || 0), 0);
          const econ = totalOvers > 0 ? (totalRunsConceded / totalOvers).toFixed(1) : '0.0';

          let bestW = 0;
          let bestR = 999;
          statsData.forEach((s) => {
            const w = Number(s.wickets) || 0;
            const r = Number(s.runs_conceded) || 0;
            if (w > bestW || (w === bestW && w > 0 && r < bestR)) {
              bestW = w;
              bestR = r;
            }
          });

          setBattingStats({
            matches: totalMatches,
            runs: totalRuns,
            average: avg,
            strikeRate: sr,
          });

          setBowlingStats({
            wickets: totalWickets,
            economy: econ,
            bestFigure: bestW > 0 ? `${bestW}/${bestR}` : '-',
          });

          setRecentInnings(
            statsData.slice(0, 5).map((s, idx) => ({
              id: s.id || idx,
              opponent: s.opponent || 'Match',
              result: s.result || 'Played',
              runs: Number(s.runs) || 0,
              balls: Number(s.balls) || 0,
              fours: Number(s.fours) || 0,
              sixes: Number(s.sixes) || 0,
            }))
          );
        } else {
          setBattingStats({ matches: 0, runs: 0, average: '0.0', strikeRate: '0.0' });
          setBowlingStats({ wickets: 0, economy: '0.0', bestFigure: '-' });
          setRecentInnings([]);
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const maxRuns = Math.max(...recentInnings.map((i) => i.runs), 50);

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
          <div
            style={{ ...styles.navItem, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            onClick={() => onNav && onNav('scoreboard')}
          >
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('tournaments')}>Tournaments</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('roster')}>Player Roster</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('teams')}>Team Division</div>}
          <div style={styles.navItem} onClick={() => onNav && onNav('schedule')}>Schedule</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('leaderboard')}>Leaderboard</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('stats')}>Player Stats</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('history')}>Match History</div>
          <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav && onNav('profile')}>My Profile</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('users')}>User Management</div>}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        {loading ? (
          <p>Loading profile...</p>
        ) : profile ? (
          <>
            {/* Profile Header */}
            <div style={styles.headerCard}>
              <div style={styles.profileHeader}>
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    style={styles.avatarImg}
                  />
                ) : (
                  <div style={styles.avatar}>
                    {profile.full_name ? profile.full_name.charAt(0).toUpperCase() : 'P'}
                  </div>
                )}
                <div style={styles.profileInfo}>
                  <h1 style={styles.profileName}>{profile.full_name}</h1>
                  <p style={styles.profileMeta}>{profile.role}</p>
                  {profile.phone && <p style={styles.profilePhone}>{profile.phone}</p>}
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div style={styles.tabs}>
              <button
                style={{ ...styles.tabBtn, ...(activeTab === 'batting' ? styles.activeTab : {}) }}
                onClick={() => setActiveTab('batting')}
              >
                Batting
              </button>
              <button
                style={{ ...styles.tabBtn, ...(activeTab === 'bowling' ? styles.activeTab : {}) }}
                onClick={() => setActiveTab('bowling')}
              >
                Bowling
              </button>
              <button
                style={{ ...styles.tabBtn, ...(activeTab === 'charts' ? styles.activeTab : {}) }}
                onClick={() => setActiveTab('charts')}
              >
                Charts
              </button>
            </div>

            {/* Tab Content */}
            <div style={styles.tabContent}>
              {activeTab === 'batting' && (
                <div style={styles.statsGrid}>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Matches</span>
                    <span style={styles.statValue}>{battingStats.matches}</span>
                  </div>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Runs</span>
                    <span style={styles.statValue}>{battingStats.runs}</span>
                  </div>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Average</span>
                    <span style={styles.statValue}>{battingStats.average}</span>
                  </div>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Strike Rate</span>
                    <span style={styles.statValue}>{battingStats.strikeRate}</span>
                  </div>
                </div>
              )}

              {activeTab === 'bowling' && (
                <div style={styles.statsGrid}>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Wickets</span>
                    <span style={styles.statValue}>{bowlingStats.wickets}</span>
                  </div>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Economy</span>
                    <span style={styles.statValue}>{bowlingStats.economy}</span>
                  </div>
                  <div style={styles.statCard}>
                    <span style={styles.statLabel}>Best Figure</span>
                    <span style={styles.statValue}>{bowlingStats.bestFigure}</span>
                  </div>
                </div>
              )}

              {activeTab === 'charts' && (
                <div style={styles.chartContainer}>
                  <h3 style={styles.chartTitle}>Runs Progression Across Matches</h3>
                  {recentInnings.length === 0 ? (
                    <p style={styles.emptyText}>No match data recorded yet.</p>
                  ) : (
                    <div style={styles.barGraph}>
                      {recentInnings.map((inning) => (
                        <div key={inning.id} style={styles.barWrapper}>
                          <div style={styles.barLabel}>{inning.runs}</div>
                          <div
                            style={{
                              ...styles.bar,
                              height: `${Math.max((inning.runs / maxRuns) * 150, 4)}px`,
                            }}
                          />
                          <div style={styles.barOpponent}>{inning.opponent}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recent Innings */}
            <div style={styles.inningsCard}>
              <h3 style={styles.sectionTitle}>Recent Innings</h3>
              {recentInnings.length === 0 ? (
                <p style={styles.emptyText}>No recent innings found yet. Play a match to see your stats here!</p>
              ) : (
                <div style={styles.list}>
                  {recentInnings.map((inning) => (
                    <div key={inning.id} style={styles.listItem}>
                      <div>
                        <strong style={styles.itemTitle}>{inning.opponent}</strong>
                        <span style={styles.result}>{inning.result}</span>
                      </div>
                      <div>{inning.runs} ({inning.balls})</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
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
  headerCard: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '14px',
    border: '1px solid #e5e7eb',
    marginBottom: '20px',
  },
  profileHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  avatar: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px',
    fontWeight: '700',
  },
  avatarImg: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #b7e849',
  },
  profileName: {
    margin: 0,
    fontSize: '22px',
    color: '#0e2418',
  },
  profileMeta: {
    margin: '4px 0 0 0',
    fontSize: '14px',
    color: '#6b7280',
  },
  profilePhone: {
    margin: '2px 0 0 0',
    fontSize: '13px',
    color: '#9ca3af',
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '16px',
  },
  tabBtn: {
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#e5e7eb',
    color: '#374151',
    fontWeight: '600',
    cursor: 'pointer',
  },
  activeTab: {
    backgroundColor: '#0e2418',
    color: '#b7e849',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  },
  statCard: {
    backgroundColor: '#ffffff',
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  statLabel: {
    fontSize: '13px',
    color: '#6b7280',
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '800',
    color: '#0e2418',
  },
  chartContainer: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '14px',
    border: '1px solid #e5e7eb',
    marginBottom: '24px',
  },
  chartTitle: {
    margin: '0 0 20px 0',
    fontSize: '16px',
    color: '#0e2418',
  },
  barGraph: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '24px',
    height: '200px',
    paddingLeft: '16px',
    borderLeft: '1px solid #d1d5db',
    borderBottom: '1px solid #d1d5db',
  },
  barWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    flex: 1,
  },
  barLabel: {
    fontSize: '12px',
    fontWeight: '600',
  },
  bar: {
    width: '32px',
    backgroundColor: '#b7e849',
    borderRadius: '4px 4px 0 0',
  },
  barOpponent: {
    fontSize: '11px',
    color: '#6b7280',
  },
  inningsCard: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '14px',
    border: '1px solid #e5e7eb',
  },
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    color: '#0e2418',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderRadius: '8px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
  },
  itemTitle: {
    marginRight: '8px',
  },
  result: {
    backgroundColor: '#ecfccb',
    color: '#3f6212',
    padding: '2px 8px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: '700',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: '14px',
    margin: 0,
  },
};
import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Trophy, Users, Shield, BarChart2 } from 'lucide-react';

export default function Dashboard({ onNav, currentRole = 'organizer' }) {
  const [stats, setStats] = useState({ matches: 0, tournaments: 0, players: 0, teams: 0 });
  const [recentMatches, setRecentMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch counts
      const { data: matchesData } = await supabase.from('matches').select('id, status');
      const { data: tournamentsData } = await supabase.from('tournaments').select('id');
      const { data: playersData } = await supabase.from('players').select('id');
      const { data: teamsData } = await supabase.from('teams').select('id');

      setStats({
        matches: matchesData?.length || 0,
        tournaments: tournamentsData?.length || 0,
        players: playersData?.length || 0,
        teams: teamsData?.length || 0,
      });

      // Fetch recent matches
      const { data: recent } = await supabase
        .from('matches')
        .select('*')
        .order('id', { ascending: false })
        .limit(3);

      setRecentMatches(recent || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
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
          <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav('dashboard')}>
            Dashboard
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav('new-match')}>
              + New Match
            </div>
          )}
          <div style={styles.navItem} onClick={() => onNav('scoreboard')}>
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={styles.navItem} onClick={() => onNav('tournaments')}>
            Tournaments
          </div>
          <div style={styles.navItem} onClick={() => onNav('points-table')}>
            Points Table
          </div>
          <div style={styles.navItem} onClick={() => onNav('roster')}>
            Player Roster
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav('teams')}>
              Team Division
            </div>
          )}
          <div style={styles.navItem} onClick={() => onNav('schedule')}>
            Schedule
          </div>
          <div style={styles.navItem} onClick={() => onNav('leaderboard')}>
            Leaderboard
          </div>
          <div style={styles.navItem} onClick={() => onNav('stats')}>
            Player Stats
          </div>
          <div style={styles.navItem} onClick={() => onNav('history')}>
            Match History
          </div>
          <div style={styles.navItem} onClick={() => onNav('profile')}>
            My Profile
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav('users')}>
              User Management
            </div>
          )}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.header}>
          <h1 style={styles.title}>Hey, Pigilam Member</h1>
          <p style={styles.subtitle}>Here&apos;s your cricket overview</p>
        </div>

        {/* Stats Grid */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statIcon}><BarChart2 size={20} color="#b7e849" /></div>
            <div style={styles.statNum}>{stats.matches}</div>
            <div style={styles.statLabel}>Total Matches</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statIcon}><Trophy size={20} color="#f59e0b" /></div>
            <div style={styles.statNum}>{stats.tournaments}</div>
            <div style={styles.statLabel}>Tournaments</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statIcon}><Users size={20} color="#3b82f6" /></div>
            <div style={styles.statNum}>{stats.players}</div>
            <div style={styles.statLabel}>Players</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statIcon}><Shield size={20} color="#8b5cf6" /></div>
            <div style={styles.statNum}>{stats.teams}</div>
            <div style={styles.statLabel}>Teams</div>
          </div>
        </div>

        {/* Quick Actions */}
        {isOrganizer && (
          <div style={styles.quickActionsSection}>
            <h2 style={styles.sectionTitle}>Quick Actions</h2>
            <div style={styles.qaGrid}>
              <button style={{ ...styles.qaBtn, backgroundColor: '#10b981' }} onClick={() => onNav('new-match')}>
                New Match
              </button>
              <button style={{ ...styles.qaBtn, backgroundColor: '#f97316' }} onClick={() => onNav('tournaments')}>
                New Tournament
              </button>
              <button style={{ ...styles.qaBtn, backgroundColor: '#8b5cf6' }} onClick={() => onNav('registration')}>
                Add Player
              </button>
              <button style={{ ...styles.qaBtn, backgroundColor: '#a855f7' }} onClick={() => onNav('teams')}>
                New Team
              </button>
            </div>
          </div>
        )}

        {/* Recent Matches */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <h2 style={styles.cardTitle}>Recent Matches</h2>
            <button style={styles.viewAllBtn} onClick={() => onNav('history')}>View all &rsaquo;</button>
          </div>

          {loading ? (
            <p style={styles.emptyText}>Loading dashboard...</p>
          ) : recentMatches.length === 0 ? (
            <div style={styles.emptyContainer}>
              <p style={styles.emptyText}>No matches yet.</p>
              {isOrganizer && (
                <button style={styles.emptyBtn} onClick={() => onNav('new-match')}>
                  + Start Your First Match
                </button>
              )}
            </div>
          ) : (
            <div style={styles.list}>
              {recentMatches.map((match) => (
                <div key={match.id} style={styles.item}>
                  <div>
                    <strong style={styles.teamName}>{match.team_a} vs {match.team_b}</strong>
                    <div style={styles.meta}>Status: {match.status}</div>
                  </div>
                </div>
              ))}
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
  header: {
    marginBottom: '24px',
  },
  title: {
    fontSize: '26px',
    fontWeight: '800',
    color: '#0e2418',
    margin: 0,
  },
  subtitle: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '4px 0 0 0',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
    marginBottom: '32px',
  },
  statCard: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '14px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  statIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#f5f7f4',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNum: {
    fontSize: '28px',
    fontWeight: '800',
    color: '#0e2418',
  },
  statLabel: {
    fontSize: '13px',
    color: '#6b7280',
  },
  quickActionsSection: {
    marginBottom: '32px',
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#0e2418',
    marginBottom: '16px',
  },
  qaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '16px',
  },
  qaBtn: {
    padding: '18px 24px',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  cardTitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '700',
    color: '#0e2418',
  },
  viewAllBtn: {
    background: 'none',
    border: 'none',
    color: '#3f6212',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '14px',
  },
  emptyContainer: {
    padding: '32px 0',
    textAlign: 'center',
  },
  emptyText: {
    color: '#6b7280',
    margin: '0 0 16px 0',
    fontSize: '14px',
  },
  emptyBtn: {
    backgroundColor: '#b7e849',
    color: '#0e2418',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  item: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderRadius: '10px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
  },
  teamName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  meta: {
    fontSize: '13px',
    color: '#6b7280',
    marginTop: '4px',
  },
};
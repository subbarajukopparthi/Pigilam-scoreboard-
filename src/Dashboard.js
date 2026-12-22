import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function Dashboard({ onNav, currentRole = 'organizer' }) {
  const [stats, setStats] = useState({ totalMatches: 0, completed: 0, upcoming: 0 });
  const [loading, setLoading] = useState(true);
  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('status');
      if (!error && data) {
        setStats({
          totalMatches: data.length,
          completed: data.filter((m) => m.status === 'completed').length,
          upcoming: data.filter((m) => m.status !== 'completed').length,
        });
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', fontFamily: "'Segoe UI', Roboto, sans-serif", color: '#0e2418' }}>
        Loading Pigilam Dashboard...
      </div>
    );
  }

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
          <div
            style={{ ...styles.navItem, ...styles.navItemActive }}
            onClick={() => onNav && onNav('dashboard')}
          >
            Dashboard
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav && onNav('new-match')}>
              + New Match
            </div>
          )}
          <div style={styles.navItem} onClick={() => onNav && onNav('scoreboard')}>
            Live Scoreboard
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
          <div style={styles.navItem} onClick={() => onNav && onNav('stats')}>
            Player Stats
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('history')}>
            Match History
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('profile')}>
            My Profile
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.headerRow}>
          <div>
            <div style={styles.titleRow}>
              <h1 style={styles.pageTitle}>
                {isOrganizer ? 'Organizer Dashboard' : 'Player Dashboard'}
              </h1>
              <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
                {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
              </span>
            </div>
            <p style={styles.pageSubtitle}>
              {isOrganizer
                ? 'Manage matches, tournaments, teams, and club overview.'
                : 'Track live scores, upcoming fixtures, and your personal stats.'}
            </p>
          </div>

          {isOrganizer && (
            <button
              onClick={() => onNav && onNav('new-match')}
              style={styles.newMatchBtn}
            >
              + Create New Match
            </button>
          )}
        </div>

        {/* Summary Stats */}
        <div style={styles.grid}>
          <div style={styles.card}>
            <div style={styles.cardLabel}>Total Matches</div>
            <div style={styles.stat}>{stats.totalMatches}</div>
          </div>
          <div style={styles.card}>
            <div style={styles.cardLabel}>Completed Matches</div>
            <div style={styles.stat}>{stats.completed}</div>
          </div>
          <div style={styles.card}>
            <div style={styles.cardLabel}>Upcoming Fixtures</div>
            <div style={styles.stat}>{stats.upcoming}</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={styles.quickSection}>
          <h2 style={styles.sectionTitle}>Quick Actions</h2>
          <div style={styles.quickGrid}>
            {isOrganizer ? (
              <>
                <button onClick={() => onNav && onNav('new-match')} style={styles.quickBtnPrimary}>
                  🏏 Start New Match
                </button>
                <button onClick={() => onNav && onNav('scoreboard')} style={styles.quickBtn}>
                  📺 Open Live Scoreboard
                </button>
                <button onClick={() => onNav && onNav('tournaments')} style={styles.quickBtn}>
                  🏆 Manage Tournaments
                </button>
                <button onClick={() => onNav && onNav('roster')} style={styles.quickBtn}>
                  👤 Add Player
                </button>
                <button onClick={() => onNav && onNav('teams')} style={styles.quickBtn}>
                  🛡️ Manage Teams
                </button>
              </>
            ) : (
              <>
                <button onClick={() => onNav && onNav('scoreboard')} style={styles.quickBtnPrimary}>
                  📺 Watch Live Scoreboard
                </button>
                <button onClick={() => onNav && onNav('tournaments')} style={styles.quickBtn}>
                  🏆 View Tournaments
                </button>
                <button onClick={() => onNav && onNav('profile')} style={styles.quickBtn}>
                  👤 My Profile
                </button>
                <button onClick={() => onNav && onNav('stats')} style={styles.quickBtn}>
                  📊 Player Stats
                </button>
                <button onClick={() => onNav && onNav('schedule')} style={styles.quickBtn}>
                  📅 Match Schedule
                </button>
              </>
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
  main: {
    flex: 1,
    padding: '32px 40px',
    maxWidth: '1060px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '28px',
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
  newMatchBtn: {
    padding: '12px 20px',
    backgroundColor: '#b7e849',
    color: '#0e2418',
    border: 'none',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '18px',
    marginBottom: '28px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardLabel: {
    fontSize: '13px',
    color: '#6b7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  stat: {
    fontSize: '32px',
    fontWeight: '800',
    color: '#0e2418',
    marginTop: '8px',
  },
  quickSection: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#111827',
  },
  quickGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '12px',
  },
  quickBtnPrimary: {
    padding: '14px 16px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    textAlign: 'left',
  },
  quickBtn: {
    padding: '14px 16px',
    backgroundColor: '#f9fafb',
    color: '#111827',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
    textAlign: 'left',
  },
};
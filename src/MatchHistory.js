import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function MatchHistory({ onNav, currentRole = 'organizer' }) {
  const [completedMatches, setCompletedMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchCompletedMatches();
  }, []);

  const fetchCompletedMatches = async () => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .eq('status', 'completed')
        .order('match_date', { ascending: false });

      if (error) console.error('Error fetching history:', error);
      else setCompletedMatches(data || []);
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Date N/A';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getMatchResult = (match) => {
    const scoreA = parseInt(match.team_a_score, 10) || 0;
    const scoreB = parseInt(match.team_b_score, 10) || 0;
    const teamA = match.team_a || 'Pigilam A';
    const teamB = match.team_b || 'Pigilam B';

    if (scoreA > scoreB) return `${teamA} won by ${scoreA - scoreB} runs`;
    if (scoreB > scoreA) return `${teamB} won by ${scoreB - scoreA} runs`;
    return 'Match Tied';
  };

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
        <div style={{ ...styles.navItem, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }} onClick={() => onNav && onNav('scoreboard')}>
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
        <div style={styles.navItem} onClick={() => onNav && onNav('stats')}>
          Player Stats
        </div>
        <div
          style={{ ...styles.navItem, ...styles.navItemActive }}
          onClick={() => onNav && onNav('history')}
        >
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
            Loading Pigilam Match History...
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
          <strong style={{ color: '#111827' }}>Match History</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>Match History</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Archive of completed Pigilam Cricket Club matches and results.
          </p>
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>
            Completed Matches ({completedMatches.length})
          </h2>

          {completedMatches.length === 0 ? (
            <p style={{ color: '#6b7280', margin: 0 }}>
              No completed matches yet. Completed matches will appear here automatically.
            </p>
          ) : (
            <div style={styles.list}>
              {completedMatches.map((match) => {
                const teamA = match.team_a || 'Pigilam A';
                const teamB = match.team_b || 'Pigilam B';
                return (
                  <div key={match.id} style={styles.item}>
                    <div style={styles.itemLeft}>
                      <div style={styles.teamName}>
                        {teamA} <span style={styles.vsText}>vs</span> {teamB}
                      </div>
                      <div style={styles.meta}>
                        {formatDate(match.match_date)} &bull; Venue: {match.venue || 'N/A'}
                      </div>
                      <span style={styles.resultBadge}>{getMatchResult(match)}</span>
                    </div>

                    <div style={styles.scoreResult}>
                      <div>
                        <span style={styles.teamTag}>{teamA}:</span>{' '}
                        {match.team_a_score || 0}/{match.team_a_wickets || 0}
                      </div>
                      <div>
                        <span style={styles.teamTag}>{teamB}:</span>{' '}
                        {match.team_b_score || 0}/{match.team_b_wickets || 0}
                      </div>
                    </div>
                  </div>
                );
              })}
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
    gap: '16px',
    flexWrap: 'wrap',
  },
  itemLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  teamName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  vsText: {
    color: '#6b7280',
    fontWeight: '500',
    margin: '0 4px',
  },
  meta: {
    fontSize: '13px',
    color: '#6b7280',
  },
  resultBadge: {
    alignSelf: 'flex-start',
    marginTop: '2px',
    padding: '3px 10px',
    borderRadius: '999px',
    backgroundColor: '#ecfccb',
    color: '#3f6212',
    fontSize: '12px',
    fontWeight: '700',
  },
  scoreResult: {
    fontWeight: '800',
    fontSize: '15px',
    color: '#0e2418',
    textAlign: 'right',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  teamTag: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: '13px',
  },
};
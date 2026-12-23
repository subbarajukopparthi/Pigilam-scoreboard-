import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function CreateNewMatch({ onNav, currentRole = 'organizer' }) {
  const [teamA, setTeamA] = useState('');
  const [teamB, setTeamB] = useState('');
  const [overs, setOvers] = useState('20');
  const [venue, setVenue] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [recentMatches, setRecentMatches] = useState([]);

  const isOrganizer = currentRole === 'organizer';

  const fetchRecentMatches = async () => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .order('id', { ascending: false })
        .limit(5);

      if (!error && data) {
        setRecentMatches(data);
      }
    } catch (err) {
      console.error('Error fetching recent matches:', err);
    }
  };

  useEffect(() => {
    fetchRecentMatches();
  }, []);

  const handleCreateMatch = async (e) => {
    e.preventDefault();
    if (!isOrganizer) return;

    const cleanTeamA = teamA.trim();
    const cleanTeamB = teamB.trim();

    if (!cleanTeamA || !cleanTeamB) {
      setFeedback({ type: 'error', text: 'Please enter both Team A and Team B names.' });
      return;
    }
    if (cleanTeamA.toLowerCase() === cleanTeamB.toLowerCase()) {
      setFeedback({ type: 'error', text: 'Team A and Team B names must be different.' });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      const { error } = await supabase.from('matches').insert([
        {
          team_a: cleanTeamA,
          team_b: cleanTeamB,
          overs: Number(overs),
          venue: venue.trim() || null,
          status: 'upcoming',
          current_innings: 1,
          match_date: new Date().toISOString().split('T')[0],
        },
      ]);

      if (error) throw error;

      setFeedback({ type: 'success', text: 'New match created successfully! Redirecting to Live Scoreboard...' });
      fetchRecentMatches();
      setTimeout(() => {
        if (onNav) onNav('scoreboard');
      }, 900);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `Failed to create match: ${err.message || 'Please try again.'}`,
      });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFormCancel = () => {
    setTeamA('');
    setTeamB('');
    setOvers('20');
    setVenue('');
    setFeedback({ type: '', text: '' });
    if (onNav) onNav('dashboard');
  };

  const handleCancelMatch = async (matchId) => {
    if (!isOrganizer) return;
    const confirmed = window.confirm('Are you sure you want to cancel this match?');
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('matches')
        .update({ status: 'cancelled' })
        .eq('id', matchId);

      if (error) throw error;

      setFeedback({ type: 'success', text: 'Match cancelled successfully.' });
      fetchRecentMatches();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `Failed to cancel match: ${err.message || 'Please try again.'}`,
      });
    }
  };

  const handleDeleteMatch = async (matchId) => {
    if (!isOrganizer) return;
    const confirmed = window.confirm('Are you sure you want to PERMANENTLY delete this match record?');
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', matchId);

      if (error) throw error;

      setFeedback({ type: 'success', text: 'Match permanently deleted.' });
      fetchRecentMatches();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `Failed to delete match: ${err.message || 'Please try again.'}`,
      });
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
          <div style={styles.navItem} onClick={() => onNav && onNav('dashboard')}>
            Dashboard
          </div>
          {isOrganizer && (
            <div
              style={{ ...styles.navItem, ...styles.navItemActive }}
              onClick={() => onNav && onNav('new-match')}
            >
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
          <strong style={{ color: '#111827' }}>Create New Match</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>Create New Match</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Enter team names, overs, and venue to start a new Pigilam Cricket Club match.
          </p>
        </div>

        {feedback.text && (
          <div
            style={
              feedback.type === 'error' ? styles.errorBanner : styles.successBanner
            }
          >
            {feedback.text}
          </div>
        )}

        {isOrganizer ? (
          <div style={styles.card}>
            <form onSubmit={handleCreateMatch} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Team A (Your Village / Team Name) *</label>
                <input
                  type="text"
                  placeholder="e.g., Pigilam XI"
                  value={teamA}
                  onChange={(e) => setTeamA(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Team B (Opponent Village / Team Name) *</label>
                <input
                  type="text"
                  placeholder="e.g., Opponent Village XI"
                  value={teamB}
                  onChange={(e) => setTeamB(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Overs</label>
                <input
                  type="number"
                  value={overs}
                  onChange={(e) => setOvers(e.target.value)}
                  style={styles.input}
                  min="1"
                  max="50"
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Venue (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., Ground or Stadium Name"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={styles.btnRow}>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...styles.submitBtn,
                    opacity: loading ? 0.7 : 1,
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? 'Creating...' : '+ Create & Start Match'}
                </button>
                <button
                  type="button"
                  onClick={handleFormCancel}
                  disabled={loading}
                  style={styles.cancelFormBtn}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div style={styles.viewOnlyCard}>
            <strong>View-Only Mode:</strong> Only organizers can create new matches.
          </div>
        )}

        {/* Recent Matches with Cancel & Delete Options */}
        {recentMatches.length > 0 && (
          <div style={{ ...styles.card, marginTop: '24px' }}>
            <h2 style={styles.sectionTitle}>Recent Matches</h2>
            <div style={styles.matchList}>
              {recentMatches.map((m) => (
                <div key={m.id} style={styles.matchItem}>
                  <div>
                    <div style={styles.matchTeams}>
                      {m.team_a} vs {m.team_b}
                    </div>
                    <div style={styles.matchMeta}>
                      {m.overs} Overs {m.venue ? `• ${m.venue}` : ''}
                    </div>
                  </div>
                  <div style={styles.matchActions}>
                    <span
                      style={
                        m.status === 'cancelled'
                          ? styles.cancelledBadge
                          : styles.statusBadge
                      }
                    >
                      {(m.status || 'upcoming').toUpperCase()}
                    </span>
                    {isOrganizer && (
                      <>
                        {m.status !== 'cancelled' && m.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => handleCancelMatch(m.id)}
                            style={styles.cancelMatchBtn}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteMatch(m.id)}
                          style={styles.deleteMatchBtn}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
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
  successBanner: {
    padding: '12px 16px',
    borderRadius: '10px',
    backgroundColor: '#ecfccb',
    border: '1px solid #bef264',
    color: '#3f6212',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '20px',
    maxWidth: '580px',
  },
  errorBanner: {
    padding: '12px 16px',
    borderRadius: '10px',
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '20px',
    maxWidth: '580px',
  },
  viewOnlyCard: {
    backgroundColor: '#f9fafb',
    borderRadius: '12px',
    padding: '14px 18px',
    border: '1px solid #e5e7eb',
    color: '#4b5563',
    fontSize: '14px',
    maxWidth: '580px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    maxWidth: '580px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    boxSizing: 'border-box',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
    backgroundColor: '#ffffff',
    outline: 'none',
  },
  btnRow: {
    display: 'flex',
    gap: '12px',
    marginTop: '6px',
  },
  submitBtn: {
    flex: 1,
    padding: '12px 20px',
    backgroundColor: '#b7e849',
    color: '#0e2418',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '15px',
  },
  cancelFormBtn: {
    padding: '12px 20px',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  sectionTitle: {
    margin: '0 0 14px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  matchList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  matchItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 14px',
    borderRadius: '10px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    gap: '12px',
    flexWrap: 'wrap',
  },
  matchTeams: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#111827',
  },
  matchMeta: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '2px',
  },
  matchActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  statusBadge: {
    fontSize: '11px',
    fontWeight: '700',
    padding: '4px 8px',
    borderRadius: '6px',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
  },
  cancelledBadge: {
    fontSize: '11px',
    fontWeight: '700',
    padding: '4px 8px',
    borderRadius: '6px',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
  },
  cancelMatchBtn: {
    padding: '6px 12px',
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  deleteMatchBtn: {
    padding: '6px 12px',
    backgroundColor: '#f87171',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
};
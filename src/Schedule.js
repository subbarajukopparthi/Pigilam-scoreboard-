import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Plus } from 'lucide-react';
export default function Schedule({ onNav, currentRole = 'organizer' }) {
  const [scheduleList, setScheduleList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [teamA, setTeamA] = useState('');
  const [teamB, setTeamB] = useState('');
  const [overs, setOvers] = useState('20');
  const [venue, setVenue] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .eq('status', 'upcoming')
        .order('match_date', { ascending: true });

      if (error) {
        console.error('Supabase matches error:', error.message);
      }
      setScheduleList(data || []);
    } catch (err) {
      console.error('Error fetching schedule:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    if (!isOrganizer) return;
    if (!teamA.trim() || !teamB.trim()) return;
    if (teamA.trim().toLowerCase() === teamB.trim().toLowerCase()) {
      alert('Team A మరియు Team B పేర్లు వేరుగా ఉండాలి!');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('matches').insert([{
        team_a: teamA.trim(),
        team_b: teamB.trim(),
        overs: Number(overs),
        venue: venue.trim() || 'TBD',
        match_date: matchDate || null,
        status: 'upcoming',
        current_innings: 1
      }]);

      if (error) {
        console.error('Insert match error:', error.message);
        alert('Error: ' + error.message);
        return;
      }

      setShowModal(false);
      setTeamA('');
      setTeamB('');
      setOvers('20');
      setVenue('');
      setMatchDate('');
      fetchSchedule();
    } catch (err) {
      console.error('Error adding schedule:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Date TBD';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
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
          <div style={styles.navItem} onClick={() => onNav('dashboard')}>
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
          <div style={styles.navItem} onClick={() => onNav('roster')}>
            Player Roster
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav('teams')}>
              Team Division
            </div>
          )}
          <div
            style={{ ...styles.navItem, ...styles.navItemActive }}
            onClick={() => onNav('schedule')}
          >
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
        <div style={styles.topBar}>
          <span style={{ color: '#6b7280' }}>Clubhouse &rsaquo; </span>
          <strong style={{ color: '#111827' }}>Schedule</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>Match Schedule</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Upcoming fixtures and scheduled matches for Pigilam Cricket Club.
          </p>
          {isOrganizer && (
            <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
              <Plus size={18} /> Add Schedule
            </button>
          )}
        </div>

        <div style={styles.card}>
          {loading ? (
            <p style={styles.emptyText}>Loading schedule...</p>
          ) : scheduleList.length === 0 ? (
            <div style={styles.emptyCard}>
              No scheduled matches. Click "Add Schedule" to schedule a game.
            </div>
          ) : (
            <div style={styles.list}>
              {scheduleList.map((m) => (
                <div key={m.id} style={styles.listItem}>
                  <div>
                    <h3 style={styles.matchTeams}>{m.team_a} vs {m.team_b}</h3>
                    <p style={styles.venueText}>
                      {formatDate(m.match_date)} • {m.venue || 'Venue TBD'} • {m.overs || 20} Overs
                    </p>
                  </div>
                  <span style={styles.statusBadge}>{(m.status || 'upcoming').toUpperCase()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div style={styles.modalBackdrop}>
            <div style={styles.modal}>
              <h2 style={styles.modalTitle}>Schedule New Match</h2>

              <form onSubmit={handleAddSchedule} style={styles.form}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Team A Name *</label>
                  <input
                    type="text"
                    placeholder="Enter Team A Name"
                    value={teamA}
                    onChange={(e) => setTeamA(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Team B Name *</label>
                  <input
                    type="text"
                    placeholder="Enter Team B Name"
                    value={teamB}
                    onChange={(e) => setTeamB(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Match Date</label>
                  <input
                    type="date"
                    value={matchDate}
                    onChange={(e) => setMatchDate(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Overs *</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    placeholder="20"
                    value={overs}
                    onChange={(e) => setOvers(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Venue</label>
                  <input
                    type="text"
                    placeholder="e.g. Ground Name"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div style={styles.actions}>
                  <button
                    type="button"
                    style={styles.cancelBtn}
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={styles.submitBtn}
                  >
                    {submitting ? 'Adding...' : 'Add Schedule'}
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
    justifyContent: 'space-between',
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
  primaryBtn: {
    backgroundColor: '#10b981',
    color: '#ffffff',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '13px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
  },
  emptyCard: {
    color: '#6b7280',
    fontSize: '14px',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: '14px',
    margin: 0,
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  listItem: {
    padding: '16px',
    borderRadius: '10px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchTeams: {
    margin: 0,
    fontSize: '16px',
    color: '#111827',
  },
  venueText: {
    margin: '4px 0 0 0',
    fontSize: '13px',
    color: '#6b7280',
  },
  statusBadge: {
    backgroundColor: '#d1fae5',
    color: '#065f46',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: '700',
  },
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '16px',
  },
  modal: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '14px',
    maxWidth: '400px',
    width: '100%',
  },
  modalTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    color: '#0e2418',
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
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
  },
  cancelBtn: {
    padding: '8px 16px',
    backgroundColor: '#f3f4f6',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  submitBtn: {
    padding: '8px 16px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    cursor: 'pointer',
  },
};
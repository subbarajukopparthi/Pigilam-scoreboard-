import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Search, Trophy, Eye, Trash2, X, Calendar, MapPin } from 'lucide-react';

export default function MatchHistory({ onNav, currentRole = 'organizer' }) {
  const [completedMatches, setCompletedMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchCompletedMatches();
  }, []);

  const fetchCompletedMatches = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .eq('status', 'completed')
        .order('match_date', { ascending: false });

      if (error) {
        console.error('Error fetching history:', error);
        setFeedback({ type: 'error', text: 'Failed to load match history.' });
      } else {
        setCompletedMatches(data || []);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMatch = async (matchId) => {
    if (!isOrganizer) return;
    const confirmed = window.confirm('Are you sure you want to permanently delete this match record?');
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', matchId);

      if (error) throw error;

      setCompletedMatches((prev) => prev.filter((m) => m.id !== matchId));
      if (selectedMatch?.id === matchId) setSelectedMatch(null);
      setFeedback({ type: 'success', text: 'Match record deleted successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: `Failed to delete: ${err.message}` });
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

  const filteredMatches = completedMatches.filter((m) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (m.team_a || '').toLowerCase().includes(q) ||
      (m.team_b || '').toLowerCase().includes(q) ||
      (m.venue || '').toLowerCase().includes(q)
    );
  });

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
            Archive of completed Pigilam Cricket Club matches, results, and match summaries.
          </p>
        </div>

        {feedback.text && (
          <div style={feedback.type === 'error' ? styles.errorBanner : styles.successBanner}>
            {feedback.text}
          </div>
        )}

        <div style={styles.card}>
          <div style={styles.cardHeaderRow}>
            <h2 style={styles.cardTitle}>
              Completed Matches ({filteredMatches.length})
            </h2>

            {/* Search / Filter Input */}
            <div style={styles.searchBox}>
              <Search size={15} color="#6b7280" />
              <input
                type="text"
                placeholder="Search team or venue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={styles.searchInput}
              />
            </div>
          </div>

          {filteredMatches.length === 0 ? (
            <p style={{ color: '#6b7280', margin: 0 }}>
              {searchQuery
                ? 'No matches found for your search.'
                : 'No completed matches yet. Completed matches will appear here automatically.'}
            </p>
          ) : (
            <div style={styles.list}>
              {filteredMatches.map((match) => {
                const teamA = match.team_a || 'Pigilam A';
                const teamB = match.team_b || 'Pigilam B';
                return (
                  <div key={match.id} style={styles.item}>
                    <div style={styles.itemLeft}>
                      <div style={styles.teamName}>
                        {teamA} <span style={styles.vsText}>vs</span> {teamB}
                      </div>
                      <div style={styles.meta}>
                        {formatDate(match.match_date)} &bull; {match.overs ? `${match.overs} Overs` : 'Overs N/A'} &bull; Venue: {match.venue || 'N/A'}
                      </div>
                      <div style={styles.badgesRow}>
                        <span style={styles.resultBadge}>{getMatchResult(match)}</span>
                        {match.player_of_the_match && (
                          <span style={styles.potmBadge}>
                            <Trophy size={12} /> POTM: {match.player_of_the_match}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={styles.itemRight}>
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

                      <div style={styles.actionBtns}>
                        <button
                          type="button"
                          style={styles.viewBtn}
                          onClick={() => setSelectedMatch(match)}
                        >
                          <Eye size={14} /> Details
                        </button>
                        {isOrganizer && (
                          <button
                            type="button"
                            style={styles.deleteBtn}
                            onClick={() => handleDeleteMatch(match.id)}
                            title="Delete Match"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Match Details Modal */}
        {selectedMatch && (
          <div style={styles.modalBackdrop} onClick={() => setSelectedMatch(null)}>
            <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <div>
                  <h2 style={styles.modalTitle}>
                    {selectedMatch.team_a || 'Pigilam A'} vs {selectedMatch.team_b || 'Pigilam B'}
                  </h2>
                  <div style={styles.modalMeta}>
                    <span style={styles.metaChip}>
                      <Calendar size={13} /> {formatDate(selectedMatch.match_date)}
                    </span>
                    <span style={styles.metaChip}>
                      <MapPin size={13} /> {selectedMatch.venue || 'Venue N/A'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  style={styles.closeBtn}
                  onClick={() => setSelectedMatch(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={styles.modalResultBanner}>
                {getMatchResult(selectedMatch)}
              </div>

              <div style={styles.modalScoreGrid}>
                <div style={styles.modalScoreBox}>
                  <div style={styles.modalTeamLabel}>{selectedMatch.team_a || 'Pigilam A'}</div>
                  <div style={styles.modalBigScore}>
                    {selectedMatch.team_a_score || 0}/{selectedMatch.team_a_wickets || 0}
                  </div>
                  <div style={styles.modalOvers}>
                    {selectedMatch.overs ? `Max ${selectedMatch.overs} Overs` : ''}
                  </div>
                </div>

                <div style={styles.modalScoreBox}>
                  <div style={styles.modalTeamLabel}>{selectedMatch.team_b || 'Pigilam B'}</div>
                  <div style={styles.modalBigScore}>
                    {selectedMatch.team_b_score || 0}/{selectedMatch.team_b_wickets || 0}
                  </div>
                  <div style={styles.modalOvers}>
                    {selectedMatch.overs ? `Max ${selectedMatch.overs} Overs` : ''}
                  </div>
                </div>
              </div>

              {selectedMatch.player_of_the_match && (
                <div style={styles.modalPotmBox}>
                  <Trophy size={18} color="#854d0e" />
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#854d0e', textTransform: 'uppercase' }}>
                      Player of the Match
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '700', color: '#422006' }}>
                      {selectedMatch.player_of_the_match}
                    </div>
                  </div>
                </div>
              )}

              <div style={styles.modalFooter}>
                <button
                  type="button"
                  style={styles.closePrimaryBtn}
                  onClick={() => setSelectedMatch(null)}
                >
                  Close
                </button>
              </div>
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
  successBanner: {
    padding: '12px 16px',
    borderRadius: '10px',
    backgroundColor: '#ecfccb',
    border: '1px solid #bef264',
    color: '#3f6212',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '20px',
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
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
  },
  cardTitle: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    backgroundColor: '#f9fafb',
  },
  searchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: '13px',
    color: '#111827',
    width: '180px',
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
  itemRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    flexWrap: 'wrap',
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
  badgesRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    marginTop: '2px',
  },
  resultBadge: {
    padding: '3px 10px',
    borderRadius: '999px',
    backgroundColor: '#ecfccb',
    color: '#3f6212',
    fontSize: '12px',
    fontWeight: '700',
  },
  potmBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 10px',
    borderRadius: '999px',
    backgroundColor: '#fef9c3',
    color: '#854d0e',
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
  actionBtns: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  viewBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    padding: '7px 12px',
    backgroundColor: '#ffffff',
    color: '#0e2418',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  deleteBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '7px 9px',
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
    maxWidth: '480px',
    width: '100%',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px',
    gap: '12px',
  },
  modalTitle: {
    margin: 0,
    fontSize: '20px',
    fontWeight: '800',
    color: '#0e2418',
  },
  modalMeta: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    marginTop: '6px',
  },
  metaChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '12px',
    color: '#6b7280',
  },
  closeBtn: {
    background: '#f3f4f6',
    border: 'none',
    borderRadius: '8px',
    padding: '6px',
    cursor: 'pointer',
    color: '#374151',
  },
  modalResultBanner: {
    padding: '10px 14px',
    borderRadius: '10px',
    backgroundColor: '#ecfccb',
    color: '#3f6212',
    fontWeight: '700',
    fontSize: '14px',
    textAlign: 'center',
    marginBottom: '16px',
  },
  modalScoreGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginBottom: '16px',
  },
  modalScoreBox: {
    padding: '16px',
    borderRadius: '10px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    textAlign: 'center',
  },
  modalTeamLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: '6px',
  },
  modalBigScore: {
    fontSize: '24px',
    fontWeight: '800',
    color: '#0e2418',
  },
  modalOvers: {
    fontSize: '11px',
    color: '#6b7280',
    marginTop: '4px',
  },
  modalPotmBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '10px',
    backgroundColor: '#fef9c3',
    border: '1px solid #fde047',
    marginBottom: '16px',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  closePrimaryBtn: {
    padding: '9px 20px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '13px',
    cursor: 'pointer',
  },
};
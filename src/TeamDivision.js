import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Shield, Plus, Users, Trash2, UserPlus, UserMinus, X } from 'lucide-react';

const COLOR_SWATCHES = [
  '#0e2418', '#b7e849', '#ef4444', '#f59e0b',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'
];

export default function TeamDivision({ onNav, currentRole = 'organizer' }) {
  const [teams, setTeams] = useState([]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [name, setName] = useState('');
  const [homeGround, setHomeGround] = useState('');
  const [teamColor, setTeamColor] = useState('#0e2418');
  const [customColor, setCustomColor] = useState('#0e2418');
  const [formLoading, setFormLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [teamsRes, playersRes] = await Promise.all([
        supabase.from('teams').select('*').order('name', { ascending: true }),
        supabase.from('players').select('*').order('name', { ascending: true })
      ]);

      if (!teamsRes.error) setTeams(teamsRes.data || []);
      if (!playersRes.error) setPlayers(playersRes.data || []);
    } catch (err) {
      console.error('Error fetching data:', err);
      setFeedback({ type: 'error', text: 'Failed to load teams or players.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!name.trim() || !isOrganizer) return;

    setFormLoading(true);
    setFeedback({ type: '', text: '' });
    try {
      const { error } = await supabase.from('teams').insert([{
        name: name.trim(),
        home_ground: homeGround.trim() || null,
        color: teamColor
      }]);

      if (error) throw error;

      setShowModal(false);
      setName('');
      setHomeGround('');
      setTeamColor('#0e2418');
      setFeedback({ type: 'success', text: 'New team created successfully!' });
      fetchData();
    } catch (err) {
      console.error('Error creating team:', err);
      setFeedback({ type: 'error', text: `Failed to create team: ${err.message}` });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTeam = async (teamId, teamName) => {
    if (!isOrganizer) return;
    const confirmed = window.confirm(`Are you sure you want to delete "${teamName}"? Players in this team will become unassigned.`);
    if (!confirmed) return;

    try {
      const { error } = await supabase.from('teams').delete().eq('id', teamId);
      if (error) throw error;

      setFeedback({ type: 'success', text: `Team "${teamName}" deleted.` });
      if (selectedTeam?.id === teamId) setSelectedTeam(null);
      fetchData();
    } catch (err) {
      console.error('Error deleting team:', err);
      setFeedback({ type: 'error', text: `Failed to delete team: ${err.message}` });
    }
  };

  const handleAssignPlayer = async (playerId, teamId) => {
    if (!isOrganizer) return;
    setActionLoading(true);
    setFeedback({ type: '', text: '' });
    try {
      const { error } = await supabase
        .from('players')
        .update({ team_id: teamId })
        .eq('id', playerId);

      if (error) throw error;

      setPlayers((prev) =>
        prev.map((p) => (p.id === playerId ? { ...p, team_id: teamId } : p))
      );
    } catch (err) {
      console.error('Error updating player team:', err);
      setFeedback({
        type: 'error',
        text: `Failed to assign player: ${err.message}. Make sure "team_id" column exists in the players table.`
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getTeamPlayers = (teamId) => players.filter((p) => p.team_id === teamId);
  const unassignedPlayers = players.filter((p) => !p.team_id);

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
          <div style={styles.navItem} onClick={() => onNav('dashboard')}>Dashboard</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('new-match')}>+ New Match</div>}
          <div style={styles.navItem} onClick={() => onNav('scoreboard')}>Live Scoreboard</div>
          <div style={styles.navItem} onClick={() => onNav('tournaments')}>Tournaments</div>
          <div style={styles.navItem} onClick={() => onNav('roster')}>Player Roster</div>
          {isOrganizer && <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav('teams')}>Team Division</div>}
          <div style={styles.navItem} onClick={() => onNav('schedule')}>Schedule</div>
          <div style={styles.navItem} onClick={() => onNav('leaderboard')}>Leaderboard</div>
          <div style={styles.navItem} onClick={() => onNav('stats')}>Player Stats</div>
          <div style={styles.navItem} onClick={() => onNav('history')}>Match History</div>
          <div style={styles.navItem} onClick={() => onNav('profile')}>My Profile</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('users')}>User Management</div>}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.headerRow}>
          <div>
            <h1 style={styles.pageTitle}>Team Division</h1>
            <p style={styles.pageSubtitle}>Create village/club teams, customize colors, and assign registered players.</p>
          </div>
          {isOrganizer && (
            <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
              <Plus size={18} /> New Team
            </button>
          )}
        </div>

        {feedback.text && (
          <div style={feedback.type === 'error' ? styles.errorBanner : styles.successBanner}>
            {feedback.text}
          </div>
        )}

        <div style={styles.card}>
          {loading ? (
            <p style={styles.emptyText}>Loading teams...</p>
          ) : teams.length === 0 ? (
            <div style={styles.emptyState}>
              <Shield size={48} color="#9ca3af" />
              <p style={styles.emptyText}>No teams yet. Click below to create one.</p>
              {isOrganizer && (
                <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
                  + New Team
                </button>
              )}
            </div>
          ) : (
            <div style={styles.grid}>
              {teams.map((t) => {
                const teamPlayers = getTeamPlayers(t.id);
                return (
                  <div key={t.id} style={styles.teamCard}>
                    <div style={{ ...styles.colorBand, backgroundColor: t.color || '#0e2418' }} />
                    <div style={styles.teamInfo}>
                      <div style={styles.teamHeaderRow}>
                        <h3 style={styles.teamName}>{t.name}</h3>
                        <span style={styles.playerCountBadge}>
                          <Users size={12} /> {teamPlayers.length}
                        </span>
                      </div>
                      <p style={styles.ground}>{t.home_ground || 'No home ground specified'}</p>

                      {isOrganizer && (
                        <div style={styles.teamActions}>
                          <button
                            type="button"
                            style={styles.manageBtn}
                            onClick={() => setSelectedTeam(t)}
                          >
                            <Users size={14} /> Manage Players
                          </button>
                          <button
                            type="button"
                            style={styles.deleteBtn}
                            onClick={() => handleDeleteTeam(t.id, t.name)}
                            title="Delete Team"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Create Team Modal */}
        {showModal && (
          <div style={styles.modalBackdrop}>
            <div style={styles.modal}>
              <h2 style={styles.modalTitle}>Create New Team</h2>

              <form onSubmit={handleCreateTeam} style={styles.form}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Team / Village Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Pigilam Royals"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Home Ground</label>
                  <input
                    type="text"
                    placeholder="e.g. Village Main Ground"
                    value={homeGround}
                    onChange={(e) => setHomeGround(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Team Color</label>
                  <div style={styles.colorSwatches}>
                    {COLOR_SWATCHES.map(color => (
                      <button
                        type="button"
                        key={color}
                        onClick={() => setTeamColor(color)}
                        style={{
                          ...styles.swatch,
                          backgroundColor: color,
                          outline: teamColor === color ? '2px solid #0e2418' : 'none',
                          outlineOffset: '2px'
                        }}
                      />
                    ))}
                  </div>
                  <div style={styles.customColorBox}>
                    <span>Custom:</span>
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => {
                        setCustomColor(e.target.value);
                        setTeamColor(e.target.value);
                      }}
                      style={styles.colorInput}
                    />
                  </div>
                </div>

                <div style={styles.actions}>
                  <button type="button" style={styles.cancelBtn} onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" disabled={formLoading} style={styles.submitBtn}>
                    {formLoading ? 'Creating...' : '+ Create Team'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Manage Team Players Modal */}
        {selectedTeam && (
          <div style={styles.modalBackdrop}>
            <div style={{ ...styles.modal, maxWidth: '520px' }}>
              <div style={styles.modalHeader}>
                <div>
                  <h2 style={{ ...styles.modalTitle, margin: 0 }}>{selectedTeam.name}</h2>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#6b7280' }}>
                    Assign or remove registered players
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTeam(null)}
                  style={styles.closeIconBtn}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={styles.playerSection}>
                <h4 style={styles.subSectionTitle}>
                  Current Squad ({getTeamPlayers(selectedTeam.id).length})
                </h4>
                {getTeamPlayers(selectedTeam.id).length === 0 ? (
                  <p style={styles.mutedSmall}>No players assigned to this team yet.</p>
                ) : (
                  <div style={styles.playerList}>
                    {getTeamPlayers(selectedTeam.id).map((p) => (
                      <div key={p.id} style={styles.playerRow}>
                        <div>
                          <div style={styles.playerName}>{p.name}</div>
                          <div style={styles.playerMeta}>{p.role || 'Player'}</div>
                        </div>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleAssignPlayer(p.id, null)}
                          style={styles.removePlayerBtn}
                        >
                          <UserMinus size={14} /> Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={styles.playerSection}>
                <h4 style={styles.subSectionTitle}>
                  Available Players ({unassignedPlayers.length})
                </h4>
                {unassignedPlayers.length === 0 ? (
                  <p style={styles.mutedSmall}>All registered players are already assigned to teams.</p>
                ) : (
                  <div style={styles.playerList}>
                    {unassignedPlayers.map((p) => (
                      <div key={p.id} style={styles.playerRow}>
                        <div>
                          <div style={styles.playerName}>{p.name}</div>
                          <div style={styles.playerMeta}>{p.role || 'Player'}</div>
                        </div>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleAssignPlayer(p.id, selectedTeam.id)}
                          style={styles.addPlayerBtn}
                        >
                          <UserPlus size={14} /> Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={styles.actions}>
                <button type="button" style={styles.submitBtn} onClick={() => setSelectedTeam(null)}>
                  Done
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
  main: {
    flex: 1,
    padding: '28px 40px 90px 40px',
    maxWidth: '1060px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  primaryBtn: {
    backgroundColor: '#10b981',
    color: '#ffffff',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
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
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: '16px',
  },
  teamCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    overflow: 'hidden',
  },
  colorBand: {
    height: '12px',
    width: '100%',
  },
  teamInfo: {
    padding: '16px',
  },
  teamHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
  },
  teamName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
    margin: 0,
  },
  playerCountBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '12px',
    fontWeight: '700',
    padding: '3px 8px',
    borderRadius: '999px',
    backgroundColor: '#ecfccb',
    color: '#3f6212',
  },
  ground: {
    fontSize: '13px',
    color: '#6b7280',
    margin: '4px 0 12px 0',
  },
  teamActions: {
    display: 'flex',
    gap: '8px',
    borderTop: '1px solid #f3f4f6',
    paddingTop: '12px',
  },
  manageBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '8px 12px',
    backgroundColor: '#f3f4f6',
    color: '#0e2418',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  deleteBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px 10px',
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
    maxWidth: '450px',
    width: '100%',
    maxHeight: '85vh',
    overflowY: 'auto',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '18px',
  },
  closeIconBtn: {
    background: '#f3f4f6',
    border: 'none',
    borderRadius: '8px',
    padding: '6px',
    cursor: 'pointer',
    color: '#374151',
  },
  modalTitle: {
    margin: '0 0 20px 0',
    fontSize: '20px',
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
  colorSwatches: {
    display: 'flex',
    gap: '10px',
    marginTop: '6px',
  },
  swatch: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
  },
  customColorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '10px',
    fontSize: '13px',
    color: '#374151',
  },
  colorInput: {
    border: 'none',
    width: '32px',
    height: '32px',
    cursor: 'pointer',
    background: 'none',
  },
  playerSection: {
    marginBottom: '18px',
  },
  subSectionTitle: {
    margin: '0 0 10px 0',
    fontSize: '14px',
    fontWeight: '700',
    color: '#0e2418',
  },
  mutedSmall: {
    fontSize: '13px',
    color: '#6b7280',
    margin: 0,
  },
  playerList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxHeight: '180px',
    overflowY: 'auto',
  },
  playerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
  },
  playerName: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
  },
  playerMeta: {
    fontSize: '12px',
    color: '#6b7280',
  },
  addPlayerBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 10px',
    backgroundColor: '#b7e849',
    color: '#0e2418',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  removePlayerBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 10px',
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    marginTop: '8px',
  },
  cancelBtn: {
    padding: '10px 16px',
    backgroundColor: '#f3f4f6',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  submitBtn: {
    padding: '10px 20px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    cursor: 'pointer',
  },
};
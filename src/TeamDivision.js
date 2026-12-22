import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Shield, Plus } from 'lucide-react';

const COLOR_SWATCHES = [
  '#0e2418', '#b7e849', '#ef4444', '#f59e0b',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'
];

export default function TeamDivision({ onNav, currentRole = 'organizer' }) {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState('');
  const [homeGround, setHomeGround] = useState('');
  const [teamColor, setTeamColor] = useState('#0e2418');
  const [customColor, setCustomColor] = useState('#0e2418');
  const [formLoading, setFormLoading] = useState(false);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const { data } = await supabase.from('teams').select('*').order('name', { ascending: true });
      setTeams(data || []);
    } catch (err) {
      console.error('Error fetching teams:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!name.trim() || !isOrganizer) return;

    setFormLoading(true);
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
      fetchTeams();
    } catch (err) {
      console.error('Error creating team:', err);
    } finally {
      setFormLoading(false);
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
            <p style={styles.pageSubtitle}>Manage club teams and customize team colors</p>
          </div>
          {isOrganizer && (
            <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
              <Plus size={18} /> New Team
            </button>
          )}
        </div>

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
              {teams.map((t) => (
                <div key={t.id} style={styles.teamCard}>
                  <div style={{ ...styles.colorBand, backgroundColor: t.color || '#0e2418' }} />
                  <div style={styles.teamInfo}>
                    <h3 style={styles.teamName}>{t.name}</h3>
                    <p style={styles.ground}>{t.home_ground || 'No home ground specified'}</p>
                  </div>
                </div>
              ))}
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
                  <label style={styles.label}>Team Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai Indians"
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
                    placeholder="e.g. Wankhede Stadium"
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
  teamName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
    margin: 0,
  },
  ground: {
    fontSize: '13px',
    color: '#6b7280',
    margin: '4px 0 0 0',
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
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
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
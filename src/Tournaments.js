import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Trophy, Plus, Calendar, Target } from 'lucide-react';

export default function Tournaments({ onNav, currentRole = 'organizer' }) {
  const [tournaments, setTournaments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState('');
  const [format, setFormat] = useState('League (Round Robin)');
  const [overs, setOvers] = useState(20);
  const [description, setDescription] = useState('');
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [formLoading, setFormLoading] = useState(false);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchTournaments();
    fetchTeams();
  }, []);

  const fetchTournaments = async () => {
    try {
      const { data } = await supabase.from('tournaments').select('*');
      setTournaments(data || []);
    } catch (err) {
      console.error('Error fetching tournaments:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeams = async () => {
    try {
      const { data } = await supabase.from('teams').select('id, name');
      setTeams(data || []);
    } catch (err) {
      console.error('Error fetching teams:', err);
    }
  };

  const handleCreateTournament = async (e) => {
    e.preventDefault();
    if (!isOrganizer) return;
    if (!name || selectedTeams.length < 2) return;

    setFormLoading(true);
    try {
      const { data: tourney, error } = await supabase
        .from('tournaments')
        .insert([{
          name,
          format,
          overs_per_match: Number(overs),
          description,
          teams: selectedTeams.map(id => teams.find(t => t.id === id)?.name).filter(Boolean),
          status: 'upcoming'
        }])
        .select()
        .single();

      if (error) throw error;

      // Generate Round Robin Fixtures
      const fixtureMatches = [];
      const teamNames = tourney.teams;
      for (let i = 0; i < teamNames.length; i++) {
        for (let j = i + 1; j < teamNames.length; j++) {
          fixtureMatches.push({
            tournament_id: tourney.id,
            team_a: teamNames[i],
            team_b: teamNames[j],
            overs: Number(overs),
            status: 'upcoming',
            current_innings: 1
          });
        }
      }

      if (fixtureMatches.length > 0) {
        await supabase.from('matches').insert(fixtureMatches);
      }

      setShowModal(false);
      setName('');
      setDescription('');
      setSelectedTeams([]);
      fetchTournaments();
    } catch (err) {
      console.error('Error creating tournament:', err);
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div style={{...styles.layout, fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif"}}>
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
          <div style={styles.navItem} onClick={() => onNav('scoreboard')}>
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav('tournaments')}>Tournaments</div>
          <div style={styles.navItem} onClick={() => onNav('points-table')}>Points Table</div>
          <div style={styles.navItem} onClick={() => onNav('roster')}>Player Roster</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('teams')}>Team Division</div>}
          <div style={styles.navItem} onClick={() => onNav('schedule')}>Schedule</div>
          <div style={styles.navItem} onClick={() => onNav('leaderboard')}>Leaderboard</div>
          <div style={styles.navItem} onClick={() => onNav('stats')}>Player Stats</div>
          <div style={styles.navItem} onClick={() => onNav('history')}>Match History</div>
          <div style={styles.navItem} onClick={() => onNav('profile')}>My Profile</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav('users')}>User Management</div>}
        </nav>
      </aside>

      <main style={styles.main}>
        <div style={styles.headerRow}>
          <div>
            <h1 style={styles.pageTitle}>Tournaments</h1>
            <p style={styles.pageSubtitle}>Manage leagues, championships, and match fixtures</p>
          </div>
          {isOrganizer && (
            <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
              <Plus size={18} /> New Tournament
            </button>
          )}
        </div>

        <div style={styles.card}>
          {loading ? (
            <p style={styles.emptyText}>Loading tournaments...</p>
          ) : tournaments.length === 0 ? (
            <div style={styles.emptyState}>
              <Trophy size={48} color="#9ca3af" />
              <p style={styles.emptyText}>No tournaments yet. Click below to create one.</p>
              {isOrganizer && (
                <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
                  + New Tournament
                </button>
              )}
            </div>
          ) : (
            <div style={styles.grid}>
              {tournaments.map((t) => (
                <div key={t.id} style={styles.tourneyCard}>
                  <div style={styles.tourneyHeader}>
                    <h3 style={styles.tourneyName}>{t.name}</h3>
                    <span style={styles.statusBadge}>{t.status}</span>
                  </div>
                  <p style={styles.desc}>{t.description || 'No description provided'}</p>
                  <div style={styles.meta}>
                    <span><Target size={14} /> {t.format}</span>
                    <span><Calendar size={14} /> {t.overs_per_match} Overs</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showModal && (
          <div style={styles.modalBackdrop}>
            <div style={styles.modal}>
              <h2 style={styles.modalTitle}>New Tournament</h2>
              
              <form onSubmit={handleCreateTournament} style={styles.form}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Tournament Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Premier League 2026"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Format</label>
                  <select value={format} onChange={(e) => setFormat(e.target.value)} style={styles.select}>
                    <option value="League (Round Robin)">League (Round Robin)</option>
                    <option value="Knockout">Knockout</option>
                  </select>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Overs per Match *</label>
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
                  <label style={styles.label}>Description</label>
                  <input
                    type="text"
                    placeholder="Annual club championship"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Select Teams</label>
                  <div style={styles.teamsList}>
                    {teams.map((team) => (
                      <label key={team.id} style={styles.teamCheckbox}>
                        <input
                          type="checkbox"
                          checked={selectedTeams.includes(team.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTeams([...selectedTeams, team.id]);
                            } else {
                              setSelectedTeams(selectedTeams.filter(id => id !== team.id));
                            }
                          }}
                        />
                        {team.name}
                      </label>
                    ))}
                  </div>
                </div>

                <div style={styles.actions}>
                  <button type="button" style={styles.cancelBtn} onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" disabled={formLoading || selectedTeams.length < 2} style={styles.submitBtn}>
                    {formLoading ? 'Creating...' : '+ Create & Generate Fixtures'}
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
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '16px',
  },
  tourneyCard: {
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    padding: '20px',
    borderRadius: '12px',
  },
  tourneyHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  tourneyName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
    margin: 0,
  },
  statusBadge: {
    backgroundColor: '#d1fae5',
    color: '#065f46',
    padding: '2px 8px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: '700',
  },
  desc: {
    fontSize: '13px',
    color: '#6b7280',
    margin: '0 0 16px 0',
  },
  meta: {
    display: 'flex',
    gap: '16px',
    fontSize: '13px',
    color: '#374151',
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
    maxWidth: '500px',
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
  select: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
    backgroundColor: '#ffffff',
  },
  teamsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxHeight: '150px',
    overflowY: 'auto',
    padding: '8px',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
  },
  teamCheckbox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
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
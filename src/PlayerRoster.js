import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';

export default function PlayerRoster({ onNav, currentRole = 'organizer' }) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [role, setRole] = useState('Batsman');
  const [team, setTeam] = useState('');
  const [photo, setPhoto] = useState('');
  const fileInputRef = useRef(null);

  const isOrganizer = currentRole === 'organizer';

  const fetchPlayers = async () => {
    try {
      const { data, error } = await supabase
        .from('players')
        .select('*')
        .order('id', { ascending: true });

      if (error) console.error('Error fetching players:', error);
      else setPlayers(data || []);
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setPhoto('');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddPlayer = async (e) => {
    e.preventDefault();
    if (!name.trim() || !isOrganizer) return;

    const { error } = await supabase
      .from('players')
      .insert([{
        name: name.trim(),
        role,
        team: team.trim() || 'Unassigned',
        photo: photo || null
      }]);

    if (error) {
      alert('Error adding player: ' + error.message);
    } else {
      setName('');
      setRole('Batsman');
      setTeam('');
      setPhoto('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchPlayers();
    }
  };

  const handleDelete = async (id) => {
    if (!isOrganizer) return;
    const confirmed = window.confirm('Are you sure you want to delete this player?');
    if (!confirmed) return;

    const { error } = await supabase.from('players').delete().eq('id', id);
    if (error) {
      alert('Error deleting player: ' + error.message);
    } else {
      fetchPlayers();
    }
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
        <div style={styles.navItem} onClick={() => onNav && onNav('scoreboard')}>
          Live Scoreboard
        </div>
        <div style={styles.navItem} onClick={() => onNav && onNav('tournaments')}>
          Tournaments
        </div>
        <div
          style={{ ...styles.navItem, ...styles.navItemActive }}
          onClick={() => onNav && onNav('roster')}
        >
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
  );

  if (loading) {
    return (
      <div style={styles.layout}>
        {sidebar}
        <main style={styles.main}>
          <div style={{ padding: '16px 0', color: '#0e2418', fontSize: '15px' }}>
            Loading Pigilam Player Roster...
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
          <strong style={{ color: '#111827' }}>Player Roster</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>Player Roster</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Pigilam Cricket Club player directory and squad members.
          </p>
        </div>

        {/* Add Player Form (Organizers only) */}
        {isOrganizer ? (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Add New Player</h2>
            <form onSubmit={handleAddPlayer} style={styles.form}>
              <input
                type="text"
                placeholder="Player Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={styles.input}
                required
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={styles.select}
              >
                <option value="Batsman">Batsman</option>
                <option value="Bowler">Bowler</option>
                <option value="All-Rounder">All-Rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
              <input
                type="text"
                placeholder="Team Name (e.g. Pigilam CC)"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                style={styles.input}
              />
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={styles.fileInput}
              />
              <button type="submit" style={styles.submitBtn}>
                Add Player
              </button>
            </form>

            {photo && (
              <div style={styles.previewBox}>
                <img src={photo} alt="Preview" style={styles.previewImg} />
                <span style={{ fontSize: '13px', color: '#4b5563' }}>Photo selected</span>
              </div>
            )}
          </div>
        ) : (
          <div style={styles.viewOnlyCard}>
            <strong>View-Only Mode:</strong> Only organizers can add or remove players from the squad.
          </div>
        )}

        {/* Players List Table */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Squad Members ({players.length})</h2>
          {players.length === 0 ? (
            <p style={{ color: '#6b7280', margin: 0 }}>No players added yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>#</th>
                    <th style={styles.th}>Photo</th>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Role</th>
                    <th style={styles.th}>Team</th>
                    {isOrganizer && <th style={styles.th}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {players.map((player, index) => (
                    <tr key={player.id}>
                      <td style={styles.td}>{index + 1}</td>
                      <td style={styles.td}>
                        {player.photo ? (
                          <img
                            src={player.photo}
                            alt={player.name}
                            style={styles.avatar}
                          />
                        ) : (
                          <div style={styles.avatarFallback}>
                            {player.name?.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </td>
                      <td style={styles.tdBold}>{player.name}</td>
                      <td style={styles.td}>
                        <span style={styles.roleTag}>{player.role}</span>
                      </td>
                      <td style={styles.td}>
                        <span
                          style={
                            player.team === 'Team A'
                              ? styles.teamATag
                              : player.team === 'Team B'
                              ? styles.teamBTag
                              : styles.teamCTag
                          }
                        >
                          {player.team || 'Unassigned'}
                        </span>
                      </td>
                      {isOrganizer && (
                        <td style={styles.td}>
                          <button
                            onClick={() => handleDelete(player.id)}
                            style={styles.deleteBtn}
                          >
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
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
  viewOnlyCard: {
    backgroundColor: '#f9fafb',
    borderRadius: '12px',
    padding: '14px 18px',
    border: '1px solid #e5e7eb',
    color: '#4b5563',
    fontSize: '14px',
    marginBottom: '24px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    marginBottom: '24px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardTitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  form: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '12px',
    alignItems: 'center',
  },
  input: {
    boxSizing: 'border-box',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
    outline: 'none',
  },
  select: {
    boxSizing: 'border-box',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
    backgroundColor: '#ffffff',
    outline: 'none',
  },
  fileInput: {
    boxSizing: 'border-box',
    padding: '7px 10px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '13px',
    backgroundColor: '#f9fafb',
  },
  submitBtn: {
    padding: '10px 20px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '14px',
  },
  previewBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginTop: '12px',
  },
  previewImg: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #b7e849',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    padding: '12px',
    borderBottom: '2px solid #e5e7eb',
    fontSize: '12px',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  td: {
    padding: '12px',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '14px',
    color: '#374151',
    verticalAlign: 'middle',
  },
  tdBold: {
    padding: '12px',
    borderBottom: '1px solid #e5e7eb',
    fontSize: '14px',
    fontWeight: '600',
    color: '#111827',
    verticalAlign: 'middle',
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #e5e7eb',
  },
  avatarFallback: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '15px',
  },
  roleTag: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
  },
  teamATag: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
  },
  teamBTag: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
  },
  teamCTag: {
    backgroundColor: '#fce7f3',
    color: '#9d174d',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
  },
  deleteBtn: {
    padding: '6px 14px',
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: '600',
  },
};
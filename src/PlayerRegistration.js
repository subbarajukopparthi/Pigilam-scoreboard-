import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';

export default function PlayerRegistration({ onNav, currentRole = 'organizer' }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Batsman');
  const [team, setTeam] = useState('');
  const [photo, setPhoto] = useState(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [players, setPlayers] = useState([]);
  const fileInputRef = useRef(null);
  const formRef = useRef(null);

  const isOrganizer = currentRole === 'organizer';

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .order('name', { ascending: true });

    if (!error && data) {
      setPlayers(data);
    }
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setRole('Batsman');
    setTeam('');
    setPhoto(null);
    setExistingPhotoUrl(null);
    setEditingId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEdit = (player) => {
    setEditingId(player.id);
    setName(player.name || '');
    setPhone(player.phone || '');
    setRole(player.role || 'Batsman');
    setTeam(player.team === 'Unassigned' ? '' : player.team || '');
    setExistingPhotoUrl(player.photo_url || player.photo || null);
    setPhoto(null);
    setFeedback({ type: '', text: '' });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      let photoUrl = existingPhotoUrl;

      if (photo) {
        const fileName = `${Date.now()}-${photo.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('player-photos')
          .upload(fileName, photo);

        if (uploadError) {
          setFeedback({ type: 'error', text: 'Photo upload error: ' + uploadError.message });
          setLoading(false);
          return;
        }

        if (uploadData) {
          const { data: urlData } = supabase.storage
            .from('player-photos')
            .getPublicUrl(uploadData.path);
          photoUrl = urlData.publicUrl;
        }
      }

      const playerPayload = {
        name: name.trim(),
        phone: phone.trim(),
        role,
        team: team.trim() || 'Unassigned',
        photo_url: photoUrl,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from('players')
          .update(playerPayload)
          .eq('id', editingId);

        if (updateError) {
          setFeedback({ type: 'error', text: 'Update error: ' + updateError.message });
        } else {
          setFeedback({ type: 'success', text: 'Player updated successfully!' });
          resetForm();
          fetchPlayers();
        }
      } else {
        const { error: insertError } = await supabase
          .from('players')
          .insert([playerPayload]);

        if (insertError) {
          setFeedback({ type: 'error', text: 'Registration error: ' + insertError.message });
        } else {
          setFeedback({ type: 'success', text: 'Player registered successfully!' });
          resetForm();
          fetchPlayers();
        }
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      setFeedback({ type: 'error', text: 'An unexpected error occurred. Please try again.' });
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
          <div style={styles.navItem} onClick={() => onNav && onNav('dashboard')}>
            Dashboard
          </div>
          {isOrganizer && (
            <div style={styles.navItem} onClick={() => onNav && onNav('new-match')}>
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
          <div
            style={{ ...styles.navItem, ...styles.navItemActive }}
            onClick={() => onNav && onNav('registration')}
          >
            Player Registration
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
          <strong style={{ color: '#111827' }}>Player Registration</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>Player Registration</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Register new Pigilam Cricket Club players with their contact details, team, and photo.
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

        {/* Registration / Edit Form Card */}
        <div ref={formRef} style={styles.card}>
          <h2 style={styles.cardTitle}>
            {editingId ? 'Edit Player Details' : 'New Player Details'}
          </h2>
          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Player Name *</label>
              <input
                type="text"
                placeholder="Enter player full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Phone Number *</label>
              <input
                type="tel"
                placeholder="Enter phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Playing Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={styles.input}
              >
                <option value="Batsman">Batsman</option>
                <option value="Bowler">Bowler</option>
                <option value="All-Rounder">All-Rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Team Name</label>
              <input
                type="text"
                placeholder="e.g. Team A, Team B, Pigilam CC"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Profile Photo (Optional)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files[0] || null)}
                style={styles.fileInput}
              />
            </div>

            <div style={styles.formActions}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  ...styles.submitBtn,
                  opacity: loading ? 0.7 : 1,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading
                  ? editingId
                    ? 'Updating...'
                    : 'Registering...'
                  : editingId
                  ? 'Update Player'
                  : '+ Register Player'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  style={styles.cancelBtn}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Registered Players Grid */}
        <h3 style={styles.sectionHeading}>
          Registered Players ({players.length})
        </h3>
        {players.length === 0 ? (
          <div style={styles.emptyCard}>
            No players registered yet. Use the form above to add players.
          </div>
        ) : (
          <div style={styles.grid}>
            {players.map((p) => {
              const imgSrc = p.photo_url || p.photo;
              return (
                <div key={p.id} style={styles.playerCard}>
                  {imgSrc ? (
                    <img src={imgSrc} alt={p.name} style={styles.avatar} />
                  ) : (
                    <div style={styles.avatarPlaceholder}>
                      {p.name ? p.name.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                  <h4 style={styles.playerName}>{p.name}</h4>
                  <div style={styles.badgesRow}>
                    <span style={styles.roleBadge}>{p.role || 'Player'}</span>
                    <span style={styles.teamBadge}>{p.team || 'Unassigned'}</span>
                  </div>
                  <p style={styles.phoneText}>{p.phone}</p>
                  {isOrganizer && (
                    <button
                      onClick={() => handleEdit(p)}
                      style={styles.editBtn}
                    >
                      Edit
                    </button>
                  )}
                </div>
              );
            })}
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
    maxWidth: '540px',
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
    maxWidth: '540px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '24px',
    border: '1px solid #e5e7eb',
    maxWidth: '540px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardTitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  inputGroup: {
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
  fileInput: {
    fontSize: '13px',
    color: '#374151',
  },
  formActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '6px',
  },
  submitBtn: {
    flex: 1,
    padding: '11px 20px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '14px',
  },
  cancelBtn: {
    padding: '11px 18px',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  sectionHeading: {
    margin: '28px 0 14px 0',
    color: '#0e2418',
    fontSize: '17px',
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '12px',
    border: '1px dashed #d1d5db',
    color: '#6b7280',
    fontSize: '14px',
    textAlign: 'center',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '16px',
  },
  playerCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    padding: '18px 14px',
    borderRadius: '12px',
    textAlign: 'center',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
  },
  avatar: {
    width: '76px',
    height: '76px',
    borderRadius: '50%',
    objectFit: 'cover',
    marginBottom: '10px',
    border: '2px solid #b7e849',
  },
  avatarPlaceholder: {
    width: '76px',
    height: '76px',
    borderRadius: '50%',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '26px',
    fontWeight: '800',
    margin: '0 auto 10px auto',
  },
  playerName: {
    margin: '0 0 6px 0',
    fontSize: '15px',
    color: '#111827',
  },
  badgesRow: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '6px',
    marginBottom: '6px',
  },
  roleBadge: {
    display: 'inline-block',
    backgroundColor: '#ecfccb',
    color: '#3f6212',
    padding: '2px 10px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '700',
  },
  teamBadge: {
    display: 'inline-block',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '2px 10px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '700',
  },
  phoneText: {
    margin: '0 0 10px 0',
    fontSize: '12px',
    color: '#6b7280',
  },
  editBtn: {
    padding: '5px 14px',
    backgroundColor: '#f3f4f6',
    color: '#0e2418',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: '600',
  },
};
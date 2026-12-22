import React, { useState } from 'react';
import { supabase } from './supabaseClient';

export default function UserManagement({ onNav, currentRole = 'organizer' }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('admin');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const isOrganizer = currentRole === 'organizer';
  const PRIMARY_ADMIN_EMAIL = 'subbarajukopparthi@gmail.com';

  const handleAssignRole = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !isOrganizer) return;

    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      // 1. Check if the currently logged-in user is the primary admin
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user || user.email.toLowerCase() !== PRIMARY_ADMIN_EMAIL.toLowerCase()) {
        setFeedback({
          type: 'error',
          text: 'Unauthorized: Only the primary admin can assign roles.',
        });
        setLoading(false);
        return;
      }

      // 2. Protect primary admin account from being modified
      if (trimmedEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
        setFeedback({
          type: 'error',
          text: 'Cannot modify the primary admin account.',
        });
        setLoading(false);
        return;
      }

      // 3. Get user by email
      const { data, error: userError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', trimmedEmail)
        .maybeSingle();

      if (userError || !data) {
        setFeedback({
          type: 'error',
          text: 'User not found. Please enter a valid registered email address.',
        });
        setLoading(false);
        return;
      }

      // 4. Update role directly in 'profiles' table
      const { error: roleError } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', data.id);

      if (roleError) {
        setFeedback({
          type: 'error',
          text: `Failed to update role: ${roleError.message}`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Successfully assigned ${role.toUpperCase()} role to ${trimmedEmail}.`,
        });
        setEmail('');
      }
    } catch (err) {
      console.error('Error:', err);
      setFeedback({
        type: 'error',
        text: 'An unexpected error occurred while updating the role.',
      });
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
            <div
              style={{ ...styles.navItem, ...styles.navItemActive }}
              onClick={() => onNav && onNav('users')}
            >
              User Management
            </div>
          )}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.topBar}>
          <span style={{ color: '#6b7280' }}>Clubhouse &rsaquo; </span>
          <strong style={{ color: '#111827' }}>User Management</strong>
        </div>

        <div style={styles.header}>
          <div style={styles.titleRow}>
            <h1 style={styles.pageTitle}>User Management</h1>
            <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
              {isOrganizer ? 'ORGANIZER' : 'PLAYER'}
            </span>
          </div>
          <p style={styles.pageSubtitle}>
            Manage admin and player permissions for Pigilam Cricket Club.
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
            <h2 style={styles.cardTitle}>Assign User Role</h2>
            <p style={styles.cardDesc}>
              Enter the registered email address of a member to update their access level.
            </p>
            <form onSubmit={handleAssignRole} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>User Email *</label>
                <input
                  type="email"
                  placeholder="Enter user email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={styles.select}
                >
                  <option value="admin">Admin</option>
                  <option value="player">Player</option>
                </select>
              </div>
              <button
                type="submit"
                style={{
                  ...styles.submitBtn,
                  opacity: loading ? 0.7 : 1,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Assign Role'}
              </button>
            </form>
          </div>
        ) : (
          <div style={styles.viewOnlyCard}>
            <strong>View-Only Mode:</strong> Only organizers have permission to manage user roles.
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
  viewOnlyCard: {
    backgroundColor: '#f9fafb',
    borderRadius: '12px',
    padding: '14px 18px',
    border: '1px solid #e5e7eb',
    color: '#4b5563',
    fontSize: '14px',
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
    margin: '0 0 6px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#0e2418',
  },
  cardDesc: {
    margin: '0 0 18px 0',
    fontSize: '13px',
    color: '#6b7280',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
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
  submitBtn: {
    marginTop: '4px',
    padding: '11px 20px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '14px',
  },
};
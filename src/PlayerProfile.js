import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabaseClient';

export default function PlayerProfile({ playerId, onNav, currentRole = 'organizer' }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const isOrganizer = currentRole === 'organizer';

  const fetchProfileData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = playerId || user?.id;

      let profileData = null;
      if (targetUserId) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', targetUserId)
          .maybeSingle();
        profileData = data;
      }

      setProfile({
        full_name:
          profileData?.full_name ||
          user?.user_metadata?.full_name ||
          user?.email?.split('@')[0] ||
          'User',
        email: profileData?.email || user?.email || 'Not provided',
        phone: profileData?.phone || user?.phone || user?.user_metadata?.phone || 'Not provided',
        role: profileData?.role || (isOrganizer ? 'Organizer' : 'Player'),
        avatar_url: profileData?.avatar_url || null,
      });
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  }, [playerId, isOrganizer]);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error logging out:', error.message);
        alert('Logout failed: ' + error.message);
        setLoggingOut(false);
        return;
      }
      if (onNav) {
        onNav('login');
      } else {
        window.location.reload();
      }
    } catch (err) {
      console.error('Unexpected error during logout:', err);
      setLoggingOut(false);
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
          <div style={styles.navItem} onClick={() => onNav && onNav('dashboard')}>Dashboard</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('new-match')}>+ New Match</div>}
          <div
            style={{ ...styles.navItem, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            onClick={() => onNav && onNav('scoreboard')}
          >
            <span>Live Scoreboard</span>
            <span style={styles.liveDot}></span>
          </div>
          <div style={styles.navItem} onClick={() => onNav && onNav('tournaments')}>Tournaments</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('roster')}>Player Roster</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('teams')}>Team Division</div>}
          <div style={styles.navItem} onClick={() => onNav && onNav('schedule')}>Schedule</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('leaderboard')}>Leaderboard</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('stats')}>Player Stats</div>
          <div style={styles.navItem} onClick={() => onNav && onNav('history')}>Match History</div>
          <div style={{ ...styles.navItem, ...styles.navItemActive }} onClick={() => onNav && onNav('profile')}>My Profile</div>
          {isOrganizer && <div style={styles.navItem} onClick={() => onNav && onNav('users')}>User Management</div>}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        {loading ? (
          <p style={styles.loadingText}>Loading profile...</p>
        ) : profile ? (
          <>
            {/* Profile Header */}
            <div style={styles.headerCard}>
              <div style={styles.profileHeader}>
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    style={styles.avatarImg}
                  />
                ) : (
                  <div style={styles.avatar}>
                    {profile.full_name ? profile.full_name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div style={styles.profileInfo}>
                  <div style={styles.nameRow}>
                    <h1 style={styles.profileName}>{profile.full_name}</h1>
                    <span style={styles.roleBadge}>{profile.role.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Account Details Card */}
            <div style={styles.detailsCard}>
              <h3 style={styles.sectionTitle}>Account Details</h3>

              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Full Name</span>
                <span style={styles.detailValue}>{profile.full_name}</span>
              </div>

              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Email Address</span>
                <span style={styles.detailValue}>{profile.email}</span>
              </div>

              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Phone Number</span>
                <span style={styles.detailValue}>{profile.phone}</span>
              </div>

              <div style={{ ...styles.detailRow, borderBottom: 'none' }}>
                <span style={styles.detailLabel}>Account Role</span>
                <span style={{ ...styles.detailValue, textTransform: 'uppercase' }}>{profile.role}</span>
              </div>
            </div>

            {/* Logout Section */}
            <div style={styles.actionCard}>
              <div>
                <h4 style={styles.actionTitle}>Sign Out</h4>
                <p style={styles.actionSub}>Log out of your Pigilam Cricket Club account on this device.</p>
              </div>
              <button
                style={styles.logoutBtn}
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? 'Logging out...' : 'Log Out'}
              </button>
            </div>
          </>
        ) : (
          <p style={styles.loadingText}>Could not load profile information.</p>
        )}
      </main>
    </div>
  );
}

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: 'var(--bg-main, #f5f7f4)',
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
  liveDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#ef4444',
  },
  main: {
    flex: 1,
    padding: '28px 40px 90px 40px',
    maxWidth: '900px',
  },
  loadingText: {
    color: 'var(--text-secondary, #6b7280)',
    fontSize: '15px',
  },
  headerCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    padding: '24px',
    borderRadius: '14px',
    border: '1px solid var(--border-color, #e5e7eb)',
    marginBottom: '20px',
  },
  profileHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
  },
  avatar: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px',
    fontWeight: '700',
    flexShrink: 0,
  },
  avatarImg: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #b7e849',
    flexShrink: 0,
  },
  profileInfo: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  nameRow: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  profileName: {
    margin: 0,
    fontSize: '24px',
    color: 'var(--text-primary, #0e2418)',
    fontWeight: '800',
    display: 'inline-block',
  },
  roleBadge: {
    backgroundColor: '#ecfccb',
    color: '#3f6212',
    padding: '4px 12px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '700',
    textTransform: 'uppercase',
    display: 'inline-block',
  },
  detailsCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    padding: '24px',
    borderRadius: '14px',
    border: '1px solid var(--border-color, #e5e7eb)',
    marginBottom: '20px',
  },
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    color: 'var(--text-primary, #0e2418)',
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 0',
    borderBottom: '1px solid var(--border-color, #f3f4f6)',
    gap: '12px',
    flexWrap: 'wrap',
  },
  detailLabel: {
    fontSize: '14px',
    color: 'var(--text-secondary, #6b7280)',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: '15px',
    color: 'var(--text-primary, #0e2418)',
    fontWeight: '600',
  },
  actionCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    padding: '20px 24px',
    borderRadius: '14px',
    border: '1px solid #fee2e2',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
  },
  actionTitle: {
    margin: 0,
    fontSize: '16px',
    color: '#991b1b',
  },
  actionSub: {
    margin: '4px 0 0 0',
    fontSize: '13px',
    color: 'var(--text-secondary, #6b7280)',
  },
  logoutBtn: {
    padding: '10px 22px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#ef4444',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
};
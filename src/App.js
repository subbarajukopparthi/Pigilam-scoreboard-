import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import { supabase } from './supabaseClient';
import Auth from './Auth';
import Dashboard from './Dashboard';
import Scoreboard from './Scoreboard';
import Schedule from './Schedule';
import PlayerRoster from './PlayerRoster';
import PlayerRegistration from './PlayerRegistration';
import TeamDivision from './TeamDivision';
import Leaderboard from './Leaderboard';
import MatchHistory from './MatchHistory';
import PlayerStats from './PlayerStats';
import UserManagement from './UserManagement';
import CreateNewMatch from './CreateNewMatch';
import RoleSwitcher from './RoleSwitcher';
import Tournaments from './Tournaments';
import PlayerProfile from './PlayerProfile';
import PointsTable from './PointsTable';

export default function App() {
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState('dashboard');
  const [userRole, setUserRole] = useState('player');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  const isPublicLiveView =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('live') === 'true';

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchUserRole = async () => {
      if (!user) {
        setIsAdmin(false);
        setUserRole('player');
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('Error fetching role:', error);
          setIsAdmin(false);
          setUserRole('player');
          return;
        }

        console.log('User Role from Database:', data?.role);

        if (data?.role === 'admin') {
          setIsAdmin(true);
          setUserRole('organizer');
        } else {
          setIsAdmin(false);
          setUserRole('player');
        }
      } catch (err) {
        console.error('Unexpected error:', err);
        setIsAdmin(false);
        setUserRole('player');
      }
    };

    fetchUserRole();
  }, [user]);

  const toggleButton = (
    <button
      onClick={() => setIsDarkMode((prev) => !prev)}
      title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '10px 16px',
        borderRadius: '999px',
        border: '1px solid var(--border-color)',
        backgroundColor: isDarkMode ? '#b7e849' : '#0e2418',
        color: isDarkMode ? '#0e2418' : '#ffffff',
        cursor: 'pointer',
        fontWeight: '600',
        fontSize: '14px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
      }}
    >
      {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
      <span>{isDarkMode ? 'Light' : 'Dark'}</span>
    </button>
  );

  // Allow anyone with ?live=true link to watch live score without logging in
  if (isPublicLiveView) {
    return (
      <>
        <Scoreboard onNav={setActivePage} currentRole="player" />
        {toggleButton}
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Auth />
        {toggleButton}
      </>
    );
  }

  return (
    <div>
      {activePage === 'dashboard' && <Dashboard onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'new-match' && <CreateNewMatch onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'scoreboard' && <Scoreboard onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'tournaments' && <Tournaments onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'points-table' && <PointsTable onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'profile' && <PlayerProfile playerId={user.id} onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'schedule' && <Schedule onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'roster' && <PlayerRoster onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'registration' && <PlayerRegistration onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'teams' && <TeamDivision onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'leaderboard' && <Leaderboard onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'history' && <MatchHistory onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'stats' && <PlayerStats onNav={setActivePage} currentRole={userRole} />}
      {activePage === 'users' && <UserManagement onNav={setActivePage} currentRole={userRole} />}

      {isAdmin && (
        <div style={{ position: 'fixed', bottom: '12px', left: '12px', zIndex: 9999, width: '216px' }}>
          <RoleSwitcher
            currentRole={userRole}
            onSwitchRole={setUserRole}
            isAdmin={isAdmin}
          />
        </div>
      )}

      {toggleButton}
    </div>
  );
}
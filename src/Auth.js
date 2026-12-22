import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import { Mail, Lock, User, Phone, LogIn, UserPlus, KeyRound } from 'lucide-react';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      if (isResetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setMessage('Password reset link sent! Check your email inbox.');
      } else if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              role: 'player',
            },
          },
        });
        if (error) throw error;
        setMessage(
          'Account created! Check your email for the confirmation link (or log in if email confirmation is off).'
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setIsError(true);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.brand}>
          <div style={styles.logoBox}>🏏</div>
          <div style={styles.brandTitle}>PIGILAM</div>
          <div style={styles.brandSub}>CRICKET CLUB</div>
        </div>

        <p style={styles.subtitle}>
          {isResetMode
            ? 'Reset your password'
            : isSignUp
            ? 'Create your player account'
            : 'Sign in to your team'}
        </p>

        <form onSubmit={handleAuth} style={styles.form}>
          {isSignUp && !isResetMode && (
            <>
              <div style={styles.inputGroup}>
                <User size={18} color="#6b7280" />
                <input
                  type="text"
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  style={styles.input}
                />
              </div>

              <div style={styles.inputGroup}>
                <Phone size={18} color="#6b7280" />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  style={styles.input}
                />
              </div>
            </>
          )}

          <div style={styles.inputGroup}>
            <Mail size={18} color="#6b7280" />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          {!isResetMode && (
            <div style={styles.inputGroup}>
              <Lock size={18} color="#6b7280" />
              <input
                type="password"
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                style={styles.input}
              />
            </div>
          )}

          {!isSignUp && !isResetMode && (
            <div style={styles.forgotWrapper}>
              <button
                type="button"
                onClick={() => {
                  setIsResetMode(true);
                  setMessage('');
                  setIsError(false);
                }}
                style={styles.forgotButton}
              >
                Forgot Password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.button,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? (
              'Please wait...'
            ) : isResetMode ? (
              <>
                <KeyRound size={18} /> Send Reset Link
              </>
            ) : isSignUp ? (
              <>
                <UserPlus size={18} /> Sign Up
              </>
            ) : (
              <>
                <LogIn size={18} /> Log In
              </>
            )}
          </button>
        </form>

        {message && (
          <div style={isError ? styles.errorBanner : styles.successBanner}>
            {message}
          </div>
        )}

        <p style={styles.toggleText}>
          {isResetMode ? (
            <>
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsResetMode(false);
                  setMessage('');
                  setIsError(false);
                }}
                style={styles.toggleButton}
              >
                Back to Log In
              </button>
            </>
          ) : (
            <>
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setMessage('');
                  setIsError(false);
                }}
                style={styles.toggleButton}
              >
                {isSignUp ? 'Log In' : 'Sign Up'}
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f7f4',
    padding: '16px',
    fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  card: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: '#ffffff',
    padding: '32px 28px',
    borderRadius: '16px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 4px 16px rgba(14, 36, 24, 0.08)',
  },
  brand: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '8px',
  },
  logoBox: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    backgroundColor: '#0e2418',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
    marginBottom: '10px',
  },
  brandTitle: {
    fontWeight: '800',
    fontSize: '22px',
    color: '#0e2418',
    letterSpacing: '1px',
  },
  brandSub: {
    fontSize: '11px',
    color: '#3f6212',
    fontWeight: '700',
    letterSpacing: '1.5px',
    marginTop: '2px',
  },
  subtitle: {
    margin: '0 0 22px 0',
    textAlign: 'center',
    color: '#6b7280',
    fontSize: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  inputGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    backgroundColor: '#ffffff',
  },
  input: {
    border: 'none',
    outline: 'none',
    width: '100%',
    fontSize: '14px',
    color: '#111827',
    backgroundColor: 'transparent',
  },
  forgotWrapper: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginTop: '-4px',
  },
  forgotButton: {
    background: 'none',
    border: 'none',
    color: '#0e2418',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline',
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '15px',
    fontWeight: '700',
    marginTop: '4px',
  },
  successBanner: {
    marginTop: '16px',
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: '#ecfccb',
    border: '1px solid #bef264',
    color: '#3f6212',
    fontSize: '13px',
    fontWeight: '600',
    textAlign: 'center',
  },
  errorBanner: {
    marginTop: '16px',
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    fontSize: '13px',
    fontWeight: '600',
    textAlign: 'center',
  },
  toggleText: {
    marginTop: '18px',
    marginBottom: 0,
    textAlign: 'center',
    fontSize: '14px',
    color: '#4b5563',
  },
  toggleButton: {
    background: 'none',
    border: 'none',
    color: '#0e2418',
    fontWeight: '700',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline',
  },
};
import React, { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

export default function RoleSwitcher({ currentRole, onSwitchRole, isAdmin = false }) {
  const [isOpen, setIsOpen] = useState(false);

  // అడ్మిన్ కాకపోతే ఈ బటన్ కనిపించదు
  if (!isAdmin) return null;

  const isOrganizer = currentRole === 'organizer';
  const targetRole = isOrganizer ? 'player' : 'organizer';

  const handleConfirm = () => {
    if (onSwitchRole) onSwitchRole(targetRole);
    setIsOpen(false);
  };

  return (
    <>
      <div style={styles.container}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          style={styles.switchBtn}
          title="Switch Role"
        >
          <span style={styles.btnLeft}>
            <RefreshCw size={15} />
            <span>{isOrganizer ? 'Switch to Player' : 'Switch to Organizer'}</span>
          </span>
          <span style={isOrganizer ? styles.orgBadge : styles.plrBadge}>
            {isOrganizer ? 'ORG' : 'PLR'}
          </span>
        </button>
      </div>

      {isOpen && (
        <div style={styles.modalBackdrop}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>
                Switch to {targetRole === 'organizer' ? 'Organizer' : 'Player'} View
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={styles.closeBtn}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p style={styles.modalText}>
              You are switching to the{' '}
              <strong>{targetRole === 'organizer' ? 'Organizer' : 'Player'}</strong>{' '}
              view. You will see the corresponding Pigilam Cricket Club dashboard, menu, and stats.
            </p>
            <div style={styles.modalActions}>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                style={styles.confirmBtn}
              >
                Yes, Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const styles = {
  container: {
    padding: '10px 0 0 0',
    borderTop: '1px solid #1a3a28',
    fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  switchBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a3a28',
    color: '#ffffff',
    border: '1px solid #2b593f',
    padding: '10px 12px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    gap: '8px',
    boxSizing: 'border-box',
  },
  btnLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  orgBadge: {
    backgroundColor: '#b7e849',
    color: '#0e2418',
    padding: '2px 7px',
    borderRadius: '999px',
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '0.6px',
  },
  plrBadge: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    padding: '2px 7px',
    borderRadius: '999px',
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '0.6px',
  },
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(14, 36, 24, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: '16px',
    fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  modal: {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '14px',
    maxWidth: '400px',
    width: '100%',
    border: '1px solid #e5e7eb',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  modalTitle: {
    margin: 0,
    fontSize: '17px',
    fontWeight: '800',
    color: '#0e2418',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#6b7280',
    display: 'flex',
    alignItems: 'center',
    padding: '4px',
  },
  modalText: {
    margin: '0 0 20px 0',
    color: '#374151',
    fontSize: '14px',
    lineHeight: '1.5',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
  },
  cancelBtn: {
    padding: '9px 16px',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
  },
  confirmBtn: {
    padding: '9px 16px',
    backgroundColor: '#0e2418',
    color: '#b7e849',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700',
  },
};
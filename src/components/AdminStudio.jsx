import React, { useEffect, useState } from 'react';
import { FiDatabase, FiInbox, FiLock, FiLogOut, FiShield, FiUser, FiX } from 'react-icons/fi';
import AdminDsPanel from './AdminDsPanel';
import AdminEventsPanel from './AdminEventsPanel';
import AdminInquiriesPanel from './AdminInquiriesPanel';
import AdminProfilePanel from './AdminProfilePanel';
import AdminProjectsPanel from './AdminProjectsPanel';
import AdminSecurityPanel from './AdminSecurityPanel';
import { loginAdmin, logoutAdmin } from '../services/portfolioApi';

export default function AdminStudio({
  isOpen,
  initialTab = 'projects',
  onClose,
  isAdmin,
  security,
  onAuthChange,
  profile,
  projects,
  events,
  syncMode,
  dbType,
  onRefreshData,
  onNotify,
}) {
  const [tab, setTab] = useState(initialTab);
  const [passcode, setPasscode] = useState('');
  const [showOtpRecovery, setShowOtpRecovery] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const dbLabel = dbType === 'postgres' ? 'PostgreSQL' : 'SQLite';

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await loginAdmin(passcode);
      setPasscode('');
      onAuthChange(true);
      await onRefreshData();
      onNotify('Admin Studio unlocked.');
    } catch (err) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    logoutAdmin();
    onAuthChange(false);
    onRefreshData();
    onNotify('Admin session locked.');
  }

  return (
    <div className="cc-drawer-backdrop" onClick={onClose}>
      <aside className="cc-drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Admin Studio">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div className={`cc-sync-pill ${syncMode === 'live-api' ? 'live' : ''}`} style={{ marginBottom: 6 }}>
              <span className="cc-dot" />
              {syncMode === 'live-api' ? `${dbLabel} API` : 'LOCAL STORE'}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 500 }}>Admin Studio</h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {isAdmin && (
              <button type="button" className="cc-btn" onClick={handleLogout} title="Lock Admin Studio">
                <FiLogOut size={14} />
                <span>Lock</span>
              </button>
            )}
            <button type="button" className="cc-btn" onClick={onClose} aria-label="Close Admin Studio">
              <FiX size={16} />
            </button>
          </div>
        </div>

        {!isAdmin ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!showOtpRecovery ? (
              <form onSubmit={handleLogin} className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">
                  <span>Authenticate to Edit Portfolio</span>
                  <FiLock size={14} />
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                  Changes saved here persist to {dbLabel} and push live updates to connected clients.
                </p>
                {authError && (
                  <div className="cc-alert error" style={{ marginBottom: 12 }}>
                    {authError}
                  </div>
                )}
                {security?.usingDefaultPasscode && (
                  <div className="cc-alert warn" style={{ marginBottom: 14 }}>
                    Default dev passcode active (<code>vimal-admin-2026</code>). Open the <strong>Security</strong> tab
                    after signing in to set a private password and recovery email.
                  </div>
                )}
                <label className="cc-field-label" htmlFor="admin-passcode">
                  ADMIN PASSWORD
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  autoFocus
                  className="cc-input"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin password..."
                />
                <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="submit" className="cc-btn cc-btn-primary" disabled={authLoading}>
                    {authLoading ? 'Verifying...' : 'Unlock Studio'}
                  </button>
                  {security?.hasCustomPassword && (
                    <button type="button" className="cc-btn" onClick={() => setShowOtpRecovery(true)}>
                      Reset via Email OTP
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div>
                <div style={{ marginBottom: 12 }}>
                  <button type="button" className="cc-btn" onClick={() => setShowOtpRecovery(false)}>
                    ← Back to Password Login
                  </button>
                </div>
                <AdminSecurityPanel
                  mode="login-recovery"
                  isAdmin={false}
                  security={security}
                  defaultEmail={profile?.email}
                  onSuccess={async () => {
                    onAuthChange(true);
                    setShowOtpRecovery(false);
                    await onRefreshData();
                    onNotify('Password updated via Email OTP.');
                  }}
                />
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="cc-tabs" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`cc-tab ${tab === 'projects' ? 'active' : ''}`}
                onClick={() => setTab('projects')}
              >
                Projects ({projects.length})
              </button>
              <button
                type="button"
                className={`cc-tab ${tab === 'events' ? 'active' : ''}`}
                onClick={() => setTab('events')}
              >
                Events ({events.length})
              </button>
              <button
                type="button"
                className={`cc-tab ${tab === 'profile' ? 'active' : ''}`}
                onClick={() => setTab('profile')}
              >
                <FiUser size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                Profile
              </button>
              <button
                type="button"
                className={`cc-tab ${tab === 'datascience' ? 'active' : ''}`}
                onClick={() => setTab('datascience')}
              >
                <FiDatabase size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                Data Science
              </button>
              <button
                type="button"
                className={`cc-tab ${tab === 'inquiries' ? 'active' : ''}`}
                onClick={() => setTab('inquiries')}
              >
                <FiInbox size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                Inquiries
              </button>
              <button
                type="button"
                className={`cc-tab ${tab === 'security' ? 'active' : ''}`}
                onClick={() => setTab('security')}
              >
                <FiShield size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                Security
              </button>
            </div>

            {tab === 'projects' && (
              <AdminProjectsPanel
                projects={projects}
                syncMode={syncMode}
                onRefreshData={onRefreshData}
                onNotify={onNotify}
              />
            )}

            {tab === 'events' && (
              <AdminEventsPanel
                events={events}
                syncMode={syncMode}
                onRefreshData={onRefreshData}
                onNotify={onNotify}
              />
            )}

            {tab === 'profile' && (
              <AdminProfilePanel
                profile={profile}
                syncMode={syncMode}
                onRefreshData={onRefreshData}
                onNotify={onNotify}
              />
            )}

            {tab === 'datascience' && (
              <AdminDsPanel
                key={profile.updatedAt || 'ds'}
                profile={profile}
                syncMode={syncMode}
                onRefreshData={onRefreshData}
                onNotify={onNotify}
              />
            )}

            {tab === 'inquiries' && (
              <AdminInquiriesPanel syncMode={syncMode} onNotify={onNotify} />
            )}

            {tab === 'security' && (
              <AdminSecurityPanel
                mode="tab"
                isAdmin={isAdmin}
                security={security}
                defaultEmail={profile?.email}
                onSuccess={async (_, passwordUpdated) => {
                  await onRefreshData();
                  if (passwordUpdated) {
                    onNotify('Admin security credentials updated.');
                  }
                }}
              />
            )}
          </>
        )}
      </aside>
    </div>
  );
}

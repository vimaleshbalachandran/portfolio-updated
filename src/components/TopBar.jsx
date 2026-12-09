import React from 'react';
import { FiBriefcase, FiCommand, FiMoon, FiSun, FiTerminal, FiUnlock, FiUserCheck } from 'react-icons/fi';

export default function TopBar({
  profile,
  lens,
  onLensChange,
  theme,
  onToggleTheme,
  onOpenPalette,
  onOpenAdmin,
  isAdmin,
  syncMode,
  dbType,
}) {
  const dbLabel = dbType === 'postgres' ? 'LIVE POSTGRES' : 'LIVE SQLITE';

  return (
    <header className="cc-topbar">
      <div className="cc-topbar-inner">
        <div className="cc-brand">
          <div className="cc-brand-badge">
            <FiTerminal size={15} />
            <span>{profile.handle || 'vimal.dev'}</span>
            <span className="cc-brand-slash">//</span>
            <span>control-center</span>
          </div>
          <span
            className={`cc-sync-pill ${syncMode === 'live-api' ? 'live' : ''}`}
            title={
              syncMode === 'live-api'
                ? `Connected to live Node.js + ${dbType === 'postgres' ? 'PostgreSQL' : 'SQLite'} API with SSE push updates`
                : 'Running in offline browser fallback store'
            }
          >
            <span className="cc-dot" />
            {syncMode === 'live-api' ? dbLabel : 'LOCAL STORE'}
          </span>
        </div>

        <div className="cc-lens-switch" role="group" aria-label="Audience Lens Switcher">
          <button
            type="button"
            className={`cc-lens-btn ${lens === 'recruiter' ? 'active' : ''}`}
            onClick={() => onLensChange('recruiter')}
          >
            <FiUserCheck size={15} />
            Recruiter Lens
          </button>
          <button
            type="button"
            className={`cc-lens-btn ${lens === 'freelance' ? 'active' : ''}`}
            onClick={() => onLensChange('freelance')}
          >
            <FiBriefcase size={15} />
            Freelance Lens
          </button>
        </div>

        <div className="cc-top-actions">
          <button type="button" className="cc-btn" onClick={onOpenPalette} title="Command Palette (Ctrl/Cmd + K)">
            <FiCommand size={14} />
            <span>Commands</span>
            <kbd className="cc-kbd">Ctrl+K</kbd>
          </button>

          <button
            type="button"
            className="cc-btn"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark IDE theme'}
          >
            {theme === 'dark' ? <FiSun size={15} /> : <FiMoon size={15} />}
          </button>

          {isAdmin && (
            <button
              type="button"
              className="cc-btn cc-btn-admin-active"
              onClick={onOpenAdmin}
            >
              <FiUnlock size={14} />
              <span>Admin Studio</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

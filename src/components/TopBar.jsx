import React from 'react';
import { FiCommand, FiMoon, FiSun, FiUnlock } from 'react-icons/fi';

export default function TopBar({
  profile,
  lens,
  onLensChange,
  theme,
  onToggleTheme,
  onOpenPalette,
  onOpenAdmin,
  isAdmin,
}) {
  return (
    <header className="ed-header">
      <div className="ed-header-inner">
        <div className="ed-brand-group">
          <a href="#overview" className="ed-wordmark">
            {profile.name ? profile.name.split(' ')[0] : 'Vimalesh'}{' '}
            <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 400 }}>
              / {profile.handle || 'vimal.dev'}
            </span>
          </a>

          <nav className="ed-nav" aria-label="Primary navigation">
            <a href="#projects" className="ed-nav-link">
              Projects
            </a>
            <a href="#capabilities" className="ed-nav-link">
              {lens === 'freelance' ? 'Services' : 'Capabilities'}
            </a>
            <a href="#events" className="ed-nav-link">
              Milestones
            </a>
            <a href="#contact" className="ed-nav-link">
              Contact
            </a>
          </nav>
        </div>

        <div className="ed-header-controls">
          <div className="ed-lens-switch" role="group" aria-label="Audience view">
            <button
              type="button"
              className={`ed-lens-btn ${lens === 'recruiter' ? 'active' : ''}`}
              onClick={() => onLensChange('recruiter')}
            >
              For Recruiters
            </button>
            <button
              type="button"
              className={`ed-lens-btn ${lens === 'freelance' ? 'active' : ''}`}
              onClick={() => onLensChange('freelance')}
            >
              For Clients
            </button>
          </div>

          <button
            type="button"
            className="cc-btn cc-btn-ghost"
            onClick={onOpenPalette}
            title="Quick jump (Ctrl/Cmd + K)"
            aria-label="Open command menu"
          >
            <FiCommand size={14} />
            <kbd className="cc-kbd">Ctrl+K</kbd>
          </button>

          <button
            type="button"
            className="cc-btn cc-btn-ghost"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <FiSun size={15} /> : <FiMoon size={15} />}
          </button>

          {isAdmin && (
            <button type="button" className="cc-btn cc-btn-admin-active" onClick={onOpenAdmin}>
              <FiUnlock size={14} />
              <span>Admin</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

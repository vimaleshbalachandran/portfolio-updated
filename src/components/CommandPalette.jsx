import React, { useEffect, useMemo, useState } from 'react';
import { FiCornerDownLeft, FiSearch, FiX } from 'react-icons/fi';

export default function CommandPalette({
  isOpen,
  onClose,
  projects,
  lens,
  onLensChange,
  theme,
  onToggleTheme,
  onOpenProject,
  onOpenAdmin,
  isAdmin,
  onSelectStack,
  onCopyEmail,
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands = useMemo(() => {
    const base = [
      {
        id: 'lens-toggle',
        group: 'Mode',
        label: `Switch to ${lens === 'recruiter' ? 'Freelance' : 'Recruiter'} Lens`,
        hint: 'Audience View',
        action: () => onLensChange(lens === 'recruiter' ? 'freelance' : 'recruiter'),
      },
      {
        id: 'theme-toggle',
        group: 'Appearance',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark IDE'} Theme`,
        hint: 'Theme',
        action: onToggleTheme,
      },
      ...(isAdmin
        ? [
            {
              id: 'open-admin',
              group: 'CMS',
              label: 'Open Live Admin Studio (Zero-Downtime Updates)',
              hint: 'Admin',
              action: onOpenAdmin,
            },
          ]
        : []),
      {
        id: 'copy-email',
        group: 'Contact',
        label: 'Copy Email Address',
        hint: 'Clipboard',
        action: onCopyEmail,
      },
      ...['Spring Boot', 'Java', 'React', 'TypeScript', 'Node.js', 'SQL', 'All'].map((tech) => ({
        id: `filter-${tech}`,
        group: 'Filter',
        label: tech === 'All' ? 'Show All Projects' : `Filter Projects by ${tech}`,
        hint: 'Stack',
        action: () => {
          onSelectStack(tech);
          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
        },
      })),
      ...projects.map((project) => ({
        id: `proj-${project.id}`,
        group: 'Project',
        label: `Inspect "${project.title}" (Overview & Architecture)`,
        hint: project.category,
        action: () => onOpenProject(project),
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    );
  }, [isAdmin, lens, onCopyEmail, onLensChange, onOpenAdmin, onOpenProject, onSelectStack, onToggleTheme, projects, query, theme]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (commands.length ? (prev + 1) % commands.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (commands.length ? (prev - 1 + commands.length) % commands.length : 0));
      } else if (e.key === 'Enter' && commands[selectedIndex]) {
        e.preventDefault();
        commands[selectedIndex].action();
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commands, isOpen, onClose, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div className="cc-modal-backdrop" onClick={onClose}>
      <div className="cc-cmd-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Command Palette">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <FiSearch size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command, stack (Spring Boot, SQL), or project name..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '0.92rem',
            }}
          />
          <button type="button" className="cc-btn" style={{ padding: '4px 8px' }} onClick={onClose}>
            <FiX size={14} />
          </button>
        </div>

        <div className="cc-cmd-list">
          {commands.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No matching commands.
            </div>
          ) : (
            commands.map((cmd, idx) => (
              <button
                key={cmd.id}
                type="button"
                className={`cc-cmd-item ${idx === selectedIndex ? 'selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="cc-badge">{cmd.group}</span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>{cmd.label}</span>
                </div>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {cmd.hint}
                </span>
              </button>
            ))
          )}
        </div>

        <div
          style={{
            padding: '8px 14px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>Use ↑ ↓ to navigate</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <FiCornerDownLeft size={12} /> Enter to run · Esc to close
          </span>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { FiCheck, FiDatabase, FiEdit2, FiInbox, FiLock, FiLogOut, FiPlus, FiShield, FiTrash2, FiUser, FiX } from 'react-icons/fi';
import AdminDsPanel from './AdminDsPanel';
import AdminSecurityPanel from './AdminSecurityPanel';
import { sortEventsChronologically } from '../utils/eventSort';
import {
  createEventItem,
  createProjectItem,
  deleteEventItem,
  deleteProjectItem,
  fetchInquiries,
  loginAdmin,
  logoutAdmin,
  removeInquiry,
  saveProfile,
  updateEventItem,
  updateProjectItem,
} from '../services/portfolioApi';

const EMPTY_PROJECT_FORM = {
  id: null,
  title: '',
  tagline: '',
  summary: '',
  category: 'Full-Stack',
  status: 'published',
  featured: false,
  techStackText: 'React, Node.js, SQL',
  metricsText: 'Focus: Production Build | Stack: Full-Stack',
  liveUrl: '',
  repoUrl: 'https://github.com/vimaleshbalachandran',
  screenshotsText: '',
  problem: '',
  solution: '',
  impact: '',
  timeline: '',
  context: '',
  deliverablesText: '',
  componentsText: '',
  sqlSchema: '',
  endpointsText: 'GET | /api/health | Service health check',
  tradeoffs: '',
  challenges: '',
};

const EMPTY_EVENT_FORM = {
  id: null,
  title: '',
  date: '',
  tag: 'Milestone',
  description: '',
  link: '',
  status: 'published',
};

function projectToForm(project) {
  const ov = project.overview || {};
  const arch = project.architecture || {};
  return {
    id: project.id,
    title: project.title || '',
    tagline: project.tagline || '',
    summary: project.summary || '',
    category: project.category || 'Full-Stack',
    status: project.status || 'published',
    featured: Boolean(project.featured),
    techStackText: (project.techStack || []).join(', '),
    metricsText: (project.metrics || []).map((m) => `${m.label}: ${m.value}`).join(' | '),
    liveUrl: project.liveUrl || '',
    repoUrl: project.repoUrl || '',
    screenshotsText: (project.screenshots || []).join('\n'),
    problem: ov.problem || '',
    solution: ov.solution || '',
    impact: ov.impact || '',
    timeline: ov.timeline || '',
    context: ov.context || '',
    deliverablesText: (ov.deliverables || []).join('\n'),
    componentsText: (arch.components || []).join('\n'),
    sqlSchema: arch.sqlSchema || '',
    endpointsText: (arch.apiEndpoints || []).map((ep) => `${ep.method} | ${ep.path} | ${ep.purpose}`).join('\n'),
    tradeoffs: arch.tradeoffs || '',
    challenges: arch.challenges || '',
  };
}

function formToProjectPayload(form) {
  const techStack = form.techStackText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const metrics = form.metricsText
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.indexOf(':');
      if (idx === -1) return { label: 'Highlight', value: part };
      return { label: part.slice(0, idx).trim(), value: part.slice(idx + 1).trim() };
    });

  const deliverables = form.deliverablesText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const components = form.componentsText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const apiEndpoints = form.endpointsText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.includes('|')) {
        const [method = 'GET', path = '/api', purpose = ''] = line.split('|').map((x) => x.trim());
        return { method: method.toUpperCase(), path, purpose };
      }
      const [method = 'GET', path = '/api', ...rest] = line.split(/\s+/);
      return { method: method.toUpperCase(), path, purpose: rest.join(' ') };
    });

  const screenshots = String(form.screenshotsText || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    title: form.title,
    tagline: form.tagline,
    summary: form.summary || form.tagline,
    category: form.category,
    status: form.status,
    featured: form.featured,
    techStack,
    metrics,
    liveUrl: form.liveUrl,
    repoUrl: form.repoUrl,
    screenshots,
    overview: {
      problem: form.problem,
      solution: form.solution,
      impact: form.impact,
      timeline: form.timeline,
      context: form.context,
      deliverables,
    },
    architecture: {
      components,
      sqlSchema: form.sqlSchema,
      apiEndpoints,
      tradeoffs: form.tradeoffs,
      challenges: form.challenges,
    },
  };
}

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
  const orderedEvents = useMemo(() => sortEventsChronologically(events), [events]);
  const [tab, setTab] = useState(initialTab);
  const [passcode, setPasscode] = useState('');
  const [showOtpRecovery, setShowOtpRecovery] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [projectForm, setProjectForm] = useState(null);
  const [eventForm, setEventForm] = useState(null);
  const [profileForm, setProfileForm] = useState(profile);
  const [newSkill, setNewSkill] = useState({ name: '', category: 'Data Science', level: 60, focus: 'Transition' });
  const [inquiries, setInquiries] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    setProfileForm(profile);
  }, [profile]);

  useEffect(() => {
    if (!isOpen || !isAdmin || tab !== 'inquiries') return;
    fetchInquiries(syncMode)
      .then((res) => setInquiries(res.inquiries || []))
      .catch(() => {});
  }, [isOpen, isAdmin, tab, syncMode]);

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
      onNotify('Admin Studio unlocked — zero-downtime live edits enabled.');
    } catch (err) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    logoutAdmin();
    onAuthChange(false);
    setProjectForm(null);
    setEventForm(null);
    onRefreshData();
    onNotify('Admin session locked.');
  }

  async function handleSaveProject(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = formToProjectPayload(projectForm);
      if (projectForm.id) {
        await updateProjectItem(projectForm.id, payload, syncMode);
        onNotify(`Updated "${payload.title}" live with zero downtime.`);
      } else {
        await createProjectItem(payload, syncMode);
        onNotify(`Published "${payload.title}" live with zero downtime.`);
      }
      setProjectForm(null);
      await onRefreshData();
    } catch (err) {
      onNotify(err.message || 'Failed to save project.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteProject(project) {
    setBusy(true);
    try {
      await deleteProjectItem(project.id, syncMode);
      await onRefreshData();
      onNotify(`Removed "${project.title}".`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEvent(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (eventForm.id) {
        await updateEventItem(eventForm.id, eventForm, syncMode);
        onNotify(`Updated milestone "${eventForm.title}" live.`);
      } else {
        await createEventItem(eventForm, syncMode);
        onNotify(`Published milestone "${eventForm.title}" live.`);
      }
      setEventForm(null);
      await onRefreshData();
    } catch (err) {
      onNotify(err.message || 'Failed to save milestone.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteEvent(ev) {
    setBusy(true);
    try {
      await deleteEventItem(ev.id, syncMode);
      await onRefreshData();
      onNotify(`Removed "${ev.title}".`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveProfile(profileForm, syncMode);
      await onRefreshData();
      onNotify('Profile, skills & availability updated live!');
    } catch (err) {
      onNotify(err.message || 'Failed to save profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteInquiry(id) {
    await removeInquiry(id, syncMode);
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    onNotify('Inquiry removed.');
  }

  return (
    <div className="cc-drawer-backdrop" onClick={onClose}>
      <aside className="cc-drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Live Admin Studio">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div className="cc-sync-pill live" style={{ marginBottom: 6 }}>
              <span className="cc-dot" />
              ZERO-DOWNTIME LIVE CMS ({syncMode === 'live-api' ? `${dbType === 'postgres' ? 'POSTGRES' : 'SQLITE'} API` : 'LOCAL FALLBACK'})
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700 }}>Admin Studio</h2>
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
                  <span>Authenticate to Edit Live Portfolio</span>
                  <FiLock size={14} />
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                  Any changes you make here write directly to the SQLite database and broadcast instantly to visitors
                  without restarting or redeploying your server.
                </p>
                {authError && (
                  <div className="cc-alert error" style={{ marginBottom: 12 }}>
                    {authError}
                  </div>
                )}
                {security?.usingDefaultPasscode && (
                  <div className="cc-alert warn" style={{ marginBottom: 14 }}>
                    Current dev passcode: <code>vimal-admin-2026</code> — open the <strong>Security</strong> tab after
                    unlocking to set your permanent private password + OTP email.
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
                    {authLoading ? 'Verifying...' : 'Unlock Live Studio'}
                  </button>
                  {security?.hasCustomPassword && (
                    <button type="button" className="cc-btn" onClick={() => setShowOtpRecovery(true)}>
                      Change / Reset via Email OTP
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {!projectForm ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        Publish, edit, or save drafts live in production.
                      </span>
                      <button
                        type="button"
                        className="cc-btn cc-btn-primary"
                        onClick={() => setProjectForm({ ...EMPTY_PROJECT_FORM })}
                      >
                        <FiPlus size={14} /> New Project
                      </button>
                    </div>

                    {projects.map((project) => (
                      <div
                        key={project.id}
                        className="cc-panel"
                        style={{ background: 'var(--bg-elevated)', padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}
                      >
                        <div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                            <span className="cc-badge">{project.category}</span>
                            <span className={`cc-badge ${project.status === 'draft' ? 'draft' : 'featured'}`}>
                              {project.status}
                            </span>
                          </div>
                          <strong>{project.title}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {(project.techStack || []).join(' · ')}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="cc-btn"
                            onClick={() => setProjectForm(projectToForm(project))}
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="cc-btn"
                            disabled={busy}
                            onClick={() => handleDeleteProject(project)}
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <form onSubmit={handleSaveProject} className="cc-form">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{projectForm.id ? `Edit: ${projectForm.title}` : 'Publish New Project'}</strong>
                      <button type="button" className="cc-btn" onClick={() => setProjectForm(null)}>
                        Cancel
                      </button>
                    </div>

                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">TITLE *</label>
                        <input
                          required
                          className="cc-input"
                          value={projectForm.title}
                          onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">CATEGORY</label>
                        <select
                          className="cc-select"
                          value={projectForm.category}
                          onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                        >
                          <option value="Full-Stack">Full-Stack</option>
                          <option value="Backend / API">Backend / API</option>
                          <option value="Data & Analytics">Data & Analytics</option>
                          <option value="Frontend">Frontend</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="cc-field-label">TAGLINE *</label>
                      <input
                        required
                        className="cc-input"
                        value={projectForm.tagline}
                        onChange={(e) => setProjectForm({ ...projectForm, tagline: e.target.value })}
                        placeholder="One-line outcome summary"
                      />
                    </div>

                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">TECH STACK (COMMA SEPARATED)</label>
                        <input
                          className="cc-input"
                          value={projectForm.techStackText}
                          onChange={(e) => setProjectForm({ ...projectForm, techStackText: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">STATUS & FEATURED</label>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <select
                            className="cc-select"
                            value={projectForm.status}
                            onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
                          >
                            <option value="published">Published (Live)</option>
                            <option value="draft">Draft (Admin Only)</option>
                          </select>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                            <input
                              type="checkbox"
                              checked={projectForm.featured}
                              onChange={(e) => setProjectForm({ ...projectForm, featured: e.target.checked })}
                            />
                            Featured
                          </label>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="cc-field-label">METRICS (LABEL: VALUE | LABEL: VALUE)</label>
                      <input
                        className="cc-input"
                        value={projectForm.metricsText}
                        onChange={(e) => setProjectForm({ ...projectForm, metricsText: e.target.value })}
                      />
                    </div>

                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">GITHUB REPO URL</label>
                        <input
                          className="cc-input"
                          value={projectForm.repoUrl}
                          onChange={(e) => setProjectForm({ ...projectForm, repoUrl: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">LIVE URL</label>
                        <input
                          className="cc-input"
                          value={projectForm.liveUrl}
                          onChange={(e) => setProjectForm({ ...projectForm, liveUrl: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="cc-field-label">PREVIEW SCREENSHOTS (ONE PATH OR URL PER LINE)</label>
                      <textarea
                        rows={2}
                        className="cc-textarea mono"
                        value={projectForm.screenshotsText || ''}
                        onChange={(e) => setProjectForm({ ...projectForm, screenshotsText: e.target.value })}
                        placeholder="/previews/project-screen-1.png"
                      />
                    </div>

                    <div className="cc-panel-title" style={{ marginTop: 6 }}>
                      Overview Tab Fields (Recruiters & Clients)
                    </div>
                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">PROBLEM</label>
                        <textarea
                          rows={2}
                          className="cc-textarea"
                          value={projectForm.problem}
                          onChange={(e) => setProjectForm({ ...projectForm, problem: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">SOLUTION</label>
                        <textarea
                          rows={2}
                          className="cc-textarea"
                          value={projectForm.solution}
                          onChange={(e) => setProjectForm({ ...projectForm, solution: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">IMPACT</label>
                        <input
                          className="cc-input"
                          value={projectForm.impact}
                          onChange={(e) => setProjectForm({ ...projectForm, impact: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">TIMELINE</label>
                        <input
                          className="cc-input"
                          value={projectForm.timeline}
                          onChange={(e) => setProjectForm({ ...projectForm, timeline: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="cc-panel-title" style={{ marginTop: 6 }}>
                      Under the Hood Tab Fields (Architecture & SQL)
                    </div>
                    <div>
                      <label className="cc-field-label">SYSTEM LAYERS (ONE PER LINE)</label>
                      <textarea
                        rows={2}
                        className="cc-textarea"
                        value={projectForm.componentsText}
                        onChange={(e) => setProjectForm({ ...projectForm, componentsText: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="cc-field-label">SQL SCHEMA / QUERY SNIPPET</label>
                      <textarea
                        rows={3}
                        className="cc-textarea mono"
                        value={projectForm.sqlSchema}
                        onChange={(e) => setProjectForm({ ...projectForm, sqlSchema: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="cc-field-label">API ENDPOINTS (METHOD | /PATH | PURPOSE PER LINE)</label>
                      <textarea
                        rows={2}
                        className="cc-textarea mono"
                        value={projectForm.endpointsText}
                        onChange={(e) => setProjectForm({ ...projectForm, endpointsText: e.target.value })}
                      />
                    </div>
                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">TRADE-OFFS</label>
                        <input
                          className="cc-input"
                          value={projectForm.tradeoffs}
                          onChange={(e) => setProjectForm({ ...projectForm, tradeoffs: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">CHALLENGES SOLVED</label>
                        <input
                          className="cc-input"
                          value={projectForm.challenges}
                          onChange={(e) => setProjectForm({ ...projectForm, challenges: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                        <FiCheck size={14} />
                        <span>{busy ? 'Saving...' : 'Save & Push Live'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {tab === 'events' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {!eventForm ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        Log hackathons, meetups, or new Data Science milestones live.
                      </span>
                      <button
                        type="button"
                        className="cc-btn cc-btn-primary"
                        onClick={() => setEventForm({ ...EMPTY_EVENT_FORM })}
                      >
                        <FiPlus size={14} /> New Milestone
                      </button>
                    </div>
                    {orderedEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="cc-panel"
                        style={{ background: 'var(--bg-elevated)', padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}
                      >
                        <div>
                          <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                            <span className="cc-badge featured">{ev.tag}</span>
                            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {ev.date}
                            </span>
                          </div>
                          <strong>{ev.title}</strong>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" className="cc-btn" onClick={() => setEventForm({ ...ev })}>
                            <FiEdit2 size={14} />
                          </button>
                          <button type="button" className="cc-btn" disabled={busy} onClick={() => handleDeleteEvent(ev)}>
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <form onSubmit={handleSaveEvent} className="cc-form">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{eventForm.id ? `Edit: ${eventForm.title}` : 'Add New Milestone'}</strong>
                      <button type="button" className="cc-btn" onClick={() => setEventForm(null)}>
                        Cancel
                      </button>
                    </div>
                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">TITLE *</label>
                        <input
                          required
                          className="cc-input"
                          value={eventForm.title}
                          onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">DATE</label>
                        <input
                          className="cc-input"
                          value={eventForm.date}
                          onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                          placeholder="e.g. Dec 2026"
                        />
                      </div>
                    </div>
                    <div className="cc-form-row">
                      <div>
                        <label className="cc-field-label">TAG</label>
                        <input
                          className="cc-input"
                          value={eventForm.tag}
                          onChange={(e) => setEventForm({ ...eventForm, tag: e.target.value })}
                          placeholder="Winner / DS Milestone / Talk"
                        />
                      </div>
                      <div>
                        <label className="cc-field-label">STATUS</label>
                        <select
                          className="cc-select"
                          value={eventForm.status}
                          onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="cc-field-label">DESCRIPTION</label>
                      <textarea
                        rows={3}
                        className="cc-textarea"
                        value={eventForm.description}
                        onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="cc-field-label">REFERENCE LINK (OPTIONAL)</label>
                      <input
                        className="cc-input"
                        value={eventForm.link || ''}
                        onChange={(e) => setEventForm({ ...eventForm, link: e.target.value })}
                      />
                    </div>
                    <div>
                      <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                        <FiCheck size={14} /> Save Milestone Live
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {tab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="cc-form">
                <div className="cc-form-row">
                  <div>
                    <label className="cc-field-label">DISPLAY NAME</label>
                    <input
                      className="cc-input"
                      value={profileForm.name || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="cc-field-label">HEADER HANDLE</label>
                    <input
                      className="cc-input"
                      value={profileForm.handle || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, handle: e.target.value })}
                    />
                  </div>
                </div>

                <div className="cc-form-row">
                  <div>
                    <label className="cc-field-label">AVAILABILITY STATUS BADGE</label>
                    <input
                      className="cc-input"
                      value={profileForm.availabilityStatus || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, availabilityStatus: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="cc-field-label">ROLE TITLE</label>
                    <input
                      className="cc-input"
                      value={profileForm.roleTitle || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, roleTitle: e.target.value })}
                    />
                  </div>
                </div>

                <div className="cc-form-row">
                  <div>
                    <label className="cc-field-label">LOCATION</label>
                    <input
                      className="cc-input"
                      value={profileForm.location || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="cc-field-label">CONTACT EMAIL</label>
                    <input
                      className="cc-input"
                      value={profileForm.email || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="cc-field-label">RECRUITER BIO</label>
                  <textarea
                    rows={3}
                    className="cc-textarea"
                    value={profileForm.bioRecruiter || ''}
                    onChange={(e) => setProfileForm({ ...profileForm, bioRecruiter: e.target.value })}
                  />
                </div>

                <div>
                  <label className="cc-field-label">FREELANCE BIO</label>
                  <textarea
                    rows={3}
                    className="cc-textarea"
                    value={profileForm.bioFreelance || ''}
                    onChange={(e) => setProfileForm({ ...profileForm, bioFreelance: e.target.value })}
                  />
                </div>

                <div className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 14 }}>
                  <div className="cc-panel-title">Skills Matrix</div>
                  <div className="cc-form-row">
                    <input
                      className="cc-input"
                      placeholder="Skill name (e.g. Python, Docker)"
                      value={newSkill.name}
                      onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="number"
                        min={10}
                        max={100}
                        className="cc-input"
                        value={newSkill.level}
                        onChange={(e) => setNewSkill({ ...newSkill, level: Number(e.target.value) })}
                      />
                      <button
                        type="button"
                        className="cc-btn"
                        onClick={() => {
                          if (!newSkill.name.trim()) return;
                          setProfileForm({
                            ...profileForm,
                            skills: [...(profileForm.skills || []), { ...newSkill, name: newSkill.name.trim() }],
                          });
                          setNewSkill({ name: '', category: 'Core', level: 70, focus: 'Core' });
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                  <div className="cc-chip-row" style={{ marginTop: 10 }}>
                    {(profileForm.skills || []).map((sk, idx) => (
                      <span key={`${sk.name}-${idx}`} className="cc-badge">
                        {sk.name} ({sk.level}%)
                        <button
                          type="button"
                          onClick={() =>
                            setProfileForm({
                              ...profileForm,
                              skills: (profileForm.skills || []).filter((_, i) => i !== idx),
                            })
                          }
                          style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 4 }}
                          aria-label={`Remove ${sk.name}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                    <FiCheck size={14} /> Update Profile Live
                  </button>
                </div>
              </form>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {inquiries.length === 0 ? (
                  <div className="cc-alert">No inquiries submitted yet.</div>
                ) : (
                  inquiries.map((inq) => (
                    <div key={inq.id} className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 14 }}>
                      <div className="cc-card-meta">
                        <span className="cc-badge featured">{inq.audience}</span>
                        <button type="button" className="cc-btn" onClick={() => handleDeleteInquiry(inq.id)}>
                          <FiTrash2 size={13} />
                        </button>
                      </div>
                      <div style={{ fontWeight: 700, marginTop: 6 }}>
                        {inq.name} · <span className="mono">{inq.email}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent)', marginTop: 2 }}>
                        {inq.scope} {inq.budgetOrRole || inq.company ? `· ${inq.budgetOrRole || inq.company}` : ''}
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 6 }}>{inq.message}</p>
                    </div>
                  ))
                )}
              </div>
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

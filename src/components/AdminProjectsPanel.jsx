import React, { useState } from 'react';
import { FiCheck, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { createProjectItem, deleteProjectItem, updateProjectItem } from '../services/portfolioApi';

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

function splitLines(text) {
  return String(text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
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

  const apiEndpoints = splitLines(form.endpointsText).map((line) => {
    if (line.includes('|')) {
      const [method = 'GET', path = '/api', purpose = ''] = line.split('|').map((x) => x.trim());
      return { method: method.toUpperCase(), path, purpose };
    }
    const [method = 'GET', path = '/api', ...rest] = line.split(/\s+/);
    return { method: method.toUpperCase(), path, purpose: rest.join(' ') };
  });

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
    screenshots: splitLines(form.screenshotsText),
    overview: {
      problem: form.problem,
      solution: form.solution,
      impact: form.impact,
      timeline: form.timeline,
      context: form.context,
      deliverables: splitLines(form.deliverablesText),
    },
    architecture: {
      components: splitLines(form.componentsText),
      sqlSchema: form.sqlSchema,
      apiEndpoints,
      tradeoffs: form.tradeoffs,
      challenges: form.challenges,
    },
  };
}

export default function AdminProjectsPanel({ projects, syncMode, onRefreshData, onNotify }) {
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = formToProjectPayload(form);
      if (form.id) {
        await updateProjectItem(form.id, payload, syncMode);
        onNotify(`Updated "${payload.title}".`);
      } else {
        await createProjectItem(payload, syncMode);
        onNotify(`Published "${payload.title}".`);
      }
      setForm(null);
      await onRefreshData();
    } catch (err) {
      onNotify(err.message || 'Failed to save project.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(project) {
    setBusy(true);
    try {
      await deleteProjectItem(project.id, syncMode);
      await onRefreshData();
      onNotify(`Removed "${project.title}".`);
    } catch (err) {
      onNotify(err.message || 'Failed to remove project.');
    } finally {
      setBusy(false);
    }
  }

  if (!form) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Manage published projects and drafts.
          </span>
          <button
            type="button"
            className="cc-btn cc-btn-primary"
            onClick={() => setForm({ ...EMPTY_PROJECT_FORM })}
          >
            <FiPlus size={14} /> New Project
          </button>
        </div>

        {projects.map((project) => (
          <div
            key={project.id}
            className="cc-panel"
            style={{
              background: 'var(--bg-elevated)',
              padding: 14,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              alignItems: 'center',
            }}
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
                aria-label={`Edit ${project.title}`}
                onClick={() => setForm(projectToForm(project))}
              >
                <FiEdit2 size={14} />
              </button>
              <button
                type="button"
                className="cc-btn"
                disabled={busy}
                aria-label={`Delete ${project.title}`}
                onClick={() => handleDelete(project)}
              >
                <FiTrash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="cc-form">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>{form.id ? `Edit: ${form.title}` : 'Publish New Project'}</strong>
        <button type="button" className="cc-btn" onClick={() => setForm(null)}>
          Cancel
        </button>
      </div>

      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">TITLE *</label>
          <input
            required
            className="cc-input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">CATEGORY</label>
          <select
            className="cc-select"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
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
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          placeholder="One-line outcome summary"
        />
      </div>

      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">TECH STACK (COMMA SEPARATED)</label>
          <input
            className="cc-input"
            value={form.techStackText}
            onChange={(e) => setForm({ ...form, techStackText: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">STATUS & FEATURED</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <select
              className="cc-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="published">Published (Live)</option>
              <option value="draft">Draft (Admin Only)</option>
            </select>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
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
          value={form.metricsText}
          onChange={(e) => setForm({ ...form, metricsText: e.target.value })}
        />
      </div>

      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">GITHUB REPO URL</label>
          <input
            className="cc-input"
            value={form.repoUrl}
            onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">LIVE URL</label>
          <input
            className="cc-input"
            value={form.liveUrl}
            onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="cc-field-label">PREVIEW SCREENSHOTS (ONE PATH OR URL PER LINE)</label>
        <textarea
          rows={2}
          className="cc-textarea mono"
          value={form.screenshotsText || ''}
          onChange={(e) => setForm({ ...form, screenshotsText: e.target.value })}
          placeholder="/previews/project-screen-1.png"
        />
      </div>

      <div className="cc-panel-title" style={{ marginTop: 6 }}>
        Overview Details
      </div>
      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">PROBLEM</label>
          <textarea
            rows={2}
            className="cc-textarea"
            value={form.problem}
            onChange={(e) => setForm({ ...form, problem: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">SOLUTION</label>
          <textarea
            rows={2}
            className="cc-textarea"
            value={form.solution}
            onChange={(e) => setForm({ ...form, solution: e.target.value })}
          />
        </div>
      </div>
      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">IMPACT</label>
          <input
            className="cc-input"
            value={form.impact}
            onChange={(e) => setForm({ ...form, impact: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">TIMELINE</label>
          <input
            className="cc-input"
            value={form.timeline}
            onChange={(e) => setForm({ ...form, timeline: e.target.value })}
          />
        </div>
      </div>

      <div className="cc-panel-title" style={{ marginTop: 6 }}>
        Architecture & SQL
      </div>
      <div>
        <label className="cc-field-label">SYSTEM LAYERS (ONE PER LINE)</label>
        <textarea
          rows={2}
          className="cc-textarea"
          value={form.componentsText}
          onChange={(e) => setForm({ ...form, componentsText: e.target.value })}
        />
      </div>
      <div>
        <label className="cc-field-label">SQL SCHEMA / QUERY SNIPPET</label>
        <textarea
          rows={3}
          className="cc-textarea mono"
          value={form.sqlSchema}
          onChange={(e) => setForm({ ...form, sqlSchema: e.target.value })}
        />
      </div>
      <div>
        <label className="cc-field-label">API ENDPOINTS (METHOD | /PATH | PURPOSE PER LINE)</label>
        <textarea
          rows={2}
          className="cc-textarea mono"
          value={form.endpointsText}
          onChange={(e) => setForm({ ...form, endpointsText: e.target.value })}
        />
      </div>
      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">TRADE-OFFS</label>
          <input
            className="cc-input"
            value={form.tradeoffs}
            onChange={(e) => setForm({ ...form, tradeoffs: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">CHALLENGES SOLVED</label>
          <input
            className="cc-input"
            value={form.challenges}
            onChange={(e) => setForm({ ...form, challenges: e.target.value })}
          />
        </div>
      </div>

      <div>
        <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
          <FiCheck size={14} />
          <span>{busy ? 'Saving...' : 'Save Project'}</span>
        </button>
      </div>
    </form>
  );
}

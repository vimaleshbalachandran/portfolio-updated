import React, { useState } from 'react';
import { FiCheck, FiDatabase, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { saveProfile } from '../services/portfolioApi';

const EMPTY_DS_ENTRY = {
  id: null,
  title: '',
  tag: 'EDA',
  date: '',
  toolsText: 'Python, Pandas, SQL',
  summary: '',
  link: '',
  status: 'published',
};

export default function AdminDsPanel({ profile, syncMode, onRefreshData, onNotify }) {
  const ds = profile.dsWorkspace || {
    visible: true,
    title: 'Data Science Lab',
    statusBadge: 'Active Track',
    headline: '',
    entries: [],
  };

  const [visible, setVisible] = useState(ds.visible !== false);
  const [title, setTitle] = useState(ds.title || 'Data Science Lab');
  const [statusBadge, setStatusBadge] = useState(ds.statusBadge || 'Active Track');
  const [headline, setHeadline] = useState(ds.headline || '');
  const [entryForm, setEntryForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const entries = Array.isArray(ds.entries) ? ds.entries : [];

  async function persistDsWorkspace(nextDs, successMsg) {
    setBusy(true);
    try {
      await saveProfile({ dsWorkspace: nextDs }, syncMode);
      await onRefreshData();
      onNotify(successMsg);
    } catch (err) {
      onNotify(err.message || 'Could not update Data Science section.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    await persistDsWorkspace(
      {
        visible,
        title: title.trim() || 'Data Science Lab',
        statusBadge: statusBadge.trim() || 'Active Track',
        headline: headline.trim(),
        entries,
      },
      'Data Science section settings updated live!'
    );
  }

  async function handleSaveEntry(e) {
    e.preventDefault();
    const tools = entryForm.toolsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const normalized = {
      id: entryForm.id || `ds-${Date.now()}`,
      title: entryForm.title.trim(),
      tag: entryForm.tag.trim() || 'Data Science',
      date: entryForm.date.trim(),
      tools,
      summary: entryForm.summary.trim(),
      link: entryForm.link.trim(),
      status: entryForm.status === 'draft' ? 'draft' : 'published',
    };

    const nextEntries = entryForm.id
      ? entries.map((item) => (item.id === entryForm.id ? normalized : item))
      : [normalized, ...entries];

    await persistDsWorkspace(
      { visible, title, statusBadge, headline, entries: nextEntries },
      entryForm.id ? `Updated "${normalized.title}" live!` : `Published "${normalized.title}" live!`
    );
    setEntryForm(null);
  }

  async function handleDeleteEntry(item) {
    const nextEntries = entries.filter((x) => x.id !== item.id);
    await persistDsWorkspace(
      { visible, title, statusBadge, headline, entries: nextEntries },
      `Removed "${item.title}".`
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={handleSaveSettings} className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 16 }}>
        <div className="cc-panel-title">
          <span>Data Science Section Settings (Update Anytime)</span>
          <FiDatabase size={14} />
        </div>

        <div className="cc-form">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />
            Show Data Science section on live portfolio
          </label>

          <div className="cc-form-row">
            <div>
              <label className="cc-field-label">SECTION TITLE</label>
              <input
                className="cc-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Data Science Lab"
              />
            </div>
            <div>
              <label className="cc-field-label">STATUS BADGE</label>
              <input
                className="cc-input"
                value={statusBadge}
                onChange={(e) => setStatusBadge(e.target.value)}
                placeholder="e.g. Updating Live, Exploring EDA, Active"
              />
            </div>
          </div>

          <div>
            <label className="cc-field-label">HEADLINE / SUMMARY</label>
            <textarea
              rows={2}
              className="cc-textarea"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Describe what you're currently exploring or building in Data Science..."
            />
          </div>

          <div>
            <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
              <FiCheck size={14} /> Save Data Science Settings
            </button>
          </div>
        </div>
      </form>

      <div className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 16 }}>
        {!entryForm ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <strong style={{ fontSize: '0.96rem' }}>Data Science Entries ({entries.length})</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Add notebooks, EDA reports, SQL analyses, datasets, or ML models anytime.
                </div>
              </div>
              <button
                type="button"
                className="cc-btn cc-btn-primary"
                onClick={() => setEntryForm({ ...EMPTY_DS_ENTRY })}
              >
                <FiPlus size={14} /> Add DS Work
              </button>
            </div>

            {entries.length === 0 ? (
              <div className="cc-alert">
                No Data Science entries yet. Whenever you start your first DS project or notebook, click{' '}
                <strong>+ Add DS Work</strong> to publish it live with zero downtime.
              </div>
            ) : (
              entries.map((item) => (
                <div
                  key={item.id}
                  className="cc-panel"
                  style={{
                    background: 'var(--bg-surface)',
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className="cc-badge featured">{item.tag}</span>
                      <span className={`cc-badge ${item.status === 'draft' ? 'draft' : ''}`}>{item.status}</span>
                      {item.date && (
                        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {item.date}
                        </span>
                      )}
                    </div>
                    <strong>{item.title}</strong>
                    {item.summary && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {item.summary}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="cc-btn"
                      onClick={() =>
                        setEntryForm({
                          ...item,
                          toolsText: (item.tools || []).join(', '),
                        })
                      }
                    >
                      <FiEdit2 size={14} />
                    </button>
                    <button type="button" className="cc-btn" disabled={busy} onClick={() => handleDeleteEntry(item)}>
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <form onSubmit={handleSaveEntry} className="cc-form">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{entryForm.id ? `Edit: ${entryForm.title}` : 'Add Data Science Work'}</strong>
              <button type="button" className="cc-btn" onClick={() => setEntryForm(null)}>
                Cancel
              </button>
            </div>

            <div className="cc-form-row">
              <div>
                <label className="cc-field-label">TITLE *</label>
                <input
                  required
                  className="cc-input"
                  value={entryForm.title}
                  onChange={(e) => setEntryForm({ ...entryForm, title: e.target.value })}
                  placeholder="e.g. Customer Churn EDA"
                />
              </div>
              <div>
                <label className="cc-field-label">TAG</label>
                <input
                  className="cc-input"
                  value={entryForm.tag}
                  onChange={(e) => setEntryForm({ ...entryForm, tag: e.target.value })}
                  placeholder="EDA / SQL / ML / Kaggle"
                />
              </div>
            </div>

            <div className="cc-form-row">
              <div>
                <label className="cc-field-label">TOOLS (COMMA SEPARATED)</label>
                <input
                  className="cc-input"
                  value={entryForm.toolsText}
                  onChange={(e) => setEntryForm({ ...entryForm, toolsText: e.target.value })}
                  placeholder="Python, Pandas, Matplotlib, SQL"
                />
              </div>
              <div>
                <label className="cc-field-label">DATE & STATUS</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="cc-input"
                    value={entryForm.date}
                    onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                    placeholder="Dec 2026"
                  />
                  <select
                    className="cc-select"
                    value={entryForm.status}
                    onChange={(e) => setEntryForm({ ...entryForm, status: e.target.value })}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="cc-field-label">SUMMARY *</label>
              <textarea
                required
                rows={3}
                className="cc-textarea"
                value={entryForm.summary}
                onChange={(e) => setEntryForm({ ...entryForm, summary: e.target.value })}
                placeholder="Key findings, dataset size, metrics, or model insights..."
              />
            </div>

            <div>
              <label className="cc-field-label">NOTEBOOK / GITHUB / KAGGLE LINK (OPTIONAL)</label>
              <input
                className="cc-input"
                value={entryForm.link}
                onChange={(e) => setEntryForm({ ...entryForm, link: e.target.value })}
                placeholder="https://github.com/..."
              />
            </div>

            <div>
              <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                <FiCheck size={14} /> {busy ? 'Saving...' : 'Save & Publish Live'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

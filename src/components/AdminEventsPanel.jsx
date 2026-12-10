import React, { useMemo, useState } from 'react';
import { FiCheck, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { createEventItem, deleteEventItem, updateEventItem } from '../services/portfolioApi';
import { sortEventsChronologically } from '../utils/eventSort';

const EMPTY_EVENT_FORM = {
  id: null,
  title: '',
  date: '',
  tag: 'Milestone',
  description: '',
  link: '',
  status: 'published',
};

export default function AdminEventsPanel({ events, syncMode, onRefreshData, onNotify }) {
  const orderedEvents = useMemo(() => sortEventsChronologically(events), [events]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (form.id) {
        await updateEventItem(form.id, form, syncMode);
        onNotify(`Updated milestone "${form.title}".`);
      } else {
        await createEventItem(form, syncMode);
        onNotify(`Published milestone "${form.title}".`);
      }
      setForm(null);
      await onRefreshData();
    } catch (err) {
      onNotify(err.message || 'Failed to save milestone.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(ev) {
    setBusy(true);
    try {
      await deleteEventItem(ev.id, syncMode);
      await onRefreshData();
      onNotify(`Removed "${ev.title}".`);
    } catch (err) {
      onNotify(err.message || 'Failed to remove milestone.');
    } finally {
      setBusy(false);
    }
  }

  if (!form) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Manage hackathons, talks, and milestones.
          </span>
          <button
            type="button"
            className="cc-btn cc-btn-primary"
            onClick={() => setForm({ ...EMPTY_EVENT_FORM })}
          >
            <FiPlus size={14} /> New Milestone
          </button>
        </div>

        {orderedEvents.map((ev) => (
          <div
            key={ev.id}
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
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                <span className="cc-badge featured">{ev.tag}</span>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {ev.date}
                </span>
              </div>
              <strong>{ev.title}</strong>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="cc-btn" onClick={() => setForm({ ...ev })} aria-label={`Edit ${ev.title}`}>
                <FiEdit2 size={14} />
              </button>
              <button
                type="button"
                className="cc-btn"
                disabled={busy}
                onClick={() => handleDelete(ev)}
                aria-label={`Delete ${ev.title}`}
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
        <strong>{form.id ? `Edit: ${form.title}` : 'Add New Milestone'}</strong>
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
          <label className="cc-field-label">DATE</label>
          <input
            className="cc-input"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            placeholder="e.g. Dec 2026"
          />
        </div>
      </div>
      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">TAG</label>
          <input
            className="cc-input"
            value={form.tag}
            onChange={(e) => setForm({ ...form, tag: e.target.value })}
            placeholder="Winner / DS Milestone / Talk"
          />
        </div>
        <div>
          <label className="cc-field-label">STATUS</label>
          <select
            className="cc-select"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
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
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>
      <div>
        <label className="cc-field-label">REFERENCE LINK (OPTIONAL)</label>
        <input
          className="cc-input"
          value={form.link || ''}
          onChange={(e) => setForm({ ...form, link: e.target.value })}
        />
      </div>
      <div>
        <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
          <FiCheck size={14} /> {busy ? 'Saving...' : 'Save Milestone'}
        </button>
      </div>
    </form>
  );
}

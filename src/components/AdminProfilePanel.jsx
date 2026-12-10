import React, { useEffect, useState } from 'react';
import { FiCheck } from 'react-icons/fi';
import { saveProfile } from '../services/portfolioApi';

export default function AdminProfilePanel({ profile, syncMode, onRefreshData, onNotify }) {
  const [form, setForm] = useState(profile);
  const [newSkill, setNewSkill] = useState({ name: '', category: 'Backend', level: 80, focus: 'Core' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  async function handleSave(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveProfile(form, syncMode);
      await onRefreshData();
      onNotify('Profile and skills updated.');
    } catch (err) {
      onNotify(err.message || 'Failed to save profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="cc-form">
      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">DISPLAY NAME</label>
          <input
            className="cc-input"
            value={form.name || ''}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">HEADER HANDLE</label>
          <input
            className="cc-input"
            value={form.handle || ''}
            onChange={(e) => setForm({ ...form, handle: e.target.value })}
          />
        </div>
      </div>

      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">AVAILABILITY STATUS</label>
          <input
            className="cc-input"
            value={form.availabilityStatus || ''}
            onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">ROLE TITLE</label>
          <input
            className="cc-input"
            value={form.roleTitle || ''}
            onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
          />
        </div>
      </div>

      <div className="cc-form-row">
        <div>
          <label className="cc-field-label">LOCATION</label>
          <input
            className="cc-input"
            value={form.location || ''}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
        </div>
        <div>
          <label className="cc-field-label">CONTACT EMAIL</label>
          <input
            className="cc-input"
            value={form.email || ''}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="cc-field-label">RECRUITER BIO</label>
        <textarea
          rows={3}
          className="cc-textarea"
          value={form.bioRecruiter || ''}
          onChange={(e) => setForm({ ...form, bioRecruiter: e.target.value })}
        />
      </div>

      <div>
        <label className="cc-field-label">CLIENT / FREELANCE BIO</label>
        <textarea
          rows={3}
          className="cc-textarea"
          value={form.bioFreelance || ''}
          onChange={(e) => setForm({ ...form, bioFreelance: e.target.value })}
        />
      </div>

      <div className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 14 }}>
        <div className="cc-panel-title">Technical Stack</div>
        <div className="cc-form-row">
          <input
            className="cc-input"
            placeholder="Technology (e.g. Python, Docker)"
            value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              className="cc-select"
              value={newSkill.category}
              onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
            >
              <option value="Backend">Backend</option>
              <option value="Frontend">Frontend</option>
              <option value="Data & DB">Data & DB</option>
              <option value="Data Science">Data Science</option>
              <option value="DevOps">DevOps</option>
            </select>
            <button
              type="button"
              className="cc-btn"
              onClick={() => {
                if (!newSkill.name.trim()) return;
                setForm({
                  ...form,
                  skills: [...(form.skills || []), { ...newSkill, name: newSkill.name.trim() }],
                });
                setNewSkill({ name: '', category: 'Backend', level: 80, focus: 'Core' });
              }}
            >
              Add
            </button>
          </div>
        </div>
        <div className="cc-chip-row" style={{ marginTop: 10 }}>
          {(form.skills || []).map((sk, idx) => (
            <span key={`${sk.name}-${idx}`} className="cc-badge">
              {sk.name} · {sk.category || 'Core'}
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    skills: (form.skills || []).filter((_, i) => i !== idx),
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
          <FiCheck size={14} /> {busy ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </form>
  );
}

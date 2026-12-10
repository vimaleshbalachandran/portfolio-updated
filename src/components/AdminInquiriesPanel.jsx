import React, { useEffect, useState } from 'react';
import { FiTrash2 } from 'react-icons/fi';
import { fetchInquiries, removeInquiry } from '../services/portfolioApi';

export default function AdminInquiriesPanel({ syncMode, onNotify }) {
  const [inquiries, setInquiries] = useState([]);

  useEffect(() => {
    let active = true;
    fetchInquiries(syncMode)
      .then((res) => {
        if (active) setInquiries(res.inquiries || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [syncMode]);

  async function handleDelete(id) {
    await removeInquiry(id, syncMode);
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    onNotify('Inquiry removed.');
  }

  if (inquiries.length === 0) {
    return <div className="cc-alert">No inquiries submitted yet.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {inquiries.map((inq) => (
        <div key={inq.id} className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 14 }}>
          <div className="cc-card-meta">
            <span className="cc-badge featured">{inq.audience}</span>
            <button
              type="button"
              className="cc-btn"
              onClick={() => handleDelete(inq.id)}
              aria-label={`Delete inquiry from ${inq.name}`}
            >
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
      ))}
    </div>
  );
}

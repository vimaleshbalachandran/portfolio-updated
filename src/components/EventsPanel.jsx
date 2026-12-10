import React, { useMemo } from 'react';
import { FiExternalLink } from 'react-icons/fi';
import { sortEventsChronologically } from '../utils/eventSort';

export default function EventsPanel({ events }) {
  const orderedEvents = useMemo(() => sortEventsChronologically(events), [events]);

  return (
    <section id="events" className="ed-section">
      <div className="ed-section-head">
        <div>
          <h2 className="ed-section-title">Events & Milestones</h2>
          <p className="ed-section-sub">Hackathons, technical presentations, and organizing roles.</p>
        </div>
        <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {orderedEvents.length} entries
        </span>
      </div>

      {orderedEvents.length === 0 ? (
        <div className="cc-alert">No published milestones yet.</div>
      ) : (
        <div className="ed-timeline">
          {orderedEvents.map((ev) => (
            <article key={ev.id} className="ed-timeline-row">
              <div className="ed-timeline-date">{ev.date || 'Date N/A'}</div>
              <div>
                <div className="ed-timeline-head">
                  <h3 className="ed-timeline-title">{ev.title}</h3>
                  <span className="cc-badge featured">{ev.tag}</span>
                  {ev.status === 'draft' && <span className="cc-badge draft">Draft</span>}
                </div>
                <p className="ed-timeline-desc">{ev.description}</p>
                {ev.link && (
                  <a
                    href={ev.link}
                    target="_blank"
                    rel="noreferrer"
                    className="ed-text-link accent mono"
                    style={{ fontSize: '0.76rem', marginTop: 8 }}
                  >
                    Reference <FiExternalLink size={12} />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

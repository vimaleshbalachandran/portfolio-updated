import React from 'react';
import { FiArrowUpRight, FiClock, FiDatabase, FiExternalLink, FiLayers, FiPlus } from 'react-icons/fi';

export default function CapabilitiesPanel({
  profile,
  lens,
  isAdmin,
  onSelectStack,
  onRequestService,
  onOpenAdminDs,
}) {
  const skills = profile.skills || [];
  const services = profile.services || [];
  const ds = profile.dsWorkspace || {
    visible: true,
    title: 'Data Science Lab',
    statusBadge: 'Active Track',
    headline: '',
    entries: [],
  };

  const visibleDsEntries = (ds.entries || []).filter((entry) => isAdmin || entry.status !== 'draft');
  const showDsColumn = lens !== 'freelance' && ds.visible !== false;

  return (
    <section id="capabilities" className="cc-panel">
      <div className="cc-section-head">
        <div>
          <h2 className="cc-section-title">
            {lens === 'freelance'
              ? 'Freelance Service Modules & Tech Matrix'
              : showDsColumn
                ? `Technical Stack & ${ds.title || 'Data Science'}`
                : 'Technical Stack Matrix'}
          </h2>
          <p className="cc-section-sub">
            {lens === 'freelance'
              ? 'Scoped full-stack & backend deliverables with predictable turnaround.'
              : 'Core full-stack engineering skills paired with live Data Science updates.'}
          </p>
        </div>
        <span className="cc-badge">{lens === 'freelance' ? 'Client Delivery' : 'Capabilities'}</span>
      </div>

      <div className={lens === 'freelance' || showDsColumn ? 'cc-two-col' : ''}>
        <div>
          <div className="cc-panel-title">
            <span>Stack Proficiency (Click to filter projects)</span>
            <FiLayers size={13} />
          </div>
          <div className="cc-skill-group">
            {skills.map((skill) => (
              <button
                key={skill.name}
                type="button"
                onClick={() => {
                  onSelectStack(skill.name.split(' ')[0]);
                  document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="cc-skill-row"
                style={{ textAlign: 'left', cursor: 'pointer' }}
              >
                <div className="cc-skill-row-head">
                  <span>
                    {skill.name}{' '}
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      · {skill.category}
                    </span>
                  </span>
                  <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent)' }}>
                    {skill.focus} · {skill.level}%
                  </span>
                </div>
                <div className="cc-bar-track">
                  <div className="cc-bar-fill" style={{ width: `${Math.min(100, Math.max(10, skill.level))}%` }} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {lens === 'freelance' && (
          <div>
            <div className="cc-panel-title">
              <span>Freelance Service Modules</span>
              <FiClock size={13} />
            </div>
            <div className="cc-services-list">
              {services.map((srv) => (
                <div key={srv.id || srv.title} className="cc-service-item">
                  <div className="cc-card-meta">
                    <strong style={{ fontSize: '0.96rem' }}>{srv.title}</strong>
                    <span className="cc-badge featured">{srv.turnaround}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    {srv.description}
                  </p>
                  <div className="cc-chip-row" style={{ marginTop: 10, justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="cc-chip-row">
                      {(srv.stack || []).map((item) => (
                        <span key={item} className="cc-badge">
                          {item}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="cc-btn"
                      style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                      onClick={() => onRequestService(srv.title)}
                    >
                      <span>Request Scope</span>
                      <FiArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showDsColumn && (
          <div>
            <div className="cc-panel-title">
              <span>{ds.title || 'Data Science Lab'}</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {ds.statusBadge && <span className="cc-badge featured">{ds.statusBadge}</span>}
                {isAdmin && (
                  <button
                    type="button"
                    className="cc-btn"
                    style={{ padding: '3px 9px', fontSize: '0.72rem' }}
                    onClick={onOpenAdminDs}
                  >
                    <FiPlus size={12} /> Manage DS
                  </button>
                )}
              </div>
            </div>

            {ds.headline && (
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 12 }}>{ds.headline}</p>
            )}

            {visibleDsEntries.length === 0 ? (
              <div className="cc-roadmap-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.94rem' }}>
                  <FiDatabase size={15} style={{ color: 'var(--accent)' }} />
                  <span>Ready for Upcoming Data Science Work</span>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                  Exploratory SQL queries, Python notebooks, datasets, and ML experiments will appear here as they are
                  published.
                </p>
              </div>
            ) : (
              <div className="cc-roadmap-list">
                {visibleDsEntries.map((entry) => (
                  <article key={entry.id} className="cc-roadmap-item">
                    <div className="cc-card-meta">
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="cc-badge featured">{entry.tag}</span>
                        {entry.status === 'draft' && <span className="cc-badge draft">Draft</span>}
                      </div>
                      {entry.date && (
                        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {entry.date}
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: 8 }}>{entry.title}</div>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>{entry.summary}</p>
                    <div className="cc-chip-row" style={{ marginTop: 10, justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="cc-chip-row">
                        {(entry.tools || []).map((tool) => (
                          <span key={tool} className="cc-badge">
                            {tool}
                          </span>
                        ))}
                      </div>
                      {entry.link && (
                        <a
                          href={entry.link}
                          target="_blank"
                          rel="noreferrer"
                          className="mono"
                          style={{ fontSize: '0.76rem', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          Open <FiExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

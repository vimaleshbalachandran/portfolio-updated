import React, { useMemo } from 'react';
import { FiArrowUpRight, FiExternalLink, FiPlus } from 'react-icons/fi';

export default function CapabilitiesPanel({
  profile,
  lens,
  isAdmin,
  onSelectStack,
  onRequestService,
  onOpenAdminDs,
}) {
  const services = profile.services || [];
  const ds = profile.dsWorkspace || {
    visible: true,
    title: 'Data Science Lab',
    statusBadge: 'Active Track',
    headline: '',
    entries: [],
  };

  const groupedSkills = useMemo(() => {
    const groups = new Map();
    for (const skill of profile.skills || []) {
      const cat = skill.category || 'Core';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(skill);
    }
    return Array.from(groups.entries());
  }, [profile.skills]);

  const visibleDsEntries = (ds.entries || []).filter((entry) => isAdmin || entry.status !== 'draft');
  const showDsColumn = lens !== 'freelance' && ds.visible !== false;

  return (
    <section id="capabilities" className="ed-section">
      <div className="ed-section-head">
        <div>
          <h2 className="ed-section-title">
            {lens === 'freelance'
              ? 'Services & Engineering Stack'
              : showDsColumn
                ? `Capabilities & ${ds.title || 'Data Science'}`
                : 'Technical Capabilities'}
          </h2>
          <p className="ed-section-sub">
            {lens === 'freelance'
              ? 'Scoped web applications, backend APIs, and dashboards with clear deliverables.'
              : 'Click any technology below to filter related projects above.'}
          </p>
        </div>
      </div>

      <div className={lens === 'freelance' || showDsColumn ? 'ed-two-col' : ''}>
        <div>
          <div className="ed-subhead">
            <span>Technical Stack</span>
          </div>
          <div className="ed-stack-groups">
            {groupedSkills.map(([category, items]) => (
              <div key={category} className="ed-stack-group">
                <div className="ed-stack-group-title">{category}</div>
                <div className="cc-chip-row">
                  {items.map((skill) => (
                    <button
                      key={skill.name}
                      type="button"
                      className="cc-chip"
                      onClick={() => {
                        const filterKey = skill.name.includes('/')
                          ? skill.name.split('/').pop().trim()
                          : skill.name;
                        onSelectStack(filterKey);
                        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      <span>{skill.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {lens === 'freelance' && (
          <div>
            <div className="ed-subhead">
              <span>Service Offerings</span>
            </div>
            <div className="ed-service-list">
              {services.map((srv) => (
                <div key={srv.id || srv.title} className="ed-card-plain">
                  <div className="cc-card-meta">
                    <strong style={{ fontSize: '0.96rem' }}>{srv.title}</strong>
                    <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent)' }}>
                      {srv.turnaround}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    {srv.description}
                  </p>
                  <div
                    className="cc-chip-row"
                    style={{ marginTop: 12, justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div className="cc-chip-row">
                      {(srv.stack || []).map((item) => (
                        <span key={item} className="cc-badge">
                          {item}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="ed-text-link accent"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      onClick={() => onRequestService(srv.title)}
                    >
                      <span>Request Scope</span>
                      <FiArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showDsColumn && (
          <div>
            <div className="ed-subhead">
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
                    <FiPlus size={12} /> Manage
                  </button>
                )}
              </div>
            </div>

            {ds.headline && (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 12 }}>{ds.headline}</p>
            )}

            {visibleDsEntries.length === 0 ? (
              <div className="ed-card-plain">
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  Exploratory SQL analyses, Python notebooks, and ML experiments will be published here.
                </p>
              </div>
            ) : (
              <div className="ed-ds-list">
                {visibleDsEntries.map((entry) => (
                  <article key={entry.id} className="ed-card-plain">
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
                    <div style={{ fontWeight: 600, fontSize: '0.96rem', marginTop: 8 }}>{entry.title}</div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>{entry.summary}</p>
                    <div
                      className="cc-chip-row"
                      style={{ marginTop: 10, justifyContent: 'space-between', alignItems: 'center' }}
                    >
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
                          className="ed-text-link accent mono"
                          style={{ fontSize: '0.76rem' }}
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

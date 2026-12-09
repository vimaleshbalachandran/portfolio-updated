import React, { useEffect, useState } from 'react';
import { FiBriefcase, FiCheck, FiCode, FiDatabase, FiExternalLink, FiGithub, FiImage, FiLayers, FiX } from 'react-icons/fi';

export default function ProjectDrawer({ project, lens, onClose, onRequestSimilar }) {
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    if (!project) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const overview = project.overview || {};
  const arch = project.architecture || {};

  return (
    <div className="cc-drawer-backdrop" onClick={onClose}>
      <aside
        className="cc-drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`${project.title} Inspector`}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="cc-badge featured">{project.category}</span>
              {overview.timeline && <span className="cc-badge">{overview.timeline}</span>}
              {overview.context && <span className="cc-badge">{overview.context}</span>}
            </div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 700 }}>{project.title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 4 }}>{project.summary}</p>
          </div>
          <button type="button" className="cc-btn" onClick={onClose} aria-label="Close project drawer">
            <FiX size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div className="cc-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'overview'}
              className={`cc-tab ${tab === 'overview' ? 'active' : ''}`}
              onClick={() => setTab('overview')}
            >
              <FiBriefcase size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              Overview (Impact & Scope)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'architecture'}
              className={`cc-tab ${tab === 'architecture' ? 'active' : ''}`}
              onClick={() => setTab('architecture')}
            >
              <FiCode size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              Under the Hood (Architecture & SQL)
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className={`cc-btn ${!project.liveUrl ? 'cc-btn-primary' : ''}`}
              >
                <FiGithub size={14} />
                <span>{project.liveUrl ? 'Code' : 'View on GitHub'}</span>
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="cc-btn cc-btn-primary">
                <FiExternalLink size={14} />
                <span>Live</span>
              </a>
            )}
          </div>
        </div>

        <div className="cc-chip-row">
          {(project.techStack || []).map((tech) => (
            <span key={tech} className="cc-badge">
              {tech}
            </span>
          ))}
        </div>

        {tab === 'overview' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(project.metrics || []).length > 0 && (
              <div className="cc-metric-strip">
                {project.metrics.map((m, idx) => (
                  <div key={idx} className="cc-metric-box">
                    <div className="cc-metric-label">{m.label}</div>
                    <div className="cc-metric-val">{m.value}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
              <div className="cc-panel-title">01 // Problem Statement</div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {overview.problem || 'Problem statement not provided yet.'}
              </p>
            </div>

            <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
              <div className="cc-panel-title">02 // Engineering Solution</div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {overview.solution || 'Solution details not provided yet.'}
              </p>
            </div>

            <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
              <div className="cc-panel-title">03 // Outcome & Impact</div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {overview.impact || 'Delivered end-to-end implementation with modular architecture and persistent storage.'}
              </p>
            </div>

            {Array.isArray(project.screenshots) && project.screenshots.length > 0 && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">
                  <span>Application Preview</span>
                  <FiImage size={13} />
                </div>
                <div className="cc-preview-grid">
                  {project.screenshots.map((src, idx) => (
                    <a
                      key={`${src}-${idx}`}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="cc-preview-card"
                      title="Open full preview"
                    >
                      <img src={src} alt={`${project.title} preview ${idx + 1}`} loading="lazy" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {(overview.deliverables || []).length > 0 && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">Key Deliverables</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {overview.deliverables.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                      <FiCheck size={14} style={{ color: 'var(--emerald)' }} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 6 }}>
              <button type="button" className="cc-btn" onClick={() => setTab('architecture')}>
                Inspect Architecture & SQL →
              </button>
              <button
                type="button"
                className="cc-btn cc-btn-primary"
                onClick={() => {
                  onRequestSimilar(project.title);
                  onClose();
                }}
              >
                {lens === 'freelance' ? 'Request Similar Build' : 'Ask About This Build'}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(arch.components || []).length > 0 && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">
                  <span>System Layers</span>
                  <FiLayers size={13} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {arch.components.map((comp, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 12px',
                        borderRadius: 10,
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span className="cc-badge featured">L{idx + 1}</span>
                      <span>{comp}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {arch.sqlSchema && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">
                  <span>SQL Schema / Query Pattern</span>
                  <FiDatabase size={13} />
                </div>
                <pre className="cc-code-block">{arch.sqlSchema}</pre>
              </div>
            )}

            {(arch.apiEndpoints || []).length > 0 && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">API Contract</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {arch.apiEndpoints.map((ep, idx) => (
                    <div key={idx} className="cc-endpoint-row">
                      <span className="cc-method">{ep.method}</span>
                      <span className="mono" style={{ fontSize: '0.78rem' }}>
                        {ep.path}
                      </span>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{ep.purpose}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {arch.tradeoffs && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">Engineering Trade-offs</div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{arch.tradeoffs}</p>
              </div>
            )}

            {arch.challenges && (
              <div className="cc-panel" style={{ background: 'var(--bg-elevated)' }}>
                <div className="cc-panel-title">Challenges Solved</div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{arch.challenges}</p>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

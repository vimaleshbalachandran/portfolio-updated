import React, { useMemo, useState } from 'react';
import { FiArrowRight, FiCode, FiExternalLink, FiGithub, FiImage, FiSearch, FiStar } from 'react-icons/fi';

const CATEGORIES = ['All', 'Full-Stack', 'Backend / API', 'Data & Analytics'];

function normalizeStackLabel(raw) {
  const lower = String(raw || '').trim().toLowerCase();
  if (!lower) return '';
  if (lower.startsWith('java') && !lower.startsWith('javascript')) return 'Java';
  if (lower.startsWith('spring boot')) return 'Spring Boot';
  if (lower.startsWith('spring security')) return 'Spring Security';
  if (lower.startsWith('spring data')) return 'Spring Data JPA';
  if (lower.startsWith('react')) return 'React';
  if (lower.startsWith('typescript')) return 'TypeScript';
  if (lower.startsWith('javascript')) return 'JavaScript';
  if (lower.startsWith('node')) return 'Node.js';
  if (lower.startsWith('postgres')) return 'PostgreSQL';
  if (lower.startsWith('mysql')) return 'MySQL';
  if (lower === 'sql') return 'SQL';
  if (lower.startsWith('tailwind')) return 'Tailwind CSS';
  return String(raw).trim();
}

function stackMatchesFilter(techList, activeStack) {
  if (activeStack === 'All') return true;
  const needle = activeStack.toLowerCase();
  return (techList || []).some((raw) => {
    const t = String(raw || '').toLowerCase();
    const norm = normalizeStackLabel(raw).toLowerCase();
    if (norm === needle) return true;
    if (needle === 'java') return t.startsWith('java') && !t.startsWith('javascript');
    return t.includes(needle);
  });
}

export default function ProjectsBoard({
  projects,
  activeStack,
  onSelectStack,
  onInspectProject,
  lens,
  isAdmin,
  onOpenAdminNewProject,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const availableStacks = useMemo(() => {
    const set = new Set(['All']);
    for (const p of projects) {
      for (const tech of p.techStack || []) {
        const normalized = normalizeStackLabel(tech);
        if (normalized) set.add(normalized);
      }
    }
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (category !== 'All' && project.category !== category) return false;
      if (!stackMatchesFilter(project.techStack, activeStack)) return false;
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.tagline.toLowerCase().includes(q) ||
        project.summary.toLowerCase().includes(q) ||
        (project.techStack || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeStack, category, projects, search]);

  return (
    <section id="projects" className="cc-panel">
      <div className="cc-section-head">
        <div>
          <h2 className="cc-section-title">
            {lens === 'freelance' ? 'Delivered Builds & Client Case Studies' : 'Engineering Projects & Architecture'}
          </h2>
          <p className="cc-section-sub">
            Select any project to open its Dual-Audience Inspector (<strong>Overview</strong> +{' '}
            <strong>Under the Hood</strong>).
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="cc-btn cc-btn-primary" onClick={onOpenAdminNewProject}>
            + Publish New Project
          </button>
        )}
      </div>

      <div className="cc-filter-bar">
        <div className="cc-filter-top">
          <div className="cc-search-box">
            <FiSearch size={15} className="cc-search-icon" />
            <input
              type="text"
              className="cc-input cc-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects, SQL, Spring Boot, React..."
            />
          </div>

          <div className="cc-tabs" role="tablist" aria-label="Project Categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={`cc-tab ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="cc-chip-row">
          {availableStacks.map((tech) => (
            <button
              key={tech}
              type="button"
              className={`cc-chip ${activeStack === tech ? 'active' : ''}`}
              onClick={() => onSelectStack(tech)}
            >
              {tech}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cc-alert">
          No projects match the active filters.{' '}
          <button
            type="button"
            className="cc-btn"
            style={{ marginLeft: 10, padding: '4px 10px' }}
            onClick={() => {
              setSearch('');
              setCategory('All');
              onSelectStack('All');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="cc-projects-grid">
          {filtered.map((project) => (
            <article key={project.id} className="cc-project-card">
              <div>
                <div className="cc-card-meta">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="cc-badge">{project.category}</span>
                    {project.featured && (
                      <span className="cc-badge featured">
                        <FiStar size={11} /> Featured
                      </span>
                    )}
                    {project.status === 'draft' && <span className="cc-badge draft">Draft</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="cc-chip"
                        title="GitHub Repository"
                      >
                        <FiGithub size={13} />
                      </a>
                    )}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="cc-chip"
                        title="Live Deployment"
                      >
                        <FiExternalLink size={13} />
                      </a>
                    )}
                  </div>
                </div>

                <h3 className="cc-project-title">{project.title}</h3>
                <p className="cc-project-tagline">{project.tagline || project.summary}</p>
              </div>

              {(project.metrics || []).length > 0 && (
                <div className="cc-metric-strip">
                  {project.metrics.slice(0, 3).map((metric, idx) => (
                    <div key={`${project.id}-m-${idx}`} className="cc-metric-box">
                      <div className="cc-metric-label">{metric.label}</div>
                      <div className="cc-metric-val">{metric.value}</div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <div className="cc-chip-row" style={{ marginBottom: 12 }}>
                  {(project.techStack || []).map((tech) => (
                    <span key={tech} className="cc-badge">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="cc-card-footer">
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <FiCode size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Overview + Architecture
                    {Array.isArray(project.screenshots) && project.screenshots.length > 0 && (
                      <>
                        {' · '}
                        <FiImage size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                        Preview
                      </>
                    )}
                  </span>
                  <button type="button" className="cc-btn cc-btn-primary" onClick={() => onInspectProject(project)}>
                    <span>Inspect</span>
                    <FiArrowRight size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

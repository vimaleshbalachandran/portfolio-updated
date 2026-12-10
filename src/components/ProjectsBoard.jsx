import React, { useMemo, useState } from 'react';
import { FiArrowRight, FiExternalLink, FiGithub, FiSearch } from 'react-icons/fi';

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
    <section id="projects" className="ed-section">
      <div className="ed-section-head">
        <div>
          <h2 className="ed-section-title">
            {lens === 'freelance' ? 'Client Builds & Case Studies' : 'Selected Projects'}
          </h2>
          <p className="ed-section-sub">
            Open any project for the full write-up, system layers, API contracts, and SQL schema.
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="cc-btn cc-btn-primary" onClick={onOpenAdminNewProject}>
            + New Project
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
              placeholder="Filter by title or stack..."
              aria-label="Search projects"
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
          No projects match the current filters.
          <button
            type="button"
            className="cc-btn"
            style={{ marginLeft: 12, padding: '4px 10px' }}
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
        <div className="ed-projects-grid">
          {filtered.map((project) => {
            const previewSrc = Array.isArray(project.screenshots) ? project.screenshots[0] : '';
            const visibleStack = (project.techStack || []).slice(0, 5);
            const remainingStackCount = Math.max(0, (project.techStack || []).length - visibleStack.length);

            return (
              <article key={project.id} className="ed-project-card">
                {previewSrc && (
                  <button
                    type="button"
                    className="ed-project-thumb"
                    onClick={() => onInspectProject(project)}
                    aria-label={`Open ${project.title} case study`}
                  >
                    <img src={previewSrc} alt={`${project.title} interface preview`} loading="lazy" />
                  </button>
                )}

                <div className="ed-project-body">
                  <div>
                    <div className="ed-project-meta">
                      <span>
                        {project.category}
                        {project.overview?.context ? ` · ${project.overview.context}` : ''}
                      </span>
                      {project.status === 'draft' && <span className="cc-badge draft">Draft</span>}
                    </div>

                    <h3 className="ed-project-title">
                      <button
                        type="button"
                        onClick={() => onInspectProject(project)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          textAlign: 'left',
                          cursor: 'pointer',
                          font: 'inherit',
                        }}
                      >
                        {project.title}
                      </button>
                    </h3>
                    <p className="ed-project-summary">{project.tagline || project.summary}</p>
                  </div>

                  <div>
                    <div className="cc-chip-row" style={{ marginBottom: 14 }}>
                      {visibleStack.map((tech) => (
                        <span key={tech} className="cc-badge">
                          {tech}
                        </span>
                      ))}
                      {remainingStackCount > 0 && (
                        <span className="cc-badge">+{remainingStackCount}</span>
                      )}
                    </div>

                    <div className="ed-project-footer">
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                        {project.repoUrl && (
                          <a href={project.repoUrl} target="_blank" rel="noreferrer" className="ed-text-link">
                            <FiGithub size={14} />
                            <span>Source</span>
                          </a>
                        )}
                        {project.liveUrl && (
                          <a href={project.liveUrl} target="_blank" rel="noreferrer" className="ed-text-link">
                            <FiExternalLink size={14} />
                            <span>Live</span>
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        className="ed-text-link accent"
                        onClick={() => onInspectProject(project)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        <span>Case Study</span>
                        <FiArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

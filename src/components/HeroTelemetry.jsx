import React, { useEffect, useRef } from 'react';
import { FiArrowRight, FiCopy, FiGithub, FiLinkedin } from 'react-icons/fi';
import profilePic from '../assets/Vimal.jpg';

const ADMIN_TRIGGER_CLICKS = 5;
const ADMIN_TRIGGER_WINDOW_MS = 2500;

export default function HeroTelemetry({ profile, lens, projects, dbType, onCopyEmail, onSecretAdminTrigger }) {
  const bio = lens === 'freelance' ? profile.bioFreelance : profile.bioRecruiter;
  const tagline = lens === 'freelance' ? profile.taglineFreelance : profile.taglineRecruiter;
  const ds = profile.dsWorkspace || { visible: true, title: 'Data Science Lab', statusBadge: 'Active Track', entries: [] };
  const publishedDsCount = (ds.entries || []).filter((item) => item.status !== 'draft').length;
  const dbLabel = dbType === 'postgres' ? 'PostgreSQL' : 'SQLite';

  const clickStateRef = useRef({ count: 0, timerId: null });

  useEffect(() => {
    const state = clickStateRef.current;
    return () => {
      if (state.timerId) clearTimeout(state.timerId);
    };
  }, []);

  function handleAvatarClick() {
    if (!onSecretAdminTrigger) return;
    const state = clickStateRef.current;
    if (state.timerId) clearTimeout(state.timerId);

    state.count += 1;
    if (state.count >= ADMIN_TRIGGER_CLICKS) {
      state.count = 0;
      state.timerId = null;
      onSecretAdminTrigger();
      return;
    }

    state.timerId = setTimeout(() => {
      state.count = 0;
      state.timerId = null;
    }, ADMIN_TRIGGER_WINDOW_MS);
  }

  return (
    <section id="overview" className="cc-hero-card">
      <div className="cc-hero-top">
        <div className="cc-hero-identity">
          <img
            src={profilePic}
            alt={profile.name}
            className="cc-avatar"
            onClick={handleAvatarClick}
            draggable={false}
            style={{ userSelect: 'none' }}
          />
          <div>
            <div className="cc-status-badge">
              <span className="cc-dot" />
              <span>{profile.availabilityStatus}</span>
            </div>
            <h1 className="cc-hero-title">{profile.name}</h1>
            <p className="cc-hero-role">{profile.roleTitle}</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a href={profile.github} target="_blank" rel="noreferrer" className="cc-btn">
            <FiGithub size={15} />
            <span>GitHub</span>
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer" className="cc-btn">
            <FiLinkedin size={15} />
            <span>LinkedIn</span>
          </a>
          <button type="button" className="cc-btn" onClick={onCopyEmail}>
            <FiCopy size={14} />
            <span>Copy Email</span>
          </button>
        </div>
      </div>

      <p className="cc-hero-bio" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
        {tagline}
      </p>
      <p className="cc-hero-bio" style={{ marginTop: 8 }}>
        {bio}
      </p>

      <div className="cc-hero-actions">
        <a href="#projects" className="cc-btn cc-btn-primary">
          <span>{lens === 'freelance' ? 'Inspect Case Studies' : 'Explore Projects & Architecture'}</span>
          <FiArrowRight size={15} />
        </a>
        <a href="#contact" className="cc-btn">
          <span>{lens === 'freelance' ? 'Scope a Freelance Project' : 'Discuss a Role'}</span>
        </a>
        <a href="#capabilities" className="cc-btn">
          <span>
            {lens === 'freelance'
              ? 'View Services & Turnaround'
              : ds.visible !== false
                ? `View Stack & ${ds.title || 'Data Science'}`
                : 'View Technical Stack'}
          </span>
        </a>
      </div>

      <div className="cc-kpi-grid">
        <div className="cc-kpi">
          <div className="cc-kpi-label">Active Builds</div>
          <div className="cc-kpi-value">{projects.length} Published</div>
          <div className="cc-kpi-sub">Click any card for Overview + Code</div>
        </div>
        <div className="cc-kpi">
          <div className="cc-kpi-label">Backend & DB</div>
          <div className="cc-kpi-value">Java · Spring · Node</div>
          <div className="cc-kpi-sub">Backed by relational SQL modeling</div>
        </div>
        <div className="cc-kpi">
          <div className="cc-kpi-label">Frontend Stack</div>
          <div className="cc-kpi-value">React · TypeScript</div>
          <div className="cc-kpi-sub">HTML5 · CSS3 · Modern JS</div>
        </div>
        <div className="cc-kpi">
          <div className="cc-kpi-label">{ds.visible !== false ? ds.title || 'Data Science' : 'Architecture'}</div>
          <div className="cc-kpi-value">
            {ds.visible !== false
              ? publishedDsCount > 0
                ? `${publishedDsCount} Published`
                : ds.statusBadge || 'Active Track'
              : 'Full-Stack + SQL'}
          </div>
          <div className="cc-kpi-sub">
            {ds.visible !== false ? 'Notebooks, SQL & ML experiments' : `${dbLabel}-backed REST & SSE API`}
          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useEffect, useRef } from 'react';
import { FiArrowRight, FiCopy, FiGithub, FiLinkedin } from 'react-icons/fi';
import profilePic from '../assets/Vimal.jpg';

const ADMIN_TRIGGER_CLICKS = 5;
const ADMIN_TRIGGER_WINDOW_MS = 2500;

export default function HeroSection({ profile, lens, projects, onCopyEmail, onSecretAdminTrigger }) {
  const bio = lens === 'freelance' ? profile.bioFreelance : profile.bioRecruiter;
  const tagline = lens === 'freelance' ? profile.taglineFreelance : profile.taglineRecruiter;
  const ds = profile.dsWorkspace || { visible: true, title: 'Data Science Lab', entries: [] };
  const publishedDsCount = (ds.entries || []).filter((item) => item.status !== 'draft').length;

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
    <section id="overview" className="ed-hero">
      <div className="ed-hero-header">
        <img
          src={profilePic}
          alt={profile.name}
          className="ed-avatar"
          onClick={handleAvatarClick}
          draggable={false}
        />
        <div>
          <div className="ed-eyebrow">
            <span className="ed-status-dot" aria-hidden="true" />
            <span>{profile.availabilityStatus}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.location}</span>
          </div>
          <h1 className="ed-hero-title">{profile.name}</h1>
          <p className="ed-hero-role">{profile.roleTitle}</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p className="ed-hero-lead">{tagline}</p>
        <p className="ed-hero-bio">{bio}</p>
      </div>

      <div className="ed-hero-actions">
        <a href="#projects" className="cc-btn cc-btn-primary">
          <span>{lens === 'freelance' ? 'View Case Studies' : 'View Projects'}</span>
          <FiArrowRight size={15} />
        </a>
        <a href="#contact" className="cc-btn">
          <span>{lens === 'freelance' ? 'Start a Project' : 'Get in Touch'}</span>
        </a>
        <a href={profile.github} target="_blank" rel="noreferrer" className="cc-btn cc-btn-ghost">
          <FiGithub size={15} />
          <span>GitHub</span>
        </a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer" className="cc-btn cc-btn-ghost">
          <FiLinkedin size={15} />
          <span>LinkedIn</span>
        </a>
        <button type="button" className="cc-btn cc-btn-ghost" onClick={onCopyEmail}>
          <FiCopy size={14} />
          <span>Copy Email</span>
        </button>
      </div>

      <div className="ed-hero-meta-strip">
        <div>
          <div className="ed-meta-label">Primary Stack</div>
          <div className="ed-meta-value">Java · Spring Boot · React · TypeScript · SQL</div>
        </div>
        <div>
          <div className="ed-meta-label">{lens === 'freelance' ? 'Client Work' : 'Focus Areas'}</div>
          <div className="ed-meta-value">
            {lens === 'freelance'
              ? 'Full-Stack Web Apps, REST APIs & Dashboards'
              : 'Backend Systems, Web Apps & Relational Modeling'}
          </div>
        </div>
        <div>
          <div className="ed-meta-label">Published Work</div>
          <div className="ed-meta-value">
            {projects.length} Engineering {projects.length === 1 ? 'Project' : 'Projects'}
            {ds.visible !== false && publishedDsCount > 0 ? ` · ${publishedDsCount} DS Notes` : ''}
          </div>
        </div>
      </div>
    </section>
  );
}

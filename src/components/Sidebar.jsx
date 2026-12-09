import React from 'react';
import { FiActivity, FiCalendar, FiCode, FiCpu, FiDatabase, FiGithub, FiLinkedin, FiMail, FiSend } from 'react-icons/fi';

export default function Sidebar({ profile, projectCount, eventCount, lens, activeStack, onSelectStack }) {
  const quickLinks = [
    { href: '#overview', label: 'Overview', icon: <FiActivity size={15} /> },
    { href: '#projects', label: 'Projects', icon: <FiCode size={15} />, count: projectCount },
    {
      href: '#capabilities',
      label:
        lens === 'freelance'
          ? 'Services & Stack'
          : profile.dsWorkspace?.visible === false
            ? 'Technical Stack'
            : 'Stack & Data Science',
      icon: <FiCpu size={15} />,
    },
    { href: '#events', label: 'Events & Milestones', icon: <FiCalendar size={15} />, count: eventCount },
    { href: '#contact', label: lens === 'freelance' ? 'Start a Brief' : 'Contact & Links', icon: <FiSend size={15} /> },
  ];

  const coreFilters = ['All', 'Java', 'Spring Boot', 'React', 'TypeScript', 'Node.js', 'SQL'];

  return (
    <aside className="cc-sidebar">
      <div className="cc-panel">
        <div className="cc-panel-title">
          <span>Navigation</span>
          <span className="mono">{lens}</span>
        </div>
        <nav className="cc-nav-list">
          {quickLinks.map((item) => (
            <a key={item.href} href={item.href} className="cc-nav-link">
              <span className="cc-nav-link-left">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.count === 'number' && <span className="cc-nav-count">{item.count}</span>}
            </a>
          ))}
        </nav>
      </div>

      <div className="cc-panel">
        <div className="cc-panel-title">
          <span>Stack Filter</span>
          <FiDatabase size={13} />
        </div>
        <div className="cc-chip-row">
          {coreFilters.map((tech) => (
            <button
              key={tech}
              type="button"
              className={`cc-chip ${activeStack === tech ? 'active' : ''}`}
              onClick={() => {
                onSelectStack(tech);
                const el = document.getElementById('projects');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              {tech}
            </button>
          ))}
        </div>
      </div>

      <div className="cc-panel">
        <div className="cc-panel-title">
          <span>System Telemetry</span>
        </div>
        <div className="cc-spec-list">
          <div className="cc-spec-row">
            <span className="cc-spec-label">PRIMARY ROLE</span>
            <span className="cc-spec-value">Full-Stack Developer</span>
          </div>
          {/* <div className="cc-spec-row">
            <span className="cc-spec-label">DATA SCIENCE</span>
            <span className="cc-spec-value">{profile.dsWorkspace?.statusBadge || 'Active Track'}</span>
          </div> */}
          <div className="cc-spec-row">
            <span className="cc-spec-label">LOCATION</span>
            <span className="cc-spec-value">{profile.location}</span>
          </div>
          <div className="cc-spec-row">
            <span className="cc-spec-label">CONNECT</span>
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <a href={profile.github} target="_blank" rel="noreferrer" className="cc-chip" title="GitHub">
                <FiGithub size={13} />
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="cc-chip" title="LinkedIn">
                <FiLinkedin size={13} />
              </a>
              <a href={`mailto:${profile.email}`} className="cc-chip" title="Email">
                <FiMail size={13} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

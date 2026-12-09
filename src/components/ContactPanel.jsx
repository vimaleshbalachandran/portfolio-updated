import React, { useEffect, useState } from 'react';
import { FiGithub, FiLinkedin, FiMail, FiSend } from 'react-icons/fi';
import { submitInquiry } from '../services/portfolioApi';

export default function ContactPanel({ profile, lens, prefilledScope, syncMode }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [scope, setScope] = useState(prefilledScope || 'Full-Stack Web App');
  const [budgetOrRole, setBudgetOrRole] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (prefilledScope) {
      setScope(prefilledScope);
    } else if (lens === 'recruiter') {
      setScope('Full-Stack Developer Role');
    } else {
      setScope('Full-Stack Web Apps & MVPs');
    }
  }, [lens, prefilledScope]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await submitInquiry(
        {
          audience: lens,
          name,
          email,
          company,
          scope,
          budgetOrRole,
          message,
        },
        syncMode
      );
      setFeedback({
        type: 'success',
        text:
          syncMode === 'live-api'
            ? 'Inquiry received! Thank you — Vimalesh will get back to you shortly.'
            : 'Inquiry captured locally. For immediate reply, also ping via email or LinkedIn.',
      });
      setName('');
      setEmail('');
      setCompany('');
      setBudgetOrRole('');
      setMessage('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not submit inquiry.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="cc-panel">
      <div className="cc-section-head">
        <div>
          <h2 className="cc-section-title">
            {lens === 'freelance' ? 'Start a Freelance Project Brief' : 'Recruiter & Collaboration Console'}
          </h2>
          <p className="cc-section-sub">
            {lens === 'freelance'
              ? 'Share your scope and timeline — saved directly to the portfolio backend.'
              : 'Interested in Full-Stack engineering roles or Data-focused teams? Reach out below.'}
          </p>
        </div>
        <span className="cc-badge featured">{lens === 'freelance' ? 'Freelance Brief' : 'Hiring Inquiry'}</span>
      </div>

      <div className="cc-contact-grid">
        <form className="cc-form" onSubmit={handleSubmit}>
          {feedback && <div className={`cc-alert ${feedback.type}`}>{feedback.text}</div>}

          <div className="cc-form-row">
            <div>
              <label className="cc-field-label" htmlFor="inq-name">
                YOUR NAME *
              </label>
              <input
                id="inq-name"
                required
                className="cc-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lens === 'freelance' ? 'Founder / Client Name' : 'Recruiter / Hiring Manager'}
              />
            </div>
            <div>
              <label className="cc-field-label" htmlFor="inq-email">
                EMAIL *
              </label>
              <input
                id="inq-email"
                type="email"
                required
                className="cc-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div className="cc-form-row">
            <div>
              <label className="cc-field-label" htmlFor="inq-scope">
                {lens === 'freelance' ? 'PROJECT SCOPE' : 'OPPORTUNITY TYPE'}
              </label>
              <select id="inq-scope" className="cc-select" value={scope} onChange={(e) => setScope(e.target.value)}>
                {lens === 'freelance' ? (
                  <>
                    <option value="Full-Stack Web Apps & MVPs">Full-Stack Web Apps & MVPs</option>
                    <option value="REST APIs & Backend Systems">REST APIs & Backend Systems (Java / Node)</option>
                    <option value="Analytics & Admin Dashboards">Analytics & Admin Dashboards</option>
                    <option value="SQL Optimization / Bug Fix">SQL Optimization / Consulting</option>
                  </>
                ) : (
                  <>
                    <option value="Full-Stack Developer Role">Full-Stack Developer Role</option>
                    <option value="Backend Java / Spring Boot Role">Backend (Java / Spring Boot / SQL)</option>
                    <option value="React / TypeScript Frontend Role">Frontend (React / TypeScript)</option>
                    <option value="Data Analytics / Junior DS Track">Data Analytics / Junior DS Role</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="cc-field-label" htmlFor="inq-meta">
                {lens === 'freelance' ? 'TIMELINE / BUDGET' : 'COMPANY / TEAM'}
              </label>
              <input
                id="inq-meta"
                className="cc-input"
                value={lens === 'freelance' ? budgetOrRole : company}
                onChange={(e) =>
                  lens === 'freelance' ? setBudgetOrRole(e.target.value) : setCompany(e.target.value)
                }
                placeholder={lens === 'freelance' ? 'e.g. 2 weeks · Flexible' : 'Company or team name'}
              />
            </div>
          </div>

          <div>
            <label className="cc-field-label" htmlFor="inq-msg">
              MESSAGE *
            </label>
            <textarea
              id="inq-msg"
              required
              rows={4}
              className="cc-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                lens === 'freelance'
                  ? 'Briefly describe what you need built, key features, and target launch date...'
                  : 'Share role details, tech stack, or interview next steps...'
              }
            />
          </div>

          <div>
            <button type="submit" className="cc-btn cc-btn-primary" disabled={submitting}>
              <FiSend size={14} />
              <span>{submitting ? 'Sending...' : lens === 'freelance' ? 'Submit Project Brief' : 'Send Hiring Inquiry'}</span>
            </button>
          </div>
        </form>

        <div className="cc-direct-links">
          <a href={`mailto:${profile.email}`} className="cc-direct-card">
            <FiMail size={20} style={{ color: 'var(--accent)' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Direct Email</div>
              <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {profile.email}
              </div>
            </div>
          </a>

          <a href={profile.linkedin} target="_blank" rel="noreferrer" className="cc-direct-card">
            <FiLinkedin size={20} style={{ color: 'var(--accent)' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>LinkedIn</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Experience, endorsements & direct messages
              </div>
            </div>
          </a>

          <a href={profile.github} target="_blank" rel="noreferrer" className="cc-direct-card">
            <FiGithub size={20} style={{ color: 'var(--accent)' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>GitHub</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Source repositories, commits & experiments
              </div>
            </div>
          </a>

          <div className="cc-panel" style={{ padding: 14, background: 'var(--bg-elevated)' }}>
            <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              AVAILABILITY
            </div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', marginTop: 4 }}>{profile.availabilityStatus}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>{profile.location}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

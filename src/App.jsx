import React, { useCallback, useEffect, useState } from 'react';
import AdminStudio from './components/AdminStudio';
import CapabilitiesPanel from './components/CapabilitiesPanel';
import CommandPalette from './components/CommandPalette';
import ContactPanel from './components/ContactPanel';
import EventsPanel from './components/EventsPanel';
import HeroTelemetry from './components/HeroTelemetry';
import ProjectDrawer from './components/ProjectDrawer';
import ProjectsBoard from './components/ProjectsBoard';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import { INITIAL_EVENTS, INITIAL_PROFILE, INITIAL_PROJECTS } from './data/seedPortfolio';
import { fetchBootstrap, getStoredToken, subscribeLiveStream } from './services/portfolioApi';
import './styles/dashboard.css';

export default function App() {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [syncMode, setSyncMode] = useState('local-fallback');
  const [dbType, setDbType] = useState('sqlite');
  const [isAdmin, setIsAdmin] = useState(Boolean(getStoredToken()));
  const [security, setSecurity] = useState(null);

  const [lens, setLens] = useState('recruiter');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vimal_portfolio_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeStack, setActiveStack] = useState('All');
  const [selectedProject, setSelectedProject] = useState(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState('projects');
  const [prefilledScope, setPrefilledScope] = useState('');
  const [toast, setToast] = useState('');

  const notify = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadPortfolio = useCallback(async () => {
    const data = await fetchBootstrap();
    setProfile(data.profile || INITIAL_PROFILE);
    setProjects(data.projects || INITIAL_PROJECTS);
    setEvents(data.events || INITIAL_EVENTS);
    setSyncMode(data.syncMode || 'local-fallback');
    if (data.dbType) setDbType(data.dbType);
    if (data.security) setSecurity(data.security);
    if (typeof data.admin === 'boolean') {
      setIsAdmin(data.admin);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchBootstrap().then((data) => {
      if (!active) return;
      setProfile(data.profile || INITIAL_PROFILE);
      setProjects(data.projects || INITIAL_PROJECTS);
      setEvents(data.events || INITIAL_EVENTS);
      setSyncMode(data.syncMode || 'local-fallback');
      if (data.dbType) setDbType(data.dbType);
      if (data.security) setSecurity(data.security);
      if (typeof data.admin === 'boolean') {
        setIsAdmin(data.admin);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (syncMode !== 'live-api') return undefined;
    return subscribeLiveStream(() => {
      loadPortfolio();
    });
  }, [loadPortfolio, syncMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('vimal_portfolio_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    function handleShortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      notify(`Copied ${profile.email} to clipboard.`);
    } catch {
      notify(`Email: ${profile.email}`);
    }
  }, [notify, profile.email]);

  const handleRequestScope = useCallback((scopeLabel) => {
    setLens('freelance');
    setPrefilledScope(scopeLabel);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="cc-shell">
      <TopBar
        profile={profile}
        lens={lens}
        onLensChange={setLens}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenAdmin={() => {
          setAdminTab('projects');
          setAdminOpen(true);
        }}
        isAdmin={isAdmin}
        syncMode={syncMode}
        dbType={dbType}
      />

      <div className="cc-layout">
        <Sidebar
          profile={profile}
          projectCount={projects.length}
          eventCount={events.length}
          lens={lens}
          activeStack={activeStack}
          onSelectStack={setActiveStack}
        />

        <main className="cc-main">
          <HeroTelemetry
            profile={profile}
            lens={lens}
            projects={projects}
            dbType={dbType}
            onCopyEmail={handleCopyEmail}
            onSecretAdminTrigger={() => {
              setAdminTab('projects');
              setAdminOpen(true);
            }}
          />

          <ProjectsBoard
            projects={projects}
            activeStack={activeStack}
            onSelectStack={setActiveStack}
            onInspectProject={setSelectedProject}
            lens={lens}
            isAdmin={isAdmin}
            onOpenAdminNewProject={() => {
              setAdminTab('projects');
              setAdminOpen(true);
            }}
          />

          <CapabilitiesPanel
            profile={profile}
            lens={lens}
            isAdmin={isAdmin}
            onSelectStack={setActiveStack}
            onRequestService={handleRequestScope}
            onOpenAdminDs={() => {
              setAdminTab('datascience');
              setAdminOpen(true);
            }}
          />

          <EventsPanel events={events} />

          <ContactPanel
            profile={profile}
            lens={lens}
            prefilledScope={prefilledScope}
            syncMode={syncMode}
          />

          <footer
            style={{
              textAlign: 'center',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              paddingTop: 8,
            }}
          >
            © {new Date().getFullYear()} {profile.name} · Built with React, Node.js &{' '}
            {dbType === 'postgres' ? 'PostgreSQL' : 'SQLite'} · Press <kbd className="cc-kbd">Ctrl+K</kbd> for Command
            Palette
          </footer>
        </main>
      </div>

      {selectedProject && (
        <ProjectDrawer
          key={selectedProject.id}
          project={selectedProject}
          lens={lens}
          onClose={() => setSelectedProject(null)}
          onRequestSimilar={(title) => {
            setPrefilledScope(`Similar to: ${title}`);
            document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {paletteOpen && (
        <CommandPalette
          isOpen={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          projects={projects}
          lens={lens}
          onLensChange={setLens}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenProject={setSelectedProject}
          onOpenAdmin={() => setAdminOpen(true)}
          isAdmin={isAdmin}
          onSelectStack={setActiveStack}
          onCopyEmail={handleCopyEmail}
        />
      )}

      <AdminStudio
        isOpen={adminOpen}
        initialTab={adminTab}
        onClose={() => setAdminOpen(false)}
        isAdmin={isAdmin}
        security={security}
        onAuthChange={setIsAdmin}
        profile={profile}
        projects={projects}
        events={events}
        syncMode={syncMode}
        dbType={dbType}
        onRefreshData={loadPortfolio}
        onNotify={notify}
      />

      {toast && (
        <div className="cc-toast" role="status">
          <span className="cc-dot" style={{ color: 'var(--emerald)' }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

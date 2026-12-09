import { INITIAL_EVENTS, INITIAL_PROFILE, INITIAL_PROJECTS } from '../data/seedPortfolio';
import { sortEventsChronologically } from '../utils/eventSort';

const TOKEN_STORAGE_KEY = 'vimal_portfolio_admin_token';
const FALLBACK_STORAGE_KEY = 'vimal_portfolio_local_fallback_v1';

const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function readLocalFallback() {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        profile: { ...INITIAL_PROFILE, ...(parsed.profile || {}) },
        projects: Array.isArray(parsed.projects) ? parsed.projects : INITIAL_PROJECTS,
        events: sortEventsChronologically(Array.isArray(parsed.events) ? parsed.events : INITIAL_EVENTS),
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
        version: parsed.version || 'local',
      };
    }
  } catch {
    // Fallback to defaults
  }
  return {
    profile: INITIAL_PROFILE,
    projects: INITIAL_PROJECTS,
    events: sortEventsChronologically(INITIAL_EVENTS),
    inquiries: [],
    version: 'local',
  };
}

function writeLocalFallback(nextState) {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore quota errors
  }
}

async function requestJson(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(apiUrl(path), {
    ...options,
    headers,
  });

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Unexpected server response' };
  }

  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
}

export async function fetchBootstrap() {
  try {
    const data = await requestJson('/api/bootstrap');
    return {
      ...data,
      events: sortEventsChronologically(data.events || []),
      syncMode: 'live-api',
    };
  } catch {
    const local = readLocalFallback();
    return {
      ...local,
      events: sortEventsChronologically(local.events || []),
      admin: Boolean(getStoredToken()),
      syncMode: 'local-fallback',
    };
  }
}

export async function loginAdmin(passcode) {
  const data = await requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
  setStoredToken(data.token);
  return {
    ok: true,
    mode: 'live-api',
    usingDefaultPasscode: data.usingDefaultPasscode,
    security: data.security,
  };
}

export async function setupPrivatePassword({ newPassword, recoveryEmail }) {
  const data = await requestJson('/api/auth/setup-private-password', {
    method: 'POST',
    body: JSON.stringify({ newPassword, recoveryEmail }),
  });
  if (data.token) setStoredToken(data.token);
  return data;
}

export async function requestPasswordOtp() {
  return requestJson('/api/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function changePasswordWithOtp({ challengeId, emailOtp, newPassword }) {
  const data = await requestJson('/api/auth/password/change', {
    method: 'POST',
    body: JSON.stringify({ challengeId, emailOtp, newPassword }),
  });
  if (data.token) setStoredToken(data.token);
  return data;
}

export async function updateRecoveryTargets({ currentPassword, recoveryEmail }) {
  return requestJson('/api/auth/recovery-targets', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, recoveryEmail }),
  });
}

export function logoutAdmin() {
  setStoredToken('');
}

export async function saveProfile(patch, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  }
  const state = readLocalFallback();
  const profile = { ...state.profile, ...patch, updatedAt: new Date().toISOString() };
  writeLocalFallback({ ...state, profile, version: String(Date.now()) });
  return { profile };
}

export async function createProjectItem(payload, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  const state = readLocalFallback();
  const project = {
    ...payload,
    id: Date.now(),
    slug: String(payload.title || 'project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const projects = [project, ...state.projects];
  writeLocalFallback({ ...state, projects, version: String(Date.now()) });
  return { project };
}

export async function updateProjectItem(id, payload, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }
  const state = readLocalFallback();
  let updated = null;
  const projects = state.projects.map((p) => {
    if (p.id === id) {
      updated = { ...p, ...payload, updatedAt: new Date().toISOString() };
      return updated;
    }
    return p;
  });
  writeLocalFallback({ ...state, projects, version: String(Date.now()) });
  return { project: updated };
}

export async function deleteProjectItem(id, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson(`/api/projects/${id}`, { method: 'DELETE' });
  }
  const state = readLocalFallback();
  const projects = state.projects.filter((p) => p.id !== id);
  writeLocalFallback({ ...state, projects, version: String(Date.now()) });
  return { ok: true };
}

export async function createEventItem(payload, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  const state = readLocalFallback();
  const event = { ...payload, id: Date.now(), updatedAt: new Date().toISOString() };
  const events = sortEventsChronologically([event, ...state.events]);
  writeLocalFallback({ ...state, events, version: String(Date.now()) });
  return { event };
}

export async function updateEventItem(id, payload, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }
  const state = readLocalFallback();
  let updated = null;
  const events = sortEventsChronologically(
    state.events.map((ev) => {
      if (ev.id === id) {
        updated = { ...ev, ...payload, updatedAt: new Date().toISOString() };
        return updated;
      }
      return ev;
    })
  );
  writeLocalFallback({ ...state, events, version: String(Date.now()) });
  return { event: updated };
}

export async function deleteEventItem(id, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson(`/api/events/${id}`, { method: 'DELETE' });
  }
  const state = readLocalFallback();
  const events = state.events.filter((ev) => ev.id !== id);
  writeLocalFallback({ ...state, events, version: String(Date.now()) });
  return { ok: true };
}

export async function submitInquiry(payload, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  const state = readLocalFallback();
  const inquiry = { ...payload, id: Date.now(), createdAt: new Date().toISOString() };
  const inquiries = [inquiry, ...(state.inquiries || [])];
  writeLocalFallback({ ...state, inquiries });
  return { ok: true, inquiry };
}

export async function fetchInquiries(syncMode) {
  if (syncMode === 'live-api') {
    return requestJson('/api/inquiries');
  }
  const state = readLocalFallback();
  return { inquiries: state.inquiries || [] };
}

export async function removeInquiry(id, syncMode) {
  if (syncMode === 'live-api') {
    return requestJson(`/api/inquiries/${id}`, { method: 'DELETE' });
  }
  const state = readLocalFallback();
  const inquiries = (state.inquiries || []).filter((inq) => inq.id !== id);
  writeLocalFallback({ ...state, inquiries });
  return { ok: true };
}

export function subscribeLiveStream(onUpdate) {
  if (typeof EventSource === 'undefined') return () => {};
  let source;
  try {
    source = new EventSource(apiUrl('/api/stream'));
    source.addEventListener('portfolio', (event) => {
      try {
        onUpdate(JSON.parse(event.data));
      } catch {
        onUpdate({ reason: 'update' });
      }
    });
  } catch {
    return () => {};
  }
  return () => {
    if (source) source.close();
  };
}

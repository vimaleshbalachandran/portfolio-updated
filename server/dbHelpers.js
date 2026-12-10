import { INITIAL_PROFILE } from './seedData.js';
import { sortEventsChronologically } from '../src/utils/eventSort.js';

export { sortEventsChronologically };

const DEFAULT_DS_HEADLINE =
  'Data science notebooks, SQL analytics, datasets, and ML experiments.';

export function nowIso() {
  return new Date().toISOString();
}

export function safeParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function slugify(value) {
  const base = String(value || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `project-${Date.now()}`;
}

function normalizeApiEndpoint(ep) {
  if (!ep || typeof ep !== 'object') return { method: 'GET', path: '/api', purpose: '' };
  const rawMethod = String(ep.method || 'GET').trim();
  let method = rawMethod;
  let path = String(ep.path || '').trim();
  let purpose = String(ep.purpose || '').trim();

  // Repair entries pasted as "POST\t/api/auth/login" into the method field
  const parts = rawMethod.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts[1].startsWith('/')) {
    method = parts[0].toUpperCase();
    path = parts[1];
    if (purpose === 'Endpoint') purpose = '';
  }

  return {
    method: method.toUpperCase(),
    path: path || '/api',
    purpose,
  };
}

export function mapProject(row) {
  const arch = safeParse(row.architecture, {});
  const normalizedArch =
    arch && Array.isArray(arch.apiEndpoints)
      ? { ...arch, apiEndpoints: arch.apiEndpoints.map(normalizeApiEndpoint) }
      : arch;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    summary: row.summary,
    category: row.category,
    status: row.status,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    techStack: safeParse(row.tech_stack, []),
    metrics: safeParse(row.metrics, []),
    overview: safeParse(row.overview, {}),
    architecture: normalizedArch,
    liveUrl: row.live_url,
    repoUrl: row.repo_url,
    screenshots: safeParse(row.screenshots, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function repairProjectRecord(project) {
  const titleLower = String(project.title || '').toLowerCase();
  const slugLower = String(project.slug || '').toLowerCase();
  const currentRepo = String(project.repoUrl || '').trim();
  const currentLive = String(project.liveUrl || '').trim();
  const currentScreens = Array.isArray(project.screenshots) ? project.screenshots : [];

  let nextRepo = currentRepo;
  let nextLive = currentLive;
  let nextScreens = currentScreens;

  // Fix accidentally concatenated Frostline URL if present
  if (nextRepo.includes('Frostlinehttps://')) {
    nextRepo = 'https://github.com/vimaleshbalachandran/Frostline';
  }

  const isGenericRoot =
    !nextRepo || nextRepo === 'https://github.com/vimaleshbalachandran' || nextRepo === 'https://github.com/vimaleshbalachandran/';

  if (slugLower.includes('police') || titleLower.includes('police')) {
    if (isGenericRoot) nextRepo = 'https://github.com/vimaleshbalachandran/police-portal';
    if (nextScreens.length === 0) {
      nextScreens = ['/previews/police-portal-home.png', '/previews/police-portal-dashboard.png'];
    }
  } else if (slugLower.includes('frostline') || titleLower.includes('frostline')) {
    if (isGenericRoot) nextRepo = 'https://github.com/vimaleshbalachandran/Frostline';
    if (nextScreens.length === 0) {
      nextScreens = ['/previews/frostline-marketplace.png', '/previews/frostline-admin.png'];
    }
  } else if (slugLower.includes('workforce') || titleLower.includes('workforceiq')) {
    if (isGenericRoot) nextRepo = 'https://github.com/vimaleshbalachandran/WorkforceIQ';
    if (nextScreens.length === 0) {
      nextScreens = ['/previews/workforceiq-employee.png', '/previews/workforceiq-admin.png'];
    }
  } else if (slugLower.includes('portfolio') || titleLower.includes('portfolio cms')) {
    if (isGenericRoot) nextRepo = 'https://github.com/vimaleshbalachandran/Portfolio';
    if (!nextLive) nextLive = 'https://portfolio-o0wi.onrender.com/';
    if (nextScreens.length === 0) nextScreens = ['/previews/portfolio-control-center.png'];
  }

  const changed =
    nextRepo !== currentRepo ||
    nextLive !== currentLive ||
    nextScreens.length !== currentScreens.length;

  return {
    changed,
    repoUrl: nextRepo,
    liveUrl: nextLive,
    screenshots: nextScreens,
  };
}

export function mapEvent(row) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    tag: row.tag,
    description: row.description,
    link: row.link,
    status: row.status,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

export function mergeProfileData(rawData, updatedAt) {
  const parsed = rawData ? safeParse(rawData, {}) : {};
  const rawDs = parsed.dsWorkspace || {};
  const rawHeadline = String(rawDs.headline || '');
  const sanitizedHeadline = /admin\s*studio/i.test(rawHeadline)
    ? DEFAULT_DS_HEADLINE
    : rawHeadline || INITIAL_PROFILE.dsWorkspace.headline;
  const rawBadge = String(rawDs.statusBadge || '');
  const sanitizedBadge =
    rawBadge === 'Updating Live' ? INITIAL_PROFILE.dsWorkspace.statusBadge : rawBadge || INITIAL_PROFILE.dsWorkspace.statusBadge;

  const merged = {
    ...INITIAL_PROFILE,
    ...parsed,
    dsWorkspace: {
      ...INITIAL_PROFILE.dsWorkspace,
      ...rawDs,
      statusBadge: sanitizedBadge,
      headline: sanitizedHeadline,
      entries: Array.isArray(rawDs.entries) ? rawDs.entries : [],
    },
    updatedAt: updatedAt ?? nowIso(),
  };
  delete merged.dsTrack;
  return merged;
}

export function migrateLegacyProfileIfNeeded(rawData) {
  const parsed = safeParse(rawData, {});
  if (!parsed.dsTrack || parsed.dsWorkspace) return null;

  const cleanedSkills = Array.isArray(parsed.skills)
    ? parsed.skills.filter(
        (s) => s.name !== 'Python & Pandas' && s.name !== 'EDA & ML Foundations'
      )
    : INITIAL_PROFILE.skills;

  const migrated = {
    ...parsed,
    roleTitle:
      parsed.roleTitle === 'Full-Stack Engineer → Data Science Track'
        ? INITIAL_PROFILE.roleTitle
        : parsed.roleTitle,
    taglineRecruiter: INITIAL_PROFILE.taglineRecruiter,
    bioRecruiter: INITIAL_PROFILE.bioRecruiter,
    skills: cleanedSkills,
    dsWorkspace: INITIAL_PROFILE.dsWorkspace,
  };
  delete migrated.dsTrack;
  return migrated;
}

export function mapSecurityRow(row) {
  return {
    passwordHash: row?.password_hash || '',
    passwordSalt: row?.password_salt || '',
    recoveryEmail: row?.recovery_email || '',
    recoveryPhone: row?.recovery_phone || '',
    tokenVersion: Number(row?.token_version || 1),
    updatedAt: row?.updated_at || nowIso(),
  };
}

export function mapInquiryRow(row) {
  return {
    id: row.id,
    audience: row.audience,
    name: row.name,
    email: row.email,
    company: row.company,
    scope: row.scope,
    budgetOrRole: row.budget_or_role,
    message: row.message,
    createdAt: row.created_at,
  };
}

export function normalizeProjectPayload(payload, current = null) {
  const featured = Boolean(payload.featured ?? current?.featured ?? false);
  const rawOrder = payload.sortOrder ?? current?.sortOrder ?? 50;
  const sortOrder = Number.isFinite(Number(rawOrder)) ? Number(rawOrder) : (current?.sortOrder ?? 50);
  const status = (payload.status ?? current?.status) === 'draft' ? 'draft' : 'published';

  return {
    title: String(payload.title ?? current?.title ?? 'Untitled Project').trim(),
    tagline: String(payload.tagline ?? current?.tagline ?? '').trim(),
    summary: String(payload.summary ?? current?.summary ?? '').trim(),
    category: String(payload.category ?? current?.category ?? 'Full-Stack').trim(),
    status,
    featured,
    sortOrder,
    techStackJson: JSON.stringify(Array.isArray(payload.techStack) ? payload.techStack : (current?.techStack ?? [])),
    metricsJson: JSON.stringify(Array.isArray(payload.metrics) ? payload.metrics : (current?.metrics ?? [])),
    overviewJson: JSON.stringify(payload.overview ?? current?.overview ?? {}),
    architectureJson: JSON.stringify(payload.architecture ?? current?.architecture ?? {}),
    liveUrl: String(payload.liveUrl ?? current?.liveUrl ?? '').trim(),
    repoUrl: String(payload.repoUrl ?? current?.repoUrl ?? '').trim(),
    screenshotsJson: JSON.stringify(
      Array.isArray(payload.screenshots) ? payload.screenshots : (current?.screenshots ?? [])
    ),
  };
}

export function normalizeEventPayload(payload, current = null) {
  const rawOrder = payload.sortOrder ?? current?.sortOrder ?? 50;
  const sortOrder = Number.isFinite(Number(rawOrder)) ? Number(rawOrder) : (current?.sortOrder ?? 50);
  const status = (payload.status ?? current?.status) === 'draft' ? 'draft' : 'published';

  return {
    title: String(payload.title ?? current?.title ?? 'New Milestone').trim(),
    date: String(payload.date ?? current?.date ?? '').trim(),
    tag: String(payload.tag ?? current?.tag ?? 'Milestone').trim(),
    description: String(payload.description ?? current?.description ?? '').trim(),
    link: String(payload.link ?? current?.link ?? '').trim(),
    status,
    sortOrder,
  };
}

export function normalizeInquiryPayload(payload) {
  return {
    audience: payload.audience === 'recruiter' ? 'recruiter' : 'freelance',
    name: String(payload.name || '').trim(),
    email: String(payload.email || '').trim(),
    company: String(payload.company || '').trim(),
    scope: String(payload.scope || '').trim(),
    budgetOrRole: String(payload.budgetOrRole || '').trim(),
    message: String(payload.message || '').trim(),
  };
}

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { INITIAL_EVENTS, INITIAL_PROFILE, INITIAL_PROJECTS } from './seedData.js';
import {
  mapEvent,
  mapInquiryRow,
  mapProject,
  mapSecurityRow,
  mergeProfileData,
  migrateLegacyProfileIfNeeded,
  nowIso,
  repairProjectRecord,
  slugify,
  sortEventsChronologically,
} from './dbHelpers.js';

export function createSqliteStore() {
  const defaultPath = path.resolve(process.cwd(), 'server', 'data', 'portfolio.db');
  const dbPath = process.env.PORTFOLIO_DB_PATH
    ? path.resolve(process.env.PORTFOLIO_DB_PATH)
    : defaultPath;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Full-Stack',
      status TEXT NOT NULL DEFAULT 'published',
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 100,
      tech_stack TEXT NOT NULL DEFAULT '[]',
      metrics TEXT NOT NULL DEFAULT '[]',
      overview TEXT NOT NULL DEFAULT '{}',
      architecture TEXT NOT NULL DEFAULT '{}',
      live_url TEXT NOT NULL DEFAULT '',
      repo_url TEXT NOT NULL DEFAULT '',
      screenshots TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      date TEXT NOT NULL DEFAULT '',
      tag TEXT NOT NULL DEFAULT 'Milestone',
      description TEXT NOT NULL DEFAULT '',
      link TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 100,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      audience TEXT NOT NULL DEFAULT 'freelance',
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      scope TEXT NOT NULL DEFAULT '',
      budget_or_role TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_security (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      password_hash TEXT NOT NULL DEFAULT '',
      password_salt TEXT NOT NULL DEFAULT '',
      recovery_email TEXT NOT NULL DEFAULT '',
      recovery_phone TEXT NOT NULL DEFAULT '',
      token_version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS otp_challenges (
      id TEXT PRIMARY KEY,
      email_otp_hash TEXT NOT NULL,
      sms_otp_hash TEXT NOT NULL,
      email_target TEXT NOT NULL,
      phone_target TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      expires_at INTEGER NOT NULL,
      consumed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  const projectCols = db.prepare('PRAGMA table_info(projects)').all();
  if (!projectCols.some((c) => c.name === 'screenshots')) {
    db.exec("ALTER TABLE projects ADD COLUMN screenshots TEXT NOT NULL DEFAULT '[]';");
  }

  function bumpVersionSync() {
    const version = String(Date.now());
    db.prepare(
      `INSERT INTO meta (key, value) VALUES ('version', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run(version);
    return version;
  }

  function getVersionSync() {
    const row = db.prepare(`SELECT value FROM meta WHERE key = 'version'`).get();
    if (row) return row.value;
    return bumpVersionSync();
  }

  function seedIfEmpty() {
    const profileRow = db.prepare('SELECT id, data FROM profile WHERE id = 1').get();
    if (!profileRow) {
      db.prepare('INSERT INTO profile (id, data, updated_at) VALUES (1, ?, ?)').run(
        JSON.stringify(INITIAL_PROFILE),
        nowIso()
      );
    } else {
      const migrated = migrateLegacyProfileIfNeeded(profileRow.data);
      if (migrated) {
        db.prepare('UPDATE profile SET data = ?, updated_at = ? WHERE id = 1').run(
          JSON.stringify(migrated),
          nowIso()
        );
      }
    }

    const projectCount = db.prepare('SELECT COUNT(*) AS count FROM projects').get().count;
    if (projectCount === 0) {
      const insertProject = db.prepare(`
        INSERT INTO projects (
          slug, title, tagline, summary, category, status, featured, sort_order,
          tech_stack, metrics, overview, architecture, live_url, repo_url, screenshots, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const ts = nowIso();
      for (const item of INITIAL_PROJECTS) {
        insertProject.run(
          item.slug,
          item.title,
          item.tagline,
          item.summary,
          item.category,
          item.status,
          item.featured ? 1 : 0,
          item.sortOrder ?? 100,
          JSON.stringify(item.techStack ?? []),
          JSON.stringify(item.metrics ?? []),
          JSON.stringify(item.overview ?? {}),
          JSON.stringify(item.architecture ?? {}),
          item.liveUrl ?? '',
          item.repoUrl ?? '',
          JSON.stringify(item.screenshots ?? []),
          ts,
          ts
        );
      }
    } else {
      const existingProjects = db.prepare('SELECT * FROM projects').all().map(mapProject);
      const repairStmt = db.prepare(
        'UPDATE projects SET repo_url = ?, live_url = ?, screenshots = ?, updated_at = ? WHERE id = ?'
      );
      for (const proj of existingProjects) {
        const repaired = repairProjectRecord(proj);
        if (repaired.changed) {
          repairStmt.run(
            repaired.repoUrl,
            repaired.liveUrl,
            JSON.stringify(repaired.screenshots),
            nowIso(),
            proj.id
          );
        }
      }
    }

    const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
    if (eventCount === 0) {
      const insertEvent = db.prepare(`
        INSERT INTO events (title, date, tag, description, link, status, sort_order, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const ts = nowIso();
      for (const ev of INITIAL_EVENTS) {
        insertEvent.run(
          ev.title,
          ev.date,
          ev.tag,
          ev.description,
          ev.link ?? '',
          ev.status ?? 'published',
          ev.sortOrder ?? 100,
          ts
        );
      }
    }

    const secRow = db.prepare('SELECT id FROM auth_security WHERE id = 1').get();
    if (!secRow) {
      db.prepare(
        `INSERT INTO auth_security (id, password_hash, password_salt, recovery_email, recovery_phone, token_version, updated_at)
         VALUES (1, '', '', ?, '', 1, ?)`
      ).run(INITIAL_PROFILE.email || '', nowIso());
    }

    getVersionSync();
  }

  seedIfEmpty();

  return {
    type: 'sqlite',
    info: dbPath,
    async init() {},
    async bumpVersion() {
      return bumpVersionSync();
    },
    async getVersion() {
      return getVersionSync();
    },
    async getProfile() {
      const row = db.prepare('SELECT data, updated_at FROM profile WHERE id = 1').get();
      return mergeProfileData(row?.data, row?.updated_at);
    },
    async updateProfile(patch) {
      const current = await this.getProfile();
      const next = { ...current, ...patch };
      delete next.updatedAt;
      delete next.dsTrack;
      const ts = nowIso();
      db.prepare('UPDATE profile SET data = ?, updated_at = ? WHERE id = 1').run(JSON.stringify(next), ts);
      bumpVersionSync();
      return this.getProfile();
    },
    async listProjects({ includeDrafts = false } = {}) {
      const sql = includeDrafts
        ? 'SELECT * FROM projects ORDER BY featured DESC, sort_order ASC, id DESC'
        : "SELECT * FROM projects WHERE status = 'published' ORDER BY featured DESC, sort_order ASC, id DESC";
      return db.prepare(sql).all().map(mapProject);
    },
    async createProject(payload) {
      const ts = nowIso();
      const baseSlug = slugify(payload.slug || payload.title);
      const existing = db.prepare('SELECT id FROM projects WHERE slug = ?').get(baseSlug);
      const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      const result = db
        .prepare(
          `INSERT INTO projects (
            slug, title, tagline, summary, category, status, featured, sort_order,
            tech_stack, metrics, overview, architecture, live_url, repo_url, screenshots, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          slug,
          String(payload.title || 'Untitled Project').trim(),
          String(payload.tagline || '').trim(),
          String(payload.summary || '').trim(),
          String(payload.category || 'Full-Stack').trim(),
          payload.status === 'draft' ? 'draft' : 'published',
          payload.featured ? 1 : 0,
          Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 50,
          JSON.stringify(Array.isArray(payload.techStack) ? payload.techStack : []),
          JSON.stringify(Array.isArray(payload.metrics) ? payload.metrics : []),
          JSON.stringify(payload.overview ?? {}),
          JSON.stringify(payload.architecture ?? {}),
          String(payload.liveUrl || '').trim(),
          String(payload.repoUrl || '').trim(),
          JSON.stringify(Array.isArray(payload.screenshots) ? payload.screenshots : []),
          ts,
          ts
        );

      bumpVersionSync();
      const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
      return mapProject(row);
    },
    async updateProject(id, payload) {
      const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
      if (!existing) return null;
      const current = mapProject(existing);
      const ts = nowIso();

      db.prepare(
        `UPDATE projects SET
          title = ?, tagline = ?, summary = ?, category = ?, status = ?, featured = ?, sort_order = ?,
          tech_stack = ?, metrics = ?, overview = ?, architecture = ?, live_url = ?, repo_url = ?, screenshots = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        String(payload.title ?? current.title).trim(),
        String(payload.tagline ?? current.tagline).trim(),
        String(payload.summary ?? current.summary).trim(),
        String(payload.category ?? current.category).trim(),
        (payload.status ?? current.status) === 'draft' ? 'draft' : 'published',
        (payload.featured ?? current.featured) ? 1 : 0,
        Number.isFinite(Number(payload.sortOrder ?? current.sortOrder))
          ? Number(payload.sortOrder ?? current.sortOrder)
          : current.sortOrder,
        JSON.stringify(Array.isArray(payload.techStack) ? payload.techStack : current.techStack),
        JSON.stringify(Array.isArray(payload.metrics) ? payload.metrics : current.metrics),
        JSON.stringify(payload.overview ?? current.overview),
        JSON.stringify(payload.architecture ?? current.architecture),
        String(payload.liveUrl ?? current.liveUrl).trim(),
        String(payload.repoUrl ?? current.repoUrl).trim(),
        JSON.stringify(Array.isArray(payload.screenshots) ? payload.screenshots : current.screenshots || []),
        ts,
        id
      );

      bumpVersionSync();
      const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
      return mapProject(row);
    },
    async deleteProject(id) {
      const info = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
      if (info.changes > 0) bumpVersionSync();
      return info.changes > 0;
    },
    async listEvents({ includeDrafts = false } = {}) {
      const sql = includeDrafts
        ? 'SELECT * FROM events ORDER BY sort_order ASC, id DESC'
        : "SELECT * FROM events WHERE status = 'published' ORDER BY sort_order ASC, id DESC";
      return sortEventsChronologically(db.prepare(sql).all().map(mapEvent));
    },
    async createEvent(payload) {
      const ts = nowIso();
      const result = db
        .prepare(
          `INSERT INTO events (title, date, tag, description, link, status, sort_order, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(payload.title || 'New Milestone').trim(),
          String(payload.date || '').trim(),
          String(payload.tag || 'Milestone').trim(),
          String(payload.description || '').trim(),
          String(payload.link || '').trim(),
          payload.status === 'draft' ? 'draft' : 'published',
          Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 50,
          ts
        );

      bumpVersionSync();
      const row = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
      return mapEvent(row);
    },
    async updateEvent(id, payload) {
      const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
      if (!existing) return null;
      const current = mapEvent(existing);
      const ts = nowIso();

      db.prepare(
        `UPDATE events SET
          title = ?, date = ?, tag = ?, description = ?, link = ?, status = ?, sort_order = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        String(payload.title ?? current.title).trim(),
        String(payload.date ?? current.date).trim(),
        String(payload.tag ?? current.tag).trim(),
        String(payload.description ?? current.description).trim(),
        String(payload.link ?? current.link).trim(),
        (payload.status ?? current.status) === 'draft' ? 'draft' : 'published',
        Number.isFinite(Number(payload.sortOrder ?? current.sortOrder))
          ? Number(payload.sortOrder ?? current.sortOrder)
          : current.sortOrder,
        ts,
        id
      );

      bumpVersionSync();
      const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
      return mapEvent(row);
    },
    async deleteEvent(id) {
      const info = db.prepare('DELETE FROM events WHERE id = ?').run(id);
      if (info.changes > 0) bumpVersionSync();
      return info.changes > 0;
    },
    async createInquiry(payload) {
      const ts = nowIso();
      const result = db
        .prepare(
          `INSERT INTO inquiries (audience, name, email, company, scope, budget_or_role, message, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          payload.audience === 'recruiter' ? 'recruiter' : 'freelance',
          String(payload.name || '').trim(),
          String(payload.email || '').trim(),
          String(payload.company || '').trim(),
          String(payload.scope || '').trim(),
          String(payload.budgetOrRole || '').trim(),
          String(payload.message || '').trim(),
          ts
        );

      const row = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(result.lastInsertRowid);
      return mapInquiryRow(row);
    },
    async listInquiries() {
      return db.prepare('SELECT * FROM inquiries ORDER BY id DESC').all().map(mapInquiryRow);
    },
    async deleteInquiry(id) {
      const info = db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
      return info.changes > 0;
    },
    async getAuthSecurity() {
      const row = db.prepare('SELECT * FROM auth_security WHERE id = 1').get();
      return mapSecurityRow(row);
    },
    async savePrivateCredentials({ passwordHash, passwordSalt, recoveryEmail, recoveryPhone }) {
      const current = await this.getAuthSecurity();
      const nextVersion = current.tokenVersion + 1;
      const ts = nowIso();
      db.prepare(
        `UPDATE auth_security
         SET password_hash = ?, password_salt = ?, recovery_email = ?, recovery_phone = ?, token_version = ?, updated_at = ?
         WHERE id = 1`
      ).run(
        passwordHash,
        passwordSalt,
        String(recoveryEmail ?? current.recoveryEmail).trim(),
        String(recoveryPhone ?? current.recoveryPhone).trim(),
        nextVersion,
        ts
      );
      return this.getAuthSecurity();
    },
    async updateRecoveryTargets({ recoveryEmail, recoveryPhone }) {
      const current = await this.getAuthSecurity();
      const ts = nowIso();
      db.prepare(
        `UPDATE auth_security SET recovery_email = ?, recovery_phone = ?, updated_at = ? WHERE id = 1`
      ).run(
        String(recoveryEmail ?? current.recoveryEmail).trim(),
        String(recoveryPhone ?? current.recoveryPhone).trim(),
        ts
      );
      return this.getAuthSecurity();
    },
    async getLatestOtpChallenge() {
      return db.prepare('SELECT * FROM otp_challenges ORDER BY created_at DESC LIMIT 1').get() || null;
    },
    async createOtpChallenge({ id, emailOtpHash, emailTarget, expiresAt }) {
      db.prepare('DELETE FROM otp_challenges WHERE consumed = 1 OR expires_at < ?').run(Date.now());
      db.prepare(
        `INSERT INTO otp_challenges (
          id, email_otp_hash, sms_otp_hash, email_target, phone_target, attempts, max_attempts, expires_at, consumed, created_at
        ) VALUES (?, ?, '', ?, '', 0, 5, ?, 0, ?)`
      ).run(id, emailOtpHash, emailTarget, expiresAt, nowIso());
    },
    async getOtpChallenge(id) {
      return db.prepare('SELECT * FROM otp_challenges WHERE id = ?').get(id) || null;
    },
    async incrementOtpAttempts(id) {
      db.prepare('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?').run(id);
    },
    async consumeOtpChallenge(id) {
      db.prepare('UPDATE otp_challenges SET consumed = 1 WHERE id = ?').run(id);
    },
  };
}

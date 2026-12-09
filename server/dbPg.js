import pg from 'pg';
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

const { Pool } = pg;

function shouldUseSsl(connectionString) {
  if (process.env.PG_SSL === 'false') return false;
  try {
    const parsed = new URL(connectionString);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return false;
    }
  } catch {
    // Default to SSL for remote managed Postgres
  }
  return { rejectUnauthorized: false };
}

export function createPostgresStore(connectionString) {
  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString),
  });

  async function bumpVersionPg() {
    const version = String(Date.now());
    await pool.query(
      `INSERT INTO meta (key, value) VALUES ('version', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [version]
    );
    return version;
  }

  async function getVersionPg() {
    const { rows } = await pool.query(`SELECT value FROM meta WHERE key = 'version'`);
    if (rows[0]) return rows[0].value;
    return bumpVersionPg();
  }

  async function init() {
    await pool.query(`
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
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        tagline TEXT NOT NULL DEFAULT '',
        summary TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'Full-Stack',
        status TEXT NOT NULL DEFAULT 'published',
        featured BOOLEAN NOT NULL DEFAULT FALSE,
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
        id SERIAL PRIMARY KEY,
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
        id SERIAL PRIMARY KEY,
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
        sms_otp_hash TEXT NOT NULL DEFAULT '',
        email_target TEXT NOT NULL,
        phone_target TEXT NOT NULL DEFAULT '',
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 5,
        expires_at BIGINT NOT NULL,
        consumed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TEXT NOT NULL
      );

      ALTER TABLE projects ADD COLUMN IF NOT EXISTS screenshots TEXT NOT NULL DEFAULT '[]';
    `);

    const profileRes = await pool.query('SELECT id, data FROM profile WHERE id = 1');
    if (profileRes.rowCount === 0) {
      await pool.query(
        'INSERT INTO profile (id, data, updated_at) VALUES (1, $1, $2) ON CONFLICT (id) DO NOTHING',
        [JSON.stringify(INITIAL_PROFILE), nowIso()]
      );
    } else {
      const migrated = migrateLegacyProfileIfNeeded(profileRes.rows[0].data);
      if (migrated) {
        await pool.query('UPDATE profile SET data = $1, updated_at = $2 WHERE id = 1', [
          JSON.stringify(migrated),
          nowIso(),
        ]);
      }
    }

    const projCountRes = await pool.query('SELECT COUNT(*)::int AS count FROM projects');
    if (projCountRes.rows[0].count === 0) {
      const ts = nowIso();
      for (const item of INITIAL_PROJECTS) {
        await pool.query(
          `INSERT INTO projects (
            slug, title, tagline, summary, category, status, featured, sort_order,
            tech_stack, metrics, overview, architecture, live_url, repo_url, screenshots, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
          ON CONFLICT (slug) DO NOTHING`,
          [
            item.slug,
            item.title,
            item.tagline,
            item.summary,
            item.category,
            item.status,
            Boolean(item.featured),
            item.sortOrder ?? 100,
            JSON.stringify(item.techStack ?? []),
            JSON.stringify(item.metrics ?? []),
            JSON.stringify(item.overview ?? {}),
            JSON.stringify(item.architecture ?? {}),
            item.liveUrl ?? '',
            item.repoUrl ?? '',
            JSON.stringify(item.screenshots ?? []),
            ts,
            ts,
          ]
        );
      }
    } else {
      const { rows } = await pool.query('SELECT * FROM projects');
      for (const row of rows) {
        const proj = mapProject(row);
        const repaired = repairProjectRecord(proj);
        if (repaired.changed) {
          await pool.query(
            'UPDATE projects SET repo_url = $1, live_url = $2, screenshots = $3, updated_at = $4 WHERE id = $5',
            [repaired.repoUrl, repaired.liveUrl, JSON.stringify(repaired.screenshots), nowIso(), proj.id]
          );
        }
      }
    }

    const eventCountRes = await pool.query('SELECT COUNT(*)::int AS count FROM events');
    if (eventCountRes.rows[0].count === 0) {
      const ts = nowIso();
      for (const ev of INITIAL_EVENTS) {
        await pool.query(
          `INSERT INTO events (title, date, tag, description, link, status, sort_order, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            ev.title,
            ev.date,
            ev.tag,
            ev.description,
            ev.link ?? '',
            ev.status ?? 'published',
            ev.sortOrder ?? 100,
            ts,
          ]
        );
      }
    }

    const secRes = await pool.query('SELECT id FROM auth_security WHERE id = 1');
    if (secRes.rowCount === 0) {
      await pool.query(
        `INSERT INTO auth_security (id, password_hash, password_salt, recovery_email, recovery_phone, token_version, updated_at)
         VALUES (1, '', '', $1, '', 1, $2) ON CONFLICT (id) DO NOTHING`,
        [INITIAL_PROFILE.email || '', nowIso()]
      );
    }

    await getVersionPg();
  }

  return {
    type: 'postgres',
    info: 'PostgreSQL (DATABASE_URL)',
    init,
    bumpVersion: bumpVersionPg,
    getVersion: getVersionPg,
    async getProfile() {
      const { rows } = await pool.query('SELECT data, updated_at FROM profile WHERE id = 1');
      return mergeProfileData(rows[0]?.data, rows[0]?.updated_at);
    },
    async updateProfile(patch) {
      const current = await this.getProfile();
      const next = { ...current, ...patch };
      delete next.updatedAt;
      delete next.dsTrack;
      await pool.query('UPDATE profile SET data = $1, updated_at = $2 WHERE id = 1', [
        JSON.stringify(next),
        nowIso(),
      ]);
      await bumpVersionPg();
      return this.getProfile();
    },
    async listProjects({ includeDrafts = false } = {}) {
      const sql = includeDrafts
        ? 'SELECT * FROM projects ORDER BY featured DESC, sort_order ASC, id DESC'
        : "SELECT * FROM projects WHERE status = 'published' ORDER BY featured DESC, sort_order ASC, id DESC";
      const { rows } = await pool.query(sql);
      return rows.map(mapProject);
    },
    async createProject(payload) {
      const ts = nowIso();
      const baseSlug = slugify(payload.slug || payload.title);
      const existing = await pool.query('SELECT id FROM projects WHERE slug = $1', [baseSlug]);
      const slug = existing.rowCount > 0 ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      const { rows } = await pool.query(
        `INSERT INTO projects (
          slug, title, tagline, summary, category, status, featured, sort_order,
          tech_stack, metrics, overview, architecture, live_url, repo_url, screenshots, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        RETURNING *`,
        [
          slug,
          String(payload.title || 'Untitled Project').trim(),
          String(payload.tagline || '').trim(),
          String(payload.summary || '').trim(),
          String(payload.category || 'Full-Stack').trim(),
          payload.status === 'draft' ? 'draft' : 'published',
          Boolean(payload.featured),
          Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 50,
          JSON.stringify(Array.isArray(payload.techStack) ? payload.techStack : []),
          JSON.stringify(Array.isArray(payload.metrics) ? payload.metrics : []),
          JSON.stringify(payload.overview ?? {}),
          JSON.stringify(payload.architecture ?? {}),
          String(payload.liveUrl || '').trim(),
          String(payload.repoUrl || '').trim(),
          JSON.stringify(Array.isArray(payload.screenshots) ? payload.screenshots : []),
          ts,
          ts,
        ]
      );
      await bumpVersionPg();
      return mapProject(rows[0]);
    },
    async updateProject(id, payload) {
      const existing = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
      if (existing.rowCount === 0) return null;
      const current = mapProject(existing.rows[0]);
      const ts = nowIso();

      const { rows } = await pool.query(
        `UPDATE projects SET
          title = $1, tagline = $2, summary = $3, category = $4, status = $5, featured = $6, sort_order = $7,
          tech_stack = $8, metrics = $9, overview = $10, architecture = $11, live_url = $12, repo_url = $13, screenshots = $14, updated_at = $15
         WHERE id = $16
         RETURNING *`,
        [
          String(payload.title ?? current.title).trim(),
          String(payload.tagline ?? current.tagline).trim(),
          String(payload.summary ?? current.summary).trim(),
          String(payload.category ?? current.category).trim(),
          (payload.status ?? current.status) === 'draft' ? 'draft' : 'published',
          Boolean(payload.featured ?? current.featured),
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
          id,
        ]
      );
      await bumpVersionPg();
      return mapProject(rows[0]);
    },
    async deleteProject(id) {
      const res = await pool.query('DELETE FROM projects WHERE id = $1', [id]);
      if (res.rowCount > 0) await bumpVersionPg();
      return res.rowCount > 0;
    },
    async listEvents({ includeDrafts = false } = {}) {
      const sql = includeDrafts
        ? 'SELECT * FROM events ORDER BY sort_order ASC, id DESC'
        : "SELECT * FROM events WHERE status = 'published' ORDER BY sort_order ASC, id DESC";
      const { rows } = await pool.query(sql);
      return sortEventsChronologically(rows.map(mapEvent));
    },
    async createEvent(payload) {
      const { rows } = await pool.query(
        `INSERT INTO events (title, date, tag, description, link, status, sort_order, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          String(payload.title || 'New Milestone').trim(),
          String(payload.date || '').trim(),
          String(payload.tag || 'Milestone').trim(),
          String(payload.description || '').trim(),
          String(payload.link || '').trim(),
          payload.status === 'draft' ? 'draft' : 'published',
          Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 50,
          nowIso(),
        ]
      );
      await bumpVersionPg();
      return mapEvent(rows[0]);
    },
    async updateEvent(id, payload) {
      const existing = await pool.query('SELECT * FROM events WHERE id = $1', [id]);
      if (existing.rowCount === 0) return null;
      const current = mapEvent(existing.rows[0]);

      const { rows } = await pool.query(
        `UPDATE events SET
          title = $1, date = $2, tag = $3, description = $4, link = $5, status = $6, sort_order = $7, updated_at = $8
         WHERE id = $9
         RETURNING *`,
        [
          String(payload.title ?? current.title).trim(),
          String(payload.date ?? current.date).trim(),
          String(payload.tag ?? current.tag).trim(),
          String(payload.description ?? current.description).trim(),
          String(payload.link ?? current.link).trim(),
          (payload.status ?? current.status) === 'draft' ? 'draft' : 'published',
          Number.isFinite(Number(payload.sortOrder ?? current.sortOrder))
            ? Number(payload.sortOrder ?? current.sortOrder)
            : current.sortOrder,
          nowIso(),
          id,
        ]
      );
      await bumpVersionPg();
      return mapEvent(rows[0]);
    },
    async deleteEvent(id) {
      const res = await pool.query('DELETE FROM events WHERE id = $1', [id]);
      if (res.rowCount > 0) await bumpVersionPg();
      return res.rowCount > 0;
    },
    async createInquiry(payload) {
      const { rows } = await pool.query(
        `INSERT INTO inquiries (audience, name, email, company, scope, budget_or_role, message, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          payload.audience === 'recruiter' ? 'recruiter' : 'freelance',
          String(payload.name || '').trim(),
          String(payload.email || '').trim(),
          String(payload.company || '').trim(),
          String(payload.scope || '').trim(),
          String(payload.budgetOrRole || '').trim(),
          String(payload.message || '').trim(),
          nowIso(),
        ]
      );
      return mapInquiryRow(rows[0]);
    },
    async listInquiries() {
      const { rows } = await pool.query('SELECT * FROM inquiries ORDER BY id DESC');
      return rows.map(mapInquiryRow);
    },
    async deleteInquiry(id) {
      const res = await pool.query('DELETE FROM inquiries WHERE id = $1', [id]);
      return res.rowCount > 0;
    },
    async getAuthSecurity() {
      const { rows } = await pool.query('SELECT * FROM auth_security WHERE id = 1');
      return mapSecurityRow(rows[0]);
    },
    async savePrivateCredentials({ passwordHash, passwordSalt, recoveryEmail, recoveryPhone }) {
      const current = await this.getAuthSecurity();
      const nextVersion = current.tokenVersion + 1;
      await pool.query(
        `UPDATE auth_security
         SET password_hash = $1, password_salt = $2, recovery_email = $3, recovery_phone = $4, token_version = $5, updated_at = $6
         WHERE id = 1`,
        [
          passwordHash,
          passwordSalt,
          String(recoveryEmail ?? current.recoveryEmail).trim(),
          String(recoveryPhone ?? current.recoveryPhone).trim(),
          nextVersion,
          nowIso(),
        ]
      );
      return this.getAuthSecurity();
    },
    async updateRecoveryTargets({ recoveryEmail, recoveryPhone }) {
      const current = await this.getAuthSecurity();
      await pool.query(
        'UPDATE auth_security SET recovery_email = $1, recovery_phone = $2, updated_at = $3 WHERE id = 1',
        [
          String(recoveryEmail ?? current.recoveryEmail).trim(),
          String(recoveryPhone ?? current.recoveryPhone).trim(),
          nowIso(),
        ]
      );
      return this.getAuthSecurity();
    },
    async getLatestOtpChallenge() {
      const { rows } = await pool.query('SELECT * FROM otp_challenges ORDER BY created_at DESC LIMIT 1');
      return rows[0] || null;
    },
    async createOtpChallenge({ id, emailOtpHash, emailTarget, expiresAt }) {
      await pool.query('DELETE FROM otp_challenges WHERE consumed = TRUE OR expires_at < $1', [Date.now()]);
      await pool.query(
        `INSERT INTO otp_challenges (
          id, email_otp_hash, sms_otp_hash, email_target, phone_target, attempts, max_attempts, expires_at, consumed, created_at
        ) VALUES ($1, $2, '', $3, '', 0, 5, $4, FALSE, $5)`,
        [id, emailOtpHash, emailTarget, expiresAt, nowIso()]
      );
    },
    async getOtpChallenge(id) {
      const { rows } = await pool.query('SELECT * FROM otp_challenges WHERE id = $1', [id]);
      return rows[0] || null;
    },
    async incrementOtpAttempts(id) {
      await pool.query('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1', [id]);
    },
    async consumeOtpChallenge(id) {
      await pool.query('UPDATE otp_challenges SET consumed = TRUE WHERE id = $1', [id]);
    },
  };
}

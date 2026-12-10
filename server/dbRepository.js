import { INITIAL_EVENTS, INITIAL_PROFILE, INITIAL_PROJECTS } from './seedData.js';
import {
  mapEvent,
  mapInquiryRow,
  mapProject,
  mapSecurityRow,
  mergeProfileData,
  migrateLegacyProfileIfNeeded,
  normalizeEventPayload,
  normalizeInquiryPayload,
  normalizeProjectPayload,
  nowIso,
  repairProjectRecord,
  slugify,
  sortEventsChronologically,
} from './dbHelpers.js';

export function createPortfolioRepository(driver) {
  const { type, info, bool, queryOne, queryAll, execute } = driver;

  async function bumpVersion() {
    const version = String(Date.now());
    await execute(
      `INSERT INTO meta (key, value) VALUES ('version', ?)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [version]
    );
    return version;
  }

  async function getVersion() {
    const row = await queryOne(`SELECT value FROM meta WHERE key = 'version'`);
    if (row) return row.value;
    return bumpVersion();
  }

  async function seedIfEmpty() {
    const profileRow = await queryOne('SELECT id, data FROM profile WHERE id = 1');
    if (!profileRow) {
      await execute(
        'INSERT INTO profile (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT (id) DO NOTHING',
        [JSON.stringify(INITIAL_PROFILE), nowIso()]
      );
    } else {
      const migrated = migrateLegacyProfileIfNeeded(profileRow.data);
      if (migrated) {
        await execute('UPDATE profile SET data = ?, updated_at = ? WHERE id = 1', [
          JSON.stringify(migrated),
          nowIso(),
        ]);
      }
    }

    const projCountRow = await queryOne('SELECT COUNT(*) AS count FROM projects');
    if (Number(projCountRow?.count || 0) === 0) {
      const ts = nowIso();
      for (const item of INITIAL_PROJECTS) {
        const norm = normalizeProjectPayload(item);
        await execute(
          `INSERT INTO projects (
            slug, title, tagline, summary, category, status, featured, sort_order,
            tech_stack, metrics, overview, architecture, live_url, repo_url, screenshots, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (slug) DO NOTHING`,
          [
            item.slug,
            norm.title,
            norm.tagline,
            norm.summary,
            norm.category,
            norm.status,
            bool(norm.featured),
            item.sortOrder ?? 100,
            norm.techStackJson,
            norm.metricsJson,
            norm.overviewJson,
            norm.architectureJson,
            norm.liveUrl,
            norm.repoUrl,
            norm.screenshotsJson,
            ts,
            ts,
          ]
        );
      }
    } else {
      const rows = await queryAll('SELECT * FROM projects');
      for (const row of rows) {
        const proj = mapProject(row);
        const repaired = repairProjectRecord(proj);
        if (repaired.changed) {
          await execute(
            'UPDATE projects SET repo_url = ?, live_url = ?, screenshots = ?, updated_at = ? WHERE id = ?',
            [repaired.repoUrl, repaired.liveUrl, JSON.stringify(repaired.screenshots), nowIso(), proj.id]
          );
        }
      }
    }

    const eventCountRow = await queryOne('SELECT COUNT(*) AS count FROM events');
    if (Number(eventCountRow?.count || 0) === 0) {
      const ts = nowIso();
      for (const ev of INITIAL_EVENTS) {
        const norm = normalizeEventPayload(ev);
        await execute(
          `INSERT INTO events (title, date, tag, description, link, status, sort_order, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [norm.title, norm.date, norm.tag, norm.description, norm.link, norm.status, ev.sortOrder ?? 100, ts]
        );
      }
    }

    const secRow = await queryOne('SELECT id FROM auth_security WHERE id = 1');
    if (!secRow) {
      await execute(
        `INSERT INTO auth_security (id, password_hash, password_salt, recovery_email, recovery_phone, token_version, updated_at)
         VALUES (1, '', '', ?, '', 1, ?) ON CONFLICT (id) DO NOTHING`,
        [INITIAL_PROFILE.email || '', nowIso()]
      );
    }

    await getVersion();
  }

  return {
    type,
    info,
    async init() {
      await driver.initSchema();
      await seedIfEmpty();
    },
    bumpVersion,
    getVersion,
    async getProfile() {
      const row = await queryOne('SELECT data, updated_at FROM profile WHERE id = 1');
      return mergeProfileData(row?.data, row?.updated_at);
    },
    async updateProfile(patch) {
      const current = await this.getProfile();
      const next = { ...current, ...patch };
      delete next.updatedAt;
      delete next.dsTrack;
      await execute('UPDATE profile SET data = ?, updated_at = ? WHERE id = 1', [
        JSON.stringify(next),
        nowIso(),
      ]);
      await bumpVersion();
      return this.getProfile();
    },
    async listProjects({ includeDrafts = false } = {}) {
      const sql = includeDrafts
        ? 'SELECT * FROM projects ORDER BY featured DESC, sort_order ASC, id DESC'
        : "SELECT * FROM projects WHERE status = 'published' ORDER BY featured DESC, sort_order ASC, id DESC";
      const rows = await queryAll(sql);
      return rows.map(mapProject);
    },
    async createProject(payload) {
      const ts = nowIso();
      const baseSlug = slugify(payload.slug || payload.title);
      const existing = await queryOne('SELECT id FROM projects WHERE slug = ?', [baseSlug]);
      const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
      const norm = normalizeProjectPayload(payload);

      const row = await queryOne(
        `INSERT INTO projects (
          slug, title, tagline, summary, category, status, featured, sort_order,
          tech_stack, metrics, overview, architecture, live_url, repo_url, screenshots, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING *`,
        [
          slug,
          norm.title,
          norm.tagline,
          norm.summary,
          norm.category,
          norm.status,
          bool(norm.featured),
          norm.sortOrder,
          norm.techStackJson,
          norm.metricsJson,
          norm.overviewJson,
          norm.architectureJson,
          norm.liveUrl,
          norm.repoUrl,
          norm.screenshotsJson,
          ts,
          ts,
        ]
      );
      await bumpVersion();
      return mapProject(row);
    },
    async updateProject(id, payload) {
      const existing = await queryOne('SELECT * FROM projects WHERE id = ?', [id]);
      if (!existing) return null;
      const current = mapProject(existing);
      const norm = normalizeProjectPayload(payload, current);

      const row = await queryOne(
        `UPDATE projects SET
          title = ?, tagline = ?, summary = ?, category = ?, status = ?, featured = ?, sort_order = ?,
          tech_stack = ?, metrics = ?, overview = ?, architecture = ?, live_url = ?, repo_url = ?, screenshots = ?, updated_at = ?
         WHERE id = ?
         RETURNING *`,
        [
          norm.title,
          norm.tagline,
          norm.summary,
          norm.category,
          norm.status,
          bool(norm.featured),
          norm.sortOrder,
          norm.techStackJson,
          norm.metricsJson,
          norm.overviewJson,
          norm.architectureJson,
          norm.liveUrl,
          norm.repoUrl,
          norm.screenshotsJson,
          nowIso(),
          id,
        ]
      );
      await bumpVersion();
      return mapProject(row);
    },
    async deleteProject(id) {
      const changes = await execute('DELETE FROM projects WHERE id = ?', [id]);
      if (changes > 0) await bumpVersion();
      return changes > 0;
    },
    async listEvents({ includeDrafts = false } = {}) {
      const sql = includeDrafts
        ? 'SELECT * FROM events ORDER BY sort_order ASC, id DESC'
        : "SELECT * FROM events WHERE status = 'published' ORDER BY sort_order ASC, id DESC";
      const rows = await queryAll(sql);
      return sortEventsChronologically(rows.map(mapEvent));
    },
    async createEvent(payload) {
      const norm = normalizeEventPayload(payload);
      const row = await queryOne(
        `INSERT INTO events (title, date, tag, description, link, status, sort_order, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
        [norm.title, norm.date, norm.tag, norm.description, norm.link, norm.status, norm.sortOrder, nowIso()]
      );
      await bumpVersion();
      return mapEvent(row);
    },
    async updateEvent(id, payload) {
      const existing = await queryOne('SELECT * FROM events WHERE id = ?', [id]);
      if (!existing) return null;
      const current = mapEvent(existing);
      const norm = normalizeEventPayload(payload, current);

      const row = await queryOne(
        `UPDATE events SET
          title = ?, date = ?, tag = ?, description = ?, link = ?, status = ?, sort_order = ?, updated_at = ?
         WHERE id = ?
         RETURNING *`,
        [norm.title, norm.date, norm.tag, norm.description, norm.link, norm.status, norm.sortOrder, nowIso(), id]
      );
      await bumpVersion();
      return mapEvent(row);
    },
    async deleteEvent(id) {
      const changes = await execute('DELETE FROM events WHERE id = ?', [id]);
      if (changes > 0) await bumpVersion();
      return changes > 0;
    },
    async createInquiry(payload) {
      const norm = normalizeInquiryPayload(payload);
      const row = await queryOne(
        `INSERT INTO inquiries (audience, name, email, company, scope, budget_or_role, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
        [norm.audience, norm.name, norm.email, norm.company, norm.scope, norm.budgetOrRole, norm.message, nowIso()]
      );
      return mapInquiryRow(row);
    },
    async listInquiries() {
      const rows = await queryAll('SELECT * FROM inquiries ORDER BY id DESC');
      return rows.map(mapInquiryRow);
    },
    async deleteInquiry(id) {
      const changes = await execute('DELETE FROM inquiries WHERE id = ?', [id]);
      return changes > 0;
    },
    async getAuthSecurity() {
      const row = await queryOne('SELECT * FROM auth_security WHERE id = 1');
      return mapSecurityRow(row);
    },
    async savePrivateCredentials({ passwordHash, passwordSalt, recoveryEmail, recoveryPhone }) {
      const current = await this.getAuthSecurity();
      const nextVersion = current.tokenVersion + 1;
      await execute(
        `UPDATE auth_security
         SET password_hash = ?, password_salt = ?, recovery_email = ?, recovery_phone = ?, token_version = ?, updated_at = ?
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
      await execute(
        'UPDATE auth_security SET recovery_email = ?, recovery_phone = ?, updated_at = ? WHERE id = 1',
        [
          String(recoveryEmail ?? current.recoveryEmail).trim(),
          String(recoveryPhone ?? current.recoveryPhone).trim(),
          nowIso(),
        ]
      );
      return this.getAuthSecurity();
    },
    async getLatestOtpChallenge() {
      return (await queryOne('SELECT * FROM otp_challenges ORDER BY created_at DESC LIMIT 1')) || null;
    },
    async createOtpChallenge({ id, emailOtpHash, emailTarget, expiresAt }) {
      await execute('DELETE FROM otp_challenges WHERE consumed = ? OR expires_at < ?', [bool(true), Date.now()]);
      await execute(
        `INSERT INTO otp_challenges (
          id, email_otp_hash, sms_otp_hash, email_target, phone_target, attempts, max_attempts, expires_at, consumed, created_at
        ) VALUES (?, ?, '', ?, '', 0, 5, ?, ?, ?)`,
        [id, emailOtpHash, emailTarget, expiresAt, bool(false), nowIso()]
      );
    },
    async getOtpChallenge(id) {
      return (await queryOne('SELECT * FROM otp_challenges WHERE id = ?', [id])) || null;
    },
    async incrementOtpAttempts(id) {
      await execute('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?', [id]);
    },
    async consumeOtpChallenge(id) {
      await execute('UPDATE otp_challenges SET consumed = ? WHERE id = ?', [bool(true), id]);
    },
  };
}

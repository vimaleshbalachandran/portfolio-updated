import pg from 'pg';
import { createPortfolioRepository } from './dbRepository.js';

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

function toPgPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

export function createPostgresStore(connectionString) {
  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString),
  });

  return createPortfolioRepository({
    type: 'postgres',
    info: 'PostgreSQL (DATABASE_URL)',
    bool: (value) => Boolean(value),
    async initSchema() {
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
    },
    async queryOne(sql, params = []) {
      const { rows } = await pool.query(toPgPlaceholders(sql), params);
      return rows[0] || null;
    },
    async queryAll(sql, params = []) {
      const { rows } = await pool.query(toPgPlaceholders(sql), params);
      return rows;
    },
    async execute(sql, params = []) {
      const res = await pool.query(toPgPlaceholders(sql), params);
      return res.rowCount || 0;
    },
  });
}

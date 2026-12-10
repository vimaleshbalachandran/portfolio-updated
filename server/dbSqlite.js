import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createPortfolioRepository } from './dbRepository.js';

export function createSqliteStore() {
  const defaultPath = path.resolve(process.cwd(), 'server', 'data', 'portfolio.db');
  const dbPath = process.env.PORTFOLIO_DB_PATH
    ? path.resolve(process.env.PORTFOLIO_DB_PATH)
    : defaultPath;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  return createPortfolioRepository({
    type: 'sqlite',
    info: dbPath,
    bool: (value) => (value ? 1 : 0),
    async initSchema() {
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
    },
    async queryOne(sql, params = []) {
      return db.prepare(sql).get(...params) || null;
    },
    async queryAll(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async execute(sql, params = []) {
      const info = db.prepare(sql).run(...params);
      return Number(info.changes || 0);
    },
  });
}

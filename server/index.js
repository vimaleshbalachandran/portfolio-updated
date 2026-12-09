import './env.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  consumeOtpChallenge,
  createEvent,
  createInquiry,
  createOtpChallenge,
  createProject,
  deleteEvent,
  deleteInquiry,
  deleteProject,
  getAuthSecurity,
  getDbInfo,
  getDbType,
  getLatestOtpChallenge,
  getOtpChallenge,
  getProfile,
  getVersion,
  incrementOtpAttempts,
  initDb,
  listEvents,
  listInquiries,
  listProjects,
  savePrivateCredentials,
  updateEvent,
  updateProfile,
  updateProject,
  updateRecoveryTargets,
} from './db.js';
import {
  extractBearerToken,
  generateEmailOtp,
  hasCustomPassword,
  hashOtp,
  hashPassword,
  isUsingDefaultPasscode,
  maskEmail,
  signToken,
  verifyAdminPassword,
  verifyOtpHash,
  verifyToken,
} from './auth.js';
import { deliverEmailOtp, getOtpProviderStatus } from './otpProviders.js';

const PORT = Number(process.env.PORT || 4000);
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const sseClients = new Set();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function broadcastUpdate(reason = 'update') {
  const payload = JSON.stringify({
    version: await getVersion(),
    reason,
    timestamp: new Date().toISOString(),
  });
  for (const res of sseClients) {
    try {
      res.write(`event: portfolio\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function isAdminRequest(req) {
  const token = extractBearerToken(req);
  return verifyToken(token);
}

async function getSecuritySummary({ includePrivateTargets = false } = {}) {
  const sec = await getAuthSecurity();
  return {
    hasCustomPassword: await hasCustomPassword(),
    usingDefaultPasscode: await isUsingDefaultPasscode(),
    maskedEmail: maskEmail(sec.recoveryEmail),
    hasRecoveryTargets: Boolean(sec.recoveryEmail),
    providers: getOtpProviderStatus(),
    ...(includePrivateTargets
      ? {
          recoveryEmail: sec.recoveryEmail,
        }
      : {}),
  };
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 404, { error: 'Not found (build dist/ or run Vite dev server)' });
    return;
  }

  const safePath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.resolve(DIST_DIR, `.${safePath}`);
  if (!resolved.startsWith(DIST_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  let target = resolved;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    target = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(target)) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, {
        ok: true,
        db: getDbType(),
        uptimeSeconds: Math.floor(process.uptime()),
        version: await getVersion(),
        usingDefaultPasscode: await isUsingDefaultPasscode(),
      });
      return;
    }

    if (pathname === '/api/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ version: await getVersion() })}\n\n`);
      sseClients.add(res);
      const heartbeat = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(heartbeat);
          sseClients.delete(res);
        }
      }, 25000);
      req.on('close', () => {
        clearInterval(heartbeat);
        sseClients.delete(res);
      });
      return;
    }

    if (pathname === '/api/bootstrap' && req.method === 'GET') {
      const admin = await isAdminRequest(req);
      sendJson(res, 200, {
        profile: await getProfile(),
        projects: await listProjects({ includeDrafts: admin }),
        events: await listEvents({ includeDrafts: admin }),
        version: await getVersion(),
        dbType: getDbType(),
        admin,
        security: await getSecuritySummary({ includePrivateTargets: admin }),
      });
      return;
    }

    if (pathname === '/api/auth/status' && req.method === 'GET') {
      const admin = await isAdminRequest(req);
      sendJson(res, 200, {
        valid: admin,
        security: await getSecuritySummary({ includePrivateTargets: admin }),
      });
      return;
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!(await verifyAdminPassword(body.passcode))) {
        sendJson(res, 401, { error: 'Invalid admin password' });
        return;
      }
      sendJson(res, 200, {
        token: await signToken(),
        usingDefaultPasscode: await isUsingDefaultPasscode(),
        security: await getSecuritySummary({ includePrivateTargets: true }),
      });
      return;
    }

    if (pathname === '/api/auth/verify' && req.method === 'GET') {
      const admin = await isAdminRequest(req);
      sendJson(res, 200, {
        valid: admin,
        usingDefaultPasscode: await isUsingDefaultPasscode(),
        security: await getSecuritySummary({ includePrivateTargets: admin }),
      });
      return;
    }

    if (pathname === '/api/auth/otp/request' && req.method === 'POST') {
      if (!(await hasCustomPassword())) {
        sendJson(res, 400, {
          error: 'Set your initial private password in Admin Studio → Security before requesting Email OTP changes.',
        });
        return;
      }

      const sec = await getAuthSecurity();
      if (!sec.recoveryEmail) {
        sendJson(res, 400, { error: 'Recovery email is not configured.' });
        return;
      }

      const latest = await getLatestOtpChallenge();
      if (latest) {
        const elapsedMs = Date.now() - Date.parse(latest.created_at);
        if (Number.isFinite(elapsedMs) && elapsedMs < 45000) {
          const waitSec = Math.ceil((45000 - elapsedMs) / 1000);
          sendJson(res, 429, { error: `Please wait ${waitSec}s before requesting another OTP.` });
          return;
        }
      }

      const challengeId = crypto.randomUUID();
      const emailOtp = generateEmailOtp();
      const delivery = await deliverEmailOtp({
        emailTarget: sec.recoveryEmail,
        emailOtp,
      });

      await createOtpChallenge({
        id: challengeId,
        emailOtpHash: hashOtp(challengeId, 'email', emailOtp),
        emailTarget: sec.recoveryEmail,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });

      sendJson(res, 200, {
        ok: true,
        challengeId,
        maskedEmail: maskEmail(sec.recoveryEmail),
        delivery,
        expiresInSeconds: 600,
      });
      return;
    }

    if (pathname === '/api/auth/password/change' && req.method === 'POST') {
      if (!(await hasCustomPassword())) {
        sendJson(res, 400, { error: 'Set your initial private password first.' });
        return;
      }

      const body = await readJsonBody(req);
      const { challengeId, emailOtp, newPassword } = body;
      if (!challengeId || !emailOtp || typeof newPassword !== 'string') {
        sendJson(res, 400, { error: 'Challenge ID, Email OTP, and new password are required.' });
        return;
      }
      if (newPassword.length < 8) {
        sendJson(res, 400, { error: 'New password must be at least 8 characters.' });
        return;
      }

      const challenge = await getOtpChallenge(challengeId);
      if (!challenge || challenge.consumed) {
        sendJson(res, 400, { error: 'OTP challenge is invalid or already used. Request a new OTP.' });
        return;
      }
      if (Date.now() > Number(challenge.expires_at)) {
        sendJson(res, 400, { error: 'OTP expired. Request a new Email OTP.' });
        return;
      }
      if (Number(challenge.attempts) >= Number(challenge.max_attempts)) {
        sendJson(res, 429, { error: 'Too many invalid OTP attempts. Request a new OTP.' });
        return;
      }

      const emailValid = verifyOtpHash(challengeId, 'email', emailOtp, challenge.email_otp_hash);
      if (!emailValid) {
        await incrementOtpAttempts(challengeId);
        sendJson(res, 401, { error: 'Email OTP is incorrect.' });
        return;
      }

      await consumeOtpChallenge(challengeId);
      const { passwordHash, passwordSalt } = hashPassword(newPassword);
      const updated = await savePrivateCredentials({ passwordHash, passwordSalt });
      sendJson(res, 200, {
        ok: true,
        token: await signToken(updated.tokenVersion),
        security: await getSecuritySummary({ includePrivateTargets: true }),
      });
      return;
    }

    if (pathname === '/api/inquiries' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.name || !body.email || !body.message) {
        sendJson(res, 400, { error: 'Name, email, and message are required.' });
        return;
      }
      const created = await createInquiry(body);
      sendJson(res, 201, { ok: true, inquiry: created });
      return;
    }

    if (pathname.startsWith('/api/')) {
      if (!(await isAdminRequest(req))) {
        sendJson(res, 401, { error: 'Admin authentication required' });
        return;
      }

      if (pathname === '/api/auth/setup-private-password' && req.method === 'POST') {
        if (await hasCustomPassword()) {
          sendJson(res, 400, {
            error: 'A private password is already configured. Changing it requires Email OTP verification.',
          });
          return;
        }
        const body = await readJsonBody(req);
        const newPassword = String(body.newPassword || '');
        const recoveryEmail = String(body.recoveryEmail || '').trim();

        if (newPassword.length < 8) {
          sendJson(res, 400, { error: 'Private password must be at least 8 characters.' });
          return;
        }
        if (!recoveryEmail.includes('@')) {
          sendJson(res, 400, { error: 'Enter a valid email address for OTP delivery.' });
          return;
        }

        const { passwordHash, passwordSalt } = hashPassword(newPassword);
        const updated = await savePrivateCredentials({
          passwordHash,
          passwordSalt,
          recoveryEmail,
          recoveryPhone: '',
        });
        sendJson(res, 200, {
          ok: true,
          token: await signToken(updated.tokenVersion),
          security: await getSecuritySummary({ includePrivateTargets: true }),
        });
        return;
      }

      if (pathname === '/api/auth/recovery-targets' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!(await verifyAdminPassword(body.currentPassword))) {
          sendJson(res, 401, { error: 'Current password is incorrect.' });
          return;
        }
        const recoveryEmail = String(body.recoveryEmail || '').trim();
        if (!recoveryEmail.includes('@')) {
          sendJson(res, 400, { error: 'Enter a valid email address.' });
          return;
        }
        await updateRecoveryTargets({ recoveryEmail, recoveryPhone: '' });
        sendJson(res, 200, {
          ok: true,
          security: await getSecuritySummary({ includePrivateTargets: true }),
        });
        return;
      }

      if (pathname === '/api/profile' && req.method === 'PUT') {
        const body = await readJsonBody(req);
        const updated = await updateProfile(body);
        await broadcastUpdate('profile');
        sendJson(res, 200, { profile: updated, version: await getVersion() });
        return;
      }

      if (pathname === '/api/projects' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.title) {
          sendJson(res, 400, { error: 'Project title is required.' });
          return;
        }
        const project = await createProject(body);
        await broadcastUpdate('projects');
        sendJson(res, 201, { project, version: await getVersion() });
        return;
      }

      const projectMatch = pathname.match(/^\/api\/projects\/(\d+)$/);
      if (projectMatch) {
        const id = Number(projectMatch[1]);
        if (req.method === 'PUT' || req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const project = await updateProject(id, body);
          if (!project) {
            sendJson(res, 404, { error: 'Project not found' });
            return;
          }
          await broadcastUpdate('projects');
          sendJson(res, 200, { project, version: await getVersion() });
          return;
        }
        if (req.method === 'DELETE') {
          const ok = await deleteProject(id);
          if (!ok) {
            sendJson(res, 404, { error: 'Project not found' });
            return;
          }
          await broadcastUpdate('projects');
          sendJson(res, 200, { ok: true, version: await getVersion() });
          return;
        }
      }

      if (pathname === '/api/events' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.title) {
          sendJson(res, 400, { error: 'Event title is required.' });
          return;
        }
        const event = await createEvent(body);
        await broadcastUpdate('events');
        sendJson(res, 201, { event, version: await getVersion() });
        return;
      }

      const eventMatch = pathname.match(/^\/api\/events\/(\d+)$/);
      if (eventMatch) {
        const id = Number(eventMatch[1]);
        if (req.method === 'PUT' || req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const event = await updateEvent(id, body);
          if (!event) {
            sendJson(res, 404, { error: 'Event not found' });
            return;
          }
          await broadcastUpdate('events');
          sendJson(res, 200, { event, version: await getVersion() });
          return;
        }
        if (req.method === 'DELETE') {
          const ok = await deleteEvent(id);
          if (!ok) {
            sendJson(res, 404, { error: 'Event not found' });
            return;
          }
          await broadcastUpdate('events');
          sendJson(res, 200, { ok: true, version: await getVersion() });
          return;
        }
      }

      if (pathname === '/api/inquiries' && req.method === 'GET') {
        sendJson(res, 200, { inquiries: await listInquiries() });
        return;
      }

      const inquiryMatch = pathname.match(/^\/api\/inquiries\/(\d+)$/);
      if (inquiryMatch && req.method === 'DELETE') {
        const ok = await deleteInquiry(Number(inquiryMatch[1]));
        if (!ok) {
          sendJson(res, 404, { error: 'Inquiry not found' });
          return;
        }
        sendJson(res, 200, { ok: true });
        return;
      }

      sendJson(res, 404, { error: 'API route not found' });
      return;
    }

    if (req.method === 'GET') {
      serveStatic(req, res, pathname);
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, err.statusCode || 500, { error: err.message || 'Internal server error' });
  }
});

async function start() {
  await initDb();
  server.listen(PORT, () => {
    console.log(`[portfolio-api] listening on http://localhost:${PORT} (db: ${getDbType()} -> ${getDbInfo()})`);
  });
  if (await isUsingDefaultPasscode()) {
    console.log(
      '[portfolio-api] NOTE: Using default dev admin passcode "vimal-admin-2026". Set ADMIN_PASSWORD env var or set a private password in Admin Studio.'
    );
  }
}

start().catch((err) => {
  console.error('[portfolio-api] Failed to start:', err);
  process.exit(1);
});

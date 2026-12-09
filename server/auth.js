import crypto from 'node:crypto';
import { getAuthSecurity } from './db.js';

const DEFAULT_PASSCODE = 'vimal-admin-2026';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getTokenSecret() {
  const envPass = process.env.ADMIN_PASSWORD || DEFAULT_PASSCODE;
  return (
    process.env.AUTH_SECRET ||
    crypto.createHash('sha256').update(`portfolio-secret::${envPass}`).digest('hex')
  );
}

export async function hasCustomPassword() {
  const sec = await getAuthSecurity();
  return Boolean(sec.passwordHash && sec.passwordSalt);
}

export async function isUsingDefaultPasscode() {
  return !(await hasCustomPassword()) && !process.env.ADMIN_PASSWORD;
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { passwordHash: derived, passwordSalt: salt };
}

export async function verifyAdminPassword(candidate) {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;
  const sec = await getAuthSecurity();

  if (sec.passwordHash && sec.passwordSalt) {
    const candidateHash = crypto.scryptSync(candidate, sec.passwordSalt, 64);
    const storedHash = Buffer.from(sec.passwordHash, 'hex');
    if (candidateHash.length !== storedHash.length) return false;
    return crypto.timingSafeEqual(candidateHash, storedHash);
  }

  const fallbackPasscode = process.env.ADMIN_PASSWORD || DEFAULT_PASSCODE;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(fallbackPasscode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function signToken(tokenVersion) {
  const resolvedVersion = tokenVersion ?? (await getAuthSecurity()).tokenVersion;
  const payload = {
    role: 'admin',
    tv: Number(resolvedVersion),
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getTokenSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export async function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return false;

  const expectedSig = crypto.createHmac('sha256', getTokenSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    const sec = await getAuthSecurity();
    return (
      payload.role === 'admin' &&
      Number(payload.tv || 1) === Number(sec.tokenVersion || 1) &&
      Number(payload.exp) > Date.now()
    );
  } catch {
    return false;
  }
}

export function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

export function generateEmailOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(challengeId, channel, code) {
  return crypto
    .createHmac('sha256', getTokenSecret())
    .update(`${challengeId}:${channel}:${String(code || '').trim()}`)
    .digest('hex');
}

export function verifyOtpHash(challengeId, channel, candidateCode, expectedHash) {
  if (typeof candidateCode !== 'string' || !expectedHash) return false;
  const actual = Buffer.from(hashOtp(challengeId, channel, candidateCode), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function maskEmail(email) {
  if (!email || !email.includes('@')) return '';
  const [user, domain] = email.split('@');
  const head = user.slice(0, Math.min(2, user.length));
  return `${head}${'*'.repeat(Math.max(2, user.length - head.length))}@${domain}`;
}

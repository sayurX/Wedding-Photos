import crypto from 'crypto';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function getAdminConfig() {
  return {
    email: (process.env.ADMIN_EMAIL || 'admin@camero.studio').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'camero2026',
    secret: process.env.ADMIN_TOKEN_SECRET || 'camero_admin_secret_2026_nutzycraft'
  };
}

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies admin email and password against environment variables.
 */
export function verifyAdminCredentials(email, password) {
  const cfg = getAdminConfig();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  return timingSafeMatch(normalizedEmail, cfg.email) && timingSafeMatch(String(password || ''), cfg.password);
}

/**
 * Generates an HMAC-SHA256 signed token with a 24-hour expiration.
 */
export function signAdminToken(email) {
  const { secret } = getAdminConfig();
  const payload = Buffer.from(
    JSON.stringify({
      email,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Validates token signature and expiry; returns decoded payload or null.
 */
export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  const { secret } = getAdminConfig();
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  if (!timingSafeMatch(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded || decoded.role !== 'admin' || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Express middleware requiring a valid Bearer token or ?token= query param (for SSE).
 */
export function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const token = bearerToken || queryToken;

  const decoded = verifyAdminToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
  }

  req.admin = { email: decoded.email, role: decoded.role };
  next();
}

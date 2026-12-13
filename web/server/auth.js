import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OAUTH_CONFIG_PATH = path.join(
  process.env.DATA_DIR || path.join(__dirname, '..', 'data'),
  'oauth_config.json'
);
const IS_VERCEL = Boolean(process.env.VERCEL);

export async function loadOAuthConfig(db = null) {
  let fileCfg = {};
  if (db) {
    try {
      const row = await db.get("SELECT config_json FROM oauth_configs WHERE id = 'default'");
      if (row?.config_json) {
        fileCfg = JSON.parse(row.config_json);
      }
    } catch {
      fileCfg = {};
    }
  }
  if (!Object.keys(fileCfg).length && !IS_VERCEL) {
    try {
      if (fs.existsSync(OAUTH_CONFIG_PATH)) {
        fileCfg = JSON.parse(fs.readFileSync(OAUTH_CONFIG_PATH, 'utf8'));
      }
    } catch {
      fileCfg = {};
    }
  }

  return {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || fileCfg.google?.clientId || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || fileCfg.google?.clientSecret || '',
    },
    facebook: {
      clientId: process.env.FACEBOOK_APP_ID || fileCfg.facebook?.clientId || '',
      clientSecret: process.env.FACEBOOK_APP_SECRET || fileCfg.facebook?.clientSecret || '',
    },
    apple: {
      clientId: process.env.APPLE_CLIENT_ID || fileCfg.apple?.clientId || '',
      teamId: process.env.APPLE_TEAM_ID || fileCfg.apple?.teamId || '',
      keyId: process.env.APPLE_KEY_ID || fileCfg.apple?.keyId || '',
    },
  };
}

export async function saveOAuthConfig(patch, db = null) {
  const current = await loadOAuthConfig(db);
  const next = {
    google: {
      clientId: patch.google?.clientId ?? current.google.clientId,
      clientSecret: patch.google?.clientSecret ?? current.google.clientSecret,
    },
    facebook: {
      clientId: patch.facebook?.clientId ?? current.facebook.clientId,
      clientSecret: patch.facebook?.clientSecret ?? current.facebook.clientSecret,
    },
    apple: {
      clientId: patch.apple?.clientId ?? current.apple.clientId,
      teamId: patch.apple?.teamId ?? current.apple.teamId,
      keyId: patch.apple?.keyId ?? current.apple.keyId,
    },
  };

  const now = new Date().toISOString();
  if (db) {
    await db.run(
      `INSERT INTO oauth_configs (id, config_json, updated_at) VALUES ('default', ?, ?)
       ON CONFLICT (id) DO UPDATE SET config_json = EXCLUDED.config_json, updated_at = EXCLUDED.updated_at`,
      JSON.stringify(next),
      now
    );
  }
  if (!IS_VERCEL) {
    fs.mkdirSync(path.dirname(OAUTH_CONFIG_PATH), { recursive: true });
    fs.writeFileSync(OAUTH_CONFIG_PATH, JSON.stringify(next, null, 2), 'utf8');
  }
  return next;
}

export async function getProvidersPublicStatus(db = null) {
  const cfg = await loadOAuthConfig(db);
  return {
    google: {
      id: 'google',
      name: 'Google',
      configured: Boolean(cfg.google.clientId && cfg.google.clientSecret),
    },
    facebook: {
      id: 'facebook',
      name: 'Facebook',
      configured: Boolean(cfg.facebook.clientId && cfg.facebook.clientSecret),
    },
    apple: {
      id: 'apple',
      name: 'Apple',
      configured: Boolean(cfg.apple.clientId),
    },
  };
}

export function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[k] = v;
  }
  return cookies;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expected] = storedHash.split(':');
  const actual = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

export async function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await db.run(
    'INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
    token,
    userId,
    expires.toISOString(),
    now.toISOString()
  );
  return { token, expiresAt: expires.toISOString() };
}

export async function getSessionUser(db, req) {
  const cookies = parseCookies(req);
  const token = cookies.gh_session;
  if (!token) return null;

  const row = await db.get(
    `SELECT u.*, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    token
  );

  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    await db.run('DELETE FROM sessions WHERE token = ?', token);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    provider: row.provider,
    tier: row.tier || 'pro',
    autoLogin: Boolean(row.auto_login),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export async function upsertOAuthUser(db, { provider, providerId, email, name, avatarUrl = '' }) {
  const now = new Date().toISOString();
  const cleanEmail = (email || `${provider}_${providerId}@member.local`).trim().toLowerCase();

  const existing = await db.get(
    'SELECT * FROM users WHERE (provider = ? AND provider_id = ?) OR email = ?',
    provider,
    providerId,
    cleanEmail
  );

  if (existing) {
    await db.run(
      `UPDATE users SET name = ?, avatar_url = COALESCE(NULLIF(?, ''), avatar_url), provider = ?, provider_id = ?, last_login_at = ? WHERE id = ?`,
      name || existing.name,
      avatarUrl,
      provider,
      providerId,
      now,
      existing.id
    );
    return db.get('SELECT * FROM users WHERE id = ?', existing.id);
  }

  const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;
  await db.run(
    `INSERT INTO users (id, email, name, avatar_url, provider, provider_id, password_hash, tier, auto_login, created_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, ?, '', 'pro', 1, ?, ?)`,
    userId,
    cleanEmail,
    name || `${provider.toUpperCase()} Member`,
    avatarUrl,
    provider,
    providerId,
    now,
    now
  );

  return db.get('SELECT * FROM users WHERE id = ?', userId);
}

function isHttpsReq(req) {
  return Boolean(req?.secure || req?.headers?.['x-forwarded-proto'] === 'https');
}

export function setSessionCookie(res, token, req = null) {
  const secureFlag = isHttpsReq(req) ? '; Secure' : '';
  res.append(
    'Set-Cookie',
    `gh_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=${30 * 24 * 60 * 60}`
  );
}

export function clearSessionCookie(res, req = null) {
  const secureFlag = isHttpsReq(req) ? '; Secure' : '';
  res.append('Set-Cookie', `gh_session=; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=0`);
}

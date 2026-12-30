import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/db.js';

const TOKEN_SECRET =
  process.env.JWT_SECRET ||
  process.env.AUTH_SECRET ||
  crypto.createHash('sha256').update(`eraspin-session-key-${process.env.MYSQLPASSWORD || 'local-dev'}`).digest('hex');

const SESSION_DURATION_DAYS = 30;
const DUMMY_SALT = '0123456789abcdef0123456789abcdef';
const DUMMY_HASH = crypto.scryptSync('dummy-constant-time-password', DUMMY_SALT, 64).toString('hex');
const DUMMY_RESET_HASH = crypto
  .createHmac('sha256', TOKEN_SECRET)
  .update('pwd-reset:0:000000')
  .digest('hex');

export interface PublicUserProfile {
  id: number;
  username: string;
  email?: string;
  tagCode: string;
  friendTag: string;
  displayName: string;
  avatar: string;
  xp: number;
  level: number;
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  bestStreak: number;
  soloBestScore?: number;
  lastConnection?: string | null;
  hasPassword?: boolean;
  hasGoogle?: boolean;
  acceptFriendRequests?: boolean;
  equippedTitle?: string | null;
  equippedFrame?: string | null;
  equippedVinyl?: string | null;
  equippedNameStyle?: string | null;
  equippedConfetti?: string | null;
  equippedSfxPack?: string | null;
  equippedCardSkin?: string | null;
  avatarEffect?: string | null;
  isAlphaFounder?: boolean;
  isTestAccount?: boolean;
  coins: number;
  gems: number;
  loginStreak?: number;
  lastDailyClaimDate?: string | null;
  lastWheelSpinDate?: string | null;
  referralsCount?: number;
  entitlements?: string[];
  isAdmin?: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: PublicUserProfile;
  sessionJti?: string;
}

// --- Input Sanitization ---
export function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/[\x00-\x1F\x7F<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_.-]{3,24}$/.test(username);
}

export function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function generateTagCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

// --- Password Hashing (scrypt + constant-time verification) ---
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPasswordTimingSafe(password: string, storedHash?: string, storedSalt?: string): boolean {
  const salt = storedSalt || DUMMY_SALT;
  const targetHash = storedHash || DUMMY_HASH;
  const computed = crypto.scryptSync(password, salt, 64);
  const targetBuf = Buffer.from(targetHash, 'hex');
  if (computed.length !== targetBuf.length) return false;
  const match = crypto.timingSafeEqual(computed, targetBuf);
  return Boolean(storedHash && storedSalt && match);
}

// --- Password Reset OTP Codes (CSPRNG + HMAC-SHA256 + constant-time verification) ---
export function generateResetCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashResetCode(userId: number, code: string): string {
  return crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`pwd-reset:${userId}:${code}`)
    .digest('hex');
}

export function verifyResetCodeTimingSafe(userId: number, code: string, storedHash?: string): boolean {
  const computedHex = hashResetCode(userId, code);
  const targetHex = storedHash && storedHash.length === computedHex.length ? storedHash : DUMMY_RESET_HASH;
  const computedBuf = Buffer.from(computedHex, 'hex');
  const targetBuf = Buffer.from(targetHex, 'hex');
  if (computedBuf.length !== targetBuf.length) return false;
  const match = crypto.timingSafeEqual(computedBuf, targetBuf);
  return Boolean(storedHash && match);
}

// --- Signed Session Tokens (HMAC-SHA256 JWT) ---
function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(base64, 'base64').toString('utf8');
}

export function signSessionToken(userId: number, jti: string, expiresAtMs: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({ sub: userId, jti, exp: Math.floor(expiresAtMs / 1000) }));
  const sig = base64UrlEncode(crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

export function decodeAndVerifyToken(token: string): { sub: number; jti: string; exp: number } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${payload}`).digest()
  );

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payload));
    if (typeof parsed.sub !== 'number' || typeof parsed.jti !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() / 1000 >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAIL || 'estebanfracos@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

const TEST_EMAIL_DOMAIN_RE = /@(example\.(com|org|net)|test\.com|eraspin\.test|test\.eraspin\.app)$/i;
const TEST_IDENTIFIER_RE = /^(testuser|test|tester|playtest|playtester|qa|demo)([0-9_.-]|$)|[_.-](test|tester)$/i;
const TEST_DISPLAY_RE = /(^|[ _.-])(test|tester)([ _.-]|$)/i;

export function isTestAccount(
  email?: string | null,
  username?: string | null,
  displayName?: string | null
): boolean {
  const e = (email || '').trim().toLowerCase();
  const u = (username || '').trim().toLowerCase();
  const d = (displayName || '').trim().toLowerCase();
  if (e && TEST_EMAIL_DOMAIN_RE.test(e)) return true;
  const emailLocal = e.split('@')[0] || '';
  if (emailLocal && TEST_IDENTIFIER_RE.test(emailLocal)) return true;
  if (u && TEST_IDENTIFIER_RE.test(u)) return true;
  if (d && TEST_DISPLAY_RE.test(d)) return true;
  return false;
}

export function mapUserRow(row: any, includeEmail = false): PublicUserProfile {
  const profile: PublicUserProfile = {
    id: row.id,
    username: row.username,
    tagCode: row.tag_code,
    friendTag: `${row.username}#${row.tag_code}`,
    displayName: row.display_name,
    avatar: row.avatar || '🎵',
    xp: row.xp || 0,
    level: row.level || 1,
    gamesPlayed: row.games_played || 0,
    gamesWon: row.games_won || 0,
    currentStreak: row.current_streak || 0,
    bestStreak: row.best_streak || 0,
    soloBestScore: row.solo_best_score || 0,
    lastConnection: row.last_connection ? new Date(row.last_connection).toISOString() : null,
    acceptFriendRequests:
      row.accept_friend_requests === undefined ? true : Boolean(row.accept_friend_requests),
    equippedTitle: row.equipped_title ? String(row.equipped_title) : null,
    equippedFrame:
      row.equipped_frame === undefined
        ? row.is_alpha_founder !== 0
          ? 'alpha_neon'
          : null
        : row.equipped_frame
          ? String(row.equipped_frame)
          : null,
    equippedVinyl: row.equipped_vinyl ? String(row.equipped_vinyl) : null,
    equippedNameStyle: row.equipped_name_style ? String(row.equipped_name_style) : null,
    equippedConfetti: row.equipped_confetti ? String(row.equipped_confetti) : null,
    equippedSfxPack: row.equipped_sfx_pack ? String(row.equipped_sfx_pack) : null,
    equippedCardSkin: row.equipped_card_skin ? String(row.equipped_card_skin) : null,
    avatarEffect: row.avatar_effect ? String(row.avatar_effect) : null,
    isAlphaFounder: row.is_alpha_founder === undefined ? true : Boolean(row.is_alpha_founder),
    isTestAccount: Boolean(row.is_test_account),
    coins: row.coins === undefined ? 150 : Number(row.coins || 0),
    gems: row.gems === undefined ? 10 : Number(row.gems || 0),
    loginStreak: Number(row.login_streak || 0),
    lastDailyClaimDate: row.last_daily_claim_date ? String(row.last_daily_claim_date) : null,
    lastWheelSpinDate: row.last_wheel_spin_date ? String(row.last_wheel_spin_date) : null,
    referralsCount: Number(row.referrals_count || 0),
  };
  if (includeEmail) {
    profile.email = row.email;
    profile.hasPassword = row.has_password === undefined ? true : Boolean(row.has_password);
    profile.hasGoogle = Boolean(row.google_sub);
    profile.isAdmin = isAdminEmail(row.email);
  }
  return profile;
}

export async function createUserSession(userId: number): Promise<string> {
  const jti = crypto.randomBytes(24).toString('hex');
  const expiresAtMs = Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;
  const expiresAtSql = new Date(expiresAtMs).toISOString().slice(0, 19).replace('T', ' ');

  await pool.query(
    'INSERT INTO user_sessions (user_id, jti, expires_at, revoked) VALUES (?, ?, ?, 0)',
    [userId, jti, expiresAtSql]
  );

  return signSessionToken(userId, jti, expiresAtMs);
}

export async function getUserEntitlements(userId: number): Promise<string[]> {
  try {
    const [rows]: any = await pool.query(
      'SELECT item_key FROM user_entitlements WHERE user_id = ?',
      [userId]
    );
    return Array.isArray(rows) ? rows.map((r: any) => String(r.item_key)) : [];
  } catch {
    return [];
  }
}

export async function verifyActiveSession(token: string): Promise<{ user: PublicUserProfile; jti: string } | null> {
  const decoded = decodeAndVerifyToken(token);
  if (!decoded) return null;

  const [rows]: any = await pool.query(
    `SELECT u.*, s.jti
     FROM user_sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.jti = ? AND s.user_id = ? AND s.revoked = 0 AND s.expires_at > NOW()
     LIMIT 1`,
    [decoded.jti, decoded.sub]
  );

  if (!rows || rows.length === 0) return null;
  const user = mapUserRow(rows[0], true);
  user.entitlements = await getUserEntitlements(user.id);
  return { user, jti: decoded.jti };
}

// --- Last Connection & Client Platform Tracking (throttled to avoid excessive DB writes) ---
const lastConnectionTouchMap = new Map<number, number>();
const LAST_CONNECTION_THROTTLE_MS = 60 * 1000;
const ALLOWED_PLATFORMS = new Set(['android', 'ios', 'web', 'tv']);

export function touchUserLastConnection(
  userId: number,
  force = false,
  meta?: { platform?: string | null; appVersion?: string | null }
): void {
  const now = Date.now();
  const prev = lastConnectionTouchMap.get(userId) || 0;
  const cleanPlat =
    meta?.platform && ALLOWED_PLATFORMS.has(meta.platform.trim().toLowerCase())
      ? meta.platform.trim().toLowerCase()
      : null;
  const cleanVer = meta?.appVersion ? sanitizeString(meta.appVersion, 20) || null : null;

  if (!force && now - prev < LAST_CONNECTION_THROTTLE_MS) {
    return;
  }
  lastConnectionTouchMap.set(userId, now);

  if (cleanPlat || cleanVer) {
    pool
      .query(
        'UPDATE users SET last_connection = NOW(), last_platform = COALESCE(?, last_platform), last_app_version = COALESCE(?, last_app_version) WHERE id = ?',
        [cleanPlat, cleanVer, userId]
      )
      .catch((err: any) => {
        console.error('[last_connection update warning]:', err?.message);
      });
  } else {
    pool
      .query('UPDATE users SET last_connection = NOW() WHERE id = ?', [userId])
      .catch((err: any) => {
        console.error('[last_connection update warning]:', err?.message);
      });
  }
}

// --- Brute-Force Rate Limiting & Progressive Cooldown ---
interface AttemptTracker {
  failures: number;
  windowStart: number;
  lockedUntil: number;
}

const loginAttempts = new Map<string, AttemptTracker>();
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry) return { allowed: true, retryAfterSeconds: 0 };

  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000) };
  }

  if (now - entry.windowStart > WINDOW_MS) {
    loginAttempts.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string): { locked: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key) || { failures: 0, windowStart: now, lockedUntil: 0 };

  if (now - entry.windowStart > WINDOW_MS) {
    entry.failures = 0;
    entry.windowStart = now;
  }

  entry.failures += 1;

  if (entry.failures >= 5) {
    // Progressive cooldown: 30s -> 120s -> 300s -> 900s
    const over = entry.failures - 5;
    const cooldownSec = Math.min(900, 30 * Math.pow(2, over));
    entry.lockedUntil = now + cooldownSec * 1000;
    loginAttempts.set(key, entry);
    return { locked: true, retryAfterSeconds: cooldownSec };
  }

  loginAttempts.set(key, entry);
  return { locked: false, retryAfterSeconds: 0 };
}

export function clearLoginFailures(key: string): void {
  loginAttempts.delete(key);
}

// --- Fixed-Window Cooldown & Action Rate Limiting (e.g., password reset emails) ---
interface ActionWindow {
  count: number;
  windowStart: number;
  lastAt: number;
}

const actionWindows = new Map<string, ActionWindow>();

export function checkAndRecordActionLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  minIntervalMs = 0
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = actionWindows.get(key);

  if (!entry || now - entry.windowStart > windowMs) {
    actionWindows.set(key, { count: 1, windowStart: now, lastAt: now });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (minIntervalMs > 0 && now - entry.lastAt < minIntervalMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((minIntervalMs - (now - entry.lastAt)) / 1000),
    };
  }

  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((windowMs - (now - entry.windowStart)) / 1000),
    };
  }

  entry.count += 1;
  entry.lastAt = now;
  actionWindows.set(key, entry);
  return { allowed: true, retryAfterSeconds: 0 };
}

// --- Express Fail-Closed Auth Middleware ---
export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ success: false, error: 'Sesión requerida' });
    }

    const verified = await verifyActiveSession(token);
    if (!verified) {
      return res.status(401).json({ success: false, error: 'Sesión inválida o expirada' });
    }

    req.user = verified.user;
    req.sessionJti = verified.jti;
    const rawPlat = typeof req.headers['x-app-platform'] === 'string' ? req.headers['x-app-platform'] : null;
    const rawVer = typeof req.headers['x-app-version'] === 'string' ? req.headers['x-app-version'] : null;
    touchUserLastConnection(verified.user.id, false, { platform: rawPlat, appVersion: rawVer });
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'No autorizado' });
  }
}

import crypto from 'crypto';
import { Router, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { pool } from '../config/db.js';
import {
  AuthenticatedRequest,
  checkAndRecordActionLimit,
  checkLoginRateLimit,
  clearLoginFailures,
  createUserSession,
  generateResetCode,
  generateTagCode,
  getUserEntitlements,
  hashPassword,
  hashResetCode,
  isTestAccount,
  isValidEmail,
  isValidUsername,
  mapUserRow,
  recordLoginFailure,
  requireAuth,
  sanitizeString,
  touchUserLastConnection,
  verifyPasswordTimingSafe,
  verifyResetCodeTimingSafe,
} from '../services/authService.js';
import { isEmailProviderConfigured, sendPasswordResetEmail } from '../services/emailService.js';
import { registerPushToken, unregisterPushToken } from '../services/pushService.js';
import { COSMETIC_CATALOG } from './store.js';

export const authRouter = Router();

const ALLOWED_AVATARS = [
  '🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥',
  '🎺', '🎻', '🪩', '⚡', '👑', '🌟', '🚀', '🦄',
  '💿', '👾', '💀', '🐱', '🦊', '🐉', '👽', '🤖', '💎', '🌈',
  '👻', '🦖', '🦋', '🛸', '📻',
];

const GOOGLE_CLIENT_ID = (
  process.env.GOOGLE_CLIENT_ID ||
  '679769659377-dv4lmbsvd9lodvuk1qhlnn3rjcjd3cc5.apps.googleusercontent.com'
).trim();

const googleOAuthClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const REFERRAL_REWARD_COINS = 250;

async function applyReferralBonus(
  newUserId: number,
  rawRef: unknown
): Promise<{ rewarded: boolean; referrerName?: string }> {
  const ref = sanitizeString(rawRef, 40);
  if (!ref || ref.length < 3) return { rewarded: false };

  try {
    let referrerRow: any = null;
    if (ref.includes('#')) {
      const [u, t] = ref.split('#');
      const [rows]: any = await pool.query(
        'SELECT id, display_name FROM users WHERE LOWER(username) = LOWER(?) AND tag_code = ? LIMIT 1',
        [u.trim(), (t || '').trim()]
      );
      referrerRow = rows?.[0] || null;
    } else {
      const [rows]: any = await pool.query(
        'SELECT id, display_name FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
        [ref]
      );
      referrerRow = rows?.[0] || null;
    }

    if (!referrerRow || referrerRow.id === newUserId) return { rewarded: false };

    const [updNew]: any = await pool.query(
      'UPDATE users SET referred_by_user_id = ?, coins = coins + ? WHERE id = ? AND referred_by_user_id IS NULL',
      [referrerRow.id, REFERRAL_REWARD_COINS, newUserId]
    );
    if (!updNew || updNew.affectedRows === 0) return { rewarded: false };

    await pool.query(
      'UPDATE users SET coins = coins + ?, referrals_count = referrals_count + 1 WHERE id = ?',
      [REFERRAL_REWARD_COINS, referrerRow.id]
    );

    // Auto-connect them as friends so they can immediately play together!
    await pool
      .query(
        `INSERT IGNORE INTO friendships (requester_id, addressee_id, status)
         VALUES (?, ?, 'accepted')`,
        [referrerRow.id, newUserId]
      )
      .catch(() => {});

    return { rewarded: true, referrerName: referrerRow.display_name };
  } catch (err: any) {
    console.warn('[applyReferralBonus warning]:', err?.message);
    return { rewarded: false };
  }
}

async function buildUniqueUsername(email: string, givenName?: string): Promise<string> {
  const emailPrefix = email.split('@')[0] || '';
  const rawBase = (givenName || emailPrefix || 'player')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 18);

  const base = rawBase.length >= 3 ? rawBase : `player${crypto.randomInt(100, 999)}`;

  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate =
      attempt === 0
        ? base
        : `${base.slice(0, 18)}_${crypto.randomInt(10, 9999)}`.slice(0, 24);
    const [rows]: any = await pool.query('SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1', [
      candidate,
    ]);
    if (!rows || rows.length === 0) {
      return candidate;
    }
  }

  return `user_${crypto.randomBytes(4).toString('hex')}`;
}

// POST /api/auth/register
authRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rateCheck = checkLoginRateLimit(`reg:${ip}`);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiados intentos. Espera ${rateCheck.retryAfterSeconds}s antes de volver a intentar.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const username = sanitizeString(req.body?.username, 24);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName = sanitizeString(req.body?.displayName || username, 24);
    const requestedAvatar = sanitizeString(req.body?.avatar, 8);
    const avatar = ALLOWED_AVATARS.includes(requestedAvatar) ? requestedAvatar : '🎵';

    if (!isValidUsername(username)) {
      return res.status(400).json({
        success: false,
        error: 'El usuario debe tener entre 3 y 24 caracteres (solo letras, números, ".", "_" o "-").',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Ingresa un correo electrónico válido.',
      });
    }

    if (password.length < 6 || password.length > 72) {
      return res.status(400).json({
        success: false,
        error: 'La contraseña debe tener entre 6 y 72 caracteres.',
      });
    }

    if (displayName.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'El nombre visible debe tener al menos 2 caracteres.',
      });
    }

    // Check uniqueness
    const [existing]: any = await pool.query(
      'SELECT id, username, email FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1',
      [username, email]
    );
    if (existing.length > 0) {
      const conflict = existing[0];
      const msg =
        conflict.email.toLowerCase() === email
          ? 'Ese correo ya está registrado. Intenta iniciar sesión.'
          : 'Ese nombre de usuario ya está en uso. Prueba con otro.';
      return res.status(409).json({ success: false, error: msg });
    }

    const { hash, salt } = hashPassword(password);
    const tagCode = generateTagCode();
    const isTest = isTestAccount(email, username, displayName);
    const acceptFriendRequests = isTest ? 0 : 1;

    const [insertRes]: any = await pool.query(
      `INSERT INTO users (username, email, tag_code, display_name, avatar, password_hash, password_salt, accept_friend_requests, is_test_account, last_connection)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [username, email, tagCode, displayName, avatar, hash, salt, acceptFriendRequests, isTest ? 1 : 0]
    );

    const userId = insertRes.insertId;
    const refOutcome = await applyReferralBonus(userId, req.body?.referralTag);
    const token = await createUserSession(userId);
    const [[userRow]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);

    clearLoginFailures(`reg:${ip}`);
    return res.status(201).json({
      success: true,
      token,
      user: mapUserRow(userRow, true),
      referralRewarded: refOutcome.rewarded,
      referrerName: refOutcome.referrerName,
    });
  } catch (err: any) {
    console.error('[auth/register error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo crear la cuenta. Intenta de nuevo.' });
  }
});

// POST /api/auth/login
authRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const identifier = sanitizeString(req.body?.identifier, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rateKey = `login:${ip}:${identifier || 'anon'}`;

    const rateCheck = checkLoginRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiados intentos fallidos. Espera ${rateCheck.retryAfterSeconds} segundos.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    if (identifier.length < 3 || password.length < 6 || password.length > 72) {
      recordLoginFailure(rateKey);
      return res.status(401).json({ success: false, error: 'Usuario/correo o contraseña incorrectos.' });
    }

    const [rows]: any = await pool.query(
      'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [identifier, identifier]
    );

    const userRow = rows[0];
    // Constant-time password verification even if user does not exist (anti-timing & anti-enumeration)
    const isValid = verifyPasswordTimingSafe(password, userRow?.password_hash, userRow?.password_salt);

    if (!userRow || !isValid) {
      const failure = recordLoginFailure(rateKey);
      if (failure.locked) {
        return res.status(429).json({
          success: false,
          error: `Demasiados intentos fallidos. Espera ${failure.retryAfterSeconds} segundos.`,
          retryAfterSeconds: failure.retryAfterSeconds,
        });
      }
      return res.status(401).json({ success: false, error: 'Usuario/correo o contraseña incorrectos.' });
    }

    clearLoginFailures(rateKey);
    const token = await createUserSession(userRow.id);
    touchUserLastConnection(userRow.id, true);
    userRow.last_connection = new Date();

    return res.json({
      success: true,
      token,
      user: mapUserRow(userRow, true),
    });
  } catch (err: any) {
    console.error('[auth/login error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error al iniciar sesión. Intenta de nuevo.' });
  }
});

// POST /api/auth/google — Verify Google ID token cryptographically and sign in or create account
authRouter.post('/google', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rateKey = `google:${ip}`;
    const rateCheck = checkLoginRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiados intentos. Espera ${rateCheck.retryAfterSeconds} segundos.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    if (!idToken || idToken.length > 8192) {
      recordLoginFailure(rateKey);
      return res.status(400).json({
        success: false,
        error: 'Token de Google inválido.',
      });
    }

    let payload: any = null;
    try {
      const ticket = await googleOAuthClient.verifyIdToken({
        idToken,
        audience: GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (verifyErr: any) {
      console.error('[auth/google verify error]:', verifyErr?.message);
      recordLoginFailure(rateKey);
      return res.status(401).json({
        success: false,
        error: 'No se pudo verificar tu sesión de Google. Intenta de nuevo.',
      });
    }

    const googleSub = typeof payload?.sub === 'string' ? payload.sub.trim() : '';
    const email = sanitizeString(payload?.email, 120).toLowerCase();
    const emailVerified = Boolean(payload?.email_verified);

    if (!googleSub || !isValidEmail(email) || !emailVerified) {
      recordLoginFailure(rateKey);
      return res.status(401).json({
        success: false,
        error: 'Tu cuenta de Google debe tener un correo electrónico verificado.',
      });
    }

    // 1. Lookup by google_sub first, then fallback to verified email to seamlessly link existing accounts
    let [rows]: any = await pool.query('SELECT * FROM users WHERE google_sub = ? LIMIT 1', [googleSub]);
    let userRow = rows[0];
    let isNewUser = false;

    if (!userRow) {
      const [byEmail]: any = await pool.query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [email]);
      userRow = byEmail[0];
      if (userRow) {
        await pool.query('UPDATE users SET google_sub = ?, last_connection = NOW() WHERE id = ?', [
          googleSub,
          userRow.id,
        ]);
        userRow.google_sub = googleSub;
        userRow.last_connection = new Date();
      }
    }

    let referralRewarded = false;
    let referrerName: string | undefined;

    if (!userRow) {
      isNewUser = true;
      const username = await buildUniqueUsername(email, payload?.given_name);
      const rawDisplay = sanitizeString(payload?.given_name || payload?.name || username, 24);
      const displayName = rawDisplay.length >= 2 ? rawDisplay : username.slice(0, 24);
      const avatar = ALLOWED_AVATARS[crypto.randomInt(0, ALLOWED_AVATARS.length)];
      const tagCode = generateTagCode();
      // Store a random unguessable password hash for Google-only accounts (has_password = 0)
      const { hash, salt } = hashPassword(crypto.randomBytes(32).toString('hex'));
      const isTest = isTestAccount(email, username, displayName);
      const acceptFriendRequests = isTest ? 0 : 1;

      const [insertRes]: any = await pool.query(
        `INSERT INTO users (username, email, tag_code, display_name, avatar, password_hash, password_salt, google_sub, has_password, accept_friend_requests, is_test_account, last_connection)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NOW())`,
        [username, email, tagCode, displayName, avatar, hash, salt, googleSub, acceptFriendRequests, isTest ? 1 : 0]
      );

      const refOutcome = await applyReferralBonus(insertRes.insertId, req.body?.referralTag);
      referralRewarded = refOutcome.rewarded;
      referrerName = refOutcome.referrerName;

      const [[created]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [insertRes.insertId]);
      userRow = created;
    } else {
      touchUserLastConnection(userRow.id, true);
      userRow.last_connection = new Date();
    }

    clearLoginFailures(rateKey);
    const token = await createUserSession(userRow.id);

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      token,
      user: mapUserRow(userRow, true),
      isNewUser,
      referralRewarded,
      referrerName,
    });
  } catch (err: any) {
    console.error('[auth/google error]:', err.message);
    return res.status(500).json({
      success: false,
      error: 'No se pudo iniciar sesión con Google. Intenta de nuevo.',
    });
  }
});

// GET /api/auth/me
authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  return res.json({
    success: true,
    user: req.user,
  });
});

// PATCH /api/auth/profile
const ALLOWED_FRAMES_SET = new Set([
  'alpha_neon',
  'beta_pulse',
  'gold_vip',
  'cyber_pink',
  'prism_rgb',
  'fire_aura',
  'galaxy_pulse',
  'electric_volt',
  'ice_frost',
  'matrix_code',
  'sunset_80s',
  'diamond_royal',
  'void_mythic',
]);
const ALLOWED_AVATAR_EFFECTS = new Set([
  'spin',
  'float',
  'pulse_glow',
  'beat',
  'glitch_neon',
  'alien_hover',
  'ufo_abduct',
  'svg_cat_dj',
  'svg_astronaut',
  'svg_skull_disco',
  'svg_boombox',
  'svg_crown_plus',
  'svg_dragon_mythic',
]);
const ALLOWED_VINYLS_SET = new Set(['vinyl_gold', 'vinyl_crystal', 'vinyl_sakura', 'vinyl_holo']);
const ALLOWED_NAME_STYLES_SET = new Set([
  'neon_pink',
  'cyan_ice',
  'gold_shine',
  'fire_lava',
  'matrix_glitch',
  'rainbow_flow',
  'supernova_mythic',
]);
const ALLOWED_CONFETTI_SET = new Set([
  'neon_cyber',
  'gold_rain',
  'fire_storm',
  'galaxy_stars',
  'rainbow_mega',
]);
const ALLOWED_SFX_PACKS_SET = new Set(['arcade', 'synthwave', 'airhorn', 'stadium']);
const ALLOWED_CARD_SKINS_SET = new Set(['card_cyber', 'card_cassette', 'card_ice', 'card_gold_vip']);

authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const ownedSet = new Set(await getUserEntitlements(userId));
    const isAlphaFounder = req.user!.isAlphaFounder !== false;
    const hasPackFrames = isAlphaFounder || ownedSet.has('pass_all_access') || ownedSet.has('pack_neon_frames');
    const PACK_FRAMES = new Set(['beta_pulse', 'gold_vip', 'cyber_pink']);

    const ownsCosmeticMatch = (pred: (c: (typeof COSMETIC_CATALOG)[number]) => boolean): boolean => {
      const match = COSMETIC_CATALOG.find(pred);
      if (!match) return false;
      return ownedSet.has(match.key);
    };

    const displayName = sanitizeString(req.body?.displayName, 24);
    const avatar = sanitizeString(req.body?.avatar, 8);
    const hasAcceptFlag = typeof req.body?.acceptFriendRequests === 'boolean';
    const hasTitleField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedTitle');
    const hasFrameField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedFrame');
    const hasAvatarEffectField = Object.prototype.hasOwnProperty.call(req.body || {}, 'avatarEffect');
    const hasVinylField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedVinyl');
    const hasNameStyleField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedNameStyle');
    const hasConfettiField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedConfetti');
    const hasSfxPackField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedSfxPack');
    const hasCardSkinField = Object.prototype.hasOwnProperty.call(req.body || {}, 'equippedCardSkin');

    const nextDisplayName = displayName.length >= 2 ? displayName : req.user!.displayName;
    const nextAvatar = ALLOWED_AVATARS.includes(avatar) ? avatar : req.user!.avatar;
    const nextAcceptRequests = hasAcceptFlag
      ? req.body.acceptFriendRequests
        ? 1
        : 0
      : req.user!.acceptFriendRequests === false
        ? 0
        : 1;

    // Verify shop titles require entitlement (achievement titles remain freely equippable)
    let nextTitle = req.user!.equippedTitle ?? null;
    if (hasTitleField) {
      if (!req.body.equippedTitle) {
        nextTitle = null;
      } else {
        const candTitle = sanitizeString(req.body.equippedTitle, 38) || null;
        const shopTitleItem = COSMETIC_CATALOG.find((c) => c.type === 'title' && c.titleLabel === candTitle);
        if (!shopTitleItem || ownedSet.has(shopTitleItem.key)) {
          nextTitle = candTitle;
        }
      }
    }

    let nextFrame = req.user!.equippedFrame ?? null;
    if (hasFrameField) {
      if (!req.body.equippedFrame) {
        nextFrame = null;
      } else {
        const candidate = sanitizeString(req.body.equippedFrame, 32);
        if (ALLOWED_FRAMES_SET.has(candidate)) {
          const allowed =
            (candidate === 'alpha_neon' && isAlphaFounder) ||
            (PACK_FRAMES.has(candidate) && hasPackFrames) ||
            ownsCosmeticMatch((c) => c.type === 'frame' && c.frameId === candidate);
          if (allowed) {
            nextFrame = candidate;
          }
        }
      }
    }

    let nextAvatarEffect = req.user!.avatarEffect ?? null;
    if (hasAvatarEffectField) {
      if (!req.body.avatarEffect) {
        nextAvatarEffect = null;
      } else {
        const candEff = sanitizeString(req.body.avatarEffect, 24);
        if (
          ALLOWED_AVATAR_EFFECTS.has(candEff) &&
          ownsCosmeticMatch((c) => c.type === 'avatar' && c.avatarEffect === candEff && c.avatarChar === nextAvatar)
        ) {
          nextAvatarEffect = candEff;
        }
      }
    }

    let nextVinyl = req.user!.equippedVinyl ?? null;
    if (hasVinylField) {
      if (!req.body.equippedVinyl) {
        nextVinyl = null;
      } else {
        const candVinyl = sanitizeString(req.body.equippedVinyl, 24);
        if (
          ALLOWED_VINYLS_SET.has(candVinyl) &&
          ownsCosmeticMatch((c) => c.type === 'vinyl' && c.vinylId === candVinyl)
        ) {
          nextVinyl = candVinyl;
        }
      }
    }

    let nextNameStyle = req.user!.equippedNameStyle ?? null;
    if (hasNameStyleField) {
      if (!req.body.equippedNameStyle) {
        nextNameStyle = null;
      } else {
        const candStyle = sanitizeString(req.body.equippedNameStyle, 24);
        if (
          ALLOWED_NAME_STYLES_SET.has(candStyle) &&
          ownsCosmeticMatch((c) => c.type === 'name_style' && c.nameStyleId === candStyle)
        ) {
          nextNameStyle = candStyle;
        }
      }
    }

    let nextConfetti = req.user!.equippedConfetti ?? null;
    if (hasConfettiField) {
      if (!req.body.equippedConfetti) {
        nextConfetti = null;
      } else {
        const candConf = sanitizeString(req.body.equippedConfetti, 24);
        if (
          ALLOWED_CONFETTI_SET.has(candConf) &&
          ownsCosmeticMatch((c) => c.type === 'confetti' && c.confettiId === candConf)
        ) {
          nextConfetti = candConf;
        }
      }
    }

    let nextSfxPack = req.user!.equippedSfxPack ?? null;
    if (hasSfxPackField) {
      if (!req.body.equippedSfxPack) {
        nextSfxPack = null;
      } else {
        const candSfx = sanitizeString(req.body.equippedSfxPack, 24);
        if (
          ALLOWED_SFX_PACKS_SET.has(candSfx) &&
          ownsCosmeticMatch((c) => c.type === 'sfx_pack' && c.sfxPackId === candSfx)
        ) {
          nextSfxPack = candSfx;
        }
      }
    }

    let nextCardSkin = req.user!.equippedCardSkin ?? null;
    if (hasCardSkinField) {
      if (!req.body.equippedCardSkin) {
        nextCardSkin = null;
      } else {
        const candCard = sanitizeString(req.body.equippedCardSkin, 24);
        if (
          ALLOWED_CARD_SKINS_SET.has(candCard) &&
          ownsCosmeticMatch((c) => c.type === 'card_skin' && c.cardSkinId === candCard)
        ) {
          nextCardSkin = candCard;
        }
      }
    }

    await pool.query(
      'UPDATE users SET display_name = ?, avatar = ?, accept_friend_requests = ?, equipped_title = ?, equipped_frame = ?, equipped_vinyl = ?, equipped_name_style = ?, equipped_confetti = ?, equipped_sfx_pack = ?, equipped_card_skin = ?, avatar_effect = ? WHERE id = ?',
      [
        nextDisplayName,
        nextAvatar,
        nextAcceptRequests,
        nextTitle,
        nextFrame,
        nextVinyl,
        nextNameStyle,
        nextConfetti,
        nextSfxPack,
        nextCardSkin,
        nextAvatarEffect,
        userId,
      ]
    );

    const [[updated]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
    const mapped = mapUserRow(updated, true);
    mapped.entitlements = await getUserEntitlements(userId);
    return res.json({
      success: true,
      user: mapped,
    });
  } catch (err: any) {
    console.error('[auth/profile error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo actualizar el perfil.' });
  }
});

// POST /api/auth/change-password
authRouter.post('/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const rateKey = `pwd:${userId}`;
    const rateCheck = checkLoginRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiados intentos. Espera ${rateCheck.retryAfterSeconds} segundos.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (currentPassword.length < 6 || currentPassword.length > 72) {
      recordLoginFailure(rateKey);
      return res.status(401).json({ success: false, error: 'La contraseña actual es incorrecta.' });
    }
    if (newPassword.length < 6 || newPassword.length > 72) {
      return res.status(400).json({
        success: false,
        error: 'La nueva contraseña debe tener entre 6 y 72 caracteres.',
      });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        error: 'La nueva contraseña debe ser diferente a la actual.',
      });
    }

    const [rows]: any = await pool.query('SELECT id, password_hash, password_salt FROM users WHERE id = ? LIMIT 1', [
      userId,
    ]);
    const userRow = rows[0];
    const isValid = verifyPasswordTimingSafe(currentPassword, userRow?.password_hash, userRow?.password_salt);

    if (!userRow || !isValid) {
      const failure = recordLoginFailure(rateKey);
      if (failure.locked) {
        return res.status(429).json({
          success: false,
          error: `Demasiados intentos fallidos. Espera ${failure.retryAfterSeconds} segundos.`,
          retryAfterSeconds: failure.retryAfterSeconds,
        });
      }
      return res.status(401).json({ success: false, error: 'La contraseña actual es incorrecta.' });
    }

    clearLoginFailures(rateKey);
    const { hash, salt } = hashPassword(newPassword);
    await pool.query('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, userId]);

    // Revoke all other sessions on other devices for security, keeping current session alive
    if (req.sessionJti) {
      await pool.query('UPDATE user_sessions SET revoked = 1 WHERE user_id = ? AND jti != ?', [
        userId,
        req.sessionJti,
      ]);
    }

    return res.json({ success: true, message: 'Contraseña actualizada correctamente.' });
  } catch (err: any) {
    console.error('[auth/change-password error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cambiar la contraseña.' });
  }
});

const RESET_CODE_EXPIRES_MINUTES = 15;
const RESET_CODE_MAX_ATTEMPTS = 5;
const RESET_RESEND_COOLDOWN_SECONDS = 60;
const GENERIC_FORGOT_MESSAGE =
  'Si existe una cuenta asociada a ese usuario o correo, enviamos un código de 6 dígitos a su correo electrónico.';

// POST /api/auth/forgot-password
authRouter.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    if (process.env.NODE_ENV === 'production' && !isEmailProviderConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'El servicio de correo aún no está configurado en el servidor. Intenta más tarde.',
      });
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const identifier = sanitizeString(req.body?.identifier, 120).toLowerCase();

    if (identifier.length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Ingresa tu nombre de usuario o correo electrónico.',
      });
    }

    // Rate limit per IP (max 6 reset emails / 10 min)
    const ipLimit = checkAndRecordActionLimit(`forgot-ip:${ip}`, 6, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiadas solicitudes. Espera ${ipLimit.retryAfterSeconds} segundos antes de volver a intentar.`,
        retryAfterSeconds: ipLimit.retryAfterSeconds,
      });
    }

    // Uniform per-identifier cooldown (applied before DB lookup to prevent account enumeration)
    const idLimit = checkAndRecordActionLimit(
      `forgot-id:${identifier}`,
      5,
      30 * 60 * 1000,
      RESET_RESEND_COOLDOWN_SECONDS * 1000
    );
    if (!idLimit.allowed) {
      return res.status(429).json({
        success: false,
        error: `Ya enviamos un código recientemente. Espera ${idLimit.retryAfterSeconds} segundos para solicitar otro.`,
        retryAfterSeconds: idLimit.retryAfterSeconds,
      });
    }

    const [rows]: any = await pool.query(
      'SELECT id, email, display_name FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [identifier, identifier]
    );
    const userRow = rows[0];

    if (!userRow) {
      // Constant-work dummy hash so response timing is closer to existing-user path
      hashResetCode(0, generateResetCode());
      return res.json({
        success: true,
        message: GENERIC_FORGOT_MESSAGE,
        cooldownSeconds: RESET_RESEND_COOLDOWN_SECONDS,
      });
    }

    // Invalidate any previous unused codes for this user
    await pool.query('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0', [userRow.id]);

    const code = generateResetCode();
    const codeHash = hashResetCode(userRow.id, code);

    const [insertRes]: any = await pool.query(
      `INSERT INTO password_reset_tokens (user_id, code_hash, expires_at, attempts, used)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0, 0)`,
      [userRow.id, codeHash, RESET_CODE_EXPIRES_MINUTES]
    );

    const emailResult = await sendPasswordResetEmail({
      to: userRow.email,
      displayName: userRow.display_name || 'jugador',
      code,
      expiresMinutes: RESET_CODE_EXPIRES_MINUTES,
    });

    if (!emailResult.sent) {
      await pool.query('UPDATE password_reset_tokens SET used = 1 WHERE id = ?', [insertRes.insertId]);
      return res.status(502).json({
        success: false,
        error: 'No se pudo enviar el correo de recuperación en este momento. Intenta de nuevo más tarde.',
      });
    }

    return res.json({
      success: true,
      message: GENERIC_FORGOT_MESSAGE,
      cooldownSeconds: RESET_RESEND_COOLDOWN_SECONDS,
    });
  } catch (err: any) {
    console.error('[auth/forgot-password error]:', err.message);
    return res.status(500).json({
      success: false,
      error: 'No se pudo procesar la solicitud. Intenta de nuevo.',
    });
  }
});

// POST /api/auth/reset-password
authRouter.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const identifier = sanitizeString(req.body?.identifier, 120).toLowerCase();
    const code = sanitizeString(req.body?.code, 20).replace(/[\s-]/g, '');
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const rateKey = `reset:${ip}:${identifier || 'anon'}`;

    const rateCheck = checkLoginRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiados intentos fallidos. Espera ${rateCheck.retryAfterSeconds} segundos.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    if (identifier.length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Ingresa tu usuario o correo electrónico.',
      });
    }

    if (!/^\d{6}$/.test(code)) {
      recordLoginFailure(rateKey);
      return res.status(400).json({
        success: false,
        error: 'El código de verificación debe tener exactamente 6 dígitos.',
      });
    }

    if (newPassword.length < 6 || newPassword.length > 72) {
      return res.status(400).json({
        success: false,
        error: 'La nueva contraseña debe tener entre 6 y 72 caracteres.',
      });
    }

    const [users]: any = await pool.query(
      'SELECT id FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [identifier, identifier]
    );
    const userRow = users[0];

    let tokenRow: any = null;
    if (userRow) {
      const [tokens]: any = await pool.query(
        `SELECT id, code_hash, attempts
         FROM password_reset_tokens
         WHERE user_id = ? AND used = 0 AND expires_at > NOW()
         ORDER BY id DESC
         LIMIT 1`,
        [userRow.id]
      );
      tokenRow = tokens[0] || null;
    }

    const isCodeValid = verifyResetCodeTimingSafe(userRow?.id || 0, code, tokenRow?.code_hash);

    if (!userRow || !tokenRow || !isCodeValid) {
      if (tokenRow) {
        const nextAttempts = Number(tokenRow.attempts || 0) + 1;
        const invalidate = nextAttempts >= RESET_CODE_MAX_ATTEMPTS ? 1 : 0;
        await pool.query('UPDATE password_reset_tokens SET attempts = ?, used = ? WHERE id = ?', [
          nextAttempts,
          invalidate,
          tokenRow.id,
        ]);
      }

      const failure = recordLoginFailure(rateKey);
      if (failure.locked) {
        return res.status(429).json({
          success: false,
          error: `Demasiados intentos fallidos. Espera ${failure.retryAfterSeconds} segundos.`,
          retryAfterSeconds: failure.retryAfterSeconds,
        });
      }

      return res.status(400).json({
        success: false,
        error: 'El código es incorrecto o ha expirado. Verifica el correo o solicita uno nuevo.',
      });
    }

    const { hash, salt } = hashPassword(newPassword);
    await pool.query('UPDATE users SET password_hash = ?, password_salt = ?, has_password = 1 WHERE id = ?', [
      hash,
      salt,
      userRow.id,
    ]);

    // Invalidate all reset tokens and revoke all existing sessions for security
    await pool.query('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0', [userRow.id]);
    await pool.query('UPDATE user_sessions SET revoked = 1 WHERE user_id = ?', [userRow.id]);

    clearLoginFailures(rateKey);
    clearLoginFailures(`login:${ip}:${identifier}`);

    return res.json({
      success: true,
      message: 'Contraseña restablecida con éxito. Ya puedes iniciar sesión con tu nueva contraseña.',
    });
  } catch (err: any) {
    console.error('[auth/reset-password error]:', err.message);
    return res.status(500).json({
      success: false,
      error: 'No se pudo restablecer la contraseña. Intenta de nuevo.',
    });
  }
});

// POST /api/auth/push-token — Register device push token (FCM/APNs) for offline invites & updates
authRouter.post('/push-token', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const rawPlatform = typeof req.body?.platform === 'string' ? req.body.platform.toLowerCase() : 'android';
    const platform: 'android' | 'ios' | 'web' =
      rawPlatform === 'ios' ? 'ios' : rawPlatform === 'web' ? 'web' : 'android';
    const appVersion = sanitizeString(req.body?.appVersion || req.headers['x-app-version'], 20);

    if (!token || token.length < 20 || token.length > 255) {
      return res.status(400).json({ success: false, error: 'Token de notificación inválido.' });
    }

    await registerPushToken(req.user!.id, token, platform, appVersion || null);
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[auth/push-token error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo registrar el token push.' });
  }
});

// DELETE /api/auth/push-token — Unregister device push token on logout
authRouter.delete('/push-token', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (token) {
      await unregisterPushToken(req.user!.id, token);
    }
    return res.json({ success: true });
  } catch {
    return res.json({ success: true });
  }
});

// POST /api/auth/logout
authRouter.post('/logout', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.sessionJti) {
      await pool.query('UPDATE user_sessions SET revoked = 1 WHERE jti = ?', [req.sessionJti]);
    }
    return res.json({ success: true });
  } catch {
    return res.json({ success: true });
  }
});

// DELETE /api/auth/account — Permanent self-service account deletion (Required by Google Play & Apple App Store)
authRouter.delete('/account', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const rateKey = `delete:${userId}`;
    const rateCheck = checkLoginRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Demasiados intentos. Espera ${rateCheck.retryAfterSeconds} segundos.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const [rows]: any = await pool.query(
      'SELECT id, password_hash, password_salt, has_password FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const userRow = rows[0];
    if (!userRow) {
      return res.status(404).json({ success: false, error: 'Cuenta no encontrada.' });
    }

    const requiresPassword = userRow.has_password !== 0;

    if (requiresPassword) {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 6 || password.length > 72) {
        recordLoginFailure(rateKey);
        return res.status(401).json({
          success: false,
          error: 'Contraseña incorrecta. Ingresa tu contraseña actual para confirmar.',
        });
      }

      const isValid = verifyPasswordTimingSafe(password, userRow?.password_hash, userRow?.password_salt);
      if (!isValid) {
        const failure = recordLoginFailure(rateKey);
        if (failure.locked) {
          return res.status(429).json({
            success: false,
            error: `Demasiados intentos fallidos. Espera ${failure.retryAfterSeconds} segundos.`,
            retryAfterSeconds: failure.retryAfterSeconds,
          });
        }
        return res.status(401).json({
          success: false,
          error: 'Contraseña incorrecta. Ingresa tu contraseña actual para confirmar.',
        });
      }
    } else {
      const confirmText = sanitizeString(req.body?.confirmText, 24).toUpperCase();
      if (confirmText !== 'ELIMINAR') {
        return res.status(400).json({
          success: false,
          error: 'Escribe ELIMINAR para confirmar el borrado permanente de tu cuenta.',
        });
      }
    }

    clearLoginFailures(rateKey);

    // Deleting user cascades cleanly to user_sessions, friendships, and match_invites
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);

    return res.json({
      success: true,
      message: 'Tu cuenta y todos tus datos asociados han sido eliminados permanentemente.',
    });
  } catch (err: any) {
    console.error('[auth/delete-account error]:', err.message);
    return res.status(500).json({
      success: false,
      error: 'No se pudo eliminar la cuenta en este momento. Intenta de nuevo.',
    });
  }
});

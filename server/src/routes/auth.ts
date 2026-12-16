import { Router, Request, Response } from 'express';
import { pool } from '../config/db.js';
import {
  AuthenticatedRequest,
  checkLoginRateLimit,
  clearLoginFailures,
  createUserSession,
  generateTagCode,
  hashPassword,
  isValidEmail,
  isValidUsername,
  mapUserRow,
  recordLoginFailure,
  requireAuth,
  sanitizeString,
  verifyPasswordTimingSafe,
} from '../services/authService.js';

export const authRouter = Router();

const ALLOWED_AVATARS = ['🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥', '🎺', '🎻', '🪩', '⚡', '👑', '🌟', '🚀', '🦄'];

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

    const [insertRes]: any = await pool.query(
      `INSERT INTO users (username, email, tag_code, display_name, avatar, password_hash, password_salt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [username, email, tagCode, displayName, avatar, hash, salt]
    );

    const userId = insertRes.insertId;
    const token = await createUserSession(userId);
    const [[userRow]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);

    clearLoginFailures(`reg:${ip}`);
    return res.status(201).json({
      success: true,
      token,
      user: mapUserRow(userRow, true),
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

// GET /api/auth/me
authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  return res.json({
    success: true,
    user: req.user,
  });
});

// PATCH /api/auth/profile
authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const displayName = sanitizeString(req.body?.displayName, 24);
    const avatar = sanitizeString(req.body?.avatar, 8);

    const nextDisplayName = displayName.length >= 2 ? displayName : req.user!.displayName;
    const nextAvatar = ALLOWED_AVATARS.includes(avatar) ? avatar : req.user!.avatar;

    await pool.query('UPDATE users SET display_name = ?, avatar = ? WHERE id = ?', [
      nextDisplayName,
      nextAvatar,
      userId,
    ]);

    const [[updated]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
    return res.json({
      success: true,
      user: mapUserRow(updated, true),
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

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 72) {
      recordLoginFailure(rateKey);
      return res.status(401).json({
        success: false,
        error: 'Contraseña incorrecta. Ingresa tu contraseña actual para confirmar.',
      });
    }

    const [rows]: any = await pool.query('SELECT id, password_hash, password_salt FROM users WHERE id = ? LIMIT 1', [
      userId,
    ]);
    const userRow = rows[0];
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
      return res.status(401).json({
        success: false,
        error: 'Contraseña incorrecta. Ingresa tu contraseña actual para confirmar.',
      });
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

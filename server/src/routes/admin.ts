import { Router, Response, NextFunction } from 'express';
import { pool } from '../config/db.js';
import {
  AuthenticatedRequest,
  isAdminEmail,
  requireAuth,
  sanitizeString,
} from '../services/authService.js';
import { isPushConfigured, sendPushToAllUsers } from '../services/pushService.js';
import { getLatestAppVersion } from '../config/version.js';

export const adminRouter = Router();

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || !isAdminEmail(req.user.email)) {
    return res.status(403).json({ success: false, error: 'Acceso restringido a administradores.' });
  }
  return next();
}

adminRouter.use(requireAuth, requireAdmin);

// GET /api/admin/overview — Live metrics, recent users, alpha testers, and song reports
adminRouter.get('/overview', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [[userStats]]: any = await pool.query(`
      SELECT
        COUNT(*) AS totalUsers,
        SUM(CASE WHEN last_connection >= DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 1 ELSE 0 END) AS active24h,
        SUM(CASE WHEN last_connection >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS active7d
      FROM users
    `);

    const [[songStats]]: any = await pool.query(
      'SELECT COUNT(*) AS activeSongs FROM songs WHERE is_active = TRUE'
    );

    const [[dailyStats]]: any = await pool.query(
      'SELECT COUNT(*) AS totalDailyRuns FROM daily_challenge_results'
    );

    const [[pushStats]]: any = await pool.query(
      'SELECT COUNT(*) AS pushDevices FROM user_push_tokens'
    );

    const [recentUsers]: any = await pool.query(`
      SELECT id, username, tag_code, display_name, email, avatar, level, xp, games_played, games_won,
             solo_best_score, last_connection, created_at
      FROM users
      ORDER BY COALESCE(last_connection, created_at) DESC
      LIMIT 40
    `);

    const [betaTesters]: any = await pool.query(`
      SELECT id, email, name, user_id, created_at
      FROM beta_testers
      ORDER BY created_at DESC
      LIMIT 200
    `);

    const [songReports]: any = await pool.query(`
      SELECT r.id, r.song_id, r.reason, r.note, r.created_at,
             s.title, s.artist, s.release_year,
             u.username AS reporter_username
      FROM song_reports r
      INNER JOIN songs s ON s.id = r.song_id
      LEFT JOIN users u ON u.id = r.user_id
      ORDER BY r.created_at DESC
      LIMIT 100
    `);

    return res.json({
      success: true,
      stats: {
        totalUsers: Number(userStats?.totalUsers || 0),
        active24h: Number(userStats?.active24h || 0),
        active7d: Number(userStats?.active7d || 0),
        activeSongs: Number(songStats?.activeSongs || 0),
        totalDailyRuns: Number(dailyStats?.totalDailyRuns || 0),
        totalBetaTesters: betaTesters.length,
        pendingReports: songReports.length,
        pushDevices: Number(pushStats?.pushDevices || 0),
        pushConfigured: isPushConfigured(),
        latestAppVersion: getLatestAppVersion(),
      },
      recentUsers,
      betaTesters,
      songReports,
    });
  } catch (err: any) {
    console.error('[admin/overview error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error cargando panel admin.' });
  }
});

// PATCH /api/admin/songs/:id — Quick fix release_year, title, artist, or deactivate broken song
adminRouter.patch('/songs/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const songId = Number(req.params.id);
    if (!Number.isInteger(songId) || songId <= 0) {
      return res.status(400).json({ success: false, error: 'Canción inválida.' });
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (req.body?.release_year !== undefined) {
      const year = Number(req.body.release_year);
      if (!Number.isInteger(year) || year < 1940 || year > 2030) {
        return res.status(400).json({ success: false, error: 'Año inválido (1940–2030).' });
      }
      updates.push('release_year = ?');
      params.push(year);
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      updates.push('title = ?');
      params.push(sanitizeString(req.body.title, 200));
    }

    if (typeof req.body?.artist === 'string' && req.body.artist.trim()) {
      updates.push('artist = ?');
      params.push(sanitizeString(req.body.artist, 200));
    }

    if (typeof req.body?.is_active === 'boolean') {
      updates.push('is_active = ?');
      params.push(req.body.is_active ? 1 : 0);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'Sin cambios para aplicar.' });
    }

    params.push(songId);
    await pool.query(`UPDATE songs SET ${updates.join(', ')} WHERE id = ?`, params);

    // Optionally clear associated reports once fixed
    if (req.body?.clearReports !== false) {
      await pool.query('DELETE FROM song_reports WHERE song_id = ?', [songId]);
    }

    return res.json({ success: true, message: 'Canción actualizada correctamente.' });
  } catch (err: any) {
    console.error('[admin/songs patch error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo actualizar la canción.' });
  }
});

// DELETE /api/admin/reports/:id — Dismiss/resolve a song report
adminRouter.delete('/reports/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      return res.status(400).json({ success: false, error: 'Reporte inválido.' });
    }
    await pool.query('DELETE FROM song_reports WHERE id = ?', [reportId]);
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[admin/reports delete error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo eliminar el reporte.' });
  }
});

// DELETE /api/admin/users/:id — Safely remove test/bot accounts (never allows deleting an admin)
adminRouter.delete('/users/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.user!.id) {
      return res.status(400).json({ success: false, error: 'Usuario inválido.' });
    }
    const [[row]]: any = await pool.query('SELECT id, email FROM users WHERE id = ? LIMIT 1', [targetId]);
    if (!row) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado.' });
    }
    if (isAdminEmail(row.email)) {
      return res.status(403).json({ success: false, error: 'No se puede eliminar una cuenta de administrador.' });
    }
    await pool.query('DELETE FROM users WHERE id = ?', [targetId]);
    return res.json({ success: true, message: 'Usuario eliminado correctamente.' });
  } catch (err: any) {
    console.error('[admin/users delete error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo eliminar el usuario.' });
  }
});

// POST /api/admin/notify-update — Send push notification to users about a new app release
adminRouter.post('/notify-update', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const version = sanitizeString(req.body?.version, 20) || getLatestAppVersion();
    const customBody = sanitizeString(req.body?.message, 160);
    const excludeCurrent = req.body?.excludeUpdated !== false;

    const result = await sendPushToAllUsers({
      title: `🚀 ¡EraSpin v${version} disponible!`,
      body:
        customBody ||
        'Toca aquí para descargar la nueva versión directo dentro de la app.',
      channelId: 'eraspin_updates',
      onlyNative: true,
      excludeVersion: excludeCurrent ? version : null,
      data: {
        type: 'app_update',
        version,
      },
    });

    if (!result.configured) {
      return res.status(503).json({
        success: false,
        error:
          'Firebase Push aún no está configurado en Railway (falta FIREBASE_SERVICE_ACCOUNT_JSON).',
      });
    }

    return res.json({
      success: true,
      ...result,
      message:
        result.totalTokens === 0
          ? 'No hay dispositivos pendientes por actualizar con notificaciones activas.'
          : `Notificación enviada a ${result.sent} de ${result.totalTokens} dispositivo(s).`,
    });
  } catch (err: any) {
    console.error('[admin/notify-update error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error enviando notificación push.' });
  }
});

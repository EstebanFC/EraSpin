import { Router, Response, NextFunction } from 'express';
import { pool } from '../config/db.js';
import {
  AuthenticatedRequest,
  isAdminEmail,
  requireAuth,
  sanitizeString,
} from '../services/authService.js';
import { isPushConfigured, sendUpdatePushToOutdatedUsers } from '../services/pushService.js';
import {
  cancelScheduledPushJob,
  getPendingScheduledPushes,
  getQuietHoursSummary,
  scheduleUpdatePushJob,
} from '../services/pushScheduler.js';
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
    const pendingScheduledPushes = await getPendingScheduledPushes();
    const quietHours = getQuietHoursSummary();

    const [recentUsers]: any = await pool.query(`
      SELECT u.id, u.username, u.tag_code, u.display_name, u.email, u.avatar, u.level, u.xp,
             u.games_played, u.games_won, u.solo_best_score, u.last_connection, u.created_at,
             u.is_test_account,
             COALESCE(pt.native_platform, u.last_platform) AS platform,
             COALESCE(pt.native_app_version, u.last_app_version) AS app_version,
             IF(pt.push_count > 0, 1, 0) AS has_push,
             IF(pt.native_platform IS NOT NULL OR u.last_platform IN ('android', 'ios'), 1, 0) AS has_mobile_app
      FROM users u
      LEFT JOIN (
        SELECT user_id,
               COUNT(*) AS push_count,
               MAX(CASE WHEN platform IN ('android', 'ios') THEN platform ELSE NULL END) AS native_platform,
               MAX(CASE WHEN platform IN ('android', 'ios') THEN app_version ELSE NULL END) AS native_app_version
        FROM user_push_tokens
        GROUP BY user_id
      ) pt ON pt.user_id = u.id
      ORDER BY COALESCE(u.last_connection, u.created_at) DESC
      LIMIT 100
    `);

    const [[mobileAppStats]]: any = await pool.query(`
      SELECT COUNT(DISTINCT u.id) AS mobileAppUsers
      FROM users u
      LEFT JOIN user_push_tokens pt ON pt.user_id = u.id AND pt.platform IN ('android', 'ios')
      WHERE u.last_platform IN ('android', 'ios') OR pt.id IS NOT NULL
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
        mobileAppUsers: Number(mobileAppStats?.mobileAppUsers || 0),
        pushConfigured: isPushConfigured(),
        latestAppVersion: getLatestAppVersion(),
        quietHours,
      },
      pendingScheduledPushes,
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

// POST /api/admin/notify-update — Send now or schedule for 9:00 AM Mexico time during quiet hours
adminRouter.post('/notify-update', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const version = (sanitizeString(req.body?.version, 20) || getLatestAppVersion()).replace(/^v/i, '').trim();
    const customBody = sanitizeString(req.body?.message, 160);
    const respectQuietHours = req.body?.respectQuietHours !== false;
    const forceSchedule = Boolean(req.body?.scheduleForMorning);
    const forceResend = Boolean(req.body?.forceResend);

    if (!isPushConfigured()) {
      return res.status(503).json({
        success: false,
        error:
          'Firebase Push aún no está configurado en Railway (falta FIREBASE_SERVICE_ACCOUNT_BASE64).',
      });
    }

    const qh = getQuietHoursSummary();
    if (forceSchedule || (respectQuietHours && qh.isQuietHoursNow)) {
      const jobId = await scheduleUpdatePushJob({
        targetVersion: version,
        customMessage: customBody || null,
        createdByUserId: req.user!.id,
      });
      return res.status(202).json({
        success: true,
        scheduled: true,
        jobId,
        message: `⏰ Programado para las ${String(qh.activeStartHour).padStart(2, '0')}:00 AM (hora México) para no despertar a nadie. Solo llegará a quienes sigan sin actualizar a v${version}.`,
      });
    }

    const result = await sendUpdatePushToOutdatedUsers({
      targetVersion: version,
      customMessage: customBody || null,
      forceResend,
    });

    return res.json({
      success: true,
      scheduled: false,
      ...result,
      message:
        result.totalTokens === 0
          ? `Todos los dispositivos registrados ya tienen v${version} (o ya fueron notificados).`
          : `🚀 Notificación enviada a ${result.sent} de ${result.totalTokens} dispositivo(s) desactualizado(s).`,
    });
  } catch (err: any) {
    console.error('[admin/notify-update error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error enviando notificación push.' });
  }
});

// DELETE /api/admin/notify-update/:id — Cancel a pending scheduled update push
adminRouter.delete('/notify-update/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ success: false, error: 'ID inválido.' });
    }
    const ok = await cancelScheduledPushJob(jobId);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Envío programado no encontrado.' });
    }
    return res.json({ success: true, message: 'Envío programado cancelado.' });
  } catch (err: any) {
    console.error('[admin/notify-update delete error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cancelar el envío.' });
  }
});

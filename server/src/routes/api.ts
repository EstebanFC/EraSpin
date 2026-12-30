import crypto from 'crypto';
import { Router, Request, Response } from 'express';
import { pool } from '../config/db.js';
import { fetchTrackFromiTunes, resolveLiveAudioPreview, isAudioUrlAlive } from '../services/itunes.js';
import { normalizeString } from '../services/gameEngine.js';
import { compareSemver, getAppVersionPayload } from '../config/version.js';
import {
  AuthenticatedRequest,
  checkAndRecordActionLimit,
  isValidEmail,
  mapUserRow,
  requireAuth,
  sanitizeString,
  verifyActiveSession,
} from '../services/authService.js';
import { sendBetaTesterAlertEmail } from '../services/emailService.js';
import { incrementMissionMetrics } from '../services/missionTracker.js';

export const apiRouter = Router();

// Public App Version endpoint (used by Mobile APK, TV APK, and Web PWA for Force Update)
apiRouter.get('/app-version', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const payload = getAppVersionPayload();
  const current = typeof req.query.current === 'string'
    ? req.query.current
    : typeof req.headers['x-app-version'] === 'string'
    ? req.headers['x-app-version']
    : undefined;

  const isForceUpdate = current ? compareSemver(current, payload.minSupportedVersion) < 0 : false;
  const hasOptionalUpdate =
    current ? !isForceUpdate && compareSemver(current, payload.latestVersion) < 0 : false;

  res.json({
    success: true,
    ...payload,
    isForceUpdate,
    hasOptionalUpdate,
  });
});

// (Legacy unauthenticated /debug-db and /seed endpoints removed for production security;
//  DB schema and patches are auto-applied safely on startup in config/db.ts.)

// GET all active genres
apiRouter.get('/genres', async (req: Request, res: Response) => {
  try {
    const [rows]: any = await pool.query(
      'SELECT id, name, slug, icon FROM genres WHERE is_active = TRUE ORDER BY id ASC'
    );
    res.json({ success: true, data: rows });
  } catch (err: any) {
    console.error('Error fetching genres:', err);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// GET random songs for Pass & Play or direct gameplay (supports multi-genre mix + decade filter + strict dedup!)
apiRouter.get('/songs/random', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const rawGenreIds = typeof req.query.genre_ids === 'string' ? req.query.genre_ids : '';
    const parsedGenreIds = rawGenreIds
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((n) => Number.isInteger(n) && n > 1);
    const singleGenreId = req.query.genre_id ? Number(req.query.genre_id) : null;
    const genreIds =
      parsedGenreIds.length > 0
        ? Array.from(new Set(parsedGenreIds))
        : singleGenreId && singleGenreId !== 1
          ? [singleGenreId]
          : [];

    const minYear = req.query.min_year ? Number(req.query.min_year) : null;
    const maxYear = req.query.max_year ? Number(req.query.max_year) : null;
    const validMinYear = minYear && minYear >= 1950 && minYear <= 2030 ? minYear : null;
    const validMaxYear = maxYear && maxYear >= 1950 && maxYear <= 2030 ? maxYear : null;

    const limit = Math.min(Number(req.query.limit) || 60, 200);

    const buildQuery = (useGenres: boolean, useYears: boolean) => {
      let query = `
        SELECT DISTINCT s.id, s.title, s.artist, s.release_year, s.api_provider, s.external_track_id, s.preview_url, s.cover_url, s.difficulty
        FROM songs s
      `;
      const params: any[] = [];
      const where: string[] = ["s.is_active = TRUE", "s.preview_url IS NOT NULL", "s.preview_url != ''"];

      if (useGenres && genreIds.length > 0) {
        query += ' INNER JOIN song_genres sg ON s.id = sg.song_id ';
        where.push(`sg.genre_id IN (${genreIds.map(() => '?').join(',')})`);
        params.push(...genreIds);
      }

      if (useYears && validMinYear) {
        where.push('s.release_year >= ?');
        params.push(validMinYear);
      }
      if (useYears && validMaxYear) {
        where.push('s.release_year <= ?');
        params.push(validMaxYear);
      }

      query += ` WHERE ${where.join(' AND ')}`;
      return { query, params };
    };

    let q1 = buildQuery(true, true);
    let [allSongs]: any = await pool.query(q1.query, q1.params);

    // Graceful fallback if combined genre + decade filter is too narrow (< 12 songs)
    if (allSongs.length < 12 && (validMinYear || validMaxYear) && genreIds.length > 0) {
      const q2 = buildQuery(true, false);
      [allSongs] = await pool.query(q2.query, q2.params);
    }
    if (allSongs.length < 12 && (validMinYear || validMaxYear)) {
      const q3 = buildQuery(false, true);
      [allSongs] = await pool.query(q3.query, q3.params);
    }
    if (allSongs.length < 8) {
      const q4 = buildQuery(false, false);
      [allSongs] = await pool.query(q4.query, q4.params);
    }

    // Fisher-Yates shuffle across the ENTIRE category before picking
    for (let i = allSongs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = allSongs[i];
      allSongs[i] = allSongs[j];
      allSongs[j] = temp;
    }

    // Strict deduplication by normalized (title, artist) so the same song NEVER repeats in a deck
    const seenKeys = new Set<string>();
    const uniqueSongs: any[] = [];
    for (const song of allSongs) {
      const key = `${normalizeString(song.title)}|${normalizeString(song.artist)}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        uniqueSongs.push(song);
        if (uniqueSongs.length >= limit) break;
      }
    }

    // Resolve missing cover/preview only if needed (fast response, client auto-heals expired CDN URLs on play)
    const resolvedSongs = await Promise.all(
      uniqueSongs.map(async (song: any, idx: number) => {
        const shouldCheckLive = idx < 15 || !song.preview_url || !song.cover_url;
        if (!shouldCheckLive) return song;
        const isAlive = song.preview_url ? await isAudioUrlAlive(song.preview_url) : false;
        if (!isAlive || !song.preview_url || !song.cover_url) {
          const fresh = await fetchTrackFromiTunes(song.external_track_id, song.title, song.artist);
          if (fresh) {
            song.preview_url = fresh.previewUrl || song.preview_url;
            song.cover_url = fresh.artworkUrl600 || fresh.artworkUrl100 || song.cover_url;
            pool.query('UPDATE songs SET preview_url = ?, cover_url = ? WHERE id = ?', [
              song.preview_url,
              song.cover_url,
              song.id,
            ]).catch(() => {});
          }
        }
        return song;
      })
    );

    res.json({ success: true, data: resolvedSongs });
  } catch (err: any) {
    console.error('Error fetching random songs:', err);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// GET room info by code
apiRouter.get('/rooms/:code', async (req: Request, res: Response) => {
  try {
    const code = String(req.params.code).toUpperCase();
    const [rooms]: any = await pool.query(
      'SELECT * FROM rooms WHERE code = ?',
      [code]
    );

    if (rooms.length === 0) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    const room = rooms[0];
    const [players]: any = await pool.query(
      'SELECT id, nickname, avatar, is_host, lives, score, is_eliminated, timeline FROM room_players WHERE room_id = ?',
      [room.id]
    );

    res.json({
      success: true,
      data: {
        room,
        players: players.map((p: any) => ({
          ...p,
          timeline: typeof p.timeline === 'string' ? JSON.parse(p.timeline) : p.timeline
        }))
      }
    });
  } catch (err: any) {
    console.error('Error fetching room:', err);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// GET /api/songs/resolve-preview: On-demand live preview resolver for expired CDN links (rate-limited & anti-poisoning)
apiRouter.get('/songs/resolve-preview', async (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const rate = checkAndRecordActionLimit(`resolve-preview:${ip}`, 40, 5 * 60 * 1000);
  if (!rate.allowed) {
    return res.status(429).json({ success: false, error: 'Demasiadas peticiones de audio.' });
  }

  let title = sanitizeString(req.query.title, 140);
  let artist = sanitizeString(req.query.artist, 140);
  const id = req.query.id ? Number(req.query.id) : undefined;

  try {
    // Anti-poisoning: if a DB song id is supplied, always resolve using the canonical title/artist from DB!
    let verifiedSongId: number | undefined;
    if (id && Number.isInteger(id) && id > 0) {
      const [[row]]: any = await pool.query(
        'SELECT id, title, artist FROM songs WHERE id = ? AND is_active = TRUE LIMIT 1',
        [id]
      );
      if (row) {
        verifiedSongId = row.id;
        title = String(row.title);
        artist = String(row.artist);
      }
    }

    if (!title || !artist) {
      return res.status(400).json({ success: false, error: 'Title and artist are required' });
    }

    const live = await resolveLiveAudioPreview(title, artist);
    if (live) {
      if (verifiedSongId) {
        pool
          .query('UPDATE songs SET preview_url = ? WHERE id = ?', [live.previewUrl, verifiedSongId])
          .catch(() => {});
      }
      return res.json({ success: true, data: live });
    }
    return res.status(404).json({ success: false, error: 'Live preview could not be resolved' });
  } catch (err: any) {
    console.error('Error resolving live preview:', err?.message);
    return res.status(500).json({ success: false, error: 'No se pudo resolver la vista previa.' });
  }
});

// POST /api/songs/:id/report — Allow testers & players to report broken previews or inaccurate years
const ALLOWED_REPORT_REASONS = new Set(['wrong_year', 'no_audio', 'wrong_info', 'other']);

apiRouter.post('/songs/:id/report', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkAndRecordActionLimit(`song-report:${ip}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        error: 'Has enviado varios reportes recientes. Intenta en unos minutos.',
      });
    }

    const songId = Number(req.params.id);
    if (!Number.isInteger(songId) || songId <= 0) {
      return res.status(400).json({ success: false, error: 'Canción inválida.' });
    }

    const reason = sanitizeString(req.body?.reason, 40);
    if (!ALLOWED_REPORT_REASONS.has(reason)) {
      return res.status(400).json({ success: false, error: 'Motivo de reporte inválido.' });
    }

    const note = sanitizeString(req.body?.note, 240) || null;

    let userId: number | null = null;
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user?.id) userId = verified.user.id;
    }

    await pool.query(
      'INSERT INTO song_reports (song_id, user_id, reason, note) VALUES (?, ?, ?, ?)',
      [songId, userId, reason, note]
    );

    return res.status(201).json({
      success: true,
      message: '¡Gracias! Revisaremos esta canción pronto.',
    });
  } catch (err: any) {
    console.error('[songs/report error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo guardar el reporte.' });
  }
});

// --- Daily Challenge ("EraSpin Diario" — strictly for authenticated accounts) ---
const DAILY_EPOCH_UTC = Date.UTC(2026, 11, 27); // #1 starts 2026-12-27

function getTodayDateKey(): string {
  // Align midnight to UTC-6 (Mexico / LatAm) so players get a fresh challenge each morning
  const shifted = new Date(Date.now() - 6 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getChallengeNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const currentUtc = Date.UTC(y, (m || 1) - 1, d || 1);
  const diffDays = Math.floor((currentUtc - DAILY_EPOCH_UTC) / (24 * 60 * 60 * 1000));
  return Math.max(1, diffDays + 1);
}

function createSeededRng(seedStr: string): () => number {
  const digest = crypto.createHash('sha256').update(seedStr).digest();
  let a = digest.readUInt32LE(0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1) + deltaDays * 24 * 60 * 60 * 1000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

async function computeDailyStreak(userId: number, todayKey: string): Promise<number> {
  const [rows]: any = await pool.query(
    `SELECT DATE_FORMAT(challenge_date, '%Y-%m-%d') AS d
     FROM daily_challenge_results
     WHERE user_id = ?
     ORDER BY challenge_date DESC
     LIMIT 60`,
    [userId]
  );
  if (!rows || rows.length === 0) return 0;

  const playedSet = new Set<string>(rows.map((r: any) => String(r.d)));
  let cursor = playedSet.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  if (!playedSet.has(cursor)) return 0;

  let streak = 0;
  while (playedSet.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

async function selectDailySongs(dateKey: string) {
  const [allSongs]: any = await pool.query(
    `SELECT id, title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty
     FROM songs
     WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''
     ORDER BY id ASC`
  );

  // Deduplicate deterministically first
  const seenKeys = new Set<string>();
  const poolSongs: any[] = [];
  for (const s of allSongs) {
    const k = `${normalizeString(s.title)}|${normalizeString(s.artist)}`;
    if (!seenKeys.has(k)) {
      seenKeys.add(k);
      poolSongs.push(s);
    }
  }

  // Deterministic Fisher-Yates shuffle for this date
  const rng = createSeededRng(`eraspin-daily-v1:${dateKey}`);
  for (let i = poolSongs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = poolSongs[i];
    poolSongs[i] = poolSongs[j];
    poolSongs[j] = tmp;
  }

  // Pick 6 songs (1 anchor + 5 rounds) preferring distinct years so gameplay feels crisp
  const picked: any[] = [];
  const usedYears = new Set<number>();
  for (const s of poolSongs) {
    if (!usedYears.has(s.release_year)) {
      usedYears.add(s.release_year);
      picked.push(s);
      if (picked.length === 6) break;
    }
  }
  for (const s of poolSongs) {
    if (picked.length === 6) break;
    if (!picked.some((p) => p.id === s.id)) picked.push(s);
  }

  // Refresh any expired iTunes previews for these 6 daily tracks
  const resolved = await Promise.all(
    picked.map(async (song: any) => {
      const alive = song.preview_url ? await isAudioUrlAlive(song.preview_url) : false;
      if (!alive || !song.preview_url || !song.cover_url) {
        const fresh = await fetchTrackFromiTunes(song.external_track_id, song.title, song.artist);
        if (fresh) {
          song.preview_url = fresh.previewUrl || song.preview_url;
          song.cover_url = fresh.artworkUrl600 || fresh.artworkUrl100 || song.cover_url;
          pool
            .query('UPDATE songs SET preview_url = ?, cover_url = ? WHERE id = ?', [
              song.preview_url,
              song.cover_url,
              song.id,
            ])
            .catch(() => {});
        }
      }
      return song;
    })
  );

  return {
    anchorSong: resolved[0] || null,
    songs: resolved.slice(1, 6),
  };
}

// GET /api/daily — Today's Daily Challenge (Authenticated users only)
apiRouter.get('/daily', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const userId = req.user!.id;
    const dateKey = getTodayDateKey();
    const challengeNumber = getChallengeNumber(dateKey);

    const [[existing]]: any = await pool.query(
      `SELECT score, total, results_json, xp_awarded, completed_at
       FROM daily_challenge_results
       WHERE user_id = ? AND challenge_date = ?
       LIMIT 1`,
      [userId, dateKey]
    );

    const dailyStreak = await computeDailyStreak(userId, dateKey);

    if (existing) {
      const parsedResults =
        typeof existing.results_json === 'string'
          ? JSON.parse(existing.results_json)
          : existing.results_json;
      return res.json({
        success: true,
        date: dateKey,
        challengeNumber,
        alreadyCompleted: true,
        dailyStreak,
        savedResult: {
          score: existing.score,
          total: existing.total,
          results: Array.isArray(parsedResults) ? parsedResults : [],
          xpAwarded: existing.xp_awarded,
          completedAt: existing.completed_at,
        },
        anchorSong: null,
        songs: [],
      });
    }

    const { anchorSong, songs } = await selectDailySongs(dateKey);
    if (!anchorSong || songs.length < 5) {
      return res.status(503).json({
        success: false,
        error: 'El Reto Diario no tiene suficientes canciones disponibles hoy.',
      });
    }

    return res.json({
      success: true,
      date: dateKey,
      challengeNumber,
      alreadyCompleted: false,
      dailyStreak,
      savedResult: null,
      anchorSong,
      songs,
    });
  } catch (err: any) {
    console.error('[daily GET error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar el Reto Diario.' });
  }
});

// GET /api/daily/status — Lightweight check so HomeScreen can lock Daily Challenge once completed today
apiRouter.get('/daily/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const dateKey = getTodayDateKey();
    const challengeNumber = getChallengeNumber(dateKey);

    const [[existing]]: any = await pool.query(
      'SELECT score, total, results_json, xp_awarded FROM daily_challenge_results WHERE user_id = ? AND challenge_date = ? LIMIT 1',
      [userId, dateKey]
    );
    const dailyStreak = await computeDailyStreak(userId, dateKey);

    const [y, m, d] = dateKey.split('-').map(Number);
    const nextResetAtMs = Date.UTC(y, (m || 1) - 1, (d || 1) + 1, 6, 0, 0);

    return res.json({
      success: true,
      date: dateKey,
      challengeNumber,
      completedToday: Boolean(existing),
      score: existing ? Number(existing.score) : null,
      total: existing ? Number(existing.total) : 5,
      results: existing
        ? typeof existing.results_json === 'string'
          ? JSON.parse(existing.results_json)
          : existing.results_json
        : null,
      dailyStreak,
      nextResetAtMs,
    });
  } catch (err: any) {
    console.error('[daily/status error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error consultando estado diario.' });
  }
});

// POST /api/daily/complete — Submit today's 5-round daily challenge result & award XP + SpinCoins
apiRouter.post('/daily/complete', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const dateKey = getTodayDateKey();
    const challengeNumber = getChallengeNumber(dateKey);
    const rawResults = Array.isArray(req.body?.results) ? req.body.results : [];

    if (rawResults.length !== 5) {
      return res.status(400).json({ success: false, error: 'Se esperan exactamente 5 resultados.' });
    }

    const cleanResults = rawResults.map((r: any) => Boolean(r));
    const score = cleanResults.filter(Boolean).length;
    const xpAwarded = 15 + score * 20 + (score === 5 ? 50 : 0);
    const coinsAwarded = 40 + (score === 5 ? 25 : 0);

    const [[existing]]: any = await pool.query(
      'SELECT score, total, results_json, xp_awarded FROM daily_challenge_results WHERE user_id = ? AND challenge_date = ? LIMIT 1',
      [userId, dateKey]
    );

    if (existing) {
      const dailyStreak = await computeDailyStreak(userId, dateKey);
      const [[userRow]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
      return res.json({
        success: true,
        alreadyCompleted: true,
        date: dateKey,
        challengeNumber,
        score: existing.score,
        total: existing.total,
        results:
          typeof existing.results_json === 'string'
            ? JSON.parse(existing.results_json)
            : existing.results_json,
        xpAwarded: existing.xp_awarded,
        dailyStreak,
        user: mapUserRow(userRow, true),
      });
    }

    const [insRes]: any = await pool.query(
      `INSERT IGNORE INTO daily_challenge_results (user_id, challenge_date, score, total, results_json, xp_awarded)
       VALUES (?, ?, ?, 5, ?, ?)`,
      [userId, dateKey, score, JSON.stringify(cleanResults), xpAwarded]
    );

    if (!insRes || insRes.affectedRows === 0) {
      const [[saved]]: any = await pool.query(
        'SELECT score, total, results_json, xp_awarded FROM daily_challenge_results WHERE user_id = ? AND challenge_date = ? LIMIT 1',
        [userId, dateKey]
      );
      const dailyStreak = await computeDailyStreak(userId, dateKey);
      const [[userRow]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
      return res.json({
        success: true,
        alreadyCompleted: true,
        date: dateKey,
        challengeNumber,
        score: saved?.score ?? score,
        total: saved?.total ?? 5,
        results:
          saved && typeof saved.results_json === 'string'
            ? JSON.parse(saved.results_json)
            : saved?.results_json ?? cleanResults,
        xpAwarded: saved?.xp_awarded ?? 0,
        dailyStreak,
        user: mapUserRow(userRow, true),
      });
    }

    await pool.query(
      `UPDATE users
       SET xp = xp + ?,
           level = FLOOR((xp + ?) / 250) + 1,
           coins = coins + ?
       WHERE id = ?`,
      [xpAwarded, xpAwarded, coinsAwarded, userId]
    );

    void incrementMissionMetrics(userId, {
      daily_done: 1,
      games_played: 1,
      correct_songs: score,
    });

    const dailyStreak = await computeDailyStreak(userId, dateKey);
    const [[updatedUser]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);

    return res.status(201).json({
      success: true,
      alreadyCompleted: false,
      date: dateKey,
      challengeNumber,
      score,
      total: 5,
      results: cleanResults,
      xpAwarded,
      coinsAwarded,
      dailyStreak,
      user: mapUserRow(updatedUser, true),
    });
  } catch (err: any) {
    console.error('[daily POST error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo guardar tu resultado diario.' });
  }
});

// POST /api/beta-signup — Collect Gmail addresses for Google Play Closed Testing (Alpha)
apiRouter.post('/beta-signup', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkAndRecordActionLimit(`beta-signup:${ip}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        error: 'Demasiados intentos. Intenta de nuevo en unos minutos.',
      });
    }

    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const name = sanitizeString(req.body?.name, 50) || null;

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Ingresa un correo electrónico válido (de preferencia tu Gmail de Google Play).',
      });
    }

    let userId: number | null = null;
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user?.id) userId = verified.user.id;
    }

    const [existing]: any = await pool.query('SELECT id FROM beta_testers WHERE LOWER(email) = ? LIMIT 1', [email]);
    if (existing && existing.length > 0) {
      return res.json({
        success: true,
        alreadyRegistered: true,
        message: '¡Tu correo ya estaba registrado! En breve quedarás activo en Google Play.',
      });
    }

    await pool.query(
      'INSERT INTO beta_testers (email, name, user_id) VALUES (?, ?, ?)',
      [email, name, userId]
    );

    // Fire-and-forget notification email to eraspin.support@gmail.com
    void sendBetaTesterAlertEmail({ email, name });

    return res.status(201).json({
      success: true,
      alreadyRegistered: false,
      message: '¡Gracias por unirte a la Alpha! Agregaremos tu correo a Google Play muy pronto.',
    });
  } catch (err: any) {
    console.error('[beta-signup error]:', err.message);
    return res.status(500).json({
      success: false,
      error: 'No se pudo registrar tu correo. Intenta de nuevo.',
    });
  }
});

// POST /api/solo/record — Save Solo Endless personal best and grant XP (anti-farming throttled)
apiRouter.post('/solo/record', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const rate = checkAndRecordActionLimit(`solo-record:${userId}`, 20, 60 * 60 * 1000, 25 * 1000);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        error: `Espera ${rate.retryAfterSeconds}s antes de registrar otra partida solitaria.`,
      });
    }

    const score = Math.max(0, Math.min(200, Math.floor(Number(req.body?.score) || 0)));
    const xpEarned = Math.min(200, score * 10);
    const coinsEarned = Math.min(60, score * 5);

    const [[prevRow]]: any = await pool.query(
      'SELECT solo_best_score FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const prevBest = Number(prevRow?.solo_best_score || 0);
    const isNewRecord = score > prevBest;

    await pool.query(
      `UPDATE users
       SET solo_best_score = GREATEST(solo_best_score, ?),
           xp = xp + ?,
           level = FLOOR((xp + ?) / 250) + 1,
           coins = coins + ?
       WHERE id = ?`,
      [score, xpEarned, xpEarned, coinsEarned, userId]
    );

    void incrementMissionMetrics(userId, {
      games_played: 1,
      solo_songs: score,
      correct_songs: score,
    });

    const [[updated]]: any = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);

    return res.json({
      success: true,
      score,
      bestScore: Math.max(prevBest, score),
      isNewRecord,
      xpEarned,
      coinsEarned,
      user: mapUserRow(updated, true),
    });
  } catch (err: any) {
    console.error('[solo/record error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo guardar tu récord.' });
  }
});

// --- Favorite Songs ("Guardar Rolón") ---
apiRouter.get('/favorites', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [rows]: any = await pool.query(
      `SELECT s.id, s.title, s.artist, s.release_year, s.cover_url, s.preview_url, f.created_at
       FROM user_favorite_songs f
       INNER JOIN songs s ON s.id = f.song_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC
       LIMIT 100`,
      [userId]
    );
    return res.json({ success: true, favorites: rows || [] });
  } catch (err: any) {
    console.error('[favorites/list error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudieron cargar tus favoritas.' });
  }
});

apiRouter.post('/favorites/:songId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const songId = Number(req.params.songId);
    if (!Number.isInteger(songId) || songId <= 0) {
      return res.status(400).json({ success: false, error: 'Canción inválida.' });
    }

    const [existing]: any = await pool.query(
      'SELECT song_id FROM user_favorite_songs WHERE user_id = ? AND song_id = ? LIMIT 1',
      [userId, songId]
    );

    if (existing && existing.length > 0) {
      await pool.query('DELETE FROM user_favorite_songs WHERE user_id = ? AND song_id = ?', [
        userId,
        songId,
      ]);
      return res.json({ success: true, isFavorite: false });
    }

    await pool.query(
      'INSERT IGNORE INTO user_favorite_songs (user_id, song_id) VALUES (?, ?)',
      [userId, songId]
    );
    return res.status(201).json({ success: true, isFavorite: true });
  } catch (err: any) {
    console.error('[favorites/toggle error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo guardar en favoritas.' });
  }
});

// --- Async 1 vs 1 Duels by Shareable Link (?duel=CODE) ---
const DUEL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateDuelCode(): string {
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += DUEL_ALPHABET[bytes[i] % DUEL_ALPHABET.length];
  }
  return code;
}

// POST /api/duels/start — Pick 1 anchor + 5 unique songs for a fresh 1v1 duel
apiRouter.post('/duels/start', async (req: Request, res: Response) => {
  try {
    const rawGenreIds = Array.isArray(req.body?.genreIds)
      ? req.body.genreIds.map(Number).filter((n: number) => Number.isInteger(n) && n > 1)
      : [];
    const minYear =
      req.body?.minYear && Number(req.body.minYear) >= 1950 ? Number(req.body.minYear) : null;
    const maxYear =
      req.body?.maxYear && Number(req.body.maxYear) <= 2030 ? Number(req.body.maxYear) : null;

    const where: string[] = ["s.is_active = TRUE", "s.preview_url IS NOT NULL", "s.preview_url != ''"];
    const params: any[] = [];
    let joinSql = '';

    if (rawGenreIds.length > 0) {
      joinSql = 'INNER JOIN song_genres sg ON sg.song_id = s.id';
      where.push(`sg.genre_id IN (${rawGenreIds.map(() => '?').join(',')})`);
      params.push(...rawGenreIds);
    }
    if (minYear) {
      where.push('s.release_year >= ?');
      params.push(minYear);
    }
    if (maxYear) {
      where.push('s.release_year <= ?');
      params.push(maxYear);
    }

    const [rows]: any = await pool.query(
      `SELECT DISTINCT s.id, s.title, s.artist, s.release_year, s.api_provider, s.external_track_id, s.preview_url, s.cover_url, s.difficulty
       FROM songs s ${joinSql}
       WHERE ${where.join(' AND ')}
       ORDER BY RAND()
       LIMIT 40`,
      params
    );

    const seen = new Set<string>();
    const unique: any[] = [];
    for (const s of rows || []) {
      const k = `${normalizeString(s.title)}|${normalizeString(s.artist)}`;
      if (!seen.has(k)) {
        seen.add(k);
        unique.push(s);
      }
      if (unique.length >= 6) break;
    }

    if (unique.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'No hay suficientes canciones con esos filtros para crear un duelo.',
      });
    }

    return res.json({
      success: true,
      anchorSong: unique[0],
      songs: unique.slice(1, 6),
    });
  } catch (err: any) {
    console.error('[duels/start error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo iniciar el duelo.' });
  }
});

// POST /api/duels — Persist creator's completed 5-song run & return shareable code
apiRouter.post('/duels', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkAndRecordActionLimit(`duel-create:${ip}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return res.status(429).json({ success: false, error: 'Has creado muchos duelos seguidos. Espera unos minutos.' });
    }

    let creatorUserId: number | null = null;
    let creatorName = sanitizeString(req.body?.creatorName, 30) || 'Jugador';
    let creatorAvatar = sanitizeString(req.body?.creatorAvatar, 8) || '🎵';
    let creatorTitle: string | null = null;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user) {
        creatorUserId = verified.user.id;
        creatorName = verified.user.displayName;
        creatorAvatar = verified.user.avatar;
        creatorTitle = verified.user.equippedTitle || null;
      }
    }

    const anchorSongId = Number(req.body?.anchorSongId);
    const songIds = Array.isArray(req.body?.songIds)
      ? req.body.songIds.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
      : [];
    const results = Array.isArray(req.body?.results)
      ? req.body.results.slice(0, 5).map(Boolean)
      : [];
    const timeMs = Math.max(1000, Math.min(3600000, Math.floor(Number(req.body?.timeMs) || 0)));

    if (!Number.isInteger(anchorSongId) || anchorSongId <= 0 || songIds.length !== 5 || results.length !== 5) {
      return res.status(400).json({ success: false, error: 'Datos de duelo inválidos.' });
    }

    const score = results.filter(Boolean).length;
    const code = generateDuelCode();

    await pool.query(
      `INSERT INTO duels
         (code, creator_user_id, creator_name, creator_avatar, creator_title, anchor_song_id, song_ids_json, creator_score, creator_results_json, creator_time_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code,
        creatorUserId,
        creatorName,
        creatorAvatar,
        creatorTitle,
        anchorSongId,
        JSON.stringify(songIds),
        score,
        JSON.stringify(results),
        timeMs,
      ]
    );

    if (creatorUserId) {
      const xp = 15 + score * 10;
      const coinsGain = 20;
      await pool
        .query('UPDATE users SET xp = xp + ?, level = FLOOR((xp + ?) / 250) + 1, coins = coins + ? WHERE id = ?', [
          xp,
          xp,
          coinsGain,
          creatorUserId,
        ])
        .catch(() => {});
      void incrementMissionMetrics(creatorUserId, {
        duels_played: 1,
        games_played: 1,
        correct_songs: score,
      });
    }

    return res.status(201).json({
      success: true,
      code,
      score,
      timeMs,
      shareUrl: `https://eraspin.app/?duel=${code}`,
    });
  } catch (err: any) {
    console.error('[duels/create error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo guardar el duelo.' });
  }
});

// GET /api/duels/my/history — Authenticated user's 1v1 duel history, stats, and head-to-head rivalries
apiRouter.get('/duels/my/history', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [rows]: any = await pool.query(
      `SELECT code, creator_user_id, creator_name, creator_avatar, creator_score, creator_results_json, creator_time_ms,
              challenger_user_id, challenger_name, challenger_avatar, challenger_score, challenger_results_json, challenger_time_ms,
              completed_at, created_at
       FROM duels
       WHERE creator_user_id = ? OR challenger_user_id = ?
       ORDER BY COALESCE(completed_at, created_at) DESC
       LIMIT 40`,
      [userId, userId]
    );

    const parseArr = (v: any): boolean[] => {
      if (!v) return [];
      try {
        return typeof v === 'string' ? JSON.parse(v) : Array.isArray(v) ? v : [];
      } catch {
        return [];
      }
    };

    let wins = 0;
    let losses = 0;
    let ties = 0;
    let pending = 0;

    const rivalryMap = new Map<
      string,
      { name: string; avatar: string; wins: number; losses: number; ties: number; played: number }
    >();

    const duels = (rows || []).map((row: any) => {
      const isCreator = Number(row.creator_user_id) === userId;
      const isCompleted = row.challenger_score !== null && row.challenger_score !== undefined;

      const myScore = isCreator ? Number(row.creator_score) : Number(row.challenger_score);
      const myTimeMs = isCreator ? Number(row.creator_time_ms) : Number(row.challenger_time_ms);
      const myResults = parseArr(isCreator ? row.creator_results_json : row.challenger_results_json);

      const oppScore = isCompleted
        ? isCreator
          ? Number(row.challenger_score)
          : Number(row.creator_score)
        : null;
      const oppTimeMs = isCompleted
        ? isCreator
          ? Number(row.challenger_time_ms)
          : Number(row.creator_time_ms)
        : null;
      const oppResults = isCompleted
        ? parseArr(isCreator ? row.challenger_results_json : row.creator_results_json)
        : null;
      const oppName = isCreator ? row.challenger_name || null : row.creator_name;
      const oppAvatar = isCreator ? row.challenger_avatar || '🔥' : row.creator_avatar || '🎵';
      const oppUserId = isCreator ? row.challenger_user_id : row.creator_user_id;

      let status: 'pending' | 'won' | 'lost' | 'tie' = 'pending';
      if (!isCompleted) {
        pending += 1;
      } else {
        if (myScore > oppScore!) status = 'won';
        else if (myScore < oppScore!) status = 'lost';
        else if (myTimeMs < oppTimeMs!) status = 'won';
        else if (myTimeMs > oppTimeMs!) status = 'lost';
        else status = 'tie';

        if (status === 'won') wins += 1;
        else if (status === 'lost') losses += 1;
        else ties += 1;

        const rKey = oppUserId ? `u:${oppUserId}` : `n:${String(oppName || 'rival').toLowerCase().trim()}`;
        const prev = rivalryMap.get(rKey) || {
          name: oppName || 'Rival',
          avatar: oppAvatar || '🎵',
          wins: 0,
          losses: 0,
          ties: 0,
          played: 0,
        };
        prev.played += 1;
        if (status === 'won') prev.wins += 1;
        else if (status === 'lost') prev.losses += 1;
        else prev.ties += 1;
        rivalryMap.set(rKey, prev);
      }

      return {
        code: row.code,
        role: isCreator ? 'creator' : 'challenger',
        status,
        myScore,
        myTimeMs,
        myResults,
        opponentName: oppName,
        opponentAvatar: oppAvatar,
        opponentScore: oppScore,
        opponentTimeMs: oppTimeMs,
        opponentResults: oppResults,
        shareUrl: `https://eraspin.app/?duel=${row.code}`,
        createdAt: row.created_at,
        completedAt: row.completed_at,
      };
    });

    const completed = wins + losses + ties;
    const rivalries = [...rivalryMap.values()]
      .sort((a, b) => b.played - a.played || b.wins - a.wins)
      .slice(0, 6);

    return res.json({
      success: true,
      stats: {
        total: duels.length,
        completed,
        wins,
        losses,
        ties,
        pending,
        winRate: completed > 0 ? Math.round((wins / completed) * 100) : 0,
      },
      rivalries,
      duels,
    });
  } catch (err: any) {
    console.error('[duels/history error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar tu historial de duelos.' });
  }
});

// GET /api/duels/:code — Fetch duel metadata and exact same 6 songs (1 anchor + 5 rounds)
apiRouter.get('/duels/:code', async (req: Request, res: Response) => {
  try {
    const code = sanitizeString(req.params.code, 10).toUpperCase();
    if (code.length < 4) {
      return res.status(400).json({ success: false, error: 'Código de duelo inválido.' });
    }

    const [[duel]]: any = await pool.query('SELECT * FROM duels WHERE code = ? LIMIT 1', [code]);
    if (!duel) {
      return res.status(404).json({ success: false, error: 'Duelo no encontrado o expirado.' });
    }

    const songIds: number[] =
      typeof duel.song_ids_json === 'string' ? JSON.parse(duel.song_ids_json) : duel.song_ids_json;
    const allIds = [duel.anchor_song_id, ...songIds];
    const [songRows]: any = await pool.query(
      `SELECT id, title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty
       FROM songs WHERE id IN (${allIds.map(() => '?').join(',')})`,
      allIds
    );
    const byId = new Map<number, any>((songRows || []).map((s: any) => [s.id, s]));
    const anchorSong = byId.get(duel.anchor_song_id) || null;
    const songs = songIds.map((id) => byId.get(id)).filter(Boolean);

    if (!anchorSong || songs.length < 5) {
      return res.status(404).json({ success: false, error: 'Las canciones de este duelo ya no están disponibles.' });
    }

    const parseArr = (v: any) => (typeof v === 'string' ? JSON.parse(v) : v);

    return res.json({
      success: true,
      duel: {
        code: duel.code,
        creatorName: duel.creator_name,
        creatorAvatar: duel.creator_avatar,
        creatorTitle: duel.creator_title || null,
        creatorScore: duel.creator_score,
        creatorResults: parseArr(duel.creator_results_json) || [],
        creatorTimeMs: duel.creator_time_ms,
        challengerName: duel.challenger_name || null,
        challengerAvatar: duel.challenger_avatar || null,
        challengerTitle: duel.challenger_title || null,
        challengerScore: duel.challenger_score,
        challengerResults: duel.challenger_results_json ? parseArr(duel.challenger_results_json) : null,
        challengerTimeMs: duel.challenger_time_ms,
        isCompleted: duel.challenger_score !== null && duel.challenger_score !== undefined,
      },
      anchorSong,
      songs,
    });
  } catch (err: any) {
    console.error('[duels/get error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar el duelo.' });
  }
});

// POST /api/duels/:code/submit — Submit challenger result and compute winner
apiRouter.post('/duels/:code/submit', async (req: Request, res: Response) => {
  try {
    const code = sanitizeString(req.params.code, 10).toUpperCase();
    const [[duel]]: any = await pool.query('SELECT * FROM duels WHERE code = ? LIMIT 1', [code]);
    if (!duel) {
      return res.status(404).json({ success: false, error: 'Duelo no encontrado.' });
    }

    let challengerUserId: number | null = null;
    let challengerName = sanitizeString(req.body?.challengerName, 30) || 'Retador';
    let challengerAvatar = sanitizeString(req.body?.challengerAvatar, 8) || '🔥';
    let challengerTitle: string | null = null;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user) {
        challengerUserId = verified.user.id;
        challengerName = verified.user.displayName;
        challengerAvatar = verified.user.avatar;
        challengerTitle = verified.user.equippedTitle || null;
      }
    }

    const results = Array.isArray(req.body?.results)
      ? req.body.results.slice(0, 5).map(Boolean)
      : [];
    const timeMs = Math.max(1000, Math.min(3600000, Math.floor(Number(req.body?.timeMs) || 0)));
    if (results.length !== 5) {
      return res.status(400).json({ success: false, error: 'Resultados inválidos.' });
    }

    const score = results.filter(Boolean).length;

    // Atomically record first challenger only (prevents replay XP/coin farming on the same duel code)
    let claimedFirstCompletion = false;
    const isSelfDuel = Boolean(
      challengerUserId && duel.creator_user_id && Number(duel.creator_user_id) === challengerUserId
    );
    if (!isSelfDuel && (duel.challenger_score === null || duel.challenger_score === undefined)) {
      const [upd]: any = await pool.query(
        `UPDATE duels
         SET challenger_user_id = ?, challenger_name = ?, challenger_avatar = ?, challenger_title = ?,
             challenger_score = ?, challenger_results_json = ?, challenger_time_ms = ?, completed_at = NOW()
         WHERE code = ? AND challenger_score IS NULL`,
        [
          challengerUserId,
          challengerName,
          challengerAvatar,
          challengerTitle,
          score,
          JSON.stringify(results),
          timeMs,
          code,
        ]
      );
      claimedFirstCompletion = Boolean(upd && upd.affectedRows > 0);
    }

    // Winner: higher score, tie-break by lower timeMs
    let outcome: 'challenger' | 'creator' | 'tie' = 'tie';
    if (score > duel.creator_score) outcome = 'challenger';
    else if (score < duel.creator_score) outcome = 'creator';
    else if (timeMs < duel.creator_time_ms) outcome = 'challenger';
    else if (timeMs > duel.creator_time_ms) outcome = 'creator';

    let xpEarned = 0;
    if (challengerUserId && claimedFirstCompletion && !isSelfDuel) {
      xpEarned = 15 + score * 10 + (outcome === 'challenger' ? 35 : 0);
      const coinsGain = 20 + (outcome === 'challenger' ? 20 : 0);
      await pool
        .query('UPDATE users SET xp = xp + ?, level = FLOOR((xp + ?) / 250) + 1, coins = coins + ? WHERE id = ?', [
          xpEarned,
          xpEarned,
          coinsGain,
          challengerUserId,
        ])
        .catch(() => {});
      void incrementMissionMetrics(challengerUserId, {
        duels_played: 1,
        games_played: 1,
        correct_songs: score,
        ...(outcome === 'challenger' ? { games_won: 1 } : {}),
      });
    }
    if (claimedFirstCompletion && outcome === 'creator' && duel.creator_user_id) {
      void incrementMissionMetrics(Number(duel.creator_user_id), { games_won: 1 });
    }

    return res.json({
      success: true,
      outcome,
      xpEarned,
      challenger: { name: challengerName, avatar: challengerAvatar, title: challengerTitle, score, results, timeMs },
      creator: {
        name: duel.creator_name,
        avatar: duel.creator_avatar,
        title: duel.creator_title || null,
        score: duel.creator_score,
        results:
          typeof duel.creator_results_json === 'string'
            ? JSON.parse(duel.creator_results_json)
            : duel.creator_results_json,
        timeMs: duel.creator_time_ms,
      },
    });
  } catch (err: any) {
    console.error('[duels/submit error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo enviar el resultado del duelo.' });
  }
});

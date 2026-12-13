import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { pool } from '../config/db.js';
import { fetchTrackFromiTunes, resolveLiveAudioPreview, isAudioUrlAlive } from '../services/itunes.js';
import { normalizeString } from '../services/gameEngine.js';
import { compareSemver, getAppVersionPayload } from '../config/version.js';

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

// Diagnostic endpoint
apiRouter.get('/debug-db', async (req: Request, res: Response) => {
  try {
    const [tables]: any = await pool.query('SHOW TABLES');
    res.json({
      success: true,
      tables,
      env: {
        hasMysqlUrl: !!process.env.MYSQL_URL,
        hasDatabaseUrl: !!process.env.DATABASE_URL,
        host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
        db: process.env.MYSQLDATABASE || process.env.DB_DATABASE || 'eraspin',
        port: process.env.MYSQLPORT || process.env.DB_PORT || 3306,
        user: process.env.MYSQLUSER || process.env.DB_USERNAME || 'root',
      }
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message,
      code: err.code,
      env: {
        hasMysqlUrl: !!process.env.MYSQL_URL,
        hasDatabaseUrl: !!process.env.DATABASE_URL,
        host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
        db: process.env.MYSQLDATABASE || process.env.DB_DATABASE || 'eraspin',
        port: process.env.MYSQLPORT || process.env.DB_PORT || 3306,
        user: process.env.MYSQLUSER || process.env.DB_USERNAME || 'root',
      }
    });
  }
});

// Seed endpoint to run migrations on demand
apiRouter.get('/seed', async (req: Request, res: Response) => {
  try {
    const conn = await pool.getConnection();
    const candidates = [
      path.join(process.cwd(), 'schema.sql'),
      path.join(process.cwd(), 'server', 'schema.sql'),
      path.join(__dirname, '..', '..', 'schema.sql'),
    ];
    const schemaPath = candidates.find((p) => fs.existsSync(p));
    if (!schemaPath) {
      conn.release();
      return res.status(404).json({ success: false, error: 'schema.sql not found', cwd: process.cwd() });
    }
    const sql = fs.readFileSync(schemaPath, 'utf8');
    const statements = sql
      .split(/;\s*[\r\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await conn.query(stmt);
    }
    const [total]: any = await conn.query('SELECT COUNT(*) as count FROM songs');
    conn.release();
    res.json({ success: true, message: 'Database seeded successfully', songsCount: total[0].count });
  } catch (err: any) {
    console.error('Error during on-demand seed:', err);
    res.status(500).json({ success: false, error: err.message, stack: err.stack });
  }
});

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

// GET random songs for Pass & Play or direct gameplay (deduplicated by normalized title + artist!)
apiRouter.get('/songs/random', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const genreId = req.query.genre_id ? Number(req.query.genre_id) : null;
    const limit = Math.min(Number(req.query.limit) || 60, 200);

    let query = `
      SELECT DISTINCT s.id, s.title, s.artist, s.release_year, s.api_provider, s.external_track_id, s.preview_url, s.cover_url, s.difficulty
      FROM songs s
    `;
    const params: any[] = [];

    if (genreId && genreId !== 1) { // 1 is 'all'
      query += `
        INNER JOIN song_genres sg ON s.id = sg.song_id
        WHERE sg.genre_id = ? AND s.is_active = TRUE AND s.preview_url IS NOT NULL AND s.preview_url != ''
      `;
      params.push(genreId);
    } else {
      query += " WHERE s.is_active = TRUE AND s.preview_url IS NOT NULL AND s.preview_url != ''";
    }

    const [allSongs]: any = await pool.query(query, params);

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

// GET /api/songs/resolve-preview: On-demand live preview resolver for expired CDN links
apiRouter.get('/songs/resolve-preview', async (req: Request, res: Response) => {
  const title = String(req.query.title || '');
  const artist = String(req.query.artist || '');
  const id = req.query.id ? Number(req.query.id) : undefined;

  if (!title || !artist) {
    return res.status(400).json({ success: false, error: 'Title and artist are required' });
  }

  try {
    const live = await resolveLiveAudioPreview(title, artist);
    if (live) {
      if (id) {
        pool.query('UPDATE songs SET preview_url = ? WHERE id = ?', [live.previewUrl, id]).catch(() => {});
      }
      return res.json({ success: true, data: live });
    }
    return res.status(404).json({ success: false, error: 'Live preview could not be resolved' });
  } catch (err: any) {
    console.error('Error resolving live preview:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

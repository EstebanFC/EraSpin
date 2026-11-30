import { Router, Request, Response } from 'express';
import { pool } from '../config/db.js';
import { fetchTrackFromiTunes } from '../services/itunes.js';

export const apiRouter = Router();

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

// GET random songs for Pass & Play or direct gameplay
apiRouter.get('/songs/random', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const genreId = req.query.genre_id ? Number(req.query.genre_id) : null;
    const limit = Math.min(Number(req.query.limit) || 25, 100);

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

    query += ' ORDER BY RAND() LIMIT ?';
    params.push(limit);

    const [songs]: any = await pool.query(query, params);

    // Resolve or confirm audio previews
    const resolvedSongs = await Promise.all(
      songs.map(async (song: any) => {
        if (!song.preview_url || !song.cover_url) {
          const itunes = await fetchTrackFromiTunes(song.external_track_id);
          if (itunes) {
            song.preview_url = itunes.previewUrl || song.preview_url;
            song.cover_url = itunes.artworkUrl600 || itunes.artworkUrl100 || song.cover_url;
          }
        }
        return song;
      })
    );

    // In-memory Fisher-Yates shuffle for true randomness
    for (let i = resolvedSongs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = resolvedSongs[i];
      resolvedSongs[i] = resolvedSongs[j];
      resolvedSongs[j] = temp;
    }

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

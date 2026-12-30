import { Router, Request, Response } from 'express';
import { pool } from '../config/db.js';
import { checkAndRecordActionLimit, verifyActiveSession } from '../services/authService.js';
import { incrementMissionMetrics } from '../services/missionTracker.js';

export const quizRouter = Router();

type QuizMode = 'mixed' | 'title' | 'artist' | 'year';
type PromptType = 'title' | 'artist' | 'year';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildYearDistractors(correctYear: number): number[] {
  const maxYear = new Date().getFullYear();
  const poolYears = new Set<number>();
  const deltas = [-8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8];
  for (const d of shuffle(deltas)) {
    const cand = correctYear + d;
    if (cand >= 1960 && cand <= maxYear && cand !== correctYear) {
      poolYears.add(cand);
      if (poolYears.size >= 3) break;
    }
  }
  while (poolYears.size < 3) {
    const cand = Math.max(1960, Math.min(maxYear, correctYear - (poolYears.size + 2)));
    if (cand !== correctYear) poolYears.add(cand);
  }
  return Array.from(poolYears).slice(0, 3);
}

// GET /api/quiz/questions?genreId=&mode=mixed|title|artist|year
quizRouter.get('/questions', async (req: Request, res: Response) => {
  try {
    const rawMode = String(req.query.mode || 'mixed').toLowerCase();
    const mode: QuizMode =
      rawMode === 'title' || rawMode === 'artist' || rawMode === 'year' ? rawMode : 'mixed';
    const genreId = Number(req.query.genreId) || 0;

    let query = `
      SELECT DISTINCT s.id, s.title, s.artist, s.release_year, s.preview_url, s.cover_url
      FROM songs s
    `;
    const params: any[] = [];
    const where: string[] = [
      's.is_active = TRUE',
      's.preview_url IS NOT NULL',
      "s.preview_url != ''",
      "s.api_provider = 'itunes'",
    ];

    if (genreId > 1) {
      query += ' INNER JOIN song_genres sg ON sg.song_id = s.id ';
      where.push('sg.genre_id = ?');
      params.push(genreId);
    }

    query += ` WHERE ${where.join(' AND ')}`;
    let [rows]: any = await pool.query(query, params);

    // Fallback to all active songs if selected genre has < 12 iTunes tracks
    if (!rows || rows.length < 12) {
      const [allRows]: any = await pool.query(
        `SELECT id, title, artist, release_year, preview_url, cover_url
         FROM songs
         WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''`
      );
      rows = allRows || [];
    }

    if (rows.length < 4) {
      return res.status(500).json({ success: false, error: 'No hay suficientes canciones disponibles.' });
    }

    // Deduplicate by normalized title+artist
    const seen = new Set<string>();
    const uniqueSongs: any[] = [];
    for (const r of shuffle<any>(rows)) {
      const key = `${String(r.title).toLowerCase().trim()}|${String(r.artist).toLowerCase().trim()}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueSongs.push(r);
      }
    }

    const picked = uniqueSongs.slice(0, Math.min(10, uniqueSongs.length));
    const promptCycle: PromptType[] = ['title', 'artist', 'year'];

    const questions = picked.map((song, idx) => {
      const promptType: PromptType =
        mode === 'mixed' ? promptCycle[idx % promptCycle.length] : mode;

      let promptLabel = '¿Cómo se llama esta canción?';
      let correctLabel = String(song.title);
      let distractors: string[] = [];

      if (promptType === 'title') {
        promptLabel = '🎵 ¿Cómo se llama esta canción?';
        correctLabel = String(song.title);
        distractors = shuffle(
          uniqueSongs
            .filter((s) => s.id !== song.id && String(s.title).toLowerCase() !== correctLabel.toLowerCase())
            .map((s) => String(s.title))
        ).slice(0, 3);
      } else if (promptType === 'artist') {
        promptLabel = '🎤 ¿Quién canta esta canción?';
        correctLabel = String(song.artist);
        const uniqueArtists = Array.from(
          new Set(
            uniqueSongs
              .filter((s) => String(s.artist).toLowerCase() !== correctLabel.toLowerCase())
              .map((s) => String(s.artist))
          )
        );
        distractors = shuffle(uniqueArtists).slice(0, 3);
      } else {
        promptLabel = '📅 ¿En qué año salió esta rola?';
        const yr = Number(song.release_year);
        correctLabel = String(yr);
        distractors = buildYearDistractors(yr).map(String);
      }

      const rawOptions = shuffle([
        { label: correctLabel, isCorrect: true },
        ...distractors.map((label) => ({ label, isCorrect: false })),
      ]);

      const options = rawOptions.map((o, optIdx) => ({
        id: `opt_${idx}_${optIdx}`,
        label: o.label,
      }));
      const correctOptionId = options[rawOptions.findIndex((o) => o.isCorrect)]?.id || options[0].id;

      return {
        songId: song.id,
        promptType,
        promptLabel,
        previewUrl: song.preview_url,
        coverUrl: song.cover_url,
        title: song.title,
        artist: song.artist,
        releaseYear: Number(song.release_year),
        options,
        correctOptionId,
      };
    });

    return res.json({
      success: true,
      mode,
      total: questions.length,
      questions,
    });
  } catch (err: any) {
    console.error('[quiz/questions error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar el Quiz Relámpago.' });
  }
});

// POST /api/quiz/complete — Award XP & SpinCoins to authenticated players after finishing 10 rounds
quizRouter.post('/complete', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.json({ success: true, rewarded: false });
    }
    const verified = await verifyActiveSession(token).catch(() => null);
    if (!verified?.user) {
      return res.json({ success: true, rewarded: false });
    }

    const userId = verified.user.id;
    const rate = checkAndRecordActionLimit(`quiz-complete:${userId}`, 15, 60 * 60 * 1000, 40 * 1000);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        error: `Espera ${rate.retryAfterSeconds}s antes de registrar otro Quiz Relámpago.`,
      });
    }

    const correctCount = Math.max(0, Math.min(10, Number(req.body?.correctCount) || 0));
    const score = Math.max(0, Math.min(3000, Number(req.body?.score) || 0));

    const xpEarned = 25 + correctCount * 15;
    const coinsEarned = correctCount * 5 + (correctCount >= 8 ? 25 : 10);

    await pool.query(
      `UPDATE users
       SET games_played = games_played + 1,
           xp = xp + ?,
           level = FLOOR((xp + ?) / 250) + 1,
           coins = coins + ?
       WHERE id = ?`,
      [xpEarned, xpEarned, coinsEarned, userId]
    );

    void incrementMissionMetrics(userId, {
      games_played: 1,
      ...(correctCount > 0 ? { correct_songs: correctCount } : {}),
    });

    return res.json({
      success: true,
      rewarded: true,
      xpEarned,
      coinsEarned,
      score,
    });
  } catch (err: any) {
    console.error('[quiz/complete error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo registrar el resultado.' });
  }
});

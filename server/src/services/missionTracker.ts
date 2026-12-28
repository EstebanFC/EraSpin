import { pool } from '../config/db.js';

export interface MissionPeriodKeys {
  dailyKey: string;
  weeklyKey: string;
  monthlyKey: string;
  nextDailyResetMs: number;
  nextWeeklyResetMs: number;
  nextMonthlyResetMs: number;
}

/**
 * Computes current Daily (D:YYYY-MM-DD), Weekly (W:YYYY-Www), and Monthly (M:YYYY-MM) keys
 * aligned to UTC-6 (Mexico / LatAm midnight).
 */
export function getCurrentPeriodKeys(nowMs = Date.now()): MissionPeriodKeys {
  const shiftMs = 6 * 60 * 60 * 1000;
  const local = new Date(nowMs - shiftMs);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth(); // 0-indexed
  const d = local.getUTCDate();

  const mm = String(m + 1).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  const dailyKey = `D:${y}-${mm}-${dd}`;
  const monthlyKey = `M:${y}-${mm}`;

  // ISO week (Monday = 1 .. Sunday = 7)
  const temp = new Date(Date.UTC(y, m, d));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const weeklyKey = `W:${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  // Next reset timestamps in UTC epoch ms (local midnight = 06:00 UTC)
  const nextDailyResetMs = Date.UTC(y, m, d + 1, 6, 0, 0);
  const daysUntilNextMonday = 8 - dayNum;
  const nextWeeklyResetMs = Date.UTC(y, m, d + daysUntilNextMonday, 6, 0, 0);
  const nextMonthlyResetMs = Date.UTC(y, m + 1, 1, 6, 0, 0);

  return {
    dailyKey,
    weeklyKey,
    monthlyKey,
    nextDailyResetMs,
    nextWeeklyResetMs,
    nextMonthlyResetMs,
  };
}

export type MissionMetricKey =
  | 'games_played'
  | 'games_won'
  | 'daily_done'
  | 'duels_played'
  | 'solo_songs'
  | 'correct_songs';

/**
 * Increments Daily, Weekly, and Monthly mission progress counters atomically.
 * Fire-and-forget safe: errors are logged without disrupting gameplay.
 */
export async function incrementMissionMetrics(
  userId: number | null | undefined,
  increments: Partial<Record<MissionMetricKey, number>>
): Promise<void> {
  if (!userId || userId <= 0) return;
  const entries = Object.entries(increments).filter(
    ([, val]) => typeof val === 'number' && val > 0
  ) as Array<[MissionMetricKey, number]>;
  if (entries.length === 0) return;

  const { dailyKey, weeklyKey, monthlyKey } = getCurrentPeriodKeys();
  const periods = [dailyKey, weeklyKey, monthlyKey];

  const rows: Array<[number, string, string, number]> = [];
  for (const periodKey of periods) {
    for (const [metricKey, delta] of entries) {
      rows.push([userId, periodKey, metricKey, Math.floor(delta)]);
    }
  }

  try {
    const placeholders = rows.map(() => '(?, ?, ?, ?)').join(', ');
    const params = rows.flat();
    await pool.query(
      `INSERT INTO user_mission_progress (user_id, period_key, metric_key, progress)
       VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE progress = progress + VALUES(progress)`,
      params
    );
  } catch (err: any) {
    console.error('[missionTracker warning]:', err?.message);
  }
}

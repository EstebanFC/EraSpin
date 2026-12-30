import { pool } from '../config/db.js';
import { isPushConfigured, sendUpdatePushToOutdatedUsers } from './pushService.js';

const PUSH_TIMEZONE = process.env.PUSH_TIMEZONE || 'America/Mexico_City';
const ACTIVE_START_HOUR = Math.min(23, Math.max(0, Number(process.env.PUSH_ACTIVE_START_HOUR ?? 9))); // 9:00 AM
const ACTIVE_END_HOUR = Math.min(24, Math.max(1, Number(process.env.PUSH_ACTIVE_END_HOUR ?? 21))); // 9:00 PM (exclusive -> up to 20:59)
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // Every 5 minutes

export function getLocalHourInPushTimezone(date = new Date()): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: PUSH_TIMEZONE,
      hour: 'numeric',
      hour12: false,
    }).format(date);
    const parsed = parseInt(formatted, 10);
    if (!Number.isNaN(parsed)) {
      return parsed === 24 ? 0 : parsed;
    }
  } catch {
    // Fallback to UTC-6 (Mexico Central)
  }
  const utcHour = date.getUTCHours();
  return (utcHour - 6 + 24) % 24;
}

export function isWithinAllowedPushHours(date = new Date()): boolean {
  const hour = getLocalHourInPushTimezone(date);
  return hour >= ACTIVE_START_HOUR && hour < ACTIVE_END_HOUR;
}

export function getQuietHoursSummary(): {
  timezone: string;
  activeStartHour: number;
  activeEndHour: number;
  currentHour: number;
  isQuietHoursNow: boolean;
} {
  const currentHour = getLocalHourInPushTimezone();
  return {
    timezone: PUSH_TIMEZONE,
    activeStartHour: ACTIVE_START_HOUR,
    activeEndHour: ACTIVE_END_HOUR,
    currentHour,
    isQuietHoursNow: !(currentHour >= ACTIVE_START_HOUR && currentHour < ACTIVE_END_HOUR),
  };
}

export async function scheduleUpdatePushJob(options: {
  targetVersion: string;
  customMessage?: string | null;
  createdByUserId?: number | null;
}): Promise<number> {
  const cleanVersion = options.targetVersion.replace(/^v/i, '').trim();
  // Avoid stacking duplicate pending jobs for the same version — replace message instead
  const [existing]: any = await pool.query(
    "SELECT id FROM scheduled_update_pushes WHERE status = 'pending' AND target_version = ? LIMIT 1",
    [cleanVersion]
  );
  if (existing && existing.length > 0) {
    await pool.query(
      'UPDATE scheduled_update_pushes SET custom_message = ?, created_at = NOW() WHERE id = ?',
      [options.customMessage || null, existing[0].id]
    );
    return Number(existing[0].id);
  }

  const [ins]: any = await pool.query(
    `INSERT INTO scheduled_update_pushes (target_version, custom_message, status, created_by_user_id)
     VALUES (?, ?, 'pending', ?)`,
    [cleanVersion, options.customMessage || null, options.createdByUserId || null]
  );
  return Number(ins.insertId);
}

export async function getPendingScheduledPushes(): Promise<
  Array<{
    id: number;
    target_version: string;
    custom_message: string | null;
    created_at: string;
  }>
> {
  try {
    const [rows]: any = await pool.query(
      `SELECT id, target_version, custom_message, created_at
       FROM scheduled_update_pushes
       WHERE status = 'pending'
       ORDER BY created_at DESC
       LIMIT 10`
    );
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export async function cancelScheduledPushJob(jobId: number): Promise<boolean> {
  const [res]: any = await pool.query(
    "UPDATE scheduled_update_pushes SET status = 'cancelled' WHERE id = ? AND status = 'pending'",
    [jobId]
  );
  return Boolean(res?.affectedRows > 0);
}

let isRunningTick = false;

export async function processScheduledPushJobs(): Promise<void> {
  if (isRunningTick) return;
  if (!isPushConfigured()) return;
  if (!isWithinAllowedPushHours()) return;

  isRunningTick = true;
  try {
    const [pendingJobs]: any = await pool.query(
      `SELECT id, target_version, custom_message
       FROM scheduled_update_pushes
       WHERE status = 'pending'
       ORDER BY id ASC
       LIMIT 5`
    );

    if (!Array.isArray(pendingJobs) || pendingJobs.length === 0) {
      return;
    }

    for (const job of pendingJobs) {
      // Atomically claim job so overlapping restarts never double-send
      const [claim]: any = await pool.query(
        "UPDATE scheduled_update_pushes SET status = 'sent', sent_at = NOW() WHERE id = ? AND status = 'pending'",
        [job.id]
      );
      if (!claim || claim.affectedRows === 0) continue;

      const result = await sendUpdatePushToOutdatedUsers({
        targetVersion: String(job.target_version),
        customMessage: job.custom_message ? String(job.custom_message) : null,
        forceResend: false,
      });

      await pool
        .query('UPDATE scheduled_update_pushes SET sent_count = ? WHERE id = ?', [
          result.sent,
          job.id,
        ])
        .catch(() => {});

      console.log(
        `[pushScheduler] Executed scheduled update push #${job.id} (v${job.target_version}): sent=${result.sent}/${result.totalTokens}`
      );
    }
  } catch (err: any) {
    console.warn('[pushScheduler] Tick warning:', err?.message);
  } finally {
    isRunningTick = false;
  }
}

let schedulerInterval: ReturnType<typeof setInterval> | null = null;

export function startPushScheduler(): void {
  if (schedulerInterval) return;
  console.log(
    `⏰ Push update scheduler active (${ACTIVE_START_HOUR}:00–${ACTIVE_END_HOUR}:00 ${PUSH_TIMEZONE}, checks every 5m)`
  );
  // Initial check 30s after boot, then every 5 minutes
  setTimeout(() => {
    void processScheduledPushJobs();
  }, 30_000);
  schedulerInterval = setInterval(() => {
    void processScheduledPushJobs();
  }, CHECK_INTERVAL_MS);
}

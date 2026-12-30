import { GoogleAuth } from 'google-auth-library';
import { pool } from '../config/db.js';
import { compareSemver } from '../config/version.js';

interface FirebaseServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

export interface PushMessagePayload {
  title: string;
  body: string;
  channelId?: string;
  data?: Record<string, string>;
}

let cachedServiceAccount: FirebaseServiceAccount | null | undefined = undefined;
let cachedGoogleAuth: GoogleAuth | null = null;

function loadServiceAccount(): FirebaseServiceAccount | null {
  if (cachedServiceAccount !== undefined) return cachedServiceAccount;
  try {
    const rawCandidate = (
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 ||
      ''
    )
      .trim()
      .replace(/^["']|["']$/g, '');

    if (!rawCandidate) {
      cachedServiceAccount = null;
      return null;
    }

    // Auto-detect raw JSON vs Base64 regardless of which env var name was used
    const jsonStr = rawCandidate.startsWith('{')
      ? rawCandidate
      : Buffer.from(rawCandidate.replace(/\s+/g, ''), 'base64').toString('utf8');

    const parsed = JSON.parse(jsonStr);
    if (parsed?.project_id && parsed?.client_email && parsed?.private_key) {
      cachedServiceAccount = {
        project_id: String(parsed.project_id),
        client_email: String(parsed.client_email),
        private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
      };
      console.log(`[pushService] ✅ FCM configured for project: ${cachedServiceAccount.project_id}`);
      return cachedServiceAccount;
    }
    console.warn('[pushService] Firebase JSON missing project_id/client_email/private_key.');
  } catch (err: any) {
    console.warn('[pushService] Invalid Firebase service account env var:', err?.message);
  }
  cachedServiceAccount = null;
  return null;
}

export function isPushConfigured(): boolean {
  return loadServiceAccount() !== null;
}

async function getFcmAccessToken(sa: FirebaseServiceAccount): Promise<string | null> {
  try {
    if (!cachedGoogleAuth) {
      cachedGoogleAuth = new GoogleAuth({
        credentials: {
          client_email: sa.client_email,
          private_key: sa.private_key,
        },
        scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
      });
    }
    const client = await cachedGoogleAuth.getClient();
    const tokenResponse = await client.getAccessToken();
    return tokenResponse?.token || null;
  } catch (err: any) {
    console.error('[pushService] Failed to obtain FCM access token:', err?.message);
    return null;
  }
}

export async function registerPushToken(
  userId: number,
  token: string,
  platform: 'android' | 'ios' | 'web' = 'android',
  appVersion?: string | null
): Promise<void> {
  const cleanToken = token.trim().slice(0, 255);
  if (!cleanToken) return;
  const cleanVer = appVersion ? appVersion.trim().slice(0, 20) : null;
  await pool.query(
    `INSERT INTO user_push_tokens (user_id, token, platform, app_version)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       user_id = VALUES(user_id),
       platform = VALUES(platform),
       app_version = VALUES(app_version),
       updated_at = CURRENT_TIMESTAMP`,
    [userId, cleanToken, platform, cleanVer]
  );
}

export async function unregisterPushToken(userId: number, token?: string): Promise<void> {
  if (token && token.trim()) {
    await pool.query('DELETE FROM user_push_tokens WHERE user_id = ? AND token = ?', [
      userId,
      token.trim().slice(0, 255),
    ]);
  }
}

async function sendToToken(
  sa: FirebaseServiceAccount,
  accessToken: string,
  deviceToken: string,
  payload: PushMessagePayload
): Promise<'ok' | 'invalid' | 'error'> {
  try {
    const dataMap: Record<string, string> = {};
    if (payload.data) {
      for (const [k, v] of Object.entries(payload.data)) {
        if (v !== undefined && v !== null) {
          dataMap[k] = String(v);
        }
      }
    }

    const res = await fetch(
      `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/messages:send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token: deviceToken,
            notification: {
              title: payload.title,
              body: payload.body,
            },
            data: dataMap,
            android: {
              priority: 'HIGH',
              notification: {
                channel_id: payload.channelId || 'eraspin_invites',
                sound: 'default',
                color: '#ec4899',
              },
            },
            apns: {
              payload: {
                aps: {
                  sound: 'default',
                },
              },
            },
          },
        }),
      }
    );

    if (res.ok) return 'ok';

    const errBody: any = await res.json().catch(() => null);
    const errCode =
      errBody?.error?.details?.[0]?.errorCode ||
      errBody?.error?.status ||
      '';
    if (
      res.status === 404 ||
      errCode === 'UNREGISTERED' ||
      errCode === 'INVALID_ARGUMENT' ||
      errCode === 'NOT_FOUND'
    ) {
      return 'invalid';
    }
    console.warn('[pushService] FCM error:', res.status, errCode || errBody?.error?.message);
    return 'error';
  } catch (err: any) {
    console.warn('[pushService] Network error sending push:', err?.message);
    return 'error';
  }
}

export async function sendPushToUser(
  userId: number,
  payload: PushMessagePayload
): Promise<{ sent: number; failed: number }> {
  const sa = loadServiceAccount();
  if (!sa) return { sent: 0, failed: 0 };

  try {
    const [rows]: any = await pool.query(
      'SELECT token FROM user_push_tokens WHERE user_id = ?',
      [userId]
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      console.log(`[pushService] No registered push tokens for user ${userId}`);
      return { sent: 0, failed: 0 };
    }

    const accessToken = await getFcmAccessToken(sa);
    if (!accessToken) return { sent: 0, failed: rows.length };

    let sent = 0;
    let failed = 0;
    const staleTokens: string[] = [];

    for (const row of rows) {
      const outcome = await sendToToken(sa, accessToken, String(row.token), payload);
      if (outcome === 'ok') {
        sent += 1;
      } else {
        failed += 1;
        if (outcome === 'invalid') staleTokens.push(String(row.token));
      }
    }

    if (staleTokens.length > 0) {
      await pool.query('DELETE FROM user_push_tokens WHERE token IN (?)', [staleTokens]).catch(() => {});
    }

    console.log(`[pushService] Push to user ${userId} (${payload.data?.type || 'generic'}): sent=${sent}, failed=${failed}`);
    return { sent, failed };
  } catch (err: any) {
    console.warn('[pushService] sendPushToUser warning:', err?.message);
    return { sent: 0, failed: 0 };
  }
}

export async function sendPushToAllUsers(
  payload: PushMessagePayload & { excludeVersion?: string | null; onlyNative?: boolean }
): Promise<{ configured: boolean; sent: number; failed: number; totalTokens: number }> {
  const sa = loadServiceAccount();
  if (!sa) return { configured: false, sent: 0, failed: 0, totalTokens: 0 };

  let query = 'SELECT token FROM user_push_tokens WHERE 1=1';
  const params: any[] = [];
  if (payload.onlyNative) {
    query += " AND platform IN ('android', 'ios')";
  }
  if (payload.excludeVersion) {
    query += ' AND (app_version IS NULL OR app_version != ?)';
    params.push(payload.excludeVersion.replace(/^v/i, '').trim());
  }

  const [rows]: any = await pool.query(query, params);
  if (!Array.isArray(rows) || rows.length === 0) {
    return { configured: true, sent: 0, failed: 0, totalTokens: 0 };
  }

  const accessToken = await getFcmAccessToken(sa);
  if (!accessToken) {
    return { configured: true, sent: 0, failed: rows.length, totalTokens: rows.length };
  }

  let sent = 0;
  let failed = 0;
  const staleTokens: string[] = [];

  for (const row of rows) {
    const outcome = await sendToToken(sa, accessToken, String(row.token), payload);
    if (outcome === 'ok') {
      sent += 1;
    } else {
      failed += 1;
      if (outcome === 'invalid') staleTokens.push(String(row.token));
    }
  }

  if (staleTokens.length > 0) {
    await pool.query('DELETE FROM user_push_tokens WHERE token IN (?)', [staleTokens]).catch(() => {});
  }

  return { configured: true, sent, failed, totalTokens: rows.length };
}

/**
 * Sends an app-update push notification strictly to native devices running an OLDER semver
 * than targetVersion that have NOT already been notified for targetVersion (unless forceResend).
 */
export async function sendUpdatePushToOutdatedUsers(options: {
  targetVersion: string;
  customMessage?: string | null;
  forceResend?: boolean;
}): Promise<{ configured: boolean; sent: number; failed: number; totalTokens: number }> {
  const sa = loadServiceAccount();
  if (!sa) return { configured: false, sent: 0, failed: 0, totalTokens: 0 };

  const cleanVersion = options.targetVersion.replace(/^v/i, '').trim();
  const [rows]: any = await pool.query(
    `SELECT token, app_version, last_notified_version
     FROM user_push_tokens
     WHERE platform IN ('android', 'ios')`
  );

  const eligible = (Array.isArray(rows) ? rows : []).filter((row: any) => {
    const devVer = row.app_version ? String(row.app_version).trim() : null;
    if (devVer && compareSemver(devVer, cleanVersion) >= 0) {
      return false; // Already on targetVersion or newer
    }
    if (!options.forceResend && row.last_notified_version && String(row.last_notified_version).trim() === cleanVersion) {
      return false; // Already notified about this exact version
    }
    return true;
  });

  if (eligible.length === 0) {
    return { configured: true, sent: 0, failed: 0, totalTokens: 0 };
  }

  const accessToken = await getFcmAccessToken(sa);
  if (!accessToken) {
    return { configured: true, sent: 0, failed: eligible.length, totalTokens: eligible.length };
  }

  const payload: PushMessagePayload = {
    title: `🚀 ¡EraSpin v${cleanVersion} disponible!`,
    body:
      options.customMessage?.trim() ||
      'Toca aquí para descargar la nueva versión directo dentro de la app.',
    channelId: 'eraspin_updates',
    data: {
      type: 'app_update',
      version: cleanVersion,
    },
  };

  let sent = 0;
  let failed = 0;
  const staleTokens: string[] = [];
  const notifiedTokens: string[] = [];

  for (const row of eligible) {
    const tok = String(row.token);
    const outcome = await sendToToken(sa, accessToken, tok, payload);
    if (outcome === 'ok') {
      sent += 1;
      notifiedTokens.push(tok);
    } else {
      failed += 1;
      if (outcome === 'invalid') staleTokens.push(tok);
    }
  }

  if (notifiedTokens.length > 0) {
    await pool
      .query('UPDATE user_push_tokens SET last_notified_version = ? WHERE token IN (?)', [
        cleanVersion,
        notifiedTokens,
      ])
      .catch(() => {});
  }
  if (staleTokens.length > 0) {
    await pool.query('DELETE FROM user_push_tokens WHERE token IN (?)', [staleTokens]).catch(() => {});
  }

  console.log(
    `[pushService] Update push v${cleanVersion}: sent=${sent}, failed=${failed}, eligible=${eligible.length}`
  );
  return { configured: true, sent, failed, totalTokens: eligible.length };
}

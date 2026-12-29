import { getPublicAppUrl } from '../config/api';

const REFERRAL_STORAGE_KEY = 'eraspin_pending_ref_v1';

export function savePendingReferralTag(rawTag: string): void {
  const clean = rawTag.trim().slice(0, 40);
  if (!clean || clean.length < 3) return;
  try {
    localStorage.setItem(REFERRAL_STORAGE_KEY, clean);
  } catch {
    // ignore storage restriction
  }
}

export function getPendingReferralTag(): string | null {
  try {
    const val = localStorage.getItem(REFERRAL_STORAGE_KEY);
    return val && val.trim().length >= 3 ? val.trim() : null;
  } catch {
    return null;
  }
}

export function clearPendingReferralTag(): void {
  try {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function buildReferralUrl(friendTag: string): string {
  return `${getPublicAppUrl()}/?ref=${encodeURIComponent(friendTag)}`;
}

export async function shareReferralInvite(user: {
  displayName: string;
  friendTag: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  const url = buildReferralUrl(user.friendTag);
  const text = `🎵 ¡Juega EraSpin conmigo! Regístrate con mi link de invitación y AMBOS ganamos +250 SpinCoins 🪙 gratis para desbloquear avatares animados y confetti:\n${url}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `EraSpin — Invitación de ${user.displayName} (+250 🪙)`,
        text,
        url,
      });
      return 'shared';
    } catch {
      // user cancelled or unsupported -> fall back to clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

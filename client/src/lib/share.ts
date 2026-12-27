export interface SharePayload {
  title: string;
  text: string;
  url?: string;
}

export async function shareMatchResult(
  payload: SharePayload
): Promise<'shared' | 'copied' | 'cancelled' | 'error'> {
  const fullText = payload.url && !payload.text.includes(payload.url)
    ? `${payload.text}\n${payload.url}`
    : payload.text;

  // 1. Native Share Sheet on Android / iOS / Mobile Browsers
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      });
      return 'shared';
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if share failed
    }
  }

  // 2. Fallback: copy shareable summary to clipboard
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(fullText);
      return 'copied';
    }
  } catch {
    // ignore
  }

  return 'error';
}

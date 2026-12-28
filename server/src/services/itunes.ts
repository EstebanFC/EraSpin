export interface iTunesTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  previewUrl: string;
  artworkUrl100: string;
  artworkUrl600?: string;
  releaseDate?: string;
}

// In-memory cache for iTunes lookups to avoid rate limiting and speed up rounds
const itunesCache = new Map<string, iTunesTrack | null>();

function normalizeMatchText(str: string): string {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapRatio(expected: string, actual: string): number {
  const expTokens = new Set(normalizeMatchText(expected).split(' ').filter((t) => t.length > 1));
  const actTokens = new Set(normalizeMatchText(actual).split(' ').filter((t) => t.length > 1));
  if (expTokens.size === 0 || actTokens.size === 0) {
    return normalizeMatchText(expected) === normalizeMatchText(actual) ? 1 : 0;
  }
  let matches = 0;
  for (const t of expTokens) {
    if (actTokens.has(t)) matches++;
  }
  return matches / expTokens.size;
}

const BAD_VERSION_PATTERN = /\b(karaoke|tribute|instrumental|8-bit|lullaby|piano version|cover version|ringtone|made famous)\b/i;
const ALT_VERSION_PATTERN = /\b(remix|urban mix|club mix|extended mix|live|en vivo|world tour|acoustic|acustico|sped up|slowed|chopped|radio edit)\b/i;

function scoreCandidate(
  expectedTitle: string,
  expectedArtist: string,
  actualTitle: string,
  actualArtist: string
): number {
  const ntE = normalizeMatchText(expectedTitle);
  const ntA = normalizeMatchText(actualTitle);
  const naE = normalizeMatchText(expectedArtist);
  const naA = normalizeMatchText(actualArtist);

  if (!ntE || !ntA) return -1;

  // Reject clear mismatches on title (prevents e.g. "Safaera" matching "Si Veo a Tu Mamá")
  const titleRatio = tokenOverlapRatio(expectedTitle, actualTitle);
  const exactTitle = ntA === ntE;
  const containsTitle = ntA.includes(ntE) || ntE.includes(ntA);
  if (!exactTitle && !containsTitle && titleRatio < 0.65) {
    return -1;
  }

  // Verify artist compatibility
  const primaryArtist = normalizeMatchText(expectedArtist.split(/&|,|feat\.?|ft\.?|x\s/i)[0] || expectedArtist);
  const artistRatio = tokenOverlapRatio(expectedArtist, actualArtist);
  const artistMatches =
    (primaryArtist.length >= 2 && (naA.includes(primaryArtist) || primaryArtist.includes(naA))) ||
    artistRatio >= 0.5;
  if (!artistMatches) {
    return -1;
  }

  let score = 0;
  if (exactTitle) score += 60;
  else if (ntA.startsWith(ntE)) score += 45;
  else if (containsTitle) score += 35;
  score += Math.round(titleRatio * 30);

  if (naA === naE) score += 30;
  else if (primaryArtist && naA.includes(primaryArtist)) score += 20;
  else score += Math.round(artistRatio * 15);

  // Penalize karaoke / tribute / cover unless requested in expectedTitle
  if (BAD_VERSION_PATTERN.test(actualTitle) && !BAD_VERSION_PATTERN.test(expectedTitle)) {
    score -= 40;
  }
  if (BAD_VERSION_PATTERN.test(actualArtist) && !BAD_VERSION_PATTERN.test(expectedArtist)) {
    score -= 40;
  }
  if (ALT_VERSION_PATTERN.test(actualTitle) && !ALT_VERSION_PATTERN.test(expectedTitle)) {
    score -= 22;
  }

  return score;
}

/**
 * Validates whether an audio preview URL is alive (status 200/206)
 * Apple CDN frequently expires/rotates preview links resulting in 404s.
 */
export async function isAudioUrlAlive(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok || res.status === 206 || res.status === 302;
  } catch {
    return false;
  }
}

/**
 * Searches iTunes and Deezer dynamically for fresh 30-second audio previews.
 * Strictly verifies title + artist match so it NEVER substitutes a different song.
 */
export async function resolveLiveAudioPreview(
  title: string,
  artist: string
): Promise<{ previewUrl: string; coverUrl?: string } | null> {
  const cacheKey = `search:${normalizeMatchText(title)}_${normalizeMatchText(artist)}`;
  if (itunesCache.has(cacheKey)) {
    const cached = itunesCache.get(cacheKey);
    return cached ? { previewUrl: cached.previewUrl, coverUrl: cached.artworkUrl600 || cached.artworkUrl100 } : null;
  }

  const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
  const cleanArtist = artist.split(/&|feat|ft\./i)[0].trim();
  const query = encodeURIComponent(`${cleanTitle} ${cleanArtist}`);

  // 1. Search Apple iTunes Search API with strict title+artist scoring
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${query}&entity=song&limit=10`);
    if (res.ok) {
      const data: any = await res.json();
      const candidates: any[] = Array.isArray(data.results) ? data.results : [];
      let best: any = null;
      let bestScore = -1;

      for (const cand of candidates) {
        if (!cand?.previewUrl) continue;
        const s = scoreCandidate(title, artist, cand.trackName || '', cand.artistName || '');
        if (s > bestScore) {
          bestScore = s;
          best = cand;
        }
      }

      if (best && bestScore >= 40) {
        const track: iTunesTrack = {
          trackId: best.trackId,
          trackName: best.trackName,
          artistName: best.artistName,
          previewUrl: best.previewUrl,
          artworkUrl100: best.artworkUrl100,
          artworkUrl600: best.artworkUrl100 ? best.artworkUrl100.replace('100x100bb', '600x600bb') : undefined,
          releaseDate: best.releaseDate,
        };
        itunesCache.set(cacheKey, track);
        return {
          previewUrl: track.previewUrl,
          coverUrl: track.artworkUrl600 || track.artworkUrl100,
        };
      }
    }
  } catch (err) {
    console.warn(`[iTunes Search] Fallback error for ${title} - ${artist}:`, err);
  }

  // 2. Search Deezer API fallback with strict title+artist scoring
  try {
    const res = await fetch(`https://api.deezer.com/search?q=${query}&limit=10`);
    if (res.ok) {
      const data: any = await res.json();
      const candidates: any[] = Array.isArray(data.data) ? data.data : [];
      let best: any = null;
      let bestScore = -1;

      for (const cand of candidates) {
        if (!cand?.preview) continue;
        const s = scoreCandidate(title, artist, cand.title || '', cand.artist?.name || '');
        if (s > bestScore) {
          bestScore = s;
          best = cand;
        }
      }

      if (best && bestScore >= 40) {
        const coverUrl = best.album?.cover_big || best.album?.cover_medium;
        itunesCache.set(cacheKey, {
          trackId: best.id || 0,
          trackName: best.title,
          artistName: best.artist?.name || artist,
          previewUrl: best.preview,
          artworkUrl100: coverUrl || '',
          artworkUrl600: coverUrl,
        });
        return {
          previewUrl: best.preview,
          coverUrl,
        };
      }
    }
  } catch (err) {
    console.warn(`[Deezer Search] Fallback error for ${title} - ${artist}:`, err);
  }

  return null;
}

export async function fetchTrackFromiTunes(
  externalTrackId?: string,
  title?: string,
  artist?: string
): Promise<iTunesTrack | null> {
  if (externalTrackId && itunesCache.has(externalTrackId)) {
    return itunesCache.get(externalTrackId) || null;
  }

  if (externalTrackId && /^\d+$/.test(externalTrackId)) {
    try {
      const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(externalTrackId)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data: any = await res.json();
        if (data.results && data.results.length > 0) {
          const item = data.results[0];
          const matchesExpected =
            !title || !artist || scoreCandidate(title, artist, item.trackName || '', item.artistName || '') >= 35;
          if (item.previewUrl && matchesExpected) {
            const track: iTunesTrack = {
              trackId: item.trackId,
              trackName: item.trackName,
              artistName: item.artistName,
              previewUrl: item.previewUrl,
              artworkUrl100: item.artworkUrl100,
              artworkUrl600: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb', '600x600bb') : undefined,
              releaseDate: item.releaseDate,
            };
            itunesCache.set(externalTrackId, track);
            return track;
          }
        }
      }
    } catch (err) {
      console.warn(`[iTunes API] Lookup error for ID ${externalTrackId}:`, err);
    }
  }

  // Fallback to strictly-matched title/artist search
  if (title && artist) {
    const live = await resolveLiveAudioPreview(title, artist);
    if (live) {
      const track: iTunesTrack = {
        trackId: Number(externalTrackId) || 0,
        trackName: title,
        artistName: artist,
        previewUrl: live.previewUrl,
        artworkUrl100: live.coverUrl || '',
        artworkUrl600: live.coverUrl,
      };
      if (externalTrackId) itunesCache.set(externalTrackId, track);
      return track;
    }
  }

  if (externalTrackId) itunesCache.set(externalTrackId, null);
  return null;
}

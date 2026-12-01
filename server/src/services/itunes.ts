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
 * Self-heals when Apple or Deezer rotates their CDN clusters.
 */
export async function resolveLiveAudioPreview(
  title: string,
  artist: string
): Promise<{ previewUrl: string; coverUrl?: string } | null> {
  const cacheKey = `search:${title.toLowerCase()}_${artist.toLowerCase()}`;
  if (itunesCache.has(cacheKey)) {
    const cached = itunesCache.get(cacheKey);
    return cached ? { previewUrl: cached.previewUrl, coverUrl: cached.artworkUrl600 || cached.artworkUrl100 } : null;
  }

  // 1. Search Apple iTunes Search API
  try {
    const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
    const cleanArtist = artist.split(/&|feat|ft\./i)[0].trim();
    const query = encodeURIComponent(`${cleanTitle} ${cleanArtist}`);
    const res = await fetch(`https://itunes.apple.com/search?term=${query}&entity=song&limit=3`);
    if (res.ok) {
      const data: any = await res.json();
      if (data.results && data.results.length > 0) {
        const match = data.results.find((r: any) => r.previewUrl) || data.results[0];
        if (match && match.previewUrl) {
          const track: iTunesTrack = {
            trackId: match.trackId,
            trackName: match.trackName,
            artistName: match.artistName,
            previewUrl: match.previewUrl,
            artworkUrl100: match.artworkUrl100,
            artworkUrl600: match.artworkUrl100 ? match.artworkUrl100.replace('100x100bb', '600x600bb') : undefined,
            releaseDate: match.releaseDate,
          };
          itunesCache.set(cacheKey, track);
          return {
            previewUrl: track.previewUrl,
            coverUrl: track.artworkUrl600 || track.artworkUrl100,
          };
        }
      }
    }
  } catch (err) {
    console.warn(`[iTunes Search] Fallback error for ${title} - ${artist}:`, err);
  }

  // 2. Search Deezer API fallback
  try {
    const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
    const cleanArtist = artist.split(/&|feat|ft\./i)[0].trim();
    const query = encodeURIComponent(`${cleanTitle} ${cleanArtist}`);
    const res = await fetch(`https://api.deezer.com/search?q=${query}&limit=3`);
    if (res.ok) {
      const data: any = await res.json();
      if (data.data && data.data.length > 0) {
        const match = data.data.find((d: any) => d.preview) || data.data[0];
        if (match && match.preview) {
          return {
            previewUrl: match.preview,
            coverUrl: match.album?.cover_big || match.album?.cover_medium,
          };
        }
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

  if (externalTrackId) {
    try {
      const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(externalTrackId)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data: any = await res.json();
        if (data.results && data.results.length > 0) {
          const item = data.results[0];
          if (item.previewUrl) {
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

  // Fallback to title/artist search if lookup returned no results or had no preview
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

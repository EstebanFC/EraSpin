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

export async function fetchTrackFromiTunes(externalTrackId: string): Promise<iTunesTrack | null> {
  if (itunesCache.has(externalTrackId)) {
    return itunesCache.get(externalTrackId) || null;
  }

  try {
    const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(externalTrackId)}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`[iTunes API] Lookup failed with status ${res.status} for ID: ${externalTrackId}`);
      return null;
    }

    const data: any = await res.json();
    if (!data.results || data.results.length === 0) {
      console.warn(`[iTunes API] No track found for ID: ${externalTrackId}`);
      itunesCache.set(externalTrackId, null);
      return null;
    }

    const item = data.results[0];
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
  } catch (err) {
    console.error(`[iTunes API] Error fetching track ${externalTrackId}:`, err);
    return null;
  }
}

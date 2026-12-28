import fs from 'fs';
import path from 'path';

const SCHEMA_PATH = path.resolve(__dirname, '../../schema.sql');

interface SongRow {
  lineIndex: number;
  id: number;
  title: string;
  artist: string;
  releaseYear: number;
  provider: string;
  externalTrackId: string;
  previewUrl: string;
  coverUrl: string;
  difficulty: number;
  isActive: number;
  createdAt: string;
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlap(a: string, b: string): number {
  const ta = new Set(normalize(a).split(' ').filter((t) => t.length > 1));
  const tb = new Set(normalize(b).split(' ').filter((t) => t.length > 1));
  if (ta.size === 0 || tb.size === 0) return normalize(a) === normalize(b) ? 1 : 0;
  let hits = 0;
  for (const t of ta) {
    if (tb.has(t)) hits++;
  }
  return hits / Math.min(ta.size, tb.size);
}

function isReasonableMatch(expectedTitle: string, expectedArtist: string, actualTitle: string, actualArtist: string): boolean {
  const ntE = normalize(expectedTitle);
  const ntA = normalize(actualTitle);
  const naE = normalize(expectedArtist);
  const naA = normalize(actualArtist);

  const titleMatch =
    ntE === ntA ||
    ntA.includes(ntE) ||
    ntE.includes(ntA) ||
    tokenOverlap(expectedTitle, actualTitle) >= 0.6;

  const firstArtist = normalize(expectedArtist.split(/&|,|feat\.?|ft\.?|x\s/i)[0] || expectedArtist);
  const artistMatch =
    naA.includes(firstArtist) ||
    firstArtist.includes(naA) ||
    tokenOverlap(expectedArtist, actualArtist) >= 0.5;

  return titleMatch && artistMatch;
}

function parseSqlValues(valuesPart: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inStr = false;
  for (let i = 0; i < valuesPart.length; i++) {
    const ch = valuesPart[i];
    if (inStr) {
      if (ch === '\\' && i + 1 < valuesPart.length) {
        cur += valuesPart[i + 1];
        i++;
      } else if (ch === "'" && valuesPart[i + 1] === "'") {
        cur += "'";
        i++;
      } else if (ch === "'") {
        inStr = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === "'") {
        inStr = true;
      } else if (ch === ',') {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  out.push(cur.trim());
  return out;
}

function loadSongsFromSchema(): { lines: string[]; songs: SongRow[] } {
  const raw = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const lines = raw.split(/\r?\n/);
  const songs: SongRow[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith('INSERT INTO `songs`')) continue;
    const m = line.match(/VALUES\s*\((.*)\);$/);
    if (!m) continue;
    const cols = parseSqlValues(m[1]);
    if (cols.length < 11) continue;
    songs.push({
      lineIndex: i,
      id: Number(cols[0]),
      title: cols[1],
      artist: cols[2],
      releaseYear: Number(cols[3]),
      provider: cols[4],
      externalTrackId: cols[5],
      previewUrl: cols[6],
      coverUrl: cols[7],
      difficulty: Number(cols[8]),
      isActive: Number(cols[9]),
      createdAt: cols[10],
    });
  }

  return { lines, songs };
}

async function audit() {
  const { songs } = loadSongsFromSchema();
  const activeSongs = songs.filter((s) => s.isActive === 1);
  console.log(`Total songs in schema.sql: ${songs.length} (active: ${activeSongs.length})`);

  const byProvider: Record<string, number> = {};
  for (const s of activeSongs) {
    byProvider[s.provider] = (byProvider[s.provider] || 0) + 1;
  }
  console.log('Providers:', byProvider);

  // 1. Check duplicate preview_url or duplicate external_track_id
  const previewMap = new Map<string, SongRow[]>();
  const extMap = new Map<string, SongRow[]>();
  for (const s of activeSongs) {
    if (s.previewUrl) {
      const basePreview = s.previewUrl.split('?')[0];
      const arr = previewMap.get(basePreview) || [];
      arr.push(s);
      previewMap.set(basePreview, arr);
    }
    if (s.externalTrackId) {
      const arr = extMap.get(s.externalTrackId) || [];
      arr.push(s);
      extMap.set(s.externalTrackId, arr);
    }
  }

  const dupPreviews = [...previewMap.entries()].filter(([, arr]) => arr.length > 1);
  console.log(`Duplicate preview URLs: ${dupPreviews.length}`);
  for (const [, arr] of dupPreviews.slice(0, 20)) {
    console.log('  DUP PREVIEW:', arr.map((x) => `#${x.id} "${x.title}" - ${x.artist}`).join(' | '));
  }

  const dupExts = [...extMap.entries()].filter(([, arr]) => arr.length > 1);
  console.log(`Duplicate external IDs: ${dupExts.length}`);
  for (const [extId, arr] of dupExts.slice(0, 20)) {
    console.log(`  DUP EXT ${extId}:`, arr.map((x) => `#${x.id} "${x.title}" - ${x.artist}`).join(' | '));
  }

  // 2. Audit iTunes tracks in batches of 150
  const itunesSongs = activeSongs.filter((s) => s.provider === 'itunes');
  const itunesMismatches: Array<{ song: SongRow; actualTitle: string; actualArtist: string }> = [];
  const itunesMissing: SongRow[] = [];

  for (let i = 0; i < itunesSongs.length; i += 150) {
    const batch = itunesSongs.slice(i, i + 150);
    const ids = batch.map((s) => s.externalTrackId).filter((id) => /^\d+$/.test(id));
    if (ids.length === 0) continue;
    const res = await fetch(`https://itunes.apple.com/lookup?id=${ids.join(',')}`);
    if (!res.ok) {
      console.warn(`iTunes lookup batch failed: ${res.status}`);
      continue;
    }
    const json: any = await res.json();
    const map = new Map<string, any>();
    for (const r of json.results || []) {
      if (r.trackId) map.set(String(r.trackId), r);
    }
    for (const s of batch) {
      const found = map.get(s.externalTrackId);
      if (!found) {
        itunesMissing.push(s);
      } else if (!isReasonableMatch(s.title, s.artist, found.trackName || '', found.artistName || '')) {
        itunesMismatches.push({
          song: s,
          actualTitle: found.trackName || '',
          actualArtist: found.artistName || '',
        });
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  console.log(`\niTunes audited: ${itunesSongs.length}`);
  console.log(`iTunes mismatches: ${itunesMismatches.length}`);
  for (const m of itunesMismatches) {
    console.log(
      `  [ITUNES MISMATCH] #${m.song.id} Expected: "${m.song.title}" - "${m.song.artist}" | Actual: "${m.actualTitle}" - "${m.actualArtist}"`
    );
  }
  console.log(`iTunes missing/deleted IDs: ${itunesMissing.length}`);
  for (const s of itunesMissing.slice(0, 25)) {
    console.log(`  [ITUNES MISSING] #${s.id} "${s.title}" - "${s.artist}" (${s.externalTrackId})`);
  }

  // 3. Audit Deezer tracks (concurrency 8)
  const deezerSongs = activeSongs.filter((s) => s.provider === 'deezer');
  const deezerMismatches: Array<{ song: SongRow; actualTitle: string; actualArtist: string }> = [];
  const deezerMissing: SongRow[] = [];

  for (let i = 0; i < deezerSongs.length; i += 10) {
    const batch = deezerSongs.slice(i, i + 10);
    await Promise.all(
      batch.map(async (s) => {
        const dzId = s.externalTrackId.replace(/^dz_/i, '');
        if (!/^\d+$/.test(dzId)) {
          deezerMissing.push(s);
          return;
        }
        try {
          const res = await fetch(`https://api.deezer.com/track/${dzId}`);
          if (!res.ok) {
            deezerMissing.push(s);
            return;
          }
          const data: any = await res.json();
          if (data.error || !data.title) {
            deezerMissing.push(s);
            return;
          }
          const actualTitle = String(data.title || '');
          const actualArtist = String(data.artist?.name || '');
          if (!isReasonableMatch(s.title, s.artist, actualTitle, actualArtist)) {
            deezerMismatches.push({ song: s, actualTitle, actualArtist });
          }
        } catch {
          deezerMissing.push(s);
        }
      })
    );
    await new Promise((r) => setTimeout(r, 150));
  }

  console.log(`\nDeezer audited: ${deezerSongs.length}`);
  console.log(`Deezer mismatches: ${deezerMismatches.length}`);
  for (const m of deezerMismatches) {
    console.log(
      `  [DEEZER MISMATCH] #${m.song.id} Expected: "${m.song.title}" - "${m.song.artist}" | Actual: "${m.actualTitle}" - "${m.actualArtist}"`
    );
  }
  console.log(`Deezer missing/error IDs: ${deezerMissing.length}`);
  for (const s of deezerMissing.slice(0, 25)) {
    console.log(`  [DEEZER MISSING] #${s.id} "${s.title}" - "${s.artist}" (${s.externalTrackId})`);
  }

  // 4. Also check suspicious years (<1950 or >2026)
  const badYears = activeSongs.filter((s) => s.releaseYear < 1950 || s.releaseYear > 2026);
  console.log(`\nSuspicious years: ${badYears.length}`);
  for (const s of badYears) {
    console.log(`  [BAD YEAR] #${s.id} "${s.title}" - "${s.artist}" (${s.releaseYear})`);
  }
}

audit().catch((err) => {
  console.error(err);
  process.exit(1);
});

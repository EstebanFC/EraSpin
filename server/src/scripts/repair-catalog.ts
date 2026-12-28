import fs from 'fs';
import path from 'path';

const SCHEMA_PATH = path.resolve(__dirname, '../../schema.sql');
const PATCHES_PATH = path.resolve(__dirname, '../config/catalogPatches.ts');

const TARGET_IDS = new Set([
  13, 16, 20, 25, 26, 27, 28, 29, 275, 276, 277, 278, 279, 890, 891, 892, 898,
]);

// Optional search query overrides for tricky titles
const QUERY_OVERRIDES: Record<number, { query: string; title: string; artist: string }> = {
  16: { query: 'Gimme Tha Power Molotov', title: 'Gimme Tha Power', artist: 'Molotov' },
  25: { query: 'DAKITI Bad Bunny Jhay Cortez', title: 'Dakiti', artist: 'Bad Bunny' },
  276: { query: 'Safaera Bad Bunny Jowell Randy Nengo Flow', title: 'Safaera', artist: 'Bad Bunny' },
  890: { query: 'APT. ROSE Bruno Mars', title: 'APT.', artist: 'Bruno Mars' },
  891: { query: 'Nxde (G)I-DLE', title: 'Nxde', artist: 'I-DLE' },
  892: { query: 'Queencard (G)I-DLE', title: 'Queencard', artist: 'I-DLE' },
  898: { query: 'The Power of Love Huey Lewis and the News', title: 'The Power of Love', artist: 'Huey Lewis' },
};

function normalize(str: string): string {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlap(expected: string, actual: string): number {
  const ta = new Set(normalize(expected).split(' ').filter((t) => t.length > 1));
  const tb = new Set(normalize(actual).split(' ').filter((t) => t.length > 1));
  if (ta.size === 0 || tb.size === 0) return normalize(expected) === normalize(actual) ? 1 : 0;
  let hits = 0;
  for (const t of ta) if (tb.has(t)) hits++;
  return hits / ta.size;
}

const BAD_PAT = /\b(karaoke|tribute|instrumental|8-bit|lullaby|piano version|cover version|ringtone|made famous)\b/i;
const ALT_PAT = /\b(remix|urban mix|club mix|extended mix|live|en vivo|world tour|acoustic|acustico|sped up|slowed|chopped)\b/i;

function scoreCandidate(expTitle: string, expArtist: string, actTitle: string, actArtist: string): number {
  const ntE = normalize(expTitle);
  const ntA = normalize(actTitle);
  const naE = normalize(expArtist);
  const naA = normalize(actArtist);
  if (!ntE || !ntA) return -1;

  const tRatio = tokenOverlap(expTitle, actTitle);
  const exactT = ntA === ntE;
  const contT = ntA.includes(ntE) || ntE.includes(ntA);
  if (!exactT && !contT && tRatio < 0.65) return -1;

  const firstArtist = normalize(expArtist.split(/&|,|feat\.?|ft\.?|x\s/i)[0] || expArtist);
  const aRatio = tokenOverlap(expArtist, actArtist);
  const artistOk = (firstArtist.length >= 2 && (naA.includes(firstArtist) || firstArtist.includes(naA))) || aRatio >= 0.5;
  if (!artistOk) return -1;

  let s = 0;
  if (exactT) s += 60;
  else if (ntA.startsWith(ntE)) s += 45;
  else if (contT) s += 35;
  s += Math.round(tRatio * 30);
  if (naA === naE) s += 30;
  else if (firstArtist && naA.includes(firstArtist)) s += 20;
  else s += Math.round(aRatio * 15);

  if (BAD_PAT.test(actTitle) && !BAD_PAT.test(expTitle)) s -= 40;
  if (BAD_PAT.test(actArtist) && !BAD_PAT.test(expArtist)) s -= 40;
  if (ALT_PAT.test(actTitle) && !ALT_PAT.test(expTitle)) s -= 25;
  return s;
}

function sqlEsc(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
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
      if (ch === "'") inStr = true;
      else if (ch === ',') {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

async function searchVerifiedTrack(id: number, title: string, artist: string) {
  const ov = QUERY_OVERRIDES[id];
  const searchQuery = ov ? ov.query : `${title.replace(/\(.*?\)/g, '').trim()} ${artist.split(/&|feat|ft\./i)[0].trim()}`;
  const matchTitle = ov ? ov.title : title;
  const matchArtist = ov ? ov.artist : artist;

  // Try US & MX storefronts on iTunes
  for (const country of ['MX', 'US']) {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(searchQuery)}&entity=song&country=${country}&limit=15`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const json: any = await res.json();
    let best: any = null;
    let bestScore = -1;
    for (const c of json.results || []) {
      if (!c?.previewUrl || !c?.trackId) continue;
      const sc = scoreCandidate(matchTitle, matchArtist, c.trackName || '', c.artistName || '');
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    if (best && bestScore >= 40) {
      return {
        provider: 'itunes' as const,
        externalTrackId: String(best.trackId),
        previewUrl: String(best.previewUrl),
        coverUrl: String(best.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        matchedTitle: String(best.trackName),
        matchedArtist: String(best.artistName),
      };
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  // Fallback to Deezer search strictly matched
  const dzRes = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(searchQuery)}&limit=10`);
  if (dzRes.ok) {
    const json: any = await dzRes.json();
    let best: any = null;
    let bestScore = -1;
    for (const c of json.data || []) {
      if (!c?.preview || !c?.id) continue;
      const sc = scoreCandidate(matchTitle, matchArtist, c.title || '', c.artist?.name || '');
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    if (best && bestScore >= 40) {
      return {
        provider: 'deezer' as const,
        externalTrackId: `dz_${best.id}`,
        previewUrl: String(best.preview),
        coverUrl: String(best.album?.cover_xl || best.album?.cover_big || ''),
        matchedTitle: String(best.title),
        matchedArtist: String(best.artist?.name || artist),
      };
    }
  }

  return null;
}

async function run() {
  const raw = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const lines = raw.split(/\r?\n/);
  const patches: Array<{
    id: number;
    title: string;
    artist: string;
    provider: string;
    externalTrackId: string;
    previewUrl: string;
    coverUrl: string;
  }> = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith('INSERT INTO `songs`')) continue;
    const m = line.match(/VALUES\s*\((.*)\);$/);
    if (!m) continue;
    const cols = parseSqlValues(m[1]);
    const id = Number(cols[0]);
    if (!TARGET_IDS.has(id)) continue;

    const title = cols[1];
    const artist = cols[2];
    const releaseYear = Number(cols[3]);
    const difficulty = Number(cols[8]);
    const isActive = Number(cols[9]);
    const createdAt = cols[10];

    const found = await searchVerifiedTrack(id, title, artist);
    if (!found) {
      console.warn(`❌ Could not resolve verified track for #${id} "${title}" - "${artist}"`);
      continue;
    }

    console.log(
      `✅ Fixed #${id} "${title}" - "${artist}" -> [${found.provider}:${found.externalTrackId}] "${found.matchedTitle}" - "${found.matchedArtist}"`
    );

    lines[i] =
      `INSERT INTO \`songs\` (\`id\`, \`title\`, \`artist\`, \`release_year\`, \`api_provider\`, \`external_track_id\`, \`preview_url\`, \`cover_url\`, \`difficulty\`, \`is_active\`, \`created_at\`) VALUES (${id}, '${sqlEsc(title)}', '${sqlEsc(artist)}', ${releaseYear}, '${found.provider}', '${sqlEsc(found.externalTrackId)}', '${sqlEsc(found.previewUrl)}', '${sqlEsc(found.coverUrl)}', ${difficulty}, ${isActive}, '${sqlEsc(createdAt)}');`;

    patches.push({
      id,
      title,
      artist,
      provider: found.provider,
      externalTrackId: found.externalTrackId,
      previewUrl: found.previewUrl,
      coverUrl: found.coverUrl,
    });

    await new Promise((r) => setTimeout(r, 300));
  }

  fs.writeFileSync(SCHEMA_PATH, lines.join('\n'), 'utf8');

  const patchTs = `// Auto-generated verified catalog patches applied on startup so existing production DBs self-heal
export interface SongCatalogPatch {
  id: number;
  title: string;
  artist: string;
  provider: 'itunes' | 'deezer';
  externalTrackId: string;
  previewUrl: string;
  coverUrl: string;
}

export const SONG_CATALOG_PATCHES: SongCatalogPatch[] = ${JSON.stringify(patches, null, 2)};
`;
  fs.writeFileSync(PATCHES_PATH, patchTs, 'utf8');
  console.log(`\n🎉 Patched ${patches.length} tracks in schema.sql & catalogPatches.ts!`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

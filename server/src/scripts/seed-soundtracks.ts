import fs from 'node:fs';
import path from 'node:path';

interface CuratedSoundtrack {
  searchTerm: string;
  title: string;
  artist: string;
  year: number;
}

const SOUNDTRACKS: CuratedSoundtrack[] = [
  { searchTerm: 'My Heart Will Go On Celine Dion', title: 'My Heart Will Go On', artist: 'Céline Dion', year: 1997 },
  { searchTerm: 'Eye of the Tiger Survivor', title: 'Eye of the Tiger', artist: 'Survivor', year: 1982 },
  { searchTerm: 'Footloose Kenny Loggins', title: 'Footloose', artist: 'Kenny Loggins', year: 1984 },
  { searchTerm: 'Danger Zone Kenny Loggins', title: 'Danger Zone', artist: 'Kenny Loggins', year: 1986 },
  { searchTerm: 'Take My Breath Away Berlin', title: 'Take My Breath Away', artist: 'Berlin', year: 1986 },
  { searchTerm: 'Ghostbusters Ray Parker Jr', title: 'Ghostbusters', artist: 'Ray Parker Jr.', year: 1984 },
  { searchTerm: 'The Power of Love Huey Lewis', title: 'The Power of Love', artist: 'Huey Lewis & The News', year: 1985 },
  { searchTerm: 'Dont You Forget About Me Simple Minds', title: "Don't You (Forget About Me)", artist: 'Simple Minds', year: 1985 },
  { searchTerm: 'I Will Always Love You Whitney Houston', title: 'I Will Always Love You', artist: 'Whitney Houston', year: 1992 },
  { searchTerm: 'Circle of Life Elton John', title: 'Circle of Life', artist: 'Elton John', year: 1994 },
  { searchTerm: 'Hakuna Matata Lion King', title: 'Hakuna Matata', artist: 'Nathan Lane & Ernie Sabella', year: 1994 },
  { searchTerm: 'Kiss from a Rose Seal', title: 'Kiss from a Rose', artist: 'Seal', year: 1994 },
  { searchTerm: 'Ill Be There for You The Rembrandts', title: "I'll Be There for You", artist: 'The Rembrandts', year: 1995 },
  { searchTerm: 'Gangstas Paradise Coolio', title: "Gangsta's Paradise", artist: 'Coolio', year: 1995 },
  { searchTerm: 'Youve Got a Friend in Me Randy Newman', title: "You've Got a Friend in Me", artist: 'Randy Newman', year: 1995 },
  { searchTerm: 'Men in Black Will Smith', title: 'Men in Black', artist: 'Will Smith', year: 1997 },
  { searchTerm: 'I Dont Want to Miss a Thing Aerosmith', title: "I Don't Want to Miss a Thing", artist: 'Aerosmith', year: 1998 },
  { searchTerm: 'All Star Smash Mouth', title: 'All Star', artist: 'Smash Mouth', year: 1999 },
  { searchTerm: 'Hedwigs Theme John Williams', title: "Hedwig's Theme (Harry Potter)", artist: 'John Williams', year: 2001 },
  { searchTerm: 'The Imperial March John Williams', title: 'The Imperial March (Star Wars)', artist: 'John Williams', year: 1980 },
  { searchTerm: 'Hes a Pirate Klaus Badelt Hans Zimmer', title: "He's a Pirate (Piratas del Caribe)", artist: 'Klaus Badelt & Hans Zimmer', year: 2003 },
  { searchTerm: 'Time Hans Zimmer Inception', title: 'Time (Inception)', artist: 'Hans Zimmer', year: 2010 },
  { searchTerm: 'Main Title Ramin Djawadi Game of Thrones', title: 'Main Title (Game of Thrones)', artist: 'Ramin Djawadi', year: 2011 },
  { searchTerm: 'A Thousand Years Christina Perri', title: 'A Thousand Years', artist: 'Christina Perri', year: 2011 },
  { searchTerm: 'Skyfall Adele', title: 'Skyfall', artist: 'Adele', year: 2012 },
  { searchTerm: 'Let It Go Idina Menzel Frozen', title: 'Let It Go', artist: 'Idina Menzel', year: 2013 },
  { searchTerm: 'Happy Pharrell Williams', title: 'Happy', artist: 'Pharrell Williams', year: 2013 },
  { searchTerm: 'See You Again Wiz Khalifa Charlie Puth', title: 'See You Again', artist: 'Wiz Khalifa feat. Charlie Puth', year: 2015 },
  { searchTerm: 'Cant Stop the Feeling Justin Timberlake', title: "Can't Stop the Feeling!", artist: 'Justin Timberlake', year: 2016 },
  { searchTerm: 'City of Stars Ryan Gosling Emma Stone', title: 'City of Stars (La La Land)', artist: 'Ryan Gosling & Emma Stone', year: 2016 },
  { searchTerm: 'How Far Ill Go Auli Cravalho Moana', title: "How Far I'll Go (Moana)", artist: "Auli'i Cravalho", year: 2016 },
  { searchTerm: 'Remember Me Ernesto de la Cruz Coco', title: 'Remember Me (Coco)', artist: 'Benjamin Bratt', year: 2017 },
  { searchTerm: 'Recuerdame Carlos Rivera Coco', title: 'Recuérdame (Coco)', artist: 'Carlos Rivera', year: 2017 },
  { searchTerm: 'Shallow Lady Gaga Bradley Cooper', title: 'Shallow', artist: 'Lady Gaga & Bradley Cooper', year: 2018 },
  { searchTerm: 'Sunflower Post Malone Swae Lee', title: 'Sunflower', artist: 'Post Malone & Swae Lee', year: 2018 },
  { searchTerm: 'No Time to Die Billie Eilish', title: 'No Time to Die', artist: 'Billie Eilish', year: 2020 },
  { searchTerm: 'We Dont Talk About Bruno Encanto', title: "We Don't Talk About Bruno", artist: 'Carolina Gaitán & Elenco Encanto', year: 2021 },
  { searchTerm: 'Hold My Hand Lady Gaga Top Gun', title: 'Hold My Hand (Top Gun: Maverick)', artist: 'Lady Gaga', year: 2022 },
  { searchTerm: 'Peaches Jack Black Super Mario', title: 'Peaches (Super Mario Bros.)', artist: 'Jack Black', year: 2023 },
  { searchTerm: 'What Was I Made For Billie Eilish Barbie', title: 'What Was I Made For? (Barbie)', artist: 'Billie Eilish', year: 2023 },
  { searchTerm: 'Dance the Night Dua Lipa Barbie', title: 'Dance the Night (Barbie)', artist: 'Dua Lipa', year: 2023 },
  { searchTerm: 'Running Up That Hill Kate Bush', title: 'Running Up That Hill (Stranger Things)', artist: 'Kate Bush', year: 1985 },
];

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function sqlEscape(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function fetchItunes(term: string) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=5`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data: any = await res.json();
  const match = (data.results || []).find((r: any) => r.previewUrl && r.trackId);
  if (!match) return null;
  const cover = match.artworkUrl100
    ? String(match.artworkUrl100).replace('100x100bb', '600x600bb')
    : '';
  return {
    trackId: String(match.trackId),
    previewUrl: String(match.previewUrl),
    coverUrl: cover,
  };
}

async function main() {
  const schemaPath = path.resolve(process.cwd(), 'schema.sql');
  const rawSql = fs.readFileSync(schemaPath, 'utf8');
  const lines = rawSql.split(/\r?\n/);

  if (rawSql.includes("'cine-series'")) {
    console.log('Genre cine-series already exists in schema.sql. Aborting to avoid duplicates.');
    return;
  }

  // Parse existing songs in schema.sql to avoid collisions
  const existingByKey = new Map<string, number>();
  const existingTrackIds = new Set<string>();
  let maxSongId = 0;

  const songRegex =
    /^INSERT INTO `songs` .*? VALUES \((\d+), '((?:\\'|[^'])*)', '((?:\\'|[^'])*)', (\d+), '([^']*)', '([^']*)'/;

  for (const line of lines) {
    const m = line.match(songRegex);
    if (m) {
      const id = Number(m[1]);
      const title = m[2].replace(/\\'/g, "'");
      const artist = m[3].replace(/\\'/g, "'");
      const trackId = m[6];
      if (id > maxSongId) maxSongId = id;
      existingByKey.set(`${norm(title)}|${norm(artist)}`, id);
      existingTrackIds.add(trackId);
    }
  }

  console.log(`Parsed schema.sql: maxSongId=${maxSongId}, existingSongs=${existingByKey.size}`);

  const GENRE_ID = 14;
  const nowSql = '2026-12-27 22:00:00';
  const genreLine = `INSERT INTO \`genres\` (\`id\`, \`name\`, \`slug\`, \`icon\`, \`is_active\`, \`created_at\`) VALUES (${GENRE_ID}, 'Cine y Series', 'cine-series', '🎬', 1, '${nowSql}');`;

  const newSongLines: string[] = [];
  const newSongGenreLines: string[] = [];
  let nextId = maxSongId + 1;
  let linkedExisting = 0;
  let addedNew = 0;

  for (const item of SOUNDTRACKS) {
    const baseKey = `${norm(item.title.replace(/\(.*?\)/g, ''))}|${norm(item.artist.split(/&|feat/i)[0])}`;
    const exactKey = `${norm(item.title)}|${norm(item.artist)}`;
    const existingId = existingByKey.get(exactKey) || existingByKey.get(baseKey);

    if (existingId) {
      newSongGenreLines.push(
        `INSERT INTO \`song_genres\` (\`song_id\`, \`genre_id\`) VALUES (${existingId}, ${GENRE_ID});`
      );
      linkedExisting++;
      console.log(`  [LINKED EXISTING #${existingId}] ${item.title} (${item.year})`);
      continue;
    }

    const itunes = await fetchItunes(item.searchTerm);
    if (!itunes) {
      console.warn(`  [SKIP - no iTunes preview] ${item.title}`);
      continue;
    }

    if (existingTrackIds.has(itunes.trackId)) {
      console.warn(`  [SKIP - duplicate trackId ${itunes.trackId}] ${item.title}`);
      continue;
    }

    const songId = nextId++;
    existingTrackIds.add(itunes.trackId);
    newSongLines.push(
      `INSERT INTO \`songs\` (\`id\`, \`title\`, \`artist\`, \`release_year\`, \`api_provider\`, \`external_track_id\`, \`preview_url\`, \`cover_url\`, \`difficulty\`, \`is_active\`, \`created_at\`) VALUES (${songId}, '${sqlEscape(item.title)}', '${sqlEscape(item.artist)}', ${item.year}, 'itunes', '${sqlEscape(itunes.trackId)}', '${sqlEscape(itunes.previewUrl)}', '${sqlEscape(itunes.coverUrl)}', 1, 1, '${nowSql}');`
    );
    newSongGenreLines.push(
      `INSERT INTO \`song_genres\` (\`song_id\`, \`genre_id\`) VALUES (${songId}, 1);`
    );
    newSongGenreLines.push(
      `INSERT INTO \`song_genres\` (\`song_id\`, \`genre_id\`) VALUES (${songId}, ${GENRE_ID});`
    );
    addedNew++;
    console.log(`  [ADDED #${songId}] ${item.title} - ${item.artist} (${item.year})`);

    // Gentle pacing for iTunes public rate limit
    await new Promise((r) => setTimeout(r, 140));
  }

  // Insert lines cleanly right after last genres, last songs, and last song_genres lines
  const lastGenreIdx = lines.reduce(
    (acc, l, idx) => (l.startsWith('INSERT INTO `genres`') ? idx : acc),
    -1
  );
  const lastSongIdx = lines.reduce(
    (acc, l, idx) => (l.startsWith('INSERT INTO `songs`') ? idx : acc),
    -1
  );
  const lastSongGenreIdx = lines.reduce(
    (acc, l, idx) => (l.startsWith('INSERT INTO `song_genres`') ? idx : acc),
    -1
  );

  if (lastGenreIdx === -1 || lastSongIdx === -1 || lastSongGenreIdx === -1) {
    throw new Error('Could not locate INSERT anchors in schema.sql');
  }

  // Splice from bottom to top so indices remain valid
  lines.splice(lastSongGenreIdx + 1, 0, ...newSongGenreLines);
  lines.splice(lastSongIdx + 1, 0, ...newSongLines);
  lines.splice(lastGenreIdx + 1, 0, genreLine);

  fs.writeFileSync(schemaPath, lines.join('\n'), 'utf8');
  console.log(
    `\n✅ Updated schema.sql! Genre #${GENRE_ID} (Cine y Series): +${addedNew} new songs, +${linkedExisting} linked existing songs.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

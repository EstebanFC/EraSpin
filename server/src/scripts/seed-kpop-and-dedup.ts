import { pool } from '../config/db.js';
import { normalizeString } from '../services/gameEngine.js';
import fs from 'fs';
import path from 'path';

interface SongCandidate {
  term: string;
  year: number;
  slugs: string[];
}

const KPOP_CATALOG: SongCandidate[] = [
  // ==========================================
  // 2ND GEN K-POP CLASSICS (2008 - 2015)
  // ==========================================
  { term: 'Nobody Wonder Girls', year: 2008, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Replay SHINee', year: 2008, slugs: ['kpop'] },
  { term: 'Haru Haru BIGBANG', year: 2008, slugs: ['kpop'] },
  { term: 'Gee Girls Generation', year: 2009, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Sorry Sorry Super Junior', year: 2009, slugs: ['kpop'] },
  { term: 'Ring Ding Dong SHINee', year: 2009, slugs: ['kpop'] },
  { term: 'Fire 2NE1', year: 2009, slugs: ['kpop'] },
  { term: 'Lucifer SHINee', year: 2010, slugs: ['kpop'] },
  { term: 'Good Day IU', year: 2010, slugs: ['kpop'] },
  { term: 'I Am the Best 2NE1', year: 2011, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Mr. Simple Super Junior', year: 2011, slugs: ['kpop'] },
  { term: 'Bubble Pop HyunA', year: 2011, slugs: ['kpop'] },
  { term: 'Gangnam Style PSY', year: 2012, slugs: ['kpop', 'pop-internacional', 'electronica-edm'] },
  { term: 'Fantastic Baby BIGBANG', year: 2012, slugs: ['kpop'] },
  { term: 'Gentleman PSY', year: 2013, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Growl EXO', year: 2013, slugs: ['kpop'] },
  { term: 'I Got a Boy Girls Generation', year: 2013, slugs: ['kpop'] },
  { term: 'Bang Bang Bang BIGBANG', year: 2015, slugs: ['kpop'] },
  { term: 'Call Me Baby EXO', year: 2015, slugs: ['kpop'] },

  // ==========================================
  // 3RD GEN K-POP LEGENDS (2015 - 2021)
  // ==========================================
  { term: 'I Need U BTS', year: 2015, slugs: ['kpop'] },
  { term: 'Just Right GOT7', year: 2015, slugs: ['kpop'] },
  { term: 'Blood Sweat Tears BTS', year: 2016, slugs: ['kpop'] },
  { term: 'Boombayah BLACKPINK', year: 2016, slugs: ['kpop'] },
  { term: 'Whistle BLACKPINK', year: 2016, slugs: ['kpop'] },
  { term: 'Cheer Up TWICE', year: 2016, slugs: ['kpop'] },
  { term: 'TT TWICE', year: 2016, slugs: ['kpop'] },
  { term: 'Very Nice SEVENTEEN', year: 2016, slugs: ['kpop'] },
  { term: 'Monster EXO', year: 2016, slugs: ['kpop'] },
  { term: 'DNA BTS', year: 2017, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Spring Day BTS', year: 2017, slugs: ['kpop'] },
  { term: 'MIC Drop BTS Steve Aoki', year: 2017, slugs: ['kpop'] },
  { term: 'As If Its Your Last BLACKPINK', year: 2017, slugs: ['kpop'] },
  { term: 'Likey TWICE', year: 2017, slugs: ['kpop'] },
  { term: 'Red Flavor Red Velvet', year: 2017, slugs: ['kpop'] },
  { term: 'Gashina SUNMI', year: 2017, slugs: ['kpop'] },
  { term: 'Dont Wanna Cry SEVENTEEN', year: 2017, slugs: ['kpop'] },
  { term: 'Fake Love BTS', year: 2018, slugs: ['kpop'] },
  { term: 'DDU-DU DDU-DU BLACKPINK', year: 2018, slugs: ['kpop', 'pop-internacional'] },
  { term: 'What is Love TWICE', year: 2018, slugs: ['kpop'] },
  { term: 'Love Shot EXO', year: 2018, slugs: ['kpop'] },
  { term: 'Bad Boy Red Velvet', year: 2018, slugs: ['kpop'] },
  { term: 'SOLO JENNIE', year: 2018, slugs: ['kpop'] },
  { term: 'BBIBBI IU', year: 2018, slugs: ['kpop'] },
  { term: 'Boy With Luv BTS Halsey', year: 2019, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Kill This Love BLACKPINK', year: 2019, slugs: ['kpop', 'pop-internacional'] },
  { term: 'FANCY TWICE', year: 2019, slugs: ['kpop'] },
  { term: 'Feel Special TWICE', year: 2019, slugs: ['kpop'] },
  { term: 'Psycho Red Velvet', year: 2019, slugs: ['kpop'] },
  { term: 'HIP MAMAMOO', year: 2019, slugs: ['kpop'] },
  { term: 'Gotta Go CHUNG HA', year: 2019, slugs: ['kpop'] },
  { term: 'DALLA DALLA ITZY', year: 2019, slugs: ['kpop'] },
  { term: 'Dynamite BTS', year: 2020, slugs: ['kpop', 'pop-internacional'] },
  { term: 'How You Like That BLACKPINK', year: 2020, slugs: ['kpop', 'pop-internacional'] },
  { term: 'WANNABE ITZY', year: 2020, slugs: ['kpop'] },
  { term: 'Gods Menu Stray Kids', year: 2020, slugs: ['kpop'] },
  { term: 'Kick It NCT 127', year: 2020, slugs: ['kpop'] },
  { term: 'Butter BTS', year: 2021, slugs: ['kpop', 'pop-internacional'] },
  { term: 'The Feels TWICE', year: 2021, slugs: ['kpop', 'pop-internacional'] },
  { term: 'LILAC IU', year: 2021, slugs: ['kpop'] },

  // ==========================================
  // 4TH & 5TH GEN K-POP HITS (2021 - 2025)
  // ==========================================
  { term: 'Next Level aespa', year: 2021, slugs: ['kpop'] },
  { term: 'Savage aespa', year: 2021, slugs: ['kpop'] },
  { term: 'MONEY LISA', year: 2021, slugs: ['kpop', 'pop-internacional'] },
  { term: 'LALISA LISA', year: 2021, slugs: ['kpop'] },
  { term: 'ELEVEN IVE', year: 2021, slugs: ['kpop'] },
  { term: 'FEVER ENHYPEN', year: 2021, slugs: ['kpop'] },
  { term: '0X1=LOVESONG TOMORROW X TOGETHER', year: 2021, slugs: ['kpop'] },
  { term: 'Pink Venom BLACKPINK', year: 2022, slugs: ['kpop', 'pop-internacional'] },
  { term: 'LOVE DIVE IVE', year: 2022, slugs: ['kpop'] },
  { term: 'After LIKE IVE', year: 2022, slugs: ['kpop'] },
  { term: 'Attention NewJeans', year: 2022, slugs: ['kpop'] },
  { term: 'Hype Boy NewJeans', year: 2022, slugs: ['kpop'] },
  { term: 'Ditto NewJeans', year: 2022, slugs: ['kpop'] },
  { term: 'FEARLESS LE SSERAFIM', year: 2022, slugs: ['kpop'] },
  { term: 'ANTIFRAGILE LE SSERAFIM', year: 2022, slugs: ['kpop'] },
  { term: 'TOMBOY (G)I-DLE', year: 2022, slugs: ['kpop'] },
  { term: 'Nxde (G)I-DLE', year: 2022, slugs: ['kpop'] },
  { term: 'MANIAC Stray Kids', year: 2022, slugs: ['kpop'] },
  { term: 'OMG NewJeans', year: 2023, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Super Shy NewJeans', year: 2023, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Cupid Twin Version FIFTY FIFTY', year: 2023, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Seven Jung Kook Latto', year: 2023, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Standing Next to You Jung Kook', year: 2023, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Like Crazy Jimin', year: 2023, slugs: ['kpop', 'pop-internacional'] },
  { term: 'I AM IVE', year: 2023, slugs: ['kpop'] },
  { term: 'Queencard (G)I-DLE', year: 2023, slugs: ['kpop'] },
  { term: 'Spicy aespa', year: 2023, slugs: ['kpop'] },
  { term: 'Super SEVENTEEN', year: 2023, slugs: ['kpop'] },
  { term: 'S-Class Stray Kids', year: 2023, slugs: ['kpop'] },
  { term: 'UNFORGIVEN LE SSERAFIM', year: 2023, slugs: ['kpop'] },
  { term: 'Perfect Night LE SSERAFIM', year: 2023, slugs: ['kpop'] },
  { term: 'Bite Me ENHYPEN', year: 2023, slugs: ['kpop'] },
  { term: 'Sugar Rush Ride TOMORROW X TOGETHER', year: 2023, slugs: ['kpop'] },
  { term: 'BOUNCY ATEEZ', year: 2023, slugs: ['kpop'] },
  { term: 'APT ROSE Bruno Mars', year: 2024, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Magnetic ILLIT', year: 2024, slugs: ['kpop', 'pop-internacional'] },
  { term: 'Supernova aespa', year: 2024, slugs: ['kpop'] },
  { term: 'Mantra JENNIE', year: 2024, slugs: ['kpop', 'pop-internacional'] },
  { term: 'SHEESH BABYMONSTER', year: 2024, slugs: ['kpop'] },
  { term: 'Smart LE SSERAFIM', year: 2024, slugs: ['kpop'] },
];

async function deduplicateSongs() {
  console.log('🧹 Deduplicating songs table by normalized (title, artist)...');
  const [rows]: any = await pool.query(
    `SELECT id, title, artist, api_provider, preview_url, cover_url, is_active
     FROM songs
     ORDER BY (CASE WHEN preview_url IS NOT NULL AND LENGTH(preview_url) > 5 THEN 0 ELSE 1 END) ASC,
              (CASE WHEN api_provider = 'deezer' THEN 0 ELSE 1 END) ASC,
              id DESC`
  );

  const seen = new Map<string, number>();
  const duplicates: Array<{ dupId: number; keepId: number; title: string; artist: string }> = [];

  for (const row of rows) {
    const key = `${normalizeString(row.title)}|${normalizeString(row.artist)}`;
    if (!key || key === '|') continue;
    if (seen.has(key)) {
      duplicates.push({
        dupId: row.id,
        keepId: seen.get(key)!,
        title: row.title,
        artist: row.artist,
      });
    } else {
      seen.set(key, row.id);
    }
  }

  console.log(`Found ${duplicates.length} duplicate song rows to merge & remove.`);
  for (const d of duplicates) {
    // Copy genre associations from duplicate to kept song
    const [genres]: any = await pool.query('SELECT genre_id FROM song_genres WHERE song_id = ?', [d.dupId]);
    for (const g of genres) {
      await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [d.keepId, g.genre_id]);
    }
    // Remove duplicate genre links and deactivate/delete duplicate song
    await pool.query('DELETE FROM song_genres WHERE song_id = ?', [d.dupId]);
    await pool.query('DELETE FROM songs WHERE id = ?', [d.dupId]);
  }
  console.log(`✅ Deduplication complete! Removed ${duplicates.length} duplicate rows.`);
}

async function dumpSchema() {
  console.log('📦 Exporting updated schema.sql...');
  let sql = 'SET FOREIGN_KEY_CHECKS = 0;\n\n';
  const tables = ['genres', 'songs', 'song_genres', 'rooms', 'room_players', 'room_played_songs'];

  for (const table of tables) {
    const [createTable]: any = await pool.query('SHOW CREATE TABLE `' + table + '`');
    sql += 'DROP TABLE IF EXISTS `' + table + '`;\n';
    sql += createTable[0]['Create Table'] + ';\n\n';

    const [rows]: any = await pool.query('SELECT * FROM `' + table + '`');
    if (rows.length > 0) {
      for (const row of rows) {
        const cols = Object.keys(row).map((k) => '`' + k + '`').join(', ');
        const vals = Object.values(row)
          .map((v: any) => {
            if (v === null) return 'NULL';
            if (typeof v === 'number') return v;
            if (typeof v === 'boolean') return v ? 1 : 0;
            if (v instanceof Date) return pool.escape(v.toISOString().slice(0, 19).replace('T', ' '));
            if (typeof v === 'object') return pool.escape(JSON.stringify(v));
            return pool.escape(v);
          })
          .join(', ');
        sql += 'INSERT INTO `' + table + '` (' + cols + ') VALUES (' + vals + ');\n';
      }
      sql += '\n';
    }
  }

  sql += 'SET FOREIGN_KEY_CHECKS = 1;\n';
  const outPath = path.resolve(process.cwd(), 'schema.sql');
  fs.writeFileSync(outPath, sql, 'utf8');
  console.log('✅ Updated schema.sql written to:', outPath);
}

async function run() {
  console.log(`🚀 Starting K-Pop Seeding (${KPOP_CATALOG.length} songs) + Catalog Deduplication...`);

  // Ensure K-Pop genre exists
  await pool.query(
    `INSERT IGNORE INTO genres (name, slug, icon, is_active) VALUES ('K-Pop', 'kpop', '💜', 1)`
  );

  const [genreRows]: any = await pool.query('SELECT id, slug FROM genres');
  const genreMap = new Map<string, number>();
  for (const g of genreRows) {
    genreMap.set(g.slug, g.id);
  }
  const allGenreId = genreMap.get('all') || 1;

  let added = 0;
  let skipped = 0;

  for (let i = 0; i < KPOP_CATALOG.length; i++) {
    const item = KPOP_CATALOG[i];
    try {
      await new Promise((r) => setTimeout(r, 70));

      let trackTitle = '';
      let trackArtist = '';
      let trackPreview = '';
      let trackCover: string | null = null;
      let externalId = '';
      let provider = 'deezer';

      // 1. Try Deezer first
      try {
        const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(item.term)}&limit=1`;
        const dRes = await fetch(deezerUrl, { headers: { Accept: 'application/json' } });
        if (dRes.ok) {
          const dJson: any = await dRes.json();
          if (dJson.data && dJson.data.length > 0 && dJson.data[0].preview) {
            const m = dJson.data[0];
            trackTitle = m.title;
            trackArtist = m.artist?.name || '';
            trackPreview = m.preview;
            trackCover = m.album?.cover_xl || m.album?.cover_big || m.album?.cover_medium || null;
            externalId = `dz_${m.id}`;
            provider = 'deezer';
          }
        }
      } catch {}

      // 2. Fallback to iTunes
      if (!trackPreview) {
        try {
          const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(item.term)}&entity=song&limit=1`;
          const iRes = await fetch(itunesUrl);
          if (iRes.ok) {
            const iJson: any = await iRes.json();
            if (iJson.results && iJson.results.length > 0 && iJson.results[0].previewUrl) {
              const m = iJson.results[0];
              trackTitle = m.trackName;
              trackArtist = m.artistName;
              trackPreview = m.previewUrl;
              trackCover = m.artworkUrl100 ? m.artworkUrl100.replace('100x100bb', '600x600bb') : null;
              externalId = `it_${m.trackId}`;
              provider = 'itunes';
            }
          }
        } catch {}
      }

      if (!trackPreview) {
        console.warn(`[${i + 1}/${KPOP_CATALOG.length}] ⚠️ No preview found for: ${item.term}`);
        skipped++;
        continue;
      }

      const [insertRes]: any = await pool.query(
        `INSERT INTO songs (title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            artist = VALUES(artist),
            release_year = VALUES(release_year),
            preview_url = VALUES(preview_url),
            cover_url = VALUES(cover_url)`,
        [trackTitle, trackArtist, item.year, provider, externalId, trackPreview, trackCover]
      );

      const songId =
        insertRes.insertId ||
        ((await pool.query('SELECT id FROM songs WHERE external_track_id = ?', [externalId]) as any)[0][0]?.id);

      if (songId) {
        await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, allGenreId]);
        for (const slug of item.slugs) {
          const gId = genreMap.get(slug);
          if (gId) {
            await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, gId]);
          }
        }
        added++;
        console.log(`[${i + 1}/${KPOP_CATALOG.length}] ✓ [${item.year}] ${trackTitle} - ${trackArtist} (${provider})`);
      }
    } catch (err: any) {
      console.error(`Error on ${item.term}:`, err.message);
      skipped++;
    }
  }

  // Deduplicate the entire songs table AFTER adding K-Pop
  await deduplicateSongs();

  const [genreSummary]: any = await pool.query(
    `SELECT g.id, g.name, g.slug, COUNT(DISTINCT s.id) as total
     FROM genres g
     LEFT JOIN song_genres sg ON g.id = sg.genre_id
     LEFT JOIN songs s ON sg.song_id = s.id AND s.preview_url IS NOT NULL AND LENGTH(s.preview_url) > 5
     GROUP BY g.id ORDER BY g.id`
  );
  console.log(`\n🎉 K-Pop seeding & deduplication complete! Added/Updated: ${added}, Skipped: ${skipped}`);
  console.table(genreSummary);

  await dumpSchema();
  await pool.end();
}

run().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});

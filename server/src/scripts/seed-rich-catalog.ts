import { pool } from '../config/db.js';

interface SongQuery {
  term: string;
  actualYear?: number; // fallback or specific year
  genre_slugs: string[];
}

const SONG_CANDIDATES: SongQuery[] = [
  // 60s & 70s Clásicos
  { term: 'Bohemian Rhapsody Queen', actualYear: 1975, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Stayin Alive Bee Gees', actualYear: 1977, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Dancing Queen ABBA', actualYear: 1976, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Hotel California Eagles', actualYear: 1976, genre_slugs: ['80s-90s'] },
  { term: 'September Earth Wind and Fire', actualYear: 1978, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Don\'t Stop Believin Journey', actualYear: 1981, genre_slugs: ['80s-90s'] },
  { term: 'Highway to Hell AC/DC', actualYear: 1979, genre_slugs: ['80s-90s'] },

  // 80s Hits
  { term: 'Billie Jean Michael Jackson', actualYear: 1982, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Take On Me a-ha', actualYear: 1985, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Sweet Child O Mine Guns N Roses', actualYear: 1987, genre_slugs: ['80s-90s'] },
  { term: 'Livin On a Prayer Bon Jovi', actualYear: 1986, genre_slugs: ['80s-90s'] },
  { term: 'Girls Just Want to Have Fun Cyndi Lauper', actualYear: 1983, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Like a Virgin Madonna', actualYear: 1984, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Never Gonna Give You Up Rick Astley', actualYear: 1987, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Wake Me Up Before You Go-Go Wham', actualYear: 1984, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Every Breath You Take The Police', actualYear: 1983, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Eye of the Tiger Survivor', actualYear: 1982, genre_slugs: ['80s-90s'] },

  // Rock en Español (80s, 90s, 2000s)
  { term: 'De Musica Ligera Soda Stereo', actualYear: 1990, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Lamento Boliviano Enanitos Verdes', actualYear: 1994, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Ingrata Cafe Tacvba', actualYear: 1994, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Rayando El Sol Mana', actualYear: 1990, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Gimme Tha Power Molotov', actualYear: 1997, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Matador Los Fabulosos Cadillacs', actualYear: 1993, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Entre Dos Tierras Heroes del Silencio', actualYear: 1990, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Flaca Jarabe de Palo', actualYear: 1996, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Devuelveme a mi chica Hombres G', actualYear: 1985, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Tren al Sur Los Prisioneros', actualYear: 1990, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Afuera Caifanes', actualYear: 1994, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Flaca Andres Calamaro', actualYear: 1997, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Persiana Americana Soda Stereo', actualYear: 1986, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Muralla Verde Enanitos Verdes', actualYear: 1986, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Eres Cafe Tacvba', actualYear: 2003, genre_slugs: ['rock-espanol'] },
  { term: 'La Camisa Negra Juanes', actualYear: 2004, genre_slugs: ['rock-espanol'] },
  { term: 'Clavado en un Bar Mana', actualYear: 1997, genre_slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Frijolero Molotov', actualYear: 2003, genre_slugs: ['rock-espanol'] },

  // 90s Pop & Alternative
  { term: 'Smells Like Teen Spirit Nirvana', actualYear: 1991, genre_slugs: ['80s-90s'] },
  { term: 'Baby One More Time Britney Spears', actualYear: 1998, genre_slugs: ['pop-internacional', '80s-90s'] },
  { term: 'I Want It That Way Backstreet Boys', actualYear: 1999, genre_slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Wannabe Spice Girls', actualYear: 1996, genre_slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Wonderwall Oasis', actualYear: 1995, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'All the Small Things Blink-182', actualYear: 1999, genre_slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Basket Case Green Day', actualYear: 1994, genre_slugs: ['80s-90s'] },
  { term: 'Zombie The Cranberries', actualYear: 1994, genre_slugs: ['80s-90s'] },
  { term: 'Californication Red Hot Chili Peppers', actualYear: 1999, genre_slugs: ['80s-90s', 'pop-internacional'] },

  // 2000s Pop & Rock
  { term: 'Mr Brightside The Killers', actualYear: 2004, genre_slugs: ['pop-internacional'] },
  { term: 'Hips Don\'t Lie Shakira', actualYear: 2006, genre_slugs: ['pop-internacional'] },
  { term: 'In the End Linkin Park', actualYear: 2001, genre_slugs: ['pop-internacional'] },
  { term: 'Yellow Coldplay', actualYear: 2000, genre_slugs: ['pop-internacional'] },
  { term: 'Lose Yourself Eminem', actualYear: 2002, genre_slugs: ['pop-internacional'] },
  { term: 'Crazy in Love Beyonce', actualYear: 2003, genre_slugs: ['pop-internacional'] },
  { term: 'Seven Nation Army The White Stripes', actualYear: 2003, genre_slugs: ['pop-internacional'] },
  { term: 'I Gotta Feeling Black Eyed Peas', actualYear: 2009, genre_slugs: ['pop-internacional'] },
  { term: 'Toxic Britney Spears', actualYear: 2003, genre_slugs: ['pop-internacional'] },
  { term: 'Poker Face Lady Gaga', actualYear: 2008, genre_slugs: ['pop-internacional'] },

  // Reggaetón Clásico y Moderno
  { term: 'Gasolina Daddy Yankee', actualYear: 2004, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Dile Don Omar', actualYear: 2003, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Rakata Wisin y Yandel', actualYear: 2005, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Atrévete-te-te Calle 13', actualYear: 2005, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Mayor Que Yo Baby Ranks', actualYear: 2005, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Lo Que Paso Paso Daddy Yankee', actualYear: 2004, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Danza Kuduro Don Omar', actualYear: 2010, genre_slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Despacito Luis Fonsi', actualYear: 2017, genre_slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Mi Gente J Balvin', actualYear: 2017, genre_slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Dákiti Bad Bunny', actualYear: 2020, genre_slugs: ['reggaeton-clasico'] },
  { term: 'Tusa Karol G Nicki Minaj', actualYear: 2019, genre_slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Todo de Ti Rauw Alejandro', actualYear: 2021, genre_slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Tití Me Preguntó Bad Bunny', actualYear: 2022, genre_slugs: ['reggaeton-clasico'] },
  { term: 'PROVENZA Karol G', actualYear: 2022, genre_slugs: ['reggaeton-clasico'] },

  // 2010s - 2020s Hits
  { term: 'Rolling in the Deep Adele', actualYear: 2010, genre_slugs: ['pop-internacional'] },
  { term: 'Uptown Funk Mark Ronson Bruno Mars', actualYear: 2014, genre_slugs: ['pop-internacional'] },
  { term: 'Shape of You Ed Sheeran', actualYear: 2017, genre_slugs: ['pop-internacional'] },
  { term: 'Blinding Lights The Weeknd', actualYear: 2019, genre_slugs: ['pop-internacional'] },
  { term: 'Levitating Dua Lipa', actualYear: 2020, genre_slugs: ['pop-internacional'] },
  { term: 'As It Was Harry Styles', actualYear: 2022, genre_slugs: ['pop-internacional'] },
  { term: 'Bad Guy Billie Eilish', actualYear: 2019, genre_slugs: ['pop-internacional'] },
  { term: 'Flowers Miley Cyrus', actualYear: 2023, genre_slugs: ['pop-internacional'] },
  { term: 'Wake Me Up Avicii', actualYear: 2013, genre_slugs: ['pop-internacional'] },
  { term: 'Get Lucky Daft Punk', actualYear: 2013, genre_slugs: ['pop-internacional'] },
  { term: 'Counting Stars OneRepublic', actualYear: 2013, genre_slugs: ['pop-internacional'] }
];

async function seedRichCatalog() {
  console.log(`Starting discovery and seeding for ${SONG_CANDIDATES.length} songs...`);

  const [genreRows]: any = await pool.query('SELECT id, slug FROM genres');
  const genreMap = new Map<string, number>();
  for (const g of genreRows) {
    genreMap.set(g.slug, g.id);
  }
  const allGenreId = genreMap.get('all') || 1;

  let addedCount = 0;

  for (const item of SONG_CANDIDATES) {
    try {
      // Search iTunes API
      const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(item.term)}&entity=song&limit=1`;
      const res = await fetch(searchUrl);
      if (!res.ok) {
        console.warn(`[Skip] Failed search for: ${item.term}`);
        continue;
      }
      const data: any = await res.json();
      if (!data.results || data.results.length === 0) {
        console.warn(`[Skip] Not found: ${item.term}`);
        continue;
      }

      const match = data.results[0];
      if (!match.previewUrl) {
        console.warn(`[Skip] No preview URL: ${match.trackName}`);
        continue;
      }

      const releaseYear = item.actualYear || (match.releaseDate ? new Date(match.releaseDate).getFullYear() : 2000);
      const coverUrl = match.artworkUrl100 ? match.artworkUrl100.replace('100x100bb', '600x600bb') : null;
      const externalTrackId = String(match.trackId);

      // Upsert into songs
      const [insertRes]: any = await pool.query(
        `INSERT INTO songs (title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty)
         VALUES (?, ?, ?, 'itunes', ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE 
            title = VALUES(title),
            artist = VALUES(artist),
            release_year = VALUES(release_year),
            preview_url = VALUES(preview_url),
            cover_url = VALUES(cover_url)`,
        [match.trackName, match.artistName, releaseYear, externalTrackId, match.previewUrl, coverUrl]
      );

      const songId = insertRes.insertId || (await pool.query('SELECT id FROM songs WHERE external_track_id = ?', [externalTrackId]) as any)[0][0]?.id;

      if (songId) {
        // Link to "all" genre
        await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, allGenreId]);

        // Link to specific genres
        for (const slug of item.genre_slugs) {
          const gId = genreMap.get(slug);
          if (gId) {
            await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, gId]);
          }
        }
        addedCount++;
        console.log(`✓ [${releaseYear}] ${match.trackName} - ${match.artistName}`);
      }
    } catch (err: any) {
      console.error(`Error processing ${item.term}:`, err.message);
    }
  }

  const [total]: any = await pool.query("SELECT COUNT(*) as count FROM songs WHERE preview_url IS NOT NULL AND preview_url != ''");
  console.log(`\n🎉 Seeding finished! Total active playable songs: ${total[0].count}`);
  await pool.end();
}

seedRichCatalog();

import { pool } from '../config/db.js';

interface NewGenre {
  name: string;
  slug: string;
  icon: string;
}

const NEW_GENRES: NewGenre[] = [
  { name: 'Salsa y Tropical', slug: 'salsa-tropical', icon: '💃' },
  { name: 'Regional y Cumbia', slug: 'regional-cumbia', icon: '🎺' },
  { name: 'Pop y Baladas Latinas', slug: 'pop-latino', icon: '❤️' },
  { name: 'Electrónica y Dance', slug: 'electronica-edm', icon: '⚡' },
  { name: 'Hip-Hop y R&B', slug: 'hiphop-rnb', icon: '🧢' },
  { name: 'Indie y Alternativo', slug: 'indie-rock', icon: '🎹' }
];

interface SongCandidate {
  term: string;
  year: number;
  slugs: string[];
}

const CANDIDATES: SongCandidate[] = [
  // --- Salsa & Tropical ---
  { term: 'Periodico de Ayer Hector Lavoe', year: 1976, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'La Vida Es Un Carnaval Celia Cruz', year: 1998, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Vivir Mi Vida Marc Anthony', year: 2013, slugs: ['salsa-tropical'] },
  { term: 'La Rebelion Joe Arroyo', year: 1986, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Idilio Willie Colon', year: 1993, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'La Bilirrubina Juan Luis Guerra', year: 1990, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Burbujas de Amor Juan Luis Guerra', year: 1990, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Gotas de Lluvia Grupo Niche', year: 1995, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Valio la Pena Marc Anthony', year: 2004, slugs: ['salsa-tropical'] },
  { term: 'Tu Amor Me Hace Bien Marc Anthony', year: 2004, slugs: ['salsa-tropical'] },

  // --- Regional y Cumbia ---
  { term: 'Amor Prohibido Selena', year: 1994, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Como la Flor Selena', year: 1992, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Bidi Bidi Bom Bom Selena', year: 1994, slugs: ['regional-cumbia', '80s-90s'] },
  { term: '17 Anos Los Angeles Azules', year: 1996, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Nunca Es Suficiente Los Angeles Azules', year: 2018, slugs: ['regional-cumbia'] },
  { term: 'El Rey Vicente Fernandez', year: 1971, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Volver Volver Vicente Fernandez', year: 1972, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Adios Amor Christian Nodal', year: 2017, slugs: ['regional-cumbia'] },
  { term: 'La Chona Los Tucanes de Tijuana', year: 1995, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Ella Baila Sola Peso Pluma', year: 2023, slugs: ['regional-cumbia'] },
  { term: 'un x100to Grupo Frontera', year: 2023, slugs: ['regional-cumbia'] },
  { term: 'Botella Tras Botella Gera MX Christian Nodal', year: 2021, slugs: ['regional-cumbia'] },

  // --- Pop y Baladas Latinas ---
  { term: 'Ahora Te Puedes Marchar Luis Miguel', year: 1987, slugs: ['pop-latino', '80s-90s'] },
  { term: 'La Incondicional Luis Miguel', year: 1988, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Suave Luis Miguel', year: 1993, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Torero Chayanne', year: 2002, slugs: ['pop-latino'] },
  { term: 'Salome Chayanne', year: 1998, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Dejaría Todo Chayanne', year: 1998, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Livin La Vida Loca Ricky Martin', year: 1999, slugs: ['pop-latino', 'pop-internacional', '80s-90s'] },
  { term: 'La Mordidita Ricky Martin', year: 2015, slugs: ['pop-latino'] },
  { term: 'Corazon Partio Alejandro Sanz', year: 1997, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Amiga Mia Alejandro Sanz', year: 1997, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Heroe Enrique Iglesias', year: 2001, slugs: ['pop-latino'] },
  { term: 'Bailando Enrique Iglesias', year: 2014, slugs: ['pop-latino'] },
  { term: 'Limón y Sal Julieta Venegas', year: 2006, slugs: ['pop-latino', 'rock-espanol'] },
  { term: 'Andar Conmigo Julieta Venegas', year: 2003, slugs: ['pop-latino', 'rock-espanol'] },
  { term: 'Me Voy Julieta Venegas', year: 2006, slugs: ['pop-latino', 'rock-espanol'] },
  { term: 'Como Te Atreves Morat', year: 2016, slugs: ['pop-latino'] },
  { term: 'Traicionera Sebastian Yatra', year: 2016, slugs: ['pop-latino'] },
  { term: 'Tacones Rojos Sebastian Yatra', year: 2021, slugs: ['pop-latino'] },

  // --- Electrónica & Dance ---
  { term: 'Around the World Daft Punk', year: 1997, slugs: ['electronica-edm', '80s-90s'] },
  { term: 'One More Time Daft Punk', year: 2000, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Harder Better Faster Stronger Daft Punk', year: 2001, slugs: ['electronica-edm'] },
  { term: 'Levels Avicii', year: 2011, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Wake Me Up Avicii', year: 2013, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Titanium David Guetta', year: 2011, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Summer Calvin Harris', year: 2014, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Feel So Close Calvin Harris', year: 2011, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Don\'t You Worry Child Swedish House Mafia', year: 2012, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Animals Martin Garrix', year: 2013, slugs: ['electronica-edm'] },
  { term: 'Clarity Zedd', year: 2012, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Sandstorm Darude', year: 1999, slugs: ['electronica-edm', '80s-90s'] },
  { term: 'The Rockafeller Skank Fatboy Slim', year: 1998, slugs: ['electronica-edm', '80s-90s'] },
  { term: 'Satisfaction Benny Benassi', year: 2002, slugs: ['electronica-edm'] },

  // --- Hip-Hop & R&B ---
  { term: 'California Love 2Pac', year: 1995, slugs: ['hiphop-rnb', '80s-90s'] },
  { term: 'Juicy The Notorious B.I.G.', year: 1994, slugs: ['hiphop-rnb', '80s-90s'] },
  { term: 'Still D.R.E. Dr. Dre', year: 1999, slugs: ['hiphop-rnb', '80s-90s'] },
  { term: 'The Next Episode Dr Dre', year: 1999, slugs: ['hiphop-rnb', '80s-90s'] },
  { term: 'In Da Club 50 Cent', year: 2003, slugs: ['hiphop-rnb'] },
  { term: 'Hey Ya Outkast', year: 2003, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Ms Jackson Outkast', year: 2000, slugs: ['hiphop-rnb'] },
  { term: 'Yeah Usher', year: 2004, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Empire State of Mind Jay-Z', year: 2009, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Umbrella Rihanna', year: 2007, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Diamonds Rihanna', year: 2012, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Hotline Bling Drake', year: 2015, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'HUMBLE Kendrick Lamar', year: 2017, slugs: ['hiphop-rnb'] },

  // --- Indie & Alternativo ---
  { term: 'Do I Wanna Know Arctic Monkeys', year: 2013, slugs: ['indie-rock'] },
  { term: '505 Arctic Monkeys', year: 2007, slugs: ['indie-rock'] },
  { term: 'Last Nite The Strokes', year: 2001, slugs: ['indie-rock'] },
  { term: 'Reptilia The Strokes', year: 2003, slugs: ['indie-rock'] },
  { term: 'Creep Radiohead', year: 1992, slugs: ['indie-rock', '80s-90s'] },
  { term: 'Karma Police Radiohead', year: 1997, slugs: ['indie-rock', '80s-90s'] },
  { term: 'Take Me Out Franz Ferdinand', year: 2004, slugs: ['indie-rock'] },
  { term: 'Pumped Up Kicks Foster the People', year: 2011, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Radioactive Imagine Dragons', year: 2012, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Demons Imagine Dragons', year: 2012, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Starlight Muse', year: 2006, slugs: ['indie-rock'] },
  { term: 'Supermassive Black Hole Muse', year: 2006, slugs: ['indie-rock'] },
  { term: 'Somebody That I Used to Know Gotye', year: 2011, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Feel Good Inc Gorillaz', year: 2005, slugs: ['indie-rock', 'hiphop-rnb'] },
  { term: 'Clint Eastwood Gorillaz', year: 2001, slugs: ['indie-rock', 'hiphop-rnb'] },
  { term: 'Sex on Fire Kings of Leon', year: 2008, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Use Somebody Kings of Leon', year: 2008, slugs: ['indie-rock', 'pop-internacional'] }
];

async function main() {
  console.log('Inserting new genres...');

  for (const g of NEW_GENRES) {
    await pool.query(
      `INSERT INTO genres (name, slug, icon, is_active)
       VALUES (?, ?, ?, TRUE)
       ON DUPLICATE KEY UPDATE name=VALUES(name), icon=VALUES(icon)`,
      [g.name, g.slug, g.icon]
    );
  }

  const [genres]: any = await pool.query('SELECT id, slug FROM genres');
  const gMap = new Map(genres.map((g: any) => [g.slug, g.id]));
  const allId = gMap.get('all') || 1;

  console.log(`\nSearching and inserting ${CANDIDATES.length} new songs across all new genres...`);

  let added = 0;
  for (const item of CANDIDATES) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(item.term)}&entity=song&limit=1`;
      const res = await fetch(url);
      if (!res.ok) continue;

      const data: any = await res.json();
      const match = data.results?.[0];
      if (!match || !match.previewUrl) {
        console.warn(`[Skip] No match or preview for: ${item.term}`);
        continue;
      }

      const coverUrl = match.artworkUrl100 ? match.artworkUrl100.replace('100x100bb', '600x600bb') : null;
      const externalId = String(match.trackId);

      const [insertRes]: any = await pool.query(
        `INSERT INTO songs (title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty)
         VALUES (?, ?, ?, 'itunes', ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE 
            title=VALUES(title),
            artist=VALUES(artist),
            release_year=VALUES(release_year),
            preview_url=VALUES(preview_url),
            cover_url=VALUES(cover_url)`,
        [match.trackName, match.artistName, item.year, externalId, match.previewUrl, coverUrl]
      );

      const songId = insertRes.insertId || (await pool.query('SELECT id FROM songs WHERE external_track_id = ?', [externalId]) as any)[0][0]?.id;

      if (songId) {
        // Link to "all"
        await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, allId]);

        // Link to specific genres
        for (const slug of item.slugs) {
          const gid = gMap.get(slug);
          if (gid) {
            await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, gid]);
          }
        }
        added++;
        console.log(`✓ [${item.year}] ${match.trackName} - ${match.artistName}`);
      }
    } catch (err: any) {
      console.warn(`Error on ${item.term}:`, err.message);
    }
  }

  const [t]: any = await pool.query("SELECT COUNT(*) as count FROM songs WHERE preview_url IS NOT NULL AND preview_url != ''");
  console.log(`\n🎉 Super Seeding Finished! Added: ${added}. Total Playable Songs in EraSpin: ${t[0].count}`);
  await pool.end();
}

main();

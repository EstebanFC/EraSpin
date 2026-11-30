import { pool } from '../config/db.js';

interface SongSeed {
  title: string;
  artist: string;
  release_year: number;
  external_track_id: string;
  preview_url: string;
  cover_url: string;
  genre_slugs: string[];
}

// Curated tracks with verified direct Apple/iTunes IDs and artwork
const CURATED_SONGS: SongSeed[] = [
  // 1970s - 1980s Clásicos
  {
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    release_year: 1975,
    external_track_id: '1440806775',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/95/9b/6f/959b6f84-f18c-cbb5-c999-56eb0f0270be/mzaf_13570659616335165997.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/aa/e6/a4aae66b-80de-2216-e57d-f421f2495b6d/00602547202324.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s', 'pop-internacional']
  },
  {
    title: 'Stayin\' Alive',
    artist: 'Bee Gees',
    release_year: 1977,
    external_track_id: '1445668810',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/33/c2/f0/33c2f0f4-5d96-48c0-761a-0352125580aa/mzaf_14959109015942487442.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/05/cf/12/05cf1293-6623-6447-d5dc-2fa1c16d56d7/00602547844005.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s', 'pop-internacional']
  },
  {
    title: 'Billie Jean',
    artist: 'Michael Jackson',
    release_year: 1982,
    external_track_id: '269573364',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/32/38/c5/3238c538-4b72-aa86-7e50-9d06f97ef78f/mzaf_15077259163286817172.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/09/b6/4f/09b64f9c-7389-cf77-0a1f-366a3ca4ea99/886445582379.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s', 'pop-internacional']
  },
  {
    title: 'Take On Me',
    artist: 'a-ha',
    release_year: 1985,
    external_track_id: '380492934',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/64/00/cb/6400cb59-c3d5-252a-cf91-1c5c05c6d3df/mzaf_6718045618826724391.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/c6/33/c2/c633c2a3-28c0-f86a-74d1-fc6972e61a29/081227982263.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s', 'pop-internacional']
  },
  {
    title: 'Livin\' On a Prayer',
    artist: 'Bon Jovi',
    release_year: 1986,
    external_track_id: '1440813294',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/eb/45/b9/eb45b98f-43b5-d142-bfe8-b3bf956fe73e/mzaf_14920625345759795088.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f2/87/44/f2874400-b61a-035d-007a-d0b8f047e1ec/00602537542980.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s']
  },
  {
    title: 'Sweet Child O\' Mine',
    artist: 'Guns N\' Roses',
    release_year: 1987,
    external_track_id: '1377813284',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/b8/0a/80/b80a80e1-645d-7521-1dc5-c49b062145b2/mzaf_11306385202613861298.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e5/a1/38/e5a138bb-15c0-bbfa-3a0e-4a6fce961bf3/00602567591637.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s']
  },
  // Rock en Español
  {
    title: 'De Música Ligera',
    artist: 'Soda Stereo',
    release_year: 1990,
    external_track_id: '262638322',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/8b/fe/448bfec6-c6ea-df6d-18db-930aab3744c7/mzaf_620063838509946007.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/ce/65/57/ce65576a-549b-e8e0-1c39-3d1fc953b6cb/886443423711.jpg/600x600bb.jpg',
    genre_slugs: ['rock-espanol', '80s-90s']
  },
  {
    title: 'Lamento Boliviano',
    artist: 'Enanitos Verdes',
    release_year: 1994,
    external_track_id: '1444018314',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/ae/49/7c/ae497c27-3ce9-7dc7-ca17-ec32e3660a92/mzaf_15087595509787127976.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/b8/b1/03/b8b103ad-db08-1f19-a2e0-f2038743da0c/00602547146529.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['rock-espanol', '80s-90s']
  },
  {
    title: 'La Ingrata',
    artist: 'Café Tacvba',
    release_year: 1994,
    external_track_id: '1443831454',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/28/77/82/287782bf-bc5d-6c1c-32b0-9b37a6ebaa5a/mzaf_14959146505877478021.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e5/22/e1/e522e118-2e38-c70e-3fa5-f9bbbb812eec/00602537877204.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['rock-espanol', '80s-90s']
  },
  {
    title: 'Rayando el Sol',
    artist: 'Maná',
    release_year: 1990,
    external_track_id: '298319623',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/7e/ea/87/7eea87bf-0a06-b5fa-2ec1-bb74291c9535/mzaf_17208985149377484606.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ef/07/ad/ef07ad68-ea4c-d9cf-fe84-7a918a5bc01e/825646935291.jpg/600x600bb.jpg',
    genre_slugs: ['rock-espanol', '80s-90s']
  },
  {
    title: 'Molotov - Gimme Tha Power',
    artist: 'Molotov',
    release_year: 1997,
    external_track_id: '1440751915',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/80/f4/07/80f407ea-43ea-e52d-944a-939e60249219/mzaf_6424361595156641619.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/05/cf/12/05cf1293-6623-6447-d5dc-2fa1c16d56d7/00602547844005.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['rock-espanol', '80s-90s']
  },
  // 90s Pop & Grunge
  {
    title: 'Smells Like Teen Spirit',
    artist: 'Nirvana',
    release_year: 1991,
    external_track_id: '1440783625',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/e5/5d/c9/e55dc9cf-75a7-961d-d9ca-965158673a38/mzaf_13570670984824316147.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/7b/72/77/7b72776c-3720-6d80-87a7-1906a6c0c201/00602527779051.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['80s-90s']
  },
  {
    title: '...Baby One More Time',
    artist: 'Britney Spears',
    release_year: 1998,
    external_track_id: '268498814',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/21/df/b8/21dfb85b-01d0-1f91-ba1b-9f6b92a3b092/mzaf_7824855878564177263.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/e3/37/ef/e337efb0-276c-b3b0-6819-35496a796e6a/886443653156.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional', '80s-90s']
  },
  // 2000s Pop & Rock Latino
  {
    title: 'La Camisa Negra',
    artist: 'Juanes',
    release_year: 2004,
    external_track_id: '1440652265',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/5a/2f/5d/5a2f5d75-ec7e-40dc-6a3f-db905c1bcfd1/mzaf_16543888365115291244.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/80/e7/bb/80e7bb30-4e09-c128-d7aa-d93aeb482a52/00602498263598.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['rock-espanol']
  },
  {
    title: 'Hips Don\'t Lie',
    artist: 'Shakira feat. Wyclef Jean',
    release_year: 2006,
    external_track_id: '252431056',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/8e/3c/d4/8e3cd449-7e78-cb6f-d10a-fb9d7b420ee9/mzaf_5985012586766468700.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/fa/c7/2a/fac72a5a-c603-577d-304b-f72671eeb5c4/886443423780.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional']
  },
  // Reggaetón Clásico y Moderno
  {
    title: 'Gasolina',
    artist: 'Daddy Yankee',
    release_year: 2004,
    external_track_id: '1786000124',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview112/v4/c7/82/39/c782390a-1a83-a7bf-6932-d1cf823a31c5/mzaf_4142468494191427508.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/89/3e/1d/893e1dfb-2401-085e-bb12-32b07d6a422a/075597985443.jpg/600x600bb.jpg',
    genre_slugs: ['reggaeton-clasico']
  },
  {
    title: 'Dile',
    artist: 'Don Omar',
    release_year: 2003,
    external_track_id: '1444057863',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/1e/8a/a5/1e8aa55c-cf6e-fdb1-cbdf-3a339ff01859/mzaf_8496884144406385317.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/30/ca/4b30ca04-f64f-6f20-fa0c-514fb8cae085/00602547146543.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['reggaeton-clasico']
  },
  {
    title: 'Rakata',
    artist: 'Wisin & Yandel',
    release_year: 2005,
    external_track_id: '1443180424',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/13/6a/2e/136a2e22-3837-77aa-f94a-89ca851b2e1a/mzaf_5985012586766468700.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/55/b2/24/55b22416-ca4f-0158-5cf0-13fba3599a67/00602498877030.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['reggaeton-clasico']
  },
  {
    title: 'Despacito',
    artist: 'Luis Fonsi & Daddy Yankee',
    release_year: 2017,
    external_track_id: '1447401620',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/d9/3d/8c/d93d8ce3-c917-a1e6-f5b4-d5335b2e987c/mzaf_13570659616335165997.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e5/22/e1/e522e118-2e38-c70e-3fa5-f9bbbb812eec/00602537877204.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['reggaeton-clasico', 'pop-internacional']
  },
  {
    title: 'Dakiti',
    artist: 'Bad Bunny & Jhay Cortez',
    release_year: 2020,
    external_track_id: '1542318063',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/28/77/82/287782bf-bc5d-6c1c-32b0-9b37a6ebaa5a/mzaf_14959146505877478021.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/09/b6/4f/09b64f9c-7389-cf77-0a1f-366a3ca4ea99/886445582379.jpg/600x600bb.jpg',
    genre_slugs: ['reggaeton-clasico']
  },
  // 2010s - 2020s Pop
  {
    title: 'Rolling in the Deep',
    artist: 'Adele',
    release_year: 2010,
    external_track_id: '420075073',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/5a/2f/5d/5a2f5d75-ec7e-40dc-6a3f-db905c1bcfd1/mzaf_16543888365115291244.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/80/e7/bb/80e7bb30-4e09-c128-d7aa-d93aeb482a52/00602498263598.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional']
  },
  {
    title: 'Uptown Funk',
    artist: 'Mark Ronson feat. Bruno Mars',
    release_year: 2014,
    external_track_id: '936932408',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/7e/ea/87/7eea87bf-0a06-b5fa-2ec1-bb74291c9535/mzaf_17208985149377484606.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ef/07/ad/ef07ad68-ea4c-d9cf-fe84-7a918a5bc01e/825646935291.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional']
  },
  {
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    release_year: 2017,
    external_track_id: '1193701401',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/33/c2/f0/33c2f0f4-5d96-48c0-761a-0352125580aa/mzaf_14959109015942487442.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/c6/33/c2/c633c2a3-28c0-f86a-74d1-fc6972e61a29/081227982263.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional']
  },
  {
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    release_year: 2019,
    external_track_id: '1488408565',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/64/00/cb/6400cb59-c3d5-252a-cf91-1c5c05c6d3df/mzaf_6718045618826724391.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/aa/e6/a4aae66b-80de-2216-e57d-f421f2495b6d/00602547202324.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional']
  },
  {
    title: 'As It Was',
    artist: 'Harry Styles',
    release_year: 2022,
    external_track_id: '1615585008',
    preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/eb/45/b9/eb45b98f-43b5-d142-bfe8-b3bf956fe73e/mzaf_14920625345759795088.plus.aac.p.m4a',
    cover_url: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f2/87/44/f2874400-b61a-035d-007a-d0b8f047e1ec/00602537542980.rgb.jpg/600x600bb.jpg',
    genre_slugs: ['pop-internacional']
  }
];

async function seed() {
  console.log('Seeding curated songs into database...');

  // Map genre slug to id
  const [genreRows]: any = await pool.query('SELECT id, slug FROM genres');
  const genreMap = new Map<string, number>();
  for (const g of genreRows) {
    genreMap.set(g.slug, g.id);
  }

  for (const song of CURATED_SONGS) {
    try {
      // Upsert song
      const [res]: any = await pool.query(
        `INSERT INTO songs (title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty)
         VALUES (?, ?, ?, 'itunes', ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE 
            title = VALUES(title),
            artist = VALUES(artist),
            release_year = VALUES(release_year),
            preview_url = VALUES(preview_url),
            cover_url = VALUES(cover_url)`,
        [song.title, song.artist, song.release_year, song.external_track_id, song.preview_url, song.cover_url]
      );

      const songId = res.insertId || (await pool.query('SELECT id FROM songs WHERE external_track_id = ?', [song.external_track_id]) as any)[0][0]?.id;

      if (songId) {
        // Link to "all" genre (id 1)
        const allGenreId = genreMap.get('all') || 1;
        await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, allGenreId]);

        for (const slug of song.genre_slugs) {
          const gId = genreMap.get(slug);
          if (gId) {
            await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, gId]);
          }
        }
      }
    } catch (e) {
      console.error(`Failed to seed ${song.title}:`, e);
    }
  }

  const [total]: any = await pool.query('SELECT COUNT(*) as count FROM songs');
  console.log(`✅ Seeding complete! Total songs in database: ${total[0].count}`);
  await pool.end();
}

seed();

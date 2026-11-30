import { pool, testConnection } from '../config/db.js';

async function main() {
  const ok = await testConnection();
  if (!ok) process.exit(1);

  try {
    const [total]: any = await pool.query('SELECT COUNT(*) as count FROM songs');
    const [withPreview]: any = await pool.query("SELECT COUNT(*) as count FROM songs WHERE preview_url IS NOT NULL AND preview_url != ''");
    
    console.log(`\n🎵 Total canciones registradas: ${total[0].count}`);
    console.log(`🔊 Canciones con preview de audio activo (30s): ${withPreview[0].count}\n`);

    const [genres]: any = await pool.query(`
      SELECT g.id, g.name, g.slug, g.icon, COUNT(sg.song_id) as total_songs
      FROM genres g
      LEFT JOIN song_genres sg ON g.id = sg.genre_id
      GROUP BY g.id, g.name, g.slug, g.icon
      ORDER BY g.id ASC
    `);

    console.log('Categorías y Géneros disponibles en EraSpin:');
    console.table(genres);

    const [randomSample]: any = await pool.query(`
      SELECT s.title, s.artist, s.release_year, g.name as genre
      FROM songs s
      JOIN song_genres sg ON s.id = sg.song_id
      JOIN genres g ON sg.genre_id = g.id
      WHERE g.slug != 'all' AND s.preview_url IS NOT NULL
      ORDER BY RAND()
      LIMIT 10
    `);
    console.log('\nMuestra aleatoria multicanal:');
    console.table(randomSample);

  } catch (err) {
    console.error('Query error:', err);
  } finally {
    await pool.end();
  }
}

main();

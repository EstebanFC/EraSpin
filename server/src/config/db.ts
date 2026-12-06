import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const connectionUri = process.env.MYSQL_URL || process.env.DATABASE_URL;

const poolOptions: any = connectionUri
  ? {
      uri: connectionUri,
      allowPublicKeyRetrieval: true,
      multipleStatements: true,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    }
  : {
      host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
      port: Number(process.env.MYSQLPORT || process.env.DB_PORT) || 3306,
      user: process.env.MYSQLUSER || process.env.DB_USERNAME || 'root',
      password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || 'root',
      database: process.env.MYSQLDATABASE || process.env.DB_DATABASE || 'eraspin',
      allowPublicKeyRetrieval: true,
      multipleStatements: true,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    };

export const pool = mysql.createPool(poolOptions);

function findSchemaPath(): string | undefined {
  const candidates = [
    path.join(process.cwd(), 'schema.sql'),
    path.join(process.cwd(), 'server', 'schema.sql'),
    path.join(__dirname, '..', '..', 'schema.sql'),
    path.join(__dirname, '..', 'schema.sql'),
    path.join(__dirname, 'schema.sql'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function autoMigrateIfFresh(conn: mysql.PoolConnection) {
  try {
    const schemaPath = findSchemaPath();
    const [rows]: any = await conn.query("SHOW TABLES LIKE 'genres'");

    if (rows.length === 0) {
      console.log('🔄 Fresh database detected. Auto-migrating tables and songs from schema.sql...');
      if (schemaPath) {
        console.log(`Executing SQL dump from: ${schemaPath}`);
        const sql = fs.readFileSync(schemaPath, 'utf8');
        await conn.query(sql);
        console.log('✅ Auto-migration complete! Database populated with schema & initial songs.');
      } else {
        console.warn('⚠️ schema.sql not found for auto-migration.');
      }
      return;
    }

    console.log('✅ Database tables verified.');

    // Incremental catalog sync: if schema.sql has newer genres/songs than DB, INSERT IGNORE them safely!
    if (schemaPath) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      const songLines = sql.split('\n').filter((line) => line.startsWith('INSERT INTO `songs`'));
      const genreLines = sql.split('\n').filter((line) => line.startsWith('INSERT INTO `genres`'));
      const songGenreLines = sql.split('\n').filter((line) => line.startsWith('INSERT INTO `song_genres`'));

      const [[dbSongCount]]: any = await conn.query('SELECT COUNT(*) as cnt FROM songs');
      const [[dbGenreCount]]: any = await conn.query('SELECT COUNT(*) as cnt FROM genres');

      if (songLines.length > dbSongCount.cnt || genreLines.length > dbGenreCount.cnt) {
        console.log(
          `🔄 Syncing catalog updates from schema.sql (DB: ${dbSongCount.cnt} songs / ${dbGenreCount.cnt} genres -> Dump: ${songLines.length} songs / ${genreLines.length} genres)...`
        );
        const batchSql = [
          'SET FOREIGN_KEY_CHECKS = 0;',
          ...genreLines.map((l) => l.replace(/^INSERT INTO /, 'INSERT IGNORE INTO ')),
          ...songLines.map((l) => l.replace(/^INSERT INTO /, 'INSERT IGNORE INTO ')),
          ...songGenreLines.map((l) => l.replace(/^INSERT INTO /, 'INSERT IGNORE INTO ')),
          'SET FOREIGN_KEY_CHECKS = 1;',
        ].join('\n');
        await conn.query(batchSql);
        const [[newCount]]: any = await conn.query('SELECT COUNT(*) as cnt FROM songs');
        console.log(`✅ Catalog sync complete! Total songs now in DB: ${newCount.cnt}`);
      }
    }

    // Ensure duplicate song rows (same title + artist) are deactivated so categories never repeat songs
    await conn.query(`
      UPDATE songs s
      INNER JOIN (
        SELECT LOWER(TRIM(title)) AS norm_title, LOWER(TRIM(artist)) AS norm_artist, MAX(id) AS keep_id
        FROM songs
        WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''
        GROUP BY LOWER(TRIM(title)), LOWER(TRIM(artist))
        HAVING COUNT(*) > 1
      ) dup ON LOWER(TRIM(s.title)) = dup.norm_title AND LOWER(TRIM(s.artist)) = dup.norm_artist AND s.id != dup.keep_id
      SET s.is_active = FALSE
    `).catch(() => {});
  } catch (err) {
    console.error('⚠️ Auto-migration check warning:', err);
  }
}

export async function testConnection(): Promise<boolean> {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Connected to MySQL database successfully.');
    await autoMigrateIfFresh(connection);
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Error connecting to MySQL database:', error);
    return false;
  }
}

import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

async function dump() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'eraspin',
  });

  let sql = 'SET FOREIGN_KEY_CHECKS = 0;\n\n';

  const tables = ['genres', 'songs', 'song_genres', 'rooms', 'room_players', 'room_played_songs'];
  for (const table of tables) {
    const [createTable]: any = await conn.query('SHOW CREATE TABLE `' + table + '`');
    sql += 'DROP TABLE IF EXISTS `' + table + '`;\n';
    sql += createTable[0]['Create Table'] + ';\n\n';

    const [rows]: any = await conn.query('SELECT * FROM `' + table + '`');
    if (rows.length > 0) {
      for (const row of rows) {
        const cols = Object.keys(row).map(k => '`' + k + '`').join(', ');
        const vals = Object.values(row).map((v: any) => {
          if (v === null) return 'NULL';
          if (typeof v === 'number') return v;
          if (typeof v === 'boolean') return v ? 1 : 0;
          if (v instanceof Date) return conn.escape(v.toISOString().slice(0, 19).replace('T', ' '));
          if (typeof v === 'object') return conn.escape(JSON.stringify(v));
          return conn.escape(v);
        }).join(', ');
        sql += 'INSERT INTO `' + table + '` (' + cols + ') VALUES (' + vals + ');\n';
      }
      sql += '\n';
    }
  }

  sql += 'SET FOREIGN_KEY_CHECKS = 1;\n';
  const outPath = path.resolve(process.cwd(), 'schema.sql');
  fs.writeFileSync(outPath, sql, 'utf8');
  console.log('✅ schema.sql successfully generated with', tables.length, 'tables!');
  await conn.end();
}

dump().catch(console.error);

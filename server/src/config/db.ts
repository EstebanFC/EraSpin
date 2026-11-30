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

async function autoMigrateIfFresh(conn: mysql.PoolConnection) {
  try {
    const [rows]: any = await conn.query("SHOW TABLES LIKE 'genres'");
    if (rows.length === 0) {
      console.log('🔄 Fresh database detected. Auto-migrating tables and songs from schema.sql...');
      const candidates = [
        path.join(process.cwd(), 'schema.sql'),
        path.join(process.cwd(), 'server', 'schema.sql'),
        path.join(__dirname, '..', '..', 'schema.sql'),
        path.join(__dirname, '..', 'schema.sql'),
        path.join(__dirname, 'schema.sql'),
      ];
      const schemaPath = candidates.find((p) => fs.existsSync(p));
      if (schemaPath) {
        console.log(`Executing SQL dump from: ${schemaPath}`);
        const sql = fs.readFileSync(schemaPath, 'utf8');
        await conn.query(sql);
        console.log('✅ Auto-migration complete! Database populated with schema & initial songs.');
      } else {
        console.warn('⚠️ schema.sql not found for auto-migration. Checked:', candidates);
      }
    } else {
      console.log('✅ Database tables verified.');
    }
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

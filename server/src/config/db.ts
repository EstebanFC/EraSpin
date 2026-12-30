import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { DEACTIVATE_SONG_IDS, SONG_CATALOG_PATCHES } from './catalogPatches.js';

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
    } else {
      console.log('✅ Database tables verified.');
    }

    // Incremental catalog sync: if schema.sql has newer genres/songs than DB, INSERT IGNORE them safely!
    if (rows.length > 0 && schemaPath) {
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

    // Apply verified catalog patches so mismatched/expired tracks self-heal in existing production DBs
    if (SONG_CATALOG_PATCHES.length > 0) {
      for (const patch of SONG_CATALOG_PATCHES) {
        if (patch.updateMeta) {
          await conn
            .query(
              `UPDATE songs
               SET title = ?, artist = ?, api_provider = ?, external_track_id = ?, preview_url = ?, cover_url = ?
               WHERE id = ?`,
              [patch.title, patch.artist, patch.provider, patch.externalTrackId, patch.previewUrl, patch.coverUrl, patch.id]
            )
            .catch(() => {});
        } else {
          await conn
            .query(
              `UPDATE songs
               SET api_provider = ?, external_track_id = ?, preview_url = ?, cover_url = ?
               WHERE id = ?`,
              [patch.provider, patch.externalTrackId, patch.previewUrl, patch.coverUrl, patch.id]
            )
            .catch(() => {});
        }
      }
      console.log(`✅ Applied ${SONG_CATALOG_PATCHES.length} verified song catalog patches.`);
    }

    if (DEACTIVATE_SONG_IDS.length > 0) {
      await conn
        .query('UPDATE songs SET is_active = FALSE WHERE id IN (?)', [DEACTIVATE_SONG_IDS])
        .catch(() => {});
      await conn
        .query("UPDATE song_reports SET status = 'resolved' WHERE song_id IN (?)", [DEACTIVATE_SONG_IDS])
        .catch(() => {});
      console.log(`✅ Deactivated ${DEACTIVATE_SONG_IDS.length} duplicate live/cover song rows.`);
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

    // Ensure social & authentication tables exist (idempotent auto-migration for Railway & local DB)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT NOT NULL AUTO_INCREMENT,
        username VARCHAR(30) NOT NULL,
        email VARCHAR(140) NOT NULL,
        tag_code VARCHAR(4) NOT NULL,
        display_name VARCHAR(40) NOT NULL,
        avatar VARCHAR(20) NOT NULL DEFAULT '🎵',
        password_hash VARCHAR(255) NOT NULL,
        password_salt VARCHAR(64) NOT NULL,
        google_sub VARCHAR(64) NULL DEFAULT NULL,
        has_password TINYINT(1) NOT NULL DEFAULT 1,
        accept_friend_requests TINYINT(1) NOT NULL DEFAULT 1,
        equipped_title VARCHAR(40) NULL DEFAULT NULL,
        equipped_frame VARCHAR(32) NULL DEFAULT 'alpha_neon',
        equipped_vinyl VARCHAR(24) NULL DEFAULT NULL,
        equipped_name_style VARCHAR(24) NULL DEFAULT NULL,
        equipped_confetti VARCHAR(24) NULL DEFAULT NULL,
        equipped_sfx_pack VARCHAR(24) NULL DEFAULT NULL,
        equipped_card_skin VARCHAR(24) NULL DEFAULT NULL,
        avatar_effect VARCHAR(24) NULL DEFAULT NULL,
        is_alpha_founder TINYINT(1) NOT NULL DEFAULT 1,
        is_test_account TINYINT(1) NOT NULL DEFAULT 0,
        coins INT NOT NULL DEFAULT 150,
        gems INT NOT NULL DEFAULT 10,
        login_streak INT NOT NULL DEFAULT 0,
        last_daily_claim_date VARCHAR(10) NULL DEFAULT NULL,
        last_wheel_spin_date VARCHAR(10) NULL DEFAULT NULL,
        referred_by_user_id INT NULL DEFAULT NULL,
        referrals_count INT NOT NULL DEFAULT 0,
        xp INT NOT NULL DEFAULT 0,
        level INT NOT NULL DEFAULT 1,
        games_played INT NOT NULL DEFAULT 0,
        games_won INT NOT NULL DEFAULT 0,
        current_streak INT NOT NULL DEFAULT 0,
        best_streak INT NOT NULL DEFAULT 0,
        solo_best_score INT NOT NULL DEFAULT 0,
        last_connection TIMESTAMP NULL DEFAULT NULL,
        last_platform VARCHAR(16) NULL DEFAULT NULL,
        last_app_version VARCHAR(20) NULL DEFAULT NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_username (username),
        UNIQUE KEY uniq_email (email),
        UNIQUE KEY uniq_google_sub (google_sub),
        UNIQUE KEY uniq_username_tag (username, tag_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS user_sessions (
        id INT NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        jti VARCHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        revoked TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_jti (jti),
        KEY idx_user_sessions_user (user_id),
        CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS friendships (
        id INT NOT NULL AUTO_INCREMENT,
        requester_id INT NOT NULL,
        addressee_id INT NOT NULL,
        status ENUM('pending', 'accepted', 'blocked') NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_friendship_pair (requester_id, addressee_id),
        KEY idx_friendships_addressee (addressee_id),
        CONSTRAINT fk_friend_req FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_friend_addr FOREIGN KEY (addressee_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS match_invites (
        id INT NOT NULL AUTO_INCREMENT,
        room_code VARCHAR(10) NOT NULL,
        sender_id INT NOT NULL,
        receiver_id INT NOT NULL,
        rumble_variant VARCHAR(40) NOT NULL DEFAULT 'survival',
        status ENUM('pending', 'accepted', 'declined', 'expired') NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_invites_receiver (receiver_id, status),
        CONSTRAINT fk_invite_sender FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_invite_receiver FOREIGN KEY (receiver_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INT NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        code_hash VARCHAR(128) NOT NULL,
        expires_at DATETIME NOT NULL,
        attempts TINYINT NOT NULL DEFAULT 0,
        used TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_pwd_reset_user (user_id, used, expires_at),
        CONSTRAINT fk_pwd_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS song_reports (
        id INT NOT NULL AUTO_INCREMENT,
        song_id INT NOT NULL,
        user_id INT NULL DEFAULT NULL,
        reason VARCHAR(40) NOT NULL,
        note VARCHAR(255) NULL DEFAULT NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_song_reports_song (song_id),
        CONSTRAINT fk_report_song FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE,
        CONSTRAINT fk_report_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS daily_challenge_results (
        id INT NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        challenge_date DATE NOT NULL,
        score TINYINT NOT NULL DEFAULT 0,
        total TINYINT NOT NULL DEFAULT 5,
        results_json JSON NOT NULL,
        xp_awarded INT NOT NULL DEFAULT 0,
        completed_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_daily_user_date (user_id, challenge_date),
        KEY idx_daily_date (challenge_date),
        CONSTRAINT fk_daily_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS beta_testers (
        id INT NOT NULL AUTO_INCREMENT,
        email VARCHAR(140) NOT NULL,
        name VARCHAR(60) NULL DEFAULT NULL,
        user_id INT NULL DEFAULT NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_beta_email (email),
        CONSTRAINT fk_beta_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS user_favorite_songs (
        user_id INT NOT NULL,
        song_id INT NOT NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, song_id),
        KEY idx_fav_user_created (user_id, created_at),
        CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_fav_song FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS duels (
        code VARCHAR(10) NOT NULL,
        creator_user_id INT NULL DEFAULT NULL,
        creator_name VARCHAR(60) NOT NULL,
        creator_avatar VARCHAR(16) NOT NULL DEFAULT '🎵',
        creator_title VARCHAR(40) NULL DEFAULT NULL,
        anchor_song_id INT NOT NULL,
        song_ids_json JSON NOT NULL,
        creator_score TINYINT NOT NULL DEFAULT 0,
        creator_results_json JSON NOT NULL,
        creator_time_ms INT NOT NULL DEFAULT 0,
        challenger_user_id INT NULL DEFAULT NULL,
        challenger_name VARCHAR(60) NULL DEFAULT NULL,
        challenger_avatar VARCHAR(16) NULL DEFAULT NULL,
        challenger_title VARCHAR(40) NULL DEFAULT NULL,
        challenger_score TINYINT NULL DEFAULT NULL,
        challenger_results_json JSON NULL DEFAULT NULL,
        challenger_time_ms INT NULL DEFAULT NULL,
        completed_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (code),
        KEY idx_duels_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS user_entitlements (
        id INT NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        item_key VARCHAR(48) NOT NULL,
        source VARCHAR(24) NOT NULL DEFAULT 'alpha_free',
        price_mxn INT NOT NULL DEFAULT 0,
        external_ref VARCHAR(120) NULL DEFAULT NULL,
        granted_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_user_entitlement (user_id, item_key),
        KEY idx_entitlements_user (user_id),
        CONSTRAINT fk_entitlements_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS user_claimed_missions (
        user_id INT NOT NULL,
        mission_key VARCHAR(72) NOT NULL,
        reward_coins INT NOT NULL DEFAULT 0,
        claimed_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, mission_key),
        CONSTRAINT fk_missions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS user_mission_progress (
        user_id INT NOT NULL,
        period_key VARCHAR(20) NOT NULL,
        metric_key VARCHAR(32) NOT NULL,
        progress INT NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, period_key, metric_key),
        CONSTRAINT fk_mprog_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS user_push_tokens (
        id INT NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        token VARCHAR(255) NOT NULL,
        platform ENUM('android', 'ios', 'web') NOT NULL DEFAULT 'android',
        app_version VARCHAR(20) NULL DEFAULT NULL,
        last_notified_version VARCHAR(20) NULL DEFAULT NULL,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uniq_push_token (token),
        KEY idx_push_user (user_id),
        CONSTRAINT fk_push_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

      CREATE TABLE IF NOT EXISTS scheduled_update_pushes (
        id INT NOT NULL AUTO_INCREMENT,
        target_version VARCHAR(20) NOT NULL,
        custom_message VARCHAR(180) NULL DEFAULT NULL,
        status ENUM('pending', 'sent', 'cancelled') NOT NULL DEFAULT 'pending',
        created_by_user_id INT NULL DEFAULT NULL,
        sent_count INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        sent_at TIMESTAMP NULL DEFAULT NULL,
        PRIMARY KEY (id),
        KEY idx_sched_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    // Idempotent column migrations for existing databases (MySQL 8 compatible)
    const [lastConnCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'last_connection'");
    if (!lastConnCols || lastConnCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN last_connection TIMESTAMP NULL DEFAULT NULL AFTER best_streak'
      );
      console.log('✅ Added last_connection column to users table.');
    }

    const [googleSubCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'google_sub'");
    if (!googleSubCols || googleSubCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN google_sub VARCHAR(64) NULL DEFAULT NULL AFTER password_salt, ADD UNIQUE KEY uniq_google_sub (google_sub)'
      );
      console.log('✅ Added google_sub column to users table.');
    }

    const [hasPwdCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'has_password'");
    if (!hasPwdCols || hasPwdCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN has_password TINYINT(1) NOT NULL DEFAULT 1 AFTER google_sub'
      );
      console.log('✅ Added has_password column to users table.');
    }

    const [acceptReqCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'accept_friend_requests'");
    if (!acceptReqCols || acceptReqCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN accept_friend_requests TINYINT(1) NOT NULL DEFAULT 1 AFTER has_password'
      );
      console.log('✅ Added accept_friend_requests column to users table.');
    }

    const [soloBestCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'solo_best_score'");
    if (!soloBestCols || soloBestCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN solo_best_score INT NOT NULL DEFAULT 0 AFTER best_streak'
      );
      console.log('✅ Added solo_best_score column to users table.');
    }

    const [titleCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_title'");
    if (!titleCols || titleCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN equipped_title VARCHAR(40) NULL DEFAULT NULL AFTER accept_friend_requests'
      );
      console.log('✅ Added equipped_title column to users table.');
    }

    const [alphaCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'is_alpha_founder'");
    if (!alphaCols || alphaCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN is_alpha_founder TINYINT(1) NOT NULL DEFAULT 1 AFTER equipped_title'
      );
      console.log('✅ Added is_alpha_founder column to users table.');
    }

    const [frameCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_frame'");
    if (!frameCols || frameCols.length === 0) {
      await conn.query(
        "ALTER TABLE users ADD COLUMN equipped_frame VARCHAR(32) NULL DEFAULT 'alpha_neon' AFTER equipped_title"
      );
      console.log('✅ Added equipped_frame column to users table.');
    }

    const [coinsCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'coins'");
    if (!coinsCols || coinsCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN coins INT NOT NULL DEFAULT 150 AFTER is_alpha_founder'
      );
      console.log('✅ Added coins column to users table.');
    }

    const [avEffCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'avatar_effect'");
    if (!avEffCols || avEffCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN avatar_effect VARCHAR(24) NULL DEFAULT NULL AFTER equipped_frame'
      );
      console.log('✅ Added avatar_effect column to users table.');
    }

    const [vinylCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_vinyl'");
    if (!vinylCols || vinylCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN equipped_vinyl VARCHAR(24) NULL DEFAULT NULL AFTER equipped_frame'
      );
      console.log('✅ Added equipped_vinyl column to users table.');
    }

    const [nameStyleCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_name_style'");
    if (!nameStyleCols || nameStyleCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN equipped_name_style VARCHAR(24) NULL DEFAULT NULL AFTER equipped_vinyl'
      );
      console.log('✅ Added equipped_name_style column to users table.');
    }

    const [confettiCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_confetti'");
    if (!confettiCols || confettiCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN equipped_confetti VARCHAR(24) NULL DEFAULT NULL AFTER equipped_name_style'
      );
      console.log('✅ Added equipped_confetti column to users table.');
    }

    const [loginStreakCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'login_streak'");
    if (!loginStreakCols || loginStreakCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN login_streak INT NOT NULL DEFAULT 0 AFTER coins'
      );
      console.log('✅ Added login_streak column to users table.');
    }

    const [dailyClaimCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'last_daily_claim_date'");
    if (!dailyClaimCols || dailyClaimCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN last_daily_claim_date VARCHAR(10) NULL DEFAULT NULL AFTER login_streak'
      );
      console.log('✅ Added last_daily_claim_date column to users table.');
    }

    const [refByCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'referred_by_user_id'");
    if (!refByCols || refByCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN referred_by_user_id INT NULL DEFAULT NULL AFTER last_daily_claim_date'
      );
      console.log('✅ Added referred_by_user_id column to users table.');
    }

    const [refCntCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'referrals_count'");
    if (!refCntCols || refCntCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN referrals_count INT NOT NULL DEFAULT 0 AFTER referred_by_user_id'
      );
      console.log('✅ Added referrals_count column to users table.');
    }

    const [sfxPackCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_sfx_pack'");
    if (!sfxPackCols || sfxPackCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN equipped_sfx_pack VARCHAR(24) NULL DEFAULT NULL AFTER equipped_confetti'
      );
      console.log('✅ Added equipped_sfx_pack column to users table.');
    }

    const [cardSkinCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'equipped_card_skin'");
    if (!cardSkinCols || cardSkinCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN equipped_card_skin VARCHAR(24) NULL DEFAULT NULL AFTER equipped_sfx_pack'
      );
      console.log('✅ Added equipped_card_skin column to users table.');
    }

    const [wheelDateCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'last_wheel_spin_date'");
    if (!wheelDateCols || wheelDateCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN last_wheel_spin_date VARCHAR(10) NULL DEFAULT NULL AFTER last_daily_claim_date'
      );
      console.log('✅ Added last_wheel_spin_date column to users table.');
    }

    const [gemsCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'gems'");
    if (!gemsCols || gemsCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN gems INT NOT NULL DEFAULT 10 AFTER coins'
      );
      console.log('✅ Added gems column to users table.');
    }

    const [testAcctCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'is_test_account'");
    if (!testAcctCols || testAcctCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN is_test_account TINYINT(1) NOT NULL DEFAULT 0 AFTER is_alpha_founder'
      );
      console.log('✅ Added is_test_account column to users table.');
    }

    // Backfill existing test/QA/bot accounts: hide from global leaderboard and disable friend requests by default
    const [testBackfill]: any = await conn.query(`
      UPDATE users
      SET is_test_account = 1,
          accept_friend_requests = 0
      WHERE is_test_account = 0
        AND (
          LOWER(email) LIKE '%@example.com'
          OR LOWER(email) LIKE '%@example.org'
          OR LOWER(email) LIKE '%@example.net'
          OR LOWER(email) LIKE '%@test.com'
          OR LOWER(email) LIKE '%@eraspin.test'
          OR LOWER(email) LIKE '%@test.eraspin.app'
          OR LOWER(SUBSTRING_INDEX(email, '@', 1)) REGEXP '^(testuser|test|tester|playtest|playtester|qa|demo)([0-9_.-]|$)|[_.-](test|tester)$'
          OR LOWER(username) REGEXP '^(testuser|test|tester|playtest|playtester|qa|demo)([0-9_.-]|$)|[_.-](test|tester)$'
          OR LOWER(display_name) REGEXP '(^|[ _.-])(test|tester)([ _.-]|$)'
        )
    `);
    if (testBackfill?.affectedRows > 0) {
      console.log(`✅ Flagged ${testBackfill.affectedRows} existing test account(s) (hidden from leaderboard & friend requests off).`);
    }
    const [notifVerCols]: any = await conn.query("SHOW COLUMNS FROM user_push_tokens LIKE 'last_notified_version'");
    if (!notifVerCols || notifVerCols.length === 0) {
      await conn.query(
        'ALTER TABLE user_push_tokens ADD COLUMN last_notified_version VARCHAR(20) NULL DEFAULT NULL AFTER app_version'
      );
      console.log('✅ Added last_notified_version column to user_push_tokens table.');
    }

    const [lastPlatCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'last_platform'");
    if (!lastPlatCols || lastPlatCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN last_platform VARCHAR(16) NULL DEFAULT NULL AFTER last_connection'
      );
      console.log('✅ Added last_platform column to users table.');
    }

    const [lastAppVerCols]: any = await conn.query("SHOW COLUMNS FROM users LIKE 'last_app_version'");
    if (!lastAppVerCols || lastAppVerCols.length === 0) {
      await conn.query(
        'ALTER TABLE users ADD COLUMN last_app_version VARCHAR(20) NULL DEFAULT NULL AFTER last_platform'
      );
      console.log('✅ Added last_app_version column to users table.');
    }

    // Backfill last_platform / last_app_version from existing native push tokens
    await conn
      .query(`
        UPDATE users u
        INNER JOIN (
          SELECT user_id,
                 MAX(platform) AS plat,
                 MAX(app_version) AS ver
          FROM user_push_tokens
          WHERE platform IN ('android', 'ios')
          GROUP BY user_id
        ) pt ON pt.user_id = u.id
        SET u.last_platform = COALESCE(u.last_platform, pt.plat),
            u.last_app_version = COALESCE(u.last_app_version, pt.ver)
      `)
      .catch(() => {});

    console.log('✅ Auth & social tables verified.');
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

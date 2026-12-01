SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `genres`;
CREATE TABLE `genres` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (1, 'Todos los Géneros', 'all', '🎲', 1, '2026-11-30 19:38:25');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (2, 'Rock en Español', 'rock-espanol', '🎸', 1, '2026-11-30 19:38:25');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (3, 'Pop Internacional', 'pop-internacional', '🎤', 1, '2026-11-30 19:38:25');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (4, 'Clásicos 80s y 90s', '80s-90s', '📼', 1, '2026-11-30 19:38:25');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (5, 'Reggaetón Clásico', 'reggaeton-clasico', '🔥', 1, '2026-11-30 19:38:25');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (6, 'Salsa y Tropical', 'salsa-tropical', '💃', 1, '2026-11-30 20:30:30');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (7, 'Regional y Cumbia', 'regional-cumbia', '🎺', 1, '2026-11-30 20:30:30');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (8, 'Pop y Baladas Latinas', 'pop-latino', '❤️', 1, '2026-11-30 20:30:30');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (9, 'Electrónica y Dance', 'electronica-edm', '⚡', 1, '2026-11-30 20:30:30');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (10, 'Hip-Hop y R&B', 'hiphop-rnb', '🧢', 1, '2026-11-30 20:30:30');
INSERT INTO `genres` (`id`, `name`, `slug`, `icon`, `is_active`, `created_at`) VALUES (11, 'Indie y Alternativo', 'indie-rock', '🎹', 1, '2026-11-30 20:30:30');

DROP TABLE IF EXISTS `songs`;
CREATE TABLE `songs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `artist` varchar(255) NOT NULL,
  `release_year` smallint NOT NULL,
  `api_provider` enum('itunes','deezer') DEFAULT 'itunes',
  `external_track_id` varchar(100) NOT NULL,
  `preview_url` text,
  `cover_url` text,
  `difficulty` tinyint DEFAULT '1',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_provider_track` (`api_provider`,`external_track_id`),
  KEY `idx_release_year` (`release_year`)
) ENGINE=InnoDB AUTO_INCREMENT=144 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (1, 'De Música Ligera', 'Soda Stereo', 1990, 'itunes', '321895212', NULL, NULL, 1, 1, '2026-11-30 19:38:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (2, 'Bohemian Rhapsody', 'Queen', 1975, 'itunes', '1440806723', NULL, NULL, 1, 1, '2026-11-30 19:38:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (3, 'Gasolina', 'Daddy Yankee', 2004, 'itunes', '1440818595', NULL, NULL, 1, 1, '2026-11-30 19:38:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (4, 'Blinding Lights', 'The Weeknd', 2019, 'itunes', '1499378115', NULL, NULL, 1, 1, '2026-11-30 19:38:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (5, 'La Camisa Negra', 'Juanes', 2004, 'itunes', '1440751268', NULL, NULL, 1, 1, '2026-11-30 19:38:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (6, 'Bohemian Rhapsody', 'Queen', 1975, 'itunes', '1440806775', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/95/9b/6f/959b6f84-f18c-cbb5-c999-56eb0f0270be/mzaf_13570659616335165997.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/aa/e6/a4aae66b-80de-2216-e57d-f421f2495b6d/00602547202324.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (7, 'Stayin\' Alive', 'Bee Gees', 1977, 'itunes', '1445668810', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/33/c2/f0/33c2f0f4-5d96-48c0-761a-0352125580aa/mzaf_14959109015942487442.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/05/cf/12/05cf1293-6623-6447-d5dc-2fa1c16d56d7/00602547844005.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (8, 'Billie Jean', 'Michael Jackson', 1982, 'itunes', '269573364', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/dc/bc/8a/dcbc8a3e-4ce1-c00d-cc02-eda2212053c7/mzaf_8347559338388601510.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/32/4f/fd/324ffda2-9e51-8f6a-0c2d-c6fd2b41ac55/074643811224.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (9, 'Take On Me', 'a-ha', 1985, 'itunes', '380492934', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/64/00/cb/6400cb59-c3d5-252a-cf91-1c5c05c6d3df/mzaf_6718045618826724391.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/c6/33/c2/c633c2a3-28c0-f86a-74d1-fc6972e61a29/081227982263.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (10, 'Livin\' On a Prayer', 'Bon Jovi', 1986, 'itunes', '1440813294', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/eb/45/b9/eb45b98f-43b5-d142-bfe8-b3bf956fe73e/mzaf_14920625345759795088.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f2/87/44/f2874400-b61a-035d-007a-d0b8f047e1ec/00602537542980.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (11, 'Sweet Child O\' Mine', 'Guns N\' Roses', 1987, 'itunes', '1377813284', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/b8/0a/80/b80a80e1-645d-7521-1dc5-c49b062145b2/mzaf_11306385202613861298.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e5/a1/38/e5a138bb-15c0-bbfa-3a0e-4a6fce961bf3/00602567591637.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (12, 'De Música Ligera', 'Soda Stereo', 1990, 'itunes', '262638322', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/8b/fe/448bfec6-c6ea-df6d-18db-930aab3744c7/mzaf_620063838509946007.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/46/99/42/469942d2-3f7d-32cc-8d9f-f0ee7844cd7b/mzi.rpicvdyw.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (13, 'Lamento Boliviano', 'Enanitos Verdes', 1994, 'itunes', '1444018314', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/ae/49/7c/ae497c27-3ce9-7dc7-ca17-ec32e3660a92/mzaf_15087595509787127976.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/b8/b1/03/b8b103ad-db08-1f19-a2e0-f2038743da0c/00602547146529.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (14, 'La Ingrata', 'Café Tacvba', 1994, 'itunes', '1443831454', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/28/77/82/287782bf-bc5d-6c1c-32b0-9b37a6ebaa5a/mzaf_14959146505877478021.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e5/22/e1/e522e118-2e38-c70e-3fa5-f9bbbb812eec/00602537877204.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (15, 'Rayando el Sol', 'Maná', 1990, 'itunes', '298319623', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/7e/ea/87/7eea87bf-0a06-b5fa-2ec1-bb74291c9535/mzaf_17208985149377484606.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ef/07/ad/ef07ad68-ea4c-d9cf-fe84-7a918a5bc01e/825646935291.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (16, 'Molotov - Gimme Tha Power', 'Molotov', 1997, 'itunes', '1440751915', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/80/f4/07/80f407ea-43ea-e52d-944a-939e60249219/mzaf_6424361595156641619.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/05/cf/12/05cf1293-6623-6447-d5dc-2fa1c16d56d7/00602547844005.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (17, 'Smells Like Teen Spirit', 'Nirvana', 1991, 'itunes', '1440783625', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/65/49/4e/65494e02-b6d3-26d8-6b0c-9bd98dcf4d5d/mzaf_7665413316386155700.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/95/fd/b9/95fdb9b2-6d2b-92a6-97f2-51c1a6d77f1a/00602527874609.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (18, '...Baby One More Time', 'Britney Spears', 1998, 'itunes', '268498814', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/21/df/b8/21dfb85b-01d0-1f91-ba1b-9f6b92a3b092/mzaf_7824855878564177263.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/e3/37/ef/e337efb0-276c-b3b0-6819-35496a796e6a/886443653156.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (19, 'La Camisa Negra', 'Juanes', 2004, 'itunes', '1440652265', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/84/de/46/84de46ef-f9f8-c6ad-fb6e-f6d5ca7571b7/mzaf_17789816509198950478.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/21/1d/ad/211dad4f-69f6-9ac3-4c3b-3116dd3de4d4/06UMGIM24053.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (20, 'Hips Don\'t Lie', 'Shakira feat. Wyclef Jean', 2006, 'itunes', '252431056', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/8e/3c/d4/8e3cd449-7e78-cb6f-d10a-fb9d7b420ee9/mzaf_5985012586766468700.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/fa/c7/2a/fac72a5a-c603-577d-304b-f72671eeb5c4/886443423780.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (21, 'Gasolina', 'Daddy Yankee', 2004, 'itunes', '1786000124', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/6c/56/33/6c5633cf-a5f0-d489-f3e2-4fdd9b821ef3/mzaf_417409533127729756.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2f/66/f0/2f66f0f1-c3c2-9dc0-8391-04804cabc8cf/24CRGIM46808.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (22, 'Dile', 'Don Omar', 2003, 'itunes', '1444057863', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/1e/8a/a5/1e8aa55c-cf6e-fdb1-cbdf-3a339ff01859/mzaf_8496884144406385317.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/30/ca/4b30ca04-f64f-6f20-fa0c-514fb8cae085/00602547146543.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (23, 'Rakata', 'Wisin & Yandel', 2005, 'itunes', '1443180424', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/13/6a/2e/136a2e22-3837-77aa-f94a-89ca851b2e1a/mzaf_5985012586766468700.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/55/b2/24/55b22416-ca4f-0158-5cf0-13fba3599a67/00602498877030.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (24, 'Despacito', 'Luis Fonsi & Daddy Yankee', 2017, 'itunes', '1447401620', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0d/cb/ec/0dcbec41-5e9e-bd09-7cdd-fdff44acdf78/mzaf_17345185466754008149.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e2/ef/f0/e2eff0bc-c51d-7de5-9280-6891ddcee71b/18UMGIM85289.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (25, 'Dakiti', 'Bad Bunny & Jhay Cortez', 2020, 'itunes', '1541797200', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/43/b2/47/43b247c3-8fdb-92a0-27cd-36dfa4929773/mzaf_14630370238886446876.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/09/b6/4f/09b64f9c-7389-cf77-0a1f-366a3ca4ea99/886445582379.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (26, 'Rolling in the Deep', 'Adele', 2010, 'itunes', '420075073', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/5a/2f/5d/5a2f5d75-ec7e-40dc-6a3f-db905c1bcfd1/mzaf_16543888365115291244.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/80/e7/bb/80e7bb30-4e09-c128-d7aa-d93aeb482a52/00602498263598.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (27, 'Uptown Funk', 'Mark Ronson feat. Bruno Mars', 2014, 'itunes', '936932408', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/7e/ea/87/7eea87bf-0a06-b5fa-2ec1-bb74291c9535/mzaf_17208985149377484606.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ef/07/ad/ef07ad68-ea4c-d9cf-fe84-7a918a5bc01e/825646935291.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (28, 'Shape of You', 'Ed Sheeran', 2017, 'itunes', '1193701401', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/33/c2/f0/33c2f0f4-5d96-48c0-761a-0352125580aa/mzaf_14959109015942487442.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/c6/33/c2/c633c2a3-28c0-f86a-74d1-fc6972e61a29/081227982263.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (29, 'Blinding Lights', 'The Weeknd', 2019, 'itunes', '1488408565', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/64/00/cb/6400cb59-c3d5-252a-cf91-1c5c05c6d3df/mzaf_6718045618826724391.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/aa/e6/a4aae66b-80de-2216-e57d-f421f2495b6d/00602547202324.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (30, 'As It Was', 'Harry Styles', 2022, 'itunes', '1615585008', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/eb/45/b9/eb45b98f-43b5-d142-bfe8-b3bf956fe73e/mzaf_14920625345759795088.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f2/87/44/f2874400-b61a-035d-007a-d0b8f047e1ec/00602537542980.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 19:53:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (31, 'Bohemian Rhapsody', 'Queen', 1975, 'itunes', '6781024437', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4b/83/09/4b8309c3-e3b2-10bd-ea80-ec017d832503/mzaf_9752264660400108875.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8b/0a/ea/8b0aea60-6f4a-195b-5958-cdf459c2333b/602527644271.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:19');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (32, 'Stayin\' Alive', 'Bee Gees', 1977, 'itunes', '1440900114', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3f/26/77/3f2677d0-8077-c16a-7eea-7795fa614e0f/mzaf_14501202821130740263.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/6d/ed/e9/6dede96a-6c1b-c5bb-001b-e3039195bdbb/00602567067177.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:19');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (33, 'Dancing Queen', 'ABBA', 1976, 'itunes', '1422648513', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ec/b1/63/ecb163bc-aff2-4dd2-d40b-c044f0b9fa4d/mzaf_4358783485405794088.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/60/f8/a6/60f8a6bc-e875-238d-f2f8-f34a6034e6d2/14UMGIM07615.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:19');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (34, 'Hotel California', 'Eagles', 1976, 'itunes', '635770202', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/17/30/06/1730066d-13fb-6803-0e52-46d4762b94e0/mzaf_8068080726527063383.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/88/16/2c/88162c3d-46db-8321-61f3-3a47404cfe76/075596050920.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:20');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (35, 'September', 'Earth, Wind & Fire', 1978, 'itunes', '1456623340', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/49/2d/44/492d441e-f0ce-5c3a-dcc6-3a892d2600f2/mzaf_2765278844043228646.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/5c/8e/19/5c8e191d-b458-fc29-54ef-bd9367835044/886447618547.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:20');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (36, 'Don\'t Stop Believin\' (2024 Remaster)', 'Journey', 1981, 'itunes', '169003415', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0f/e9/54/0fe95410-dc38-8696-0259-f61d869e9fca/mzaf_13616088119456591905.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/71/2d/61/712d617d-f4a4-5904-1b11-d4b4b45c47c5/828768588925.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:20');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (37, 'Highway to Hell', 'AC/DC', 1979, 'itunes', '574044008', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d0/54/a9/d054a909-fe00-757a-b5fb-3760ea7cdf13/mzaf_15087080229874880055.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b9/c8/ef/b9c8ef42-bbc9-64df-11f8-717571f6730f/886443673458.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:20');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (39, 'Take On Me', 'a-ha', 1985, 'itunes', '380907765', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f2/03/4f/f2034f41-707f-7111-bc63-e5d3cf7f2240/mzaf_17215043934336702540.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/c6/e1/c8/mzi.ixgzfcmc.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:21');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (40, 'Sweet Child O\' Mine', 'Guns N\' Roses', 1987, 'itunes', '1377826892', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0d/cb/f3/0dcbf381-7cbf-78b8-7f74-d5789adf65a1/mzaf_17081805577020235844.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/56/47/b7/5647b700-6b9d-9e72-ec9f-51140b6d4492/00602567673781.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:21');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (41, 'Livin\' On a Prayer', 'Bon Jovi', 1986, 'itunes', '1422955211', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/75/15/30/75153020-b7c4-7958-8907-4aa1b965dc24/mzaf_2377504467597068152.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/40/16/3e/40163e24-6985-b785-d4ea-cbae07d74812/06UMGIM05422.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:21');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (42, 'Girls Just Want to Have Fun', 'Cyndi Lauper', 1983, 'itunes', '400603693', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/95/1d/ed/951ded3d-4e31-1452-42b6-cc36070a2204/mzaf_10794841548233618528.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/8a/8c/13/8a8c13e0-06af-1710-7b7d-ebec65fb8361/074643893022.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:21');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (43, 'Like a Virgin', 'Madonna', 1984, 'itunes', '80815215', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/8d/d6/51/8dd65169-ee3e-9fac-5166-8dbb18eddd9e/mzaf_13860079520336234165.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/8e/80/32/8e803264-c925-14dd-3412-2d7652c3df7b/mzi.wxptosaa.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:22');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (44, 'Never Gonna Give You Up', 'Rick Astley', 1987, 'itunes', '1773293184', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ae/6a/21/ae6a2188-3402-214d-be3e-10473798d770/mzaf_1639432720182834181.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/db/9e/2a/db9e2ae0-cb9f-f2a9-2774-de399dff2580/4099964133639.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:22');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (45, 'Wake Me Up Before You Go-Go', 'Wham!', 1984, 'itunes', '193084947', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/59/d0/df/59d0df1f-b9b0-c1f0-d27e-ad59ee9fe1fa/mzaf_15629855503092199047.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ee/49/ac/ee49accc-78bd-bcdb-1aff-c40c1ac3ccc4/074643959520.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:22');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (46, 'Every Breath You Take', 'The Police', 1983, 'itunes', '1440882897', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6c/b4/79/6cb47947-0860-8788-95b1-a2b0a908f342/mzaf_4654925634744235278.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/42/b7/db/42b7dbe1-d13f-c600-5b78-daa57c5d0f08/06UMGIM50761.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:23');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (47, 'Eye of the Tiger', 'Survivor', 1982, 'itunes', '254685026', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fe/fa/9e/fefa9edd-c023-4d1c-1012-08bfb0ec69e6/mzaf_4651653238471209843.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f9/02/8f/f9028f63-7a55-235e-f789-1e8946430fa2/614223201122.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:23');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (49, 'Lamento Boliviano', 'Los Enanitos Verdes', 1994, 'itunes', '724899007', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/15/ad/01/15ad0156-cbb5-7917-ec9a-93e6c11c727f/mzaf_10988636680029279524.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/61/77/a6/6177a695-25f3-3326-2178-caf51b5d5170/00724349964051.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:23');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (50, 'La Ingrata', 'Café Tacvba', 1994, 'itunes', '36401148', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/66/36/ba/6636ba25-08d6-fc05-e852-f226a40ab0a8/mzaf_4298349430384790032.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/2d/95/95/2d959591-9063-f01e-da83-b02d8d6a8651/s06.bsbqejds.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:24');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (51, 'Rayando el Sol', 'Maná', 1990, 'itunes', '42017785', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3f/01/86/3f0186bb-c33c-2d9e-0438-0eebdb8ed03d/mzaf_13744697863124499124.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/b2/27/d8/b227d8b8-21c2-79f4-18ef-4e90f281f965/s06.gqkqqnvt.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:24');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (52, 'Gimme tha Power (Urban Mix)', 'Molotov', 1997, 'itunes', '1443615544', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b5/2e/a4/b52ea469-f444-35ac-c1b4-0ca67da96541/mzaf_10948915690052298724.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/61/7a/3c/617a3c61-6ed7-1c46-e3e6-cd01207efcb0/00602517746978.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:24');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (53, 'Matador', 'Los Fabulosos Cadillacs', 1993, 'itunes', '297921308', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/91/d5/83/91d5836b-5162-4dd1-dae0-7281d5ee0c0a/mzaf_6357776402167711316.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/b8/df/a7/b8dfa7ff-3949-9532-4e6d-9c7afc5611fe/mzi.xgpwmdem.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:24');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (54, 'Entre Dos Tierras', 'Héroes del Silencio', 1990, 'itunes', '697634977', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c6/c8/25/c6c82525-eddb-98dc-d363-a8983b7eedac/mzaf_6287803120614849579.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/1d/9a/a4/1d9aa490-f6cf-931b-35e3-43d65740402a/mzm.uubsfawd.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (55, 'La flaca', 'Jarabe de Palo', 1996, 'itunes', '695986378', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/22/9d/6f/229d6f84-70ca-7c16-7162-2f8aebb80a26/mzaf_3472643656792363307.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/98/cf/d4/98cfd417-b114-5219-ac6e-61b29c2dcb8d/724354214158.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (56, 'Devuélveme a Mi Chica', 'Hombres G', 1985, 'itunes', '131366748', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ec/a1/9c/eca19c55-d62a-8a53-a9ee-b3d0f94a5034/mzaf_12262548258806083264.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Features125/v4/84/5a/75/845a75a4-cc81-4325-9ba3-e40c190f38fd/dj.rmjgttvf.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (57, 'Tren al Sur', 'Los Prisioneros', 1990, 'itunes', '723798834', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/58/f6/32/58f632df-00e7-4668-8d7e-7fa60b4baa68/mzaf_14045893749467092509.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/19/61/33/196133ce-3e20-c948-879a-f0cacc397fbb/00077774236553.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:25');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (58, 'Afuera', 'Caifanes', 1994, 'itunes', '205385055', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1a/4e/b7/1a4eb710-3341-49c3-a3dc-2b437ed0f38f/mzaf_6533915292203955276.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Features115/v4/a9/d2/d2/a9d2d2cd-1be4-f8b0-574d-cd994aedd277/dj.yduzfbus.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:26');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (59, 'Flaca (En Directo 2005)', 'Andrés Calamaro', 1997, 'itunes', '89605083', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e4/7f/a4/e47fa4aa-5300-e6d3-2aa8-b663835aab14/mzaf_4782162056512420801.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d2/5d/86/d25d8619-d5fd-531f-f644-ee64061d91fd/mzi.bcridyjy.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:26');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (60, 'Persiana Americana', 'Soda Stereo', 1986, 'itunes', '321882520', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/45/8f/6b/458f6b6a-a1f6-e7a3-3ad4-d605bfda8ef7/mzaf_1608050626101804857.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/05/e3/65/05e365e6-c318-e16d-0a27-1d896ba231f2/mzi.hvktyhmz.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:26');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (61, 'La Muralla Verde', 'Los Enanitos Verdes', 1986, 'itunes', '187443614', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1b/bb/ef/1bbbef1f-9885-c2d6-d5a4-c70f560ada34/mzaf_5861615226252341200.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Features124/v4/3b/8d/37/3b8d374a-e4ef-b3ed-adf3-c24f7df39659/dj.sjjpzwfx.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:27');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (62, 'Eres', 'Café Tacvba', 2003, 'itunes', '1444184596', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ca/b6/88/cab68811-39fe-97bb-47da-7903fb274e07/mzaf_4817666131173906366.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/c0/82/4e/c0824e1f-1c08-93d1-2377-8b8d13c64242/06UMGIM10078.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:27');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (64, 'Clavado en un Bar', 'Maná', 1997, 'itunes', '306124358', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/73/21/14/732114c8-e61c-0be4-3c45-f7d6f867a2ea/mzaf_13715431900222570581.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a3/39/fd/a339fdf6-e8f6-0a88-8799-b1db02c3aee9/mzi.nvqsivqv.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:27');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (66, '...Baby One More Time', 'Britney Spears', 1998, 'itunes', '273143820', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/2a/ef/e5/2aefe5c7-e83b-07b1-227e-117347aa3006/mzaf_11333878250757508664.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/51/73/28/5173280b-9b5e-c5e4-d3f8-a2612d044543/888880423368.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:28');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (67, 'I Want It That Way', 'Backstreet Boys', 1999, 'itunes', '283567164', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/12/cd/f8/12cdf81c-f174-cd45-9a56-9b2388df9e63/mzaf_2642298639219088626.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/5f/6b/e9/5f6be919-1b9e-30ef-45b7-cc27fc428fd5/012414167224.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:28');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (68, 'Wannabe', 'Spice Girls', 1996, 'itunes', '1573849255', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/db/cb/c6/dbcbc688-8277-b365-8deb-1da3c30da079/mzaf_7842872759474974048.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e1/92/8f/e1928fcb-0204-ca19-597a-6edaf8e6ebc8/21UMGIM16233.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:29');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (69, 'Wonderwall', 'Oasis', 1995, 'itunes', '1517447333', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ab/16/93/ab16933c-6203-3db9-9da9-513ff1c8496d/mzaf_16993612140334549994.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/04/92/e0/0492e08b-cbcc-9969-9ad6-8f5a0888068c/5051961007107.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:29');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (70, 'All the Small Things', 'blink-182', 1999, 'itunes', '1440840510', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/98/22/8d/98228d8c-b66b-ef27-c97f-f44c4abb632e/mzaf_1096879951067266311.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/c1/3d/86/c13d8619-0794-ceee-6b1b-d0709119a9cf/16UMGIM35657.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:29');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (71, 'Basket Case', 'Green Day', 1994, 'itunes', '1160082180', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d3/2b/fe/d32bfe59-ce6f-2130-7445-589be60c4b17/mzaf_14529423277593289725.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/88/83/e7/8883e74b-1b7c-0725-09de-21e4e00d54b5/093624915713.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:29');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (72, 'Mr. Brightside', 'The Killers', 2004, 'itunes', '1440891171', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c3/a0/30/c3a03008-17c5-aa29-6c6a-5e757ccdbaa5/mzaf_6073120660767081787.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/11/64/9c/11649c80-2066-dba8-77a9-df7eecae26c1/17UM1IM06937.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:30');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (73, 'In the End', 'LINKIN PARK', 2001, 'itunes', '590431785', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d9/33/34/d933341d-ba95-dc3b-11a3-34d6632dd62e/mzaf_10942671303595386057.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/53/a7/7f/53a77fab-c54c-a57b-8130-248fc12d0c80/093624948995.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:31');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (74, 'Lose Yourself', 'Eminem', 2002, 'itunes', '1440903439', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/13/5a/61/135a6154-8ca2-0523-1fa2-f4ac0ea9e1e7/mzaf_13242749689945681184.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/08/23/fc/0823fcd9-cb44-695b-32bf-b3bf51d9f800/00606949351229.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:31');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (75, 'Seven Nation Army', 'The White Stripes', 2003, 'itunes', '1533513537', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/fe/2d/58/fe2d587f-6344-3fb3-43f7-d318a6253dcc/mzaf_16825320951570507954.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/07/25/09/0725098a-09f4-f240-e551-94384a590371/886448799009.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:32');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (76, 'Toxic', 'Britney Spears', 2003, 'itunes', '251948354', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ae/c4/7f/aec47f56-842d-49b4-558b-7a7523fd6728/mzaf_6693111381462300599.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/38/8b/7a/388b7a8f-10ff-a4e0-7624-65e29ac6a793/828765374828.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:32');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (78, 'Dile', 'Don Omar', 2003, 'itunes', '1467968652', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bc/74/ac/bc74ac55-2090-82f5-a17f-c1df01b53431/mzaf_9478164458814610720.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/71/44/ab/7144ab43-17de-e8a2-fa09-21f333ec3485/06UMGIM15438.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (79, 'Rakata (feat. Ja Rule) [Remix]', 'Wisin & Yandel', 2005, 'itunes', '1488850781', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b9/ef/11/b9ef1192-dabd-ce54-58cb-40862299c9cb/mzaf_2807467968762859719.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/2c/94/bc/2c94bc9f-21ac-dee6-1f81-a9b03e17cd3f/19UM1IM00208.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (80, 'Atrévete-Te-Te', 'Calle 13', 2005, 'itunes', '159602268', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f3/d5/95/f3d59560-619a-1f23-fe3b-fb27d93efde5/mzaf_2767141673724577259.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/5f/c6/1c/mzi.bakgwfkb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (81, 'Mayor Que Yo', 'Reggaetones', 2005, 'itunes', '280200567', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/86/00/02/860002cc-6732-0089-09b4-0dd775a91afd/mzaf_9594010673117719553.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/68/46/14/mzi.sanivbue.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (82, 'Danza Kuduro (feat. Lucenzo)', 'Don Omar', 2010, 'itunes', '1440636498', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/19/ee/06/19ee06be-a55b-39f2-c367-ffb0b577bc42/mzaf_864096193827270374.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/be/9d/22/be9d22c2-99b2-9e26-11dd-d1a043779b8d/10UMGIM27798.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:34');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (84, 'DÁKITI', 'Twinkle Twinkle Little Rock Star', 2020, 'itunes', '1695917428', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/43/b2/47/43b247c3-8fdb-92a0-27cd-36dfa4929773/mzaf_14630370238886446876.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b5/6a/1f/b56a1ffe-248c-82a6-66ae-ceca294440b6/196922542022_Cover.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:34');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (85, 'Blinding Lights (Remix)', 'The Weeknd & ROSALÍA', 2019, 'itunes', '1542842761', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/12/73/ca/1273ca46-233a-5331-189b-25ac1d656533/mzaf_976341070785891411.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/61/e7/3f/61e73f94-018d-5f50-50ec-8521952bc72e/20UM1IM11629.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:36');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (86, 'Counting Stars', 'OneRepublic', 2013, 'itunes', '1471704175', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b0/db/7f/b0db7fbe-f8ff-1f67-fe72-ca8185ffbca2/mzaf_15298650366584767800.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/25/46/a7/2546a71a-b2bb-b4c9-4c52-a4daa3ae23ca/13UMGIM15076.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:26:37');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (87, 'Periódico de Ayer', 'Héctor Lavoe', 1976, 'itunes', '1706890456', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/39/ab/e9/39abe9eb-ef7d-2e63-0d49-6bae8ee25b02/mzaf_3419190476189538262.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/f3/32/20/f33220ec-fe7f-6977-4773-390aeca44f0d/198026006936.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:30');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (88, 'La Vida Es un Carnaval', 'Celia Cruz', 1998, 'itunes', '1445663595', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/6f/f9/2e/6ff92e11-47b3-8084-6a42-bb3efbf11d1d/mzaf_3007570206376941106.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/1a/22/3b/1a223bd0-2620-fdbf-c561-f1aee5cee9eb/00602567162544.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:30');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (89, 'Vivir Mi Vida', 'Marc Anthony', 2013, 'itunes', '668743167', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/10/fd/bf/10fdbf20-d17d-a8a2-6058-c1ef9f221068/mzaf_9159790581568803090.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f7/24/ce/f724ce48-4d0d-0cbc-3493-3d935142e5e6/886443947238.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:31');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (90, 'Rebelión (feat. La Verdad)', 'Joe Arroyo', 1986, 'itunes', '455561899', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a0/84/7a/a0847ad6-7868-2a99-1b4b-f04aaa8d85e0/mzaf_5401399381137242094.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/51/fe/49/51fe4973-85fd-e8fd-e580-b76b31b81859/mzm.wsptprxt.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:31');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (91, 'Idilio', 'Willie Colón', 1993, 'itunes', '374542161', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/02/7f/91/027f9106-9272-1e93-3398-f61eb28e898a/mzaf_561721440867387523.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/bf/ac/93/bfac9310-74bb-871e-4ff2-f46cdc7ee4b9/mzi.uvjpaijp.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:31');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (92, 'La Bilirrubina', 'Juan Luis Guerra 4.40', 1990, 'itunes', '19468966', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/3d/aa/32/3daa32b8-9f89-a8d2-a420-4ea9890b7150/mzaf_7476439558404416835.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/64/7c/57/647c5772-e5a3-aa7b-062c-c7558a03d9db/ticket.leadndxy.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:32');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (93, 'Burbujas de Amor', 'Juan Luis Guerra 4.40', 1990, 'itunes', '19468968', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c6/09/3e/c6093e8a-5436-fea2-e385-eaff4e9b5096/mzaf_15890603483954066997.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/64/7c/57/647c5772-e5a3-aa7b-062c-c7558a03d9db/ticket.leadndxy.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:32');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (94, 'Gotas de Lluvia', 'Grupo Niche', 1995, 'itunes', '251568849', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cc/95/d3/cc95d39d-4bb0-e303-7266-21679cdd3d65/mzaf_9245496086734160180.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/02/e0/de/02e0de28-87e8-360d-3991-c382edc29fdb/mzi.gqlhbepl.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:32');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (95, 'Valió la Pena', 'Marc Anthony', 2004, 'itunes', '201265571', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/fc/65/81/fc65811d-70ba-debf-9cc5-a87a7e939161/mzaf_578350659331634266.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Features/96/08/dc/dj.lrssvrvw.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:32');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (96, 'Tu Amor Me Hace Bien', 'Marc Anthony', 2004, 'itunes', '190550137', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b9/41/42/b941424b-a6a5-7473-b502-c9f601261322/mzaf_8340871755705804192.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/fc/2c/9f/fc2c9f8f-07b5-8988-3e00-5d8653f9f733/mzi.zqwfeibd.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (97, 'Amor Prohibido', 'Selena', 1994, 'itunes', '1703307732', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e9/e0/88/e9e08860-e087-16bd-a507-42899ae205dd/mzaf_7786993142762889875.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/a6/1a/40/a61a408a-c4e1-fb7c-849c-fe3281d234e1/15UMGIM04863.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (98, 'Como La Flor', 'Selena', 1992, 'itunes', '1440827900', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0d/52/1e/0d521e49-37a0-1c8b-fa55-8fb45327be55/mzaf_17182552118831304591.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e5/64/06/e56406be-4f9d-ea3e-7a41-be0fba42894a/15UMGIM04864.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (99, 'Bidi Bidi Bom Bom', 'Selena', 1994, 'itunes', '1440827910', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/33/cb/cb/33cbcba9-4d5b-7a46-0168-b63411100086/mzaf_18214762324381806856.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e5/64/06/e56406be-4f9d-ea3e-7a41-be0fba42894a/15UMGIM04864.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:33');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (100, 'Cómo Te Voy a Olvídar', 'Los Ángeles Azules', 1996, 'itunes', '1440927120', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/25/85/b3/2585b3d8-ac5d-71bc-2cc4-942bab569138/mzaf_8161711833305640837.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/39/da/be/39dabe11-1599-5e8b-0e82-103768b80580/00801472063520.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:34');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (101, 'Nunca Es Suficiente', 'Los Ángeles Azules & Natalia Lafourcade', 2018, 'itunes', '1800785982', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/aa/b0/82/aab082af-7784-bbdc-43e0-64f2968ec38c/mzaf_11355082616196693102.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/5b/c3/2c/5bc32ccd-91d2-cfe6-0093-48aaa5b830f0/602567647539_Cover.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:34');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (102, 'El Rey', 'Vicente Fernández', 1971, 'itunes', '322076425', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/17/cb/9b/17cb9bb6-bfef-8622-4dd2-1365cb2a97f3/mzaf_15943127848695173612.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/c6/f5/81/c6f581d2-e7c3-37c9-5afb-718e79203533/mzi.tglyjhrk.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:34');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (103, 'Volver Volver', 'Vicente Fernández', 1972, 'itunes', '322077972', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ad/d6/b9/add6b921-2442-5f10-46c3-79aee84ec4c2/mzaf_3657937127561661018.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/cc/a2/be/cca2be5b-7e0b-6d4e-73ac-22c6e5011b75/dj.ncpwkoyc.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:34');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (104, 'Adiós Amor', 'Christian Nodal', 2017, 'itunes', '1440902525', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cc/0c/7a/cc0c7af7-915c-554a-be52-1a1da6dbf32d/mzaf_12083257902042068985.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/ca/70/a4/ca70a457-5d72-0e11-87a8-fb8dba93e204/17UM1IM16287.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:35');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (105, 'La Chona', 'Los Tucanes de Tijuana', 1995, 'itunes', '1301513530', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3c/94/3b/3c943bb2-9400-3aa9-91eb-3ff13d6ac92e/mzaf_10100104700067888212.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/fc/0b/00/fc0b0020-aaac-4804-e556-d10f73e7f905/018736747175_cover.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:35');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (106, 'Ella Baila Sola', 'Eslabon Armado & Peso Pluma', 2023, 'itunes', '1677446410', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8d/2a/20/8d2a20dd-7391-afd1-c543-009c87414265/mzaf_10873691963030604339.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b1/9b/95/b19b9506-5696-ad86-1c85-d198503adfbf/816144021906_Cover.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:35');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (107, 'un x100to', 'Grupo Frontera & Bad Bunny', 2023, 'itunes', '1682500319', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/af/44/ac/af44ac2f-9dbe-a956-f529-8311b618074e/mzaf_892284930014907127.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b6/74/4d/b6744dbd-77ed-413a-3777-5ac6a2e780eb/197188732554.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:36');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (108, 'Botella Tras Botella', 'Gera MX & Christian Nodal', 2021, 'itunes', '1892164629', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3c/c6/54/3cc65495-a90c-dad5-f4cf-50e550dbfa48/mzaf_16477272514681720722.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/3f/d4/7c/3fd47cca-c704-7c5b-dba0-deebb606ef6f/00602438235018_Cover.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:36');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (109, 'Ahora Te Puedes Marchar', 'Luis Miguel', 1987, 'itunes', '671129674', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/88/90/58/88905885-4c88-b640-ac23-a233e7a8aaf1/mzaf_3278162798284304367.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d9/58/af/d958afe4-2f9c-cf24-4070-37fc970061ce/825646432202.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:36');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (110, 'La Incondicional', 'Luis Miguel', 1988, 'itunes', '101069172', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a2/d6/5e/a2d65ea2-9499-a8a1-42cf-eb8936541f06/mzaf_9722074846622436262.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/27/56/16/275616ef-8e2f-4b5c-7c6f-87bbe5b81314/mzi.vdosoaak.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:36');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (111, 'Suave', 'Luis Miguel', 1993, 'itunes', '100986783', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/46/f1/ba/46f1bab9-7957-dbd6-d01a-ee960aa2ff29/mzaf_18043170373093598185.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/8b/1f/1d/mzi.iofcclws.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:37');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (112, 'Torero', 'Chayanne', 2002, 'itunes', '162308851', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f1/de/e0/f1dee091-2f3c-262f-a16c-ab0fdbb6e6b1/mzaf_819356996339502348.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/45/eb/eb/45ebebe8-8eab-ccdc-e610-0b029b02ceb3/mzi.flmctplg.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:37');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (113, 'Salomé', 'Chayanne', 1998, 'itunes', '158401743', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ef/1c/18/ef1c18f6-fe9c-74a8-925e-bf894fcc1ef3/mzaf_5393365758740774093.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/d8/da/55/mzi.tejiipmk.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:37');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (114, 'Dejaría Todo', 'Chayanne', 1998, 'itunes', '158401183', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/8f/21/55/8f215529-ea6a-d604-5742-c647f0ae2c86/mzaf_319648680003843676.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/d8/da/55/mzi.tejiipmk.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (115, 'Livin\' la Vida Loca', 'Ricky Martin', 1999, 'itunes', '192821659', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/08/a7/cb/08a7cb6d-0618-3c01-6b80-2b92aaca7406/mzaf_15654413058067067771.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ab/3c/ed/ab3cedd0-03a6-0802-ec42-2f48c4eb118c/074646989128.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (116, 'La Mordidita (feat. Yotuel)', 'Ricky Martin', 2015, 'itunes', '953329401', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f6/a5/77/f6a577e4-5e8c-d8b1-7f0b-01fee23d1801/mzaf_10941276172386921030.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/6f/7e/68/6f7e683d-1ef0-2724-edfc-c70f313350a1/dj.gpgasqyg.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (117, 'Corazón Partío', 'Alejandro Sanz', 1997, 'itunes', '193410897', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/82/70/a0/8270a04d-a979-49cf-7a72-bf33882481a1/mzaf_316092880046968071.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/e0/69/65/mzi.wefyxwke.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:38');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (118, 'Amiga Mía', 'Alejandro Sanz', 1997, 'itunes', '31740483', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1e/c0/17/1ec01738-d0b9-5ca5-248c-8fc41138f94f/mzaf_1053420456207273623.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/a4/ee/fe/a4eefebe-f64e-9250-b91f-f66ff956deb3/mzm.oeidtsbm.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:39');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (119, 'Hero', 'Enrique Iglesias', 2001, 'itunes', '1440914005', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7a/6f/e5/7a6fe5a5-bb1f-3373-645c-02e73647134f/mzaf_8603485245839528919.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b0/58/5e/b0585e4d-e16d-dece-a9a8-d5c9f33bbd45/06UMGIM07696.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:39');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (120, 'Bailando (English Version) [feat. Sean Paul, Descemer Bueno & Gente de Zona]', 'Enrique Iglesias', 2014, 'itunes', '1440819669', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/8f/d1/5f/8fd15faf-0ebe-75c1-75b3-490e6e874625/mzaf_15170278430104937002.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c7/18/3e/c7183ef7-49f1-8941-03cf-ad17ca8b97ea/00602537854097.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:39');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (121, 'Andar Conmigo', 'Julieta Venegas', 2003, 'itunes', '251197279', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2b/b5/e6/2bb5e6a9-9220-77fe-3e5b-a4f1e9758efa/mzaf_13956117157476340570.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/41/ec/dd/41ecddff-a8e2-6ce2-5c4a-60ee909e65ea/mzi.ajqhjytq.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:40');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (122, 'Me Voy', 'Julieta Venegas', 2006, 'itunes', '604808080', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/7f/9e/6d/7f9e6dac-39e5-b517-f3af-581820d57aa1/mzaf_3096117638014918497.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/20/02/1e/20021e77-06d1-b186-48ba-4b42eb3399d3/888880242693.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:40');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (123, '¿Cómo Te Atreves?', 'Intocable', 2016, 'itunes', '714893516', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/db/56/92/db56926b-c887-a3f5-006d-0d6641d3f607/mzaf_5404065746808359386.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/ec/6e/96/ec6e96fb-a9d4-065d-2aed-519fd4e4a5a2/05099920772550.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:41');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (124, 'Traicionera', 'Pastor López', 2016, 'itunes', '131875374', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a9/f5/dd/a9f5dd2b-10ad-0c38-8b84-ce474c65ff3d/mzaf_10649998650246709925.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/8e/0c/36/mzi.nyflzqwg.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:41');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (125, 'Tacones Rojos', 'Sebastián Yatra', 2021, 'itunes', '1590072813', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/3c/a6/66/3ca66678-4874-7cea-4def-87661730de9d/mzaf_3664229575971672102.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/77/10/77/77107786-7898-b5ea-180a-6186898d545e/21UM1IM20550.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:41');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (126, 'Around the World', 'Daft Punk', 1997, 'itunes', '696886431', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4c/a5/d7/4ca5d77c-d5d9-efeb-9838-600f5b60bde8/mzaf_7271503176898847087.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Features115/v4/34/8d/c7/348dc71c-d75e-9baf-671a-994e9e74b018/dj.pimdxdmf.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:41');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (127, 'One More Time', 'Daft Punk', 2000, 'itunes', '697195462', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5d/93/d8/5d93d83f-ad1e-da4d-1d79-9937bdff24ec/mzaf_14396932211949300852.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/fd/4a/77/fd4a77db-0ebc-d043-41a2-f32fa1bb0fb4/dj.qrikkdwj.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:42');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (128, 'Harder Better Faster Stronger', 'Daft Punk', 2001, 'itunes', '697195787', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8d/a4/4e/8da44e8f-9705-6182-686c-332714c54671/mzaf_17406318046701183138.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/fd/4a/77/fd4a77db-0ebc-d043-41a2-f32fa1bb0fb4/dj.qrikkdwj.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:42');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (129, 'Levels', 'Avicii', 2011, 'itunes', '1440787349', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/66/dc/bd/66dcbd68-b557-bdfd-f2c2-a05491758783/mzaf_13654489760720011690.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/67/38/43/67384338-9ed7-fc68-5927-93f1fcf4705d/11UMGIM36900.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:42');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (130, 'Wake Me Up', 'Avicii', 2013, 'itunes', '1440872929', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/68/1e/60/681e601f-e1f2-4ebb-37de-adf00bdf57b6/mzaf_8266263075137964740.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/18/5b/1e/185b1ef5-5d97-19d8-aebf-8e29e41874ef/13UAAIM59255.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:43');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (131, 'Summer', 'Calvin Harris', 2014, 'itunes', '922876189', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c3/32/f1/c332f138-aa3c-52b8-c414-e85111b58bf5/mzaf_12226515580236242706.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/da/50/cc/da50cc80-3515-a38d-369b-0d700ffd249d/886444820448.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:43');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (132, 'Feel So Close (Radio Edit)', 'Calvin Harris', 2011, 'itunes', '450132719', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/85/b0/f9/85b0f9c8-c4e3-d705-c02b-5090c7f82896/mzaf_5050153803577872037.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/15/ba/ec/15baec26-2db7-0abd-4197-76372183a628/mzi.xbpaeiac.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:43');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (133, 'Don\'t You Worry Child (feat. John Martin) [Acoustic Version]', 'Swedish House Mafia', 2012, 'itunes', '6798736835', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/77/06/19/77061943-7598-9d06-d1d4-7fe6e4b89a7c/mzaf_9832849938043881705.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7a/a0/33/7aa0335b-167b-c15a-fcac-22e22ed2ea03/5099997933755.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:44');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (134, 'Clarity (feat. Foxes)', 'Zedd', 2012, 'itunes', '1440861976', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3d/19/9d/3d199db0-f98a-65c9-f5b6-b04e845d50b6/mzaf_16026405419014533897.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/d9/f2/2b/d9f22b74-8ef3-73d8-5da1-e5268c42f114/12UMGIM52120.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:44');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (135, 'Sandstorm', 'Darude', 1999, 'itunes', '338349243', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/41/18/93/41189355-9033-e6e4-d7ce-97a7515e7aa9/mzaf_17924145138458674060.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music/01/a1/c8/mzi.tqopjuka.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:44');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (136, 'The Rockafeller Skank', 'Fatboy Slim', 1998, 'itunes', '714928145', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0c/ef/6a/0cef6a5f-3295-1432-ee91-9762ed7eefb8/mzaf_11308969120491565742.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/45/1a/16/451a1673-1aa4-63e7-cfca-8a44ce9d0779/14ULAIM03599.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:45');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (137, 'Satisfaction', 'Benny Benassi & The Biz', 2002, 'itunes', '1712041112', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a9/62/37/a9623748-8068-5016-6ee8-7e18ec23e9f6/mzaf_4883073172019809194.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e8/cb/8e/e8cb8ef7-d3bf-1d12-7516-57755870d0a6/617465117657.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:45');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (138, 'Still D.R.E. (feat. Snoop Dogg)', 'Dr. Dre', 1999, 'itunes', '1444156738', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/00/b8/01/00b801d0-ca58-5b96-a07c-4933b6784ca6/mzaf_17927713563224179032.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/27/6b/4c/276b4c69-99cb-6209-2fd8-3edd17ccfd06/00602517641228.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:45');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (139, 'The Next Episode (feat. Snoop Dogg)', 'Dr. Dre', 1999, 'itunes', '1444157225', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/40/5f/79/405f797f-6923-a20d-a64f-5489921b555a/mzaf_9111124566083149956.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/27/6b/4c/276b4c69-99cb-6209-2fd8-3edd17ccfd06/00602517641228.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:46');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (140, 'Umbrella (feat. JAŸ-Z)', 'Rihanna', 2007, 'itunes', '1441154437', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7b/45/22/7b452241-882c-409b-3a9b-23306b14286a/mzaf_8588243939716013218.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2b/c0/81/2bc081c8-25f0-ba43-d451-587a54613778/16UMGIM59202.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:47');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (141, 'Diamonds', 'Rihanna', 2012, 'itunes', '1444321282', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/26/97/fb/2697fb36-8ef2-9d18-0a2e-6545947b4445/mzaf_9032202105098805603.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/a0/1a/10/a01a1080-7b1d-e475-a03c-394e5cbba66c/12UMGIM53876.rgb.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:47');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (142, '505', 'Arctic Monkeys', 2007, 'itunes', '251499791', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d1/0d/ab/d10dabc8-cceb-e718-401f-01516b009460/mzaf_13845311225859403599.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/82/90/14/829014ad-a301-62ab-bee6-f4cca4457411/mzi.hozudery.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:48');
INSERT INTO `songs` (`id`, `title`, `artist`, `release_year`, `api_provider`, `external_track_id`, `preview_url`, `cover_url`, `difficulty`, `is_active`, `created_at`) VALUES (143, 'Reptilia', 'The Strokes', 2003, 'itunes', '302987569', 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/82/1c/f2/821cf232-955e-ace3-b24e-9e944f0d000b/mzaf_13672834633152538860.plus.aac.p.m4a', 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/f7/e9/2a/f7e92a48-0e20-8286-bbbf-80bd85fbb1af/mzi.gcledsjj.jpg/600x600bb.jpg', 1, 1, '2026-11-30 20:30:48');

DROP TABLE IF EXISTS `song_genres`;
CREATE TABLE `song_genres` (
  `song_id` int NOT NULL,
  `genre_id` int NOT NULL,
  PRIMARY KEY (`song_id`,`genre_id`),
  KEY `genre_id` (`genre_id`),
  CONSTRAINT `song_genres_ibfk_1` FOREIGN KEY (`song_id`) REFERENCES `songs` (`id`) ON DELETE CASCADE,
  CONSTRAINT `song_genres_ibfk_2` FOREIGN KEY (`genre_id`) REFERENCES `genres` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (6, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (7, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (8, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (9, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (10, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (11, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (12, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (13, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (14, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (15, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (16, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (17, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (18, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (19, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (20, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (21, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (22, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (23, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (24, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (25, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (26, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (27, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (28, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (29, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (30, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (31, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (32, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (33, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (34, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (35, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (36, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (37, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (39, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (40, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (41, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (42, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (43, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (44, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (45, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (46, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (47, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (49, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (50, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (51, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (52, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (53, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (54, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (55, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (56, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (57, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (58, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (59, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (60, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (61, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (62, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (64, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (66, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (67, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (68, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (69, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (70, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (71, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (72, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (73, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (74, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (75, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (76, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (78, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (79, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (80, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (81, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (82, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (84, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (85, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (86, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (87, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (88, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (89, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (90, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (91, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (92, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (93, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (94, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (95, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (96, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (97, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (98, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (99, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (100, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (101, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (102, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (103, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (104, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (105, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (106, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (107, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (108, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (109, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (110, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (111, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (112, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (113, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (114, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (115, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (116, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (117, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (118, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (119, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (120, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (121, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (122, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (123, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (124, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (125, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (126, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (127, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (128, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (129, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (130, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (131, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (132, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (133, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (134, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (135, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (136, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (137, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (138, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (139, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (140, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (141, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (142, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (143, 1);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (1, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (5, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (12, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (13, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (14, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (15, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (16, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (19, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (49, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (50, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (51, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (52, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (53, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (54, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (55, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (56, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (57, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (58, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (59, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (60, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (61, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (62, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (64, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (121, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (122, 2);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (2, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (4, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (6, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (7, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (8, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (9, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (18, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (20, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (24, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (26, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (27, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (28, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (29, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (30, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (31, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (32, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (33, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (35, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (39, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (42, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (43, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (44, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (45, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (46, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (66, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (67, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (68, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (69, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (70, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (72, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (73, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (74, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (75, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (76, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (82, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (85, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (86, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (115, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (127, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (129, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (130, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (131, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (132, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (133, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (134, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (140, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (141, 3);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (1, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (6, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (7, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (8, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (9, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (10, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (11, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (12, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (13, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (14, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (15, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (16, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (17, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (18, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (31, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (32, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (33, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (34, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (35, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (36, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (37, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (39, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (40, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (41, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (42, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (43, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (44, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (45, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (46, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (47, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (49, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (50, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (51, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (52, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (53, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (54, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (55, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (56, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (57, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (58, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (59, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (60, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (61, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (64, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (66, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (67, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (68, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (69, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (70, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (71, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (87, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (88, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (90, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (91, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (92, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (93, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (94, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (97, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (98, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (99, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (100, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (102, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (103, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (105, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (109, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (110, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (111, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (113, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (114, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (115, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (117, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (118, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (126, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (135, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (136, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (138, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (139, 4);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (3, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (21, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (22, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (23, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (24, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (25, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (78, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (79, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (80, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (81, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (82, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (84, 5);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (87, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (88, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (89, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (90, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (91, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (92, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (93, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (94, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (95, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (96, 6);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (97, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (98, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (99, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (100, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (101, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (102, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (103, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (104, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (105, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (106, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (107, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (108, 7);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (109, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (110, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (111, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (112, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (113, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (114, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (115, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (116, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (117, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (118, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (119, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (120, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (121, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (122, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (123, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (124, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (125, 8);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (126, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (127, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (128, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (129, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (130, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (131, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (132, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (133, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (134, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (135, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (136, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (137, 9);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (138, 10);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (139, 10);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (140, 10);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (141, 10);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (142, 11);
INSERT INTO `song_genres` (`song_id`, `genre_id`) VALUES (143, 11);

DROP TABLE IF EXISTS `rooms`;
CREATE TABLE `rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(6) NOT NULL,
  `game_mode` enum('pass_and_play','royal_rumble') NOT NULL,
  `rumble_variant` enum('survival','race') DEFAULT 'survival',
  `max_players` tinyint DEFAULT '16',
  `initial_lives` tinyint DEFAULT '3',
  `target_cards` tinyint DEFAULT '10',
  `selected_genre_id` int DEFAULT NULL,
  `status` enum('waiting','playing','finished') DEFAULT 'waiting',
  `current_song_id` int DEFAULT NULL,
  `round_number` int DEFAULT '0',
  `round_started_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `selected_genre_id` (`selected_genre_id`),
  KEY `current_song_id` (`current_song_id`),
  CONSTRAINT `rooms_ibfk_1` FOREIGN KEY (`selected_genre_id`) REFERENCES `genres` (`id`) ON DELETE SET NULL,
  CONSTRAINT `rooms_ibfk_2` FOREIGN KEY (`current_song_id`) REFERENCES `songs` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `rooms` (`id`, `code`, `game_mode`, `rumble_variant`, `max_players`, `initial_lives`, `target_cards`, `selected_genre_id`, `status`, `current_song_id`, `round_number`, `round_started_at`, `created_at`) VALUES (1, 'W6TK', 'royal_rumble', 'survival', 16, 3, 10, NULL, 'waiting', NULL, 0, NULL, '2026-11-30 20:23:48');
INSERT INTO `rooms` (`id`, `code`, `game_mode`, `rumble_variant`, `max_players`, `initial_lives`, `target_cards`, `selected_genre_id`, `status`, `current_song_id`, `round_number`, `round_started_at`, `created_at`) VALUES (2, 'ULG5', 'royal_rumble', 'survival', 16, 3, 10, NULL, 'playing', NULL, 0, NULL, '2026-11-30 20:46:07');
INSERT INTO `rooms` (`id`, `code`, `game_mode`, `rumble_variant`, `max_players`, `initial_lives`, `target_cards`, `selected_genre_id`, `status`, `current_song_id`, `round_number`, `round_started_at`, `created_at`) VALUES (3, 'ZEBH', 'royal_rumble', 'survival', 16, 3, 10, NULL, 'waiting', NULL, 0, NULL, '2026-11-30 21:24:14');

DROP TABLE IF EXISTS `room_players`;
CREATE TABLE `room_players` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `nickname` varchar(50) NOT NULL,
  `avatar` varchar(50) DEFAULT 0xF09F8EB5,
  `is_host` tinyint(1) DEFAULT '0',
  `lives` tinyint DEFAULT '3',
  `score` int DEFAULT '0',
  `is_eliminated` tinyint(1) DEFAULT '0',
  `timeline` json NOT NULL,
  `joined_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `room_id` (`room_id`),
  CONSTRAINT `room_players_ibfk_1` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `room_played_songs`;
CREATE TABLE `room_played_songs` (
  `room_id` int NOT NULL,
  `song_id` int NOT NULL,
  `played_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`room_id`,`song_id`),
  KEY `song_id` (`song_id`),
  CONSTRAINT `room_played_songs_ibfk_1` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `room_played_songs_ibfk_2` FOREIGN KEY (`song_id`) REFERENCES `songs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = 1;

// Auto-generated verified catalog patches applied on startup so existing production DBs self-heal
export interface SongCatalogPatch {
  id: number;
  title: string;
  artist: string;
  provider: 'itunes' | 'deezer';
  externalTrackId: string;
  previewUrl: string;
  coverUrl: string;
  updateMeta?: boolean;
}

// Duplicate live/cover/karaoke/tribute rows that already have verified original studio versions in the catalog
export const DEACTIVATE_SONG_IDS: number[] = [52, 84, 85, 154, 155, 159, 161, 162, 173, 297];

export const SONG_CATALOG_PATCHES: SongCatalogPatch[] = [
  {
    "id": 13,
    "title": "Lamento Boliviano",
    "artist": "Enanitos Verdes",
    "provider": "itunes",
    "externalTrackId": "724899007",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/15/ad/01/15ad0156-cbb5-7917-ec9a-93e6c11c727f/mzaf_10988636680029279524.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/61/77/a6/6177a695-25f3-3326-2178-caf51b5d5170/00724349964051.jpg/600x600bb.jpg"
  },
  {
    "id": 16,
    "title": "Molotov - Gimme Tha Power",
    "artist": "Molotov",
    "provider": "itunes",
    "externalTrackId": "1443570259",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/9d/3f/23/9d3f2323-89d0-c184-22b1-a9bfa0e16c00/mzaf_5234245075711464746.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/f8/f7/d6/f8f7d683-0358-d6b3-a3c2-13953ff1f3fc/00639374016722.rgb.jpg/600x600bb.jpg"
  },
  {
    "id": 20,
    "title": "Hips Don't Lie",
    "artist": "Shakira feat. Wyclef Jean",
    "provider": "itunes",
    "externalTrackId": "1853935456",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d5/e5/e7/d5e5e748-140a-141b-4b34-bc5ef547c284/mzaf_5404619224819236747.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f2/6e/8d/f26e8d1a-dd8e-b30b-77aa-92d6dac3857d/196873692777.jpg/600x600bb.jpg"
  },
  {
    "id": 25,
    "title": "Dakiti",
    "artist": "Bad Bunny & Jhay Cortez",
    "provider": "deezer",
    "externalTrackId": "dz_1122450992",
    "previewUrl": "https://cdnt-preview.dzcdn.net/api/1/1/3/e/2/0/3e2cd76ded3d57e923855a7e41a7a9ec.mp3?hdnea=exp=1798437928~acl=/api/1/1/3/e/2/0/3e2cd76ded3d57e923855a7e41a7a9ec.mp3*~data=user_id=0,application_id=42~hmac=e8a6282d5f0d9088e6f20c061bf23344f30fd7f6c6ae05cef2651b2a8cd4f412",
    "coverUrl": "https://cdn-images.dzcdn.net/images/cover/aa6aa7ac356ad9d6c578cccd1a62c394/1000x1000-000000-80-0-0.jpg"
  },
  {
    "id": 26,
    "title": "Rolling in the Deep",
    "artist": "Adele",
    "provider": "itunes",
    "externalTrackId": "1544491233",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4c/4f/03/4c4f032a-3d2b-853d-da81-996602355b42/mzaf_11625850023134180491.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/eb/ca/25/ebca2596-cd1e-b295-91a3-771c868d0a79/191404113868.png/600x600bb.jpg"
  },
  {
    "id": 27,
    "title": "Uptown Funk",
    "artist": "Mark Ronson feat. Bruno Mars",
    "provider": "itunes",
    "externalTrackId": "956024318",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/38/55/fe/3855feef-5884-9f0c-a1a5-5c1a9ff4e269/mzaf_16034847874510944537.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music5/v4/43/03/57/430357e0-e142-8d4d-ca56-87f4bd41e017/886444976145.jpg/600x600bb.jpg"
  },
  {
    "id": 28,
    "title": "Shape of You",
    "artist": "Ed Sheeran",
    "provider": "itunes",
    "externalTrackId": "1193701392",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/c7/4f/44c74f0d-72dc-6143-d4d0-ba14d661ca0d/mzaf_9566898362556366703.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/15/e6/e8/15e6e8a4-4190-6a8b-86c3-ab4a51b88288/190295851286.jpg/600x600bb.jpg"
  },
  {
    "id": 29,
    "title": "Blinding Lights",
    "artist": "The Weeknd",
    "provider": "itunes",
    "externalTrackId": "1499386265",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0c/c5/03/0cc503b5-9299-b207-a13c-ba5358733c56/mzaf_18217607061023109918.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg"
  },
  {
    "id": 59,
    "title": "Flaca",
    "artist": "Andrés Calamaro",
    "provider": "itunes",
    "externalTrackId": "101374818",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f1/a3/bc/f1a3bc44-8e68-783a-3496-a7c5c52b7805/mzaf_6508284596654914089.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/cd/52/6d/cd526dc6-daaa-e990-7019-47c828efdd1b/mzi.xpwcramk.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 79,
    "title": "Rakata",
    "artist": "Wisin & Yandel",
    "provider": "itunes",
    "externalTrackId": "1488850430",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/85/f7/a3/85f7a3e1-9da5-87d1-5153-182330ba2d53/mzaf_722772932073735851.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/2c/94/bc/2c94bc9f-21ac-dee6-1f81-a9b03e17cd3f/19UM1IM00208.rgb.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 81,
    "title": "Mayor Que Yo",
    "artist": "Luny Tunes, Wisin & Yandel, Daddy Yankee",
    "provider": "itunes",
    "externalTrackId": "1488850424",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/2d/85/62/2d856285-099f-bdd4-4475-d146d350b0b5/mzaf_17202538501036384572.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/2c/94/bc/2c94bc9f-21ac-dee6-1f81-a9b03e17cd3f/19UM1IM00208.rgb.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 133,
    "title": "Don't You Worry Child (feat. John Martin)",
    "artist": "Swedish House Mafia",
    "provider": "itunes",
    "externalTrackId": "6798736833",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/7c/c2/a6/7cc2a6ed-f367-c83c-77c4-3be2ca451581/mzaf_8738525352989151305.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7a/a0/33/7aa0335b-167b-c15a-fcac-22e22ed2ea03/5099997933755.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 254,
    "title": "La Sirena Varada",
    "artist": "Héroes del Silencio",
    "provider": "itunes",
    "externalTrackId": "700342814",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/db/72/0f/db720f93-6adb-25f7-37ad-035a46681a8f/mzaf_7669448041768242647.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/ff/31/04/ff31040e-0a66-675d-9a03-db5609596c63/dj.lspeprni.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 271,
    "title": "Sexy Movimiento",
    "artist": "Wisin & Yandel",
    "provider": "itunes",
    "externalTrackId": "1443892117",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b9/4a/ac/b94aac29-ecdc-a88f-a7d0-e40e1af1d0b5/mzaf_3890545262550421327.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f0/7c/70/f07c70ce-d2e8-c99e-0872-185f4c5a5308/07UMGIM15767.rgb.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 275,
    "title": "Callaita",
    "artist": "Bad Bunny",
    "provider": "deezer",
    "externalTrackId": "dz_686020062",
    "previewUrl": "https://cdnt-preview.dzcdn.net/api/1/1/6/7/f/0/67f1c39d38e09c3cf9cf539cd7330290.mp3?hdnea=exp=1798437930~acl=/api/1/1/6/7/f/0/67f1c39d38e09c3cf9cf539cd7330290.mp3*~data=user_id=0,application_id=42~hmac=f9304eb93f5369dd24a36d96672abd6342ad0d69d1f139404aed9260f2076069",
    "coverUrl": "https://cdn-images.dzcdn.net/images/cover/53812cc43e108be37113c41a0ebdafaf/1000x1000-000000-80-0-0.jpg"
  },
  {
    "id": 276,
    "title": "Safaera",
    "artist": "Bad Bunny",
    "provider": "deezer",
    "externalTrackId": "dz_889550982",
    "previewUrl": "https://cdnt-preview.dzcdn.net/api/1/1/b/8/a/0/b8a056424b83afea8bf564723f467a8f.mp3?hdnea=exp=1798437931~acl=/api/1/1/b/8/a/0/b8a056424b83afea8bf564723f467a8f.mp3*~data=user_id=0,application_id=42~hmac=a41647cb344e0f0639348a150ef2e5ed739b3a60026db19b0af965cae5bfdf5a",
    "coverUrl": "https://cdn-images.dzcdn.net/images/cover/0a6f32569d4785c5ef82f581086f4302/1000x1000-000000-80-0-0.jpg"
  },
  {
    "id": 277,
    "title": "Yo Perreo Sola",
    "artist": "Bad Bunny",
    "provider": "deezer",
    "externalTrackId": "dz_889550892",
    "previewUrl": "https://cdnt-preview.dzcdn.net/api/1/1/8/3/3/0/833050d88f3aa1aedf4d32bfa154a846.mp3?hdnea=exp=1798437932~acl=/api/1/1/8/3/3/0/833050d88f3aa1aedf4d32bfa154a846.mp3*~data=user_id=0,application_id=42~hmac=2ef605e3ecf91a3e330e0a680bc5c1eeba7e289ee20c6744ee42010440f6daab",
    "coverUrl": "https://cdn-images.dzcdn.net/images/cover/0a6f32569d4785c5ef82f581086f4302/1000x1000-000000-80-0-0.jpg"
  },
  {
    "id": 278,
    "title": "Me Porto Bonito",
    "artist": "Bad Bunny",
    "provider": "deezer",
    "externalTrackId": "dz_1741494307",
    "previewUrl": "https://cdnt-preview.dzcdn.net/api/1/1/e/e/e/0/eee1f040af0d93c63ef745d3dfe5aa0d.mp3?hdnea=exp=1798437933~acl=/api/1/1/e/e/e/0/eee1f040af0d93c63ef745d3dfe5aa0d.mp3*~data=user_id=0,application_id=42~hmac=bdf64d06b7f00cda137824e0f646d660e5ec7c79d862e0b0d89fa2b17d53fb97",
    "coverUrl": "https://cdn-images.dzcdn.net/images/cover/b29d1070377b784384c2456093f96a66/1000x1000-000000-80-0-0.jpg"
  },
  {
    "id": 279,
    "title": "MONACO",
    "artist": "Bad Bunny",
    "provider": "deezer",
    "externalTrackId": "dz_2496106371",
    "previewUrl": "https://cdnt-preview.dzcdn.net/api/1/1/c/9/2/0/c92ce490d3fd16ae863e1c8af00991d3.mp3?hdnea=exp=1798437935~acl=/api/1/1/c/9/2/0/c92ce490d3fd16ae863e1c8af00991d3.mp3*~data=user_id=0,application_id=42~hmac=ae24ef37bd33766d9dacad941fc3219058e1b46fec8176345778707fd2707d57",
    "coverUrl": "https://cdn-images.dzcdn.net/images/cover/f840891b70f6e240b8ecaec49346bd6a/1000x1000-000000-80-0-0.jpg"
  },
  {
    "id": 327,
    "title": "Soñé",
    "artist": "Zoé",
    "provider": "itunes",
    "externalTrackId": "322095259",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/8b/5f/fa/8b5ffa62-2248-1397-795d-941f9d17b8d7/mzaf_9169773791640645546.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music/1e/cb/c1/mzi.kpwnjihm.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 371,
    "title": "Hasta Que Te Conocí",
    "artist": "Juan Gabriel",
    "provider": "itunes",
    "externalTrackId": "304799318",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1a/b2/10/1ab210de-6822-907b-aa83-a281daeb2285/mzaf_15958255372776056269.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2d/6f/1f/2d6f1f73-bdc7-3079-a26f-f9f0f44cdca0/078635628920.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 559,
    "title": "Anti-Hero",
    "artist": "Taylor Swift",
    "provider": "itunes",
    "externalTrackId": "1649434293",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1d/56/2a/1d562a07-dc5f-a9c0-1f36-2051a8c14eb7/mzaf_7214829135431340590.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/3d/01/f2/3d01f2e5-5a08-835f-3d30-d031720b2b80/22UM1IM07364.rgb.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 566,
    "title": "Just Dance (feat. Colby O'Donis)",
    "artist": "Lady Gaga",
    "provider": "itunes",
    "externalTrackId": "1440818653",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/39/76/53/397653c4-c269-bc9b-5844-177ed04037ee/mzaf_5639582845135387910.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/a6/68/28/a66828c0-3fe3-5419-374d-ad98739f3166/08UMGIM13954.rgb.jpg/600x600bb.jpg",
    "updateMeta": true
  },
  {
    "id": 890,
    "title": "APT.",
    "artist": "ROSÉ & Bruno Mars",
    "provider": "itunes",
    "externalTrackId": "1771105935",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/70/41/42/70414259-14f5-245e-bd79-93c80401d556/mzaf_8687698460653166345.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2d/14/66/2d14661b-345b-d0f3-4e86-56ef626e68aa/075679629203.jpg/600x600bb.jpg"
  },
  {
    "id": 891,
    "title": "Nxde",
    "artist": "i-dle",
    "provider": "itunes",
    "externalTrackId": "1802482389",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6e/0e/2d/6e0e2d82-0d88-d64a-0896-a9a256987ede/mzaf_14643312620799506490.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/1b/d6/16/1bd61685-ddd6-e982-c686-61f669354dad/196922202544.jpg/600x600bb.jpg"
  },
  {
    "id": 892,
    "title": "Queencard",
    "artist": "i-dle",
    "provider": "itunes",
    "externalTrackId": "1802620989",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/45/40/a5/4540a5a8-906d-718e-6681-86c8b4c0c019/mzaf_1989940222119268016.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/7b/59/56/7b59565a-c6bd-a615-9cc2-955cb8481dfb/8804775254703.jpg/600x600bb.jpg"
  },
  {
    "id": 898,
    "title": "The Power of Love",
    "artist": "Huey Lewis & The News",
    "provider": "itunes",
    "externalTrackId": "725785116",
    "previewUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/73/1e/31/731e311f-820f-7855-3ccd-21a2fe5d06c2/mzaf_12448959661475577246.plus.aac.p.m4a",
    "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/00/da/b3/00dab3f6-5b8a-de2b-9399-0d40984807ea/13UABIM54788.rgb.jpg/600x600bb.jpg"
  }
];

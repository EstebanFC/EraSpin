import { Router, Request, Response } from 'express';
import { pool } from '../config/db.js';
import {
  AuthenticatedRequest,
  getUserEntitlements,
  requireAuth,
  sanitizeString,
  verifyActiveSession,
} from '../services/authService.js';
import { getCurrentPeriodKeys, MissionMetricKey } from '../services/missionTracker.js';

export const storeRouter = Router();

// Toggle to `true` via Railway env var when ready to switch from Alpha Free to paid Production billing
export const STORE_PAYMENTS_LIVE = process.env.STORE_PAYMENTS_LIVE === 'true';
export const DONATION_URL = process.env.DONATION_URL || 'https://ko-fi.com/eraspin';

export interface StoreCatalogItem {
  key: string;
  name: string;
  badge: string;
  icon: string;
  category: 'pass' | 'modes' | 'songs' | 'cosmetic';
  priceMxn: number;
  priceUsd: string;
  tagline: string;
  perks: string[];
  includesKeys?: string[];
  recommended?: boolean;
}

export const STORE_CATALOG: StoreCatalogItem[] = [
  {
    key: 'pass_all_access',
    name: 'EraSpin Pass Completo',
    badge: 'Más popular • Pago único',
    icon: '👑',
    category: 'pass',
    priceMxn: 59,
    priceUsd: '2.99',
    tagline: 'Todo desbloqueado de por vida. Si el Host lo tiene, ¡toda la sala juega gratis!',
    perks: [
      'Todos los modos Fiesta Pro + Retos +18',
      'Catálogo Cine y Series + futuros packs temáticos',
      'Mix multi-género y filtros por décadas',
      'Todos los marcos VIP de Lobby y Smart TV',
    ],
    includesKeys: [
      'pass_all_access',
      'pack_party_pro',
      'pack_soundtracks',
      'pack_time_machine',
      'pack_neon_frames',
    ],
    recommended: true,
  },
  {
    key: 'pack_party_pro',
    name: 'Pack Modos Fiesta Pro',
    badge: 'Modos especiales',
    icon: '🔥',
    category: 'modes',
    priceMxn: 29,
    priceUsd: '1.49',
    tagline: 'Lleva tus reuniones al siguiente nivel con los modos extremos.',
    perks: [
      'Bomba de Tiempo (10s) y Robo de Épocas',
      'La Década Prohibida y El Salto Cuántico',
      'Retos de Fiesta +18 al fallar ronda',
    ],
  },
  {
    key: 'pack_soundtracks',
    name: 'Pack Cine y Series',
    badge: 'Catálogo especial',
    icon: '🎬',
    category: 'songs',
    priceMxn: 19,
    priceUsd: '0.99',
    tagline: '42+ soundtracks icónicos de películas y series inolvidables.',
    perks: [
      'Soundtracks de cine y series verificados',
      'Disponible en Pass & Play, Live Party, Solitario y Duelo 1v1',
      'Incluye futuras expansiones de Cine y Series',
    ],
  },
  {
    key: 'pack_time_machine',
    name: 'Pack Máquina del Tiempo',
    badge: 'Filtros avanzados',
    icon: '🕰️',
    category: 'modes',
    priceMxn: 19,
    priceUsd: '0.99',
    tagline: 'Arma partidas exactamente de las eras y géneros que tu grupo domina.',
    perks: [
      'Mix personalizado combinando múltiples géneros',
      'Filtros por décadas (70s–80s, 90s–2000s, Clásicos, Modernos)',
      'Compatible con salas multijugador y Smart TV',
    ],
  },
  {
    key: 'pack_neon_frames',
    name: 'Pack Marcos Neón VIP',
    badge: 'Cosméticos de Lobby',
    icon: '✨',
    category: 'cosmetic',
    priceMxn: 19,
    priceUsd: '0.99',
    tagline: 'Destaca tu tarjeta en Live Party, Smart TV y Ranking de Amigos.',
    perks: [
      'Marco 👑 Dorado VIP con brillo animado',
      'Marco ✨ Neón Cyber magenta-púrpura',
      'Marco ⚡ Beta Pulse eléctrico',
    ],
  },
];

export const ALLOWED_LOBBY_FRAMES = new Set([
  'alpha_neon',
  'beta_pulse',
  'gold_vip',
  'cyber_pink',
  'prism_rgb',
  'fire_aura',
  'galaxy_pulse',
  'electric_volt',
]);

// --- 100% Cosmetic-Only SpinCoins Catalog (Zero Pay-to-Win!) ---
export interface CosmeticStoreItem {
  key: string;
  type: 'avatar' | 'frame';
  name: string;
  icon: string;
  priceCoins: number;
  rarity: 'comun' | 'epico' | 'legendario';
  description: string;
  avatarChar?: string;
  avatarEffect?: 'spin' | 'float' | 'pulse_glow' | 'beat';
  frameId?: string;
}

export const COSMETIC_CATALOG: CosmeticStoreItem[] = [
  // Animated Avatars
  {
    key: 'cos_avatar_vinyl',
    type: 'avatar',
    name: 'Vinilo Giratorio',
    icon: '💿',
    priceCoins: 500,
    rarity: 'comun',
    description: 'Disco de vinilo con rotación continua en tu perfil y salas.',
    avatarChar: '💿',
    avatarEffect: 'spin',
  },
  {
    key: 'cos_avatar_fire',
    type: 'avatar',
    name: 'Llama Neón',
    icon: '🔥',
    priceCoins: 850,
    rarity: 'epico',
    description: 'Fuego vibrante con aura brillante para encender la fiesta.',
    avatarChar: '🔥',
    avatarEffect: 'pulse_glow',
  },
  {
    key: 'cos_avatar_crown',
    type: 'avatar',
    name: 'Corona Flotante',
    icon: '👑',
    priceCoins: 1250,
    rarity: 'legendario',
    description: 'Corona dorada en levitación para reyes de la trivia musical.',
    avatarChar: '👑',
    avatarEffect: 'float',
  },
  {
    key: 'cos_avatar_alien',
    type: 'avatar',
    name: 'DJ Alienígena',
    icon: '👾',
    priceCoins: 850,
    rarity: 'epico',
    description: 'Invasor retro que salta al ritmo del beat.',
    avatarChar: '👾',
    avatarEffect: 'beat',
  },
  {
    key: 'cos_avatar_rocket',
    type: 'avatar',
    name: 'Cohete Espacial',
    icon: '🚀',
    priceCoins: 950,
    rarity: 'epico',
    description: 'Flota listo para despegar en cada ronda.',
    avatarChar: '🚀',
    avatarEffect: 'float',
  },
  {
    key: 'cos_avatar_star',
    type: 'avatar',
    name: 'Superestrella',
    icon: '🌟',
    priceCoins: 1250,
    rarity: 'legendario',
    description: 'Destello estelar pulsante en tu perfil y ranking.',
    avatarChar: '🌟',
    avatarEffect: 'pulse_glow',
  },
  {
    key: 'cos_avatar_skull',
    type: 'avatar',
    name: 'Calavera Rockera',
    icon: '💀',
    priceCoins: 600,
    rarity: 'comun',
    description: 'Clásico rockero que late al compás.',
    avatarChar: '💀',
    avatarEffect: 'beat',
  },
  {
    key: 'cos_avatar_cat',
    type: 'avatar',
    name: 'Gato DJ',
    icon: '🐱',
    priceCoins: 600,
    rarity: 'comun',
    description: 'El gato más musical del lobby con ritmo propio.',
    avatarChar: '🐱',
    avatarEffect: 'beat',
  },
  // Special Animated Lobby Frames
  {
    key: 'cos_frame_electric_volt',
    type: 'frame',
    name: 'Marco Alto Voltaje',
    icon: '⚡',
    priceCoins: 1400,
    rarity: 'epico',
    description: 'Borde eléctrico cian-azul pulsante en Lobby y Smart TV.',
    frameId: 'electric_volt',
  },
  {
    key: 'cos_frame_fire_aura',
    type: 'frame',
    name: 'Marco Aura de Fuego',
    icon: '🔥',
    priceCoins: 1600,
    rarity: 'epico',
    description: 'Resplandor ardiente naranja-rojo animado alrededor de tu tarjeta.',
    frameId: 'fire_aura',
  },
  {
    key: 'cos_frame_galaxy_pulse',
    type: 'frame',
    name: 'Marco Galaxia Cósmica',
    icon: '🌌',
    priceCoins: 2000,
    rarity: 'legendario',
    description: 'Degradado estelar violeta y fucsia con pulso cósmico.',
    frameId: 'galaxy_pulse',
  },
  {
    key: 'cos_frame_prism_rgb',
    type: 'frame',
    name: 'Marco Prisma RGB',
    icon: '🌈',
    priceCoins: 2500,
    rarity: 'legendario',
    description: 'Efecto arcoíris neón animado — el marco más llamativo de EraSpin.',
    frameId: 'prism_rgb',
  },
];

type MissionCadence = 'daily' | 'weekly' | 'monthly' | 'milestone';

interface MissionContext {
  gamesPlayed: number;
  gamesWon: number;
  level: number;
  soloBestScore: number;
  dailyCount: number;
  duelCount: number;
  isAlphaFounder: boolean;
  periodMetrics: Record<string, Record<string, number>>;
}

interface MissionDef {
  key: string;
  cadence: MissionCadence;
  icon: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  metric?: MissionMetricKey;
  current?: (ctx: MissionContext) => number;
}

const PASS_MISSIONS: MissionDef[] = [
  // --- DIARIAS (Fáciles • Se reinician cada día) ---
  {
    key: 'daily_play_1',
    cadence: 'daily',
    icon: '🎵',
    title: 'Partida del Día',
    description: 'Juega 1 partida en cualquier modo hoy.',
    rewardCoins: 50,
    target: 1,
    metric: 'games_played',
  },
  {
    key: 'daily_challenge',
    cadence: 'daily',
    icon: '📅',
    title: 'EraSpin Diario',
    description: 'Completa el Reto Diario de hoy.',
    rewardCoins: 75,
    target: 1,
    metric: 'daily_done',
  },
  {
    key: 'daily_correct_5',
    cadence: 'daily',
    icon: '🎯',
    title: 'Buen Oído',
    description: 'Acierta 5 canciones hoy en Diario, Solitario o Duelos.',
    rewardCoins: 90,
    target: 5,
    metric: 'correct_songs',
  },

  // --- SEMANALES (Media • Se reinician cada lunes) ---
  {
    key: 'weekly_daily_3',
    cadence: 'weekly',
    icon: '🔥',
    title: 'Constancia Musical',
    description: 'Completa 3 Retos Diarios esta semana.',
    rewardCoins: 220,
    target: 3,
    metric: 'daily_done',
  },
  {
    key: 'weekly_duels_3',
    cadence: 'weekly',
    icon: '⚔️',
    title: 'Retador Semanal',
    description: 'Juega 3 Duelos 1 vs 1 esta semana.',
    rewardCoins: 250,
    target: 3,
    metric: 'duels_played',
  },
  {
    key: 'weekly_solo_25',
    cadence: 'weekly',
    icon: '♾️',
    title: 'Maratón Solitario',
    description: 'Ubica 25 canciones en Solitario esta semana.',
    rewardCoins: 300,
    target: 25,
    metric: 'solo_songs',
  },
  {
    key: 'weekly_wins_3',
    cadence: 'weekly',
    icon: '🏆',
    title: 'Racha Semanal',
    description: 'Gana 3 partidas (Live Party o Duelos) esta semana.',
    rewardCoins: 350,
    target: 3,
    metric: 'games_won',
  },

  // --- MENSUALES (Alta • Se reinician el 1.º de cada mes) ---
  {
    key: 'monthly_daily_12',
    cadence: 'monthly',
    icon: '📆',
    title: 'Fiel al Ritmo',
    description: 'Completa 12 Retos Diarios este mes.',
    rewardCoins: 650,
    target: 12,
    metric: 'daily_done',
  },
  {
    key: 'monthly_games_25',
    cadence: 'monthly',
    icon: '💿',
    title: 'Veterano del Mes',
    description: 'Juega 25 partidas en cualquier modo este mes.',
    rewardCoins: 750,
    target: 25,
    metric: 'games_played',
  },
  {
    key: 'monthly_correct_100',
    cadence: 'monthly',
    icon: '🧠',
    title: 'Enciclopedia Musical',
    description: 'Acierta 100 canciones este mes.',
    rewardCoins: 900,
    target: 100,
    metric: 'correct_songs',
  },
  {
    key: 'monthly_wins_10',
    cadence: 'monthly',
    icon: '👑',
    title: 'Campeón del Mes',
    description: 'Gana 10 partidas este mes.',
    rewardCoins: 1000,
    target: 10,
    metric: 'games_won',
  },

  // --- HITOS PERMANENTES ---
  {
    key: 'mission_alpha_gift',
    cadence: 'milestone',
    icon: '🧪',
    title: 'Regalo Fundador Alpha',
    description: 'Recompensa exclusiva por probar la Alpha.',
    rewardCoins: 250,
    target: 1,
    current: (c) => (c.isAlphaFounder ? 1 : 0),
  },
  {
    key: 'mission_level_5',
    cadence: 'milestone',
    icon: '🎧',
    title: 'DJ Residente',
    description: 'Alcanza el Nivel 5 en tu perfil.',
    rewardCoins: 350,
    target: 5,
    current: (c) => Math.min(5, c.level),
  },
  {
    key: 'mission_level_10',
    cadence: 'milestone',
    icon: '🌟',
    title: 'Leyenda Musical',
    description: 'Alcanza el Nivel 10 en tu perfil.',
    rewardCoins: 600,
    target: 10,
    current: (c) => Math.min(10, c.level),
  },
];

async function buildMissionEvaluation(userId: number) {
  const periods = getCurrentPeriodKeys();
  const activePeriodKeys = [periods.dailyKey, periods.weeklyKey, periods.monthlyKey];

  const [[userRow]]: any = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
  const [[dailyRow]]: any = await pool.query(
    'SELECT COUNT(*) AS cnt FROM daily_challenge_results WHERE user_id = ?',
    [userId]
  );
  const [[duelRow]]: any = await pool.query(
    'SELECT COUNT(*) AS cnt FROM duels WHERE creator_user_id = ? OR challenger_user_id = ?',
    [userId, userId]
  );
  const [progRows]: any = await pool.query(
    `SELECT period_key, metric_key, progress
     FROM user_mission_progress
     WHERE user_id = ? AND period_key IN (?, ?, ?)`,
    [userId, ...activePeriodKeys]
  );
  const [claimedRows]: any = await pool.query(
    'SELECT mission_key FROM user_claimed_missions WHERE user_id = ?',
    [userId]
  );

  const periodMetrics: Record<string, Record<string, number>> = {};
  for (const r of progRows || []) {
    const pk = String(r.period_key);
    if (!periodMetrics[pk]) periodMetrics[pk] = {};
    periodMetrics[pk][String(r.metric_key)] = Number(r.progress || 0);
  }

  const claimedSet = new Set<string>((claimedRows || []).map((r: any) => String(r.mission_key)));

  const ctx: MissionContext = {
    gamesPlayed: Number(userRow?.games_played || 0),
    gamesWon: Number(userRow?.games_won || 0),
    level: Number(userRow?.level || 1),
    soloBestScore: Number(userRow?.solo_best_score || 0),
    dailyCount: Number(dailyRow?.cnt || 0),
    duelCount: Number(duelRow?.cnt || 0),
    isAlphaFounder: userRow?.is_alpha_founder !== 0,
    periodMetrics,
  };

  const getPeriodKeyForCadence = (cadence: MissionCadence): string | null => {
    if (cadence === 'daily') return periods.dailyKey;
    if (cadence === 'weekly') return periods.weeklyKey;
    if (cadence === 'monthly') return periods.monthlyKey;
    return null;
  };

  const evaluated = PASS_MISSIONS.map((m) => {
    const pk = getPeriodKeyForCadence(m.cadence);
    const claimStorageKey = pk ? `${m.key}@${pk}` : m.key;
    const rawProgress = m.metric && pk
      ? Number(ctx.periodMetrics[pk]?.[m.metric] || 0)
      : m.current
        ? m.current(ctx)
        : 0;
    const progress = Math.min(m.target, rawProgress);
    const completed = progress >= m.target;
    const claimed = claimedSet.has(claimStorageKey);
    return {
      key: m.key,
      claimStorageKey,
      cadence: m.cadence,
      icon: m.icon,
      title: m.title,
      description: m.description,
      rewardCoins: m.rewardCoins,
      progress,
      target: m.target,
      completed,
      claimed,
    };
  });

  return {
    coins: Number(userRow?.coins || 0),
    resets: {
      daily: periods.nextDailyResetMs,
      weekly: periods.nextWeeklyResetMs,
      monthly: periods.nextMonthlyResetMs,
    },
    missions: evaluated,
  };
}

// GET /api/store/cosmetics — Pure cosmetic shop bought with SpinCoins
storeRouter.get('/cosmetics', async (req: Request, res: Response) => {
  try {
    let ownedKeys: string[] = [];
    let coins = 0;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user) {
        ownedKeys = verified.user.entitlements || (await getUserEntitlements(verified.user.id));
        coins = verified.user.coins || 0;
      }
    }

    const ownedSet = new Set(ownedKeys);
    return res.json({
      success: true,
      coins,
      items: COSMETIC_CATALOG.map((item) => ({
        ...item,
        owned: ownedSet.has(item.key),
      })),
    });
  } catch (err: any) {
    console.error('[store/cosmetics error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar la tienda cosmética.' });
  }
});

// POST /api/store/buy-cosmetic — Spend SpinCoins (earned by playing/leveling) on pure cosmetics
storeRouter.post('/buy-cosmetic', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const itemKey = sanitizeString(req.body?.itemKey, 48);
    const item = COSMETIC_CATALOG.find((c) => c.key === itemKey);
    if (!item) {
      return res.status(400).json({ success: false, error: 'Cosmético no encontrado.' });
    }

    const [already]: any = await pool.query(
      'SELECT id FROM user_entitlements WHERE user_id = ? AND item_key = ? LIMIT 1',
      [userId, item.key]
    );
    if (already && already.length > 0) {
      return res.status(409).json({ success: false, error: 'Ya tienes este cosmético en tu cuenta.' });
    }

    // Atomic balance deduction so user can never go negative
    const [upd]: any = await pool.query(
      'UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?',
      [item.priceCoins, userId, item.priceCoins]
    );
    if (!upd || upd.affectedRows === 0) {
      return res.status(400).json({
        success: false,
        error: `Te faltan SpinCoins. Necesitas ${item.priceCoins} 🪙 (gana más jugando o cumpliendo misiones).`,
      });
    }

    await pool.query(
      `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
       VALUES (?, ?, 'coins', 0)`,
      [userId, item.key]
    );

    const [[userRow]]: any = await pool.query('SELECT coins FROM users WHERE id = ?', [userId]);
    const ownedKeys = await getUserEntitlements(userId);

    return res.status(201).json({
      success: true,
      itemKey: item.key,
      coins: Number(userRow?.coins || 0),
      ownedKeys,
      message: `¡${item.name} desbloqueado! Ya puedes equiparlo en tu Perfil.`,
    });
  } catch (err: any) {
    console.error('[store/buy-cosmetic error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo completar el canje.' });
  }
});

// GET /api/store/missions — Daily, Weekly, Monthly & Milestone missions
storeRouter.get('/missions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { coins, resets, missions } = await buildMissionEvaluation(userId);

    return res.json({
      success: true,
      coins,
      resets,
      claimableCount: missions.filter((m) => m.completed && !m.claimed).length,
      missions: missions.map(({ claimStorageKey: _ignored, ...rest }) => rest),
    });
  } catch (err: any) {
    console.error('[store/missions error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudieron cargar las misiones.' });
  }
});

// POST /api/store/missions/:key/claim — Claim SpinCoins reward for a completed mission
storeRouter.post('/missions/:key/claim', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const key = sanitizeString(req.params.key, 48);
    const { missions } = await buildMissionEvaluation(userId);
    const mission = missions.find((m) => m.key === key);
    if (!mission) {
      return res.status(404).json({ success: false, error: 'Misión no encontrada.' });
    }

    if (!mission.completed) {
      return res.status(400).json({ success: false, error: 'Aún no completas esta misión.' });
    }

    const [ins]: any = await pool.query(
      `INSERT IGNORE INTO user_claimed_missions (user_id, mission_key, reward_coins)
       VALUES (?, ?, ?)`,
      [userId, mission.claimStorageKey, mission.rewardCoins]
    );

    if (!ins || ins.affectedRows === 0) {
      return res.status(409).json({ success: false, error: 'Ya reclamaste esta misión en este período.' });
    }

    await pool.query('UPDATE users SET coins = coins + ? WHERE id = ?', [mission.rewardCoins, userId]);
    const [[updated]]: any = await pool.query('SELECT coins FROM users WHERE id = ?', [userId]);

    return res.status(201).json({
      success: true,
      rewardCoins: mission.rewardCoins,
      coins: Number(updated?.coins || 0),
      message: `¡Reclamaste +${mission.rewardCoins} SpinCoins! 🪙`,
    });
  } catch (err: any) {
    console.error('[store/missions/claim error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo reclamar la misión.' });
  }
});

// GET /api/store/catalog — Returns catalog + user's persisted entitlements
storeRouter.get('/catalog', async (req: Request, res: Response) => {
  try {
    let ownedKeys: string[] = [];
    let isAlphaFounder = false;
    let equippedFrame: string | null = null;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user) {
        ownedKeys = verified.user.entitlements || (await getUserEntitlements(verified.user.id));
        isAlphaFounder = verified.user.isAlphaFounder !== false;
        equippedFrame = verified.user.equippedFrame ?? null;
      }
    }

    const ownedSet = new Set(ownedKeys);
    const hasPass = ownedSet.has('pass_all_access');

    const items = STORE_CATALOG.map((item) => ({
      ...item,
      owned: hasPass || ownedSet.has(item.key),
      freeRightNow: !STORE_PAYMENTS_LIVE || isAlphaFounder,
    }));

    return res.json({
      success: true,
      isAlphaPhase: !STORE_PAYMENTS_LIVE,
      isAlphaFounder,
      equippedFrame,
      ownedKeys,
      donationUrl: DONATION_URL,
      items,
    });
  } catch (err: any) {
    console.error('[store/catalog error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar la tienda.' });
  }
});

// POST /api/store/claim — Persistently unlock an item on the user's account (free during Alpha/Beta)
storeRouter.post('/claim', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const itemKey = sanitizeString(req.body?.itemKey, 48);
    const item = STORE_CATALOG.find((i) => i.key === itemKey);
    if (!item) {
      return res.status(400).json({ success: false, error: 'Artículo de tienda no encontrado.' });
    }

    const isEligibleFree = !STORE_PAYMENTS_LIVE || req.user!.isAlphaFounder !== false;
    if (!isEligibleFree) {
      return res.status(402).json({
        success: false,
        requiresPayment: true,
        error: 'Este pack requiere compra en Google Play o Stripe.',
      });
    }

    const keysToGrant = item.includesKeys && item.includesKeys.length > 0 ? item.includesKeys : [item.key];
    for (const k of keysToGrant) {
      await pool.query(
        `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
         VALUES (?, ?, 'alpha_free', 0)`,
        [userId, k]
      );
    }

    const ownedKeys = await getUserEntitlements(userId);
    return res.status(201).json({
      success: true,
      itemKey: item.key,
      ownedKeys,
      message: `¡${item.name} guardado en tu cuenta de por vida!`,
    });
  } catch (err: any) {
    console.error('[store/claim error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo reclamar este pack.' });
  }
});

// POST /api/store/claim-all-alpha — 1-tap claim for Alpha/Beta testers to save all current packs permanently
storeRouter.post('/claim-all-alpha', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isEligibleFree = !STORE_PAYMENTS_LIVE || req.user!.isAlphaFounder !== false;
    if (!isEligibleFree) {
      return res.status(403).json({
        success: false,
        error: 'Este beneficio exclusivo es solo para verificadores Alpha y Beta.',
      });
    }

    const allKeys = STORE_CATALOG.map((i) => i.key);
    for (const k of allKeys) {
      await pool.query(
        `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
         VALUES (?, ?, 'alpha_free', 0)`,
        [userId, k]
      );
    }

    const ownedKeys = await getUserEntitlements(userId);
    return res.status(201).json({
      success: true,
      ownedKeys,
      message: '¡Todos los packs Alpha quedaron guardados en tu cuenta para siempre!',
    });
  } catch (err: any) {
    console.error('[store/claim-all-alpha error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudieron reclamar los packs.' });
  }
});

import crypto from 'crypto';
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
  'ice_frost',
  'matrix_code',
  'sunset_80s',
  'diamond_royal',
  'void_mythic',
]);

// --- SpinCoins & EraGems Cosmetic Catalog ---
export interface CosmeticStoreItem {
  key: string;
  type: 'avatar' | 'frame' | 'vinyl' | 'title' | 'name_style' | 'confetti' | 'sfx_pack' | 'card_skin';
  name: string;
  icon: string;
  priceCoins: number;
  rarity: 'comun' | 'epico' | 'legendario' | 'mitico';
  description: string;
  isSvgPlus?: boolean;
  boxOnly?: boolean;
  avatarChar?: string;
  avatarEffect?:
    | 'spin'
    | 'float'
    | 'pulse_glow'
    | 'beat'
    | 'glitch_neon'
    | 'alien_hover'
    | 'ufo_abduct'
    | 'svg_cat_dj'
    | 'svg_astronaut'
    | 'svg_skull_disco'
    | 'svg_boombox'
    | 'svg_crown_plus'
    | 'svg_dragon_mythic';
  frameId?: string;
  vinylId?: string;
  titleLabel?: string;
  nameStyleId?: string;
  confettiId?: string;
  sfxPackId?: string;
  cardSkinId?: string;
}

export interface EraGemPack {
  sku: string;
  name: string;
  gems: number;
  bonusGems: number;
  bonusLabel?: string;
  priceMxn: number;
  priceUsd: string;
  badge?: string;
  icon: string;
  recommended?: boolean;
}

export const ERA_GEM_PACKS: EraGemPack[] = [
  {
    sku: 'gems_50',
    name: 'Puñado de EraGems',
    gems: 50,
    bonusGems: 0,
    priceMxn: 19,
    priceUsd: '0.99',
    icon: '💎',
  },
  {
    sku: 'gems_150',
    name: 'Bolsa de EraGems',
    gems: 150,
    bonusGems: 20,
    bonusLabel: '+20 gratis',
    priceMxn: 49,
    priceUsd: '2.49',
    icon: '💠',
  },
  {
    sku: 'gems_350',
    name: 'Cofre Estelar',
    gems: 350,
    bonusGems: 75,
    bonusLabel: '+75 gratis',
    priceMxn: 99,
    priceUsd: '4.99',
    badge: 'Más popular',
    icon: '✨',
    recommended: true,
  },
  {
    sku: 'gems_850',
    name: 'Bóveda Mítica',
    gems: 850,
    bonusGems: 250,
    bonusLabel: '+250 gratis',
    priceMxn: 189,
    priceUsd: '9.99',
    badge: 'Mejor valor',
    icon: '👑',
  },
];

export interface GemToCoinOffer {
  id: string;
  gemsCost: number;
  coinsReward: number;
  bonusLabel?: string;
  icon: string;
}

export const GEM_TO_COIN_OFFERS: GemToCoinOffer[] = [
  { id: 'ex_400', gemsCost: 10, coinsReward: 400, icon: '🪙' },
  { id: 'ex_1150', gemsCost: 25, coinsReward: 1150, bonusLabel: '+15% extra', icon: '💰' },
  { id: 'ex_3000', gemsCost: 60, coinsReward: 3000, bonusLabel: '+25% extra', icon: '🏆' },
  { id: 'ex_6800', gemsCost: 120, coinsReward: 6800, bonusLabel: '+40% extra', icon: '👑' },
];

export interface BlindBoxDef {
  key: 'box_neon' | 'box_legendary';
  name: string;
  icon: string;
  priceGems: number;
  tagline: string;
  badge: string;
  odds: Array<{ rarity: 'comun' | 'epico' | 'legendario' | 'mitico'; label: string; chancePct: number }>;
}

export const BLIND_BOX_CATALOG: BlindBoxDef[] = [
  {
    key: 'box_neon',
    name: 'Caja Neón Misteriosa',
    icon: '📦',
    priceGems: 20,
    badge: 'Clásica',
    tagline: 'Cualquier cosmético de la tienda (avatares SVG Plus, marcos, confetti, vinilos y más).',
    odds: [
      { rarity: 'comun', label: 'Común', chancePct: 58 },
      { rarity: 'epico', label: 'Épico', chancePct: 33 },
      { rarity: 'legendario', label: 'Legendario', chancePct: 8 },
      { rarity: 'mitico', label: 'Mítico Exclusivo', chancePct: 1 },
    ],
  },
  {
    key: 'box_legendary',
    name: 'Caja Mítica VIP',
    icon: '🎁',
    priceGems: 50,
    badge: 'Épico o superior garantizado',
    tagline: '0% Comunes • Máxima probabilidad de Legendarios y los 3 Míticos exclusivos de caja.',
    odds: [
      { rarity: 'epico', label: 'Épico', chancePct: 62 },
      { rarity: 'legendario', label: 'Legendario', chancePct: 30 },
      { rarity: 'mitico', label: 'Mítico Exclusivo', chancePct: 8 },
    ],
  },
];

const DUPLICATE_REFUND_COINS: Record<'comun' | 'epico' | 'legendario' | 'mitico', number> = {
  comun: 200,
  epico: 450,
  legendario: 950,
  mitico: 1800,
};

export interface SpinCoinPack {
  sku: string;
  name: string;
  coins: number;
  bonusCoins: number;
  bonusLabel?: string;
  priceMxn: number;
  priceUsd: string;
  badge?: string;
  icon: string;
  recommended?: boolean;
}

export const SPINCOIN_PACKS: SpinCoinPack[] = [
  {
    sku: 'coins_500',
    name: 'Puñado de SpinCoins',
    coins: 500,
    bonusCoins: 0,
    priceMxn: 19,
    priceUsd: '0.99',
    icon: '🪙',
  },
  {
    sku: 'coins_1500',
    name: 'Bolsa de SpinCoins',
    coins: 1500,
    bonusCoins: 200,
    bonusLabel: '+200 gratis',
    priceMxn: 49,
    priceUsd: '2.49',
    icon: '💰',
  },
  {
    sku: 'coins_3500',
    name: 'Cofre DJ Estelar',
    coins: 3500,
    bonusCoins: 750,
    bonusLabel: '+750 gratis',
    priceMxn: 99,
    priceUsd: '4.99',
    badge: 'Más popular',
    icon: '💎',
    recommended: true,
  },
  {
    sku: 'coins_8000',
    name: 'Bóveda Leyenda',
    coins: 8000,
    bonusCoins: 2500,
    bonusLabel: '+2,500 gratis',
    priceMxn: 189,
    priceUsd: '9.99',
    badge: 'Mejor valor',
    icon: '👑',
  },
];

export const COSMETIC_CATALOG: CosmeticStoreItem[] = [
  // --- Exclusivos MÍTICOS (Solo en Cajas Misteriosas 💎) ---
  {
    key: 'cos_avatar_dragon_mythic',
    type: 'avatar',
    isSvgPlus: true,
    boxOnly: true,
    name: 'Dragón Cyber Mítico',
    icon: '🐉',
    priceCoins: 0,
    rarity: 'mitico',
    description: 'Exclusivo de Cajas Misteriosas: dragón cyber animado con aliento plasma neón.',
    avatarChar: '🐉',
    avatarEffect: 'svg_dragon_mythic',
  },
  {
    key: 'cos_frame_void_mythic',
    type: 'frame',
    boxOnly: true,
    name: 'Marco Agujero Negro',
    icon: '🌌',
    priceCoins: 0,
    rarity: 'mitico',
    description: 'Exclusivo de Cajas Misteriosas: aura cósmica púrpura-cian con pulso gravitacional.',
    frameId: 'void_mythic',
  },
  {
    key: 'cos_name_supernova_mythic',
    type: 'name_style',
    boxOnly: true,
    name: 'Nombre Supernova',
    icon: '💫',
    priceCoins: 0,
    rarity: 'mitico',
    description: 'Exclusivo de Cajas Misteriosas: brillo prismático estelar animado.',
    nameStyleId: 'supernova_mythic',
  },
  // --- Avatares SVG Animados "Plus" (Exclusivos) ---
  {
    key: 'cos_avatar_alien_ufo',
    type: 'avatar',
    isSvgPlus: true,
    name: 'Alien en OVNI Plus',
    icon: '🛸',
    priceCoins: 1650,
    rarity: 'legendario',
    description: 'Alien pilotando su platillo neón con luces parpadeantes y rayo tractor.',
    avatarChar: '🛸',
    avatarEffect: 'ufo_abduct',
  },
  {
    key: 'cos_avatar_cat_dj_plus',
    type: 'avatar',
    isSvgPlus: true,
    name: 'Gato DJ Plus',
    icon: '🐱',
    priceCoins: 1450,
    rarity: 'epico',
    description: 'Gato neón con audífonos brillantes y notas musicales flotantes.',
    avatarChar: '🐱',
    avatarEffect: 'svg_cat_dj',
  },
  {
    key: 'cos_avatar_astronaut_plus',
    type: 'avatar',
    isSvgPlus: true,
    name: 'Astronauta Vinilo Plus',
    icon: '🚀',
    priceCoins: 1550,
    rarity: 'epico',
    description: 'Astronauta flotando con visor cian reflectante y estrellas animadas.',
    avatarChar: '🚀',
    avatarEffect: 'svg_astronaut',
  },
  {
    key: 'cos_avatar_boombox_plus',
    type: 'avatar',
    isSvgPlus: true,
    name: 'Boombox Cyber Plus',
    icon: '📻',
    priceCoins: 1400,
    rarity: 'epico',
    description: 'Boombox retro neón con bocinas que vibran al bajo y ecualizador.',
    avatarChar: '📻',
    avatarEffect: 'svg_boombox',
  },
  {
    key: 'cos_avatar_skull_disco_plus',
    type: 'avatar',
    isSvgPlus: true,
    name: 'Calavera Disco Plus',
    icon: '💀',
    priceCoins: 1700,
    rarity: 'legendario',
    description: 'Calavera cyber con lentes neón que destellan al ritmo del beat.',
    avatarChar: '💀',
    avatarEffect: 'svg_skull_disco',
  },
  {
    key: 'cos_avatar_crown_plus',
    type: 'avatar',
    isSvgPlus: true,
    name: 'Corona Imperial Plus',
    icon: '👑',
    priceCoins: 1950,
    rarity: 'legendario',
    description: 'Corona dorada animada con gemas luminosas y halo destellante.',
    avatarChar: '👑',
    avatarEffect: 'svg_crown_plus',
  },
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
  {
    key: 'cos_avatar_ghost',
    type: 'avatar',
    name: 'Fantasma Disco',
    icon: '👻',
    priceCoins: 550,
    rarity: 'comun',
    description: 'Flota suavemente con vibra retro de pista de baile.',
    avatarChar: '👻',
    avatarEffect: 'float',
  },
  {
    key: 'cos_avatar_fox',
    type: 'avatar',
    name: 'Zorro Synthwave',
    icon: '🦊',
    priceCoins: 650,
    rarity: 'comun',
    description: 'Estilo neón ochentero saltando al beat.',
    avatarChar: '🦊',
    avatarEffect: 'beat',
  },
  {
    key: 'cos_avatar_dino',
    type: 'avatar',
    name: 'Dino Retro',
    icon: '🦖',
    priceCoins: 700,
    rarity: 'comun',
    description: 'Clásico prehistórico fan de los hits viejitos.',
    avatarChar: '🦖',
    avatarEffect: 'beat',
  },
  {
    key: 'cos_avatar_robot',
    type: 'avatar',
    name: 'DJ Robótico',
    icon: '🤖',
    priceCoins: 900,
    rarity: 'epico',
    description: 'Efecto glitch neón futurista en tu perfil.',
    avatarChar: '🤖',
    avatarEffect: 'glitch_neon',
  },
  {
    key: 'cos_avatar_butterfly',
    type: 'avatar',
    name: 'Mariposa Neón',
    icon: '🦋',
    priceCoins: 900,
    rarity: 'epico',
    description: 'Levitación suave con brillo electrónico.',
    avatarChar: '🦋',
    avatarEffect: 'float',
  },
  {
    key: 'cos_avatar_bolt',
    type: 'avatar',
    name: 'Rayo Divino',
    icon: '⚡',
    priceCoins: 1150,
    rarity: 'epico',
    description: 'Descarga eléctrica glitch de alta energía.',
    avatarChar: '⚡',
    avatarEffect: 'glitch_neon',
  },
  {
    key: 'cos_avatar_dragon',
    type: 'avatar',
    name: 'Dragón Dorado',
    icon: '🐉',
    priceCoins: 1300,
    rarity: 'legendario',
    description: 'Aura mítica brillante para leyendas del juego.',
    avatarChar: '🐉',
    avatarEffect: 'pulse_glow',
  },
  {
    key: 'cos_avatar_alien_classic',
    type: 'avatar',
    name: 'Alien Cósmico',
    icon: '👽',
    priceCoins: 750,
    rarity: 'epico',
    description: 'Visitante espacial flotando con aura verde neón.',
    avatarChar: '👽',
    avatarEffect: 'alien_hover',
  },
  {
    key: 'cos_avatar_diamond',
    type: 'avatar',
    name: 'Diamante Giratorio',
    icon: '💎',
    priceCoins: 1400,
    rarity: 'legendario',
    description: 'Gema giratoria exclusiva de nivel coleccionista.',
    avatarChar: '💎',
    avatarEffect: 'spin',
  },
  // Special Animated Lobby Frames
  {
    key: 'cos_frame_ice_frost',
    type: 'frame',
    name: 'Marco Hielo Ártico',
    icon: '❄️',
    priceCoins: 1300,
    rarity: 'epico',
    description: 'Brillo azul cristalino helado alrededor de tu tarjeta.',
    frameId: 'ice_frost',
  },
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
    key: 'cos_frame_matrix_code',
    type: 'frame',
    name: 'Marco Matrix Neón',
    icon: '💚',
    priceCoins: 1500,
    rarity: 'epico',
    description: 'Destello verde cibernético para mentes maestras.',
    frameId: 'matrix_code',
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
    key: 'cos_frame_sunset_80s',
    type: 'frame',
    name: 'Marco Atardecer 80s',
    icon: '🌅',
    priceCoins: 1850,
    rarity: 'epico',
    description: 'Vibra Synthwave retro con degradado magenta-dorado.',
    frameId: 'sunset_80s',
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
    description: 'Efecto arcoíris neón animado en salas y Smart TV.',
    frameId: 'prism_rgb',
  },
  {
    key: 'cos_frame_diamond_royal',
    type: 'frame',
    name: 'Marco Diamante Imperial',
    icon: '👑',
    priceCoins: 3000,
    rarity: 'legendario',
    description: 'El trofeo definitivo: brillo platino-diamante destellante.',
    frameId: 'diamond_royal',
  },
  // Custom Vinyl Skins (visible on the mystery disc during gameplay!)
  {
    key: 'cos_vinyl_gold',
    type: 'vinyl',
    name: 'Disco de Oro',
    icon: '🏆',
    priceCoins: 1100,
    rarity: 'epico',
    description: 'Convierte tu vinilo misterioso en un disco de oro metálico.',
    vinylId: 'vinyl_gold',
  },
  {
    key: 'cos_vinyl_crystal',
    type: 'vinyl',
    name: 'Vinilo Cristal Cian',
    icon: '💎',
    priceCoins: 1350,
    rarity: 'epico',
    description: 'Vinilo translúcido azul neón con surcos brillantes.',
    vinylId: 'vinyl_crystal',
  },
  {
    key: 'cos_vinyl_sakura',
    type: 'vinyl',
    name: 'Vinilo Sakura Neón',
    icon: '🌸',
    priceCoins: 1500,
    rarity: 'epico',
    description: 'Disco rosa y violeta brillante con etiqueta luminosa.',
    vinylId: 'vinyl_sakura',
  },
  {
    key: 'cos_vinyl_holo',
    type: 'vinyl',
    name: 'Vinilo Prisma Holo',
    icon: '🌈',
    priceCoins: 2200,
    rarity: 'legendario',
    description: 'Disco holográfico iridiscente animado en cada ronda.',
    vinylId: 'vinyl_holo',
  },
  // Exclusive Shop Titles
  {
    key: 'cos_title_antro',
    type: 'title',
    name: 'Alma del Antro',
    icon: '🕺',
    priceCoins: 450,
    rarity: 'comun',
    description: 'Título exclusivo visible bajo tu nombre en salas y TV.',
    titleLabel: '🕺 Alma del Antro',
  },
  {
    key: 'cos_title_regadera',
    type: 'title',
    name: 'Cantante de Regadera',
    icon: '🎤',
    priceCoins: 500,
    rarity: 'comun',
    description: 'Para quienes se saben el coro aunque no el año.',
    titleLabel: '🎤 Cantante de Regadera',
  },
  {
    key: 'cos_title_90s',
    type: 'title',
    name: 'Nostálgico de los 90s',
    icon: '📻',
    priceCoins: 550,
    rarity: 'comun',
    description: 'Orgullo noventero directo en tu tarjeta de jugador.',
    titleLabel: '📻 Nostálgico de los 90s',
  },
  {
    key: 'cos_title_shazam',
    type: 'title',
    name: 'Shazam Humano',
    icon: '🧠',
    priceCoins: 900,
    rarity: 'epico',
    description: 'Adivinas la rola en el primer segundo de intro.',
    titleLabel: '🧠 Shazam Humano',
  },
  {
    key: 'cos_title_millonario',
    type: 'title',
    name: 'Millonario en SpinCoins',
    icon: '💎',
    priceCoins: 1800,
    rarity: 'legendario',
    description: 'Presume tu riqueza musical en todas las salas.',
    titleLabel: '💎 Millonario en SpinCoins',
  },
  // Animated Name Styles
  {
    key: 'cos_name_neon_pink',
    type: 'name_style',
    name: 'Nombre Neón Cyber',
    icon: '💖',
    priceCoins: 650,
    rarity: 'comun',
    description: 'Brillo neón rosa-magenta pulsante en tu nombre.',
    nameStyleId: 'neon_pink',
  },
  {
    key: 'cos_name_cyan_ice',
    type: 'name_style',
    name: 'Nombre Hielo Eléctrico',
    icon: '❄️',
    priceCoins: 700,
    rarity: 'comun',
    description: 'Destello cian cristalino helado en tu perfil.',
    nameStyleId: 'cyan_ice',
  },
  {
    key: 'cos_name_gold_shine',
    type: 'name_style',
    name: 'Nombre Oro Líquido',
    icon: '✨',
    priceCoins: 1100,
    rarity: 'epico',
    description: 'Degradado metálico dorado con reflejo animado.',
    nameStyleId: 'gold_shine',
  },
  {
    key: 'cos_name_fire_lava',
    type: 'name_style',
    name: 'Nombre Fuego Infernal',
    icon: '🔥',
    priceCoins: 1200,
    rarity: 'epico',
    description: 'Flujo ardiente rojo, naranja y ámbar brillante.',
    nameStyleId: 'fire_lava',
  },
  {
    key: 'cos_name_matrix_glitch',
    type: 'name_style',
    name: 'Nombre Glitch Matrix',
    icon: '💚',
    priceCoins: 1350,
    rarity: 'epico',
    description: 'Verde cibernético con destello glitch futurista.',
    nameStyleId: 'matrix_glitch',
  },
  {
    key: 'cos_name_rainbow_flow',
    type: 'name_style',
    name: 'Nombre Arcoíris Neón',
    icon: '🌈',
    priceCoins: 1800,
    rarity: 'legendario',
    description: 'Degradado multicolor animado en flujo continuo.',
    nameStyleId: 'rainbow_flow',
  },
  // Custom Confetti Explosions
  {
    key: 'cos_conf_neon_cyber',
    type: 'confetti',
    name: 'Confetti Cyber Neón',
    icon: '⚡',
    priceCoins: 750,
    rarity: 'comun',
    description: 'Explosión rosa, cian, morado y lima en tus aciertos.',
    confettiId: 'neon_cyber',
  },
  {
    key: 'cos_conf_gold_rain',
    type: 'confetti',
    name: 'Lluvia de Oro VIP',
    icon: '🏆',
    priceCoins: 1150,
    rarity: 'epico',
    description: 'Partículas doradas y champagne al acertar y ganar.',
    confettiId: 'gold_rain',
  },
  {
    key: 'cos_conf_fire_storm',
    type: 'confetti',
    name: 'Tormenta de Fuego',
    icon: '🔥',
    priceCoins: 1200,
    rarity: 'epico',
    description: 'Chispas rojas, naranjas y amarillas de alta energía.',
    confettiId: 'fire_storm',
  },
  {
    key: 'cos_conf_galaxy_stars',
    type: 'confetti',
    name: 'Polvo de Estrellas',
    icon: '🌌',
    priceCoins: 1450,
    rarity: 'epico',
    description: 'Destellos violeta, azul cósmico y plata espacial.',
    confettiId: 'galaxy_stars',
  },
  {
    key: 'cos_conf_rainbow_mega',
    type: 'confetti',
    name: 'Fiesta Arcoíris Mega',
    icon: '🎉',
    priceCoins: 1950,
    rarity: 'legendario',
    description: 'Lluvia arcoíris completa con impulso extra de fiesta.',
    confettiId: 'rainbow_mega',
  },
  // Sound FX Packs (Web Audio Synthesized, 0 KB overhead)
  {
    key: 'cos_sfx_arcade',
    type: 'sfx_pack',
    name: 'Sonidos 8-Bit Arcade',
    icon: '🕹️',
    priceCoins: 850,
    rarity: 'comun',
    description: 'Efectos retro chiptune de consola clásica al acertar, fallar y ganar.',
    sfxPackId: 'arcade',
  },
  {
    key: 'cos_sfx_synthwave',
    type: 'sfx_pack',
    name: 'Sonidos Synthwave 80s',
    icon: '🌆',
    priceCoins: 1150,
    rarity: 'epico',
    description: 'Acordes analógicos neón ochenteros para tus partidas.',
    sfxPackId: 'synthwave',
  },
  {
    key: 'cos_sfx_airhorn',
    type: 'sfx_pack',
    name: 'DJ Airhorn Fiesta',
    icon: '🎺',
    priceCoins: 1350,
    rarity: 'epico',
    description: 'Clásica bocina DJ de fiesta y drops épicos al acertar y ganar.',
    sfxPackId: 'airhorn',
  },
  {
    key: 'cos_sfx_stadium',
    type: 'sfx_pack',
    name: 'Ovación de Estadio',
    icon: '🏟️',
    priceCoins: 1650,
    rarity: 'legendario',
    description: 'Fanfarria de trompetas triunfales + aura de ovación al ganar.',
    sfxPackId: 'stadium',
  },
  // Timeline Revealed Card Skins
  {
    key: 'cos_card_cyber',
    type: 'card_skin',
    name: 'Tarjetas Neón Cyber',
    icon: '⚡',
    priceCoins: 950,
    rarity: 'comun',
    description: 'Viste todas tus tarjetas reveladas del timeline con borde rosa-cian.',
    cardSkinId: 'card_cyber',
  },
  {
    key: 'cos_card_cassette',
    type: 'card_skin',
    name: 'Tarjetas Cassette 90s',
    icon: '📼',
    priceCoins: 1200,
    rarity: 'epico',
    description: 'Estilo retro noventero violeta y atardecer en toda tu línea.',
    cardSkinId: 'card_cassette',
  },
  {
    key: 'cos_card_ice',
    type: 'card_skin',
    name: 'Tarjetas Cristal Ártico',
    icon: '❄️',
    priceCoins: 1350,
    rarity: 'epico',
    description: 'Acabado azul cristalino brillante con placa de año helada.',
    cardSkinId: 'card_ice',
  },
  {
    key: 'cos_card_gold_vip',
    type: 'card_skin',
    name: 'Tarjetas Oro VIP',
    icon: '👑',
    priceCoins: 1900,
    rarity: 'legendario',
    description: 'Tarjetas doradas de lujo con placa metálica resplandeciente.',
    cardSkinId: 'card_gold_vip',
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
    let gems = 0;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user) {
        ownedKeys = verified.user.entitlements || (await getUserEntitlements(verified.user.id));
        coins = verified.user.coins || 0;
        gems = verified.user.gems || 0;
      }
    }

    const ownedSet = new Set(ownedKeys);
    return res.json({
      success: true,
      coins,
      gems,
      isAlphaPhase: !STORE_PAYMENTS_LIVE,
      alphaBonusClaimed: ownedSet.has('alpha_coins_bonus_1000'),
      alphaGemsClaimed: ownedSet.has('alpha_gems_bonus_100'),
      coinPacks: SPINCOIN_PACKS,
      gemPacks: ERA_GEM_PACKS,
      gemToCoinOffers: GEM_TO_COIN_OFFERS,
      blindBoxes: BLIND_BOX_CATALOG,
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

// POST /api/store/claim-alpha-coins — One-time +1,000 SpinCoins bonus for Alpha testers to try new cosmetics
storeRouter.post('/claim-alpha-coins', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isEligible = !STORE_PAYMENTS_LIVE || req.user!.isAlphaFounder !== false;
    if (!isEligible) {
      return res.status(403).json({ success: false, error: 'Bono exclusivo de la fase Alpha.' });
    }

    const [ins]: any = await pool.query(
      `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
       VALUES (?, 'alpha_coins_bonus_1000', 'alpha_free', 0)`,
      [userId]
    );
    if (!ins || ins.affectedRows === 0) {
      return res.status(409).json({ success: false, error: 'Ya reclamaste tu bono de +1,000 SpinCoins Alpha.' });
    }

    await pool.query('UPDATE users SET coins = coins + 1000 WHERE id = ?', [userId]);
    const [[userRow]]: any = await pool.query('SELECT coins FROM users WHERE id = ?', [userId]);

    return res.status(201).json({
      success: true,
      coins: Number(userRow?.coins || 0),
      message: '¡Recibiste +1,000 SpinCoins de regalo Alpha! 🪙',
    });
  } catch (err: any) {
    console.error('[store/claim-alpha-coins error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo reclamar el bono.' });
  }
});

// --- 7-Day Daily Login Streak Bonus ---
const DAILY_LOGIN_REWARDS = [30, 50, 75, 100, 130, 175, 250];

function getMexicoDateString(offsetDays = 0): string {
  const dt = new Date(Date.now() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mexico_City',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
  } catch {
    return dt.toISOString().slice(0, 10);
  }
}

// GET /api/store/daily-bonus — Current 7-day login streak status
storeRouter.get('/daily-bonus', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [[row]]: any = await pool.query(
      'SELECT coins, login_streak, last_daily_claim_date FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const today = getMexicoDateString(0);
    const yesterday = getMexicoDateString(-1);
    const lastDate = row?.last_daily_claim_date ? String(row.last_daily_claim_date) : null;
    const savedStreak = Number(row?.login_streak || 0);

    const claimedToday = lastDate === today;
    const streakAlive = claimedToday || lastDate === yesterday;
    const effectiveStreak = streakAlive ? savedStreak : 0;
    const nextDayIndex = claimedToday
      ? Math.max(0, (effectiveStreak - 1) % DAILY_LOGIN_REWARDS.length)
      : effectiveStreak % DAILY_LOGIN_REWARDS.length;

    return res.json({
      success: true,
      canClaim: !claimedToday,
      claimedToday,
      currentStreak: effectiveStreak,
      nextDayIndex,
      nextReward: DAILY_LOGIN_REWARDS[nextDayIndex],
      rewards: DAILY_LOGIN_REWARDS,
      coins: Number(row?.coins || 0),
    });
  } catch (err: any) {
    console.error('[store/daily-bonus error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo consultar el bono diario.' });
  }
});

// POST /api/store/daily-bonus/claim — Claim today's escalating 7-day login streak SpinCoins
storeRouter.post('/daily-bonus/claim', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const today = getMexicoDateString(0);
    const yesterday = getMexicoDateString(-1);

    const [[row]]: any = await pool.query(
      'SELECT coins, login_streak, last_daily_claim_date FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const lastDate = row?.last_daily_claim_date ? String(row.last_daily_claim_date) : null;
    if (lastDate === today) {
      return res.status(409).json({ success: false, error: 'Ya reclamaste tu recompensa diaria de hoy.' });
    }

    const prevStreak = lastDate === yesterday ? Number(row?.login_streak || 0) : 0;
    const nextStreak = prevStreak + 1;
    const dayIndex = (nextStreak - 1) % DAILY_LOGIN_REWARDS.length;
    const rewardCoins = DAILY_LOGIN_REWARDS[dayIndex];
    const bonusGems = dayIndex === DAILY_LOGIN_REWARDS.length - 1 ? 5 : 0;

    const [upd]: any = await pool.query(
      `UPDATE users
       SET coins = coins + ?, gems = gems + ?, login_streak = ?, last_daily_claim_date = ?
       WHERE id = ? AND (last_daily_claim_date IS NULL OR last_daily_claim_date != ?)`,
      [rewardCoins, bonusGems, nextStreak, today, userId, today]
    );

    if (!upd || upd.affectedRows === 0) {
      return res.status(409).json({ success: false, error: 'Ya reclamaste tu recompensa diaria de hoy.' });
    }

    const [[updated]]: any = await pool.query('SELECT coins, gems FROM users WHERE id = ?', [userId]);
    return res.status(201).json({
      success: true,
      rewardCoins,
      bonusGems,
      dayNumber: dayIndex + 1,
      currentStreak: nextStreak,
      coins: Number(updated?.coins || 0),
      gems: Number(updated?.gems || 0),
      message:
        bonusGems > 0
          ? `¡Día 7 completado! +${rewardCoins} 🪙 y +${bonusGems} 💎 EraGems!`
          : `¡Día ${dayIndex + 1} reclamado! +${rewardCoins} SpinCoins 🪙`,
    });
  } catch (err: any) {
    console.error('[store/daily-bonus/claim error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo reclamar el bono diario.' });
  }
});

// --- Daily SpinCoins Wheel (1 free spin per day) ---
const WHEEL_SEGMENTS = [
  { label: '+25 🪙', coins: 25, weight: 28, color: '#0ea5e9' },
  { label: '+40 🪙', coins: 40, weight: 22, color: '#8b5cf6' },
  { label: '+60 🪙', coins: 60, weight: 18, color: '#ec4899' },
  { label: '+80 🪙', coins: 80, weight: 13, color: '#10b981' },
  { label: '+120 🪙', coins: 120, weight: 9, color: '#f97316' },
  { label: '+200 🪙', coins: 200, weight: 6, color: '#06b6d4' },
  { label: '+350 🪙', coins: 350, weight: 3, color: '#a855f7' },
  { label: '500 👑', coins: 500, weight: 1, color: '#eab308' },
];

function rollWheelSegment(): number {
  const totalWeight = WHEEL_SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
  let r = crypto.randomInt(0, totalWeight);
  for (let i = 0; i < WHEEL_SEGMENTS.length; i++) {
    r -= WHEEL_SEGMENTS[i].weight;
    if (r < 0) return i;
  }
  return 0;
}

// GET /api/store/wheel/status
storeRouter.get('/wheel/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [[row]]: any = await pool.query(
      'SELECT coins, last_wheel_spin_date FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const today = getMexicoDateString(0);
    const spunToday = Boolean(row?.last_wheel_spin_date && String(row.last_wheel_spin_date) === today);
    return res.json({
      success: true,
      canSpin: !spunToday,
      spunToday,
      coins: Number(row?.coins || 0),
      segments: WHEEL_SEGMENTS.map(({ label, coins, color }) => ({ label, coins, color })),
    });
  } catch (err: any) {
    console.error('[store/wheel/status error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo consultar la ruleta.' });
  }
});

// POST /api/store/wheel/spin
storeRouter.post('/wheel/spin', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const today = getMexicoDateString(0);
    const segmentIndex = rollWheelSegment();
    const segment = WHEEL_SEGMENTS[segmentIndex];
    const jackpotGems = segment.coins >= 500 ? 10 : segment.coins >= 350 ? 5 : 0;

    const [upd]: any = await pool.query(
      `UPDATE users
       SET coins = coins + ?, gems = gems + ?, last_wheel_spin_date = ?
       WHERE id = ? AND (last_wheel_spin_date IS NULL OR last_wheel_spin_date != ?)`,
      [segment.coins, jackpotGems, today, userId, today]
    );

    if (!upd || upd.affectedRows === 0) {
      return res.status(409).json({
        success: false,
        error: 'Ya usaste tu giro gratis de hoy. ¡Vuelve mañana!',
      });
    }

    const [[updated]]: any = await pool.query('SELECT coins, gems FROM users WHERE id = ?', [userId]);
    return res.status(201).json({
      success: true,
      segmentIndex,
      rewardCoins: segment.coins,
      bonusGems: jackpotGems,
      label: segment.label,
      isJackpot: segment.coins >= 350,
      coins: Number(updated?.coins || 0),
      gems: Number(updated?.gems || 0),
      message:
        jackpotGems > 0
          ? `👑 ¡JACKPOT! Ganaste +${segment.coins} 🪙 y +${jackpotGems} 💎 EraGems!`
          : `🎡 ¡Ganaste +${segment.coins} SpinCoins en la ruleta! 🪙`,
    });
  } catch (err: any) {
    console.error('[store/wheel/spin error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo girar la ruleta.' });
  }
});

// POST /api/store/claim-alpha-gems — One-time +100 EraGems gift for Alpha testers to try Blind Boxes & exchange
storeRouter.post('/claim-alpha-gems', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isEligible = !STORE_PAYMENTS_LIVE || req.user!.isAlphaFounder !== false;
    if (!isEligible) {
      return res.status(403).json({ success: false, error: 'Regalo exclusivo de la fase Alpha.' });
    }

    const [ins]: any = await pool.query(
      `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
       VALUES (?, 'alpha_gems_bonus_100', 'alpha_free', 0)`,
      [userId]
    );
    if (!ins || ins.affectedRows === 0) {
      return res.status(409).json({ success: false, error: 'Ya reclamaste tu regalo de +100 EraGems Alpha.' });
    }

    await pool.query('UPDATE users SET gems = gems + 100 WHERE id = ?', [userId]);
    const [[row]]: any = await pool.query('SELECT coins, gems FROM users WHERE id = ?', [userId]);

    return res.status(201).json({
      success: true,
      coins: Number(row?.coins || 0),
      gems: Number(row?.gems || 0),
      message: '¡Recibiste +100 EraGems 💎 de regalo Alpha para abrir Cajas Misteriosas!',
    });
  } catch (err: any) {
    console.error('[store/claim-alpha-gems error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo reclamar el bono de EraGems.' });
  }
});

// POST /api/store/exchange-gems — Convert EraGems (💎) into SpinCoins (🪙) like Clash of Clans Gems -> Gold
storeRouter.post('/exchange-gems', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const offerId = sanitizeString(req.body?.offerId, 32);
    const offer = GEM_TO_COIN_OFFERS.find((o) => o.id === offerId);
    if (!offer) {
      return res.status(400).json({ success: false, error: 'Oferta de canje no encontrada.' });
    }

    const [upd]: any = await pool.query(
      'UPDATE users SET gems = gems - ?, coins = coins + ? WHERE id = ? AND gems >= ?',
      [offer.gemsCost, offer.coinsReward, userId, offer.gemsCost]
    );
    if (!upd || upd.affectedRows === 0) {
      return res.status(400).json({
        success: false,
        error: `Necesitas ${offer.gemsCost} 💎 EraGems para este canje.`,
      });
    }

    const [[row]]: any = await pool.query('SELECT coins, gems FROM users WHERE id = ?', [userId]);
    return res.status(200).json({
      success: true,
      coins: Number(row?.coins || 0),
      gems: Number(row?.gems || 0),
      coinsAdded: offer.coinsReward,
      gemsSpent: offer.gemsCost,
      message: `¡Canjeaste ${offer.gemsCost} 💎 por +${offer.coinsReward.toLocaleString('es-MX')} SpinCoins 🪙!`,
    });
  } catch (err: any) {
    console.error('[store/exchange-gems error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo completar el canje.' });
  }
});

// POST /api/store/open-box — Blind Box / Crate opening with CSPRNG disclosed probabilities & duplicate coin refund
storeRouter.post('/open-box', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const boxKey = sanitizeString(req.body?.boxKey, 32);
    const box = BLIND_BOX_CATALOG.find((b) => b.key === boxKey);
    if (!box) {
      return res.status(400).json({ success: false, error: 'Caja misteriosa no encontrada.' });
    }

    // Atomic EraGems deduction
    const [upd]: any = await pool.query(
      'UPDATE users SET gems = gems - ? WHERE id = ? AND gems >= ?',
      [box.priceGems, userId, box.priceGems]
    );
    if (!upd || upd.affectedRows === 0) {
      return res.status(400).json({
        success: false,
        error: `Te faltan EraGems. Esta caja cuesta ${box.priceGems} 💎.`,
      });
    }

    // Roll rarity via CSPRNG according to exact disclosed percentages (0..99)
    const roll = crypto.randomInt(0, 100);
    let acc = 0;
    let rolledRarity: 'comun' | 'epico' | 'legendario' | 'mitico' = box.odds[0].rarity;
    for (const tier of box.odds) {
      acc += tier.chancePct;
      if (roll < acc) {
        rolledRarity = tier.rarity;
        break;
      }
    }

    const ownedKeys = await getUserEntitlements(userId);
    const ownedSet = new Set(ownedKeys);

    const poolAll = COSMETIC_CATALOG.filter((c) => c.rarity === rolledRarity);
    const poolUnowned = poolAll.filter((c) => !ownedSet.has(c.key));

    // Prefer an unowned cosmetic of the rolled rarity (duplicate protection); if all owned -> duplicate SpinCoins refund
    const candidates = poolUnowned.length > 0 ? poolUnowned : poolAll;
    const picked = candidates[crypto.randomInt(0, candidates.length)];
    const isDuplicate = ownedSet.has(picked.key);
    let refundCoins = 0;

    if (isDuplicate) {
      refundCoins = DUPLICATE_REFUND_COINS[rolledRarity];
      await pool.query('UPDATE users SET coins = coins + ? WHERE id = ?', [refundCoins, userId]);
    } else {
      await pool.query(
        `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
         VALUES (?, ?, 'blind_box', 0)`,
        [userId, picked.key]
      );
    }

    const [[row]]: any = await pool.query('SELECT coins, gems FROM users WHERE id = ?', [userId]);
    return res.status(201).json({
      success: true,
      boxKey: box.key,
      rolledRarity,
      isDuplicate,
      refundCoins,
      item: picked,
      coins: Number(row?.coins || 0),
      gems: Number(row?.gems || 0),
      message: isDuplicate
        ? `¡Ya tenías ${picked.name}! Recibiste +${refundCoins} SpinCoins 🪙 de reembolso.`
        : `🎉 ¡Desbloqueaste ${picked.name} (${rolledRarity.toUpperCase()})!`,
    });
  } catch (err: any) {
    console.error('[store/open-box error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo abrir la caja.' });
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
    if (item.boxOnly || item.priceCoins <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Este objeto Mítico es exclusivo de las Cajas Misteriosas (💎 EraGems).',
      });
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

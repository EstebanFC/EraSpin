export type LobbyFrameId =
  | 'alpha_neon'
  | 'beta_pulse'
  | 'gold_vip'
  | 'cyber_pink'
  | 'ice_frost'
  | 'electric_volt'
  | 'matrix_code'
  | 'fire_aura'
  | 'sunset_80s'
  | 'galaxy_pulse'
  | 'prism_rgb'
  | 'diamond_royal'
  | 'void_mythic'
  | 'none';

export type AvatarEffectId =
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
  | 'svg_dragon_mythic'
  | null;

export type VinylSkinId = 'classic' | 'vinyl_gold' | 'vinyl_crystal' | 'vinyl_sakura' | 'vinyl_holo';

export type NameStyleId =
  | 'default'
  | 'neon_pink'
  | 'cyan_ice'
  | 'gold_shine'
  | 'fire_lava'
  | 'matrix_glitch'
  | 'rainbow_flow'
  | 'supernova_mythic';

export type ConfettiStyleId =
  | 'default'
  | 'neon_cyber'
  | 'gold_rain'
  | 'fire_storm'
  | 'galaxy_stars'
  | 'rainbow_mega';

export type SfxPackCosmeticId = 'default' | 'arcade' | 'synthwave' | 'airhorn' | 'stadium';

export type CardSkinId = 'default' | 'card_cyber' | 'card_cassette' | 'card_ice' | 'card_gold_vip';

export interface LobbyFrameDef {
  id: LobbyFrameId;
  name: string;
  badgeText: string | null;
  badgeClass: string;
  cardClass: string;
  chipClass: string;
  avatarRingClass: string;
  requiresKey?: string;
  coinCosmetic?: boolean;
  description: string;
}

export const LOBBY_FRAMES: LobbyFrameDef[] = [
  {
    id: 'alpha_neon',
    name: 'Fundador Alpha',
    badgeText: '🧪 ALPHA',
    badgeClass: 'bg-emerald-500/25 border border-emerald-400/70 text-emerald-200',
    cardClass:
      'bg-gradient-to-r from-emerald-950/90 via-slate-900/95 to-amber-950/60 border-emerald-400/75 shadow-[0_0_18px_rgba(16,185,129,0.28)]',
    chipClass:
      'bg-gradient-to-r from-emerald-950/90 to-amber-950/70 border-emerald-400/75 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.3)]',
    avatarRingClass: 'border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.45)]',
    description: 'Borde neón esmeralda y dorado exclusivo para quienes probaron la Alpha.',
  },
  {
    id: 'beta_pulse',
    name: 'Beta Pulse',
    badgeText: '⚡ BETA',
    badgeClass: 'bg-cyan-500/25 border border-cyan-400/70 text-cyan-200',
    cardClass:
      'bg-gradient-to-r from-cyan-950/90 via-slate-900/95 to-indigo-950/75 border-cyan-400/75 shadow-[0_0_18px_rgba(34,211,238,0.26)]',
    chipClass:
      'bg-gradient-to-r from-cyan-950/90 to-indigo-950/80 border-cyan-400/75 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.28)]',
    avatarRingClass: 'border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.45)]',
    requiresKey: 'pack_neon_frames',
    description: 'Brillo cian eléctrico para verificadores y jugadores pioneros.',
  },
  {
    id: 'gold_vip',
    name: 'Dorado VIP',
    badgeText: '👑 VIP',
    badgeClass: 'bg-amber-500/25 border border-amber-400/80 text-amber-200',
    cardClass:
      'bg-gradient-to-r from-amber-950/90 via-slate-900/95 to-yellow-950/70 border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.3)]',
    chipClass:
      'bg-gradient-to-r from-amber-950/90 to-yellow-950/75 border-amber-400/80 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.32)]',
    avatarRingClass: 'border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.5)]',
    requiresKey: 'pack_neon_frames',
    description: 'Acabado dorado premium que resalta en cualquier sala y Smart TV.',
  },
  {
    id: 'cyber_pink',
    name: 'Neón Cyber',
    badgeText: '✨ NEÓN',
    badgeClass: 'bg-pink-500/25 border border-pink-400/80 text-pink-200',
    cardClass:
      'bg-gradient-to-r from-pink-950/90 via-slate-900/95 to-purple-950/80 border-pink-400/80 shadow-[0_0_20px_rgba(236,72,153,0.3)]',
    chipClass:
      'bg-gradient-to-r from-pink-950/90 to-purple-950/80 border-pink-400/80 text-pink-100 shadow-[0_0_14px_rgba(236,72,153,0.32)]',
    avatarRingClass: 'border-pink-400 shadow-[0_0_14px_rgba(236,72,153,0.5)]',
    requiresKey: 'pack_neon_frames',
    description: 'Estilo vinilo neón magenta y púrpura para brillar en la fiesta.',
  },
  {
    id: 'ice_frost',
    name: 'Hielo Ártico',
    badgeText: '❄️ HIELO',
    badgeClass: 'bg-sky-400/25 border border-sky-200/80 text-sky-100',
    cardClass:
      'bg-gradient-to-r from-sky-950/95 via-slate-900/95 to-cyan-950/90 border-sky-300/90 frame-anim-ice',
    chipClass:
      'bg-gradient-to-r from-sky-950/95 to-cyan-950/90 border-sky-300/90 text-sky-100 frame-anim-ice',
    avatarRingClass: 'border-sky-200 frame-anim-ice',
    requiresKey: 'cos_frame_ice_frost',
    coinCosmetic: true,
    description: 'Brillo azul cristalino helado animado.',
  },
  {
    id: 'electric_volt',
    name: 'Alto Voltaje',
    badgeText: '⚡ VOLT',
    badgeClass: 'bg-sky-500/25 border border-sky-300/80 text-sky-200',
    cardClass:
      'bg-gradient-to-r from-sky-950/95 via-slate-900 to-blue-950/90 border-sky-400/90 frame-anim-volt',
    chipClass:
      'bg-gradient-to-r from-sky-950/95 to-blue-950/90 border-sky-400/90 text-sky-100 frame-anim-volt',
    avatarRingClass: 'border-sky-300 frame-anim-volt',
    requiresKey: 'cos_frame_electric_volt',
    coinCosmetic: true,
    description: 'Pulso eléctrico azul-cian animado.',
  },
  {
    id: 'matrix_code',
    name: 'Matrix Neón',
    badgeText: '💚 MATRIX',
    badgeClass: 'bg-emerald-500/25 border border-green-400/80 text-green-200',
    cardClass:
      'bg-gradient-to-r from-green-950/95 via-slate-950 to-emerald-950/90 border-green-400/85 frame-anim-matrix',
    chipClass:
      'bg-gradient-to-r from-green-950/95 to-emerald-950/90 border-green-400/85 text-green-100 frame-anim-matrix',
    avatarRingClass: 'border-green-400 frame-anim-matrix',
    requiresKey: 'cos_frame_matrix_code',
    coinCosmetic: true,
    description: 'Destello verde cibernético animado.',
  },
  {
    id: 'fire_aura',
    name: 'Aura de Fuego',
    badgeText: '🔥 FUEGO',
    badgeClass: 'bg-orange-500/25 border border-orange-400/80 text-orange-200',
    cardClass:
      'bg-gradient-to-r from-orange-950/95 via-rose-950/80 to-amber-950/85 border-orange-400/90 frame-anim-fire',
    chipClass:
      'bg-gradient-to-r from-orange-950/95 to-rose-950/90 border-orange-400/90 text-orange-100 frame-anim-fire',
    avatarRingClass: 'border-orange-400 frame-anim-fire',
    requiresKey: 'cos_frame_fire_aura',
    coinCosmetic: true,
    description: 'Resplandor ardiente animado.',
  },
  {
    id: 'sunset_80s',
    name: 'Atardecer 80s',
    badgeText: '🌅 80s',
    badgeClass: 'bg-gradient-to-r from-pink-500/30 to-amber-500/30 border border-amber-300/80 text-amber-100',
    cardClass:
      'bg-gradient-to-r from-fuchsia-950/95 via-rose-950/85 to-amber-950/85 border-pink-400/90 frame-anim-sunset',
    chipClass:
      'bg-gradient-to-r from-fuchsia-950/95 to-amber-950/85 border-pink-400/90 text-amber-100 frame-anim-sunset',
    avatarRingClass: 'border-amber-400 frame-anim-sunset',
    requiresKey: 'cos_frame_sunset_80s',
    coinCosmetic: true,
    description: 'Vibra Synthwave retro con degradado magenta-dorado.',
  },
  {
    id: 'galaxy_pulse',
    name: 'Galaxia Cósmica',
    badgeText: '🌌 GALAXIA',
    badgeClass: 'bg-violet-500/25 border border-fuchsia-400/80 text-fuchsia-200',
    cardClass:
      'bg-gradient-to-r from-indigo-950/95 via-violet-950/90 to-fuchsia-950/90 border-fuchsia-400/85 frame-anim-prism',
    chipClass:
      'bg-gradient-to-r from-indigo-950/95 to-fuchsia-950/90 border-fuchsia-400/85 text-fuchsia-100 frame-anim-prism',
    avatarRingClass: 'border-fuchsia-400 frame-anim-prism',
    requiresKey: 'cos_frame_galaxy_pulse',
    coinCosmetic: true,
    description: 'Degradado estelar cósmico animado.',
  },
  {
    id: 'prism_rgb',
    name: 'Prisma RGB',
    badgeText: '🌈 PRISMA',
    badgeClass: 'bg-gradient-to-r from-pink-500/35 via-cyan-500/35 to-amber-400/35 border border-pink-300/80 text-white',
    cardClass:
      'bg-gradient-to-r from-pink-950/90 via-cyan-950/80 to-amber-950/80 border-pink-400/90 frame-anim-prism',
    chipClass:
      'bg-gradient-to-r from-pink-950/90 via-purple-950/85 to-cyan-950/85 border-pink-400/90 text-white frame-anim-prism',
    avatarRingClass: 'border-pink-400 frame-anim-prism',
    requiresKey: 'cos_frame_prism_rgb',
    coinCosmetic: true,
    description: 'Borde arcoíris neón animado legendario.',
  },
  {
    id: 'diamond_royal',
    name: 'Diamante Imperial',
    badgeText: '👑 DIAMANTE',
    badgeClass: 'bg-gradient-to-r from-slate-200/30 via-sky-200/35 to-white/30 border border-white/80 text-white',
    cardClass:
      'bg-gradient-to-r from-slate-900 via-sky-950/90 to-slate-900 border-sky-200/95 frame-anim-diamond',
    chipClass:
      'bg-gradient-to-r from-slate-900 via-sky-950/90 to-slate-900 border-sky-200/95 text-white frame-anim-diamond',
    avatarRingClass: 'border-white frame-anim-diamond',
    requiresKey: 'cos_frame_diamond_royal',
    coinCosmetic: true,
    description: 'Brillo platino-diamante destellante de colección.',
  },
  {
    id: 'void_mythic',
    name: 'Agujero Negro',
    badgeText: '🌌 MÍTICO',
    badgeClass: 'bg-gradient-to-r from-fuchsia-500/40 via-purple-500/40 to-cyan-400/40 border border-cyan-300/90 text-white',
    cardClass:
      'bg-gradient-to-r from-black via-purple-950/95 to-cyan-950/90 border-fuchsia-400 frame-anim-mythic',
    chipClass:
      'bg-gradient-to-r from-slate-950 via-purple-950 to-cyan-950 border-fuchsia-400 text-white frame-anim-mythic',
    avatarRingClass: 'border-cyan-300 frame-anim-mythic',
    requiresKey: 'cos_frame_void_mythic',
    coinCosmetic: true,
    description: 'Marco Mítico exclusivo de Cajas Misteriosas con aura gravitacional.',
  },
  {
    id: 'none',
    name: 'Clásico (Sin marco)',
    badgeText: null,
    badgeClass: '',
    cardClass: 'bg-slate-950/80 border-slate-800',
    chipClass: 'bg-slate-800/80 border-slate-700 text-slate-200',
    avatarRingClass: 'border-slate-700',
    description: 'Tarjeta discreta estándar sin borde brillante.',
  },
];

export interface AnimatedAvatarCosmetic {
  key: string;
  char: string;
  name: string;
  effect: Exclude<AvatarEffectId, null>;
  isSvgPlus?: boolean;
}

export const ANIMATED_AVATAR_COSMETICS: AnimatedAvatarCosmetic[] = [
  // Mythic Box-Exclusive SVG Plus
  { key: 'cos_avatar_dragon_mythic', char: '🐉', name: 'Dragón Mítico', effect: 'svg_dragon_mythic', isSvgPlus: true },
  // Custom Animated SVG Plus Avatars
  { key: 'cos_avatar_alien_ufo', char: '🛸', name: 'Alien OVNI+', effect: 'ufo_abduct', isSvgPlus: true },
  { key: 'cos_avatar_cat_dj_plus', char: '🐱', name: 'Gato DJ+', effect: 'svg_cat_dj', isSvgPlus: true },
  { key: 'cos_avatar_astronaut_plus', char: '🚀', name: 'Astronauta+', effect: 'svg_astronaut', isSvgPlus: true },
  { key: 'cos_avatar_boombox_plus', char: '📻', name: 'Boombox+', effect: 'svg_boombox', isSvgPlus: true },
  { key: 'cos_avatar_skull_disco_plus', char: '💀', name: 'Calavera+', effect: 'svg_skull_disco', isSvgPlus: true },
  { key: 'cos_avatar_crown_plus', char: '👑', name: 'Corona+', effect: 'svg_crown_plus', isSvgPlus: true },
  // Animated Emoji Avatars
  { key: 'cos_avatar_vinyl', char: '💿', name: 'Vinilo Giratorio', effect: 'spin' },
  { key: 'cos_avatar_ghost', char: '👻', name: 'Fantasma Disco', effect: 'float' },
  { key: 'cos_avatar_skull', char: '💀', name: 'Calavera Rockera', effect: 'beat' },
  { key: 'cos_avatar_cat', char: '🐱', name: 'Gato DJ', effect: 'beat' },
  { key: 'cos_avatar_fox', char: '🦊', name: 'Zorro Synthwave', effect: 'beat' },
  { key: 'cos_avatar_dino', char: '🦖', name: 'Dino Retro', effect: 'beat' },
  { key: 'cos_avatar_alien_classic', char: '👽', name: 'Alien Cósmico', effect: 'alien_hover' },
  { key: 'cos_avatar_fire', char: '🔥', name: 'Llama Neón', effect: 'pulse_glow' },
  { key: 'cos_avatar_alien', char: '👾', name: 'DJ Alienígena', effect: 'beat' },
  { key: 'cos_avatar_robot', char: '🤖', name: 'DJ Robótico', effect: 'glitch_neon' },
  { key: 'cos_avatar_butterfly', char: '🦋', name: 'Mariposa Neón', effect: 'float' },
  { key: 'cos_avatar_rocket', char: '🚀', name: 'Cohete Espacial', effect: 'float' },
  { key: 'cos_avatar_bolt', char: '⚡', name: 'Rayo Divino', effect: 'glitch_neon' },
  { key: 'cos_avatar_crown', char: '👑', name: 'Corona Flotante', effect: 'float' },
  { key: 'cos_avatar_star', char: '🌟', name: 'Superestrella', effect: 'pulse_glow' },
  { key: 'cos_avatar_dragon', char: '🐉', name: 'Dragón Dorado', effect: 'pulse_glow' },
  { key: 'cos_avatar_diamond', char: '💎', name: 'Diamante Giratorio', effect: 'spin' },
];

export interface VinylSkinDef {
  id: VinylSkinId;
  requiresKey?: string;
  name: string;
  icon: string;
  cardBgClass: string;
  cardBorderClass: string;
  cornerGlow: string;
  brandTextClass: string;
  badgeClass: string;
  discOuterClass: string;
  discInnerClass: string;
  labelClass: string;
  extraDiscClass?: string;
}

export const VINYL_SKINS: VinylSkinDef[] = [
  {
    id: 'classic',
    name: 'Vinilo Clásico',
    icon: '💿',
    cardBgClass: 'bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/80',
    cardBorderClass: 'border-slate-700/80 hover:border-pink-500/60',
    cornerGlow:
      'radial-gradient(circle at 100% 0%, rgba(236,72,153,0.18) 0%, transparent 45%), radial-gradient(circle at 0% 100%, rgba(6,182,212,0.16) 0%, transparent 45%)',
    brandTextClass: 'text-pink-400',
    badgeClass: 'bg-pink-950/80 text-pink-300 border-pink-700/40',
    discOuterClass: 'border-slate-700 bg-zinc-950',
    discInnerClass: 'border-slate-800',
    labelClass: 'bg-gradient-to-tr from-pink-600 to-purple-600 text-white',
  },
  {
    id: 'vinyl_gold',
    requiresKey: 'cos_vinyl_gold',
    name: 'Disco de Oro',
    icon: '🏆',
    cardBgClass: 'bg-gradient-to-br from-amber-950/90 via-slate-950 to-yellow-950/80',
    cardBorderClass: 'border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.28)]',
    cornerGlow:
      'radial-gradient(circle at 100% 0%, rgba(251,191,36,0.26) 0%, transparent 48%), radial-gradient(circle at 0% 100%, rgba(245,158,11,0.2) 0%, transparent 48%)',
    brandTextClass: 'text-amber-300',
    badgeClass: 'bg-amber-950/90 text-amber-200 border-amber-500/50',
    discOuterClass:
      'border-amber-300/90 bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-700 shadow-[0_0_18px_rgba(251,191,36,0.45)]',
    discInnerClass: 'border-amber-900/50 bg-amber-500/20',
    labelClass: 'bg-gradient-to-tr from-slate-950 to-amber-950 text-amber-300 border border-amber-300/70',
  },
  {
    id: 'vinyl_crystal',
    requiresKey: 'cos_vinyl_crystal',
    name: 'Cristal Cian',
    icon: '💎',
    cardBgClass: 'bg-gradient-to-br from-cyan-950/90 via-slate-950 to-sky-950/85',
    cardBorderClass: 'border-cyan-400/80 shadow-[0_0_20px_rgba(34,211,238,0.28)]',
    cornerGlow:
      'radial-gradient(circle at 100% 0%, rgba(34,211,238,0.26) 0%, transparent 48%), radial-gradient(circle at 0% 100%, rgba(56,189,248,0.22) 0%, transparent 48%)',
    brandTextClass: 'text-cyan-300',
    badgeClass: 'bg-cyan-950/90 text-cyan-200 border-cyan-500/50',
    discOuterClass:
      'border-cyan-300/90 bg-gradient-to-br from-cyan-400/50 via-sky-900/90 to-blue-950 shadow-[0_0_18px_rgba(34,211,238,0.45)]',
    discInnerClass: 'border-cyan-300/50',
    labelClass: 'bg-gradient-to-tr from-cyan-400 to-blue-600 text-slate-950',
  },
  {
    id: 'vinyl_sakura',
    requiresKey: 'cos_vinyl_sakura',
    name: 'Sakura Neón',
    icon: '🌸',
    cardBgClass: 'bg-gradient-to-br from-pink-950/90 via-slate-950 to-fuchsia-950/85',
    cardBorderClass: 'border-pink-400/80 shadow-[0_0_20px_rgba(244,114,182,0.3)]',
    cornerGlow:
      'radial-gradient(circle at 100% 0%, rgba(244,114,182,0.28) 0%, transparent 48%), radial-gradient(circle at 0% 100%, rgba(192,132,252,0.24) 0%, transparent 48%)',
    brandTextClass: 'text-pink-300',
    badgeClass: 'bg-pink-950/90 text-pink-200 border-pink-500/50',
    discOuterClass:
      'border-pink-300/90 bg-gradient-to-br from-pink-400/75 via-fuchsia-700/90 to-purple-950 shadow-[0_0_18px_rgba(244,114,182,0.45)]',
    discInnerClass: 'border-pink-200/45',
    labelClass: 'bg-gradient-to-tr from-pink-200 to-fuchsia-300 text-fuchsia-950',
  },
  {
    id: 'vinyl_holo',
    requiresKey: 'cos_vinyl_holo',
    name: 'Prisma Holo',
    icon: '🌈',
    cardBgClass: 'bg-gradient-to-br from-fuchsia-950/90 via-slate-950 to-cyan-950/90',
    cardBorderClass: 'border-pink-300/85 frame-anim-prism',
    cornerGlow:
      'radial-gradient(circle at 100% 0%, rgba(236,72,153,0.28) 0%, transparent 48%), radial-gradient(circle at 0% 100%, rgba(34,211,238,0.28) 0%, transparent 48%)',
    brandTextClass: 'text-cyan-200',
    badgeClass: 'bg-purple-950/90 text-pink-200 border-cyan-400/50',
    discOuterClass:
      'border-white/80 bg-gradient-to-tr from-pink-500 via-cyan-400 to-amber-300 shadow-[0_0_20px_rgba(236,72,153,0.5)]',
    discInnerClass: 'border-white/50 bg-slate-950/35',
    labelClass: 'bg-slate-950/90 text-white border border-white/70',
    extraDiscClass: 'vinyl-skin-holo',
  },
];

export function getVinylSkin(skinId?: string | null): VinylSkinDef {
  if (!skinId) return VINYL_SKINS[0];
  return VINYL_SKINS.find((v) => v.id === skinId) || VINYL_SKINS[0];
}

export interface ShopTitleCosmetic {
  key: string;
  name: string;
  label: string;
  icon: string;
}

export const SHOP_TITLES: ShopTitleCosmetic[] = [
  { key: 'cos_title_antro', name: 'Alma del Antro', label: '🕺 Alma del Antro', icon: '🕺' },
  { key: 'cos_title_regadera', name: 'Cantante de Regadera', label: '🎤 Cantante de Regadera', icon: '🎤' },
  { key: 'cos_title_90s', name: 'Nostálgico de los 90s', label: '📻 Nostálgico de los 90s', icon: '📻' },
  { key: 'cos_title_shazam', name: 'Shazam Humano', label: '🧠 Shazam Humano', icon: '🧠' },
  { key: 'cos_title_millonario', name: 'Millonario en SpinCoins', label: '💎 Millonario en SpinCoins', icon: '💎' },
];

export interface NameStyleDef {
  id: NameStyleId;
  requiresKey?: string;
  name: string;
  icon: string;
  className: string;
}

export const NAME_STYLES: NameStyleDef[] = [
  { id: 'default', name: 'Clásico Blanco', icon: '⚪', className: 'text-white' },
  { id: 'neon_pink', requiresKey: 'cos_name_neon_pink', name: 'Neón Cyber', icon: '💖', className: 'name-style-neon_pink' },
  { id: 'cyan_ice', requiresKey: 'cos_name_cyan_ice', name: 'Hielo Eléctrico', icon: '❄️', className: 'name-style-cyan_ice' },
  { id: 'gold_shine', requiresKey: 'cos_name_gold_shine', name: 'Oro Líquido', icon: '✨', className: 'name-style-gold_shine' },
  { id: 'fire_lava', requiresKey: 'cos_name_fire_lava', name: 'Fuego Infernal', icon: '🔥', className: 'name-style-fire_lava' },
  { id: 'matrix_glitch', requiresKey: 'cos_name_matrix_glitch', name: 'Glitch Matrix', icon: '💚', className: 'name-style-matrix_glitch' },
  { id: 'rainbow_flow', requiresKey: 'cos_name_rainbow_flow', name: 'Arcoíris Neón', icon: '🌈', className: 'name-style-rainbow_flow' },
  { id: 'supernova_mythic', requiresKey: 'cos_name_supernova_mythic', name: 'Supernova Mítico', icon: '💫', className: 'name-style-supernova_mythic' },
];

export function getNameStyleClass(styleId?: string | null): string {
  if (!styleId) return 'text-white';
  return NAME_STYLES.find((s) => s.id === styleId)?.className || 'text-white';
}

export interface ConfettiStyleDef {
  id: ConfettiStyleId;
  requiresKey?: string;
  name: string;
  icon: string;
  swatches: string[];
}

export const CONFETTI_STYLES: ConfettiStyleDef[] = [
  { id: 'default', name: 'Clásico EraSpin', icon: '🎊', swatches: ['#ec4899', '#a855f7', '#06b6d4', '#f59e0b'] },
  { id: 'neon_cyber', requiresKey: 'cos_conf_neon_cyber', name: 'Cyber Neón', icon: '⚡', swatches: ['#ff2a85', '#00f5ff', '#a855f7', '#a3e635'] },
  { id: 'gold_rain', requiresKey: 'cos_conf_gold_rain', name: 'Lluvia de Oro', icon: '🏆', swatches: ['#fef08a', '#facc15', '#f59e0b', '#ffffff'] },
  { id: 'fire_storm', requiresKey: 'cos_conf_fire_storm', name: 'Tormenta Fuego', icon: '🔥', swatches: ['#ef4444', '#f97316', '#f59e0b', '#fde047'] },
  { id: 'galaxy_stars', requiresKey: 'cos_conf_galaxy_stars', name: 'Polvo Estelar', icon: '🌌', swatches: ['#c084fc', '#818cf8', '#38bdf8', '#f8fafc'] },
  { id: 'rainbow_mega', requiresKey: 'cos_conf_rainbow_mega', name: 'Arcoíris Mega', icon: '🎉', swatches: ['#ff2a85', '#facc15', '#4ade80', '#22d3ee', '#a855f7'] },
];

export interface SfxPackDef {
  id: SfxPackCosmeticId;
  requiresKey?: string;
  name: string;
  icon: string;
  tagline: string;
}

export const SFX_PACKS: SfxPackDef[] = [
  { id: 'default', name: 'Clásico EraSpin', icon: '🎵', tagline: 'Arpegios neón originales' },
  { id: 'arcade', requiresKey: 'cos_sfx_arcade', name: '8-Bit Arcade', icon: '🕹️', tagline: 'Chiptune consola retro' },
  { id: 'synthwave', requiresKey: 'cos_sfx_synthwave', name: 'Synthwave 80s', icon: '🌆', tagline: 'Acordes analógicos 80s' },
  { id: 'airhorn', requiresKey: 'cos_sfx_airhorn', name: 'DJ Airhorn', icon: '🎺', tagline: 'Bocina DJ de fiesta' },
  { id: 'stadium', requiresKey: 'cos_sfx_stadium', name: 'Estadio', icon: '🏟️', tagline: 'Fanfarria + ovación' },
];

export interface CardSkinDef {
  id: CardSkinId;
  requiresKey?: string;
  name: string;
  icon: string;
  backCardClass: string;
  yearLabelClass: string;
  yearBadgeClass: string;
  coverBorderClass: string;
}

export const CARD_SKINS: CardSkinDef[] = [
  {
    id: 'default',
    name: 'Clásico Ámbar',
    icon: '🃏',
    backCardClass: 'border-amber-500/60 bg-gradient-to-b from-slate-900 via-slate-950 to-amber-950/30 glow-amber',
    yearLabelClass: 'text-amber-400/90',
    yearBadgeClass: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950',
    coverBorderClass: 'border-slate-700/60',
  },
  {
    id: 'card_cyber',
    requiresKey: 'cos_card_cyber',
    name: 'Neón Cyber',
    icon: '⚡',
    backCardClass: 'border-pink-400/80 bg-gradient-to-b from-fuchsia-950/80 via-slate-950 to-cyan-950/65 glow-pink',
    yearLabelClass: 'text-cyan-300',
    yearBadgeClass: 'bg-gradient-to-r from-pink-500 to-cyan-400 text-slate-950',
    coverBorderClass: 'border-pink-400/50',
  },
  {
    id: 'card_cassette',
    requiresKey: 'cos_card_cassette',
    name: 'Cassette 90s',
    icon: '📼',
    backCardClass: 'border-orange-400/80 bg-gradient-to-b from-purple-950/85 via-slate-950 to-orange-950/60 frame-anim-sunset',
    yearLabelClass: 'text-orange-300',
    yearBadgeClass: 'bg-gradient-to-r from-orange-400 via-pink-500 to-purple-500 text-white',
    coverBorderClass: 'border-orange-400/45',
  },
  {
    id: 'card_ice',
    requiresKey: 'cos_card_ice',
    name: 'Cristal Ártico',
    icon: '❄️',
    backCardClass: 'border-sky-300/85 bg-gradient-to-b from-sky-950/85 via-slate-950 to-cyan-950/70 frame-anim-ice',
    yearLabelClass: 'text-sky-200',
    yearBadgeClass: 'bg-gradient-to-r from-sky-200 to-cyan-400 text-slate-950',
    coverBorderClass: 'border-sky-300/55',
  },
  {
    id: 'card_gold_vip',
    requiresKey: 'cos_card_gold_vip',
    name: 'Oro VIP',
    icon: '👑',
    backCardClass: 'border-yellow-300/90 bg-gradient-to-b from-amber-950/90 via-slate-950 to-yellow-950/70 shadow-[0_0_22px_rgba(250,204,21,0.45)]',
    yearLabelClass: 'text-yellow-300',
    yearBadgeClass: 'bg-gradient-to-r from-yellow-200 via-amber-400 to-yellow-500 text-slate-950',
    coverBorderClass: 'border-yellow-400/70',
  },
];

export function getCardSkin(skinId?: string | null): CardSkinDef {
  if (!skinId) return CARD_SKINS[0];
  return CARD_SKINS.find((c) => c.id === skinId) || CARD_SKINS[0];
}

export function getLobbyFrame(frameId?: string | null): LobbyFrameDef {
  if (!frameId) return LOBBY_FRAMES[LOBBY_FRAMES.length - 1];
  return LOBBY_FRAMES.find((f) => f.id === frameId) || LOBBY_FRAMES[LOBBY_FRAMES.length - 1];
}

export function getAvatarEffectClass(effect?: string | null): string {
  if (!effect) return '';
  if (effect === 'spin') return 'cosmetic-avatar-spin';
  if (effect === 'float') return 'cosmetic-avatar-float';
  if (effect === 'pulse_glow') return 'cosmetic-avatar-pulse_glow';
  if (effect === 'beat') return 'cosmetic-avatar-beat';
  if (effect === 'glitch_neon') return 'cosmetic-avatar-glitch_neon';
  if (effect === 'alien_hover') return 'cosmetic-avatar-alien_hover';
  return '';
}

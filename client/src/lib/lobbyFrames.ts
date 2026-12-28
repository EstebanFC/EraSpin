export type LobbyFrameId =
  | 'alpha_neon'
  | 'beta_pulse'
  | 'gold_vip'
  | 'cyber_pink'
  | 'electric_volt'
  | 'fire_aura'
  | 'galaxy_pulse'
  | 'prism_rgb'
  | 'none';

export type AvatarEffectId = 'spin' | 'float' | 'pulse_glow' | 'beat' | null;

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
    description: 'Pulso eléctrico azul-cian animado (Tienda de SpinCoins).',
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
    description: 'Resplandor ardiente animado (Tienda de SpinCoins).',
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
    description: 'Degradado estelar cósmico animado (Tienda de SpinCoins).',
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
    description: 'Borde arcoíris neón animado legendario (Tienda de SpinCoins).',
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
}

export const ANIMATED_AVATAR_COSMETICS: AnimatedAvatarCosmetic[] = [
  { key: 'cos_avatar_vinyl', char: '💿', name: 'Vinilo Giratorio', effect: 'spin' },
  { key: 'cos_avatar_fire', char: '🔥', name: 'Llama Neón', effect: 'pulse_glow' },
  { key: 'cos_avatar_crown', char: '👑', name: 'Corona Flotante', effect: 'float' },
  { key: 'cos_avatar_alien', char: '👾', name: 'DJ Alienígena', effect: 'beat' },
  { key: 'cos_avatar_rocket', char: '🚀', name: 'Cohete Espacial', effect: 'float' },
  { key: 'cos_avatar_star', char: '🌟', name: 'Superestrella', effect: 'pulse_glow' },
  { key: 'cos_avatar_skull', char: '💀', name: 'Calavera Rockera', effect: 'beat' },
  { key: 'cos_avatar_cat', char: '🐱', name: 'Gato DJ', effect: 'beat' },
];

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
  return '';
}

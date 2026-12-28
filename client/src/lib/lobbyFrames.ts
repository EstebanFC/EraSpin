export type LobbyFrameId = 'alpha_neon' | 'beta_pulse' | 'gold_vip' | 'cyber_pink' | 'none';

export interface LobbyFrameDef {
  id: LobbyFrameId;
  name: string;
  badgeText: string | null;
  badgeClass: string;
  cardClass: string;
  chipClass: string;
  avatarRingClass: string;
  requiresKey?: string;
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

export function getLobbyFrame(frameId?: string | null): LobbyFrameDef {
  if (!frameId) return LOBBY_FRAMES[LOBBY_FRAMES.length - 1];
  return LOBBY_FRAMES.find((f) => f.id === frameId) || LOBBY_FRAMES[LOBBY_FRAMES.length - 1];
}

import React from 'react';
import { Heart, Trophy, Bomb, Swords, ShieldAlert, Sparkles, EyeOff, Check } from 'lucide-react';
import { RumbleVariant } from '../types';

export interface RumbleModeInfo {
  id: RumbleVariant;
  name: string;
  shortLabel: string;
  tagline: string;
  icon: any;
  color: string;
  borderActive: string;
  badge: string;
}

export const RUMBLE_MODES: RumbleModeInfo[] = [
  {
    id: 'survival',
    name: 'Supervivencia',
    shortLabel: '❤️ Supervivencia',
    tagline: '3 vidas • Gana el último en pie',
    icon: Heart,
    color: 'from-pink-500 to-rose-600',
    borderActive: 'border-pink-500 bg-pink-950/40 glow-pink',
    badge: 'Clásico',
  },
  {
    id: 'race',
    name: 'Carrera',
    shortLabel: '🏆 Carrera (10 Cartas)',
    tagline: 'Primero en llegar a 10 cartas gana',
    icon: Trophy,
    color: 'from-cyan-500 to-blue-600',
    borderActive: 'border-cyan-500 bg-cyan-950/40 glow-cyan',
    badge: 'Clásico',
  },
  {
    id: 'bomb',
    name: 'Bomba de Tiempo',
    shortLabel: '💣 Bomba (10s)',
    tagline: '¡Solo 10s! Si fallas o expira, explota',
    icon: Bomb,
    color: 'from-amber-500 via-orange-600 to-red-600',
    borderActive: 'border-red-500 bg-red-950/40 glow-pink',
    badge: 'Speedrun 10s',
  },
  {
    id: 'steal',
    name: 'Robo de Épocas',
    shortLabel: '⚔️ Robo de Épocas',
    tagline: 'Roba discos rivales • Escudos con 🎸',
    icon: Swords,
    color: 'from-cyan-400 to-indigo-600',
    borderActive: 'border-cyan-400 bg-cyan-950/40 glow-cyan',
    badge: 'Duelos',
  },
  {
    id: 'cursed_decade',
    name: 'Década Prohibida',
    shortLabel: '🎯 Década Prohibida',
    tagline: '¡Pulsa 🚨 Sabotaje si cae la década maldita!',
    icon: ShieldAlert,
    color: 'from-purple-600 to-rose-600',
    borderActive: 'border-rose-500 bg-rose-950/40 glow-purple',
    badge: 'Trampa',
  },
  {
    id: 'coop_partners',
    name: 'Pistas Cómplices',
    shortLabel: '🎪 Pistas Cómplices',
    tagline: 'Equipos de 2 (hasta 8 parejas / 16 jug.)',
    icon: Sparkles,
    color: 'from-emerald-500 to-teal-600',
    borderActive: 'border-emerald-500 bg-emerald-950/40 glow-cyan',
    badge: 'Parejas',
  },
  {
    id: 'quantum_jump',
    name: 'Salto Cuántico',
    shortLabel: '⏳ Salto Cuántico',
    tagline: 'Años ocultos (???) • Ilumina con 1 🎷',
    icon: EyeOff,
    color: 'from-violet-600 via-indigo-600 to-cyan-500',
    borderActive: 'border-indigo-400 bg-indigo-950/40 glow-cyan',
    badge: 'Extremo',
  },
];

export function getRumbleModeMeta(variant?: RumbleVariant): RumbleModeInfo {
  return RUMBLE_MODES.find((m) => m.id === variant) || RUMBLE_MODES[0];
}

interface RumbleModeSelectorProps {
  selectedVariant: RumbleVariant;
  onSelectVariant: (variant: RumbleVariant) => void;
  tvMode?: boolean;
}

export const RumbleModeSelector: React.FC<RumbleModeSelectorProps> = ({
  selectedVariant,
  onSelectVariant,
  tvMode = false,
}) => {
  return (
    <div className={`grid gap-2 ${tvMode ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3' : 'grid-cols-2'}`}>
      {RUMBLE_MODES.map((mode) => {
        const isSelected = selectedVariant === mode.id;
        const Icon = mode.icon;

        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onSelectVariant(mode.id)}
            className={`relative rounded-2xl ${tvMode ? 'p-2' : 'p-2.5'} text-left border transition-all flex flex-col justify-between focus:outline-none focus:ring-4 focus:ring-pink-400 focus:scale-[1.03] ${
              isSelected
                ? `${mode.borderActive} ring-1 ring-white/20`
                : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1 mb-1">
              <div
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-gradient-to-tr ${mode.color} flex items-center justify-center text-white shadow-md shrink-0`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-slate-900/90 text-slate-300 border border-slate-700/80 truncate">
                {mode.badge}
              </span>
              {isSelected && (
                <div className="w-4 h-4 rounded-full bg-pink-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
              )}
            </div>

            <div>
              <h4 className="font-bold text-xs text-slate-100 leading-tight">{mode.name}</h4>
              <p className="text-[9px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
                {mode.tagline}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

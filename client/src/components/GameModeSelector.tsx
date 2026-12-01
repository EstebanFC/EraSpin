import React from 'react';
import { motion } from 'framer-motion';
import { Bomb, Swords, ShieldAlert, Sparkles, EyeOff, Disc3, Check } from 'lucide-react';
import { PartyGameMode } from '../types';

export interface GameModeInfo {
  id: PartyGameMode;
  name: string;
  tagline: string;
  description: string;
  icon: any;
  color: string;
  glow: string;
  badge: string;
}

export const GAME_MODES: GameModeInfo[] = [
  {
    id: 'classic',
    name: 'Modo Clásico',
    tagline: 'Línea de tiempo cronológica',
    description: 'La experiencia original de EraSpin. Escucha 30s de música, ubica en orden y gana cartas.',
    icon: Disc3,
    color: 'from-pink-500 to-purple-600',
    glow: 'glow-pink',
    badge: 'Tradicional',
  },
  {
    id: 'bomb',
    name: 'Bomba de Tiempo',
    tagline: 'Speedrun de 10 segundos • 3 Vidas',
    description: '¡Solo tienes 10 segundos! Si te equivocas o se acaba el tiempo, la bomba explota y pierdes 1 vida.',
    icon: Bomb,
    color: 'from-amber-500 via-rose-600 to-red-600',
    glow: 'glow-pink',
    badge: '¡Adrenalina Pura!',
  },
  {
    id: 'steal',
    name: 'Robo de Épocas',
    tagline: 'Duelos y robo de cartas rivales',
    description: 'Adivina la trivia o acumula instrumentos para retar a tus amigos y robarles discos de su colección.',
    icon: Swords,
    color: 'from-cyan-500 to-blue-600',
    glow: 'glow-cyan',
    badge: 'Picardía y Duelos',
  },
  {
    id: 'cursed_decade',
    name: 'La Década Prohibida',
    tagline: 'Ruleta de décadas malditas y sabotaje',
    description: 'Cada ronda hay una década maldita. Si la canción es de esa época, ¡no la coloques, pulsa SABOTAJE!',
    icon: ShieldAlert,
    color: 'from-purple-600 to-rose-600',
    glow: 'glow-purple',
    badge: 'Cuidado con la Trampa',
  },
  {
    id: 'coop_partners',
    name: 'Pistas Cómplices',
    tagline: 'Juego por parejas (Oyente y Estratega)',
    description: 'Uno escucha y da pistas o tararea; su compañero, sin oír la música, decide dónde ubicar la carta.',
    icon: Sparkles,
    color: 'from-emerald-500 to-teal-600',
    glow: 'glow-cyan',
    badge: 'Trabajo en Equipo',
  },
  {
    id: 'quantum_jump',
    name: 'El Salto Cuántico',
    tagline: 'Años ocultos (Modo Extremo)',
    description: 'Los años de todas las cartas están ocultos (???). Dependes de las portadas y de tu memoria relativa pura.',
    icon: EyeOff,
    color: 'from-violet-600 via-indigo-600 to-cyan-500',
    glow: 'glow-cyan',
    badge: 'Para Melómanos Pro',
  },
];

interface GameModeSelectorProps {
  selectedMode: PartyGameMode;
  onSelectMode: (mode: PartyGameMode) => void;
  compact?: boolean;
}

export const GameModeSelector: React.FC<GameModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  compact = false,
}) => {
  return (
    <div className="w-full flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-bold text-slate-300">Modo de Juego</span>
        <span className="text-[10px] font-bold text-pink-400 font-mono uppercase tracking-wider">
          {GAME_MODES.find((m) => m.id === selectedMode)?.name}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {GAME_MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          const Icon = mode.icon;

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              className={`relative rounded-2xl p-2.5 flex flex-col items-start justify-between text-left transition-all border ${
                isSelected
                  ? `bg-slate-900 border-pink-500 ${mode.glow} ring-2 ring-pink-500/60 scale-[1.02]`
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="w-full flex items-center justify-between mb-1.5">
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center bg-gradient-to-tr ${mode.color} text-white shadow-md`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                {isSelected && (
                  <div className="w-4 h-4 rounded-full bg-pink-500 text-white flex items-center justify-center text-[10px] font-bold shadow-sm">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-100 leading-tight">
                  {mode.name}
                </h4>
                <p className="text-[9px] text-slate-400 mt-0.5 line-clamp-1 font-medium">
                  {mode.tagline}
                </p>
              </div>

              {!compact && (
                <span className="mt-2 text-[8px] px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-semibold tracking-tight">
                  {mode.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

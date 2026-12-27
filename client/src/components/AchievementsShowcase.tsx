import React from 'react';
import { Award, Lock, Check, Sparkles } from 'lucide-react';
import { UserProfile } from '../types';

interface AchievementDef {
  id: string;
  icon: string;
  title: string;
  titleLabel: string;
  desc: string;
  special?: boolean;
  unlocked: (u: UserProfile) => boolean;
  progress: (u: UserProfile) => string;
}

const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'alpha_founder',
    icon: '🧪',
    title: 'Fundador Alpha',
    titleLabel: '🧪 Fundador Alpha',
    desc: 'Jugó en la etapa Alpha exclusiva',
    special: true,
    unlocked: (u) => u.isAlphaFounder !== false,
    progress: () => 'Exclusivo',
  },
  {
    id: 'first_match',
    icon: '🎵',
    title: 'Primer Vinilo',
    titleLabel: '🎵 Primer Vinilo',
    desc: 'Juega tu primera partida',
    unlocked: (u) => u.gamesPlayed >= 1,
    progress: (u) => `${Math.min(1, u.gamesPlayed)}/1`,
  },
  {
    id: 'first_win',
    icon: '🏆',
    title: 'Primera Victoria',
    titleLabel: '🏆 Campeón',
    desc: 'Gana 1 partida multijugador',
    unlocked: (u) => u.gamesWon >= 1,
    progress: (u) => `${Math.min(1, u.gamesWon)}/1`,
  },
  {
    id: 'streak_3',
    icon: '🔥',
    title: 'Racha Encendida',
    titleLabel: '🔥 Racha Encendida',
    desc: 'Alcanza una racha de 3 victorias',
    unlocked: (u) => u.bestStreak >= 3,
    progress: (u) => `${Math.min(3, u.bestStreak)}/3`,
  },
  {
    id: 'streak_7',
    icon: '⚡',
    title: 'Imparable',
    titleLabel: '⚡ Imparable',
    desc: 'Alcanza una racha de 7 victorias',
    unlocked: (u) => u.bestStreak >= 7,
    progress: (u) => `${Math.min(7, u.bestStreak)}/7`,
  },
  {
    id: 'wins_10',
    icon: '👑',
    title: 'Rey de la Fiesta',
    titleLabel: '👑 Rey de la Fiesta',
    desc: 'Acumula 10 victorias',
    unlocked: (u) => u.gamesWon >= 10,
    progress: (u) => `${Math.min(10, u.gamesWon)}/10`,
  },
  {
    id: 'level_5',
    icon: '🎧',
    title: 'DJ Residente',
    titleLabel: '🎧 DJ Residente',
    desc: 'Sube al Nivel 5',
    unlocked: (u) => u.level >= 5,
    progress: (u) => `Nv.${Math.min(5, u.level)}/5`,
  },
  {
    id: 'solo_8',
    icon: '♾️',
    title: 'Maestro Solitario',
    titleLabel: '♾️ Maestro Solitario',
    desc: 'Logra 8+ cartas en Modo Solitario',
    unlocked: (u) => (u.soloBestScore || 0) >= 8,
    progress: (u) => `${Math.min(8, u.soloBestScore || 0)}/8`,
  },
];

export const AchievementsShowcase: React.FC<{
  user: UserProfile;
  onEquipTitle?: (title: string | null) => void;
  savingTitle?: boolean;
}> = ({ user, onEquipTitle, savingTitle = false }) => {
  const unlockedCount = ACHIEVEMENTS.filter((a) => a.unlocked(user)).length;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            Logros y Títulos Equipables
          </h2>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Toca cualquier logro desbloqueado para lucirlo en salas y Smart TV
          </p>
        </div>
        <span className="text-[11px] font-mono font-bold text-slate-400 bg-slate-950 border border-slate-800 px-2.5 py-0.5 rounded-full shrink-0">
          {unlockedCount} / {ACHIEVEMENTS.length}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ACHIEVEMENTS.map((ach) => {
          const isUnlocked = ach.unlocked(user);
          const isEquipped = isUnlocked && user.equippedTitle === ach.titleLabel;
          return (
            <button
              key={ach.id}
              type="button"
              disabled={!isUnlocked || savingTitle || !onEquipTitle}
              onClick={() => {
                if (!isUnlocked || !onEquipTitle) return;
                onEquipTitle(isEquipped ? null : ach.titleLabel);
              }}
              className={`rounded-2xl p-2.5 border flex flex-col items-center text-center gap-1 transition ${
                isEquipped
                  ? 'bg-gradient-to-b from-purple-600/35 to-pink-600/20 border-pink-400 shadow-lg ring-1 ring-pink-400/50'
                  : isUnlocked
                    ? ach.special
                      ? 'bg-gradient-to-b from-emerald-500/20 to-slate-950/90 border-emerald-400/55 hover:border-emerald-300 shadow-md'
                      : 'bg-gradient-to-b from-amber-500/15 to-slate-950/90 border-amber-400/45 hover:border-amber-300 shadow-md'
                    : 'bg-slate-950/50 border-slate-800/80 opacity-65 cursor-default'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${
                  isEquipped
                    ? 'bg-pink-500/30'
                    : isUnlocked
                      ? ach.special
                        ? 'bg-emerald-500/20'
                        : 'bg-amber-500/20'
                      : 'bg-slate-900 grayscale'
                }`}
              >
                {isUnlocked ? ach.icon : <Lock className="w-4 h-4 text-slate-600" />}
              </div>
              <div className="text-[11px] font-black text-white leading-tight flex items-center gap-0.5">
                {ach.special && isUnlocked && <Sparkles className="w-2.5 h-2.5 text-emerald-300 shrink-0" />}
                <span>{ach.title}</span>
              </div>
              <div className="text-[9px] text-slate-400 leading-snug">{ach.desc}</div>
              <span
                className={`mt-0.5 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
                  isEquipped
                    ? 'bg-pink-500 text-white'
                    : isUnlocked
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-900 text-slate-500'
                }`}
              >
                {isEquipped ? (
                  <>
                    <Check className="w-2.5 h-2.5" /> Equipado
                  </>
                ) : isUnlocked ? (
                  'Equipar título'
                ) : (
                  ach.progress(user)
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

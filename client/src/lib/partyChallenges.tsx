import React from 'react';
import { PartyPopper, Flame } from 'lucide-react';
import { PartyChallengeMode } from '../types';

const FAMILY_CHALLENGES = [
  '🎤 Canta el coro (o tararea) 5 segundos sin pena',
  '💃 Haz 5 segundos del paso de baile de esa época',
  '🎸 Haz air-guitar o batería imaginaria con estilo',
  '👏 Dale una porra épica al jugador de tu derecha',
  '🗣️ Recomienda una canción buenísima de esa misma década',
  '🤫 Regla loca: no puedes decir "sí" ni "no" en el siguiente turno',
  '🕺 Imita por 3 segundos al artista o banda de esta rola',
  '🎙️ Di cuál era tu edad (o dónde estabas) cuando salió esta canción',
  '🙌 Choca los cinco con todos los que acertaron esta ronda',
  '🎬 Actúa el título de la canción sin hablar durante 5 segundos',
];

const PARTY_CHALLENGES = [
  '🍻 Toma 1 trago (o sorbo) por fallar el año',
  '🥂 Toma 2 tragos… o canta el coro a capella para salvarte',
  '🎯 El jugador de tu derecha elige si tomas 1 trago o haces reto',
  '🔥 Verdad incómoda elegida por la mesa o 2 tragos',
  '⚡ Toma 1 trago usando tu mano no dominante',
  '👑 Quien vaya ganando inventa tu reto (o tomas 2 tragos)',
  '🎤 Canta un pedacito del coro; si la mesa aplaude te salvas, si no, 1 trago',
  '🍻 Brinda con el jugador de tu izquierda y ambos toman 1 trago',
  '🎲 El último lugar de la tabla te elige un castigo suave o 1 trago',
  '🪩 Haz un paso prohibido 5 segundos o toma 2 tragos',
];

export function pickPartyChallenge(mode: PartyChallengeMode | undefined, seed: number): string | null {
  if (!mode || mode === 'off') return null;
  const list = mode === 'party' ? PARTY_CHALLENGES : FAMILY_CHALLENGES;
  const idx = Math.abs(Math.floor(seed)) % list.length;
  return list[idx];
}

export const PartyChallengeSelector: React.FC<{
  value: PartyChallengeMode;
  onChange: (next: PartyChallengeMode) => void;
}> = ({ value, onChange }) => {
  const options: Array<{ id: PartyChallengeMode; label: string; sub: string }> = [
    { id: 'off', label: 'Sin retos', sub: 'Juego clásico' },
    { id: 'family', label: '🎉 Familiar', sub: 'Retos sanos' },
    { id: 'party', label: '🍻 Fiesta +18', sub: 'Tragos y retos' },
  ];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
          <PartyPopper className="w-3.5 h-3.5 text-amber-400" />
          Retos al Fallar (Opcional)
        </span>
        <span className="text-[10px] text-slate-400">Para prender la reunión</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`rounded-xl px-2 py-2 border text-center transition ${
                active
                  ? opt.id === 'party'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : opt.id === 'family'
                      ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                      : 'bg-slate-800 border-slate-500 text-white'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <div className="text-[11px] font-black leading-tight">{opt.label}</div>
              <div className="text-[9px] opacity-75 mt-0.5">{opt.sub}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const PartyChallengeBanner: React.FC<{
  mode?: PartyChallengeMode;
  seed: number;
  playerName?: string;
}> = ({ mode, seed, playerName }) => {
  const text = pickPartyChallenge(mode, seed);
  if (!text) return null;

  const isParty = mode === 'party';

  return (
    <div
      className={`w-full rounded-2xl px-3.5 py-2.5 border flex items-start gap-2.5 text-left shadow-lg ${
        isParty
          ? 'bg-gradient-to-r from-amber-950/85 via-rose-950/70 to-amber-950/85 border-amber-400/60 text-amber-100'
          : 'bg-gradient-to-r from-pink-950/80 via-purple-950/70 to-pink-950/80 border-pink-400/50 text-pink-100'
      }`}
    >
      <Flame className={`w-4 h-4 shrink-0 mt-0.5 ${isParty ? 'text-amber-400' : 'text-pink-400'}`} />
      <div className="min-w-0">
        <div className="text-[10px] font-black uppercase tracking-wider opacity-85">
          {isParty ? 'Reto de Fiesta (+18)' : 'Reto Familiar'}
          {playerName ? ` • ${playerName}` : ''}
        </div>
        <div className="text-xs font-bold leading-snug mt-0.5">{text}</div>
      </div>
    </div>
  );
};

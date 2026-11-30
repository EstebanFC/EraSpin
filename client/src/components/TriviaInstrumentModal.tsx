import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles, Music2, Wand2, Lightbulb, Check, AlertCircle, X } from 'lucide-react';
import { isFuzzyMatch } from '../lib/stringSimilarity';
import { Song, TimelineCard } from '../types';

const INSTRUMENT_ICONS = ['🎸', '🥁', '🎷', '🎹', '🎺', '🪕', '🎤'];

interface TriviaInstrumentModalProps {
  currentSong: Song | null;
  instruments: string[];
  onAddInstrument: (instrument: string) => void;
  onUseClue: () => void;
  onUseWildcard: () => void;
  disabled?: boolean;
}

export const TriviaInstrumentModal: React.FC<TriviaInstrumentModalProps> = ({
  currentSong,
  instruments,
  onAddInstrument,
  onUseClue,
  onUseWildcard,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [guessTitle, setGuessTitle] = useState('');
  const [guessArtist, setGuessArtist] = useState('');
  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
    similarityTitle?: number;
    similarityArtist?: number;
  } | null>(null);

  const [hasGuessedThisSong, setHasGuessedThisSong] = useState(false);
  const [activeHint, setActiveHint] = useState<string | null>(null);

  const canUsePerk = instruments.length >= 3;

  // Check trivia guess
  const handleCheckTrivia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSong || hasGuessedThisSong) return;

    let titleMatch = false;
    let artistMatch = false;
    let simTitle = 0;
    let simArtist = 0;

    if (guessTitle.trim()) {
      const res = isFuzzyMatch(guessTitle, currentSong.title, 0.8);
      titleMatch = res.isMatch;
      simTitle = res.similarity;
    }

    if (guessArtist.trim()) {
      const res = isFuzzyMatch(guessArtist, currentSong.artist, 0.8);
      artistMatch = res.isMatch;
      simArtist = res.similarity;
    }

    if (titleMatch || artistMatch) {
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
      const nextInstrument = INSTRUMENT_ICONS[Math.floor(Math.random() * INSTRUMENT_ICONS.length)];
      onAddInstrument(nextInstrument);
      setHasGuessedThisSong(true);

      const matchedWhat = titleMatch && artistMatch
        ? '¡Título y Artista correctos!'
        : titleMatch
        ? `¡Título correcto! (${simTitle}% coincidencia)`
        : `¡Artista correcto! (${simArtist}% coincidencia)`;

      setFeedback({
        success: true,
        message: `${matchedWhat} Ganaste un ${nextInstrument}`,
        similarityTitle: simTitle,
        similarityArtist: simArtist,
      });
    } else {
      const bestSim = Math.max(simTitle, simArtist);
      setFeedback({
        success: false,
        message: bestSim > 50
          ? `¡Cerca! ${bestSim}% de similitud (se requiere 80%). Intenta de nuevo.`
          : 'No coincide. Revisa la ortografía o intenta con otro artista.',
        similarityTitle: simTitle,
        similarityArtist: simArtist,
      });
    }
  };

  // Generate random clue
  const handleRequestHint = () => {
    if (!canUsePerk || !currentSong) return;
    onUseClue();

    const year = currentSong.release_year;
    const decade = Math.floor(year / 10) * 10;
    const hints = [
      `Década: Esta canción fue lanzada en los años ${decade}s (entre ${decade} y ${decade + 9}).`,
      `El año de lanzamiento es ${year % 2 === 0 ? 'un número PAR' : 'un número IMPAR'}.`,
      `El nombre del artista empieza con la letra "${currentSong.artist.charAt(0).toUpperCase()}".`,
      `Rango temporal: Salió entre ${year - 3} y ${year + 3}.`,
    ];

    const chosenHint = hints[Math.floor(Math.random() * hints.length)];
    setActiveHint(chosenHint);
  };

  return (
    <div className="w-full">
      {/* Instrument Belt Header */}
      <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl px-3 py-2 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Instrumentos:
          </span>
          <div className="flex items-center gap-1">
            {instruments.length === 0 ? (
              <span className="text-[11px] text-slate-500 italic">0/3</span>
            ) : (
              instruments.map((inst, idx) => (
                <span key={idx} className="text-sm animate-bounce" style={{ animationDelay: `${idx * 150}ms` }}>
                  {inst}
                </span>
              ))
            )}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">({instruments.length}/3)</span>
        </div>

        {/* Trivia Button */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/40 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30 transition-all flex items-center gap-1"
        >
          <Music2 className="w-3 h-3" />
          {isOpen ? 'Cerrar Trivia' : '¿Te la sabes? (+1 🎸)'}
        </button>
      </div>

      {/* Clue Banner if active */}
      <AnimatePresence>
        {activeHint && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full mt-1.5 bg-indigo-950/90 border border-indigo-500/60 p-2.5 rounded-xl flex items-start justify-between text-xs text-indigo-200 shadow-lg glow-cyan"
          >
            <div className="flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
              <span>{activeHint}</span>
            </div>
            <button
              onClick={() => setActiveHint(null)}
              className="text-indigo-400 hover:text-white ml-2"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3-Instrument Perks Bar */}
      {canUsePerk && (
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full mt-1.5 bg-gradient-to-r from-amber-950/60 to-purple-950/60 border border-amber-500/60 rounded-xl p-2 flex items-center justify-between shadow-xl glow-amber"
        >
          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            ¡3 Instrumentos listos!
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRequestHint}
              disabled={disabled}
              className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-500/50 text-[10px] font-bold text-amber-300 hover:bg-amber-500/30 flex items-center gap-1"
              title="Obtener una pista sobre la década o año"
            >
              <Lightbulb className="w-3 h-3" />
              Pedir Pista
            </button>

            <button
              type="button"
              onClick={onUseWildcard}
              disabled={disabled}
              className="px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-[10px] font-black text-slate-950 shadow-md glow-amber active:scale-95 flex items-center gap-1"
              title="Llevarte la carta automáticamente a tu timeline"
            >
              <Wand2 className="w-3 h-3 text-slate-950" />
              Comodín (Ganar Carta)
            </button>
          </div>
        </motion.div>
      )}

      {/* Trivia Input Modal / Accordion */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="w-full overflow-hidden mt-1.5"
          >
            <div className="bg-slate-900/95 border border-amber-500/40 rounded-2xl p-3 shadow-xl flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5" />
                  Adivina Título o Artista (Tolerancia 80%)
                </span>
                <span className="text-[10px] text-slate-400">+1 Instrumento</span>
              </div>

              {feedback && (
                <div
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    feedback.success
                      ? 'bg-emerald-950/80 border border-emerald-500 text-emerald-300'
                      : 'bg-rose-950/80 border border-rose-500 text-rose-300'
                  }`}
                >
                  {feedback.success ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{feedback.message}</span>
                </div>
              )}

              <form onSubmit={handleCheckTrivia} className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    disabled={hasGuessedThisSong}
                    placeholder="Título de la canción..."
                    value={guessTitle}
                    onChange={(e) => setGuessTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    disabled={hasGuessedThisSong}
                    placeholder="Nombre del artista..."
                    value={guessArtist}
                    onChange={(e) => setGuessArtist(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={hasGuessedThisSong || (!guessTitle.trim() && !guessArtist.trim())}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-amber-500/20 border border-amber-500/60 text-amber-300 hover:bg-amber-500/30 active:scale-98 transition-all disabled:opacity-40"
                >
                  {hasGuessedThisSong ? '¡Ya reclamaste instrumento para esta canción!' : 'Comprobar (+1 Instrumento)'}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

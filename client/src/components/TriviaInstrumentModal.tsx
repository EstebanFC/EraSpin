import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles, Music2, Wand2, Lightbulb, Check, AlertCircle, User, Disc, Trophy } from 'lucide-react';
import { isFuzzyMatch } from '../lib/stringSimilarity';
import { Song } from '../types';

const INSTRUMENT_ICONS = ['🎸', '🥁', '🎷', '🎹', '🎺', '🪕', '🎤'];

interface TriviaInstrumentModalProps {
  currentSong: Song | null;
  instruments: string[];
  onAddInstrument: (instrument: string, matchedType: 'title' | 'artist', text: string) => void;
  onUseClue: () => void;
  onUseWildcard: () => void;
  disabled?: boolean;
  alwaysOpen?: boolean;
}

export const TriviaInstrumentModal: React.FC<TriviaInstrumentModalProps> = ({
  currentSong,
  instruments,
  onAddInstrument,
  onUseClue,
  onUseWildcard,
  disabled = false,
  alwaysOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(alwaysOpen);
  const [guessTitle, setGuessTitle] = useState('');
  const [guessArtist, setGuessArtist] = useState('');

  // Track individual guess state for the current song
  const [hasGuessedTitle, setHasGuessedTitle] = useState(false);
  const [hasGuessedArtist, setHasGuessedArtist] = useState(false);

  const [feedback, setFeedback] = useState<{
    success: boolean;
    type: 'title' | 'artist';
    message: string;
  } | null>(null);

  const [activeHint, setActiveHint] = useState<string | null>(null);

  // Reset trivia fields whenever song changes
  useEffect(() => {
    setGuessTitle('');
    setGuessArtist('');
    setHasGuessedTitle(false);
    setHasGuessedArtist(false);
    setFeedback(null);
    setActiveHint(null);
  }, [currentSong?.id]);

  const canUsePerk = instruments.length >= 3;

  // Check Title individually (95% threshold)
  const handleCheckTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSong || disabled || hasGuessedTitle || !guessTitle.trim()) return;

    const res = isFuzzyMatch(guessTitle, currentSong.title, 0.95);
    if (res.isMatch) {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      const nextInstrument = INSTRUMENT_ICONS[Math.floor(Math.random() * INSTRUMENT_ICONS.length)];
      setHasGuessedTitle(true);
      onAddInstrument(nextInstrument, 'title', currentSong.title);
      setFeedback({
        success: true,
        type: 'title',
        message: `¡Excelente! Adivinaste la canción "${currentSong.title}" (${res.similarity}%). Ganaste un ${nextInstrument}`,
      });
    } else {
      setFeedback({
        success: false,
        type: 'title',
        message: res.similarity > 50
          ? `Casi (${res.similarity}%). Se requiere al menos 95% individual.`
          : `No coincide (${res.similarity}%). Revisa la ortografía.`,
      });
    }
  };

  // Check Artist individually (95% threshold)
  const handleCheckArtist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSong || disabled || hasGuessedArtist || !guessArtist.trim()) return;

    const res = isFuzzyMatch(guessArtist, currentSong.artist, 0.95);
    if (res.isMatch) {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      const nextInstrument = INSTRUMENT_ICONS[Math.floor(Math.random() * INSTRUMENT_ICONS.length)];
      setHasGuessedArtist(true);
      onAddInstrument(nextInstrument, 'artist', currentSong.artist);
      setFeedback({
        success: true,
        type: 'artist',
        message: `¡Brillante! Adivinaste el artista "${currentSong.artist}" (${res.similarity}%). Ganaste un ${nextInstrument}`,
      });
    } else {
      setFeedback({
        success: false,
        type: 'artist',
        message: res.similarity > 50
          ? `Casi (${res.similarity}%). Se requiere al menos 95% individual.`
          : `No coincide (${res.similarity}%). Revisa la ortografía.`,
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
      <div className="w-full bg-slate-900/90 border border-slate-800/90 rounded-2xl px-3.5 py-2.5 flex items-center justify-between shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-slate-200">
            Instrumentos:
          </span>
          <div className="flex items-center gap-1 min-h-[22px]">
            {instruments.length === 0 ? (
              <span className="text-[11px] text-slate-500 italic">0/3</span>
            ) : (
              instruments.map((inst, idx) => (
                <span
                  key={idx}
                  className="text-base animate-bounce"
                  style={{ animationDelay: `${idx * 120}ms` }}
                >
                  {inst}
                </span>
              ))
            )}
          </div>
          <span className="text-[10px] text-amber-400/80 font-mono font-bold">({instruments.length}/3)</span>
        </div>

        {/* Trivia Button */}
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all flex items-center gap-1.5 ${
            disabled
              ? 'bg-slate-800/40 border-slate-700/40 text-slate-500 cursor-not-allowed'
              : isOpen
              ? 'bg-amber-500/30 border-amber-400 text-amber-200'
              : 'bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30 active:scale-95'
          }`}
        >
          <Music2 className="w-3.5 h-3.5 text-amber-400" />
          {disabled ? '🔒 Trivia Cerrada' : isOpen ? 'Ocultar Trivia' : '¿Te la sabes? (+1 🎸)'}
        </button>
      </div>

      {/* Clue Banner if active */}
      <AnimatePresence>
        {activeHint && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full mt-2 bg-indigo-950/90 border border-indigo-500/60 p-2.5 rounded-xl flex items-start justify-between text-xs text-indigo-200 shadow-lg glow-cyan"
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
      {canUsePerk && !disabled && (
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full mt-2 bg-gradient-to-r from-amber-950/70 via-purple-950/70 to-slate-900/90 border border-amber-500/60 rounded-xl p-2.5 flex items-center justify-between shadow-xl glow-amber"
        >
          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            ¡3 Instrumentos Listos!
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRequestHint}
              disabled={disabled}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/50 text-[10px] font-bold text-amber-300 hover:bg-amber-500/30 flex items-center gap-1 transition-all"
              title="Obtener una pista sobre la década o año"
            >
              <Lightbulb className="w-3 h-3" />
              Pedir Pista
            </button>

            <button
              type="button"
              onClick={onUseWildcard}
              disabled={disabled}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-[10px] font-black text-slate-950 shadow-md glow-amber active:scale-95 flex items-center gap-1 transition-all"
              title="Llevarte la carta automáticamente a tu timeline"
            >
              <Wand2 className="w-3 h-3 text-slate-950" />
              Usar Comodín
            </button>
          </div>
        </motion.div>
      )}

      {/* Trivia Input Modal / Accordion */}
      <AnimatePresence>
        {isOpen && !disabled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="w-full overflow-hidden mt-2"
          >
            <div className="bg-slate-900/95 border border-amber-500/40 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Music2 className="w-4 h-4" />
                  Adivina Canción o Artista (95% individual)
                </div>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-mono">
                  +1 🎸 por cada acierto
                </span>
              </div>

              {/* Real-time Feedback Banner */}
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    feedback.success
                      ? 'bg-emerald-950/80 border border-emerald-500 text-emerald-200'
                      : 'bg-rose-950/80 border border-rose-500/80 text-rose-200'
                  }`}
                >
                  {feedback.success ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </motion.div>
              )}

              {/* Form 1: Canción (Title) */}
              <form onSubmit={handleCheckTitle} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span className="flex items-center gap-1">
                    <Disc className="w-3.5 h-3.5 text-cyan-400" />
                    Nombre de la Canción
                  </span>
                  {hasGuessedTitle && (
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> ¡Adivinada! (+1 Instrumento)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled={disabled || hasGuessedTitle}
                    placeholder="Escribe el nombre de la canción..."
                    value={guessTitle}
                    onChange={(e) => setGuessTitle(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={disabled || hasGuessedTitle || !guessTitle.trim()}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/60 text-cyan-200 disabled:opacity-40 transition-all active:scale-95 whitespace-nowrap"
                  >
                    {hasGuessedTitle ? 'Listo' : 'Adivinar'}
                  </button>
                </div>
              </form>

              {/* Form 2: Artista (Artist) */}
              <form onSubmit={handleCheckArtist} className="flex flex-col gap-1.5 pt-1 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-pink-400" />
                    Nombre del Artista / Banda
                  </span>
                  {hasGuessedArtist && (
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> ¡Adivinado! (+1 Instrumento)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled={disabled || hasGuessedArtist}
                    placeholder="Escribe el nombre del artista..."
                    value={guessArtist}
                    onChange={(e) => setGuessArtist(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-pink-400 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={disabled || hasGuessedArtist || !guessArtist.trim()}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-pink-600/30 hover:bg-pink-600/50 border border-pink-500/60 text-pink-200 disabled:opacity-40 transition-all active:scale-95 whitespace-nowrap"
                  >
                    {hasGuessedArtist ? 'Listo' : 'Adivinar'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

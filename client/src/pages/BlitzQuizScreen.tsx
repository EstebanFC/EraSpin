import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Zap,
  Volume2,
  Play,
  Flame,
  Trophy,
  RotateCcw,
  Loader2,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { ShareResultImageButton } from '../components/ShareResultImageButton';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { useAuth } from '../context/AuthContext';
import { getApiUrl } from '../config/api';
import { fireConfetti, resetConfetti } from '../lib/confetti';
import { playCorrect, playWrong, playVictory, playTap } from '../lib/soundFx';
import { Genre } from '../types';

type QuizMode = 'mixed' | 'title' | 'artist' | 'year';

interface QuizQuestion {
  songId: number;
  promptType: 'title' | 'artist' | 'year';
  promptLabel: string;
  previewUrl: string;
  coverUrl: string | null;
  title: string;
  artist: string;
  releaseYear: number;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
}

interface BlitzQuizScreenProps {
  onBackToHome: () => void;
}

const ROUND_SECONDS = 12;

export const BlitzQuizScreen: React.FC<BlitzQuizScreenProps> = ({ onBackToHome }) => {
  const { user, isAuthenticated, authFetch, refreshUser } = useAuth();
  const { playSong, stop, unlockAudio, isPlaying } = useAudioPlayer();

  const [phase, setPhase] = useState<'setup' | 'playing' | 'finished'>('setup');
  const [quizMode, setQuizMode] = useState<QuizMode>('mixed');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [rewards, setRewards] = useState<{ xpEarned: number; coinsEarned: number } | null>(null);

  const timerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    fetch(getApiUrl('/api/genres'))
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d?.data) ? d.data : Array.isArray(d?.genres) ? d.genres : [];
        if (d?.success && list.length > 0) {
          setGenres(list);
        }
      })
      .catch(() => {});

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      stop();
      resetConfetti();
    };
  }, [stop]);

  const currentQuestion = questions[currentIdx] || null;

  const finishQuiz = useCallback(
    async (finalCorrect: number, finalScore: number) => {
      stop();
      setPhase('finished');
      if (finalCorrect >= 6) {
        playVictory();
        fireConfetti('victory');
      } else {
        fireConfetti('small');
      }

      if (isAuthenticated) {
        try {
          const res = await authFetch('/api/quiz/complete', {
            method: 'POST',
            body: JSON.stringify({ correctCount: finalCorrect, score: finalScore }),
          });
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success && data.rewarded) {
            setRewards({ xpEarned: data.xpEarned, coinsEarned: data.coinsEarned });
            refreshUser();
          }
        } catch {
          // ignore offline
        }
      }
    },
    [stop, isAuthenticated, authFetch, refreshUser]
  );

  const advanceNext = useCallback(
    (nextCorrect: number, nextScore: number) => {
      advanceTimerRef.current = window.setTimeout(() => {
        setCurrentIdx((prev) => {
          const next = prev + 1;
          if (next >= questions.length) {
            finishQuiz(nextCorrect, nextScore);
            return prev;
          }
          setSelectedOptionId(null);
          setIsLocked(false);
          setTimeLeft(ROUND_SECONDS);
          const nextQ = questions[next];
          if (nextQ?.previewUrl) {
            playSong(nextQ.previewUrl);
          }
          return next;
        });
      }, 1450);
    },
    [questions, finishQuiz, playSong]
  );

  // Per-round countdown
  useEffect(() => {
    if (phase !== 'playing' || isLocked || !currentQuestion) return;

    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setIsLocked(true);
          setSelectedOptionId('__TIMEOUT__');
          setCombo(0);
          playWrong();
          advanceNext(correctCount, score);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [phase, isLocked, currentQuestion, correctCount, score, advanceNext]);

  const startQuiz = async () => {
    unlockAudio();
    playTap();
    setLoading(true);
    setError(null);
    setRewards(null);

    try {
      const qs = new URLSearchParams({
        mode: quizMode,
        ...(selectedGenreId > 1 ? { genreId: String(selectedGenreId) } : {}),
      });
      const res = await fetch(getApiUrl(`/api/quiz/questions?${qs.toString()}`));
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !Array.isArray(data.questions) || data.questions.length === 0) {
        setError(data?.error || 'No se pudieron cargar preguntas. Intenta de nuevo.');
        setLoading(false);
        return;
      }

      setQuestions(data.questions);
      setCurrentIdx(0);
      setScore(0);
      setCorrectCount(0);
      setCombo(0);
      setBestCombo(0);
      setSelectedOptionId(null);
      setIsLocked(false);
      setTimeLeft(ROUND_SECONDS);
      setPhase('playing');
      playSong(data.questions[0].previewUrl);
    } catch {
      setError('Sin conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (optionId: string) => {
    if (isLocked || !currentQuestion) return;
    if (timerRef.current) window.clearInterval(timerRef.current);

    setIsLocked(true);
    setSelectedOptionId(optionId);

    const isHit = optionId === currentQuestion.correctOptionId;
    if (isHit) {
      const nextCombo = combo + 1;
      const pointsEarned = 100 + timeLeft * 10 + Math.min(50, (nextCombo - 1) * 15);
      const nextScore = score + pointsEarned;
      const nextCorrect = correctCount + 1;

      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      playCorrect();
      fireConfetti('small', { x: 0.5, y: 0.55 });
      advanceNext(nextCorrect, nextScore);
    } else {
      setCombo(0);
      playWrong();
      advanceNext(correctCount, score);
    }
  };

  const handleExit = () => {
    stop();
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    onBackToHome();
  };

  // --- SETUP VIEW ---
  if (phase === 'setup') {
    return (
      <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-12 gap-4">
        <header className="flex items-center justify-between">
          <button
            onClick={handleExit}
            className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-black text-white flex items-center justify-center gap-1.5">
              <Zap className="w-5 h-5 text-amber-400" />
              Quiz Relámpago
            </h1>
            <span className="text-[11px] text-amber-300/90 font-semibold">
              10 rolas • 4 opciones • 12s contra reloj
            </span>
          </div>
          <div className="w-10" />
        </header>

        <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-4 flex flex-col gap-3">
          <span className="text-xs font-black uppercase tracking-wider text-amber-300">
            1. ¿Qué quieres adivinar?
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'mixed', icon: '⚡', label: 'Mix Rápido', desc: 'Canción, Artista y Año' },
                { id: 'title', icon: '🎵', label: 'Título', desc: 'Nombre de la rola' },
                { id: 'artist', icon: '🎤', label: 'Artista', desc: 'Quién la canta' },
                { id: 'year', icon: '📅', label: 'Año Exacto', desc: 'En qué año salió' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  playTap();
                  setQuizMode(m.id);
                }}
                className={`p-3 rounded-2xl border text-left transition ${
                  quizMode === m.id
                    ? 'bg-amber-500/20 border-amber-400 text-white shadow'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-base">{m.icon}</div>
                <div className="text-xs font-black mt-1">{m.label}</div>
                <div className="text-[10px] text-slate-400">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
          <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
            2. Género Musical
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto no-scrollbar">
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  playTap();
                  setSelectedGenreId(g.id);
                }}
                className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                  selectedGenreId === g.id
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span>{g.icon}</span>
                <span className="truncate">{g.name}</span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-2xl px-3.5 py-2.5 text-center">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={startQuiz}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 hover:from-amber-300 hover:to-purple-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl glow-pink active:scale-[0.98] transition"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Play className="w-5 h-5 fill-white" />
          )}
          <span>{loading ? 'Cargando rolas...' : '¡Empezar Quiz Relámpago!'}</span>
        </button>
      </MobileContainer>
    );
  }

  // --- FINISHED VIEW ---
  if (phase === 'finished') {
    const accuracy = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    return (
      <MobileContainer variant="hub" className="px-4 sm:px-8 pt-6 pb-12 justify-center gap-4">
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-b from-slate-900 via-slate-950 to-purple-950/60 border-2 border-amber-400/60 rounded-3xl p-5 flex flex-col items-center text-center gap-3 shadow-2xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center text-slate-950 shadow-xl">
            <Trophy className="w-9 h-9" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              Quiz Relámpago Completado
            </span>
            <h2 className="text-4xl font-black text-white mt-1 font-mono">{score} PTS</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {correctCount} de {questions.length} aciertos ({accuracy}%)
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full mt-1">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5">
              <div className="text-base font-black text-emerald-300">{correctCount}/{questions.length}</div>
              <div className="text-[10px] text-slate-400">Aciertos</div>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5">
              <div className="text-base font-black text-orange-300">🔥 {bestCombo}</div>
              <div className="text-[10px] text-slate-400">Mejor Combo</div>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5">
              <div className="text-base font-black text-cyan-300">{accuracy}%</div>
              <div className="text-[10px] text-slate-400">Precisión</div>
            </div>
          </div>

          {rewards && (
            <div className="w-full bg-emerald-500/15 border border-emerald-400/45 rounded-2xl py-2 px-3 text-xs font-black text-emerald-200 flex items-center justify-center gap-3">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> +{rewards.xpEarned} XP
              </span>
              <span>•</span>
              <span>+{rewards.coinsEarned} 🪙 SpinCoins</span>
            </div>
          )}

          <ShareResultImageButton
            className="w-full mt-1"
            filename="eraspin-quiz-relampago.png"
            options={{
              modeBadge: 'Quiz Relámpago ⚡',
              headline: `${score} PTS`,
              subline: `${correctCount}/${questions.length} aciertos • Precisión ${accuracy}%`,
              playerName: user?.displayName || 'Jugador EraSpin',
              playerAvatar: user?.avatar || '🎵',
              playerLevel: user?.level,
              stats: [
                { label: 'Aciertos', value: `${correctCount}/${questions.length}` },
                { label: 'Mejor Combo', value: `x${bestCombo}` },
                { label: 'Precisión', value: `${accuracy}%` },
              ],
              accentFrom: '#f59e0b',
              accentTo: '#ec4899',
            }}
          />

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              onClick={startQuiz}
              className="py-3 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-black text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Jugar Otra Vez
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="py-3 rounded-2xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs"
            >
              Volver al Inicio
            </button>
          </div>
        </motion.div>
      </MobileContainer>
    );
  }

  // --- PLAYING VIEW ---
  const timerPct = Math.max(0, (timeLeft / ROUND_SECONDS) * 100);

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-4 pb-10 justify-between gap-3">
      {/* Top Status */}
      <header className="flex items-center justify-between gap-2">
        <button
          onClick={handleExit}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-black text-cyan-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full">
            {currentIdx + 1}/{questions.length}
          </span>
          {combo >= 2 && (
            <span className="text-xs font-black text-orange-200 bg-orange-500/20 border border-orange-400/50 px-2.5 py-1 rounded-full flex items-center gap-1 animate-pulse">
              <Flame className="w-3.5 h-3.5 text-orange-400" /> x{combo}
            </span>
          )}
        </div>

        <div className="text-xs font-mono font-black text-amber-300 bg-amber-500/15 border border-amber-400/40 px-2.5 py-1 rounded-full">
          {score} pts
        </div>
      </header>

      {/* Countdown Progress Bar */}
      <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
        <div
          className={`h-full transition-all duration-1000 linear ${
            timeLeft <= 4 ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400'
          }`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Center Audio Visual / Revealed Cover */}
      {currentQuestion && (
        <div className="flex flex-col items-center text-center gap-3 my-auto">
          <div className="relative">
            {isLocked && currentQuestion.coverUrl ? (
              <img
                src={currentQuestion.coverUrl}
                alt={currentQuestion.title}
                className="w-32 h-32 rounded-2xl object-cover border-2 border-amber-400 shadow-2xl"
              />
            ) : (
              <button
                type="button"
                onClick={() => playSong(currentQuestion.previewUrl)}
                className="w-32 h-32 rounded-full bg-zinc-950 border-4 border-pink-500/70 flex items-center justify-center shadow-2xl glow-pink relative"
              >
                <div className={`w-14 h-14 rounded-full bg-gradient-to-tr from-pink-500 to-cyan-500 flex items-center justify-center text-white ${isPlaying ? 'animate-spin-slow' : ''}`}>
                  <Volume2 className="w-7 h-7" />
                </div>
              </button>
            )}
            <span className="absolute -bottom-2 right-0 bg-slate-950 border border-slate-700 text-amber-300 font-mono text-xs font-black px-2 py-0.5 rounded-full">
              {timeLeft}s
            </span>
          </div>

          <div>
            <h2 className="text-base sm:text-lg font-black text-white">{currentQuestion.promptLabel}</h2>
            {isLocked ? (
              <p className="text-xs font-bold text-amber-300 mt-1">
                {currentQuestion.title} — {currentQuestion.artist} ({currentQuestion.releaseYear})
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 mt-0.5">
                Escucha rápido y elige la respuesta correcta
              </p>
            )}
          </div>
        </div>
      )}

      {/* 4 Multiple-Choice Answer Buttons */}
      {currentQuestion && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
          {currentQuestion.options.map((opt) => {
            const isCorrectOpt = opt.id === currentQuestion.correctOptionId;
            const isPicked = opt.id === selectedOptionId;

            let btnStyle = 'bg-slate-900/95 border-slate-700/90 text-white hover:border-cyan-400 active:scale-[0.98]';
            if (isLocked) {
              if (isCorrectOpt) {
                btnStyle = 'bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/50';
              } else if (isPicked) {
                btnStyle = 'bg-rose-500/25 border-rose-500 text-rose-200';
              } else {
                btnStyle = 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-60';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isLocked}
                onClick={() => handleSelectOption(opt.id)}
                className={`p-3.5 rounded-2xl border-2 font-bold text-xs sm:text-sm text-left flex items-center justify-between gap-2 transition ${btnStyle}`}
              >
                <span className="line-clamp-2 leading-snug">{opt.label}</span>
                {isLocked && isCorrectOpt && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                {isLocked && isPicked && !isCorrectOpt && <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </MobileContainer>
  );
};

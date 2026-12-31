import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Infinity as InfinityIcon,
  Heart,
  Trophy,
  Sparkles,
  CheckCircle2,
  XCircle,
  Share2,
  Check,
  RotateCcw,
  Play,
  SlidersHorizontal,
  Loader2,
  HelpCircle,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { AudioBar } from '../components/AudioBar';
import { VinylCard } from '../components/VinylCard';
import { TimelineTrack } from '../components/TimelineTrack';
import { ReportSongButton } from '../components/ReportSongButton';
import { FavoriteSongButton } from '../components/FavoriteSongButton';
import { ShareResultImageButton } from '../components/ShareResultImageButton';
import { useAuth } from '../context/AuthContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { getApiUrl } from '../config/api';
import { DECADE_PRESETS, getDecadePreset } from '../lib/decadeFilters';
import { fireConfetti, resetConfetti } from '../lib/confetti';
import { playCorrect, playWrong, playVictory, playTap } from '../lib/soundFx';
import { shareMatchResult } from '../lib/share';
import { Genre, Song, TimelineCard } from '../types';

interface SoloEndlessScreenProps {
  onBackToHome: () => void;
}

const LOCAL_BEST_KEY = 'eraspin_solo_best_v1';
const INITIAL_LIVES = 3;

function readLocalBest(): number {
  try {
    const raw = localStorage.getItem(LOCAL_BEST_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function writeLocalBest(score: number): void {
  try {
    const prev = readLocalBest();
    if (score > prev) {
      localStorage.setItem(LOCAL_BEST_KEY, String(score));
    }
  } catch {
    // ignore storage quota/private mode errors
  }
}

function isValidPlacement(timeline: TimelineCard[], slotIndex: number, year: number): boolean {
  const prev = slotIndex > 0 ? timeline[slotIndex - 1] : null;
  const next = slotIndex < timeline.length ? timeline[slotIndex] : null;
  if (prev && year < prev.year) return false;
  if (next && year > next.year) return false;
  return true;
}

export const SoloEndlessScreen: React.FC<SoloEndlessScreenProps> = ({ onBackToHome }) => {
  const { user, isAuthenticated, authFetch, refreshUser } = useAuth();
  const { isPlaying, progress, currentTime, playSong, stop, toggle, unlockAudio } = useAudioPlayer();

  // Setup state
  const [phase, setPhase] = useState<'setup' | 'playing' | 'gameover'>('setup');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>([]);
  const [selectedDecadeId, setSelectedDecadeId] = useState<string>('all');
  const [loadingDeck, setLoadingDeck] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  // Active gameplay state
  const [deck, setDeck] = useState<Song[]>([]);
  const [songIdx, setSongIdx] = useState(1);
  const [timeline, setTimeline] = useState<TimelineCard[]>([]);
  const [lives, setLives] = useState(INITIAL_LIVES);
  const [score, setScore] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);

  // Records & summary
  const [bestScore, setBestScore] = useState<number>(() =>
    Math.max(user?.soloBestScore || 0, readLocalBest())
  );
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  useEffect(() => {
    const serverBest = user?.soloBestScore || 0;
    const localBest = readLocalBest();
    const combined = Math.max(serverBest, localBest);
    setBestScore(combined);
    if (serverBest > localBest) {
      writeLocalBest(serverBest);
    }
  }, [user?.soloBestScore]);

  useEffect(() => {
    async function loadGenres() {
      try {
        const res = await fetch(getApiUrl('/api/genres'));
        const json = await res.json();
        if (json?.success && Array.isArray(json.data)) {
          setGenres(json.data);
        }
      } catch {
        // ignore offline
      }
    }
    loadGenres();
    return () => {
      stop();
      resetConfetti();
    };
  }, [stop]);

  const currentSong = phase === 'playing' ? deck[songIdx] || null : null;

  useEffect(() => {
    if (phase === 'playing' && !isRevealed && currentSong?.preview_url) {
      playSong(currentSong.preview_url, currentSong.title, currentSong.artist);
    }
  }, [phase, isRevealed, currentSong?.id, currentSong?.preview_url, currentSong?.title, currentSong?.artist, playSong]);

  const toggleGenre = (id: number) => {
    playTap();
    setSelectedGenreIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const startRun = useCallback(async () => {
    unlockAudio();
    setLoadingDeck(true);
    setLoadError(null);
    resetConfetti();

    try {
      const genreParam =
        selectedGenreIds.length > 0 ? `&genre_ids=${selectedGenreIds.join(',')}` : '';
      const decade = getDecadePreset(selectedDecadeId);
      const yearParam = `${decade.minYear ? `&min_year=${decade.minYear}` : ''}${
        decade.maxYear ? `&max_year=${decade.maxYear}` : ''
      }`;
      const res = await fetch(
        getApiUrl(`/api/songs/random?limit=200${genreParam}${yearParam}&_t=${Date.now()}`)
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !Array.isArray(json.data) || json.data.length < 4) {
        setLoadError('No hay suficientes canciones con esos filtros. Prueba ampliando géneros o décadas.');
        return;
      }

      const shuffled: Song[] = [...json.data];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = tmp;
      }

      const anchor = shuffled[0];
      setDeck(shuffled);
      setTimeline([
        {
          song_id: anchor.id,
          title: anchor.title,
          artist: anchor.artist,
          year: anchor.release_year,
          cover_url: anchor.cover_url,
        },
      ]);
      setSongIdx(1);
      setLives(INITIAL_LIVES);
      setScore(0);
      setSelectedSlot(null);
      setIsRevealed(false);
      setLastCorrect(null);
      setIsNewRecord(false);
      setXpEarned(0);
      setShareMsg(null);
      setPhase('playing');
    } catch {
      setLoadError('No se pudo conectar con el servidor para cargar canciones.');
    } finally {
      setLoadingDeck(false);
    }
  }, [selectedGenreIds, selectedDecadeId, unlockAudio]);

  const finishRun = useCallback(
    async (finalScore: number) => {
      stop();
      setPhase('gameover');
      const prevBest = Math.max(bestScore, readLocalBest());
      const beatRecord = finalScore > prevBest && finalScore > 0;
      const nextBest = Math.max(prevBest, finalScore);

      writeLocalBest(nextBest);
      setBestScore(nextBest);
      setIsNewRecord(beatRecord);

      if (beatRecord || finalScore >= 5) {
        playVictory();
        fireConfetti('victory');
      }

      if (isAuthenticated && finalScore > 0) {
        try {
          const res = await authFetch('/api/solo/record', {
            method: 'POST',
            body: JSON.stringify({ score: finalScore }),
          });
          const data = await res.json().catch(() => null);
          if (data?.success) {
            setXpEarned(Number(data.xpEarned || 0));
            if (typeof data.bestScore === 'number') {
              setBestScore(Math.max(nextBest, data.bestScore));
              writeLocalBest(data.bestScore);
            }
            if (typeof data.isNewRecord === 'boolean') {
              setIsNewRecord(data.isNewRecord);
            }
            await refreshUser();
          }
        } catch {
          // ignore offline
        }
      }
    },
    [stop, bestScore, isAuthenticated, authFetch, refreshUser]
  );

  const handleConfirm = () => {
    if (selectedSlot === null || !currentSong || isRevealed) return;
    stop();
    const ok = isValidPlacement(timeline, selectedSlot, currentSong.release_year);
    setLastCorrect(ok);
    setIsRevealed(true);

    if (ok) {
      playCorrect();
      fireConfetti('correct', { y: 0.68 });
      const card: TimelineCard = {
        song_id: currentSong.id,
        title: currentSong.title,
        artist: currentSong.artist,
        year: currentSong.release_year,
        cover_url: currentSong.cover_url,
      };
      const updated = [...timeline];
      updated.splice(selectedSlot, 0, card);
      updated.sort((a, b) => a.year - b.year);
      setTimeline(updated);
      setScore((s) => s + 1);
    } else {
      playWrong();
      setLives((l) => Math.max(0, l - 1));
    }
  };

  const handleNext = () => {
    resetConfetti();
    if (lives <= 0 || songIdx + 1 >= deck.length) {
      void finishRun(score);
      return;
    }
    playTap();
    setSongIdx((i) => i + 1);
    setSelectedSlot(null);
    setIsRevealed(false);
    setLastCorrect(null);
  };

  const handleShare = async () => {
    const recordTag = isNewRecord ? ' 🏆 ¡NUEVO RÉCORD!' : '';
    const text = `♾️ EraSpin Solitario Infinito: ubiqué ${score} ${
      score === 1 ? 'canción' : 'canciones'
    } en orden cronológico (Récord: ${bestScore})${recordTag}\n¿Cuántas aguantas sin perder tus 3 vidas?`;
    const outcome = await shareMatchResult({
      title: 'EraSpin — Solitario Infinito',
      text,
      url: 'https://eraspin.app',
    });
    if (outcome === 'copied') {
      setShareMsg('¡Récord copiado para compartir!');
      setTimeout(() => setShareMsg(null), 2500);
    } else if (outcome === 'shared') {
      setShareMsg('¡Compartido!');
      setTimeout(() => setShareMsg(null), 2000);
    }
  };

  // 1. SETUP SCREEN
  if (phase === 'setup') {
    return (
      <MobileContainer variant="hub" className="px-5 sm:px-8 pt-5 pb-10 justify-between gap-4">
        <header className="flex items-center justify-between border-b border-slate-800 pb-3">
          <button
            onClick={onBackToHome}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
            aria-label="Volver"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <h1 className="text-sm font-black uppercase tracking-wider bg-gradient-to-r from-cyan-400 via-purple-300 to-pink-400 bg-clip-text text-transparent flex items-center justify-center gap-1.5">
              <InfinityIcon className="w-4 h-4 text-cyan-400" />
              Solitario Infinito
            </h1>
            <span className="text-[10px] text-slate-400">3 vidas • Racha sin límite</span>
          </div>
          <button
            onClick={() => setShowHelp((v) => !v)}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
            title="Cómo jugar"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </header>

        {showHelp && (
          <div className="bg-slate-900/95 border border-cyan-500/40 rounded-2xl p-3 text-xs text-slate-300 space-y-1">
            <p className="font-bold text-cyan-300">Cómo funciona el Modo Solitario:</p>
            <p>
              Empiezas con 1 canción ancla y <strong>3 vidas</strong>. Cada canción que ubiques correctamente suma +1 a tu racha y crece tu línea del tiempo. ¡Supera tu récord personal y gana XP!
            </p>
          </div>
        )}

        {/* Personal Best Banner */}
        <div className="bg-gradient-to-r from-cyan-950/70 via-slate-900 to-purple-950/70 border border-cyan-500/35 rounded-3xl p-4 flex items-center justify-between gap-3 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Tu Récord Personal
              </div>
              <div className="text-2xl font-black text-white leading-tight">
                {bestScore}{' '}
                <span className="text-xs font-semibold text-slate-400">
                  {bestScore === 1 ? 'canción' : 'canciones'}
                </span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-500/15 border border-pink-500/30 text-xs font-black text-pink-300">
              <Heart className="w-3.5 h-3.5 fill-pink-500 text-pink-500" />3 vidas
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {isAuthenticated ? '+10 XP por acierto' : 'Inicia sesión para XP'}
            </div>
          </div>
        </div>

        {/* Genre Mix Filter */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-pink-400" />
              Mix de Géneros
            </span>
            <span className="text-[10px] text-slate-400">
              {selectedGenreIds.length === 0
                ? 'Todos los géneros'
                : `${selectedGenreIds.length} seleccionados`}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                playTap();
                setSelectedGenreIds([]);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                selectedGenreIds.length === 0
                  ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              🎶 Todos
            </button>
            {genres.map((g) => {
              const active = selectedGenreIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenre(g.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {g.icon ? `${g.icon} ` : ''}
                  {g.name}
                </button>
              );
            })}
          </div>

          {/* Decade Filter */}
          <div className="pt-2 border-t border-slate-800/80">
            <span className="text-[11px] font-bold text-slate-400 block mb-2">
              Filtro de Décadas
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DECADE_PRESETS.map((preset) => {
                const active = selectedDecadeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setSelectedDecadeId(preset.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                      active
                        ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {loadError && (
          <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-2xl px-3.5 py-2.5 text-center font-semibold">
            {loadError}
          </div>
        )}

        <button
          type="button"
          disabled={loadingDeck}
          onClick={startRun}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-purple-600 to-pink-600 hover:from-cyan-400 hover:to-pink-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-2xl glow-pink transition active:scale-[0.98]"
        >
          {loadingDeck ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Preparando canciones...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" />
              <span>¡Empezar Reto Infinito!</span>
            </>
          )}
        </button>
      </MobileContainer>
    );
  }

  // 2. GAME OVER SCREEN
  if (phase === 'gameover') {
    return (
      <MobileContainer variant="narrow" className="px-5 py-8 justify-center items-center gap-4">
        <div className="w-full bg-gradient-to-br from-slate-900 via-purple-950/50 to-slate-900 border border-cyan-500/40 rounded-3xl p-6 text-center flex flex-col items-center gap-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-400 to-pink-500 flex items-center justify-center shadow-xl">
            <Trophy className="w-8 h-8 text-slate-950" />
          </div>

          <div>
            {isNewRecord && (
              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2">
                <Sparkles className="w-3 h-3" /> ¡Nuevo Récord Personal!
              </span>
            )}
            <h2 className="text-3xl font-black text-white">
              {score} {score === 1 ? 'Canción' : 'Canciones'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {lives <= 0
                ? 'Te quedaste sin vidas. ¡Gran intento!'
                : '¡Completaste todo el mazo seleccionado!'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 w-full">
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3">
              <div className="text-xl font-black text-cyan-300">{bestScore}</div>
              <div className="text-[10px] text-slate-400 uppercase font-bold">Mejor Récord</div>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3">
              <div className="text-xl font-black text-amber-300">
                {isAuthenticated ? `+${xpEarned} XP` : `${timeline.length}`}
              </div>
              <div className="text-[10px] text-slate-400 uppercase font-bold">
                {isAuthenticated ? 'XP Ganada' : 'Cartas en Línea'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
          >
            {shareMsg ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{shareMsg || 'Compartir Récord'}</span>
          </button>

          <ShareResultImageButton
            className="w-full"
            filename="eraspin-solitario.png"
            options={{
              modeBadge: 'Solitario Infinito ♾️',
              headline: `${score} ROLAS`,
              subline: isNewRecord ? '🏆 ¡Nuevo Récord Personal!' : `Mejor récord: ${bestScore} canciones`,
              playerName: user?.displayName || 'Jugador EraSpin',
              playerAvatar: user?.avatar || '🎵',
              playerLevel: user?.level,
              stats: [
                { label: 'Racha', value: `${score}` },
                { label: 'Récord', value: `${bestScore}` },
                { label: 'XP', value: isAuthenticated ? `+${xpEarned}` : 'Invitado' },
              ],
              accentFrom: '#6366f1',
              accentTo: '#ec4899',
            }}
          />

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              onClick={startRun}
              className="py-2.5 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Jugar de Nuevo
            </button>
            <button
              type="button"
              onClick={() => {
                resetConfetti();
                setPhase('setup');
              }}
              className="py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filtros
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              resetConfetti();
              onBackToHome();
            }}
            className="text-xs text-slate-400 hover:text-white font-semibold pt-1"
          >
            Volver al Inicio
          </button>
        </div>
      </MobileContainer>
    );
  }

  // 3. ACTIVE GAMEPLAY
  return (
    <MobileContainer variant="game" className="px-4 sm:px-6 lg:px-8 py-4 justify-between lg:justify-start gap-3 lg:gap-4">
      <header className="flex items-center justify-between border-b border-slate-800 pb-2.5 gap-2">
        <button
          onClick={() => {
            stop();
            resetConfetti();
            setPhase('setup');
          }}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white shrink-0"
          aria-label="Salir"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full">
            {Array.from({ length: INITIAL_LIVES }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-3.5 h-3.5 transition-all ${
                  idx < lives
                    ? 'fill-pink-500 text-pink-500 scale-100'
                    : 'text-slate-700 scale-90'
                }`}
              />
            ))}
          </div>

          <div className="bg-cyan-500/15 border border-cyan-500/40 px-3 py-1 rounded-full text-xs font-black text-cyan-200">
            ♾️ {score}
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-300 flex items-center gap-1">
            <Trophy className="w-3 h-3" />
            {Math.max(bestScore, score)}
          </div>
        </div>
      </header>

      {currentSong && (
        <div className="flex-1 flex flex-col justify-between lg:justify-center gap-3 lg:gap-5">
          <AudioBar
            isPlaying={isPlaying}
            progress={progress}
            currentTime={currentTime}
            onTogglePlay={isRevealed ? undefined : toggle}
            showPlayButton={!isRevealed}
          />

          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[260px_1fr] lg:items-center gap-3 lg:gap-6">
            <div className="flex flex-col items-center justify-center gap-2 my-auto lg:my-0">
              <VinylCard
                title={currentSong.title}
                artist={currentSong.artist}
                year={currentSong.release_year}
                coverUrl={currentSong.cover_url}
                isRevealed={isRevealed}
              />

              {isRevealed && (
                <div className="flex flex-col items-center gap-1.5 w-full">
                  <div
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border ${
                      lastCorrect
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {lastCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        ¡Correcto! ({currentSong.release_year})
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        Era de {currentSong.release_year} • {lives} {lives === 1 ? 'vida' : 'vidas'} restantes
                      </>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <FavoriteSongButton
                      songId={currentSong.id}
                      songTitle={currentSong.title}
                      songArtist={currentSong.artist}
                      songYear={currentSong.release_year}
                      coverUrl={currentSong.cover_url}
                      compact
                    />
                    <ReportSongButton
                      songId={currentSong.id}
                      songTitle={currentSong.title}
                      songArtist={currentSong.artist}
                      songYear={currentSong.release_year}
                      compact
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 flex flex-col gap-3 lg:bg-slate-900/50 lg:border lg:border-slate-800/80 lg:rounded-3xl lg:p-4">
              <TimelineTrack
                timeline={timeline}
                selectedIndex={selectedSlot}
                onSelectSlot={(idx) => {
                  if (isRevealed) return;
                  playTap();
                  setSelectedSlot(idx);
                }}
                disabled={isRevealed}
              />

              {!isRevealed ? (
                <button
                  disabled={selectedSlot === null}
                  onClick={handleConfirm}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-purple-600 to-pink-600 hover:from-cyan-400 hover:to-pink-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-sm shadow-xl glow-pink transition active:scale-[0.98]"
                >
                  {selectedSlot === null ? 'Toca un espacio en tu timeline' : 'Confirmar Posición'}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-slate-950 font-black text-sm shadow-xl transition active:scale-[0.98]"
                >
                  {lives <= 0 || songIdx + 1 >= deck.length ? 'Ver Resultado Final' : 'Siguiente Canción →'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </MobileContainer>
  );
};

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  Swords,
  Play,
  Trophy,
  CheckCircle2,
  XCircle,
  Share2,
  Check,
  Copy,
  Loader2,
  Sparkles,
  Clock,
  SlidersHorizontal,
  HelpCircle,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { AudioBar } from '../components/AudioBar';
import { VinylCard } from '../components/VinylCard';
import { TimelineTrack } from '../components/TimelineTrack';
import { ReportSongButton } from '../components/ReportSongButton';
import { FavoriteSongButton } from '../components/FavoriteSongButton';
import { useAuth } from '../context/AuthContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { getApiUrl } from '../config/api';
import { DECADE_PRESETS, getDecadePreset } from '../lib/decadeFilters';
import { fireConfetti, resetConfetti } from '../lib/confetti';
import { playCorrect, playWrong, playVictory, playTap } from '../lib/soundFx';
import { shareMatchResult } from '../lib/share';
import { Genre, Song, TimelineCard } from '../types';

interface DuelScreenProps {
  initialCode?: string;
  onBackToHome: () => void;
}

interface LoadedDuel {
  code: string;
  creatorName: string;
  creatorAvatar: string;
  creatorTitle: string | null;
  creatorScore: number;
  creatorResults: boolean[];
  creatorTimeMs: number;
  isCompleted: boolean;
}

interface HeadToHeadVerdict {
  outcome: 'challenger' | 'creator' | 'tie';
  xpEarned: number;
  creator: { name: string; avatar: string; title: string | null; score: number; results: boolean[]; timeMs: number };
  challenger: { name: string; avatar: string; title: string | null; score: number; results: boolean[]; timeMs: number };
}

function isValidPlacement(timeline: TimelineCard[], slotIndex: number, year: number): boolean {
  const prev = slotIndex > 0 ? timeline[slotIndex - 1] : null;
  const next = slotIndex < timeline.length ? timeline[slotIndex] : null;
  if (prev && year < prev.year) return false;
  if (next && year > next.year) return false;
  return true;
}

function fmtSec(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export const DuelScreen: React.FC<DuelScreenProps> = ({ initialCode = '', onBackToHome }) => {
  const { user, isAuthenticated, authFetch, refreshUser } = useAuth();
  const { isPlaying, progress, currentTime, playSong, stop, toggle, unlockAudio } = useAudioPlayer();

  const [duelCode, setDuelCode] = useState(initialCode.trim().toUpperCase());
  const isAcceptMode = duelCode.length >= 4;

  const [phase, setPhase] = useState<'intro' | 'playing' | 'created' | 'verdict'>('intro');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create filters & guest name
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>([]);
  const [selectedDecadeId, setSelectedDecadeId] = useState<string>('all');
  const [playerName, setPlayerName] = useState(() => user?.displayName || '');

  // Incoming duel data
  const [loadedDuel, setLoadedDuel] = useState<LoadedDuel | null>(null);
  const [anchorSong, setAnchorSong] = useState<Song | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);

  // Active gameplay state
  const [timeline, setTimeline] = useState<TimelineCard[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const startTimeRef = useRef<number>(Date.now());

  // Final states
  const [createdShare, setCreatedShare] = useState<{ code: string; shareUrl: string; score: number; timeMs: number } | null>(null);
  const [verdict, setVerdict] = useState<HeadToHeadVerdict | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (user?.displayName && !playerName) {
      setPlayerName(user.displayName);
    }
  }, [user?.displayName, playerName]);

  useEffect(() => {
    fetch(getApiUrl('/api/genres'))
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) setGenres(j.data);
      })
      .catch(() => {});

    return () => {
      stop();
      resetConfetti();
    };
  }, [stop]);

  // If opened from ?duel=CODE, load that duel immediately
  const loadIncomingDuel = useCallback(async (codeToLoad: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(getApiUrl(`/api/duels/${encodeURIComponent(codeToLoad)}`));
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.error || 'No se encontró este duelo.');
        return;
      }
      setLoadedDuel(data.duel);
      setAnchorSong(data.anchorSong);
      setSongs(data.songs);
    } catch {
      setError('Sin conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAcceptMode) {
      loadIncomingDuel(duelCode);
    }
  }, [isAcceptMode, duelCode, loadIncomingDuel]);

  const currentSong = phase === 'playing' ? songs[roundIdx] || null : null;

  useEffect(() => {
    if (phase === 'playing' && !isRevealed && currentSong?.preview_url) {
      playSong(currentSong.preview_url, currentSong.title, currentSong.artist);
    }
  }, [phase, isRevealed, currentSong?.id, currentSong?.preview_url, currentSong?.title, currentSong?.artist, playSong]);

  const beginGameplay = (anchor: Song, duelSongs: Song[]) => {
    setAnchorSong(anchor);
    setSongs(duelSongs);
    setTimeline([
      {
        song_id: anchor.id,
        title: anchor.title,
        artist: anchor.artist,
        year: anchor.release_year,
        cover_url: anchor.cover_url,
      },
    ]);
    setRoundIdx(0);
    setResults([]);
    setSelectedSlot(null);
    setIsRevealed(false);
    setLastCorrect(null);
    startTimeRef.current = Date.now();
    setPhase('playing');
  };

  const handleStartNewDuel = async () => {
    unlockAudio();
    setLoading(true);
    setError(null);
    try {
      const decade = getDecadePreset(selectedDecadeId);
      const res = await fetch(getApiUrl('/api/duels/start'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genreIds: selectedGenreIds,
          minYear: decade.minYear,
          maxYear: decade.maxYear,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.error || 'No se pudo crear el duelo.');
        return;
      }
      beginGameplay(data.anchorSong, data.songs);
    } catch {
      setError('Error de conexión.');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptDuel = () => {
    if (!anchorSong || songs.length < 5) return;
    unlockAudio();
    beginGameplay(anchorSong, songs);
  };

  const handleConfirm = () => {
    if (selectedSlot === null || !currentSong || isRevealed) return;
    stop();
    const ok = isValidPlacement(timeline, selectedSlot, currentSong.release_year);
    setLastCorrect(ok);
    setIsRevealed(true);
    setResults((prev) => [...prev, ok]);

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
    } else {
      playWrong();
    }
  };

  const handleNext = async () => {
    resetConfetti();
    if (roundIdx + 1 < songs.length) {
      playTap();
      setRoundIdx((i) => i + 1);
      setSelectedSlot(null);
      setIsRevealed(false);
      setLastCorrect(null);
      return;
    }

    const elapsedMs = Math.max(1000, Date.now() - startTimeRef.current);
    const effectiveName = (user?.displayName || playerName || 'Jugador').trim().slice(0, 30);
    const effectiveAvatar = user?.avatar || (isAcceptMode ? '🔥' : '🎵');

    setLoading(true);
    try {
      if (isAcceptMode && loadedDuel) {
        const res = isAuthenticated
          ? await authFetch(`/api/duels/${encodeURIComponent(loadedDuel.code)}/submit`, {
              method: 'POST',
              body: JSON.stringify({
                challengerName: effectiveName,
                challengerAvatar: effectiveAvatar,
                results,
                timeMs: elapsedMs,
              }),
            })
          : await fetch(getApiUrl(`/api/duels/${encodeURIComponent(loadedDuel.code)}/submit`), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                challengerName: effectiveName,
                challengerAvatar: effectiveAvatar,
                results,
                timeMs: elapsedMs,
              }),
            });

        const data = await res.json().catch(() => null);
        if (data?.success) {
          setVerdict({
            outcome: data.outcome,
            xpEarned: data.xpEarned || 0,
            creator: data.creator,
            challenger: data.challenger,
          });
          setPhase('verdict');
          if (data.outcome === 'challenger') {
            playVictory();
            fireConfetti('victory');
          }
          if (isAuthenticated) await refreshUser();
        } else {
          setError(data?.error || 'No se pudo evaluar el duelo.');
        }
      } else if (anchorSong) {
        const payload = {
          creatorName: effectiveName,
          creatorAvatar: effectiveAvatar,
          anchorSongId: anchorSong.id,
          songIds: songs.map((s) => s.id),
          results,
          timeMs: elapsedMs,
        };
        const res = isAuthenticated
          ? await authFetch('/api/duels', {
              method: 'POST',
              body: JSON.stringify(payload),
            })
          : await fetch(getApiUrl('/api/duels'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
        const data = await res.json().catch(() => null);
        if (data?.success) {
          setCreatedShare({
            code: data.code,
            shareUrl: data.shareUrl,
            score: data.score,
            timeMs: data.timeMs,
          });
          setPhase('created');
          playVictory();
          fireConfetti('victory');
          if (isAuthenticated) await refreshUser();
        } else {
          setError(data?.error || 'No se pudo generar el link del duelo.');
        }
      }
    } catch {
      setError('Error de conexión al guardar tu resultado.');
    } finally {
      setLoading(false);
    }
  };

  const handleShareCreatedDuel = async () => {
    if (!createdShare) return;
    const grid = results.map((ok) => (ok ? '🟩' : '🟥')).join('');
    const text = `⚔️ ¡Te reto en EraSpin 1 vs 1!\nSaqué ${createdShare.score}/5 en ${fmtSec(
      createdShare.timeMs
    )} (${grid})\nJuega las MISMAS 5 canciones aquí y veamos quién sabe más de música:`;
    const outcome = await shareMatchResult({
      title: 'Reto EraSpin 1 vs 1',
      text,
      url: createdShare.shareUrl,
    });
    if (outcome === 'copied') {
      setShareFeedback('¡Link y reto copiados para WhatsApp!');
      setTimeout(() => setShareFeedback(null), 2600);
    } else if (outcome === 'shared') {
      setShareFeedback('¡Enviado!');
      setTimeout(() => setShareFeedback(null), 2200);
    }
  };

  const handleShareVerdict = async () => {
    if (!verdict) return;
    const winText =
      verdict.outcome === 'challenger'
        ? `🏆 ¡Le gané a ${verdict.creator.name} en EraSpin 1 vs 1!`
        : verdict.outcome === 'creator'
          ? `⚔️ ${verdict.creator.name} me ganó en EraSpin 1 vs 1... ¡pido revancha!`
          : `🤝 ¡Empate cardíaco contra ${verdict.creator.name} en EraSpin!`;
    const text = `${winText}\n${verdict.challenger.avatar} ${verdict.challenger.name}: ${verdict.challenger.score}/5 (${fmtSec(
      verdict.challenger.timeMs
    )})\n${verdict.creator.avatar} ${verdict.creator.name}: ${verdict.creator.score}/5 (${fmtSec(
      verdict.creator.timeMs
    )})`;
    const outcome = await shareMatchResult({
      title: 'Resultado Duelo EraSpin 1 vs 1',
      text,
      url: 'https://eraspin.app',
    });
    if (outcome === 'copied') {
      setShareFeedback('¡Resultado copiado para WhatsApp!');
      setTimeout(() => setShareFeedback(null), 2600);
    }
  };

  // 1. INTRO SCREEN (Accepting a link OR Creating a new 1v1 duel)
  if (phase === 'intro') {
    return (
      <MobileContainer variant="hub" className="px-5 sm:px-8 pt-5 pb-10 justify-between gap-4">
        <header className="flex items-center justify-between border-b border-slate-800 pb-3">
          <button
            onClick={onBackToHome}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <h1 className="text-sm font-black uppercase tracking-wider bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 bg-clip-text text-transparent flex items-center justify-center gap-1.5">
              <Swords className="w-4 h-4 text-pink-400" />
              Duelo 1 vs 1
            </h1>
            <span className="text-[10px] text-slate-400">5 canciones idénticas por link de WhatsApp</span>
          </div>
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
            title="Cómo jugar Duelo 1 vs 1"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </header>

        {showHelp && (
          <div className="bg-slate-900/95 border border-pink-500/40 rounded-2xl p-3 text-xs text-slate-300 space-y-1">
            <p className="font-bold text-pink-300">Cómo funciona el Duelo 1 vs 1:</p>
            <p>
              Juegas 5 canciones y se guarda tu puntaje + tiempo. Compartes el link por WhatsApp para que tu amigo juegue <strong>exactamente las mismas 5 canciones</strong> cuando quiera. Gana quien acierte más (desempate por menor tiempo).
            </p>
          </div>
        )}

        {loading && !loadedDuel && isAcceptMode ? (
          <div className="my-auto py-12 flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-pink-400" />
            <p className="text-xs text-slate-300 font-bold">Cargando reto #{duelCode}...</p>
          </div>
        ) : isAcceptMode && loadedDuel ? (
          <div className="my-auto flex flex-col gap-4">
            <div className="bg-gradient-to-br from-pink-950/70 via-slate-900 to-purple-950/70 border border-pink-500/45 rounded-3xl p-5 text-center flex flex-col items-center gap-3 shadow-2xl">
              <div className="w-16 h-16 rounded-2xl bg-slate-950 border-2 border-pink-400/60 flex items-center justify-center text-4xl shadow-lg">
                {loadedDuel.creatorAvatar}
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  ⚔️ ¡Te han retado!
                </span>
                <h2 className="text-xl font-black text-white mt-0.5">{loadedDuel.creatorName}</h2>
                {loadedDuel.creatorTitle && (
                  <span className="inline-block mt-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200">
                    {loadedDuel.creatorTitle}
                  </span>
                )}
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-2xl px-4 py-3 w-full flex items-center justify-around">
                <div>
                  <div className="text-xl font-black text-emerald-300">{loadedDuel.creatorScore}/5</div>
                  <div className="text-[10px] text-slate-400">Aciertos rival</div>
                </div>
                <div className="w-px h-8 bg-slate-800" />
                <div>
                  <div className="text-xl font-black text-cyan-300">{fmtSec(loadedDuel.creatorTimeMs)}</div>
                  <div className="text-[10px] text-slate-400">Tiempo rival</div>
                </div>
              </div>
            </div>

            {!isAuthenticated && (
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Tu nombre para el marcador
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Ej. Carlos"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-pink-400 rounded-2xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleAcceptDuel}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 hover:from-pink-500 hover:to-cyan-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-2xl glow-pink transition active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>¡Aceptar Duelo y Jugar las 5 Canciones!</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5 my-auto">
            <div className="bg-gradient-to-r from-pink-950/60 via-slate-900 to-amber-950/50 border border-pink-500/35 rounded-3xl p-4 text-xs text-slate-200 leading-relaxed">
              <strong className="text-amber-300">¿Cómo funciona?</strong> Juega 5 canciones seguidas contra el reloj. Al terminar te damos un <strong>link de WhatsApp</strong> para que tu amigo juegue <strong>exactamente las mismas 5 canciones</strong> y vean quién gana.
            </div>

            {!isAuthenticated && (
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Tu nombre (aparecerá en el reto)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Ej. Esteban"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-pink-400 rounded-2xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            )}

            {/* Genre + Decade filters */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-pink-400" />
                  Elige el Mix del Duelo
                </span>
                <span className="text-[10px] text-slate-400">
                  {selectedGenreIds.length === 0 ? 'Todos' : `${selectedGenreIds.length} géneros`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedGenreIds([])}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    selectedGenreIds.length === 0
                      ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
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
                      onClick={() =>
                        setSelectedGenreIds((prev) =>
                          prev.includes(g.id) ? prev.filter((x) => x !== g.id) : [...prev, g.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {g.icon ? `${g.icon} ` : ''}
                      {g.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800/80">
                {DECADE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedDecadeId(preset.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      selectedDecadeId === preset.id
                        ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-2xl px-3 py-2 text-center font-semibold">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleStartNewDuel}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 hover:from-amber-400 hover:to-purple-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-2xl glow-pink transition active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
              <span>{loading ? 'Preparando 5 canciones...' : 'Jugar y Crear Link de Reto'}</span>
            </button>
          </div>
        )}
      </MobileContainer>
    );
  }

  // 2. CREATED DUEL — SHARE LINK SCREEN
  if (phase === 'created' && createdShare) {
    return (
      <MobileContainer variant="narrow" className="px-5 py-8 justify-center items-center gap-4">
        <div className="w-full bg-gradient-to-br from-slate-900 via-pink-950/40 to-slate-900 border border-pink-500/45 rounded-3xl p-6 text-center flex flex-col items-center gap-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center shadow-xl">
            <Swords className="w-8 h-8 text-slate-950" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-white">¡Reto Listo! ({createdShare.score}/5)</h2>
            <p className="text-xs text-slate-400 mt-1">
              Tiempo: <strong>{fmtSec(createdShare.timeMs)}</strong> • Manda el link por WhatsApp
            </p>
          </div>

          <div className="text-2xl tracking-[0.25em] bg-slate-950/90 border border-slate-800 rounded-2xl px-5 py-3 w-full">
            {results.map((ok) => (ok ? '🟩' : '🟥')).join('')}
          </div>

          <div className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-cyan-300 truncate">{createdShare.shareUrl}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(createdShare.shareUrl).catch(() => {});
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0"
              title="Copiar link"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={handleShareCreatedDuel}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
          >
            {shareFeedback ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{shareFeedback || 'Enviar Reto por WhatsApp'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs text-slate-400 hover:text-white font-semibold"
          >
            Volver al Inicio
          </button>
        </div>
      </MobileContainer>
    );
  }

  // 3. HEAD-TO-HEAD VERDICT SCREEN
  if (phase === 'verdict' && verdict) {
    const won = verdict.outcome === 'challenger';
    const tied = verdict.outcome === 'tie';

    return (
      <MobileContainer variant="narrow" className="px-5 py-8 justify-center items-center gap-4">
        <div className="w-full bg-gradient-to-br from-slate-900 via-purple-950/50 to-slate-900 border border-amber-400/45 rounded-3xl p-5 text-center flex flex-col items-center gap-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center shadow-xl">
            <Trophy className="w-8 h-8 text-slate-950" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-white">
              {won ? '¡GANASTE EL DUELO!' : tied ? '¡EMPATE CARDÍACO!' : `Ganó ${verdict.creator.name}`}
            </h2>
            {verdict.xpEarned > 0 && (
              <span className="inline-flex items-center gap-1 mt-1 text-xs font-black text-amber-300">
                <Sparkles className="w-3.5 h-3.5" /> +{verdict.xpEarned} XP ganada
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 w-full">
            {[
              { side: verdict.challenger, label: 'Tú', highlight: won },
              { side: verdict.creator, label: 'Rival', highlight: verdict.outcome === 'creator' },
            ].map(({ side, label, highlight }) => (
              <div
                key={label}
                className={`rounded-2xl p-3 border flex flex-col items-center gap-1 ${
                  highlight
                    ? 'bg-amber-500/15 border-amber-400/60'
                    : 'bg-slate-950/85 border-slate-800'
                }`}
              >
                <span className="text-2xl">{side.avatar}</span>
                <div className="text-xs font-black text-white truncate max-w-full">{side.name}</div>
                {side.title && (
                  <span className="text-[9px] text-purple-300 font-semibold truncate max-w-full">
                    {side.title}
                  </span>
                )}
                <div className="text-xl font-black text-cyan-300">{side.score}/5</div>
                <div className="text-sm tracking-widest">
                  {side.results.map((ok) => (ok ? '🟩' : '🟥')).join('')}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {fmtSec(side.timeMs)}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleShareVerdict}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg"
          >
            {shareFeedback ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{shareFeedback || 'Compartir Marcador'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetConfetti();
              setDuelCode('');
              setLoadedDuel(null);
              setVerdict(null);
              setCreatedShare(null);
              setPhase('intro');
            }}
            className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-xs"
          >
            ⚔️ Crear un Duelo de Revancha
          </button>

          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs text-slate-400 hover:text-white font-semibold"
          >
            Volver al Inicio
          </button>
        </div>
      </MobileContainer>
    );
  }

  // 4. ACTIVE 5-ROUND GAMEPLAY
  return (
    <MobileContainer variant="narrow" className="px-4 py-4 justify-between gap-3">
      <header className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <button
          onClick={() => {
            stop();
            resetConfetti();
            onBackToHome();
          }}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5">
          {[0, 1, 2, 3, 4].map((idx) => {
            const val = results[idx];
            return (
              <div
                key={idx}
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black border ${
                  val === true
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                    : val === false
                      ? 'bg-rose-500/25 border-rose-400 text-rose-300'
                      : idx === roundIdx
                        ? 'bg-pink-500/25 border-pink-400 text-pink-200 scale-105'
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                }`}
              >
                {val === true ? '✓' : val === false ? '✗' : idx + 1}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="text-[11px] font-black text-pink-300 bg-pink-500/15 border border-pink-500/35 px-2.5 py-1 rounded-xl">
            ⚔️ 1v1
          </div>
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
            title="Instrucciones"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {showHelp && (
        <div className="bg-slate-900/95 border border-pink-500/40 rounded-2xl p-3 text-xs text-slate-300">
          Escucha cada canción, toca el espacio <strong>+</strong> donde creas que va su año y pulsa <strong>Confirmar</strong>. Gana quien acierte más de las 5 canciones (desempate por tiempo).
        </div>
      )}

      {currentSong && (
        <div className="flex-1 flex flex-col justify-between gap-3">
          <AudioBar
            isPlaying={isPlaying}
            progress={progress}
            currentTime={currentTime}
            onTogglePlay={isRevealed ? undefined : toggle}
            showPlayButton={!isRevealed}
          />

          <div className="flex flex-col items-center justify-center gap-2 my-auto">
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
                      ¡Acertaste! ({currentSong.release_year})
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      Era de {currentSong.release_year}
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
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 disabled:opacity-40 text-white font-black text-sm shadow-xl glow-pink transition active:scale-[0.98]"
            >
              {selectedSlot === null ? 'Toca un espacio en tu timeline' : 'Confirmar Posición'}
            </button>
          ) : (
            <button
              disabled={loading}
              onClick={handleNext}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 disabled:opacity-50 text-slate-950 font-black text-sm shadow-xl transition active:scale-[0.98]"
            >
              {loading
                ? 'Guardando resultado...'
                : roundIdx + 1 < songs.length
                  ? `Siguiente Canción (${roundIdx + 2}/5)`
                  : isAcceptMode
                    ? 'Ver Ganador del Duelo'
                    : 'Generar Link del Reto'}
            </button>
          )}
        </div>
      )}
    </MobileContainer>
  );
};

import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Flame,
  Calendar,
  CheckCircle2,
  XCircle,
  Share2,
  Sparkles,
  Trophy,
  Check,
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
import { fireConfetti, resetConfetti } from '../lib/confetti';
import { playCorrect, playWrong, playVictory, playTap } from '../lib/soundFx';
import { shareMatchResult } from '../lib/share';
import { Song, TimelineCard } from '../types';

interface DailyChallengeScreenProps {
  onBackToHome: () => void;
}

interface DailyApiPayload {
  date: string;
  challengeNumber: number;
  alreadyCompleted: boolean;
  dailyStreak: number;
  savedResult: {
    score: number;
    total: number;
    results: boolean[];
    xpAwarded: number;
  } | null;
  anchorSong: Song | null;
  songs: Song[];
}

function isValidPlacement(timeline: TimelineCard[], slotIndex: number, year: number): boolean {
  const prev = slotIndex > 0 ? timeline[slotIndex - 1] : null;
  const next = slotIndex < timeline.length ? timeline[slotIndex] : null;
  if (prev && year < prev.year) return false;
  if (next && year > next.year) return false;
  return true;
}

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({ onBackToHome }) => {
  const { user, isAuthenticated, authFetch, refreshUser } = useAuth();
  const { isPlaying, progress, currentTime, playSong, stop, toggle } = useAudioPlayer();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<DailyApiPayload | null>(null);

  const [timeline, setTimeline] = useState<TimelineCard[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const [finalSummary, setFinalSummary] = useState<{
    score: number;
    total: number;
    results: boolean[];
    xpAwarded: number;
    dailyStreak: number;
  } | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const loadDaily = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/daily');
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.error || 'No se pudo cargar el Reto Diario.');
        return;
      }
      setChallenge(data);
      if (data.alreadyCompleted && data.savedResult) {
        setFinished(true);
        setResults(data.savedResult.results || []);
        setFinalSummary({
          score: data.savedResult.score,
          total: data.savedResult.total || 5,
          results: data.savedResult.results || [],
          xpAwarded: data.savedResult.xpAwarded || 0,
          dailyStreak: data.dailyStreak || 0,
        });
      } else if (data.anchorSong) {
        setTimeline([
          {
            song_id: data.anchorSong.id,
            title: data.anchorSong.title,
            artist: data.anchorSong.artist,
            year: data.anchorSong.release_year,
            cover_url: data.anchorSong.cover_url,
          },
        ]);
        setRoundIdx(0);
        setResults([]);
        setSelectedSlot(null);
        setIsRevealed(false);
        setLastCorrect(null);
        setFinished(false);
      }
    } catch {
      setError('Sin conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    loadDaily();
    return () => {
      stop();
      resetConfetti();
    };
  }, [loadDaily, stop]);

  const currentSong = challenge?.songs?.[roundIdx] || null;

  // Auto-play song when round changes
  useEffect(() => {
    if (!finished && !isRevealed && currentSong?.preview_url) {
      playSong(currentSong.preview_url, currentSong.title, currentSong.artist);
    }
  }, [roundIdx, finished, isRevealed, currentSong?.id, currentSong?.preview_url, currentSong?.title, currentSong?.artist, playSong]);

  const handleConfirm = () => {
    if (selectedSlot === null || !currentSong || isRevealed) return;
    stop();
    const ok = isValidPlacement(timeline, selectedSlot, currentSong.release_year);
    setLastCorrect(ok);
    setIsRevealed(true);
    const nextResults = [...results, ok];
    setResults(nextResults);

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
    if (!challenge) return;

    if (roundIdx + 1 < challenge.songs.length) {
      playTap();
      setRoundIdx((i) => i + 1);
      setSelectedSlot(null);
      setIsRevealed(false);
      setLastCorrect(null);
      return;
    }

    // Completed all 5 daily songs -> persist & award XP
    setFinished(true);
    playVictory();
    fireConfetti('victory');

    try {
      const res = await authFetch('/api/daily/complete', {
        method: 'POST',
        body: JSON.stringify({ results }),
      });
      const data = await res.json().catch(() => null);
      if (data?.success) {
        setFinalSummary({
          score: data.score,
          total: data.total || 5,
          results: data.results || results,
          xpAwarded: data.xpAwarded || 0,
          dailyStreak: data.dailyStreak || 1,
        });
        await refreshUser();
      } else {
        const localScore = results.filter(Boolean).length;
        setFinalSummary({
          score: localScore,
          total: 5,
          results,
          xpAwarded: 15 + localScore * 20 + (localScore === 5 ? 50 : 0),
          dailyStreak: (challenge.dailyStreak || 0) + 1,
        });
      }
    } catch {
      const localScore = results.filter(Boolean).length;
      setFinalSummary({
        score: localScore,
        total: 5,
        results,
        xpAwarded: 15 + localScore * 20 + (localScore === 5 ? 50 : 0),
        dailyStreak: (challenge.dailyStreak || 0) + 1,
      });
    }
  };

  const handleShare = async () => {
    if (!challenge || !finalSummary) return;
    const grid = finalSummary.results.map((ok) => (ok ? '🟩' : '🟥')).join('');
    const streakLine = finalSummary.dailyStreak > 1 ? ` • 🔥 Racha: ${finalSummary.dailyStreak} días` : '';
    const text = `🎵 EraSpin Diario #${challenge.challengeNumber} — ${finalSummary.score}/${finalSummary.total}${streakLine}\n${grid}\n¿Puedes superarme?`;
    const outcome = await shareMatchResult({
      title: `EraSpin Diario #${challenge.challengeNumber}`,
      text,
      url: 'https://eraspin.app',
    });
    if (outcome === 'copied') {
      setShareFeedback('¡Resultado copiado para pegar en WhatsApp!');
      setTimeout(() => setShareFeedback(null), 2600);
    } else if (outcome === 'shared') {
      setShareFeedback('¡Compartido!');
      setTimeout(() => setShareFeedback(null), 2000);
    }
  };

  if (loading) {
    return (
      <MobileContainer variant="narrow" className="px-5 py-10 justify-center items-center gap-3">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
        <p className="text-xs font-bold text-slate-300">Preparando el Reto Diario...</p>
      </MobileContainer>
    );
  }

  if (error || !challenge) {
    return (
      <MobileContainer variant="narrow" className="px-5 py-10 justify-center items-center gap-4 text-center">
        <p className="text-sm text-rose-300 font-semibold">{error || 'Reto Diario no disponible.'}</p>
        <button
          onClick={onBackToHome}
          className="px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
        >
          Volver al Inicio
        </button>
      </MobileContainer>
    );
  }

  return (
    <MobileContainer variant="game" className="px-4 sm:px-6 lg:px-8 py-4 justify-between lg:justify-start gap-3 lg:gap-4">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <button
          onClick={() => {
            stop();
            resetConfetti();
            onBackToHome();
          }}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
          aria-label="Volver"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center">
          <div className="text-xs font-black tracking-wider uppercase bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 bg-clip-text text-transparent flex items-center justify-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            EraSpin Diario #{challenge.challengeNumber}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">{challenge.date}</div>
        </div>

        <button
          onClick={() => setShowHelp((v) => !v)}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
          title="Instrucciones"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </header>

      {showHelp && (
        <div className="bg-slate-900/95 border border-amber-500/40 rounded-2xl p-3 text-xs text-slate-300 space-y-1">
          <p className="font-bold text-amber-300">Cómo funciona el Reto Diario:</p>
          <p>Todos los jugadores reciben hoy las mismas 5 canciones. Ubícalas en orden cronológico, suma XP extra y comparte tu cuadrito de resultados.</p>
        </div>
      )}

      {/* Progress Strip */}
      <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl px-3.5 py-2">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2, 3, 4].map((idx) => {
            const val = (finalSummary?.results ?? results)[idx];
            const isCurrent = !finished && idx === roundIdx;
            return (
              <div
                key={idx}
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black border transition-all ${
                  val === true
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                    : val === false
                      ? 'bg-rose-500/25 border-rose-400 text-rose-300'
                      : isCurrent
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 scale-105'
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                }`}
              >
                {val === true ? '✓' : val === false ? '✗' : idx + 1}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1 text-xs font-black text-orange-300 bg-orange-500/15 border border-orange-500/30 px-2.5 py-1 rounded-xl">
          <Flame className="w-3.5 h-3.5 text-orange-400" />
          <span>{finalSummary?.dailyStreak ?? challenge.dailyStreak}</span>
        </div>
      </div>

      {/* Main Body */}
      {finished && finalSummary ? (
        <div className="my-auto mx-auto w-full max-w-[540px] bg-gradient-to-br from-slate-900 via-purple-950/40 to-slate-900 border border-amber-500/40 rounded-3xl p-6 text-center flex flex-col items-center gap-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center shadow-xl">
            <Trophy className="w-8 h-8 text-slate-950" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-white">
              {finalSummary.score === 5
                ? '¡PERFECTO 5/5!'
                : finalSummary.score >= 3
                  ? `¡Muy bien! ${finalSummary.score}/5`
                  : `Completado ${finalSummary.score}/5`}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Vuelve mañana para un nuevo set de 5 canciones.
            </p>
          </div>

          {/* Wordle-style shareable grid */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl px-5 py-3.5 flex flex-col items-center gap-2 w-full">
            <div className="text-2xl tracking-[0.25em]">
              {finalSummary.results.map((ok) => (ok ? '🟩' : '🟥')).join('')}
            </div>
            <div className="flex items-center gap-3 text-xs font-bold pt-1">
              <span className="text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> +{finalSummary.xpAwarded} XP
              </span>
              <span className="text-orange-300 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> Racha: {finalSummary.dailyStreak}{' '}
                {finalSummary.dailyStreak === 1 ? 'día' : 'días'}
              </span>
            </div>
          </div>

          <button
            onClick={handleShare}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
          >
            {shareFeedback ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{shareFeedback || 'Compartir Resultado'}</span>
          </button>

          <ShareResultImageButton
            className="w-full"
            filename={`eraspin-diario-${challenge.challengeNumber}.png`}
            options={{
              modeBadge: `EraSpin Diario #${challenge.challengeNumber}`,
              headline: `${finalSummary.score} / ${finalSummary.total}`,
              subline: finalSummary.results.map((ok) => (ok ? '🟩' : '🟥')).join(' '),
              playerName: user?.displayName || 'Jugador EraSpin',
              playerAvatar: user?.avatar || '🎵',
              playerLevel: user?.level,
              stats: [
                { label: 'Racha', value: `🔥 ${finalSummary.dailyStreak}d` },
                { label: 'XP Ganada', value: `+${finalSummary.xpAwarded}` },
                { label: 'Fecha', value: challenge.date.slice(5) },
              ],
              accentFrom: '#f59e0b',
              accentTo: '#ec4899',
            }}
          />

          <button
            onClick={onBackToHome}
            className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
          >
            Volver al Inicio
          </button>
        </div>
      ) : (
        currentSong && (
          <div className="flex-1 flex flex-col justify-between lg:justify-center gap-3 lg:gap-5">
            {/* Audio Player */}
            <AudioBar
              isPlaying={isPlaying}
              progress={progress}
              currentTime={currentTime}
              onTogglePlay={isRevealed ? undefined : toggle}
              showPlayButton={!isRevealed}
            />

            {/* Responsive Desktop Stage: Vinyl Card left + Wide Timeline right on lg+ */}
            <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[260px_1fr] lg:items-center gap-3 lg:gap-6">
              {/* Mystery / Revealed Vinyl Card */}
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
                          ¡Acertaste! ({currentSong.release_year})
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          Era del año {currentSong.release_year}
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

              {/* Chronological Timeline + CTA Column */}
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

                {/* Primary CTA */}
                {!isRevealed ? (
                  <button
                    disabled={selectedSlot === null}
                    onClick={handleConfirm}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-600 hover:from-pink-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-sm shadow-xl glow-pink transition active:scale-[0.98]"
                  >
                    {selectedSlot === null ? 'Toca un espacio en tu timeline' : 'Confirmar Posición'}
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-slate-950 font-black text-sm shadow-xl transition active:scale-[0.98]"
                  >
                    {roundIdx + 1 < challenge.songs.length ? `Siguiente Canción (${roundIdx + 2}/5)` : 'Ver Resultado Final'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </MobileContainer>
  );
};

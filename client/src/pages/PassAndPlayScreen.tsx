import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Users, Trophy, Sparkles, CheckCircle2, XCircle, RotateCcw, Volume2 } from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { VinylCard } from '../components/VinylCard';
import { TimelineTrack } from '../components/TimelineTrack';
import { AudioBar } from '../components/AudioBar';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { TriviaInstrumentModal } from '../components/TriviaInstrumentModal';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';
import { LocalPlayer, Song, TimelineCard, Genre } from '../types';
import { getApiUrl } from '../config/api';

interface PassAndPlayScreenProps {
  onBackToHome: () => void;
}

const AVATARS = ['🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥'];

export const PassAndPlayScreen: React.FC<PassAndPlayScreenProps> = ({ onBackToHome }) => {
  // Game setup state
  const [isSettingUp, setIsSettingUp] = useState(true);
  const [playerNames, setPlayerNames] = useState<string[]>(['Jugador 1', 'Jugador 2']);
  const [selectedAvatars, setSelectedAvatars] = useState<string[]>(['🎵', '🎸']);
  const [targetCards, setTargetCards] = useState<number>(6); // First to 6 cards wins
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);

  // Active game state
  const [players, setPlayers] = useState<LocalPlayer[]>([]);
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [isHandoff, setIsHandoff] = useState(false);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);

  // Deck of songs
  const [songsDeck, setSongsDeck] = useState<Song[]>([]);
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);

  // Round turn evaluation state
  const [isRevealed, setIsRevealed] = useState(false);
  const [turnResult, setTurnResult] = useState<{
    correct: boolean;
    actualYear: number;
    title: string;
    artist: string;
  } | null>(null);

  // Turn Phase: 'music' (listening & picking slot) -> 'trivia_extra' (+30s extra time to guess title/artist) -> 'revealed'
  const [turnPhase, setTurnPhase] = useState<'music' | 'trivia_extra' | 'revealed'>('music');
  const [triviaExtraTimeLeft, setTriviaExtraTimeLeft] = useState(30);

  // Winner state
  const [winner, setWinner] = useState<LocalPlayer | null>(null);

  // Trivia announcement state
  const [awardNotification, setAwardNotification] = useState<TriviaAwardNotification | null>(null);

  // Audio player hook
  const { isPlaying, progress, currentTime, playSong, stop, toggle } = useAudioPlayer();

  // Fetch genres on mount
  useEffect(() => {
    async function loadGenres() {
      try {
        const res = await fetch(getApiUrl('/api/genres'));
        const json = await res.json();
        if (json.success) setGenres(json.data);
      } catch (err) {
        console.warn('Could not load genres:', err);
      }
    }
    loadGenres();
  }, []);

  // Fetch songs whenever genre changes or on start
  useEffect(() => {
    async function loadSongs() {
      try {
        const genreParam = selectedGenreId ? `&genre_id=${selectedGenreId}` : '';
        const res = await fetch(getApiUrl(`/api/songs/random?limit=60${genreParam}&_t=${Date.now()}`));
        const json = await res.json();
        if (json.success && json.data.length > 0) {
          const shuffled = [...json.data].sort(() => Math.random() - 0.5);
          setSongsDeck(shuffled);
        }
      } catch (err) {
        console.warn('Could not fetch songs from backend:', err);
      }
    }
    loadSongs();
  }, [selectedGenreId]);

  // Add player
  const addPlayer = () => {
    if (playerNames.length < 8) {
      const nextIdx = playerNames.length;
      setPlayerNames([...playerNames, `Jugador ${nextIdx + 1}`]);
      setSelectedAvatars([...selectedAvatars, AVATARS[nextIdx % AVATARS.length]]);
    }
  };

  // Remove player
  const removePlayer = (idx: number) => {
    if (playerNames.length > 2) {
      setPlayerNames(playerNames.filter((_, i) => i !== idx));
      setSelectedAvatars(selectedAvatars.filter((_, i) => i !== idx));
    }
  };

  // Start game
  const startGame = () => {
    if (songsDeck.length === 0) return;

    // Shuffle deck thoroughly so every single game starts with completely unpredictable songs
    const activeDeck = [...songsDeck];
    for (let i = activeDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = activeDeck[i];
      activeDeck[i] = activeDeck[j];
      activeDeck[j] = temp;
    }
    setSongsDeck(activeDeck);

    // Deal 1 starting card to each player
    let songPtr = 0;
    const initialPlayers: LocalPlayer[] = playerNames.map((name, i) => {
      const starterSong = activeDeck[songPtr % activeDeck.length];
      songPtr++;

      return {
        id: `p_${i}`,
        name: name.trim() || `Jugador ${i + 1}`,
        avatar: selectedAvatars[i] || '🎵',
        score: 0,
        instruments: [],
        timeline: [
          {
            song_id: starterSong.id,
            title: starterSong.title,
            artist: starterSong.artist,
            year: starterSong.release_year,
            cover_url: starterSong.cover_url,
          },
        ],
      };
    });

    setPlayers(initialPlayers);
    setCurrentSongIndex(songPtr);
    setCurrentSong(activeDeck[songPtr % activeDeck.length]);
    setActivePlayerIndex(0);
    setIsSettingUp(false);
    setIsHandoff(true); // Prompt handoff to player 1
  };

  // Begin active turn after handoff
  const startTurn = () => {
    setIsHandoff(false);
    setIsRevealed(false);
    setTurnPhase('music');
    setTurnResult(null);
    setSelectedSlotIndex(null);
    setTriviaExtraTimeLeft(30);

    if (currentSong) {
      playSong(currentSong.preview_url || '', currentSong.title, currentSong.artist);
    }
  };

  // Transition to Trivia Extra Time (+30s)
  const handleTransitionToTriviaExtra = () => {
    stop();
    setTurnPhase('trivia_extra');
    setTriviaExtraTimeLeft(30);
  };

  // When 30s music ends naturally during 'music' phase, auto-transition to Trivia Extra (+30s)!
  useEffect(() => {
    if (turnPhase === 'music' && progress >= 100) {
      handleTransitionToTriviaExtra();
    }
  }, [turnPhase, progress]);

  // 30s Countdown timer during Trivia Extra Time
  useEffect(() => {
    if (turnPhase !== 'trivia_extra') return;

    const interval = setInterval(() => {
      setTriviaExtraTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleEvaluateFinal();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [turnPhase, selectedSlotIndex, currentSong, players, activePlayerIndex]);

  // Final evaluation of timeline placement
  const handleEvaluateFinal = () => {
    if (!currentSong || turnPhase === 'revealed') return;
    stop();
    setTurnPhase('revealed');
    setIsRevealed(true);

    const slotIndex = selectedSlotIndex;
    const activePlayer = players[activePlayerIndex];
    const timeline = activePlayer.timeline;
    const year = currentSong.release_year;

    // If no slot was chosen before time ran out, it's a miss
    if (slotIndex === null) {
      setTurnResult({
        correct: false,
        actualYear: year,
        title: currentSong.title,
        artist: currentSong.artist,
      });
      return;
    }

    // Chronological validation
    let isCorrect = true;
    if (slotIndex > 0) {
      if (timeline[slotIndex - 1].year > year) isCorrect = false;
    }
    if (slotIndex < timeline.length) {
      if (timeline[slotIndex].year < year) isCorrect = false;
    }

    setTurnResult({
      correct: isCorrect,
      actualYear: year,
      title: currentSong.title,
      artist: currentSong.artist,
    });

    if (isCorrect) {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 },
      });

      const newCard: TimelineCard = {
        song_id: currentSong.id,
        title: currentSong.title,
        artist: currentSong.artist,
        year: currentSong.release_year,
        cover_url: currentSong.cover_url,
      };

      const updatedTimeline = [...timeline];
      updatedTimeline.splice(slotIndex, 0, newCard);

      const updatedPlayers = [...players];
      updatedPlayers[activePlayerIndex] = {
        ...activePlayer,
        score: activePlayer.score + 100,
        timeline: updatedTimeline,
      };
      setPlayers(updatedPlayers);

      if (updatedTimeline.length >= targetCards) {
        setTimeout(() => {
          setWinner(updatedPlayers[activePlayerIndex]);
          confetti({ particleCount: 160, spread: 90 });
        }, 1200);
      }
    }
  };

  // Instrument Trivia Handlers with Live Announcement
  const handleAddInstrument = (inst: string, matchedType: 'title' | 'artist', text: string) => {
    const updated = [...players];
    const p = updated[activePlayerIndex];
    p.instruments = [...(p.instruments || []), inst];
    setPlayers(updated);

    // Trigger visual celebration banner!
    setAwardNotification({
      id: Date.now().toString(),
      playerName: p.name,
      avatar: p.avatar,
      typeName: matchedType === 'title' ? 'la Canción' : 'el Artista',
      instrument: inst,
      matchedAnswer: text,
    });

    // Auto-dismiss after 4.5s
    setTimeout(() => {
      setAwardNotification((curr) => curr?.instrument === inst ? null : curr);
    }, 4500);
  };

  const handleUseClue = () => {
    const updated = [...players];
    const p = updated[activePlayerIndex];
    if (p.instruments && p.instruments.length >= 3) {
      p.instruments = p.instruments.slice(3);
      setPlayers(updated);
    }
  };

  const handleUseWildcard = () => {
    if (!currentSong || isRevealed) return;
    const updated = [...players];
    const p = updated[activePlayerIndex];
    if (!p.instruments || p.instruments.length < 3) return;

    // Deduct 3 instruments
    p.instruments = p.instruments.slice(3);
    stop();

    // Automatically locate chronological position
    const year = currentSong.release_year;
    let targetIdx = 0;
    while (targetIdx < p.timeline.length && p.timeline[targetIdx].year <= year) {
      targetIdx++;
    }

    const newCard: TimelineCard = {
      song_id: currentSong.id,
      title: currentSong.title,
      artist: currentSong.artist,
      year: currentSong.release_year,
      cover_url: currentSong.cover_url,
    };

    p.timeline.splice(targetIdx, 0, newCard);
    p.score += 150;
    setPlayers(updated);

    setIsRevealed(true);
    setTurnResult({
      correct: true,
      actualYear: year,
      title: currentSong.title,
      artist: currentSong.artist,
    });

    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });

    if (p.timeline.length >= targetCards) {
      setTimeout(() => {
        setWinner(p);
        confetti({ particleCount: 180, spread: 90 });
      }, 1200);
    }
  };

  // Next player's turn
  const nextTurn = () => {
    const nextSongIdx = (currentSongIndex + 1) % songsDeck.length;
    setCurrentSongIndex(nextSongIdx);
    setCurrentSong(songsDeck[nextSongIdx]);

    const nextPIdx = (activePlayerIndex + 1) % players.length;
    setActivePlayerIndex(nextPIdx);

    setIsRevealed(false);
    setTurnResult(null);
    setSelectedSlotIndex(null);
    setIsHandoff(true);
  };

  const activePlayer = players[activePlayerIndex];

  // 1. SETUP SCREEN
  if (isSettingUp) {
    return (
      <MobileContainer className="px-5 py-6 justify-between">
        <header className="flex items-center justify-between pb-3 border-b border-slate-800">
          <button
            onClick={onBackToHome}
            className="w-8 h-8 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <h2 className="font-bold text-sm text-pink-400 uppercase tracking-wider">
              Pass & Play
            </h2>
            <span className="text-[10px] text-slate-400">1 celular para todos</span>
          </div>
          <div className="w-8" />
        </header>

        <div className="flex flex-col gap-4 my-auto overflow-y-auto max-h-[70vh] py-2 no-scrollbar">
          <div className="text-center">
            <span className="text-2xl font-black text-slate-100">Configura los Jugadores</span>
            <p className="text-xs text-slate-400 mt-1">
              De 2 a 8 participantes que se irán pasando el teléfono
            </p>
          </div>

          {/* Players List */}
          <div className="space-y-2.5">
            {playerNames.map((name, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-2.5 rounded-2xl"
              >
                {/* Avatar Picker */}
                <button
                  type="button"
                  onClick={() => {
                    const currentAvatarIdx = AVATARS.indexOf(selectedAvatars[idx]);
                    const nextAvatar = AVATARS[(currentAvatarIdx + 1) % AVATARS.length];
                    const nextAvatars = [...selectedAvatars];
                    nextAvatars[idx] = nextAvatar;
                    setSelectedAvatars(nextAvatars);
                  }}
                  className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl shrink-0 border border-slate-700/60 active:scale-95 transition-transform"
                  title="Toca para cambiar avatar"
                >
                  {selectedAvatars[idx]}
                </button>

                {/* Nickname input */}
                <input
                  type="text"
                  maxLength={16}
                  value={name}
                  onChange={(e) => {
                    const nextNames = [...playerNames];
                    nextNames[idx] = e.target.value;
                    setPlayerNames(nextNames);
                  }}
                  placeholder={`Jugador ${idx + 1}`}
                  className="w-full bg-transparent text-sm font-semibold text-slate-100 placeholder-slate-500 focus:outline-none"
                />

                {/* Remove button */}
                {playerNames.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removePlayer(idx)}
                    className="text-slate-500 hover:text-red-400 text-xs px-2 py-1"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add player button */}
          {playerNames.length < 8 && (
            <button
              onClick={addPlayer}
              className="w-full py-2.5 rounded-xl border border-dashed border-slate-700 text-xs font-semibold text-slate-400 hover:border-pink-500/60 hover:text-pink-400 transition-colors flex items-center justify-center gap-2"
            >
              + Agregar otro jugador
            </button>
          )}

          {/* Genre Selection */}
          {genres.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Catálogo Musical</span>
                <span className="text-[10px] text-pink-400 font-semibold">
                  {genres.find(g => g.id === selectedGenreId)?.name || 'Todos los Géneros'}
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
                {genres.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGenreId(g.slug === 'all' ? null : g.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all ${
                      (selectedGenreId === g.id) || (!selectedGenreId && g.slug === 'all')
                        ? 'border-pink-500 bg-pink-950/60 text-pink-300 glow-pink'
                        : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span>{g.icon}</span>
                    <span>{g.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Target cards rule */}
          <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex items-center justify-between mt-2">
            <div>
              <span className="text-xs font-bold text-slate-300 block">Meta para Ganar</span>
              <span className="text-[10px] text-slate-500">Cartas correctas en tu timeline</span>
            </div>
            <div className="flex items-center gap-2">
              {[4, 6, 8].map((n) => (
                <button
                  key={n}
                  onClick={() => setTargetCards(n)}
                  className={`w-8 h-8 rounded-lg font-bold text-xs transition-colors ${
                    targetCards === n
                      ? 'bg-pink-600 text-white glow-pink'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={startGame}
          disabled={songsDeck.length === 0}
          className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold py-3.5 rounded-2xl text-sm shadow-xl glow-pink transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {songsDeck.length === 0 ? 'Cargando canciones...' : '¡Comenzar Partida!'}
        </button>
      </MobileContainer>
    );
  }

  // 2. WINNER SCREEN
  if (winner) {
    return (
      <MobileContainer className="px-5 py-6 justify-between items-center text-center">
        <div className="w-full flex justify-end">
          <button
            onClick={onBackToHome}
            className="text-xs text-slate-400 hover:text-white"
          >
            Salir al Menú
          </button>
        </div>

        <div className="my-auto flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.5, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            className="w-24 h-24 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center text-5xl shadow-2xl glow-amber mb-4"
          >
            🏆
          </motion.div>

          <span className="text-xs uppercase font-bold tracking-widest text-amber-400">
            ¡Tenemos un Campeón!
          </span>
          <h2 className="text-3xl font-black text-slate-100 mt-1">
            {winner.name}
          </h2>
          <p className="text-xs text-slate-400 mt-2">
            ¡Ha completado {winner.timeline.length} canciones en orden cronológico perfecto!
          </p>

          {/* Winner Timeline Showcase */}
          <div className="w-full mt-6 max-h-48 overflow-x-auto flex gap-2 p-2">
            {winner.timeline.map((card, i) => (
              <div key={i} className="flex-shrink-0">
                <VinylCard
                  size="compact"
                  title={card.title}
                  artist={card.artist}
                  year={card.year}
                  coverUrl={card.cover_url}
                  isRevealed={true}
                />
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            setWinner(null);
            setIsSettingUp(true);
          }}
          className="w-full bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold py-3.5 rounded-2xl text-sm shadow-xl glow-pink"
        >
          Jugar Otra Vez
        </button>
      </MobileContainer>
    );
  }

  // 3. HANDOFF SCREEN ("Pásale el teléfono a...")
  if (isHandoff && activePlayer) {
    return (
      <MobileContainer className="px-5 py-6 justify-between items-center text-center">
        <div className="w-full flex items-center justify-between text-xs text-slate-400">
          <span>Ronda Activa</span>
          <button onClick={onBackToHome} className="hover:text-red-400">
            Terminar
          </button>
        </div>

        <div className="my-auto flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-28 h-28 rounded-full bg-gradient-to-tr from-pink-600 to-purple-600 flex items-center justify-center text-5xl shadow-2xl glow-pink mb-4"
          >
            {activePlayer.avatar}
          </motion.div>

          <span className="text-xs uppercase font-bold tracking-widest text-pink-400">
            ¡Es el turno de!
          </span>
          <h2 className="text-3xl font-black text-slate-100 mt-1">
            {activePlayer.name}
          </h2>
          <p className="text-xs text-slate-400 mt-2 max-w-[260px]">
            Pásale el celular sin que los demás vean la pantalla para comenzar su turno.
          </p>

          <div className="mt-4 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
            Cartas acumuladas: <strong className="text-pink-400">{activePlayer.timeline.length}</strong> / {targetCards}
          </div>
        </div>

        <button
          onClick={startTurn}
          className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold py-3.5 rounded-2xl text-sm shadow-xl glow-pink transition-all active:scale-[0.98] flex items-center justify-center gap-2"
        >
          <Volume2 className="w-4 h-4" />
          ¡Tengo el teléfono, jugar!
        </button>
      </MobileContainer>
    );
  }

  // 4. ACTIVE GAMEPLAY SCREEN
  return (
    <MobileContainer className="justify-between px-3 pt-3 pb-8 overflow-y-auto">
      {/* Top Status Bar */}
      <header className="w-full flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="text-xl">{activePlayer?.avatar}</span>
          <div>
            <h3 className="font-bold text-xs text-slate-100 leading-none">
              {activePlayer?.name}
            </h3>
            <span className="text-[10px] text-pink-400 font-medium">
              Meta: {activePlayer?.timeline.length}/{targetCards} cartas
            </span>
          </div>
        </div>

        {/* Score and turn counter */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
            Pts: {activePlayer?.score}
          </span>
        </div>
      </header>

      {/* Audio progress bar or Extra Trivia Countdown */}
      <div className="w-full px-1 my-1">
        {turnPhase === 'music' ? (
          <AudioBar
            isPlaying={isPlaying}
            progress={progress}
            currentTime={currentTime}
            duration={30}
            onTogglePlay={toggle}
            showPlayButton={true}
          />
        ) : turnPhase === 'trivia_extra' ? (
          <div className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-950/80 via-purple-950/80 to-pink-950/80 border border-amber-500/60 shadow-xl glow-amber flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl animate-pulse">⏱️</span>
              <div>
                <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider">
                  ¡Tiempo Extra de Trivia!
                </h4>
                <p className="text-[10px] text-slate-300">
                  Adivina Canción y Artista antes de revelar
                </p>
              </div>
            </div>
            <div className="px-3 py-1 rounded-xl bg-slate-950/80 border border-amber-400 font-mono font-black text-amber-300 text-sm">
              {triviaExtraTimeLeft}s
            </div>
          </div>
        ) : null}
      </div>

      {/* Trivia & Instrument Deck (Always Open & Prominent) */}
      <div className="w-full px-1 mb-1">
        <TriviaInstrumentModal
          currentSong={currentSong}
          instruments={activePlayer?.instruments || []}
          onAddInstrument={handleAddInstrument}
          onUseClue={handleUseClue}
          onUseWildcard={handleUseWildcard}
          disabled={turnPhase === 'revealed'}
          alwaysOpen={true}
        />
      </div>

      {/* Center: Vinyl Mystery Card or Revealed Result */}
      <div className="w-full flex flex-col items-center justify-center my-auto py-1">
        <VinylCard
          size="normal"
          title={currentSong?.title}
          artist={currentSong?.artist}
          year={currentSong?.release_year}
          coverUrl={currentSong?.cover_url}
          isRevealed={turnPhase === 'revealed'}
        />

        {/* Turn evaluation banner */}
        <AnimatePresence>
          {turnResult && turnPhase === 'revealed' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`mt-2 px-3 py-1.5 rounded-xl border flex items-center gap-2 text-xs font-bold shadow-lg ${
                turnResult.correct
                  ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-500 text-rose-300'
              }`}
            >
              {turnResult.correct ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>¡Acertaste! Se agrega a tu timeline</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-400" />
                  <span>¡Fallaste! Era de {turnResult.actualYear}</span>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Trivia Instrument Live Announcement Banner */}
      <TriviaAnnouncementBanner
        notification={awardNotification}
        onDismiss={() => setAwardNotification(null)}
      />

      {/* Bottom: Timeline Track */}
      <div className="w-full bg-slate-900/80 border-t border-slate-800/80 rounded-t-3xl pt-2 pb-2 backdrop-blur-md">
        <TimelineTrack
          timeline={activePlayer?.timeline || []}
          selectedIndex={selectedSlotIndex}
          onSelectSlot={(idx) => {
            if (turnPhase === 'music') {
              setSelectedSlotIndex(idx);
            }
          }}
          disabled={turnPhase !== 'music'}
        />

        {/* Action / Helper bar */}
        <div className="px-4 pb-2 pt-1">
          {turnPhase === 'music' ? (
            selectedSlotIndex === null ? (
              <div className="w-full py-2.5 px-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-200 text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-inner">
                <span className="text-cyan-400 animate-pulse">🎯</span>
                <span>Toca un espacio <strong className="text-cyan-300 font-black">(+)</strong> donde crees que va la canción</span>
              </div>
            ) : (
              <button
                onClick={handleEvaluateFinal}
                className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>✓ Corroborar Posición Ahora (o espera a que termine la canción)</span>
              </button>
            )
          ) : turnPhase === 'trivia_extra' ? (
            <button
              onClick={handleEvaluateFinal}
              className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 text-white shadow-xl glow-pink active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
            >
              <span>Terminar Trivia y Revelar Resultado Ahora</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={nextTurn}
              className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white shadow-xl glow-pink active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
            >
              <span>Siguiente Turno</span>
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </MobileContainer>
  );
};

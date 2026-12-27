import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fireConfetti, resetConfetti } from '../lib/confetti';
import { 
  ArrowLeft, Users, Trophy, Sparkles, CheckCircle2, XCircle, RotateCcw, Volume2, 
  Bomb, Swords, ShieldAlert, EyeOff, Heart, Flame, Shield, HelpCircle, Share2, Check
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { VinylCard } from '../components/VinylCard';
import { TimelineTrack } from '../components/TimelineTrack';
import { AudioBar } from '../components/AudioBar';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { TriviaInstrumentModal } from '../components/TriviaInstrumentModal';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';
import { GameModeSelector } from '../components/GameModeSelector';
import { StealCardModal } from '../components/StealCardModal';
import { useFullscreenLandscape } from '../hooks/useFullscreenLandscape';
import { LandscapeFullscreenButton, LandscapePromptBanner } from '../components/LandscapeFullscreenBar';
import { ReportSongButton } from '../components/ReportSongButton';
import { FavoriteSongButton } from '../components/FavoriteSongButton';
import { ModeInstructionsCard, ModeInstructionsModal } from '../components/ModeInstructionsModal';
import { LocalPlayer, Song, TimelineCard, Genre, PartyGameMode, PartyChallengeMode } from '../types';
import { getApiUrl } from '../config/api';
import { DECADE_PRESETS, getDecadePreset } from '../lib/decadeFilters';
import { PartyChallengeSelector, PartyChallengeBanner } from '../lib/partyChallenges';
import { playCorrect, playWrong, playBonus, playVictory, playTap } from '../lib/soundFx';
import { shareMatchResult } from '../lib/share';

interface PassAndPlayScreenProps {
  initialMode?: PartyGameMode;
  onBackToHome: () => void;
}

const AVATARS = ['🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥', '🎺', '🎻', '🪩', '⚡', '👑', '🌟', '🚀', '🦄'];

const CURSED_DECADES = [
  { name: 'Años 60s & 70s', start: 1960, end: 1979, badge: '60s-70s 🎸' },
  { name: 'Años 80s', start: 1980, end: 1989, badge: '80s 🕹️' },
  { name: 'Años 90s', start: 1990, end: 1999, badge: '90s 📼' },
  { name: 'Años 2000s', start: 2000, end: 2009, badge: '2000s 💿' },
  { name: 'Años 2010s', start: 2010, end: 2019, badge: '2010s 📱' },
  { name: 'Años 2020s+', start: 2020, end: 2030, badge: '2020s+ ⚡' },
];

export const PassAndPlayScreen: React.FC<PassAndPlayScreenProps> = ({ initialMode = 'classic', onBackToHome }) => {
  // Game setup state
  const [isSettingUp, setIsSettingUp] = useState(true);
  const [gameMode, setGameMode] = useState<PartyGameMode>(initialMode);
  const [playerNames, setPlayerNames] = useState<string[]>(['Jugador 1', 'Jugador 2']);
  const [selectedAvatars, setSelectedAvatars] = useState<string[]>(['🎵', '🎸']);
  const [targetCards, setTargetCards] = useState<number>(6); // First to 6 cards wins
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>([]);
  const [selectedDecadeId, setSelectedDecadeId] = useState<string>('all');
  const [partyChallengeMode, setPartyChallengeMode] = useState<PartyChallengeMode>('off');
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  // Active game state
  const [players, setPlayers] = useState<LocalPlayer[]>([]);
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [isHandoff, setIsHandoff] = useState(false);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);

  // Deck of songs
  const [songsDeck, setSongsDeck] = useState<Song[]>([]);
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);

  // Mode Specific States
  // 1. Bomba de tiempo
  const [bombSecondsLeft, setBombSecondsLeft] = useState(10);
  const [bombExploded, setBombExploded] = useState(false);

  // 2. Robo de épocas
  const [canSteal, setCanSteal] = useState(false);
  const [isStealModalOpen, setIsStealModalOpen] = useState(false);

  // 3. Década prohibida
  const [cursedDecade, setCursedDecade] = useState<typeof CURSED_DECADES[0] | null>(null);
  const [cursedTrapTriggered, setCursedTrapTriggered] = useState(false);
  const [sabotageSuccess, setSabotageSuccess] = useState<boolean | null>(null);

  // 4. Pistas Cómplices
  const [coopStep, setCoopStep] = useState<'giver' | 'guesser'>('giver');

  // 5. Salto Cuántico
  const [isYearsIlluminated, setIsYearsIlluminated] = useState(false);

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

  // Clear any active confetti burst on screen unmount
  useEffect(() => () => resetConfetti(), []);

  // Fullscreen & Landscape orientation hook
  const {
    isFullscreen,
    isLandscape,
    rotateHint,
    enterFullscreenLandscape,
    toggleFullscreenLandscape,
  } = useFullscreenLandscape();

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

  // Fetch songs whenever genre mix or decade filter changes (up to 200 unique songs!)
  useEffect(() => {
    async function loadSongs() {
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
        const json = await res.json();
        if (json.success && json.data.length > 0) {
          const deck = [...json.data];
          for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = deck[i];
            deck[i] = deck[j];
            deck[j] = tmp;
          }
          setSongsDeck(deck);
        }
      } catch (err) {
        console.warn('Could not fetch songs from backend:', err);
      }
    }
    loadSongs();
  }, [selectedGenreIds, selectedDecadeId]);

  // Add player
  const addPlayer = () => {
    if (playerNames.length < 16) {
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

    // Shuffle deck thoroughly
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
        lives: 3,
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
    setBombExploded(false);
    setCursedTrapTriggered(false);
    setSabotageSuccess(null);
    setBombSecondsLeft(10);
    setCanSteal(false);
    setCoopStep('giver');

    // Pick Cursed Decade for this turn if in cursed_decade mode
    if (gameMode === 'cursed_decade') {
      const randomDecade = CURSED_DECADES[Math.floor(Math.random() * CURSED_DECADES.length)];
      setCursedDecade(randomDecade);
    }

    if (currentSong) {
      playSong(currentSong.preview_url || '', currentSong.title, currentSong.artist);
    }
  };

  // Transition to Trivia Extra Time (+30s)
  const handleTransitionToTriviaExtra = () => {
    if (gameMode === 'bomb') {
      // In bomb mode, no extra trivia time: it explodes on timeout!
      handleBombExplode('timeout');
      return;
    }
    stop();
    setTurnPhase('trivia_extra');
    setTriviaExtraTimeLeft(30);
  };

  // When 30s music ends naturally during 'music' phase, auto-transition to Trivia Extra (+30s)!
  useEffect(() => {
    if (turnPhase === 'music' && progress >= 100 && gameMode !== 'bomb') {
      handleTransitionToTriviaExtra();
    }
  }, [turnPhase, progress, gameMode]);

  // 10s Countdown Timer for Bomba de Tiempo
  useEffect(() => {
    if (gameMode !== 'bomb' || turnPhase !== 'music' || isHandoff || isSettingUp || !currentSong) return;

    const interval = setInterval(() => {
      setBombSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleBombExplode('timeout');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameMode, turnPhase, isHandoff, isSettingUp, currentSong, players, activePlayerIndex]);

  // Handle Bomb Explosion (Timeout or Wrong Placement in Bomb mode)
  const handleBombExplode = (reason: 'timeout' | 'wrong_placement') => {
    stop();
    setBombExploded(true);
    setTurnPhase('revealed');
    setIsRevealed(true);

    const updatedPlayers = [...players];
    const p = { ...updatedPlayers[activePlayerIndex] };
    p.lives = Math.max(0, (p.lives ?? 3) - 1);
    updatedPlayers[activePlayerIndex] = p;
    setPlayers(updatedPlayers);

    setTurnResult({
      correct: false,
      actualYear: currentSong?.release_year || 0,
      title: currentSong?.title || '',
      artist: currentSong?.artist || '',
    });

    // Check survivors
    const survivors = updatedPlayers.filter((pl) => (pl.lives ?? 0) > 0);
    if (survivors.length === 1 && updatedPlayers.length > 1) {
      setTimeout(() => {
        setWinner(survivors[0]);
        playVictory();
        fireConfetti('victory');
      }, 1500);
    }
  };

  // Handle Sabotage button in Cursed Decade mode
  const handleSabotage = () => {
    if (!currentSong || !cursedDecade || turnPhase === 'revealed') return;
    stop();

    const year = currentSong.release_year;
    const isActuallyCursed = year >= cursedDecade.start && year <= cursedDecade.end;

    setTurnPhase('revealed');
    setIsRevealed(true);

    if (isActuallyCursed) {
      // Detected the trap correctly!
      setSabotageSuccess(true);
      const updated = [...players];
      const p = updated[activePlayerIndex];
      p.score += 200;
      p.instruments = [...(p.instruments || []), '🎷'];
      setPlayers(updated);

      setTurnResult({
        correct: true,
        actualYear: year,
        title: currentSong.title,
        artist: currentSong.artist,
      });

      playBonus();
      fireConfetti('bonus', { y: 0.6 });
    } else {
      playWrong();
      // False alarm! Song was not cursed
      setSabotageSuccess(false);
      setTurnResult({
        correct: false,
        actualYear: year,
        title: currentSong.title,
        artist: currentSong.artist,
      });
    }
  };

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

    const slotIndex = selectedSlotIndex;
    const activePlayer = players[activePlayerIndex];
    const timeline = activePlayer.timeline;
    const year = currentSong.release_year;

    // Check if Cursed Decade trap was stepped into
    if (gameMode === 'cursed_decade' && cursedDecade && (year >= cursedDecade.start && year <= cursedDecade.end)) {
      setCursedTrapTriggered(true);
      setTurnPhase('revealed');
      setIsRevealed(true);
      setTurnResult({
        correct: false,
        actualYear: year,
        title: currentSong.title,
        artist: currentSong.artist,
      });
      return;
    }

    // If no slot was chosen before time ran out, it's a miss (or bomb explodes)
    if (slotIndex === null) {
      if (gameMode === 'bomb') {
        handleBombExplode('timeout');
        return;
      }
      setTurnPhase('revealed');
      setIsRevealed(true);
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

    if (!isCorrect && gameMode === 'bomb') {
      handleBombExplode('wrong_placement');
      return;
    }

    setTurnPhase('revealed');
    setIsRevealed(true);
    setTurnResult({
      correct: isCorrect,
      actualYear: year,
      title: currentSong.title,
      artist: currentSong.artist,
    });

    if (isCorrect) {
      // In Steal mode, unlock ability to steal a card!
      if (gameMode === 'steal') {
        setCanSteal(true);
      }

      playCorrect();
      fireConfetti('correct', { y: 0.7 });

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
          playVictory();
          fireConfetti('victory');
        }, 1200);
      }
    } else {
      playWrong();
    }
  };

  // Instrument Trivia Handlers with Live Announcement
  const handleAddInstrument = (inst: string, _matchedType: 'both', text: string) => {
    const updated = [...players];
    const p = updated[activePlayerIndex];
    p.instruments = [...(p.instruments || []), inst];

    // In Bomb mode (3 lives), reaching 3 instruments while missing a life automatically recovers +1 ❤️!
    let recoveredLife = false;
    if (gameMode === 'bomb' && p.instruments.length >= 3 && (p.lives ?? 3) < 3) {
      p.instruments = p.instruments.slice(3);
      p.lives = (p.lives ?? 3) + 1;
      recoveredLife = true;
    }

    setPlayers(updated);

    // In steal mode, hitting trivia also unlocks steal token!
    if (gameMode === 'steal') {
      setCanSteal(true);
    }

    const notifId = `${Date.now()}_${p.id}`;
    // Trigger visual celebration banner!
    setAwardNotification({
      id: notifId,
      playerName: p.name,
      avatar: p.avatar,
      typeName: recoveredLife ? '❤️ ¡+1 Vida Recuperada!' : 'Canción y Artista',
      instrument: recoveredLife ? '❤️' : inst,
      matchedAnswer: recoveredLife
        ? `¡Juntó 3 instrumentos y recuperó 1 vida! (${p.lives} ❤️)`
        : text,
    });

    // Auto-dismiss after 4.5s
    setTimeout(() => {
      setAwardNotification((curr) => (curr?.id === notifId ? null : curr));
    }, 4500);
  };

  // Steal Card Action
  const handleStealCard = (targetPlayerId: string, cardIndex: number) => {
    const updatedPlayers = [...players];
    const targetIdx = updatedPlayers.findIndex((p) => p.id === targetPlayerId);
    if (targetIdx === -1) return;

    const targetPlayer = updatedPlayers[targetIdx];
    const activePlayer = updatedPlayers[activePlayerIndex];

    // Check if target has an instrument shield!
    if (targetPlayer.instruments && targetPlayer.instruments.length > 0) {
      const shieldUsed = targetPlayer.instruments[0];
      targetPlayer.instruments = targetPlayer.instruments.slice(1);
      setPlayers(updatedPlayers);
      setIsStealModalOpen(false);
      setCanSteal(false);

      setAwardNotification({
        id: Date.now().toString(),
        playerName: targetPlayer.name,
        avatar: targetPlayer.avatar,
        typeName: '🛡️ ¡Escudo Activado!',
        instrument: '🛡️',
        matchedAnswer: `¡Bloqueó el robo de ${activePlayer.name} usando su ${shieldUsed}!`,
      });
      return;
    }

    // Steal successful! Remove from target
    const [stolenCard] = targetPlayer.timeline.splice(cardIndex, 1);
    if (!stolenCard) return;

    // Insert into active player's timeline in chronological order
    let insertIdx = 0;
    while (
      insertIdx < activePlayer.timeline.length &&
      activePlayer.timeline[insertIdx].year <= stolenCard.year
    ) {
      insertIdx++;
    }
    activePlayer.timeline.splice(insertIdx, 0, stolenCard);
    activePlayer.score += 100;

    setPlayers(updatedPlayers);
    setIsStealModalOpen(false);
    setCanSteal(false);

    setAwardNotification({
      id: Date.now().toString(),
      playerName: activePlayer.name,
      avatar: activePlayer.avatar,
      typeName: '⚔️ ¡Robo Exitoso!',
      instrument: '⚔️',
      matchedAnswer: `¡Le arrebató "${stolenCard.title}" a ${targetPlayer.name}!`,
    });

    playBonus();
    fireConfetti('bonus', { y: 0.6 });

    if (activePlayer.timeline.length >= targetCards) {
      setTimeout(() => {
        setWinner(activePlayer);
        playVictory();
        fireConfetti('victory');
      }, 1200);
    }
  };

  // Quantum Jump: Illuminate Years Perk (costs 1 instrument)
  const handleIlluminateYears = () => {
    const activePlayer = players[activePlayerIndex];
    if (!activePlayer.instruments || activePlayer.instruments.length < 1 || isYearsIlluminated) return;

    const updated = [...players];
    updated[activePlayerIndex].instruments = activePlayer.instruments.slice(1);
    setPlayers(updated);

    setIsYearsIlluminated(true);
    setTimeout(() => {
      setIsYearsIlluminated(false);
    }, 6000);

    setAwardNotification({
      id: Date.now().toString(),
      playerName: activePlayer.name,
      avatar: activePlayer.avatar,
      typeName: '💡 ¡Salto Cuántico!',
      instrument: '✨',
      matchedAnswer: '¡Años iluminados en el timeline por 6 segundos!',
    });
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

    playBonus();
    fireConfetti('bonus', { y: 0.6 });

    if (p.timeline.length >= targetCards) {
      setTimeout(() => {
        setWinner(p);
        playVictory();
        fireConfetti('victory');
      }, 1200);
    }
  };

  // Next player's turn
  const nextTurn = () => {
    resetConfetti();
    const nextSongIdx = (currentSongIndex + 1) % songsDeck.length;
    setCurrentSongIndex(nextSongIdx);
    setCurrentSong(songsDeck[nextSongIdx]);

    let nextPIdx = (activePlayerIndex + 1) % players.length;
    // In bomb mode, skip eliminated players
    if (gameMode === 'bomb') {
      let checks = 0;
      while ((players[nextPIdx]?.lives ?? 0) <= 0 && checks < players.length) {
        nextPIdx = (nextPIdx + 1) % players.length;
        checks++;
      }
    }
    setActivePlayerIndex(nextPIdx);

    setIsRevealed(false);
    setTurnResult(null);
    setSelectedSlotIndex(null);
    setBombExploded(false);
    setCursedTrapTriggered(false);
    setSabotageSuccess(null);
    setCanSteal(false);
    setIsHandoff(true);
  };

  const activePlayer = players[activePlayerIndex];
  const partnerPlayer = gameMode === 'coop_partners' && players.length > 1
    ? players[(activePlayerIndex + 1) % players.length]
    : null;

  // 1. SETUP SCREEN
  if (isSettingUp) {
    return (
      <MobileContainer variant="hub" className="px-5 sm:px-8 py-6 justify-between gap-4 pb-10">
        <header className="flex items-center justify-between pb-3 border-b border-slate-800">
          <button
            onClick={onBackToHome}
            className="w-8 h-8 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <h2 className="font-bold text-sm text-pink-400 uppercase tracking-wider">
              Pass & Play (1 Dispositivo)
            </h2>
            <span className="text-[10px] text-slate-400">Elige el modo de juego y los participantes</span>
          </div>
          <div className="w-8" />
        </header>

        <div className="flex flex-col gap-4 py-2">
          {/* Game Mode Selector + Inline Mode Instructions */}
          <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col gap-2.5">
            <GameModeSelector
              selectedMode={gameMode}
              onSelectMode={setGameMode}
            />
            <ModeInstructionsCard mode={gameMode} />
          </div>

          <div className="text-center pt-1">
            <span className="text-xl font-black text-slate-100">Jugadores ({playerNames.length}/16)</span>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {gameMode === 'coop_partners' 
                ? 'Hasta 16 jugadores en parejas alternando pistas y colocación'
                : 'De 2 a 16 participantes que se irán pasando el teléfono'}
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
          {playerNames.length < 16 && (
            <button
              onClick={addPlayer}
              className="w-full py-2.5 rounded-xl border border-dashed border-slate-700 text-xs font-semibold text-slate-400 hover:border-pink-500/60 hover:text-pink-400 transition-colors flex items-center justify-center gap-2"
            >
              + Agregar otro jugador ({playerNames.length}/16)
            </button>
          )}

          {/* Genre Mix Selection (Multi-Select) + Decade Filter */}
          {genres.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-300">Catálogo Musical (Mix)</span>
                <span className="text-[10px] text-pink-400 font-semibold truncate">
                  {selectedGenreIds.length === 0
                    ? 'Todos los Géneros'
                    : selectedGenreIds.length === 1
                      ? genres.find((g) => g.id === selectedGenreIds[0])?.name || '1 género'
                      : `Mix (${selectedGenreIds.length} géneros)`}
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {genres.map((g) => {
                  const isAll = g.slug === 'all';
                  const active = isAll
                    ? selectedGenreIds.length === 0
                    : selectedGenreIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        if (isAll) {
                          setSelectedGenreIds([]);
                        } else {
                          setSelectedGenreIds((prev) =>
                            prev.includes(g.id)
                              ? prev.filter((id) => id !== g.id)
                              : [...prev, g.id]
                          );
                        }
                      }}
                      className={`shrink-0 px-2.5 py-1 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all ${
                        active
                          ? 'border-pink-500 bg-pink-950/60 text-pink-300 glow-pink'
                          : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span>{g.icon}</span>
                      <span>{g.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Decade / Era Range Filter */}
              <div className="pt-1.5 border-t border-slate-800/80 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400">Filtro por Décadas</span>
                  <span className="text-[10px] text-cyan-400 font-semibold">
                    {getDecadePreset(selectedDecadeId).label}
                  </span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {DECADE_PRESETS.map((dec) => (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setSelectedDecadeId(dec.id);
                      }}
                      className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all ${
                        selectedDecadeId === dec.id
                          ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                          : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {dec.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Target cards rule */}
          <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex items-center justify-between">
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

          {/* Optional Party / Family Challenges on Miss */}
          <PartyChallengeSelector
            value={partyChallengeMode}
            onChange={(next) => {
              playTap();
              setPartyChallengeMode(next);
            }}
          />
        </div>

        <button
          onClick={startGame}
          disabled={songsDeck.length === 0}
          className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold py-3.5 rounded-2xl text-sm shadow-xl glow-pink transition-all active:scale-[0.98] disabled:opacity-50 mt-3"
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
            ¡Ha conquistado la partida en el modo {gameMode.replace('_', ' ')}!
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

        <div className="w-full flex flex-col gap-2.5">
          <button
            onClick={async () => {
              const sorted = [...players].sort(
                (a, b) => b.timeline.length - a.timeline.length || b.score - a.score
              );
              const podium = sorted
                .slice(0, 3)
                .map((p, i) => `${i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'} ${p.avatar} ${p.name} (${p.timeline.length} cartas)`)
                .join('\n');
              const outcome = await shareMatchResult({
                title: '¡Resultado de EraSpin!',
                text: `🏆 ¡${winner.avatar} ${winner.name} ganó la partida en EraSpin!\n${podium}\n\n¡Juega gratis con tus amigos!`,
                url: 'https://eraspin.app',
              });
              if (outcome === 'copied') {
                setShareMsg('¡Podio copiado para WhatsApp!');
                setTimeout(() => setShareMsg(null), 2500);
              } else if (outcome === 'shared') {
                setShareMsg('¡Compartido!');
                setTimeout(() => setShareMsg(null), 2000);
              }
            }}
            className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
          >
            {shareMsg ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{shareMsg || 'Compartir Podio'}</span>
          </button>

          <button
            onClick={() => {
              setWinner(null);
              setIsSettingUp(true);
            }}
            className="w-full bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold py-3.5 rounded-2xl text-sm shadow-xl glow-pink"
          >
            Jugar Otra Vez
          </button>
        </div>
      </MobileContainer>
    );
  }

  // 3. HANDOFF SCREEN ("Pásale el teléfono a...")
  if (isHandoff && activePlayer) {
    return (
      <MobileContainer className="px-5 py-6 justify-between items-center text-center">
        <div className="w-full flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono uppercase font-bold text-pink-400">
            Modo: {gameMode === 'bomb' ? '💣 Bomba' : gameMode === 'steal' ? '⚔️ Robo' : gameMode === 'cursed_decade' ? '🎯 Década Prohibida' : gameMode === 'coop_partners' ? '🎪 Parejas' : gameMode === 'quantum_jump' ? '⏳ Salto Cuántico' : '💿 Clásico'}
          </span>
          <button onClick={onBackToHome} className="hover:text-red-400">
            Terminar
          </button>
        </div>

        <div className="my-auto flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className={`w-28 h-28 rounded-full flex items-center justify-center text-5xl shadow-2xl mb-4 ${
              gameMode === 'bomb' 
                ? 'bg-gradient-to-tr from-amber-500 via-rose-600 to-red-600 glow-pink' 
                : 'bg-gradient-to-tr from-pink-600 to-purple-600 glow-pink'
            }`}
          >
            {activePlayer.avatar}
          </motion.div>

          <span className="text-xs uppercase font-bold tracking-widest text-pink-400">
            {gameMode === 'coop_partners' ? '¡Equipo en Turno!' : '¡Es el turno de!'}
          </span>
          <h2 className="text-3xl font-black text-slate-100 mt-1">
            {activePlayer.name}
          </h2>

          {gameMode === 'bomb' && (
            <div className="flex items-center gap-1.5 mt-2 bg-red-950/60 border border-red-500/40 px-3 py-1 rounded-full text-red-300 font-bold text-xs">
              <span>Vidas:</span>
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < (activePlayer.lives ?? 3)
                      ? 'text-red-500 fill-red-500'
                      : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
          )}

          {gameMode === 'coop_partners' && partnerPlayer && (
            <div className="mt-3 px-3.5 py-2 rounded-2xl bg-slate-900 border border-emerald-500/40 text-xs text-slate-300 text-left space-y-1">
              <div>👂 <strong>Cómplice (Oyente):</strong> {activePlayer.name}</div>
              <div>🎯 <strong>Colocador:</strong> {partnerPlayer.name}</div>
              <p className="text-[10px] text-slate-400 italic">
                El cómplice escuchará la canción y dará pistas a su compañero.
              </p>
            </div>
          )}

          <p className="text-xs text-slate-400 mt-3 max-w-[280px]">
            {gameMode === 'bomb'
              ? '¡Cuidado! Solo tendrás 10 segundos para ubicar la canción antes de que la bomba explote.'
              : 'Pásale el celular sin que los demás vean la pantalla para comenzar su turno.'}
          </p>

          <div className="mt-4 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
            Cartas acumuladas: <strong className="text-pink-400">{activePlayer.timeline.length}</strong> / {targetCards}
          </div>
        </div>

        <button
          onClick={startTurn}
          className={`w-full py-3.5 rounded-2xl text-sm font-bold shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-white ${
            gameMode === 'bomb'
              ? 'bg-gradient-to-r from-red-600 to-amber-600 glow-pink'
              : 'bg-gradient-to-r from-pink-600 to-purple-600 glow-pink hover:from-pink-500 hover:to-purple-500'
          }`}
        >
          {gameMode === 'bomb' ? <Bomb className="w-5 h-5 animate-bounce" /> : <Volume2 className="w-4 h-4" />}
          {gameMode === 'bomb' ? '¡Iniciar Speedrun (10s)!' : '¡Tengo el teléfono, jugar!'}
        </button>
      </MobileContainer>
    );
  }

  // 4. ACTIVE GAMEPLAY SCREEN
  return (
    <MobileContainer className="justify-between px-3 pt-3 pb-12 gap-1.5">
      {/* Top Status Bar */}
      <header className="w-full flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-2xl shrink-0">{activePlayer?.avatar}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-extrabold text-sm text-slate-100 leading-none truncate">
                {activePlayer?.name}
              </h3>
              {gameMode === 'bomb' && (
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < (activePlayer?.lives ?? 3)
                          ? 'text-red-500 fill-red-500'
                          : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            <span className="text-xs text-pink-400 font-semibold block mt-0.5">
              Meta: {activePlayer?.timeline.length}/{targetCards} cartas
            </span>
          </div>
        </div>

        {/* Mode, Score, Instructions & Fullscreen/Horizontal button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowInstructionsModal(true)}
            className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-cyan-300 flex items-center justify-center transition"
            title="Instrucciones del modo"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          {gameMode === 'steal' && canSteal && (
            <button
              onClick={() => setIsStealModalOpen(true)}
              className="text-xs font-black bg-cyan-600 text-slate-950 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md glow-cyan animate-pulse"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>¡Robar!</span>
            </button>
          )}

          {gameMode === 'quantum_jump' && (
            <button
              onClick={handleIlluminateYears}
              disabled={(activePlayer?.instruments.length ?? 0) < 1 || isYearsIlluminated}
              className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border transition-all ${
                isYearsIlluminated
                  ? 'bg-amber-400 text-slate-950 border-amber-300 glow-amber'
                  : (activePlayer?.instruments.length ?? 0) >= 1
                  ? 'bg-purple-950 text-purple-300 border-purple-500 hover:bg-purple-900 cursor-pointer'
                  : 'bg-slate-900 text-slate-600 border-slate-800 opacity-60'
              }`}
              title="Gasta 1 instrumento para ver los años por 6 segundos"
            >
              <span>💡</span>
              <span>{isYearsIlluminated ? '¡Iluminado!' : 'Iluminar (1 🎷)'}</span>
            </button>
          )}

          <span className="text-xs font-mono font-bold text-slate-300 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800">
            Pts: {activePlayer?.score}
          </span>

          <LandscapeFullscreenButton
            isFullscreen={isFullscreen}
            isLandscape={isLandscape}
            onToggle={toggleFullscreenLandscape}
          />
        </div>
      </header>

      {/* Portrait -> Landscape Fullscreen Suggestion Banner */}
      <LandscapePromptBanner
        isFullscreen={isFullscreen}
        isLandscape={isLandscape}
        rotateHint={rotateHint}
        onEnterFullscreenLandscape={enterFullscreenLandscape}
      />

      {/* Special Mode Banners */}
      {/* 1. Bomba de tiempo ticker */}
      {gameMode === 'bomb' && turnPhase === 'music' && (
        <div className="w-full px-1 my-1">
          <div className="w-full py-1.5 px-3 rounded-2xl bg-gradient-to-r from-red-950/90 via-amber-950/80 to-red-950/90 border border-red-500/60 shadow-lg glow-pink flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-2">
              <Bomb className="w-4 h-4 text-red-400 animate-spin-slow" />
              <span className="text-xs font-black text-red-200 uppercase tracking-wider">
                ¡Bomba de Tiempo!
              </span>
            </div>
            <div className="px-2.5 py-0.5 rounded-xl bg-red-900/80 border border-red-400 font-mono font-black text-red-200 text-sm">
              {bombSecondsLeft}s
            </div>
          </div>
        </div>
      )}

      {/* 2. Cursed Decade banner & Sabotage button */}
      {gameMode === 'cursed_decade' && cursedDecade && (
        <div className="w-full px-1 my-1">
          <div className="w-full py-1.5 px-3 rounded-2xl bg-gradient-to-r from-purple-950/90 via-rose-950/80 to-purple-950/90 border border-purple-500/60 shadow-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <div>
                <span className="text-[10px] text-purple-300 font-bold block uppercase leading-none">
                  Década Maldita:
                </span>
                <span className="text-xs font-black text-rose-300">
                  {cursedDecade.name} ({cursedDecade.badge})
                </span>
              </div>
            </div>
            {turnPhase === 'music' && (
              <button
                onClick={handleSabotage}
                className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-[10px] uppercase shadow-md active:scale-95 transition-transform flex items-center gap-1"
              >
                <span>🚨</span>
                <span>¡Sabotaje!</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Co-op Partners Step Indicator */}
      {gameMode === 'coop_partners' && partnerPlayer && (
        <div className="w-full px-1 my-1">
          <div className="w-full py-1.5 px-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-[11px] text-emerald-200 flex items-center justify-between">
            {coopStep === 'giver' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <span>👂</span>
                  <span><strong>{activePlayer?.name}:</strong> Tararea o da pistas</span>
                </div>
                {turnPhase === 'music' && (
                  <button
                    onClick={() => {
                      stop();
                      setCoopStep('guesser');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-[10px]"
                  >
                    Pasar al Colocador 👉
                  </button>
                )}
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <span>🎯</span>
                <span><strong>{partnerPlayer.name}:</strong> Ubica la carta con las pistas</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Audio progress bar or Extra Trivia Countdown */}
      <div className="w-full px-1 my-1">
        {turnPhase === 'music' ? (
          <AudioBar
            isPlaying={isPlaying}
            progress={gameMode === 'bomb' ? ((10 - bombSecondsLeft) / 10) * 100 : progress}
            currentTime={currentTime}
            duration={gameMode === 'bomb' ? 10 : 30}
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

      {/* Trivia & Instrument Deck (Collapsed until user taps "¿Te la sabes?") */}
      <div className="w-full px-1 mb-1">
        <TriviaInstrumentModal
          currentSong={currentSong}
          instruments={activePlayer?.instruments || []}
          onAddInstrument={handleAddInstrument}
          onUseClue={handleUseClue}
          onUseWildcard={handleUseWildcard}
          disabled={turnPhase === 'revealed'}
          alwaysOpen={false}
        />
      </div>

      {/* Responsive Body: Stacked in Portrait, Side-by-Side (Vinyl Left + Wide Timeline Right) in Landscape! */}
      <div className="w-full flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-4 landscape:items-center my-auto flex-1">
      {/* Center/Left: Vinyl Mystery Card or Revealed Result */}
      <div className="w-full landscape:col-span-4 flex flex-col items-center justify-center my-auto py-1">
        <VinylCard
          size="normal"
          title={currentSong?.title}
          artist={currentSong?.artist}
          year={currentSong?.release_year}
          displayYear={gameMode === 'quantum_jump' && turnPhase !== 'revealed' ? '???' : undefined}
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
              className={`mt-2 px-3 py-1.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold shadow-lg text-center ${
                sabotageSuccess === true || (turnResult.correct && !cursedTrapTriggered && !bombExploded)
                  ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-500 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {bombExploded ? (
                  <>
                    <Bomb className="w-4 h-4 text-rose-400" />
                    <span>¡BOOM! La bomba explotó. Pierdes 1 vida.</span>
                  </>
                ) : cursedTrapTriggered ? (
                  <>
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>¡Caíste en la trampa! Era de la Década Prohibida ({cursedDecade?.name}).</span>
                  </>
                ) : sabotageSuccess === true ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>¡Sabotaje Exitoso! Detectaste la trampa (+200 pts y 1 instrumento).</span>
                  </>
                ) : sabotageSuccess === false ? (
                  <>
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span>¡Falsa alarma! Era de {turnResult.actualYear}, no de la Década Prohibida.</span>
                  </>
                ) : turnResult.correct ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>¡Acertaste! Se agrega a tu timeline ({turnResult.actualYear})</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span>¡Fallaste! Era de {turnResult.actualYear}</span>
                  </>
                )}
              </div>
              {currentSong && (
                <div className="mt-1 flex items-center justify-center gap-2 flex-wrap">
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
              )}
              {partyChallengeMode !== 'off' &&
                !(sabotageSuccess === true || (turnResult.correct && !cursedTrapTriggered && !bombExploded)) && (
                  <div className="mt-1.5 w-full">
                    <PartyChallengeBanner
                      mode={partyChallengeMode}
                      seed={(currentSong?.id || 1) + currentSongIndex + activePlayerIndex}
                      playerName={activePlayer?.name}
                    />
                  </div>
                )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ModeInstructionsModal
        mode={gameMode}
        isOpen={showInstructionsModal}
        onClose={() => setShowInstructionsModal(false)}
      />

      {/* Trivia Instrument Live Announcement Banner */}
      <TriviaAnnouncementBanner
        notification={awardNotification}
        onDismiss={() => setAwardNotification(null)}
      />

      {/* Steal Card Modal (Robo de Épocas) */}
      {activePlayer && (
        <StealCardModal
          isOpen={isStealModalOpen}
          onClose={() => setIsStealModalOpen(false)}
          activePlayer={activePlayer}
          rivals={players.filter((p) => p.id !== activePlayer.id)}
          onStealCard={handleStealCard}
        />
      )}

      {/* Bottom / Right in Landscape: Timeline Track */}
      <div className="w-full landscape:col-span-8 bg-slate-900/80 border-t landscape:border border-slate-800/80 rounded-t-3xl landscape:rounded-3xl pt-2 pb-2 backdrop-blur-md">
        <TimelineTrack
          timeline={activePlayer?.timeline || []}
          selectedIndex={selectedSlotIndex}
          hideYears={gameMode === 'quantum_jump' && !isYearsIlluminated}
          revealedCardIds={isYearsIlluminated ? (activePlayer?.timeline.map((c) => c.song_id) || []) : undefined}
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
              <div className="w-full py-3 px-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-100 text-sm font-bold text-center flex items-center justify-center gap-1.5 shadow-inner">
                <span className="text-cyan-400 animate-pulse">🎯</span>
                <span>Toca un espacio <strong className="text-cyan-300 font-black">(+)</strong> donde crees que va la canción</span>
              </div>
            ) : (
              <button
                onClick={handleEvaluateFinal}
                className="w-full py-3.5 rounded-2xl text-sm font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>✓ Corroborar Posición Ahora</span>
              </button>
            )
          ) : turnPhase === 'trivia_extra' ? (
            <button
              onClick={handleEvaluateFinal}
              className="w-full py-3.5 rounded-2xl text-sm font-black bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 text-white shadow-xl glow-pink active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
            >
              <span>Terminar Trivia y Revelar Resultado Ahora</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex gap-2">
              {gameMode === 'steal' && canSteal && (
                <button
                  onClick={() => setIsStealModalOpen(true)}
                  className="flex-1 py-3.5 rounded-2xl text-sm font-black bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-1.5 transition-all uppercase tracking-wider"
                >
                  <Swords className="w-4 h-4" />
                  <span>⚔️ Robar Carta</span>
                </button>
              )}
              <button
                onClick={nextTurn}
                className="flex-1 py-3.5 rounded-2xl text-sm font-black bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white shadow-xl glow-pink active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
              >
                <span>Siguiente Turno</span>
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
      </div>
    </MobileContainer>
  );
};

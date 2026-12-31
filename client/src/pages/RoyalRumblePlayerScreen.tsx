import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fireConfetti, resetConfetti } from '../lib/confetti';
import {
  ArrowLeft,
  Clock,
  Heart,
  Trophy,
  CheckCircle2,
  XCircle,
  Volume2,
  Sparkles,
  Skull,
  Wand2,
  Lightbulb,
  Music2,
  Bomb,
  Swords,
  ShieldAlert,
  Headphones,
  HelpCircle,
  Share2,
  Check,
  Users,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { VinylCard } from '../components/VinylCard';
import { AvatarVisual } from '../components/AvatarVisual';
import { getNameStyleClass } from '../lib/lobbyFrames';
import { TimelineTrack } from '../components/TimelineTrack';
import { AudioBar } from '../components/AudioBar';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { RoomState, RemotePlayer, TimelineCard } from '../types';
import { Socket } from 'socket.io-client';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';
import { StealCardModal } from '../components/StealCardModal';
import { getRumbleModeMeta } from '../components/RumbleModeSelector';
import { useFullscreenLandscape } from '../hooks/useFullscreenLandscape';
import { LandscapeFullscreenButton, LandscapePromptBanner } from '../components/LandscapeFullscreenBar';
import { ReportSongButton } from '../components/ReportSongButton';
import { FavoriteSongButton } from '../components/FavoriteSongButton';
import { ModeInstructionsModal } from '../components/ModeInstructionsModal';
import { InviteFriendsModal } from '../components/InviteFriendsModal';
import { PartyChallengeBanner } from '../lib/partyChallenges';
import {
  LiveReactionsOverlay,
  LiveReactionBar,
  LiveReactionEvent,
} from '../components/LiveReactionsOverlay';
import { useAuth } from '../context/AuthContext';
import { playCorrect, playWrong, playBonus, playVictory } from '../lib/soundFx';
import { getLobbyFrame } from '../lib/lobbyFrames';
import { shareMatchResult } from '../lib/share';

interface RoyalRumblePlayerScreenProps {
  socket: Socket | null;
  initialCode?: string;
  autoJoin?: boolean;
  onBackToHome: () => void;
}

const AVATARS = ['🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥', '🎺', '🎻', '🪩', '⚡', '👑', '🌟', '🚀', '🦄'];

export const RoyalRumblePlayerScreen: React.FC<RoyalRumblePlayerScreenProps> = ({
  socket,
  initialCode = '',
  autoJoin = false,
  onBackToHome,
}) => {
  const { user, isAuthenticated } = useAuth();
  const [showInviteModal, setShowInviteModal] = useState(false);
  // Join form state
  const [isJoined, setIsJoined] = useState(false);
  const [code, setCode] = useState(initialCode);
  const [nickname, setNickname] = useState(() => user?.displayName || '');
  const [selectedAvatar, setSelectedAvatar] = useState(() => user?.avatar || '🎵');
  const [joinError, setJoinError] = useState<string | null>(null);
  const autoJoinedRef = React.useRef(false);

  // Player & Room state
  const [player, setPlayer] = useState<RemotePlayer | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [roundTimeLeft, setRoundTimeLeft] = useState(25);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [hasLockedIn, setHasLockedIn] = useState(false);

  // Trivia & Instrument State (Hidden until user clicks "¿Te la sabes?")
  const [triviaOpen, setTriviaOpen] = useState(false);
  const [guessTitle, setGuessTitle] = useState('');
  const [guessArtist, setGuessArtist] = useState('');
  const [hasWonInstrument, setHasWonInstrument] = useState(false);
  const [triviaMsg, setTriviaMsg] = useState<{ success: boolean; text: string } | null>(null);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [awardNotification, setAwardNotification] = useState<TriviaAwardNotification | null>(null);
  const [isStealModalOpen, setIsStealModalOpen] = useState(false);
  const [isYearsIlluminated, setIsYearsIlluminated] = useState(false);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [reactions, setReactions] = useState<LiveReactionEvent[]>([]);

  // Round evaluation state
  const [revealedSong, setRevealedSong] = useState<{
    id: number;
    title: string;
    artist: string;
    year: number;
    cover_url: string;
  } | null>(null);
  const [turnResult, setTurnResult] = useState<{
    correct: boolean;
    lives: number;
    timelineCount: number;
    reason?: 'sabotage_success' | 'sabotage_false_alarm' | 'cursed_trap' | 'bomb_exploded';
  } | null>(null);

  const isEliminated = !!player?.isEliminated;
  const {
    isPlaying,
    autoplayBlocked,
    progress,
    currentTime,
    unlockAudio,
    playSong,
    stop: stopAudio,
    toggle: toggleAudio,
  } = useAudioPlayer();
  const [roundAudioUrl, setRoundAudioUrl] = useState<string | null>(null);
  const {
    isFullscreen,
    isLandscape,
    rotateHint,
    enterFullscreenLandscape,
    toggleFullscreenLandscape,
  } = useFullscreenLandscape();

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('room_updated', (updatedRoom: RoomState) => {
      setRoom({ ...updatedRoom });
      if (socket.id && updatedRoom.players[socket.id]) {
        setPlayer({ ...updatedRoom.players[socket.id] });
      }
    });

    socket.on('game_started', (startedRoom: RoomState) => {
      setRoom({ ...startedRoom });
      if (socket.id && startedRoom.players[socket.id]) {
        setPlayer({ ...startedRoom.players[socket.id] });
      }
      setRevealedSong(null);
      setTurnResult(null);
      setHasLockedIn(false);
      setSelectedSlotIndex(null);
    });

    socket.on('round_started', (payload: any) => {
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              status: 'round_active',
              currentRound: payload.roundNumber,
              cursedDecade: payload.cursedDecade ?? prev.cursedDecade,
            }
          : prev
      );
      setRoundTimeLeft(payload.duration || 25);
      setRevealedSong(null);
      setTurnResult(null);
      setHasLockedIn(false);
      setSelectedSlotIndex(null);
      setTriviaOpen(false);
      setTriviaMsg(null);
      setGuessTitle('');
      setGuessArtist('');
      setHasWonInstrument(false);
      setActiveHint(null);
      setRoundAudioUrl(null);
    });

    // When room is in 'all_devices' audio mode, every player receives spoiler-free audio!
    socket.on('play_audio_room', (payload: { previewUrl?: string }) => {
      if (payload?.previewUrl) {
        setRoundAudioUrl(payload.previewUrl);
        playSong(payload.previewUrl);
      }
    });

    socket.on('timer_tick', (payload: { timeLeft: number }) => {
      setRoundTimeLeft(payload.timeLeft);
    });

    socket.on('instrument_awarded', (payload: any) => {
      const notifId = payload.id || `${Date.now()}_${payload.playerName}_${Math.random()}`;
      setAwardNotification({
        id: notifId,
        playerName: payload.playerName,
        avatar: payload.avatar,
        typeName: payload.typeName,
        instrument: payload.instrument,
        matchedAnswer: payload.matchedAnswer,
      });
      playBonus();
      fireConfetti('small', { y: 0.2 });

      setTimeout(() => {
        setAwardNotification((curr) => (curr?.id === notifId ? null : curr));
      }, 5000);
    });

    socket.on('round_evaluated', (payload: any) => {
      setRevealedSong(payload.revealedSong);
      setRoom(payload.roomState);

      if (socket.id) {
        const myResult = payload.results.find((r: any) => r.socketId === socket.id);
        if (myResult) {
          setTurnResult(myResult);
          if (myResult.correct && !payload.isGameOver) {
            playCorrect();
            fireConfetti('correct', { y: 0.7 });
          } else if (!myResult.correct && !payload.isGameOver) {
            playWrong();
          }
        }
        if (payload.roomState.players[socket.id]) {
          setPlayer({ ...payload.roomState.players[socket.id] });
        }
      }

      if (payload.isGameOver) {
        playVictory();
        fireConfetti('victory');
      }
      stopAudio();
    });

    socket.on('reaction_received', (evt: LiveReactionEvent) => {
      if (!evt?.id) return;
      setReactions((prev) => [...prev.slice(-11), evt]);
      window.setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== evt.id));
      }, 2500);
    });

    socket.on('room_restarted', (restartedRoom: RoomState) => {
      resetConfetti();
      stopAudio();
      setRoundAudioUrl(null);
      setRoom({ ...restartedRoom });
      if (socket.id && restartedRoom.players[socket.id]) {
        setPlayer({ ...restartedRoom.players[socket.id] });
      }
      setRevealedSong(null);
      setTurnResult(null);
      setHasLockedIn(false);
      setSelectedSlotIndex(null);
      setTriviaOpen(false);
      setTriviaMsg(null);
      setGuessTitle('');
      setGuessArtist('');
      setHasWonInstrument(false);
      setActiveHint(null);
      setIsStealModalOpen(false);
      setIsYearsIlluminated(false);
    });

    return () => {
      resetConfetti();
      stopAudio();
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('round_started');
      socket.off('play_audio_room');
      socket.off('timer_tick');
      socket.off('instrument_awarded');
      socket.off('reaction_received');
      socket.off('round_evaluated');
      socket.off('room_restarted');
    };
  }, [socket, playSong, stopAudio]);

  // Sync prefill from authenticated profile if user loaded after mount
  useEffect(() => {
    if (user && !isJoined) {
      if (!nickname) setNickname(user.displayName);
      if (selectedAvatar === '🎵' && user.avatar) setSelectedAvatar(user.avatar);
    }
  }, [user, isJoined, nickname, selectedAvatar]);

  // 1-tap auto-join when arriving from a Match Invite or Friend's active room
  useEffect(() => {
    if (!autoJoin || autoJoinedRef.current || isJoined || !socket) return;
    const targetCode = (initialCode || code).trim().toUpperCase();
    const targetName = (user?.displayName || nickname).trim();
    const targetAvatar = user?.avatar || selectedAvatar;
    if (!targetCode || !targetName) return;

    autoJoinedRef.current = true;
    setCode(targetCode);
    setNickname(targetName);
    setSelectedAvatar(targetAvatar);
    setJoinError(null);

    socket.emit(
      'join_room',
      {
        code: targetCode,
        nickname: targetName,
        avatar: targetAvatar,
        avatarEffect: user?.avatarEffect || null,
        nameStyle: user?.equippedNameStyle || null,
        title: user?.equippedTitle || null,
        frame: user?.equippedFrame || null,
        isAlphaFounder: user?.isAlphaFounder !== false,
      },
      (res: any) => {
        if (res?.success) {
          setRoom(res.room);
          setPlayer(res.player);
          setIsJoined(true);
        } else {
          setJoinError(res?.error || 'No se pudo unir a la sala');
        }
      }
    );
  }, [autoJoin, initialCode, code, isJoined, socket, user, nickname, selectedAvatar]);

  // Auto-rejoin room seamlessly if player's socket briefly reconnects mid-match
  useEffect(() => {
    if (!socket || !isJoined || !room?.code) return;
    const targetCode = room.code;
    const targetNick = (player?.nickname || nickname || user?.displayName || '').trim();
    if (!targetNick) return;

    const handleReconnect = () => {
      socket.emit(
        'join_room',
        {
          code: targetCode,
          nickname: targetNick,
          avatar: player?.avatar || selectedAvatar,
          avatarEffect: user?.avatarEffect || null,
          nameStyle: user?.equippedNameStyle || null,
          title: user?.equippedTitle || null,
          frame: user?.equippedFrame || null,
          isAlphaFounder: user?.isAlphaFounder !== false,
        },
        (res: any) => {
          if (res?.success && res.room) {
            setRoom({ ...res.room });
            if (res.player) setPlayer({ ...res.player });
          }
        }
      );
    };

    socket.on('connect', handleReconnect);
    return () => {
      socket.off('connect', handleReconnect);
    };
  }, [socket, isJoined, room?.code, player?.nickname, player?.avatar, nickname, selectedAvatar, user]);

  // Ensure leaving room resets in-game presence cleanly
  useEffect(() => {
    return () => {
      if (socket && room?.code) {
        socket.emit('leave_room', { code: room.code });
      }
    };
  }, [socket, room?.code]);

  // Join Room
  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !code.trim() || !nickname.trim()) return;
    // Unlock HTMLAudioElement inside user gesture so iOS/Safari plays room audio smoothly
    unlockAudio();

    setJoinError(null);
    socket.emit(
      'join_room',
      {
        code: code.trim().toUpperCase(),
        nickname: nickname.trim(),
        avatar: selectedAvatar,
        avatarEffect: user?.avatarEffect || null,
        nameStyle: user?.equippedNameStyle || null,
        title: user?.equippedTitle || null,
        frame: user?.equippedFrame || null,
        isAlphaFounder: user?.isAlphaFounder !== false,
      },
      (res: any) => {
        if (res.success) {
          setRoom(res.room);
          setPlayer(res.player);
          setIsJoined(true);
        } else {
          setJoinError(res.error || 'No se pudo unir a la sala');
        }
      }
    );
  };

  // Select slot in timeline (does not lock immediately; allows changing mind freely)
  const handleSelectSlot = (slotIndex: number) => {
    if (hasLockedIn || isEliminated) return;
    setSelectedSlotIndex(slotIndex);
  };

  // Explicit confirmation if 100% sure and doesn't want to wait for timer
  const handleConfirmPlacement = () => {
    if (!socket || !room || hasLockedIn || selectedSlotIndex === null || isEliminated) return;

    socket.emit('submit_guess', {
      code: room.code,
      targetIndex: selectedSlotIndex,
    });
    setHasLockedIn(true);
  };

  // Auto-submit selected slot when round enters trivia extra OR hits final second (for Bomb mode)
  useEffect(() => {
    if (!socket || !room || hasLockedIn || isEliminated || selectedSlotIndex === null) return;
    const shouldAutoLock =
      room.status === ('round_trivia_extra' as any) ||
      (room.status === 'round_active' && roundTimeLeft <= 1);
    if (shouldAutoLock) {
      socket.emit('submit_guess', {
        code: room.code,
        targetIndex: selectedSlotIndex,
      });
      setHasLockedIn(true);
    }
  }, [socket, room?.status, roundTimeLeft, hasLockedIn, selectedSlotIndex, isEliminated]);

  // Check BOTH Title AND Artist together (95% each — ALL OR NOTHING for 1 instrument!)
  const handleGuessBoth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !room || hasWonInstrument) return;
    if (!guessTitle.trim() || !guessArtist.trim()) {
      setTriviaMsg({
        success: false,
        text: 'Debes escribir tanto el nombre de la canción como el del artista (los 2 o nada).',
      });
      return;
    }

    socket.emit(
      'guess_trivia',
      { code: room.code, title: guessTitle.trim(), artist: guessArtist.trim() },
      (res: any) => {
        if (res.matched) {
          setHasWonInstrument(true);
          setTriviaMsg({ success: true, text: res.message });
        } else {
          setTriviaMsg({ success: false, text: res.message || res.error || 'No coincide' });
        }
      }
    );
  };

  const handleUseClue = () => {
    if (!socket || !room) return;
    socket.emit('use_clue', { code: room.code }, (res: any) => {
      if (res.success) {
        setActiveHint(res.hint);
      } else {
        alert(res.error);
      }
    });
  };

  const handleUseWildcard = () => {
    if (!socket || !room) return;
    socket.emit('use_wildcard', { code: room.code }, (res: any) => {
      if (res.success) {
        setHasLockedIn(true);
        playBonus();
        fireConfetti('bonus', { y: 0.6 });
      } else {
        alert(res.error);
      }
    });
  };

  const handleTriggerSabotage = () => {
    if (!socket || !room || hasLockedIn || isEliminated) return;
    socket.emit('trigger_sabotage', { code: room.code }, (res: any) => {
      if (res?.success) {
        setHasLockedIn(true);
      } else if (res?.error) {
        alert(res.error);
      }
    });
  };

  const handleIlluminateYears = () => {
    if (!socket || !room || isYearsIlluminated) return;
    socket.emit('use_illuminate', { code: room.code }, (res: any) => {
      if (res?.success) {
        setIsYearsIlluminated(true);
        setTimeout(() => setIsYearsIlluminated(false), 6000);
      } else if (res?.error) {
        alert(res.error);
      }
    });
  };

  const handleStealCard = (targetSocketId: string, cardIndex: number) => {
    if (!socket || !room) return;
    socket.emit('steal_card', { code: room.code, targetSocketId, cardIndex }, (res: any) => {
      setIsStealModalOpen(false);
      if (res?.success && !res.blocked) {
        playBonus();
        fireConfetti('bonus', { y: 0.6 });
      }
    });
  };

  const handleUseExtraLife = () => {
    if (!socket || !room) return;
    socket.emit('use_extra_life', { code: room.code }, (res: any) => {
      if (res?.success) {
        playBonus();
        fireConfetti('bonus', { y: 0.5 });
      } else if (res?.error) {
        alert(res.error);
      }
    });
  };

  // 1. JOIN ROOM FORM
  if (!isJoined) {
    return (
      <MobileContainer variant="narrow" className="px-5 py-6 justify-between">
        <header className="flex items-center justify-between pb-3 border-b border-slate-800">
          <button
            onClick={onBackToHome}
            className="w-8 h-8 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <h2 className="font-bold text-sm text-cyan-400 uppercase tracking-wider">
              Unirse a Live Party
            </h2>
            <span className="text-[10px] text-slate-400">Multidispositivo • Hasta 16 jugadores</span>
          </div>
          <div className="w-8" />
        </header>

        <form onSubmit={handleJoin} className="my-auto flex flex-col gap-4 py-2">
          {/* Avatar selector */}
          <div className="flex flex-col items-center">
            <span className="text-xs font-bold text-slate-300 mb-2">Elige tu Avatar</span>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setSelectedAvatar(av)}
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl transition-all ${
                    selectedAvatar === av
                      ? 'bg-cyan-500/20 border-2 border-cyan-400 glow-cyan scale-110'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <AvatarVisual avatar={av} svgSizeClass="w-7 h-7" />
                </button>
              ))}
            </div>
          </div>

          {/* Nickname input */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Tu Nombre / Nickname
            </label>
            <input
              type="text"
              required
              maxLength={15}
              placeholder="Ej. Alex"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-semibold"
            />
          </div>

          {/* Room code input */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Código de Sala (4 letras)
            </label>
            <input
              type="text"
              required
              maxLength={6}
              placeholder="Ej. K7M2"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-3 text-center text-xl tracking-widest font-mono font-bold text-cyan-400 placeholder-slate-600 focus:outline-none focus:border-cyan-400 uppercase"
            />
          </div>

          {joinError && (
            <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-300 text-xs text-center font-semibold">
              {joinError}
            </div>
          )}

          <button
            type="submit"
            disabled={!code.trim() || !nickname.trim()}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black py-3.5 rounded-2xl text-sm shadow-xl glow-cyan transition-all active:scale-[0.98] disabled:opacity-50 mt-2"
          >
            Entrar a la Sala
          </button>
        </form>
      </MobileContainer>
    );
  }

  // 2. LOBBY WAITING FOR HOST TO START
  if (room && room.status === 'waiting') {
    return (
      <MobileContainer variant="hub" className="px-5 py-6 justify-between items-center text-center">
        <LiveReactionsOverlay reactions={reactions} />
        <header className="w-full flex items-center justify-between pb-2 border-b border-slate-800">
          <button onClick={onBackToHome} className="text-xs font-bold text-slate-400 hover:text-white">
            Salir
          </button>
          <span className="text-sm font-mono font-bold text-cyan-400">Sala: {room.code}</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowInstructionsModal(true)}
              className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-cyan-300 flex items-center justify-center transition"
              title="Instrucciones del modo"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <LandscapeFullscreenButton
              isFullscreen={isFullscreen}
              isLandscape={isLandscape}
              onToggle={toggleFullscreenLandscape}
            />
          </div>
        </header>

        <ModeInstructionsModal
          mode={room.rumbleVariant}
          isOpen={showInstructionsModal}
          onClose={() => setShowInstructionsModal(false)}
        />

        <LandscapePromptBanner
          isFullscreen={isFullscreen}
          isLandscape={isLandscape}
          rotateHint={rotateHint}
          onEnterFullscreenLandscape={enterFullscreenLandscape}
        />

        <div className="my-auto flex flex-col items-center">
          {(() => {
            const myFrame = getLobbyFrame(player?.frame || user?.equippedFrame || null);
            return (
              <>
                <div
                  className={`w-24 h-24 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 border-4 flex items-center justify-center text-5xl shadow-2xl mb-3 ${myFrame.avatarRingClass}`}
                >
                  <AvatarVisual
                    avatar={player?.avatar || '🎵'}
                    effect={player?.avatarEffect || user?.avatarEffect}
                    svgSizeClass="w-16 h-16"
                  />
                </div>
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  <h2
                    className={`text-2xl font-black ${getNameStyleClass(
                      player?.nameStyle || user?.equippedNameStyle
                    )}`}
                  >
                    {player?.nickname}
                  </h2>
                  {myFrame.badgeText && (
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${myFrame.badgeClass}`}>
                      {myFrame.badgeText}
                    </span>
                  )}
                </div>
                {player?.title && (
                  <span className="text-xs font-bold text-purple-300 mt-0.5">{player.title}</span>
                )}
              </>
            );
          })()}
          <span className="text-sm text-cyan-400 font-semibold mt-0.5">¡Estás conectado!</span>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <div className="px-3.5 py-1.5 rounded-full bg-pink-500/20 border border-pink-500/40 text-xs font-bold text-pink-300">
              Modo: {getRumbleModeMeta(room.rumbleVariant).shortLabel}
            </div>
            <div className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
              room.audioMode === 'all_devices'
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200'
                : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}>
              {room.audioMode === 'all_devices' ? (
                <>
                  <Headphones className="w-3.5 h-3.5" /> Audio en tu dispositivo
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" /> Audio en dispositivo Host
                </>
              )}
            </div>
          </div>

          <div className="mt-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 max-w-[320px]">
            <p className="text-sm text-slate-200 leading-relaxed">
              {getRumbleModeMeta(room.rumbleVariant).tagline}. El anfitrión iniciará la partida en breve.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5 w-full">
          <LiveReactionBar
            compact
            onSend={(emoji) => socket?.emit('send_reaction', { code: room.code, emoji })}
          />
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="w-full max-w-[320px] py-2.5 rounded-2xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/45 text-cyan-200 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              <Users className="w-4 h-4 text-cyan-400" />
              Invitar Más Amigos a esta Sala
            </button>
          )}
          <div className="text-xs text-slate-400 font-medium">
            Esperando que el Host presione "Iniciar Partida"...
          </div>
        </div>

        <InviteFriendsModal
          isOpen={showInviteModal}
          roomCode={room.code}
          socket={socket}
          onClose={() => setShowInviteModal(false)}
        />
      </MobileContainer>
    );
  }

  // 3. IN-GAME PLAYER VIEW
  const isRoundResult = (room?.status === 'round_result') || !!revealedSong;
  const isTriviaExtra = room?.status === ('round_trivia_extra' as any);
  const isRoundActive = !isRoundResult && (room?.status === 'round_active' || isTriviaExtra);

  const onlineRivals = room
    ? Object.values(room.players)
        .filter((p) => p.socketId !== player?.socketId && !(p.isHost && p.nickname === 'EraSpin TV') && !p.isEliminated)
        .map((p) => ({
          id: p.socketId,
          name: p.nickname,
          avatar: p.avatar,
          score: p.score,
          timeline: p.timeline,
          instruments: p.instruments || [],
        }))
    : [];

  return (
    <MobileContainer className="justify-between lg:justify-start px-3 sm:px-6 pt-3 pb-12 gap-2 lg:gap-4">
      {/* Live Floating Emoji Reactions */}
      <LiveReactionsOverlay reactions={reactions} />

      {/* Real-time Instrument Celebration Announcement */}
      <TriviaAnnouncementBanner
        notification={awardNotification}
        onDismiss={() => setAwardNotification(null)}
      />

      {/* Steal Card Modal for Robo de Épocas */}
      {player && room?.rumbleVariant === 'steal' && (
        <StealCardModal
          isOpen={isStealModalOpen}
          onClose={() => setIsStealModalOpen(false)}
          activePlayer={{
            id: player.socketId,
            name: player.nickname,
            avatar: player.avatar,
            score: player.score,
            timeline: player.timeline,
            instruments: player.instruments || [],
          }}
          rivals={onlineRivals}
          onStealCard={handleStealCard}
        />
      )}

      {/* Top Header */}
      <header className="w-full flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <AvatarVisual
            avatar={player?.avatar || '🎵'}
            effect={player?.avatarEffect || user?.avatarEffect}
            className="text-2xl shrink-0"
            svgSizeClass="w-8 h-8"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3
                className={`font-extrabold text-sm leading-none truncate ${getNameStyleClass(
                  player?.nameStyle || user?.equippedNameStyle
                )}`}
              >
                {player?.nickname}
              </h3>
              {player?.teamName && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-bold">
                  {player.teamName}
                </span>
              )}
            </div>
            <span className="text-xs text-cyan-400 font-semibold block truncate mt-0.5">
              {getRumbleModeMeta(room?.rumbleVariant).shortLabel} • Cartas: {player?.timeline.length}
            </span>
          </div>
        </div>

        {/* Lives/target + Round + Fullscreen/Horizontal button */}
        <div className="flex items-center gap-1.5 shrink-0">
          {room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb' ? (
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-sm font-black text-pink-400">
              <Heart className="w-4 h-4 fill-pink-500" />
              <span>{player?.lives}</span>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-sm font-black text-cyan-400">
              {player?.timeline.length}/{room?.targetCards}
            </div>
          )}

          <div className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-xs font-mono font-bold text-slate-300">
            R{room?.currentRound}
          </div>

          <button
            type="button"
            onClick={() => setShowInstructionsModal(true)}
            className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-cyan-300 flex items-center justify-center transition"
            title="Instrucciones del modo"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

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

      {room?.code && (
        <div className="w-full flex justify-center">
          <LiveReactionBar
            compact
            onSend={(emoji) => socket?.emit('send_reaction', { code: room.code, emoji })}
          />
        </div>
      )}

      {/* Host Audio Notification & Timer */}
      <div className="w-full my-1">
        <div
          className={`w-full rounded-2xl p-2.5 flex items-center justify-between shadow-lg border ${
            room?.rumbleVariant === 'bomb' && isRoundActive
              ? 'bg-gradient-to-r from-red-950/90 via-amber-950/80 to-red-950/90 border-red-500/70 animate-pulse'
              : 'bg-slate-900/90 border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {room?.rumbleVariant === 'bomb' && isRoundActive ? (
              <Bomb className="w-4 h-4 text-red-400 animate-bounce" />
            ) : room?.audioMode === 'all_devices' ? (
              <Headphones className="w-4 h-4 text-cyan-400 animate-pulse" />
            ) : (
              <Volume2 className="w-4 h-4 text-pink-400 animate-pulse" />
            )}
            <span className={`text-[11px] font-semibold ${room?.rumbleVariant === 'bomb' && isRoundActive ? 'text-red-200 font-black uppercase' : 'text-slate-300'}`}>
              {isRoundActive
                ? room?.rumbleVariant === 'bomb'
                  ? '¡BOMBA DE TIEMPO! Responde rápido'
                  : room?.audioMode === 'all_devices'
                  ? 'Escuchando en tu dispositivo'
                  : 'Escuchando pista en Host'
                : 'Esperando ronda...'}
            </span>
          </div>

          {isRoundActive && (
            <div className={`flex items-center gap-1 font-mono text-xs font-black ${room?.rumbleVariant === 'bomb' ? 'text-red-300 text-sm' : 'text-pink-400'}`}>
              <Clock className="w-3.5 h-3.5" />
              <span>{roundTimeLeft}s</span>
            </div>
          )}
        </div>

        {/* Interactive Audio Player for each device when Host enabled 'all_devices' mode */}
        {room?.audioMode === 'all_devices' && isRoundActive && roundAudioUrl && (
          <div className="mt-1.5 flex flex-col gap-1.5">
            {autoplayBlocked && !isPlaying && (
              <button
                type="button"
                onClick={() => playSong(roundAudioUrl)}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg animate-pulse active:scale-95"
              >
                <Volume2 className="w-4 h-4" />
                Tocar para activar el sonido de la ronda
              </button>
            )}
            <AudioBar
              isPlaying={isPlaying}
              progress={progress}
              currentTime={currentTime}
              onTogglePlay={() => {
                if (!isPlaying && currentTime === 0) {
                  playSong(roundAudioUrl);
                } else {
                  toggleAudio();
                }
              }}
            />
          </div>
        )}
      </div>

      {/* Mode Specific Banners */}
      {/* 1. Cursed Decade Banner & Sabotage Button */}
      {!isEliminated && room?.rumbleVariant === 'cursed_decade' && room.cursedDecade && (
        <div className="w-full my-1">
          <div className="w-full py-1.5 px-3 rounded-2xl bg-gradient-to-r from-purple-950/90 via-rose-950/80 to-purple-950/90 border border-rose-500/60 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <div>
                <span className="text-[9px] text-purple-300 font-bold uppercase block leading-none">
                  Década Maldita:
                </span>
                <span className="text-xs font-black text-rose-300">
                  {room.cursedDecade.name} ({room.cursedDecade.badge})
                </span>
              </div>
            </div>
            {isRoundActive && !hasLockedIn && (
              <button
                onClick={handleTriggerSabotage}
                className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-[10px] uppercase shadow-md active:scale-95"
              >
                🚨 ¡Sabotaje!
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Steal Token Button (Robo de Épocas) */}
      {!isEliminated && room?.rumbleVariant === 'steal' && player?.canSteal && (
        <div className="w-full my-1">
          <button
            onClick={() => setIsStealModalOpen(true)}
            className="w-full py-2 px-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs shadow-lg glow-cyan flex items-center justify-center gap-1.5 animate-pulse active:scale-95"
          >
            <Swords className="w-4 h-4" />
            <span>⚔️ ¡Tienes Token de Robo! Robar Carta a un Rival</span>
          </button>
        </div>
      )}

      {/* 3. Co-op Partners Role Banner */}
      {!isEliminated && room?.rumbleVariant === 'coop_partners' && player?.teamName && (
        <div className="w-full my-1">
          <div className="w-full py-1.5 px-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-[11px] text-emerald-200 flex items-center justify-between">
            <span>
              {player.coopRole === 'giver'
                ? '👂 Eres el Cómplice: ¡Tararea o dale pistas a tu pareja!'
                : '🎯 Eres el Colocador: ¡Coordina con tu pareja y ubica la carta!'}
            </span>
          </div>
        </div>
      )}

      {/* 4. Quantum Jump Illuminate Perk */}
      {!isEliminated && room?.rumbleVariant === 'quantum_jump' && (
        <div className="w-full my-1 flex items-center justify-between px-3 py-1.5 rounded-2xl bg-indigo-950/70 border border-indigo-500/40">
          <span className="text-[10px] font-bold text-indigo-200">
            ⏳ Años Ocultos (???)
          </span>
          <button
            onClick={handleIlluminateYears}
            disabled={(player?.instruments?.length || 0) < 1 || isYearsIlluminated}
            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
              isYearsIlluminated
                ? 'bg-amber-400 text-slate-950 border-amber-300 glow-amber'
                : (player?.instruments?.length || 0) >= 1
                ? 'bg-purple-600 text-white border-purple-400 active:scale-95'
                : 'bg-slate-900 text-slate-500 border-slate-700 opacity-60'
            }`}
          >
            💡 {isYearsIlluminated ? '¡Iluminado (6s)!' : 'Iluminar Años (1 🎷)'}
          </button>
        </div>
      )}

      {/* Survival / Bomb Extra Life Banner when holding 3+ instruments */}
      {!isEliminated &&
        (room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb') &&
        (player?.instruments?.length || 0) >= 3 && (
          <div className="w-full my-1">
            <button
              type="button"
              onClick={handleUseExtraLife}
              className="w-full py-2 px-3 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 text-white font-black text-xs shadow-lg glow-pink flex items-center justify-center gap-1.5 animate-pulse active:scale-95"
            >
              <Heart className="w-4 h-4 fill-white" />
              <span>❤️ Canjear 3 Instrumentos por +1 Vida ({player?.lives} ❤️)</span>
            </button>
          </div>
        )}

      {/* Finished Match Banner — Waiting for Host Rematch */}
      {room?.status === 'finished' && (
        <div className="w-full my-2 p-4 rounded-2xl bg-gradient-to-r from-amber-950/90 via-purple-950/90 to-slate-950/90 border-2 border-amber-400/80 text-center shadow-2xl glow-amber">
          <div className="text-3xl mb-1">🏆</div>
          <h3 className="text-base font-black text-amber-300">
            ¡Partida Finalizada!
          </h3>
          <p className="text-xs font-bold text-slate-100 mt-1">
            {room.winner ? `Campeón: ${room.winner.avatar} ${room.winner.nickname}` : 'Empate'}
          </p>
          <button
            type="button"
            onClick={async () => {
              const winnerText = room.winner
                ? `🏆 ¡${room.winner.avatar} ${room.winner.nickname} ganó nuestra partida Live Party en EraSpin!`
                : '🎵 ¡Partida Live Party en EraSpin!';
              const outcome = await shareMatchResult({
                title: '¡Resultado EraSpin!',
                text: `${winnerText}\nModo: ${getRumbleModeMeta(room.rumbleVariant).name}\n¡Juega gratis con tus amigos!`,
                url: 'https://eraspin.app',
              });
              if (outcome === 'copied') {
                setShareMsg('¡Copiado para WhatsApp!');
                setTimeout(() => setShareMsg(null), 2400);
              } else if (outcome === 'shared') {
                setShareMsg('¡Compartido!');
                setTimeout(() => setShareMsg(null), 2000);
              }
            }}
            className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition active:scale-95"
          >
            {shareMsg ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{shareMsg || 'Compartir Resultado'}</span>
          </button>
          <p className="text-[11px] text-amber-200/80 mt-2">
            🔄 No cierres esta pantalla: el Anfitrión / TV puede iniciar la revancha o cambiar el modo de juego con toda la sala.
          </p>
        </div>
      )}

      {/* Instruments & Trivia Bar */}
      {!isEliminated && isRoundActive && (
        <div className="w-full flex flex-col gap-1.5 my-1">
          <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl px-3 py-1.5 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Instrumentos:
              </span>
              <div className="flex items-center gap-1">
                {(!player?.instruments || player.instruments.length === 0) ? (
                  <span className="text-[11px] text-slate-500 italic">0/3</span>
                ) : (
                  player.instruments.map((inst, i) => (
                    <span key={i} className="text-sm">{inst}</span>
                  ))
                )}
              </div>
              <span className="text-[10px] text-slate-400 font-mono">({player?.instruments?.length || 0}/3)</span>
            </div>

            <button
              type="button"
              onClick={() => setTriviaOpen(!triviaOpen)}
              className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold flex items-center gap-1 transition-all ${
                triviaOpen
                  ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30 active:scale-95'
              }`}
            >
              <Music2 className="w-3 h-3" />
              {triviaOpen ? 'Ocultar Trivia' : '¿Te la sabes? (+1 🎸)'}
            </button>
          </div>

          {/* Clue Banner */}
          {activeHint && (
            <div className="w-full bg-indigo-950/90 border border-indigo-500/60 p-2 rounded-xl flex items-start justify-between text-xs text-indigo-200">
              <div className="flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                <span>{activeHint}</span>
              </div>
              <button onClick={() => setActiveHint(null)} className="text-indigo-400 hover:text-white ml-2 text-xs">✕</button>
            </div>
          )}

          {/* 3 Instruments Perks */}
          {(player?.instruments && player.instruments.length >= 3 && !hasLockedIn) && (
            <div className="w-full bg-gradient-to-r from-amber-950/60 to-purple-950/60 border border-amber-500/60 rounded-xl p-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                ¡Comodines listos!
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUseClue}
                  className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/50 text-[10px] font-bold text-amber-300"
                >
                  Pista
                </button>
                <button
                  type="button"
                  onClick={handleUseWildcard}
                  className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black glow-amber"
                >
                  Comodín
                </button>
              </div>
            </div>
          )}

          {/* Trivia Input Accordion */}
          {triviaOpen && !isRoundResult && (
            <div className="w-full bg-slate-900/95 border border-amber-500/40 rounded-2xl p-3 shadow-xl flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 pb-1 border-b border-slate-800">
                <span className="flex items-center gap-1">
                  <Music2 className="w-3.5 h-3.5" />
                  Adivina Canción + Artista (95% c/u)
                </span>
                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-mono font-bold">
                  +1 🎸 (los 2 o nada)
                </span>
              </div>

              {triviaMsg && (
                <div className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  triviaMsg.success
                    ? 'bg-emerald-950/80 text-emerald-200 border border-emerald-500'
                    : 'bg-rose-950/80 text-rose-200 border border-rose-500'
                }`}>
                  {triviaMsg.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                  <span>{triviaMsg.text}</span>
                </div>
              )}

              {/* Combined Form: Title AND Artist together */}
              <form onSubmit={handleGuessBoth} className="flex flex-col gap-1.5">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-200">🎵 Nombre de la Canción</span>
                  <input
                    type="text"
                    disabled={hasWonInstrument}
                    placeholder="Título de la canción..."
                    value={guessTitle}
                    onChange={(e) => setGuessTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 disabled:opacity-50"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-200">🎤 Nombre del Artista / Banda</span>
                  <input
                    type="text"
                    disabled={hasWonInstrument}
                    placeholder="Nombre del artista..."
                    value={guessArtist}
                    onChange={(e) => setGuessArtist(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-pink-400 disabled:opacity-50"
                  />
                </div>

                <button
                  type="submit"
                  disabled={hasWonInstrument || !guessTitle.trim() || !guessArtist.trim()}
                  className="w-full mt-1 py-2.5 rounded-xl text-sm font-black bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-md glow-amber disabled:opacity-40 transition-all active:scale-95"
                >
                  {hasWonInstrument ? '✓ ¡Instrumento Ganado en esta ronda!' : '🎸 Verificar Ambos (+1 Instrumento)'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Responsive Body: Stacked in Portrait, Side-by-Side (Vinyl Left + Wide Timeline Right) in Landscape! */}
      <div className="w-full flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-4 landscape:items-center my-auto flex-1">
      {/* Center/Left: Vinyl Card & Status */}
      <div className="w-full landscape:col-span-4 flex flex-col items-center justify-center my-auto py-1">
        {isEliminated ? (
          <div className="flex flex-col items-center text-center p-4">
            <div className="w-16 h-16 rounded-full bg-rose-950/80 border border-rose-500 flex items-center justify-center text-rose-400 mb-2">
              <Skull className="w-8 h-8" />
            </div>
            <h4 className="font-bold text-sm text-rose-300">¡Has sido eliminado!</h4>
            <p className="text-[11px] text-slate-500 mt-1">
              Te quedaste sin vidas. Ahora eres espectador de la partida.
            </p>
          </div>
        ) : (
          <>
            <VinylCard
              size="normal"
              title={revealedSong?.title}
              artist={revealedSong?.artist}
              year={revealedSong?.year}
              coverUrl={revealedSong?.cover_url}
              isRevealed={isRoundResult && !!revealedSong}
            />

            {/* Turn evaluation banner */}
            <AnimatePresence>
              {isRoundResult && turnResult && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={`mt-2 px-3.5 py-2 rounded-2xl border flex items-center gap-2 text-xs font-black shadow-lg text-center ${
                    turnResult.correct
                      ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300 glow-cyan'
                      : 'bg-rose-950/90 border-rose-500 text-rose-300 glow-pink'
                  }`}
                >
                  {turnResult.reason === 'bomb_exploded' ? (
                    <>
                      <Bomb className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>💥 ¡BOOM! La bomba explotó (-1 Vida)</span>
                    </>
                  ) : turnResult.reason === 'cursed_trap' ? (
                    <>
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>🚨 ¡Caíste en la Década Prohibida! No suma carta</span>
                    </>
                  ) : turnResult.reason === 'sabotage_success' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>🎯 ¡Sabotaje Exitoso! +200 pts y +1 🎷</span>
                    </>
                  ) : turnResult.reason === 'sabotage_false_alarm' ? (
                    <>
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>❌ ¡Falsa Alarma! No era de la Década Prohibida</span>
                    </>
                  ) : turnResult.correct ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>¡Acertaste! Se suma a tu timeline</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>¡Fallaste! {room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb' ? '-1 Vida' : ''}</span>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {isRoundResult && revealedSong && (
              <div className="mt-1.5 flex flex-col items-center gap-1.5 w-full">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <FavoriteSongButton
                    songId={revealedSong.id}
                    songTitle={revealedSong.title}
                    songArtist={revealedSong.artist}
                    songYear={revealedSong.year}
                    coverUrl={revealedSong.cover_url}
                    compact
                  />
                  <ReportSongButton
                    songId={revealedSong.id}
                    songTitle={revealedSong.title}
                    songArtist={revealedSong.artist}
                    songYear={revealedSong.year}
                    compact
                  />
                </div>
                {room?.partyChallengeMode && room.partyChallengeMode !== 'off' && turnResult && !turnResult.correct && (
                  <PartyChallengeBanner
                    mode={room.partyChallengeMode}
                    seed={revealedSong.id + (room.currentRound || 1)}
                    playerName={player?.nickname}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>

      <ModeInstructionsModal
        mode={room?.rumbleVariant || 'survival'}
        isOpen={showInstructionsModal}
        onClose={() => setShowInstructionsModal(false)}
      />

      {/* Bottom / Right in Landscape: Player Timeline Track */}
      <div className="w-full landscape:col-span-8 bg-slate-900/80 border-t landscape:border border-slate-800/80 rounded-t-3xl landscape:rounded-3xl pt-2 pb-2 backdrop-blur-md">
        <TimelineTrack
          timeline={player?.timeline || []}
          selectedIndex={selectedSlotIndex}
          hideYears={room?.rumbleVariant === 'quantum_jump' && !isYearsIlluminated}
          onSelectSlot={(idx) => {
            if (!isRoundActive || isEliminated || isTriviaExtra) return;
            setSelectedSlotIndex(idx);
            if (hasLockedIn && socket && room) {
              socket.emit('submit_guess', { code: room.code, targetIndex: idx });
            }
          }}
          disabled={!isRoundActive || isEliminated || isTriviaExtra}
        />

        {/* Action Button / Feedback */}
        <div className="px-4 pb-2 pt-1">
          {!isEliminated && (
            <>
              {isRoundActive && !hasLockedIn && (
                selectedSlotIndex === null ? (
                  <div className="w-full py-3 px-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-100 text-sm font-bold text-center flex items-center justify-center gap-1.5 shadow-inner">
                    <span className="text-cyan-400 animate-pulse">🎯</span>
                    <span>Toca un espacio <strong className="text-cyan-300 font-black">(+)</strong> donde crees que va la canción</span>
                  </div>
                ) : (
                  <button
                    onClick={handleConfirmPlacement}
                    className="w-full py-3.5 rounded-2xl text-sm font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
                  >
                    <span>✓ Confirmar Posición Ahora</span>
                  </button>
                )
              )}

              {room?.status === ('round_trivia_extra' as any) && (
                <div className="w-full py-3 px-3 rounded-2xl bg-gradient-to-r from-amber-950/80 via-purple-950/80 to-pink-950/80 border border-amber-500/60 text-amber-200 text-sm font-black text-center flex items-center justify-center gap-2 shadow-xl glow-amber animate-pulse">
                  <span>⏱️ ¡Tiempo Extra ({roundTimeLeft}s)! Adivina Canción + Artista</span>
                </div>
              )}

              {isRoundActive && hasLockedIn && room?.status !== ('round_trivia_extra' as any) && (
                <div className="w-full py-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/80 text-emerald-200 text-sm font-bold text-center flex items-center justify-center gap-2 shadow-xl glow-cyan">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Posición fijada. Pulsa ¿Te la sabes? para ganar +1 🎸</span>
                </div>
              )}

              {!isRoundActive && !isRoundResult && (
                <div className="w-full py-3 text-center text-sm font-semibold text-slate-400">
                  Esperando que el Host reproduzca la siguiente canción...
                </div>
              )}
            </>
          )}
        </div>
      </div>
      </div>
    </MobileContainer>
  );
};

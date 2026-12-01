import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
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
  ShieldAlert
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { VinylCard } from '../components/VinylCard';
import { TimelineTrack } from '../components/TimelineTrack';
import { RoomState, RemotePlayer, TimelineCard } from '../types';
import { Socket } from 'socket.io-client';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';
import { StealCardModal } from '../components/StealCardModal';
import { getRumbleModeMeta } from '../components/RumbleModeSelector';

interface RoyalRumblePlayerScreenProps {
  socket: Socket | null;
  initialCode?: string;
  onBackToHome: () => void;
}

const AVATARS = ['🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥', '🎺', '🎻', '🪩', '⚡', '👑', '🌟', '🚀', '🦄'];

export const RoyalRumblePlayerScreen: React.FC<RoyalRumblePlayerScreenProps> = ({
  socket,
  initialCode = '',
  onBackToHome,
}) => {
  // Join form state
  const [isJoined, setIsJoined] = useState(false);
  const [code, setCode] = useState(initialCode);
  const [nickname, setNickname] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('🎵');
  const [joinError, setJoinError] = useState<string | null>(null);

  // Player & Room state
  const [player, setPlayer] = useState<RemotePlayer | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [roundTimeLeft, setRoundTimeLeft] = useState(25);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [hasLockedIn, setHasLockedIn] = useState(false);

  // Trivia & Instrument State (Open & visible by default)
  const [triviaOpen, setTriviaOpen] = useState(true);
  const [guessTitle, setGuessTitle] = useState('');
  const [guessArtist, setGuessArtist] = useState('');
  const [hasGuessedTitle, setHasGuessedTitle] = useState(false);
  const [hasGuessedArtist, setHasGuessedArtist] = useState(false);
  const [triviaMsg, setTriviaMsg] = useState<{ success: boolean; text: string } | null>(null);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [awardNotification, setAwardNotification] = useState<TriviaAwardNotification | null>(null);
  const [isStealModalOpen, setIsStealModalOpen] = useState(false);
  const [isYearsIlluminated, setIsYearsIlluminated] = useState(false);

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
      setTriviaOpen(true);
      setTriviaMsg(null);
      setGuessTitle('');
      setGuessArtist('');
      setHasGuessedTitle(false);
      setHasGuessedArtist(false);
      setActiveHint(null);
    });

    socket.on('timer_tick', (payload: { timeLeft: number }) => {
      setRoundTimeLeft(payload.timeLeft);
    });

    socket.on('instrument_awarded', (payload: any) => {
      setAwardNotification({
        id: `${Date.now()}_${payload.playerName}`,
        playerName: payload.playerName,
        avatar: payload.avatar,
        typeName: payload.typeName,
        instrument: payload.instrument,
        matchedAnswer: payload.matchedAnswer,
      });
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.2 } });

      setTimeout(() => {
        setAwardNotification((curr) => curr?.id.includes(payload.playerName) ? null : curr);
      }, 4500);
    });

    socket.on('round_evaluated', (payload: any) => {
      setRevealedSong(payload.revealedSong);
      setRoom(payload.roomState);

      if (socket.id) {
        const myResult = payload.results.find((r: any) => r.socketId === socket.id);
        if (myResult) {
          setTurnResult(myResult);
          if (myResult.correct) {
            confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
          }
        }
        if (payload.roomState.players[socket.id]) {
          setPlayer({ ...payload.roomState.players[socket.id] });
        }
      }

      if (payload.isGameOver) {
        confetti({ particleCount: 150, spread: 90 });
      }
    });

    return () => {
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('round_started');
      socket.off('timer_tick');
      socket.off('instrument_awarded');
      socket.off('round_evaluated');
    };
  }, [socket]);

  // Join Room
  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !code.trim() || !nickname.trim()) return;

    setJoinError(null);
    socket.emit(
      'join_room',
      {
        code: code.trim().toUpperCase(),
        nickname: nickname.trim(),
        avatar: selectedAvatar,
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

  // Auto-submit selected slot when round transitions to trivia extra or round ends
  useEffect(() => {
    if (!socket || !room || hasLockedIn || isEliminated || selectedSlotIndex === null) return;
    if (room.status === ('round_trivia_extra' as any)) {
      socket.emit('submit_guess', {
        code: room.code,
        targetIndex: selectedSlotIndex,
      });
      setHasLockedIn(true);
    }
  }, [socket, room?.status, hasLockedIn, selectedSlotIndex, isEliminated]);

  // Check Title individually (95% threshold)
  const handleGuessTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !room || hasGuessedTitle || !guessTitle.trim()) return;

    socket.emit('guess_trivia', { code: room.code, type: 'title', guess: guessTitle.trim() }, (res: any) => {
      if (res.matched) {
        setHasGuessedTitle(true);
        setTriviaMsg({ success: true, text: res.message });
      } else {
        setTriviaMsg({ success: false, text: res.message });
      }
    });
  };

  // Check Artist individually (95% threshold)
  const handleGuessArtist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !room || hasGuessedArtist || !guessArtist.trim()) return;

    socket.emit('guess_trivia', { code: room.code, type: 'artist', guess: guessArtist.trim() }, (res: any) => {
      if (res.matched) {
        setHasGuessedArtist(true);
        setTriviaMsg({ success: true, text: res.message });
      } else {
        setTriviaMsg({ success: false, text: res.message });
      }
    });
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
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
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
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
      }
    });
  };

  // 1. JOIN ROOM FORM
  if (!isJoined) {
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
            <h2 className="font-bold text-sm text-cyan-400 uppercase tracking-wider">
              Unirse a Sala
            </h2>
            <span className="text-[10px] text-slate-400">Royal Rumble</span>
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
                  {av}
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
      <MobileContainer className="px-5 py-6 justify-between items-center text-center">
        <header className="w-full flex items-center justify-between pb-2 border-b border-slate-800">
          <button onClick={onBackToHome} className="text-xs text-slate-400 hover:text-white">
            Salir
          </button>
          <span className="text-xs font-mono font-bold text-cyan-400">Sala: {room.code}</span>
          <div className="w-8" />
        </header>

        <div className="my-auto flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-5xl shadow-2xl glow-cyan mb-3">
            {player?.avatar}
          </div>

          <h2 className="text-2xl font-black text-slate-100">{player?.nickname}</h2>
          <span className="text-xs text-cyan-400 font-semibold mt-0.5">¡Estás conectado!</span>

          <div className="mt-3 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-500/40 text-xs font-bold text-pink-300">
            Modo: {getRumbleModeMeta(room.rumbleVariant).shortLabel}
          </div>

          <div className="mt-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 max-w-[280px]">
            <p className="text-xs text-slate-300 leading-relaxed">
              {getRumbleModeMeta(room.rumbleVariant).tagline}. El anfitrión iniciará la partida en breve.
            </p>
          </div>
        </div>

        <div className="text-[11px] text-slate-500">
          Esperando que el Host presione "Iniciar Partida"...
        </div>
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
    <MobileContainer className="justify-between px-3 pt-3 pb-8 overflow-y-auto">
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
      <header className="w-full flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="text-xl">{player?.avatar}</span>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-xs text-slate-100 leading-none">
                {player?.nickname}
              </h3>
              {player?.teamName && (
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-bold">
                  {player.teamName}
                </span>
              )}
            </div>
            <span className="text-[10px] text-cyan-400 font-medium">
              {getRumbleModeMeta(room?.rumbleVariant).shortLabel} • Cartas: {player?.timeline.length}
            </span>
          </div>
        </div>

        {/* Lives or target indicator */}
        <div className="flex items-center gap-1.5">
          {room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb' ? (
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full text-xs font-bold text-pink-400">
              <Heart className="w-3.5 h-3.5 fill-pink-500" />
              <span>{player?.lives}</span>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full text-xs font-bold text-cyan-400">
              {player?.timeline.length}/{room?.targetCards}
            </div>
          )}

          <div className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full text-xs font-mono font-bold text-slate-300">
            R{room?.currentRound}
          </div>
        </div>
      </header>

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
            ) : (
              <Volume2 className="w-4 h-4 text-pink-400 animate-pulse" />
            )}
            <span className={`text-[11px] font-semibold ${room?.rumbleVariant === 'bomb' && isRoundActive ? 'text-red-200 font-black uppercase' : 'text-slate-300'}`}>
              {isRoundActive
                ? room?.rumbleVariant === 'bomb'
                  ? '¡BOMBA DE TIEMPO! Responde rápido'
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
              className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-300 hover:bg-amber-500/30 flex items-center gap-1"
            >
              <Music2 className="w-3 h-3" />
              {triviaOpen ? 'Cerrar' : 'Trivia (+1 🎸)'}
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
            <div className="w-full bg-slate-900/95 border border-amber-500/40 rounded-2xl p-3 shadow-xl flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 pb-1 border-b border-slate-800">
                <span className="flex items-center gap-1">
                  <Music2 className="w-3.5 h-3.5" />
                  Adivina Canción o Artista (95% individual)
                </span>
                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-mono font-bold">
                  +1 🎸 cada acierto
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

              {/* Form 1: Canción */}
              <form onSubmit={handleGuessTitle} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                  <span>🎵 Nombre de la Canción</span>
                  {hasGuessedTitle && (
                    <span className="text-emerald-400 font-bold">¡Acierto! (+1 🎸)</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    disabled={hasGuessedTitle}
                    placeholder="Título de la canción..."
                    value={guessTitle}
                    onChange={(e) => setGuessTitle(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={hasGuessedTitle || !guessTitle.trim()}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/60 text-cyan-200 disabled:opacity-40 transition-all active:scale-95 whitespace-nowrap"
                  >
                    {hasGuessedTitle ? 'Listo' : 'Adivinar'}
                  </button>
                </div>
              </form>

              {/* Form 2: Artista */}
              <form onSubmit={handleGuessArtist} className="flex flex-col gap-1 pt-1 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                  <span>🎤 Nombre del Artista / Banda</span>
                  {hasGuessedArtist && (
                    <span className="text-emerald-400 font-bold">¡Acierto! (+1 🎸)</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    disabled={hasGuessedArtist}
                    placeholder="Nombre del artista..."
                    value={guessArtist}
                    onChange={(e) => setGuessArtist(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-pink-400 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={hasGuessedArtist || !guessArtist.trim()}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-pink-600/30 hover:bg-pink-600/50 border border-pink-500/60 text-pink-200 disabled:opacity-40 transition-all active:scale-95 whitespace-nowrap"
                  >
                    {hasGuessedArtist ? 'Listo' : 'Adivinar'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Center: Vinyl Card & Status */}
      <div className="w-full flex flex-col items-center justify-center my-auto py-1">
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
          </>
        )}
      </div>

      {/* Bottom: Player Timeline Track */}
      <div className="w-full bg-slate-900/80 border-t border-slate-800/80 rounded-t-3xl pt-2 pb-2 backdrop-blur-md">
        <TimelineTrack
          timeline={player?.timeline || []}
          selectedIndex={selectedSlotIndex}
          hideYears={room?.rumbleVariant === 'quantum_jump' && !isYearsIlluminated}
          onSelectSlot={(idx) => {
            if (isRoundActive && !hasLockedIn && !isEliminated) {
              handleSelectSlot(idx);
            }
          }}
          disabled={!isRoundActive || hasLockedIn || isEliminated}
        />

        {/* Action Button / Feedback */}
        <div className="px-4 pb-2 pt-1">
          {!isEliminated && (
            <>
              {isRoundActive && !hasLockedIn && (
                selectedSlotIndex === null ? (
                  <div className="w-full py-2.5 px-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-200 text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-inner">
                    <span className="text-cyan-400 animate-pulse">🎯</span>
                    <span>Toca un espacio <strong className="text-cyan-300 font-black">(+)</strong> donde crees que va la canción</span>
                  </div>
                ) : (
                  <button
                    onClick={handleConfirmPlacement}
                    className="w-full py-3 rounded-2xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-2 transition-all uppercase tracking-wider"
                  >
                    <span>✓ Confirmar Posición Ahora (o espera al temporizador)</span>
                  </button>
                )
              )}

              {room?.status === ('round_trivia_extra' as any) && (
                <div className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-950/80 via-purple-950/80 to-pink-950/80 border border-amber-500/60 text-amber-300 text-xs font-black text-center flex items-center justify-center gap-2 shadow-xl glow-amber animate-pulse">
                  <span>⏱️ ¡Tiempo Extra ({roundTimeLeft}s)! Adivina Canción y Artista</span>
                </div>
              )}

              {isRoundActive && hasLockedIn && room?.status !== ('round_trivia_extra' as any) && (
                <div className="w-full py-2.5 rounded-2xl bg-emerald-950/70 border border-emerald-500/80 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-2 shadow-xl glow-cyan">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Posición fijada. Tienes tiempo para adivinar el Título y Artista (+1 🎸)</span>
                </div>
              )}

              {!isRoundActive && !isRoundResult && (
                <div className="w-full py-2.5 text-center text-xs font-semibold text-slate-500">
                  Esperando que el Host reproduzca la siguiente canción...
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </MobileContainer>
  );
};

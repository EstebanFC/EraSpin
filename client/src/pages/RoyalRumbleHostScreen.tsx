import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Crown,
  Users,
  Play,
  Volume2,
  Clock,
  Heart,
  Trophy,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Disc3,
  Flame,
  RotateCcw,
  FastForward
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { VinylCard } from '../components/VinylCard';
import { TimelineTrack } from '../components/TimelineTrack';
import { AudioBar } from '../components/AudioBar';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { RoomState, RumbleVariant, Genre, Song } from '../types';
import { Socket } from 'socket.io-client';
import { getApiUrl } from '../config/api';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';

interface RoyalRumbleHostScreenProps {
  socket: Socket | null;
  onBackToHome: () => void;
}

export const RoyalRumbleHostScreen: React.FC<RoyalRumbleHostScreenProps> = ({
  socket,
  onBackToHome,
}) => {
  // Setup state
  const [isCreating, setIsCreating] = useState(true);
  const [variant, setVariant] = useState<RumbleVariant>('survival');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Room state
  const [room, setRoom] = useState<RoomState | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [roundTimeLeft, setRoundTimeLeft] = useState(25);
  const [revealedSong, setRevealedSong] = useState<{
    id: number;
    title: string;
    artist: string;
    year: number;
    cover_url: string;
  } | null>(null);
  const [roundResults, setRoundResults] = useState<any[]>([]);
  const [hostSlotIndex, setHostSlotIndex] = useState<number | null>(null);
  const [hostLockedIn, setHostLockedIn] = useState(false);
  const [awardNotification, setAwardNotification] = useState<TriviaAwardNotification | null>(null);

  // Host Audio Player
  const { isPlaying, progress, currentTime, playSong, stop } = useAudioPlayer();

  // Load genres
  useEffect(() => {
    async function fetchGenres() {
      try {
        const res = await fetch(getApiUrl('/api/genres'));
        const json = await res.json();
        if (json.success) {
          setGenres(json.data);
        }
      } catch (err) {
        console.warn('Error fetching genres:', err);
      }
    }
    fetchGenres();
  }, []);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('room_updated', (updatedRoom: RoomState) => {
      setRoom({ ...updatedRoom });
    });

    socket.on('game_started', (startedRoom: RoomState) => {
      setRoom({ ...startedRoom });
      setRevealedSong(null);
      setRoundResults([]);
    });

    // ONLY the host receives this event to play audio!
    socket.on('play_audio_host', (payload: { previewUrl: string; title?: string; artist?: string }) => {
      console.log('[Host] Received audio stream to play:', payload.previewUrl);
      if (payload.previewUrl) {
        playSong(payload.previewUrl, payload.title, payload.artist);
      }
    });

    socket.on('round_started', (payload: any) => {
      setRoundTimeLeft(payload.duration || 25);
      setRevealedSong(null);
      setRoundResults([]);
      setHostSlotIndex(null);
      setHostLockedIn(false);
    });

    socket.on('trivia_extra_started', (payload: any) => {
      setRoundTimeLeft(payload.duration || 25);
    });

    socket.on('timer_tick', (payload: { timeLeft: number }) => {
      setRoundTimeLeft(payload.timeLeft);
    });

    socket.on('player_locked_in', (payload: any) => {
      setRoom((prev) => {
        if (!prev) return prev;
        const updated = { ...prev };
        if (updated.players[payload.socketId]) {
          updated.players[payload.socketId].hasGuessedThisRound = true;
        }
        return updated;
      });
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
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.2 } });

      setTimeout(() => {
        setAwardNotification((curr) => curr?.id.includes(payload.playerName) ? null : curr);
      }, 4500);
    });

    socket.on('round_evaluated', (payload: any) => {
      stop(); // stop audio
      setRevealedSong(payload.revealedSong);
      setRoundResults(payload.results);
      setRoom(payload.roomState);

      if (payload.isGameOver) {
        confetti({ particleCount: 150, spread: 80 });
      }
    });

    return () => {
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('play_audio_host');
      socket.off('round_started');
      socket.off('trivia_extra_started');
      socket.off('timer_tick');
      socket.off('player_locked_in');
      socket.off('instrument_awarded');
      socket.off('round_evaluated');
    };
  }, [socket, playSong, stop]);

  // Create room
  const handleCreateRoom = () => {
    if (!socket) return;

    socket.emit(
      'create_room',
      {
        rumbleVariant: variant,
        initialLives: 3,
        targetCards: 10,
        selectedGenreId,
        hostNickname: 'Host',
        avatar: '👑',
      },
      (res: any) => {
        if (res.success) {
          setRoom(res.room);
          setRoomCode(res.room.code);
          setIsCreating(false);
        } else {
          alert('Error creando sala: ' + res.error);
        }
      }
    );
  };

  // Host starts game
  const handleStartGame = () => {
    if (!socket || !room) return;
    socket.emit('start_game', { code: room.code });
  };

  // Host plays round (Unlocks audio on this device and starts 25s timer)
  const handlePlayRound = () => {
    if (!socket || !room) return;
    setHostSlotIndex(null);
    setHostLockedIn(false);
    socket.emit('host_play_round', { code: room.code });
  };

  const handleHostConfirmGuess = () => {
    if (!socket || !room || hostSlotIndex === null || hostLockedIn) return;
    socket.emit('submit_guess', {
      code: room.code,
      targetIndex: hostSlotIndex,
    });
    setHostLockedIn(true);
  };

  // Copy code to clipboard
  const copyRoomCode = () => {
    if (roomCode) {
      navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const joinUrl = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.host}/?join=${roomCode}`
    : `http://localhost:5173/?join=${roomCode}`;

  const playersList = room ? Object.values(room.players) : [];
  const joinedClients = playersList.filter((p) => !p.isHost);
  const activePlayers = playersList.filter((p) => !p.isEliminated);

  // 1. CREATE ROOM FORM
  if (isCreating) {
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
              Crear Sala Royal Rumble
            </h2>
            <span className="text-[10px] text-slate-400">Modo Anfitrión (Host)</span>
          </div>
          <div className="w-8" />
        </header>

        <div className="my-auto flex flex-col gap-4 py-2">
          {/* Variant Selector */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              Modalidad de Juego
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVariant('survival')}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  variant === 'survival'
                    ? 'border-pink-500 bg-pink-950/40 glow-pink'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-pink-400">
                  <Heart className="w-4 h-4 fill-pink-500 text-pink-500" />
                  Supervivencia
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                  3 vidas por jugador. Fallar resta 1 vida. Gana el último en pie.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setVariant('race')}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  variant === 'race'
                    ? 'border-cyan-500 bg-cyan-950/40 glow-cyan'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                  <Trophy className="w-4 h-4 text-cyan-400" />
                  Carrera
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                  Gana el primer jugador en colocar 10 canciones correctamente.
                </p>
              </button>
            </div>
          </div>

          {/* Genre Filter */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              Catálogo de Canciones
            </label>
            <div className="grid grid-cols-2 gap-2">
              {genres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGenreId(g.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                    selectedGenreId === g.id || (!selectedGenreId && g.slug === 'all')
                      ? 'border-amber-400 bg-amber-950/40 text-amber-300'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-base">{g.icon}</span>
                  <span className="truncate">{g.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Host info card */}
          <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-2xl text-xs text-slate-400 flex items-start gap-2.5">
            <Volume2 className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Nota importante:</strong> Tu dispositivo será el <strong>reproductor central</strong> de música para la fiesta. Los demás jugadores escucharán la canción desde tu celular o bocina conectada.
            </p>
          </div>
        </div>

        <button
          onClick={handleCreateRoom}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black py-3.5 rounded-2xl text-sm shadow-xl glow-cyan transition-all active:scale-[0.98]"
        >
          Crear Sala y Generar Código QR
        </button>
      </MobileContainer>
    );
  }

  // 2. LOBBY WAITING FOR PLAYERS
  if (room && room.status === 'waiting') {
    return (
      <MobileContainer className="px-5 py-5 justify-between">
        <header className="flex items-center justify-between pb-2 border-b border-slate-800">
          <button onClick={onBackToHome} className="text-xs text-slate-400 hover:text-white">
            Cancelar
          </button>
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
            <Crown className="w-4 h-4" /> Sala Anfitrión
          </div>
          <div className="w-8" />
        </header>

        {/* Room Code & QR code */}
        <div className="flex flex-col items-center my-auto py-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
            Código de Sala
          </span>
          <div className="flex items-center gap-2 mt-1 mb-4">
            <span className="text-4xl font-black font-mono tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-pink-400 to-purple-400">
              {roomCode}
            </span>
            <button
              onClick={copyRoomCode}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Copiar código"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {/* QR Code */}
          <div className="p-3 bg-white rounded-2xl shadow-2xl glow-cyan">
            <QRCodeSVG value={joinUrl} size={150} level="M" />
          </div>
          <span className="text-[11px] text-slate-400 mt-2">
            Escanea con la cámara del celular para unirte
          </span>

          {/* Joined Players list */}
          <div className="w-full mt-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="flex items-center gap-1.5 font-bold text-slate-200">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                Jugadores Conectados ({joinedClients.length})
              </span>
              <span className="text-[10px]">Hasta 16</span>
            </div>

            {joinedClients.length === 0 ? (
              <p className="text-xs text-center text-slate-500 py-3 italic">
                Esperando a que los jugadores ingresen...
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto no-scrollbar py-1">
                {joinedClients.map((p) => (
                  <span
                    key={p.socketId}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-xs font-semibold text-slate-200 shadow-sm"
                  >
                    <span>{p.avatar}</span>
                    <span>{p.nickname}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleStartGame}
          disabled={joinedClients.length === 0}
          className={`w-full py-3.5 rounded-2xl text-sm font-black shadow-xl transition-all ${
            joinedClients.length > 0
              ? 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white glow-pink active:scale-[0.98]'
              : 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed'
          }`}
        >
          {joinedClients.length === 0
            ? 'Esperando jugadores...'
            : `¡Iniciar Partida (${joinedClients.length} listos)!`}
        </button>
      </MobileContainer>
    );
  }

  // 3. IN-GAME HOST SCREEN (Audio Master Controller & Realtime Monitor)
  const isRoundResult = (room?.status === 'round_result') || !!revealedSong;
  const isTriviaExtra = room?.status === 'round_trivia_extra';
  const isRoundActive = !isRoundResult && (room?.status === 'round_active' || isTriviaExtra || (room?.status === 'playing' && roundTimeLeft < 25));
  const isFinished = room?.status === 'finished';
  const hostPlayer = socket?.id && room?.players ? room.players[socket.id] : null;

  // Auto-submit host position if entered trivia extra phase and not yet locked in
  useEffect(() => {
    if (isTriviaExtra && hostSlotIndex !== null && !hostLockedIn && socket && room) {
      socket.emit('submit_guess', {
        code: room.code,
        targetIndex: hostSlotIndex,
      });
      setHostLockedIn(true);
    }
  }, [isTriviaExtra, hostSlotIndex, hostLockedIn, socket, room]);

  const handleHostConfirmPlacement = () => {
    if (hostSlotIndex !== null && socket && room) {
      socket.emit('submit_guess', {
        code: room.code,
        targetIndex: hostSlotIndex,
      });
      setHostLockedIn(true);
    }
  };

  const handleSkipToEvaluate = () => {
    if (socket && room) {
      socket.emit('skip_to_evaluate', { code: room.code });
    }
  };

  return (
    <MobileContainer className="justify-between px-3 pt-3 pb-8 overflow-y-auto">
      {/* Live Instrument Announcement Banner */}
      <TriviaAnnouncementBanner
        notification={awardNotification}
        onDismiss={() => setAwardNotification(null)}
      />

      {/* Top Header */}
      <header className="w-full flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Crown className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="font-bold text-xs text-slate-100 leading-none">
              Anfitrión (Audio Master)
            </h3>
            <span className="text-[10px] text-cyan-400 font-mono">Sala: {roomCode}</span>
          </div>
        </div>

        {/* Round number */}
        <div className="bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold text-pink-400">
          Ronda {room?.currentRound}
        </div>
      </header>

      {/* Synchronized Countdown & Audio Progress Bar */}
      <div className="w-full px-1 my-1">
        <AudioBar
          isPlaying={isPlaying}
          progress={progress}
          currentTime={currentTime}
          duration={30}
          showPlayButton={false}
        />
      </div>

      {/* Timer Badge during active round / trivia extra */}
      {isRoundActive && (
        <div className="w-full flex items-center justify-center py-1">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full border shadow-sm ${
              isTriviaExtra
                ? 'bg-amber-950/90 border-amber-500/50 glow-amber'
                : 'bg-slate-900/90 border-cyan-500/40 glow-cyan'
            }`}
          >
            <Clock
              className={`w-3.5 h-3.5 animate-pulse ${
                isTriviaExtra ? 'text-amber-400' : 'text-cyan-400'
              }`}
            />
            <span
              className={`text-xs font-mono font-black ${
                isTriviaExtra ? 'text-amber-300' : 'text-cyan-300'
              }`}
            >
              {isTriviaExtra
                ? `⏳ Tiempo Extra de Trivia: ${roundTimeLeft}s`
                : `Tiempo para responder: ${roundTimeLeft}s`}
            </span>
          </div>
        </div>
      )}

      {/* Center Display: Waiting for Trigger OR Revealed Song Card */}
      <div className="w-full flex flex-col items-center justify-center my-auto py-1">
        {isRoundResult && revealedSong ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center"
          >
            <VinylCard
              size="normal"
              title={revealedSong.title}
              artist={revealedSong.artist}
              year={revealedSong.year}
              coverUrl={revealedSong.cover_url}
              isRevealed={true}
            />
          </motion.div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <VinylCard size="normal" isRevealed={false} />
            <p className="text-[11px] text-slate-400 mt-2">
              {isRoundActive
                ? '¡Canción reproduciéndose! Los jugadores están decidiendo el año.'
                : 'Presiona "Reproducir Ronda" para disparar el audio y el temporizador.'}
            </p>
          </div>
        )}
      </div>

      {/* Live Player Status Board */}
      <div className="w-full bg-slate-900/80 border border-slate-800 rounded-2xl p-2.5 max-h-36 overflow-y-auto no-scrollbar">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
          <span>Jugadores ({joinedClients.length})</span>
          <span>{room?.rumbleVariant === 'survival' ? 'Vidas' : 'Cartas'}</span>
        </div>

        <div className="space-y-1">
          {joinedClients.map((p) => (
            <div
              key={p.socketId}
              className={`flex items-center justify-between px-2 py-1 rounded-xl text-xs ${
                p.isEliminated
                  ? 'bg-rose-950/20 text-slate-600 line-through'
                  : 'bg-slate-800/60 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span>{p.avatar}</span>
                <span className="font-semibold truncate max-w-[120px]">{p.nickname}</span>
                {isRoundActive && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                      p.hasGuessedThisRound
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/50'
                        : 'bg-amber-950 text-amber-400 animate-pulse'
                    }`}
                  >
                    {p.hasGuessedThisRound ? 'Listo' : 'Pensando...'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 font-mono font-bold">
                {room?.rumbleVariant === 'survival' ? (
                  <span className="flex items-center gap-0.5 text-pink-400">
                    <Heart className="w-3 h-3 fill-pink-500" /> {p.lives}
                  </span>
                ) : (
                  <span className="text-cyan-400">{p.timeline.length}/10</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Host's Own Interactive Timeline Track */}
      {hostPlayer && (
        <div className="w-full bg-slate-900/80 border-t border-slate-800 rounded-t-2xl pt-1 backdrop-blur-md">
          <TimelineTrack
            timeline={hostPlayer.timeline || []}
            selectedIndex={hostSlotIndex}
            onSelectSlot={(idx) => {
              if (isRoundActive && !hostLockedIn) {
                setHostSlotIndex(idx);
              }
            }}
            disabled={!isRoundActive || hostLockedIn}
          />

          {isRoundActive && !hostLockedIn && (
            <div className="px-3 pb-2 pt-1 flex flex-col gap-1.5">
              {hostSlotIndex !== null ? (
                <button
                  onClick={handleHostConfirmPlacement}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-xs font-black shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  Confirmar Posición Ahora (o espera a que termine el tiempo)
                </button>
              ) : (
                <div className="w-full py-1.5 px-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-200 text-[11px] font-bold text-center flex items-center justify-center gap-1 shadow-inner">
                  <span className="text-cyan-400">🎯</span>
                  <span>Toca un espacio <strong className="text-cyan-300">(+)</strong> para colocar tu carta (puedes cambiarlo libremente)</span>
                </div>
              )}
            </div>
          )}

          {isRoundActive && hostLockedIn && (
            <div className="text-[11px] text-emerald-400 font-bold text-center pb-2 flex items-center justify-center gap-1">
              <Check className="w-3.5 h-3.5" /> ¡Tu posición como Anfitrión está guardada!
            </div>
          )}
        </div>
      )}

      {/* Host Controls */}
      <div className="w-full pt-2">
        {isTriviaExtra && (
          <button
            onClick={handleSkipToEvaluate}
            className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-xl glow-amber active:scale-[0.98] flex items-center justify-center gap-2 mb-2"
          >
            <FastForward className="w-4 h-4 fill-slate-950" />
            Terminar Trivia Extra & Revelar Resultados Ahora
          </button>
        )}

        {room?.status === 'playing' && (
          <button
            onClick={handlePlayRound}
            className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-xl glow-pink active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-white" />
            Reproducir Ronda (Iniciar Audio & Temporizador)
          </button>
        )}

        {isRoundResult && (
          <button
            onClick={handlePlayRound}
            className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Siguiente Ronda
          </button>
        )}

        {isFinished && (
          <div className="w-full flex flex-col gap-2">
            <div className="bg-amber-950/60 border border-amber-500 p-2.5 rounded-xl text-center text-xs font-bold text-amber-300">
              🏆 ¡Partida Finalizada! {room.winner ? `Ganador: ${room.winner.nickname}` : 'Empate'}
            </div>
            <button
              onClick={onBackToHome}
              className="w-full py-3 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
            >
              Volver al Menú Principal
            </button>
          </div>
        )}
      </div>
    </MobileContainer>
  );
};

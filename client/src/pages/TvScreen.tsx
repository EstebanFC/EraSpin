import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { fireConfetti, resetConfetti } from '../lib/confetti';
import {
  Tv,
  Crown,
  Users,
  Play,
  Volume2,
  Clock,
  Heart,
  Trophy,
  Maximize2,
  Minimize2,
  Disc3,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Flame,
  Radio,
  Bomb,
  ShieldAlert
} from 'lucide-react';
import { VinylCard } from '../components/VinylCard';
import { AvatarVisual } from '../components/AvatarVisual';
import { getNameStyleClass } from '../lib/lobbyFrames';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { RoomState, RumbleVariant, Genre, RemotePlayer } from '../types';
import { Socket } from 'socket.io-client';
import { getApiUrl, getPublicAppUrl } from '../config/api';
import { APP_VERSION } from '../config/version';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';
import { RumbleModeSelector, getRumbleModeMeta } from '../components/RumbleModeSelector';
import { LiveReactionsOverlay, LiveReactionEvent } from '../components/LiveReactionsOverlay';
import { getLobbyFrame } from '../lib/lobbyFrames';

interface TvScreenProps {
  socket: Socket | null;
  onExitTv?: () => void;
}

export const TvScreen: React.FC<TvScreenProps> = ({ socket, onExitTv }) => {
  // Room creation state
  const [isSetup, setIsSetup] = useState(true);
  const [variant, setVariant] = useState<RumbleVariant>('survival');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);

  // Active TV room state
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

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Trivia Live Announcement state
  const [awardNotification, setAwardNotification] = useState<TriviaAwardNotification | null>(null);
  const [reactions, setReactions] = useState<LiveReactionEvent[]>([]);

  // Rematch / Play Again with whole room modal state
  const [showRematchModal, setShowRematchModal] = useState(false);
  const [rematchVariant, setRematchVariant] = useState<RumbleVariant>('survival');
  const [rematchGenreId, setRematchGenreId] = useState<number | null>(null);

  // Audio Player hook (TV is the main speaker!)
  const { isPlaying, progress, currentTime, playSong, stop } = useAudioPlayer();

  // Load genres
  useEffect(() => {
    async function fetchGenres() {
      try {
        const res = await fetch(getApiUrl('/api/genres'));
        const json = await res.json();
        if (json.success) setGenres(json.data);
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

    // TV acts as Host: receives audio stream to play out loud on TV speakers!
    socket.on('play_audio_host', (payload: { previewUrl: string; title?: string; artist?: string }) => {
      if (payload.previewUrl) {
        playSong(payload.previewUrl, payload.title, payload.artist);
      }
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
      setRoundResults([]);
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
      fireConfetti('bonus', { y: 0.25 });
      setTimeout(() => {
        setAwardNotification((curr) => (curr?.id === notifId ? null : curr));
      }, 5500);
    });

    socket.on('reaction_received', (evt: LiveReactionEvent) => {
      if (!evt?.id) return;
      setReactions((prev) => [...prev.slice(-11), evt]);
      window.setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== evt.id));
      }, 2500);
    });

    socket.on('round_evaluated', (payload: any) => {
      stop();
      setRevealedSong(payload.revealedSong);
      setRoundResults(payload.results);
      setRoom(payload.roomState);

      if (payload.isGameOver) {
        fireConfetti('victory');
      }
    });

    socket.on('room_restarted', (restartedRoom: RoomState) => {
      resetConfetti();
      stop();
      setRoom({ ...restartedRoom });
      setVariant(restartedRoom.rumbleVariant);
      setSelectedGenreId(restartedRoom.selectedGenreId);
      setRevealedSong(null);
      setRoundResults([]);
      setRoundTimeLeft(restartedRoom.rumbleVariant === 'bomb' ? 10 : 25);
      setShowRematchModal(false);
    });

    return () => {
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('play_audio_host');
      socket.off('round_started');
      socket.off('timer_tick');
      socket.off('instrument_awarded');
      socket.off('reaction_received');
      socket.off('round_evaluated');
      socket.off('room_restarted');
    };
  }, [socket, playSong, stop]);

  // Create Room as TV Host
  const handleCreateTvRoom = () => {
    if (!socket) return;

    socket.emit(
      'create_room',
      {
        rumbleVariant: variant,
        initialLives: 3,
        targetCards: 10,
        selectedGenreId,
        hostNickname: 'EraSpin TV',
        avatar: '📺',
      },
      (res: any) => {
        if (res.success) {
          setRoom(res.room);
          setRoomCode(res.room.code);
          setIsSetup(false);
        } else {
          alert('Error creando sala de TV: ' + res.error);
        }
      }
    );
  };

  // Start game from TV
  const handleStartGame = useCallback(() => {
    if (!socket || !room) return;
    socket.emit('start_game', { code: room.code });
  }, [socket, room]);

  // Play round from TV
  const handlePlayRound = useCallback(() => {
    if (!socket || !room) return;
    socket.emit('host_play_round', { code: room.code });
  }, [socket, room]);

  // Open Rematch modal prefilled with current room mode & genre
  const handleOpenRematch = () => {
    if (room) {
      setRematchVariant(room.rumbleVariant);
      setRematchGenreId(room.selectedGenreId);
    }
    setShowRematchModal(true);
  };

  // Restart room keeping ALL connected players (with optional new mode & genre)
  const handleRestartRoom = (immediateStart: boolean) => {
    if (!socket || !room) return;
    socket.emit(
      'restart_room',
      {
        code: room.code,
        rumbleVariant: rematchVariant,
        selectedGenreId: rematchGenreId,
        initialLives: 3,
        targetCards: 10,
        immediateStart,
      },
      (res: any) => {
        if (res?.success) {
          setShowRematchModal(false);
        } else if (res?.error) {
          alert('Error reiniciando sala: ' + res.error);
        }
      }
    );
  };

  // Auto-scroll focused element into view (Crucial for TV D-Pad remotes on small/720p screens)
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement) {
        e.target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };
    window.addEventListener('focusin', handleFocusIn);
    return () => window.removeEventListener('focusin', handleFocusIn);
  }, []);

  // Keyboard / D-pad Navigation for TV Remotes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Fullscreen on key 'f' or 'F'
      if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }

      // Enter or Space to Trigger game action
      if (e.key === 'Enter' || e.key === ' ') {
        if (room && room.status === 'waiting') {
          handleStartGame();
        } else if (room && room.status === ('round_trivia_extra' as any)) {
          socket?.emit('skip_to_evaluate', { code: room.code });
        } else if (room && (room.status === 'playing' || room.status === 'round_result')) {
          handlePlayRound();
        }
      }

      // Escape or Backspace for TV Remote Back Navigation
      if (e.key === 'Escape' || e.key === 'Backspace') {
        if (!isSetup) {
          setIsSetup(true);
        } else if (onExitTv) {
          onExitTv();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [room, isSetup, onExitTv, handleStartGame, handlePlayRound]);

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const joinUrl = `${getPublicAppUrl()}/?join=${roomCode}`;

  const playersList = room ? Object.values(room.players) : [];
  const joinedClients = playersList.filter((p) => !p.isHost);
  const isRoundActive = room?.status === 'round_active';
  const isTriviaExtra = room?.status === ('round_trivia_extra' as any);
  const isRoundResult = room?.status === 'round_result' || !!revealedSong;
  const isFinished = room?.status === 'finished';

  // 1. SETUP ROOM SCREEN FOR TV
  if (isSetup) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none overflow-y-auto relative">
        {/* Background glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-cyan-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* TV Header */}
        <header className="flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg glow-pink">
              <Tv className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                  ERASPIN TV
                </h1>
                <span className="text-[9px] bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono font-bold px-2 py-0.5 rounded-full">
                  v{APP_VERSION}
                </span>
              </div>
              <span className="text-[10px] sm:text-xs text-pink-400 font-bold uppercase tracking-widest block -mt-1">
                Pantalla Central para Fiestas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleFullscreen}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-colors"
              title="Pantalla Completa (F)"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            {onExitTv && (
              <button
                onClick={onExitTv}
                className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-pink-400 transition-all"
              >
                Salir
              </button>
            )}
          </div>
        </header>

        {/* Center Config */}
        <div className="max-w-6xl w-full mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 z-10 py-3">
          {/* Variant Card (All 7 Modes visible at once) */}
          <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-pink-400">Paso 1 • 7 Modos Disponibles</span>
                  <h3 className="text-lg sm:text-xl font-black text-slate-100 mt-0.5">Modalidad de Juego</h3>
                </div>
                <span className="text-[11px] font-bold text-pink-300 bg-pink-500/20 border border-pink-500/40 px-2.5 py-1 rounded-full">
                  {getRumbleModeMeta(variant).shortLabel}
                </span>
              </div>

              <RumbleModeSelector
                selectedVariant={variant}
                onSelectVariant={setVariant}
                tvMode={true}
              />
            </div>
          </div>

          {/* Genre Card */}
          <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Paso 2</span>
              <h3 className="text-lg sm:text-xl font-black text-slate-100 mt-0.5 mb-2.5">Catálogo de Canciones</h3>

              <div className="grid grid-cols-2 gap-1.5">
                {genres.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGenreId(g.id === 1 ? null : g.id)}
                    className={`p-2 sm:p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                      (selectedGenreId === g.id) || (!selectedGenreId && g.slug === 'all')
                        ? 'border-amber-400 bg-amber-950/50 text-amber-300 glow-amber'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-base sm:text-lg">{g.icon}</span>
                    <span className="truncate">{g.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center gap-2.5 text-xs text-slate-400">
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-pink-400 shrink-0" />
              <span>Esta TV reproducirá la música oficial de 30s para toda la sala.</span>
            </div>
          </div>
        </div>

        {/* Start Button */}
        <div className="w-full max-w-5xl mx-auto z-10 pt-2 pb-2">
          <button
            onClick={handleCreateTvRoom}
            className="w-full py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 hover:from-pink-500 hover:to-cyan-400 text-white font-black text-sm sm:text-base shadow-2xl glow-pink transition-all active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-pink-400 focus:scale-[1.01] flex items-center justify-center gap-2"
          >
            <Tv className="w-5 h-5" />
            Crear Sala de Televisión y Mostrar Código QR
          </button>
        </div>
      </div>
    );
  }

  // 2. TV LOBBY WAITING FOR PLAYERS (Huge QR code + connected players grid)
  if (room && room.status === 'waiting') {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none overflow-y-auto relative">
        <LiveReactionsOverlay reactions={reactions} large />
        {/* Glow lights */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-pink-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <header className="flex items-center justify-between z-10 border-b border-slate-800/80 pb-3 sm:pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg glow-pink">
              <Tv className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                ERASPIN TV
              </h1>
              <span className="text-[10px] sm:text-xs text-slate-400 font-semibold">
                Sala de Fiesta (Hasta 16 jugadores) • {getRumbleModeMeta(room.rumbleVariant).shortLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={toggleFullscreen}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            <button
              onClick={() => setIsSetup(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 hover:text-white font-bold focus:outline-none focus:ring-2 focus:ring-pink-400"
            >
              Configurar Sala
            </button>
          </div>
        </header>

        {/* Main TV Showcase: Giant QR on left, Joined Players on right */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:gap-8 my-auto w-full max-w-6xl mx-auto z-10 items-center py-4">
          {/* Left: Giant QR Code & Code */}
          <div className="w-full lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 flex flex-col items-center justify-center shadow-2xl backdrop-blur-md glow-cyan">
            <span className="text-xs font-black uppercase tracking-widest text-cyan-400 mb-1">
              Escanea para Unirte
            </span>
            <div className="p-3 sm:p-4 bg-white rounded-3xl shadow-2xl my-2">
              <QRCodeSVG value={joinUrl} size={180} className="w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52" level="M" />
            </div>
            <div className="text-center mt-2">
              <span className="text-xs text-slate-400 font-semibold block">O ingresa el código:</span>
              <span className="text-3xl sm:text-4xl lg:text-5xl font-black font-mono tracking-widest bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                {roomCode}
              </span>
            </div>
          </div>

          {/* Right: Players Roster */}
          <div className="w-full lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 flex flex-col justify-between shadow-2xl backdrop-blur-md min-h-[300px] sm:min-h-[360px]">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 text-pink-400" />
                  Jugadores Conectados ({joinedClients.length})
                </span>
                <span className="text-xs font-mono text-slate-500">Hasta 16 celulares</span>
              </div>

              {joinedClients.length === 0 ? (
                <div className="py-8 sm:py-14 text-center text-slate-500">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-slate-800/60 flex items-center justify-center mx-auto mb-3 text-slate-400 animate-pulse">
                    <Radio className="w-6 h-6 sm:w-7 sm:h-7" />
                  </div>
                  <p className="text-xs sm:text-sm font-semibold">Esperando a que los invitados escaneen el código...</p>
                  <p className="text-[11px] sm:text-xs text-slate-600 mt-1">Apunta tu cámara hacia el televisor para entrar</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 pt-3 max-h-40 sm:max-h-56 overflow-y-auto no-scrollbar">
                  {joinedClients.map((p) => {
                    const frame = getLobbyFrame(p.frame || (p.isAlphaFounder ? 'alpha_neon' : null));
                    return (
                      <motion.div
                        key={p.socketId}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className={`p-2 sm:p-3 rounded-2xl border flex items-center gap-2.5 shadow-md ${frame.cardClass}`}
                      >
                        <AvatarVisual
                          avatar={p.avatar}
                          effect={p.avatarEffect}
                          className="text-2xl sm:text-3xl shrink-0"
                          svgSizeClass="w-9 h-9 sm:w-11 sm:h-11"
                        />
                        <div className="truncate flex-1">
                          <div className="flex items-center gap-1.5">
                            <h4 className={`font-bold text-xs sm:text-sm truncate ${getNameStyleClass(p.nameStyle)}`}>
                              {p.nickname}
                            </h4>
                            {frame.badgeText && (
                              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${frame.badgeClass}`}>
                                {frame.badgeText}
                              </span>
                            )}
                          </div>
                          {p.title ? (
                            <span className="text-[9px] sm:text-[10px] text-purple-300 font-bold truncate block">
                              {p.title}
                            </span>
                          ) : (
                            <span className="text-[9px] sm:text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                              ✓ Listo
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Controls */}
            <div className="pt-4 sm:pt-6">
              <button
                onClick={handleStartGame}
                disabled={joinedClients.length === 0}
                className={`w-full py-3.5 sm:py-4 rounded-2xl text-sm sm:text-base font-black shadow-2xl transition-all flex items-center justify-center gap-3 focus:outline-none focus:ring-4 focus:ring-pink-400 focus:scale-[1.01] ${
                  joinedClients.length > 0
                    ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white glow-pink hover:scale-[1.01] active:scale-[0.99]'
                    : 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed'
                }`}
              >
                <Play className="w-5 h-5 fill-white" />
                {joinedClients.length === 0
                  ? 'Esperando jugadores para comenzar...'
                  : `¡Iniciar Fiesta (${joinedClients.length} jugadores listos)!`}
              </button>
              <span className="text-[10px] sm:text-[11px] text-slate-500 text-center block mt-2">
                Tip: También puedes presionar <strong>ENTER</strong> o <strong>Play</strong> en el control remoto
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. IN-GAME TV PARTY STAGE (Giant Visualizer, Big 25s Clock, Live Player Grid)
  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none overflow-y-auto relative">
      {/* Giant Live Emoji Reactions on TV */}
      <LiveReactionsOverlay reactions={reactions} large />

      {/* Real-time Instrument Celebration Announcement on TV */}
      <TriviaAnnouncementBanner
        notification={awardNotification}
        onDismiss={() => setAwardNotification(null)}
      />

      {/* Background glow */}
      <div className="absolute top-1/3 left-1/3 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <header className="flex items-center justify-between z-10 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 shadow-md">
            <Tv className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black tracking-wider text-slate-100 leading-tight">
              ERASPIN TV
            </h2>
            <span className="text-[10px] sm:text-xs text-cyan-400 font-mono">
              Sala: {roomCode} • {getRumbleModeMeta(room?.rumbleVariant).shortLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-6">
          {/* Audio Playing Indicator */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full">
            <Volume2 className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isPlaying ? 'text-pink-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="text-[10px] sm:text-xs font-semibold text-slate-300">
              {isPlaying ? 'Audio TV Activo' : 'En espera'}
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-mono font-bold text-pink-400 shadow-inner">
            Ronda {room?.currentRound}
          </div>

          <button
            onClick={handleOpenRematch}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-purple-950/80 border border-purple-500/50 text-[10px] sm:text-xs font-bold text-purple-200 hover:bg-purple-900 focus:outline-none focus:ring-2 focus:ring-pink-400 flex items-center gap-1.5"
            title="Volver a jugar o cambiar modo con toda la sala"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Revancha / Modo</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 sm:p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>
        </div>
      </header>

      {/* Main TV Stage Area */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:gap-8 my-auto w-full max-w-7xl mx-auto z-10 items-center py-4">
        {/* Left Side: Giant Vinyl, Timer or Revealed Song Card */}
        <div className="w-full lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-3xl p-5 sm:p-8 flex flex-col items-center justify-center shadow-2xl backdrop-blur-md relative min-h-[340px] sm:min-h-[440px]">
          {/* Cursed Decade TV Banner */}
          {room?.rumbleVariant === 'cursed_decade' && room.cursedDecade && (
            <div className="w-full mb-3 py-2 px-4 rounded-2xl bg-gradient-to-r from-purple-950/90 via-rose-950/90 to-purple-950/90 border-2 border-rose-500/80 flex items-center justify-between shadow-xl glow-pink">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-6 h-6 text-rose-400 animate-pulse shrink-0" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-300 block leading-none">
                    🚨 DÉCADA PROHIBIDA DE ESTA RONDA
                  </span>
                  <span className="text-base sm:text-lg font-black text-rose-300">
                    {room.cursedDecade.name} ({room.cursedDecade.badge})
                  </span>
                </div>
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-rose-200 bg-rose-600/30 px-2.5 py-1 rounded-full border border-rose-400/50">
                ¡Pulsen SABOTAJE si suena esta era!
              </span>
            </div>
          )}

          {isRoundResult && revealedSong ? (
            /* Revealed Song Showcase on TV */
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center text-center"
            >
              <div className="relative mb-3 sm:mb-4">
                <VinylCard
                  size="normal"
                  title={revealedSong.title}
                  artist={revealedSong.artist}
                  year={revealedSong.year}
                  coverUrl={revealedSong.cover_url}
                  isRevealed={true}
                  className="scale-110 sm:scale-125 my-2 sm:my-4"
                />
              </div>

              <div className="mt-1 sm:mt-2">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-amber-400">
                  Año Oficial de Lanzamiento
                </span>
                <div className="text-4xl sm:text-5xl font-black font-mono text-amber-300 my-1">
                  {revealedSong.year}
                </div>
                <h3 className="text-base sm:text-xl font-bold text-slate-100">{revealedSong.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400">{revealedSong.artist}</p>
              </div>
            </motion.div>
          ) : (
            /* Active Round: Vinyl Spinner + Giant 25s Countdown */
            <div className="flex flex-col items-center text-center">
              <div className="relative my-2 sm:my-4 flex items-center justify-center">
                {/* Vinyl Record */}
                <div
                  className={`w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-zinc-950 border-4 border-slate-800 flex items-center justify-center shadow-2xl ${
                    isPlaying ? 'animate-spin-slow' : ''
                  }`}
                >
                  <div className="w-36 h-36 sm:w-48 sm:h-48 rounded-full border border-slate-800 flex items-center justify-center">
                    <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-full border border-slate-800/60 flex items-center justify-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-pink-600 via-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-xl glow-pink">
                        <Disc3 className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-spin" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Big Countdown (10s Bomb / 25s Round / 25s Trivia Extra) */}
                {(isRoundActive || isTriviaExtra) && (
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: room?.rumbleVariant === 'bomb' ? 0.5 : 1 }}
                    className={`absolute -bottom-3 sm:-bottom-4 bg-slate-900 border-2 px-4 sm:px-6 py-1.5 sm:py-2 rounded-2xl shadow-2xl flex items-center gap-2 sm:gap-3 ${
                      room?.rumbleVariant === 'bomb'
                        ? 'border-red-500 glow-pink bg-red-950/90'
                        : isTriviaExtra
                        ? 'border-amber-400 glow-amber'
                        : 'border-cyan-400 glow-cyan'
                    }`}
                  >
                    {room?.rumbleVariant === 'bomb' ? (
                      <Bomb className="w-5 h-5 sm:w-6 sm:h-6 text-red-400 animate-bounce" />
                    ) : (
                      <Clock className={`w-5 h-5 sm:w-6 sm:h-6 animate-pulse ${isTriviaExtra ? 'text-amber-400' : 'text-cyan-400'}`} />
                    )}
                    <span className={`text-2xl sm:text-3xl font-black font-mono ${
                      room?.rumbleVariant === 'bomb'
                        ? 'text-red-300'
                        : isTriviaExtra
                        ? 'text-amber-300'
                        : 'text-cyan-300'
                    }`}>
                      {roundTimeLeft}s
                    </span>
                  </motion.div>
                )}
              </div>

              <p className="text-xs sm:text-sm font-semibold text-slate-300 mt-4 sm:mt-6">
                {isRoundActive
                  ? room?.rumbleVariant === 'bomb'
                    ? '💣 ¡SPEEDRUN DE 10 SEGUNDOS! Ubiquen rápido antes de que explote'
                    : room?.rumbleVariant === 'quantum_jump'
                    ? '⏳ Años ocultos (???) — ¡Confíen en su memoria musical!'
                    : room?.rumbleVariant === 'coop_partners'
                    ? '🎪 ¡Equipos coordinen pistas y coloquen en sus celulares!'
                    : '🎵 Escucha con atención y ubica la canción en tu celular'
                  : isTriviaExtra
                  ? '⏱️ ¡Tiempo Extra! Adivinen Canción y Artista en sus celulares (+1 🎸)'
                  : 'Presiona "Reproducir Ronda" para comenzar la música'}
              </p>
            </div>
          )}
        </div>

        {/* Right Side: Players Live Status Grid & Scoreboard */}
        <div className="w-full lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-3xl p-4 sm:p-6 flex flex-col justify-between shadow-2xl backdrop-blur-md min-h-[340px] sm:min-h-[440px]">
          <div>
            <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-slate-800">
              <span className="text-xs sm:text-sm font-bold text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                Marcador en Vivo
              </span>
              <span className="text-[11px] sm:text-xs font-mono text-slate-400">
                {room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb'
                  ? 'Vidas Restantes'
                  : `Meta: ${room?.targetCards || 10} Cartas`}
              </span>
            </div>

            {/* Players Status List */}
            <div className="space-y-2 pt-3 max-h-52 sm:max-h-72 overflow-y-auto no-scrollbar">
              {joinedClients.map((p) => (
                <div
                  key={p.socketId}
                  className={`p-2.5 sm:p-3 rounded-2xl border flex items-center justify-between transition-all ${
                    p.isEliminated
                      ? 'bg-rose-950/20 border-rose-950/40 text-slate-600 opacity-60 line-through'
                      : 'bg-slate-950/70 border-slate-800 text-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <AvatarVisual
                      avatar={p.avatar}
                      effect={p.avatarEffect}
                      className="text-xl sm:text-2xl shrink-0"
                      svgSizeClass="w-8 h-8"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className={`font-bold text-xs sm:text-sm ${getNameStyleClass(p.nameStyle)}`}>
                          {p.nickname}
                        </h4>
                        {p.teamName && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-bold">
                            {p.teamName} {p.coopRole === 'giver' ? '👂' : p.coopRole === 'guesser' ? '🎯' : ''}
                          </span>
                        )}
                        {room?.rumbleVariant === 'steal' && p.canSteal && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/60 font-black animate-pulse">
                            ⚔️ Robo listo
                          </span>
                        )}
                        {(p.instruments?.length || 0) > 0 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                            {room?.rumbleVariant === 'steal' ? '🛡️' : '🎸'} {p.instruments?.length}
                          </span>
                        )}
                      </div>
                      {(isRoundActive || isTriviaExtra) && (
                        <span
                          className={`text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            p.hasGuessedThisRound
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/50'
                              : 'bg-amber-950 text-amber-400 border border-amber-700/50 animate-pulse'
                          }`}
                        >
                          {p.sabotageTriggered ? '🚨 Sabotaje' : p.hasGuessedThisRound ? '✓ Listo' : '🤔 Pensando...'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 font-mono font-bold text-sm sm:text-base">
                    {room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb' ? (
                      <div className="flex items-center gap-1 text-pink-400">
                        <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-pink-500" />
                        <span>{p.lives}</span>
                      </div>
                    ) : (
                      <span className="text-cyan-400">{p.timeline.length}/{room?.targetCards || 10}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Trigger Buttons for TV Remote */}
          <div className="pt-3 sm:pt-4 border-t border-slate-800">
            {room?.status === 'playing' && (
              <button
                onClick={handlePlayRound}
                className="w-full py-3.5 sm:py-4 rounded-2xl text-sm sm:text-base font-black bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-2xl glow-pink active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-pink-400 flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
                Reproducir Ronda (Audio en TV)
              </button>
            )}

            {isTriviaExtra && (
              <button
                onClick={() => socket?.emit('skip_to_evaluate', { code: room.code })}
                className="w-full py-3.5 sm:py-4 rounded-2xl text-sm sm:text-base font-black bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white shadow-2xl glow-pink active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-pink-400 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                Revelar Resultados Ahora (Enter)
              </button>
            )}

            {isRoundResult && !isFinished && (
              <button
                onClick={handlePlayRound}
                className="w-full py-3.5 sm:py-4 rounded-2xl text-sm sm:text-base font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-2xl glow-cyan active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-cyan-300 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
                Siguiente Canción (Enter)
              </button>
            )}

            {isFinished && (
              <div className="flex flex-col gap-2.5">
                <div className="text-center p-3 rounded-2xl bg-amber-950/60 border border-amber-500 text-amber-300 font-bold text-xs sm:text-sm">
                  🏆 ¡Partida Finalizada! Ganador: {room.winner ? `${room.winner.avatar} ${room.winner.nickname}` : 'Empate'}
                </div>
                <button
                  onClick={handleOpenRematch}
                  className="w-full py-3.5 sm:py-4 rounded-2xl text-sm sm:text-base font-black bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 hover:from-pink-500 hover:to-cyan-400 text-white shadow-2xl glow-pink active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-pink-400 flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  Volver a Jugar con Toda la Sala (Cambiar Modo)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rematch / Change Game Mode Modal for TV */}
      {showRematchModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-4xl bg-slate-900 border-2 border-purple-500/60 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-100 flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-pink-400" />
                  Volver a Jugar con Toda la Sala ({joinedClients.length} jugadores)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Nadie tendrá que volver a escanear el QR. Elige el modo y género para la revancha:
                </p>
              </div>
              <button
                onClick={() => setShowRematchModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-pink-400"
              >
                Cerrar ✕
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7">
                <span className="text-xs font-bold uppercase tracking-wider text-pink-400 block mb-2">
                  1. Elige el Nuevo Modo de Juego
                </span>
                <RumbleModeSelector
                  selectedVariant={rematchVariant}
                  onSelectVariant={setRematchVariant}
                  tvMode={true}
                />
              </div>

              <div className="lg:col-span-5">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 block mb-2">
                  2. Catálogo Musical
                </span>
                <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
                  {genres.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setRematchGenreId(g.id === 1 ? null : g.id)}
                      className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                        rematchGenreId === g.id || (!rematchGenreId && g.slug === 'all')
                          ? 'border-amber-400 bg-amber-950/50 text-amber-300 glow-amber'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span>{g.icon}</span>
                      <span className="truncate">{g.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
              <button
                onClick={() => handleRestartRoom(true)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 text-white font-black text-sm shadow-xl glow-pink focus:outline-none focus:ring-4 focus:ring-pink-400 flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" />
                🚀 ¡Iniciar Revancha Ahora! ({joinedClients.length} listos)
              </button>
              <button
                onClick={() => handleRestartRoom(false)}
                className="w-full py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm focus:outline-none focus:ring-4 focus:ring-cyan-400 flex items-center justify-center gap-2"
              >
                <Tv className="w-4 h-4 text-cyan-400" />
                Volver al Lobby (QR para sumar amigos)
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Bottom bar with Room Code reminder */}
      <footer className="flex items-center justify-between text-[10px] sm:text-xs text-slate-500 border-t border-slate-800/80 pt-2 z-10">
        <span>Controles TV: <strong>ENTER</strong> reproducir ronda • <strong>F</strong> pantalla completa</span>
        <span className="font-mono text-cyan-400">Código de Sala: {roomCode}</span>
      </footer>
    </div>
  );
};

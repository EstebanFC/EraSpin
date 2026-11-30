import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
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
  Radio
} from 'lucide-react';
import { VinylCard } from '../components/VinylCard';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { RoomState, RumbleVariant, Genre, RemotePlayer } from '../types';
import { Socket } from 'socket.io-client';
import { getApiUrl } from '../config/api';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';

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
    socket.on('play_audio_host', (payload: { previewUrl: string }) => {
      if (payload.previewUrl) {
        playSong(payload.previewUrl);
      }
    });

    socket.on('round_started', (payload: any) => {
      setRoundTimeLeft(payload.duration || 25);
      setRevealedSong(null);
      setRoundResults([]);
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
      confetti({
        particleCount: 100,
        spread: 120,
        origin: { y: 0.25 },
      });
      setTimeout(() => {
        setAwardNotification((curr) => curr?.id.includes(payload.playerName) ? null : curr);
      }, 5500);
    });

    socket.on('round_evaluated', (payload: any) => {
      stop();
      setRevealedSong(payload.revealedSong);
      setRoundResults(payload.results);
      setRoom(payload.roomState);

      if (payload.isGameOver) {
        confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 } });
      }
    });

    return () => {
      socket.off('room_updated');
      socket.off('game_started');
      socket.off('play_audio_host');
      socket.off('round_started');
      socket.off('timer_tick');
      socket.off('instrument_awarded');
      socket.off('round_evaluated');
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
        } else if (room && (room.status === 'playing' || room.status === 'round_result')) {
          handlePlayRound();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [room, handleStartGame, handlePlayRound]);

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

  const joinUrl = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.host}/?join=${roomCode}`
    : `http://localhost:5173/?join=${roomCode}`;

  const playersList = room ? Object.values(room.players) : [];
  const joinedClients = playersList.filter((p) => !p.isHost);
  const isRoundActive = room?.status === 'round_active';
  const isRoundResult = room?.status === 'round_result' || !!revealedSong;
  const isFinished = room?.status === 'finished';

  // 1. SETUP ROOM SCREEN FOR TV
  if (isSetup) {
    return (
      <div className="w-screen h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-8 select-none overflow-hidden relative">
        {/* Background glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-cyan-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* TV Header */}
        <header className="flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg glow-pink">
              <Tv className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                  ERASPIN TV
                </h1>
                <span className="text-[9px] bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono font-bold px-2 py-0.5 rounded-full">
                  v0.1.5 beta
                </span>
              </div>
              <span className="text-xs text-pink-400 font-bold uppercase tracking-widest block -mt-1">
                Pantalla Central para Fiestas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleFullscreen}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              title="Pantalla Completa (F)"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            {onExitTv && (
              <button
                onClick={onExitTv}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-400 hover:text-white"
              >
                Salir
              </button>
            )}
          </div>
        </header>

        {/* Center Config */}
        <div className="max-w-4xl w-full mx-auto my-auto grid grid-cols-2 gap-8 z-10">
          {/* Variant Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-pink-400">Paso 1</span>
              <h3 className="text-xl font-black text-slate-100 mt-1 mb-4">Modalidad de Juego</h3>
              
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setVariant('survival')}
                  className={`w-full p-4 rounded-2xl border text-left flex items-start gap-4 transition-all ${
                    variant === 'survival'
                      ? 'border-pink-500 bg-pink-950/40 glow-pink'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5 fill-pink-500" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-100">Supervivencia (3 Vidas)</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Todos empiezan con 3 vidas. Cada error resta 1 vida. ¡Gana el último en pie!
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVariant('race')}
                  className={`w-full p-4 rounded-2xl border text-left flex items-start gap-4 transition-all ${
                    variant === 'race'
                      ? 'border-cyan-500 bg-cyan-950/40 glow-cyan'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-100">Carrera (Meta de 10 Cartas)</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Gana el primer jugador en acumular 10 canciones ordenadas cronológicamente.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Genre Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Paso 2</span>
              <h3 className="text-xl font-black text-slate-100 mt-1 mb-4">Catálogo de Canciones</h3>

              <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto no-scrollbar pr-1">
                {genres.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGenreId(g.id === 1 ? null : g.id)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 transition-all ${
                      (selectedGenreId === g.id) || (!selectedGenreId && g.slug === 'all')
                        ? 'border-amber-400 bg-amber-950/50 text-amber-300 glow-amber'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-lg">{g.icon}</span>
                    <span className="truncate">{g.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center gap-3 text-xs text-slate-400">
              <Volume2 className="w-5 h-5 text-pink-400 shrink-0" />
              <span>Esta TV reproducirá la música oficial de 30s para toda la sala.</span>
            </div>
          </div>
        </div>

        {/* Start Button */}
        <div className="w-full max-w-4xl mx-auto z-10">
          <button
            onClick={handleCreateTvRoom}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 hover:from-pink-500 hover:to-cyan-400 text-white font-black text-base shadow-2xl glow-pink transition-all active:scale-[0.99] flex items-center justify-center gap-2"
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
      <div className="w-screen h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-8 select-none overflow-hidden relative">
        {/* Glow lights */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-pink-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <header className="flex items-center justify-between z-10 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg glow-pink">
              <Tv className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                ERASPIN TV
              </h1>
              <span className="text-xs text-slate-400 font-semibold">
                Sala de Fiesta • {room.rumbleVariant === 'survival' ? 'Supervivencia (3 Vidas)' : 'Carrera (10 Cartas)'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleFullscreen}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setIsSetup(true)}
              className="text-xs text-slate-400 hover:text-white font-bold"
            >
              Configurar Sala
            </button>
          </div>
        </header>

        {/* Main TV Showcase: Giant QR on left, Joined Players on right */}
        <div className="grid grid-cols-12 gap-8 my-auto w-full max-w-6xl mx-auto z-10 items-center">
          {/* Left: Giant QR Code & Code */}
          <div className="col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-8 flex flex-col items-center justify-center shadow-2xl backdrop-blur-md glow-cyan">
            <span className="text-xs font-black uppercase tracking-widest text-cyan-400 mb-1">
              Escanea para Unirte
            </span>
            <div className="p-4 bg-white rounded-3xl shadow-2xl my-2">
              <QRCodeSVG value={joinUrl} size={230} level="M" />
            </div>
            <div className="text-center mt-3">
              <span className="text-xs text-slate-400 font-semibold block">O ingresa el código:</span>
              <span className="text-5xl font-black font-mono tracking-widest bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                {roomCode}
              </span>
            </div>
          </div>

          {/* Right: Players Roster */}
          <div className="col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-8 flex flex-col justify-between shadow-2xl backdrop-blur-md min-h-[380px]">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Users className="w-5 h-5 text-pink-400" />
                  Jugadores Conectados ({joinedClients.length})
                </span>
                <span className="text-xs font-mono text-slate-500">Hasta 16 celulares</span>
              </div>

              {joinedClients.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <div className="w-16 h-16 rounded-full bg-slate-800/60 flex items-center justify-center mx-auto mb-3 text-slate-400 animate-pulse">
                    <Radio className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-semibold">Esperando a que los invitados escaneen el código...</p>
                  <p className="text-xs text-slate-600 mt-1">Apunta tu cámara hacia el televisor para entrar</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 pt-4 max-h-56 overflow-y-auto no-scrollbar">
                  {joinedClients.map((p) => (
                    <motion.div
                      key={p.socketId}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center gap-3 shadow-md"
                    >
                      <span className="text-3xl">{p.avatar}</span>
                      <div className="truncate">
                        <h4 className="font-bold text-sm text-slate-100 truncate">{p.nickname}</h4>
                        <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                          ✓ Listo
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Controls */}
            <div className="pt-6">
              <button
                onClick={handleStartGame}
                disabled={joinedClients.length === 0}
                className={`w-full py-4 rounded-2xl text-base font-black shadow-2xl transition-all flex items-center justify-center gap-3 ${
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
              <span className="text-[11px] text-slate-500 text-center block mt-2">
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
    <div className="w-screen h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-6 select-none overflow-hidden relative">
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
          <div className="w-10 h-10 rounded-xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 shadow-md">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-wider text-slate-100 leading-tight">
              ERASPIN TV
            </h2>
            <span className="text-xs text-cyan-400 font-mono">Sala: {roomCode}</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Audio Playing Indicator */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
            <Volume2 className={`w-4 h-4 ${isPlaying ? 'text-pink-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="text-xs font-semibold text-slate-300">
              {isPlaying ? 'Audio de TV Activo' : 'En espera'}
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-full text-sm font-mono font-bold text-pink-400 shadow-inner">
            Ronda {room?.currentRound}
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main TV Stage Area */}
      <div className="grid grid-cols-12 gap-8 my-auto w-full max-w-7xl mx-auto z-10 items-center">
        {/* Left Side: Giant Vinyl, Timer or Revealed Song Card */}
        <div className="col-span-7 bg-slate-900/80 border border-slate-800 rounded-3xl p-8 flex flex-col items-center justify-center shadow-2xl backdrop-blur-md relative min-h-[460px]">
          {isRoundResult && revealedSong ? (
            /* Revealed Song Showcase on TV */
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center text-center"
            >
              <div className="relative mb-4">
                <VinylCard
                  size="normal"
                  title={revealedSong.title}
                  artist={revealedSong.artist}
                  year={revealedSong.year}
                  coverUrl={revealedSong.cover_url}
                  isRevealed={true}
                  className="scale-125 my-4"
                />
              </div>

              <div className="mt-2">
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  Año Oficial de Lanzamiento
                </span>
                <div className="text-5xl font-black font-mono text-amber-300 my-1">
                  {revealedSong.year}
                </div>
                <h3 className="text-xl font-bold text-slate-100">{revealedSong.title}</h3>
                <p className="text-sm text-slate-400">{revealedSong.artist}</p>
              </div>
            </motion.div>
          ) : (
            /* Active Round: Vinyl Spinner + Giant 25s Countdown */
            <div className="flex flex-col items-center text-center">
              <div className="relative my-4 flex items-center justify-center">
                {/* Vinyl Record */}
                <div
                  className={`w-64 h-64 rounded-full bg-zinc-950 border-4 border-slate-800 flex items-center justify-center shadow-2xl ${
                    isPlaying ? 'animate-spin-slow' : ''
                  }`}
                >
                  <div className="w-48 h-48 rounded-full border border-slate-800 flex items-center justify-center">
                    <div className="w-36 h-36 rounded-full border border-slate-800/60 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-600 via-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-xl glow-pink">
                        <Disc3 className="w-8 h-8 text-white animate-spin" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Big 25-Second Floating Countdown */}
                {isRoundActive && (
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                    className="absolute -bottom-4 bg-slate-900 border-2 border-cyan-400 px-6 py-2 rounded-2xl shadow-2xl glow-cyan flex items-center gap-3"
                  >
                    <Clock className="w-6 h-6 text-cyan-400 animate-pulse" />
                    <span className="text-3xl font-black font-mono text-cyan-300">
                      {roundTimeLeft}s
                    </span>
                  </motion.div>
                )}
              </div>

              <p className="text-sm font-semibold text-slate-300 mt-6">
                {isRoundActive
                  ? '🎵 Escucha con atención y ubica la canción en tu celular'
                  : 'Presiona "Reproducir Ronda" para comenzar la música'}
              </p>
            </div>
          )}
        </div>

        {/* Right Side: Players Live Status Grid & Scoreboard */}
        <div className="col-span-5 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between shadow-2xl backdrop-blur-md min-h-[460px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                Marcador en Vivo
              </span>
              <span className="text-xs font-mono text-slate-400">
                {room?.rumbleVariant === 'survival' ? 'Vidas Restantes' : 'Meta: 10 Cartas'}
              </span>
            </div>

            {/* Players Status List */}
            <div className="space-y-2 pt-3 max-h-72 overflow-y-auto no-scrollbar">
              {joinedClients.map((p) => (
                <div
                  key={p.socketId}
                  className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                    p.isEliminated
                      ? 'bg-rose-950/20 border-rose-950/40 text-slate-600 opacity-60 line-through'
                      : 'bg-slate-950/70 border-slate-800 text-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{p.avatar}</span>
                    <div>
                      <h4 className="font-bold text-sm text-slate-100">{p.nickname}</h4>
                      {isRoundActive && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            p.hasGuessedThisRound
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/50'
                              : 'bg-amber-950 text-amber-400 border border-amber-700/50 animate-pulse'
                          }`}
                        >
                          {p.hasGuessedThisRound ? '✓ Listo' : '🤔 Pensando...'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 font-mono font-bold text-base">
                    {room?.rumbleVariant === 'survival' ? (
                      <div className="flex items-center gap-1 text-pink-400">
                        <Heart className="w-4 h-4 fill-pink-500" />
                        <span>{p.lives}</span>
                      </div>
                    ) : (
                      <span className="text-cyan-400">{p.timeline.length}/10</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Trigger Buttons for TV Remote */}
          <div className="pt-4 border-t border-slate-800">
            {room?.status === 'playing' && (
              <button
                onClick={handlePlayRound}
                className="w-full py-4 rounded-2xl text-base font-black bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-2xl glow-pink active:scale-[0.99] flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-white" />
                Reproducir Ronda (Audio en TV)
              </button>
            )}

            {isRoundResult && !isFinished && (
              <button
                onClick={handlePlayRound}
                className="w-full py-4 rounded-2xl text-base font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-2xl glow-cyan active:scale-[0.99] flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                Siguiente Canción (Enter)
              </button>
            )}

            {isFinished && (
              <div className="text-center p-3 rounded-2xl bg-amber-950/60 border border-amber-500 text-amber-300 font-bold">
                🏆 ¡Partida Finalizada! Ganador: {room.winner ? room.winner.nickname : 'Empate'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom bar with Room Code reminder */}
      <footer className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-800/80 pt-2 z-10">
        <span>Controles TV: <strong>ENTER</strong> para reproducir ronda • <strong>F</strong> pantalla completa</span>
        <span className="font-mono text-cyan-400">Código de Sala: {roomCode}</span>
      </footer>
    </div>
  );
};

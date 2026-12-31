import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { fireConfetti, resetConfetti } from '../lib/confetti';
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
  FastForward,
  Bomb,
  Swords,
  ShieldAlert,
  Headphones,
  HelpCircle,
  Share2,
  Sparkles,
  Music2,
  Lightbulb,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { VinylCard } from '../components/VinylCard';
import { AvatarVisual } from '../components/AvatarVisual';
import { getNameStyleClass } from '../lib/lobbyFrames';
import { TimelineTrack } from '../components/TimelineTrack';
import { AudioBar } from '../components/AudioBar';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { RoomState, RumbleVariant, RoomAudioMode, PartyChallengeMode, Genre, Song } from '../types';
import { Socket } from 'socket.io-client';
import { getApiUrl, getPublicAppUrl } from '../config/api';
import { TriviaAnnouncementBanner, TriviaAwardNotification } from '../components/TriviaAnnouncementBanner';
import { RumbleModeSelector, getRumbleModeMeta } from '../components/RumbleModeSelector';
import { StealCardModal } from '../components/StealCardModal';
import { useFullscreenLandscape } from '../hooks/useFullscreenLandscape';
import { LandscapeFullscreenButton, LandscapePromptBanner } from '../components/LandscapeFullscreenBar';
import { InviteFriendsModal } from '../components/InviteFriendsModal';
import { ReportSongButton } from '../components/ReportSongButton';
import { FavoriteSongButton } from '../components/FavoriteSongButton';
import { ModeInstructionsCard, ModeInstructionsModal } from '../components/ModeInstructionsModal';
import { PartyChallengeSelector, PartyChallengeBanner } from '../lib/partyChallenges';
import {
  LiveReactionsOverlay,
  LiveReactionBar,
  LiveReactionEvent,
} from '../components/LiveReactionsOverlay';
import { useAuth } from '../context/AuthContext';
import { DECADE_PRESETS, getDecadePreset } from '../lib/decadeFilters';
import { getLobbyFrame } from '../lib/lobbyFrames';
import { playBonus, playVictory, playTap } from '../lib/soundFx';
import { shareMatchResult } from '../lib/share';

interface RoyalRumbleHostScreenProps {
  socket: Socket | null;
  initialInviteFriendIds?: number[];
  onClearInitialInviteFriends?: () => void;
  onBackToHome: () => void;
}

export const RoyalRumbleHostScreen: React.FC<RoyalRumbleHostScreenProps> = ({
  socket,
  initialInviteFriendIds = [],
  onClearInitialInviteFriends,
  onBackToHome,
}) => {
  const { user, isAuthenticated } = useAuth();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [autoInvitedIds, setAutoInvitedIds] = useState<number[]>([]);
  const [inviteToast, setInviteToast] = useState<string | null>(null);

  // Setup state
  const [isCreating, setIsCreating] = useState(true);
  const [variant, setVariant] = useState<RumbleVariant>('survival');
  const [audioMode, setAudioMode] = useState<RoomAudioMode>('host_only');
  const [partyChallengeMode, setPartyChallengeMode] = useState<PartyChallengeMode>('off');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>([]);
  const [selectedDecadeId, setSelectedDecadeId] = useState<string>('all');
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [reactions, setReactions] = useState<LiveReactionEvent[]>([]);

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
  const [triviaOpen, setTriviaOpen] = useState(false);
  const [guessTitle, setGuessTitle] = useState('');
  const [guessArtist, setGuessArtist] = useState('');
  const [hasWonInstrument, setHasWonInstrument] = useState(false);
  const [triviaMsg, setTriviaMsg] = useState<{ success: boolean; text: string } | null>(null);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [awardNotification, setAwardNotification] = useState<TriviaAwardNotification | null>(null);
  const [isStealModalOpen, setIsStealModalOpen] = useState(false);
  const [isYearsIlluminated, setIsYearsIlluminated] = useState(false);
  const [showRematchModal, setShowRematchModal] = useState(false);
  const [rematchVariant, setRematchVariant] = useState<RumbleVariant>('survival');
  const [rematchGenreId, setRematchGenreId] = useState<number | null>(null);

  // Host Audio Player
  const { isPlaying, autoplayBlocked, progress, currentTime, unlockAudio, playSong, stop, toggle } = useAudioPlayer();

  // Fullscreen & Landscape hook
  const {
    isFullscreen,
    isLandscape,
    rotateHint,
    enterFullscreenLandscape,
    toggleFullscreenLandscape,
  } = useFullscreenLandscape();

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
      setTriviaOpen(false);
      setGuessTitle('');
      setGuessArtist('');
      setHasWonInstrument(false);
      setTriviaMsg(null);
      setActiveHint(null);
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

    socket.on('reaction_received', (evt: LiveReactionEvent) => {
      if (!evt?.id) return;
      setReactions((prev) => [...prev.slice(-11), evt]);
      window.setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== evt.id));
      }, 2500);
    });

    socket.on('round_evaluated', (payload: any) => {
      stop(); // stop audio
      setRevealedSong(payload.revealedSong);
      setRoundResults(payload.results);
      setRoom(payload.roomState);

      if (payload.isGameOver) {
        playVictory();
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
      setHostSlotIndex(null);
      setHostLockedIn(false);
      setTriviaOpen(false);
      setGuessTitle('');
      setGuessArtist('');
      setHasWonInstrument(false);
      setTriviaMsg(null);
      setActiveHint(null);
      setRoundTimeLeft(restartedRoom.rumbleVariant === 'bomb' ? 10 : 25);
      setShowRematchModal(false);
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
      socket.off('reaction_received');
      socket.off('round_evaluated');
      socket.off('room_restarted');
      resetConfetti();
    };
  }, [socket, playSong, stop]);

  // Auto-rebind Host socket on brief network/tab reconnect so timeline & controls never disappear!
  useEffect(() => {
    if (!socket || !roomCode) return;
    const handleReconnect = () => {
      socket.emit('rejoin_host', { code: roomCode }, (res: any) => {
        if (res?.success && res.room) {
          setRoom({ ...res.room });
        }
      });
    };
    socket.on('connect', handleReconnect);
    return () => {
      socket.off('connect', handleReconnect);
    };
  }, [socket, roomCode]);

  // Auto-submit host position if entered trivia extra phase OR final second (for Bomb mode)
  const isTriviaExtra = room?.status === 'round_trivia_extra';
  useEffect(() => {
    const shouldAutoLock =
      isTriviaExtra || (room?.status === 'round_active' && roundTimeLeft <= 1);
    if (shouldAutoLock && hostSlotIndex !== null && !hostLockedIn && socket && room) {
      socket.emit('submit_guess', {
        code: room.code,
        targetIndex: hostSlotIndex,
      });
      setHostLockedIn(true);
    }
  }, [isTriviaExtra, room?.status, roundTimeLeft, hostSlotIndex, hostLockedIn, socket, room]);

  // Create room
  const handleCreateRoom = () => {
    if (!socket) return;

    const decade = getDecadePreset(selectedDecadeId);
    socket.emit(
      'create_room',
      {
        rumbleVariant: variant,
        audioMode,
        partyChallengeMode,
        initialLives: 3,
        targetCards: 10,
        selectedGenreId: selectedGenreIds.length === 1 ? selectedGenreIds[0] : selectedGenreId,
        selectedGenreIds: selectedGenreIds.length > 0 ? selectedGenreIds : null,
        minYear: decade.minYear,
        maxYear: decade.maxYear,
        hostNickname: user?.displayName || 'Host',
        avatar: user?.avatar || '👑',
        avatarEffect: user?.avatarEffect || null,
        nameStyle: user?.equippedNameStyle || null,
        title: user?.equippedTitle || null,
        frame: user?.equippedFrame || null,
        isAlphaFounder: user?.isAlphaFounder !== false,
      },
      (res: any) => {
        if (res.success) {
          const createdCode: string = res.room.code;
          setRoom(res.room);
          setRoomCode(createdCode);
          setIsCreating(false);

          // Auto-send live match invites to all friends queued from FriendsScreen!
          if (initialInviteFriendIds.length > 0) {
            const uniqueIds = Array.from(new Set(initialInviteFriendIds));
            const sentIds: number[] = [];
            let remaining = uniqueIds.length;
            for (const fid of uniqueIds) {
              socket.emit('send_match_invite', { roomCode: createdCode, receiverId: fid }, (invRes: any) => {
                if (invRes?.success) {
                  sentIds.push(fid);
                }
                remaining -= 1;
                if (remaining <= 0) {
                  setAutoInvitedIds(sentIds);
                  if (sentIds.length > 0) {
                    setInviteToast(
                      `✅ Invitación enviada en vivo a ${sentIds.length} ${sentIds.length === 1 ? 'amigo' : 'amigos'}`
                    );
                    setTimeout(() => setInviteToast(null), 5000);
                  }
                }
              });
            }
            onClearInitialInviteFriends?.();
          }
        } else {
          alert('Error creando sala: ' + res.error);
        }
      }
    );
  };

  const handleLeaveToHome = () => {
    stop();
    if (socket && roomCode) {
      socket.emit('leave_room', { code: roomCode });
    }
    onBackToHome();
  };

  // Host starts game — unlocks audio immediately inside the click gesture & auto-starts Round 1!
  const handleStartGame = () => {
    if (!socket || !room) return;
    unlockAudio();
    socket.emit('start_game', { code: room.code }, (res: any) => {
      if (res?.success) {
        setHostSlotIndex(null);
        setHostLockedIn(false);
        socket.emit('host_play_round', { code: room.code });
      }
    });
  };

  // Host plays round (Unlocks audio on this device and starts 25s timer)
  const handlePlayRound = () => {
    if (!socket || !room) return;
    unlockAudio();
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

  const joinUrl = `${getPublicAppUrl()}/?join=${roomCode}`;

  const playersList = room ? Object.values(room.players) : [];
  const joinedClients = playersList.filter((p) => !p.isHost);
  const activePlayers = playersList.filter((p) => !p.isEliminated);

  // 1. CREATE ROOM FORM
  if (isCreating) {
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
            <h2 className="font-bold text-sm text-cyan-400 uppercase tracking-wider">
              Crear Sala Live Party
            </h2>
            <span className="text-[10px] text-slate-400">Multidispositivo • Hasta 16 jugadores</span>
          </div>
          <div className="w-8" />
        </header>

        <div className="flex flex-col gap-5 py-2">
          {/* Variant Selector (All 7 Modes) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300">
                1. Elige el Modo de Juego
              </label>
              <span className="text-[10px] font-bold text-pink-400">
                {getRumbleModeMeta(variant).shortLabel}
              </span>
            </div>
            <RumbleModeSelector
              selectedVariant={variant}
              onSelectVariant={setVariant}
            />
            <div className="mt-2.5">
              <ModeInstructionsCard mode={variant} />
            </div>
          </div>

          {/* Audio Playback Mode Selector (Host Only vs All Devices) */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              2. ¿Dónde sonará la música?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setAudioMode('host_only')}
                className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  audioMode === 'host_only'
                    ? 'border-pink-400 bg-pink-950/40 text-white shadow-lg'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  audioMode === 'host_only' ? 'bg-pink-500/25 text-pink-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black">Solo en este dispositivo (Host)</div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    Ideal si están juntos en la misma sala escuchando en una bocina o tu celular.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAudioMode('all_devices')}
                className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  audioMode === 'all_devices'
                    ? 'border-cyan-400 bg-cyan-950/40 text-white shadow-lg'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  audioMode === 'all_devices' ? 'bg-cyan-500/25 text-cyan-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black">En todos los dispositivos</div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    Cada jugador escucha la canción en su propio celular o PC (ideal a distancia).
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Genre Mix Filter + Decade Filter */}
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-300">
                  3. Catálogo de Canciones (Mix)
                </label>
                <span className="text-[10px] font-bold text-amber-300">
                  {selectedGenreIds.length === 0
                    ? 'Todos los Géneros'
                    : selectedGenreIds.length === 1
                      ? genres.find((g) => g.id === selectedGenreIds[0])?.name || '1 género'
                      : `Mix (${selectedGenreIds.length} géneros)`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                          setSelectedGenreId(null);
                        } else {
                          setSelectedGenreIds((prev) =>
                            prev.includes(g.id)
                              ? prev.filter((id) => id !== g.id)
                              : [...prev, g.id]
                          );
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                        active
                          ? 'border-amber-400 bg-amber-950/40 text-amber-300'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-base">{g.icon}</span>
                      <span className="truncate">{g.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300">
                  4. Filtro por Décadas
                </label>
                <span className="text-[10px] font-bold text-cyan-300">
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
                    className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${
                      selectedDecadeId === dec.id
                        ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {dec.label}
                  </button>
                ))}
              </div>
            </div>

            <PartyChallengeSelector
              value={partyChallengeMode}
              onChange={(next) => {
                playTap();
                setPartyChallengeMode(next);
              }}
            />
          </div>
        </div>

        {initialInviteFriendIds.length > 0 && (
          <div className="w-full px-3.5 py-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 text-xs font-bold flex items-center justify-between gap-2">
            <span>
              🎉 {initialInviteFriendIds.length}{' '}
              {initialInviteFriendIds.length === 1 ? 'amigo seleccionado' : 'amigos seleccionados'} — les llegará invitación automática al crear la sala
            </span>
          </div>
        )}

        <button
          onClick={handleCreateRoom}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black py-3.5 rounded-2xl text-sm shadow-xl glow-cyan transition-all active:scale-[0.98]"
        >
          {initialInviteFriendIds.length > 0
            ? `Crear Sala e Invitar a ${initialInviteFriendIds.length} ${initialInviteFriendIds.length === 1 ? 'Amigo' : 'Amigos'}`
            : 'Crear Sala Live Party y Generar Código QR'}
        </button>
      </MobileContainer>
    );
  }

  // 2. LOBBY WAITING FOR PLAYERS
  if (room && room.status === 'waiting') {
    return (
      <MobileContainer variant="hub" className="px-5 sm:px-8 py-5 justify-between">
        <header className="flex items-center justify-between pb-2 border-b border-slate-800">
          <button onClick={handleLeaveToHome} className="text-xs text-slate-400 hover:text-white">
            Cancelar
          </button>
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
            <Crown className="w-4 h-4" /> Sala Live Party
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
            room.audioMode === 'all_devices'
              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
              : 'bg-pink-500/15 border-pink-500/40 text-pink-300'
          }`}>
            {room.audioMode === 'all_devices' ? '🎧 Audio: Todos' : '🔊 Audio: Solo Host'}
          </span>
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

          {inviteToast && (
            <div className="w-full mt-3 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-bold text-center">
              {inviteToast}
            </div>
          )}

          {/* Joined Players list */}
          <div className="w-full mt-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 gap-2">
              <span className="flex items-center gap-1.5 font-bold text-slate-200">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                Jugadores Conectados ({joinedClients.length})
              </span>
              <div className="flex items-center gap-2">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="text-[11px] font-black px-2.5 py-1 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 flex items-center gap-1 active:scale-95 transition"
                  >
                    <Users className="w-3 h-3" />
                    + Invitar
                  </button>
                )}
                <span className="text-[10px]">Hasta 16</span>
              </div>
            </div>

            {joinedClients.length === 0 ? (
              <p className="text-xs text-center text-slate-500 py-3 italic">
                Esperando a que los jugadores ingresen...
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto no-scrollbar py-1">
                {joinedClients.map((p) => {
                  const frame = getLobbyFrame(p.frame || (p.isAlphaFounder ? 'alpha_neon' : null));
                  return (
                    <span
                      key={p.socketId}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${frame.chipClass}`}
                    >
                      <AvatarVisual avatar={p.avatar} effect={p.avatarEffect} svgSizeClass="w-5 h-5" />
                      <span className={getNameStyleClass(p.nameStyle)}>{p.nickname}</span>
                      {frame.badgeText && (
                        <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full ${frame.badgeClass}`}>
                          {frame.badgeText}
                        </span>
                      )}
                      {p.title && (
                        <span className="text-[9px] text-purple-200 bg-purple-500/20 px-1.5 py-0.2 rounded-full">
                          {p.title}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 w-full">
          <LiveReactionsOverlay reactions={reactions} />
          <div className="flex justify-center">
            <LiveReactionBar
              compact
              onSend={(emoji) => socket?.emit('send_reaction', { code: room.code, emoji })}
            />
          </div>
          {isAuthenticated && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="w-full py-2.5 rounded-2xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              <Users className="w-4 h-4 text-cyan-400" />
              Invitar Amigos en Vivo
            </button>
          )}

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
        </div>

        <InviteFriendsModal
          isOpen={showInviteModal}
          roomCode={roomCode}
          socket={socket}
          initialInvitedIds={autoInvitedIds}
          onClose={() => setShowInviteModal(false)}
        />
      </MobileContainer>
    );
  }

  // 3. IN-GAME HOST SCREEN (Audio Master Controller & Realtime Monitor)
  const isRoundResult = (room?.status === 'round_result') || !!revealedSong;
  const isRoundActive = !isRoundResult && (room?.status === 'round_active' || isTriviaExtra || (room?.status === 'playing' && roundTimeLeft < 25));
  const isFinished = room?.status === 'finished';
  const hostPlayer = room?.players
    ? (socket?.id && room.players[socket.id]) ||
      Object.values(room.players).find((p) => p.isHost) ||
      null
    : null;

  const handleHostConfirmPlacement = () => {
    if (hostSlotIndex !== null && socket && room) {
      socket.emit('submit_guess', {
        code: room.code,
        targetIndex: hostSlotIndex,
      });
      setHostLockedIn(true);
    }
  };

  const handleHostGuessTrivia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !room || hasWonInstrument) return;
    if (!guessTitle.trim() || !guessArtist.trim()) {
      setTriviaMsg({
        success: false,
        text: 'Escribe tanto el nombre de la canción como el del artista (los 2 o nada).',
      });
      return;
    }
    socket.emit(
      'guess_trivia',
      { code: room.code, title: guessTitle.trim(), artist: guessArtist.trim() },
      (res: any) => {
        if (res?.matched) {
          setHasWonInstrument(true);
          setTriviaMsg({ success: true, text: res.message });
        } else {
          setTriviaMsg({ success: false, text: res?.message || res?.error || 'No coincide' });
        }
      }
    );
  };

  const handleHostUseClue = () => {
    if (!socket || !room) return;
    socket.emit('use_clue', { code: room.code }, (res: any) => {
      if (res?.success && res.hint) setActiveHint(res.hint);
    });
  };

  const handleHostUseWildcard = () => {
    if (!socket || !room) return;
    socket.emit('use_wildcard', { code: room.code }, (res: any) => {
      if (res?.success) {
        setHostLockedIn(true);
        setActiveHint('🌟 ¡Comodín usado! Tu carta se colocará automáticamente en el año correcto.');
      }
    });
  };

  const handleSkipToEvaluate = () => {
    if (socket && room) {
      socket.emit('skip_to_evaluate', { code: room.code });
    }
  };

  const handleOpenRematch = () => {
    if (room) {
      setRematchVariant(room.rumbleVariant);
      setRematchGenreId(room.selectedGenreId);
    }
    setShowRematchModal(true);
  };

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

  return (
    <MobileContainer className="justify-between lg:justify-start px-3 sm:px-6 pt-3 pb-12 gap-2 lg:gap-4">
      {/* Live Floating Emoji Reactions */}
      <LiveReactionsOverlay reactions={reactions} />

      {/* Live Instrument Announcement Banner */}
      <TriviaAnnouncementBanner
        notification={awardNotification}
        onDismiss={() => setAwardNotification(null)}
      />

      {/* Top Header */}
      <header className="w-full flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-xs text-slate-100 leading-none truncate">
              {hostPlayer?.nickname || 'Anfitrión'} (Tú juegas)
            </h3>
            <span className="text-[10px] text-cyan-400 font-mono">
              Sala: {roomCode} • Cartas: {hostPlayer?.timeline?.length || 0}
            </span>
          </div>
        </div>

        {/* Host Lives/Cards, Round number, Instructions, Rematch & Fullscreen Horizontal */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hostPlayer && (room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb') && (
            <div className="bg-pink-950/70 border border-pink-500/40 px-2 py-1 rounded-full text-xs font-mono font-bold text-pink-300 flex items-center gap-1">
              <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
              {hostPlayer.lives}
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowInstructionsModal(true)}
            className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-cyan-300 flex items-center justify-center transition"
            title="Instrucciones del modo"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={handleOpenRematch}
            className="bg-purple-950/80 border border-purple-500/50 px-2.5 py-1 rounded-xl text-xs font-bold text-purple-200 flex items-center gap-1 active:scale-95"
            title="Volver a jugar o cambiar modo con toda la sala"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Revancha</span>
          </button>
          <div className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-xs font-mono font-bold text-pink-400">
            R{room?.currentRound}
          </div>
          <LandscapeFullscreenButton
            isFullscreen={isFullscreen}
            isLandscape={isLandscape}
            onToggle={toggleFullscreenLandscape}
          />
        </div>
      </header>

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

      {/* Synchronized Countdown & Audio Progress Bar */}
      <div className="w-full px-1 my-1 flex flex-col gap-1.5">
        <AudioBar
          isPlaying={isPlaying}
          progress={progress}
          currentTime={currentTime}
          duration={room?.rumbleVariant === 'bomb' ? 10 : 30}
          showPlayButton={autoplayBlocked || isRoundActive}
          onTogglePlay={toggle}
        />

        {autoplayBlocked && isRoundActive && (
          <button
            type="button"
            onClick={toggle}
            className="w-full py-2 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-black flex items-center justify-center gap-1.5 animate-pulse"
          >
            <Volume2 className="w-4 h-4" />
            Toca aquí para escuchar el audio de la ronda
          </button>
        )}

        {/* Prominent Top Host Round Controls — always visible without scrolling! */}
        {room?.status === 'playing' && (
          <button
            onClick={handlePlayRound}
            className="w-full py-3 rounded-2xl text-xs font-black bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-xl glow-pink active:scale-[0.98] flex items-center justify-center gap-2 animate-pulse"
          >
            <Play className="w-4 h-4 fill-white" />
            ▶ Reproducir Ronda 1 (Iniciar Audio & Temporizador)
          </button>
        )}

        {isRoundResult && !isFinished && (
          <button
            onClick={handlePlayRound}
            className="w-full py-3 rounded-2xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-xl glow-cyan active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Siguiente Ronda →
          </button>
        )}

        {isTriviaExtra && (
          <button
            onClick={handleSkipToEvaluate}
            className="w-full py-2.5 rounded-2xl text-xs font-black bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <FastForward className="w-4 h-4 fill-slate-950" />
            Terminar Trivia Extra & Revelar Resultados Ahora
          </button>
        )}
      </div>

      {/* Mode Badge / Cursed Decade Banner / Bomb Ticker */}
      {room?.rumbleVariant === 'cursed_decade' && room.cursedDecade && (
        <div className="w-full px-1 my-1">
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
            {isRoundActive && !hostLockedIn && (
              <button
                onClick={() => {
                  socket?.emit('trigger_sabotage', { code: room.code }, () => {
                    setHostLockedIn(true);
                  });
                }}
                className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] uppercase active:scale-95"
              >
                🚨 ¡Sabotaje!
              </button>
            )}
          </div>
        </div>
      )}

      {/* Timer Badge during active round / trivia extra */}
      {isRoundActive && (
        <div className="w-full flex items-center justify-center py-1">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full border shadow-sm ${
              room?.rumbleVariant === 'bomb'
                ? 'bg-red-950/90 border-red-500/70 glow-pink animate-pulse'
                : isTriviaExtra
                ? 'bg-amber-950/90 border-amber-500/50 glow-amber'
                : 'bg-slate-900/90 border-cyan-500/40 glow-cyan'
            }`}
          >
            {room?.rumbleVariant === 'bomb' ? (
              <Bomb className="w-3.5 h-3.5 text-red-400 animate-bounce" />
            ) : (
              <Clock
                className={`w-3.5 h-3.5 animate-pulse ${
                  isTriviaExtra ? 'text-amber-400' : 'text-cyan-400'
                }`}
              />
            )}
            <span
              className={`text-xs font-mono font-black ${
                room?.rumbleVariant === 'bomb'
                  ? 'text-red-300'
                  : isTriviaExtra
                  ? 'text-amber-300'
                  : 'text-cyan-300'
              }`}
            >
              {room?.rumbleVariant === 'bomb'
                ? `💣 ¡BOMBA ACTIVA!: ${roundTimeLeft}s`
                : isTriviaExtra
                ? `⏳ Tiempo Extra de Trivia: ${roundTimeLeft}s`
                : `Tiempo para responder: ${roundTimeLeft}s`}
            </span>
          </div>
        </div>
      )}

      {/* Desktop Stage: Vinyl Card + Live Player Status Board side-by-side on lg+ */}
      <div className="w-full flex flex-col lg:grid lg:grid-cols-[280px_1fr] lg:items-center gap-3 lg:gap-5 my-auto lg:my-0">
      {/* Center Display: Waiting for Trigger OR Revealed Song Card */}
      <div className="w-full flex flex-col items-center justify-center py-1">
        {isRoundResult && revealedSong ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center gap-2"
          >
            <VinylCard
              size="normal"
              title={revealedSong.title}
              artist={revealedSong.artist}
              year={revealedSong.year}
              coverUrl={revealedSong.cover_url}
              isRevealed={true}
            />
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
            {room?.partyChallengeMode && room.partyChallengeMode !== 'off' && roundResults.some((r) => !r.correct) && (
              <div className="w-full max-w-[360px]">
                <PartyChallengeBanner
                  mode={room.partyChallengeMode}
                  seed={revealedSong.id + (room.currentRound || 1)}
                  playerName="Quienes fallaron"
                />
              </div>
            )}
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

      {/* Live Player Status Board (includes Host + all joined players) */}
      <div className="w-full bg-slate-900/80 border border-slate-800 rounded-2xl p-2.5 lg:p-4 max-h-36 lg:max-h-64 overflow-y-auto no-scrollbar">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
          <span>Jugadores ({playersList.length}/17) • {getRumbleModeMeta(room?.rumbleVariant).shortLabel}</span>
          <span>{room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb' ? 'Vidas' : 'Cartas'}</span>
        </div>

        <div className="space-y-1">
          {playersList.map((p) => (
            <div
              key={p.socketId}
              className={`flex items-center justify-between px-2 py-1 rounded-xl text-xs ${
                p.isEliminated
                  ? 'bg-rose-950/20 text-slate-600 line-through'
                  : p.isHost
                    ? 'bg-amber-950/35 border border-amber-500/30 text-amber-100'
                    : 'bg-slate-800/60 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <AvatarVisual avatar={p.avatar} effect={p.avatarEffect} svgSizeClass="w-5 h-5" />
                <span className={`font-semibold truncate max-w-[110px] ${getNameStyleClass(p.nameStyle)}`}>
                  {p.nickname}
                </span>
                {p.isHost && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold shrink-0">
                    👑 Tú
                  </span>
                )}
                {p.teamName && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/50 font-bold shrink-0">
                    {p.teamName}
                  </span>
                )}
                {isRoundActive && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold shrink-0 ${
                      p.hasGuessedThisRound
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/50'
                        : 'bg-amber-950 text-amber-400 animate-pulse'
                    }`}
                  >
                    {p.sabotageTriggered ? '🚨 Sabotaje' : p.hasGuessedThisRound ? 'Listo' : 'Pensando...'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 font-mono font-bold shrink-0">
                {room?.rumbleVariant === 'survival' || room?.rumbleVariant === 'bomb' ? (
                  <span className="flex items-center gap-0.5 text-pink-400">
                    <Heart className="w-3 h-3 fill-pink-500" /> {p.lives}
                  </span>
                ) : (
                  <span className="text-cyan-400">{p.timeline.length}/{room?.targetCards || 10}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      </div>

      {/* Host Steal Card Modal */}
      {hostPlayer && room && (
        <StealCardModal
          isOpen={isStealModalOpen}
          onClose={() => setIsStealModalOpen(false)}
          activePlayer={{
            id: hostPlayer.socketId,
            name: hostPlayer.nickname,
            avatar: hostPlayer.avatar,
            score: hostPlayer.score,
            timeline: hostPlayer.timeline,
            instruments: hostPlayer.instruments || [],
          }}
          rivals={joinedClients.map((p) => ({
            id: p.socketId,
            name: p.nickname,
            avatar: p.avatar,
            score: p.score,
            timeline: p.timeline,
            instruments: p.instruments || [],
          }))}
          onStealCard={(targetSocketId, cardIndex) => {
            socket?.emit('steal_card', { code: room.code, targetSocketId, cardIndex }, () => {
              setIsStealModalOpen(false);
            });
          }}
        />
      )}

      {/* Host's Own Interactive Timeline Track + Instruments & Trivia */}
      {hostPlayer && (
        <div className="w-full bg-slate-900/80 border-t border-slate-800 rounded-t-2xl pt-2 backdrop-blur-md flex flex-col gap-1.5">
          {/* Host Instruments & "¿Te la sabes?" Trivia Bar */}
          {!hostPlayer.isEliminated && isRoundActive && (
            <div className="px-3 flex flex-col gap-1.5">
              <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl px-3 py-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Instrumentos:
                  </span>
                  <div className="flex items-center gap-1">
                    {!hostPlayer.instruments || hostPlayer.instruments.length === 0 ? (
                      <span className="text-[11px] text-slate-500 italic">0/3</span>
                    ) : (
                      hostPlayer.instruments.map((inst, i) => (
                        <span key={i} className="text-sm">{inst}</span>
                      ))
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ({hostPlayer.instruments?.length || 0}/3)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setTriviaOpen((v) => !v)}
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

              {activeHint && (
                <div className="w-full bg-indigo-950/90 border border-indigo-500/60 p-2 rounded-xl flex items-start justify-between text-xs text-indigo-200">
                  <div className="flex items-start gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                    <span>{activeHint}</span>
                  </div>
                  <button onClick={() => setActiveHint(null)} className="text-indigo-400 hover:text-white ml-2 text-xs">
                    ✕
                  </button>
                </div>
              )}

              {hostPlayer.instruments && hostPlayer.instruments.length >= 3 && !hostLockedIn && (
                <div className="w-full bg-gradient-to-r from-amber-950/60 to-purple-950/60 border border-amber-500/60 rounded-xl p-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    ¡Comodines listos!
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleHostUseClue}
                      className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/50 text-[10px] font-bold text-amber-300"
                    >
                      Pista
                    </button>
                    <button
                      type="button"
                      onClick={handleHostUseWildcard}
                      className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black glow-amber"
                    >
                      Comodín
                    </button>
                  </div>
                </div>
              )}

              {triviaOpen && (
                <form
                  onSubmit={handleHostGuessTrivia}
                  className="bg-slate-950/90 border border-amber-500/40 rounded-2xl p-2.5 flex flex-col gap-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={guessTitle}
                      onChange={(e) => setGuessTitle(e.target.value)}
                      disabled={hasWonInstrument}
                      placeholder="Nombre de la canción..."
                      className="bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                    />
                    <input
                      type="text"
                      value={guessArtist}
                      onChange={(e) => setGuessArtist(e.target.value)}
                      disabled={hasWonInstrument}
                      placeholder="Artista o banda..."
                      className="bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {triviaMsg ? (
                      <span className={`text-[11px] font-semibold ${triviaMsg.success ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {triviaMsg.text}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">
                        Acierta canción y artista (≥95%) para ganar 1 instrumento
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={hasWonInstrument}
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs"
                    >
                      {hasWonInstrument ? '¡Ganado!' : 'Probar'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {room?.rumbleVariant === 'quantum_jump' && (
            <div className="px-3 pt-1 flex justify-end">
              <button
                onClick={() => {
                  socket?.emit('use_illuminate', { code: room.code }, (res: any) => {
                    if (res?.success) {
                      setIsYearsIlluminated(true);
                      setTimeout(() => setIsYearsIlluminated(false), 6000);
                    }
                  });
                }}
                disabled={(hostPlayer.instruments?.length || 0) < 1 || isYearsIlluminated}
                className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-500 disabled:opacity-50"
              >
                💡 {isYearsIlluminated ? '¡Iluminado!' : 'Iluminar Años (1 🎷)'}
              </button>
            </div>
          )}
          {room?.rumbleVariant === 'steal' && hostPlayer.canSteal && (
            <div className="px-3 pt-1 flex justify-center">
              <button
                onClick={() => setIsStealModalOpen(true)}
                className="text-[11px] font-black px-3 py-1 rounded-full bg-cyan-500 text-slate-950 glow-cyan flex items-center gap-1 animate-pulse"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>⚔️ ¡Robar Carta a un Rival!</span>
              </button>
            </div>
          )}
          <TimelineTrack
            timeline={hostPlayer.timeline || []}
            selectedIndex={hostSlotIndex}
            hideYears={room?.rumbleVariant === 'quantum_jump' && !isYearsIlluminated}
            onSelectSlot={(idx) => {
              if (!isRoundActive || hostPlayer.isEliminated || isTriviaExtra) return;
              setHostSlotIndex(idx);
              if (hostLockedIn && socket && room) {
                socket.emit('submit_guess', { code: room.code, targetIndex: idx });
              }
            }}
            disabled={!isRoundActive || hostPlayer.isEliminated || isTriviaExtra}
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
            <div className="text-[11px] text-emerald-400 font-bold text-center pb-2 flex items-center justify-center gap-1.5 flex-wrap px-3">
              <Check className="w-3.5 h-3.5" />
              <span>
                ¡Tu posición está guardada!{' '}
                {!isTriviaExtra
                  ? `Puedes tocar otro (+) para cambiarla antes de que termine el tiempo (${roundTimeLeft}s).`
                  : 'Esperando evaluación...'}
              </span>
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

        {isRoundResult && !isFinished && (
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
              🏆 ¡Partida Finalizada! {room.winner ? `Ganador: ${room.winner.avatar} ${room.winner.nickname}` : 'Empate'}
            </div>
            <button
              onClick={async () => {
                const winnerText = room.winner
                  ? `🏆 ¡${room.winner.avatar} ${room.winner.nickname} ganó nuestra partida Live Party en EraSpin!`
                  : '🎵 ¡Partidaza Live Party en EraSpin!';
                const outcome = await shareMatchResult({
                  title: '¡Resultado Live Party - EraSpin!',
                  text: `${winnerText}\nModo: ${getRumbleModeMeta(room.rumbleVariant).name} • ${playersList.length} jugadores\n¡Juega gratis con tus amigos!`,
                  url: 'https://eraspin.app',
                });
                if (outcome === 'copied') {
                  setShareMsg('¡Resultado copiado para WhatsApp!');
                  setTimeout(() => setShareMsg(null), 2500);
                } else if (outcome === 'shared') {
                  setShareMsg('¡Compartido!');
                  setTimeout(() => setShareMsg(null), 2000);
                }
              }}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-black flex items-center justify-center gap-2 shadow-lg active:scale-95"
            >
              {shareMsg ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{shareMsg || 'Compartir Resultado'}</span>
            </button>
            <button
              onClick={handleOpenRematch}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 text-white text-xs font-black shadow-xl glow-pink flex items-center justify-center gap-2 active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              Volver a Jugar con Toda la Sala (Cambiar Modo)
            </button>
            <button
              onClick={onBackToHome}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
            >
              Salir al Menú Principal
            </button>
          </div>
        )}
      </div>

      <ModeInstructionsModal
        mode={room?.rumbleVariant || variant}
        isOpen={showInstructionsModal}
        onClose={() => setShowInstructionsModal(false)}
      />

      {/* Rematch / Change Game Mode Modal for Mobile Host */}
      {showRematchModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-3 overflow-y-auto">
          <div className="w-full max-w-[420px] bg-slate-900 border border-purple-500/60 rounded-3xl p-4 shadow-2xl flex flex-col gap-3 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-black text-slate-100 flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-pink-400" />
                  Revancha con Toda la Sala ({joinedClients.length})
                </h3>
                <p className="text-[10px] text-slate-400">
                  Cambia de modo o género sin desconectar a nadie
                </p>
              </div>
              <button
                onClick={() => setShowRematchModal(false)}
                className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <span className="text-[11px] font-bold text-pink-400 block mb-1.5">
                1. Nuevo Modo de Juego
              </span>
              <RumbleModeSelector
                selectedVariant={rematchVariant}
                onSelectVariant={setRematchVariant}
              />
            </div>

            <div>
              <span className="text-[11px] font-bold text-cyan-400 block mb-1.5">
                2. Catálogo Musical
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {genres.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setRematchGenreId(g.id === 1 ? null : g.id)}
                    className={`p-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 ${
                      rematchGenreId === g.id || (!rematchGenreId && g.slug === 'all')
                        ? 'border-amber-400 bg-amber-950/50 text-amber-300'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    <span>{g.icon}</span>
                    <span className="truncate">{g.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => handleRestartRoom(true)}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 text-white font-black text-xs shadow-xl glow-pink"
              >
                🚀 ¡Iniciar Revancha Ahora!
              </button>
              <button
                onClick={() => handleRestartRoom(false)}
                className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
              >
                Volver al Lobby (Mostrar QR)
              </button>
            </div>
          </div>
        </div>
      )}
    </MobileContainer>
  );
};

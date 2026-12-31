import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Disc3,
  Users,
  Wifi,
  Trophy,
  HelpCircle,
  ChevronRight,
  Play,
  Tv,
  LogIn,
  Smartphone,
  Sparkles,
  Volume2,
  Calendar,
  Flame,
  Infinity as InfinityIcon,
  Swords,
  Lock,
  Zap,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { MobileContainer } from '../components/MobileContainer';
import { AlphaTesterModal } from '../components/AlphaTesterModal';
import { HowToPlayGuideModal } from '../components/HowToPlayGuideModal';
import { DailyLoginBonusCard } from '../components/DailyLoginBonusCard';
import { AvatarVisual } from '../components/AvatarVisual';
import { getNameStyleClass } from '../lib/lobbyFrames';
import { PartyGameMode } from '../types';
import { useAuth } from '../context/AuthContext';
import { APP_VERSION } from '../config/version';

interface HomeScreenProps {
  onSelectPassAndPlay: (mode?: PartyGameMode) => void;
  onSelectHostRoom: () => void;
  onSelectJoinRoom: (code?: string) => void;
  onSelectDailyChallenge?: () => void;
  onSelectSoloEndless?: () => void;
  onSelectBlitzQuiz?: () => void;
  onSelectDuel?: () => void;
  onSelectTvMode?: () => void;
  onOpenProfile?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectPassAndPlay,
  onSelectHostRoom,
  onSelectJoinRoom,
  onSelectDailyChallenge,
  onSelectSoloEndless,
  onSelectBlitzQuiz,
  onSelectDuel,
  onSelectTvMode,
  onOpenProfile,
}) => {
  const { user, isAuthenticated, authFetch, exitGuestToAuth } = useAuth();
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showAlphaModal, setShowAlphaModal] = useState(false);
  const [dailyStatus, setDailyStatus] = useState<{
    completedToday: boolean;
    score: number | null;
    total: number;
    dailyStreak: number;
    nextResetAtMs: number;
  } | null>(null);
  const isWebBrowser = !Capacitor.isNativePlatform();

  // Check if today's Daily Challenge was already completed so we lock the card until tomorrow
  useEffect(() => {
    if (!isAuthenticated) {
      setDailyStatus(null);
      return;
    }
    let cancelled = false;
    authFetch('/api/daily/status')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data?.success) {
          setDailyStatus({
            completedToday: Boolean(data.completedToday),
            score: data.score ?? null,
            total: data.total || 5,
            dailyStreak: data.dailyStreak || 0,
            nextResetAtMs: data.nextResetAtMs || Date.now() + 3600000,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, authFetch]);

  const formatUntilReset = (msTarget?: number): string => {
    if (!msTarget) return 'mañana';
    const diff = Math.max(60000, msTarget - Date.now());
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return `${hrs}h ${mins}m`;
  };

  // Auto-open interactive visual guide ONCE for first-time players
  useEffect(() => {
    try {
      const seen = localStorage.getItem('eraspin_onboarding_seen_v1');
      if (!seen) {
        setShowHowToPlay(true);
      }
    } catch {
      // ignore private storage restrictions
    }
  }, []);

  const handleCloseHowToPlay = () => {
    setShowHowToPlay(false);
    try {
      localStorage.setItem('eraspin_onboarding_seen_v1', '1');
    } catch {
      // ignore
    }
  };
  const soloBest = (() => {
    let local = 0;
    try {
      const n = Number(localStorage.getItem('eraspin_solo_best_v1'));
      if (Number.isFinite(n) && n > 0) local = Math.floor(n);
    } catch {
      // ignore
    }
    return Math.max(user?.soloBestScore || 0, local);
  })();

  return (
    <MobileContainer variant="hub" className="justify-between px-5 sm:px-8 pt-5 pb-28">
      {/* Background neon ambient lights */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 w-80 h-80 sm:w-[420px] sm:h-[420px] bg-gradient-to-tr from-pink-600/20 via-purple-600/15 to-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between w-full pt-1">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg glow-pink">
            <Disc3 className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                ERASPIN
              </span>
              <span className="text-[9px] bg-pink-500/10 border border-pink-500/30 text-pink-300 font-mono font-bold px-1.5 py-0.5 rounded">
                v{APP_VERSION}
              </span>
            </div>
            <span className="text-[10px] text-pink-400 font-bold block -mt-0.5 tracking-widest uppercase">
              Music Timeline
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-1.5 bg-slate-900/90 border border-purple-500/40 hover:border-pink-400 px-3 py-1.5 rounded-full transition active:scale-95"
              title="Ver tu perfil"
            >
              <AvatarVisual
                avatar={user.avatar}
                effect={user.avatarEffect}
                className="text-sm leading-none"
                svgSizeClass="w-5 h-5"
              />
              <span
                className={`text-xs font-bold max-w-[95px] truncate ${getNameStyleClass(
                  user.equippedNameStyle
                )}`}
              >
                {user.displayName}
              </span>
              <span className="text-[9px] font-black text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-full">
                Nv.{user.level}
              </span>
              <span className="hidden sm:inline-flex items-center gap-0.5 text-[9px] font-mono font-black text-yellow-200 bg-yellow-500/15 border border-yellow-500/30 px-1.5 py-0.5 rounded-full">
                🪙{user.coins ?? 0}
              </span>
              <span className="hidden sm:inline-flex items-center gap-0.5 text-[9px] font-mono font-black text-cyan-200 bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 rounded-full">
                💎{user.gems ?? 0}
              </span>
            </button>
          ) : (
            <button
              onClick={exitGuestToAuth}
              className="flex items-center gap-1 bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/40 text-pink-200 px-3 py-1.5 rounded-full text-xs font-bold transition active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5" />
              Entrar
            </button>
          )}

          <button
            onClick={() => setShowHowToPlay(true)}
            className="w-9 h-9 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Cómo jugar"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Visual */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 my-auto py-4 lg:py-3">
        {/* Vinyl Showcase */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.55 }}
          className="relative shrink-0"
        >
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-zinc-950 border-4 border-slate-800 flex items-center justify-center shadow-2xl relative">
            <div className="absolute inset-1 rounded-full border border-slate-800/60" />
            <div className="absolute inset-4 rounded-full border border-slate-800/40" />
            <div className="absolute inset-8 rounded-full border border-slate-800/30" />

            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-500 flex flex-col items-center justify-center shadow-xl glow-pink">
              <span className="text-[8px] sm:text-[9px] font-black tracking-widest text-white">ERA</span>
              <span className="text-[10px] sm:text-[11px] font-black tracking-widest text-white -mt-0.5">SPIN</span>
            </div>
          </div>

          <motion.span
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-2 -left-3 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs px-2.5 py-1 rounded-full shadow-lg"
          >
            1975
          </motion.span>
          <motion.span
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
            className="absolute -bottom-1 -right-2 bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-black text-xs px-2.5 py-1 rounded-full shadow-lg"
          >
            2004
          </motion.span>
        </motion.div>

        <div className="text-center sm:text-left max-w-[480px]">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-1 rounded-full mb-2.5">
            <Sparkles className="w-3 h-3" /> Elige tu formato de partida
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-100 leading-tight">
            Adivina la era. <span className="bg-gradient-to-r from-pink-400 to-cyan-400 bg-clip-text text-transparent">Ordena el ritmo.</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
            Escucha fragmentos de canciones legendarias y ubícalas en tu línea del tiempo. Primero elige cómo jugar y después selecciona tu modo favorito.
          </p>
        </div>
      </div>

      {/* Main Play Options: 7-Day Login Streak Bonus + Daily Challenge + 2 Primary Cards */}
      <div className="relative z-10 flex flex-col gap-3.5 w-full">
        {isAuthenticated && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
            <DailyLoginBonusCard />
            {onSelectDailyChallenge && (
              dailyStatus?.completedToday ? (
                <div
                  aria-disabled="true"
                  className="w-full h-full bg-slate-900/80 border border-emerald-500/35 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 opacity-80 cursor-not-allowed select-none"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-slate-200">EraSpin Diario</span>
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300">
                          Completado ({dailyStatus.score}/{dailyStatus.total}) ✓
                        </span>
                        {dailyStatus.dailyStreak > 0 && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300">
                            🔥 {dailyStatus.dailyStreak}d
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        Bloqueado hasta mañana • Próximo reto en {formatUntilReset(dailyStatus.nextResetAtMs)}
                      </p>
                    </div>
                  </div>
                  <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                </div>
              ) : (
                <button
                  onClick={onSelectDailyChallenge}
                  className="w-full h-full bg-gradient-to-r from-amber-500/20 via-pink-600/20 to-purple-600/25 hover:from-amber-500/30 hover:to-purple-600/35 border border-amber-400/50 hover:border-amber-300 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 shadow-xl transition-all active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center text-slate-950 shadow-lg shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-white">EraSpin Diario</span>
                        <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 flex items-center gap-0.5">
                          <Flame className="w-2.5 h-2.5 text-amber-400" /> 5 Canciones Hoy
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-100/80 truncate mt-0.5">
                        Reto del día • Gana XP + 40 🪙 SpinCoins y comparte tu racha
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-amber-300 shrink-0" />
                </button>
              )
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
          {/* Option 1: Pass & Play (1 Device) */}
          <div className="group bg-gradient-to-br from-pink-950/60 via-slate-900/95 to-purple-950/50 border border-pink-500/35 hover:border-pink-400/70 rounded-3xl p-5 flex flex-col justify-between gap-4 shadow-xl transition-all">
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-600 to-purple-600 flex items-center justify-center shadow-lg glow-pink shrink-0">
                  <Smartphone className="w-6 h-6 text-white" />
                </div>
                <span className="bg-pink-500/20 border border-pink-400/40 text-pink-200 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                  1 Dispositivo
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Pass & Play
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  De <strong>2 a 16 jugadores</strong> pasándose el mismo celular o computadora por turnos.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-pink-200/90">
                <span className="px-2 py-0.5 rounded-lg bg-pink-500/15 border border-pink-500/25">
                  6 modos de juego
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-purple-500/15 border border-purple-500/25">
                  Partida instantánea
                </span>
              </div>
            </div>

            <button
              onClick={() => onSelectPassAndPlay('classic')}
              className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg glow-pink transition-all active:scale-[0.98]"
            >
              <Users className="w-4 h-4" />
              <span>Elegir Modo y Jugar</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Option 2: Live Party (Multidevice up to 16 players) */}
          <div className="group bg-gradient-to-br from-cyan-950/50 via-slate-900/95 to-blue-950/50 border border-cyan-500/35 hover:border-cyan-400/70 rounded-3xl p-5 flex flex-col justify-between gap-4 shadow-xl transition-all">
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg glow-cyan shrink-0">
                  <Wifi className="w-6 h-6 text-white" />
                </div>
                <span className="bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Multidispositivo
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
                  Live Party
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Hasta <strong>16 jugadores</strong> en vivo desde su propio dispositivo. Elige audio solo en el Host o en todos.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-cyan-200/90">
                <span className="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/25">
                  7 modos de juego
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center gap-1">
                  <Volume2 className="w-3 h-3" /> Host o Todos
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onSelectHostRoom}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 py-3 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all active:scale-[0.98]"
              >
                <Trophy className="w-4 h-4 shrink-0" />
                <span>Crear Sala</span>
              </button>

              <button
                onClick={() => onSelectJoinRoom()}
                className="bg-slate-800/90 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 py-3 px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
              >
                <Play className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Unirse</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Modes: Blitz Quiz, Solo Endless & Async 1v1 Duel */}
        {(onSelectBlitzQuiz || onSelectSoloEndless || onSelectDuel) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
            {onSelectBlitzQuiz && (
              <button
                type="button"
                onClick={onSelectBlitzQuiz}
                className="w-full bg-gradient-to-r from-amber-950/75 via-slate-900/95 to-pink-950/60 hover:from-amber-900/75 hover:to-pink-900/60 border border-amber-400/50 hover:border-amber-300 text-slate-100 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 shadow-lg transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center text-slate-950 shadow shrink-0">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="font-black text-xs tracking-wide flex items-center gap-1.5 text-white flex-wrap">
                      <span>QUIZ RELÁMPAGO</span>
                      <span className="bg-amber-400/25 text-amber-200 border border-amber-400/50 text-[9px] px-1.5 py-0.5 rounded-full font-mono uppercase font-bold">
                        NUEVO
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-100/75 truncate">
                      10 rolas • 4 opciones • 12s
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
              </button>
            )}

            {onSelectSoloEndless && (
              <button
                type="button"
                onClick={onSelectSoloEndless}
                className="w-full bg-gradient-to-r from-indigo-950/70 via-slate-900/95 to-fuchsia-950/60 hover:from-indigo-900/70 hover:to-fuchsia-900/60 border border-indigo-400/40 hover:border-indigo-300 text-slate-100 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 shadow-lg transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-fuchsia-500 flex items-center justify-center text-white shadow shrink-0">
                    <InfinityIcon className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="font-black text-xs tracking-wide flex items-center gap-1.5 text-white flex-wrap">
                      <span>SOLITARIO INFINITO</span>
                      <span className="bg-indigo-500/25 text-indigo-200 border border-indigo-400/50 text-[9px] px-1.5 py-0.5 rounded-full font-mono uppercase font-bold">
                        {soloBest > 0 ? `Récord: ${soloBest}` : '3 Vidas'}
                      </span>
                    </div>
                    <div className="text-[11px] text-indigo-100/75 truncate">
                      Racha sin límite con tu mix de géneros
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-300 shrink-0" />
              </button>
            )}

            {onSelectDuel && (
              <button
                type="button"
                onClick={onSelectDuel}
                className="w-full bg-gradient-to-r from-rose-950/70 via-slate-900/95 to-amber-950/60 hover:from-rose-900/70 hover:to-amber-900/60 border border-amber-400/40 hover:border-amber-300 text-slate-100 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 shadow-lg transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-pink-600 flex items-center justify-center text-white shadow shrink-0">
                    <Swords className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="font-black text-xs tracking-wide flex items-center gap-1.5 text-white flex-wrap">
                      <span>DUELO 1 vs 1</span>
                      <span className="bg-amber-500/25 text-amber-200 border border-amber-400/50 text-[9px] px-1.5 py-0.5 rounded-full font-mono uppercase font-bold">
                        WhatsApp
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-100/75 truncate">
                      Reta por link con las mismas 5 canciones
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
              </button>
            )}
          </div>
        )}

        {/* Web-Only Android Alpha Tester Recruitment Strip (Hidden in Native Apps for Store Compliance) */}
        {isWebBrowser && (
          <button
            type="button"
            onClick={() => setShowAlphaModal(true)}
            className="w-full bg-gradient-to-r from-emerald-950/70 via-slate-900/95 to-cyan-950/60 hover:from-emerald-900/70 hover:to-cyan-900/60 border border-emerald-500/40 hover:border-emerald-400 text-slate-100 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 shadow-lg transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <div className="font-black text-xs tracking-wide flex items-center gap-1.5 text-emerald-200 flex-wrap">
                  <span>ÚNETE A LA ALPHA EN ANDROID</span>
                  <span className="bg-emerald-500/25 text-emerald-200 border border-emerald-400/50 text-[9px] px-1.5 py-0.5 rounded-full font-mono uppercase font-bold">
                    Google Play
                  </span>
                </div>
                <div className="text-[11px] text-emerald-100/70 truncate">
                  Prueba la app oficial y ayúdanos a salir a producción
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-300 shrink-0" />
          </button>
        )}

        {/* TV Mode Secondary Strip */}
        {onSelectTvMode && (
          <button
            onClick={onSelectTvMode}
            className="w-full bg-gradient-to-r from-purple-950/50 via-slate-900/90 to-indigo-950/50 hover:from-purple-900/60 hover:to-indigo-900/60 border border-purple-500/35 hover:border-purple-400 text-slate-200 hover:text-white px-4 py-3 rounded-2xl flex items-center justify-between shadow-lg transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
                <Tv className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="font-black text-xs tracking-wider flex items-center gap-1.5 text-purple-200">
                  MODO SMART TV / FIRE STICK
                  <span className="bg-purple-500/30 text-purple-200 border border-purple-500/50 text-[9px] px-1.5 py-0.5 rounded-full font-mono uppercase font-bold">
                    16:9
                  </span>
                </div>
                <div className="text-[11px] text-purple-300/70">
                  Pantalla central para audio de sala, código QR y control remoto
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-400 shrink-0" />
          </button>
        )}

        <p className="text-[10px] text-center text-slate-500 pt-1">
          Previews de audio de 30s provistos en streaming por iTunes / Apple Music.
        </p>
      </div>

      {/* Interactive 4-Step Visual How-To-Play Guide */}
      <HowToPlayGuideModal
        isOpen={showHowToPlay}
        onClose={handleCloseHowToPlay}
      />

      {isWebBrowser && (
        <AlphaTesterModal
          isOpen={showAlphaModal}
          onClose={() => setShowAlphaModal(false)}
        />
      )}
    </MobileContainer>
  );
};

import React, { useState } from 'react';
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
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { PartyGameMode } from '../types';
import { useAuth } from '../context/AuthContext';
import { APP_VERSION } from '../config/version';

interface HomeScreenProps {
  onSelectPassAndPlay: (mode?: PartyGameMode) => void;
  onSelectHostRoom: () => void;
  onSelectJoinRoom: (code?: string) => void;
  onSelectTvMode?: () => void;
  onOpenProfile?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectPassAndPlay,
  onSelectHostRoom,
  onSelectJoinRoom,
  onSelectTvMode,
  onOpenProfile,
}) => {
  const { user, isAuthenticated, exitGuestToAuth } = useAuth();
  const [showHowToPlay, setShowHowToPlay] = useState(false);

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
              <span className="text-sm leading-none">{user.avatar}</span>
              <span className="text-xs font-bold text-slate-100 max-w-[110px] truncate">{user.displayName}</span>
              <span className="text-[9px] font-black text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-full">
                Nv.{user.level}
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
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-9 my-auto py-5 sm:py-7">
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

        <div className="text-center sm:text-left max-w-[380px]">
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

      {/* Main Play Options: 2 Primary Cards side-by-side on desktop, stacked on mobile */}
      <div className="relative z-10 flex flex-col gap-3.5 w-full">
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

      {/* How to play modal */}
      {showHowToPlay && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full max-w-[440px] bg-slate-900 border border-slate-800 rounded-3xl p-5 text-slate-200 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-base text-pink-400 flex items-center gap-2">
                <Disc3 className="w-4 h-4" /> ¿Cómo se juega EraSpin?
              </h3>
              <button
                onClick={() => setShowHowToPlay(false)}
                className="text-slate-400 hover:text-white text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-pink-500/20 text-pink-400 font-bold flex items-center justify-center shrink-0">1</span>
                <p>Elige si quieres jugar en <strong>Pass & Play (1 dispositivo)</strong> o en <strong>Live Party (Multidispositivo hasta 16 jugadores)</strong>.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0">2</span>
                <p>Selecciona tu modo de juego favorito (Clásico, Bomba, Robo, Década Prohibida, Parejas, Salto Cuántico o Supervivencia).</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0">3</span>
                <p>Escucha el fragmento y ubica la canción en tu línea del tiempo. Si además aciertas el título y artista (≥95% cada uno), ganas un instrumento.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center shrink-0">4</span>
                <p>En <strong>Live Party</strong>, el Anfitrión puede elegir si la música suena <strong>solo en su dispositivo/bocina</strong> o <strong>en todos los dispositivos</strong> para jugar a distancia.</p>
              </div>
            </div>

            <button
              onClick={() => setShowHowToPlay(false)}
              className="w-full bg-pink-600 hover:bg-pink-500 text-white font-bold py-2.5 rounded-xl text-xs transition-colors mt-2"
            >
              ¡Entendido, a jugar!
            </button>
          </motion.div>
        </div>
      )}
    </MobileContainer>
  );
};

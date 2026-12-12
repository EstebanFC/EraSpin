import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Disc3, Users, Wifi, Trophy, HelpCircle, ChevronRight, Play, Tv, Bomb, Swords, ShieldAlert, Sparkles, EyeOff, LogIn } from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { PartyGameMode } from '../types';
import { useAuth } from '../context/AuthContext';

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
    <MobileContainer className="justify-between px-5 pt-5 pb-24">
      {/* Background neon ambient lights */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-72 h-72 bg-gradient-to-tr from-pink-600/20 via-purple-600/20 to-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between w-full pt-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg glow-pink">
            <Disc3 className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
                ERASPIN
              </span>
              <span className="text-[8px] bg-pink-500/10 border border-pink-500/30 text-pink-300 font-mono font-bold px-1.5 py-0.2 rounded">
                v1.0.0
              </span>
            </div>
            <span className="text-[10px] text-pink-400 font-bold block -mt-1 tracking-widest uppercase">
              Music Timeline
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-1.5 bg-slate-900/90 border border-purple-500/40 hover:border-pink-400 px-2.5 py-1 rounded-full transition active:scale-95"
              title="Ver tu perfil"
            >
              <span className="text-sm leading-none">{user.avatar}</span>
              <span className="text-xs font-bold text-slate-100 max-w-[82px] truncate">{user.displayName}</span>
              <span className="text-[9px] font-black text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-full">
                Nv.{user.level}
              </span>
            </button>
          ) : (
            <button
              onClick={exitGuestToAuth}
              className="flex items-center gap-1 bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/40 text-pink-200 px-2.5 py-1.5 rounded-full text-[11px] font-bold transition active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5" />
              Entrar
            </button>
          )}

          <button
            onClick={() => setShowHowToPlay(true)}
            className="w-8 h-8 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Cómo jugar"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Visual */}
      <div className="relative z-10 flex flex-col items-center my-auto py-4">
        {/* Vinyl Showcase */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="relative mb-6"
        >
          {/* Animated vinyl rings */}
          <div className="w-44 h-44 rounded-full bg-zinc-950 border-4 border-slate-800 flex items-center justify-center shadow-2xl relative">
            <div className="absolute inset-1 rounded-full border border-slate-800/60" />
            <div className="absolute inset-4 rounded-full border border-slate-800/40" />
            <div className="absolute inset-8 rounded-full border border-slate-800/30" />

            {/* Center label */}
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-500 flex flex-col items-center justify-center shadow-xl glow-pink">
              <span className="text-[9px] font-black tracking-widest text-white">ERA</span>
              <span className="text-[11px] font-black tracking-widest text-white -mt-0.5">SPIN</span>
            </div>
          </div>

          {/* Floating year badges */}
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

        <h2 className="text-xl font-bold text-center text-slate-100 px-4">
          Adivina la era. Ordena el ritmo.
        </h2>
        <p className="text-xs text-center text-slate-400 mt-1 max-w-[280px]">
          Escucha 30 segundos de canciones legendarias y ubícalas en tu línea del tiempo.
        </p>
      </div>

      {/* Game Mode Selection */}
      <div className="relative z-10 flex flex-col gap-3 w-full">
        {/* Pass & Play Mode */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => onSelectPassAndPlay('classic')}
            className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-xl glow-pink transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <div className="font-bold text-sm tracking-wide flex items-center gap-1.5">
                  Pass & Play
                  <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded-full uppercase">1 Celular</span>
                </div>
                <div className="text-[11px] text-pink-100">
                  2 a 16 amigos pasándose el dispositivo
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/70" />
          </button>

          {/* Quick Party Mode Launchers */}
          <div className="grid grid-cols-5 gap-1.5 px-0.5">
            {[
              { id: 'bomb' as PartyGameMode, icon: Bomb, label: 'Bomba', color: 'text-amber-400 bg-amber-500/20 border-amber-500/40' },
              { id: 'steal' as PartyGameMode, icon: Swords, label: 'Robo', color: 'text-cyan-400 bg-cyan-500/20 border-cyan-500/40' },
              { id: 'cursed_decade' as PartyGameMode, icon: ShieldAlert, label: 'Trampa', color: 'text-rose-400 bg-rose-500/20 border-rose-500/40' },
              { id: 'coop_partners' as PartyGameMode, icon: Sparkles, label: 'Parejas', color: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40' },
              { id: 'quantum_jump' as PartyGameMode, icon: EyeOff, label: 'Ciego', color: 'text-indigo-400 bg-indigo-500/20 border-indigo-500/40' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectPassAndPlay(m.id)}
                  className={`py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${m.color}`}
                  title={`Jugar directo en modo ${m.label}`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[9px] font-bold leading-none">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Royal Rumble Online Mode */}
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col gap-3 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                  Royal Rumble
                  <span className="bg-cyan-500/20 text-cyan-300 text-[10px] px-1.5 py-0.5 rounded-full uppercase font-mono">
                    En Vivo
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Multijugador en tiempo real (hasta 16)
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
            {/* Host Button */}
            <button
              onClick={onSelectHostRoom}
              className="bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-slate-200 py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Crear Sala (Host)
            </button>

            {/* Join Room */}
            <button
              onClick={() => onSelectJoinRoom()}
              className="bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Play className="w-3.5 h-3.5 text-cyan-400" />
              Unirse con Código
            </button>
          </div>
        </div>

        {/* TV Mode Button */}
        {onSelectTvMode && (
          <button
            onClick={onSelectTvMode}
            className="w-full bg-gradient-to-r from-purple-950/50 via-slate-900/90 to-indigo-950/50 hover:from-purple-900/60 hover:to-indigo-900/60 border border-purple-500/40 hover:border-purple-400 text-slate-200 hover:text-white p-3.5 rounded-2xl flex items-center justify-between shadow-xl glow-purple transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shadow-inner">
                <Tv className="w-5 h-5 animate-pulse" />
              </div>
              <div className="text-left">
                <div className="font-black text-xs tracking-wider flex items-center gap-1.5 text-purple-200">
                  MODO SMART TV / FIRE STICK
                  <span className="bg-purple-500/30 text-purple-200 border border-purple-500/50 text-[9px] px-1.5 py-0.5 rounded-full font-mono uppercase font-bold">
                    16:9
                  </span>
                </div>
                <div className="text-[10px] text-purple-300/70">
                  Pantalla central para audio de sala y código QR
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-400" />
          </button>
        )}
      </div>

      {/* How to play modal */}
      {showHowToPlay && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full max-w-[400px] bg-slate-900 border border-slate-800 rounded-3xl p-5 text-slate-200 shadow-2xl flex flex-col gap-4"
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
                <p>Escucha un fragmento de <strong>30 segundos</strong> de una canción sin ver su título ni año.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0">2</span>
                <p>Arrastra o toca el espacio de tu línea del tiempo donde creas que fue lanzada (antes, entre o después de las canciones que ya tienes).</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0">3</span>
                <p>Al confirmar, la carta se voltea revelando portada, año y artista. Si acertaste, ¡se queda en tu línea del tiempo!</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center shrink-0">4</span>
                <p>En <strong>Royal Rumble</strong>, solo el teléfono del Anfitrión reproduce la música para todo el grupo, y todos compiten en tiempo real con 25 segundos.</p>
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

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, X, Sparkles } from 'lucide-react';
import { AvatarVisual } from './AvatarVisual';
import { MatchInvite, RumbleVariant } from '../types';

const VARIANT_LABELS: Record<RumbleVariant, string> = {
  survival: '❤️ Supervivencia',
  race: '🏁 Carrera Clásica',
  bomb: '💣 Bomba de Tiempo',
  steal: '⚔️ Robo de Épocas',
  cursed_decade: '🎯 Década Prohibida',
  coop_partners: '🎪 Pistas Cómplices',
  quantum_jump: '⏳ Salto Cuántico',
};

interface MatchInviteBannerProps {
  invite: MatchInvite | null;
  onAccept: (invite: MatchInvite) => void;
  onDecline: (invite: MatchInvite) => void;
}

export const MatchInviteBanner: React.FC<MatchInviteBannerProps> = ({ invite, onAccept, onDecline }) => {
  return (
    <AnimatePresence>
      {invite && (
        <motion.div
          initial={{ y: -90, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -90, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="fixed top-3 left-0 right-0 z-[70] px-3 flex justify-center pointer-events-none"
        >
          <div className="pointer-events-auto w-full max-w-[430px] bg-slate-900/95 backdrop-blur-xl border-2 border-cyan-400/60 rounded-2xl p-3.5 shadow-[0_12px_40px_rgba(6,182,212,0.35)]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-pink-500/30 to-cyan-500/30 border border-cyan-400/40 flex items-center justify-center text-2xl shrink-0">
                  <AvatarVisual avatar={invite.sender.avatar || '🎵'} svgSizeClass="w-8 h-8" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                    <Sparkles className="w-3 h-3" />
                    ¡Invitación a Partida!
                  </div>
                  <div className="text-sm font-black text-white truncate">
                    {invite.sender.displayName} te invita
                  </div>
                  <div className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5">
                    <span>{VARIANT_LABELS[invite.rumbleVariant] || 'Live Party'}</span>
                    <span className="text-slate-600">•</span>
                    <span className="font-mono font-bold text-amber-300">Sala {invite.roomCode}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onDecline(invite)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Cerrar invitación"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={() => onDecline(invite)}
                className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
              >
                Rechazar
              </button>
              <button
                onClick={() => onAccept(invite)}
                className="py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Unirse ahora
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

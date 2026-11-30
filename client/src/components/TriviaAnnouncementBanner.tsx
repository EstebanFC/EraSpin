import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export interface TriviaAwardNotification {
  id: string;
  playerName: string;
  avatar: string;
  typeName: string; // 'la Canción' | 'el Artista'
  instrument: string;
  matchedAnswer?: string;
}

interface TriviaAnnouncementBannerProps {
  notification: TriviaAwardNotification | null;
  onDismiss?: () => void;
}

export const TriviaAnnouncementBanner: React.FC<TriviaAnnouncementBannerProps> = ({
  notification,
  onDismiss,
}) => {
  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          key={notification.id}
          initial={{ y: -60, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -60, opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] sm:max-w-md w-full pointer-events-none"
        >
          <div className="bg-gradient-to-r from-amber-950/95 via-purple-950/95 to-slate-950/95 border-2 border-amber-400/90 rounded-2xl px-4 py-3 shadow-2xl glow-amber flex items-center justify-between gap-3 backdrop-blur-xl pointer-events-auto">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-2xl shadow-inner shrink-0">
                {notification.instrument}
              </div>
              <div className="text-left">
                <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
                  ¡Instrumento Ganado!
                </div>
                <div className="text-sm font-black text-slate-100 flex items-center gap-1.5 flex-wrap">
                  <span>{notification.avatar} {notification.playerName}</span>
                  <span className="text-xs font-normal text-slate-300">adivinó</span>
                  <span className="text-amber-200 underline decoration-amber-500/60">{notification.typeName}</span>
                </div>
                {notification.matchedAnswer && (
                  <div className="text-[10px] text-amber-300/80 italic truncate max-w-[240px]">
                    "{notification.matchedAnswer}"
                  </div>
                )}
              </div>
            </div>

            <div className="text-3xl animate-bounce shrink-0">
              {notification.instrument}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

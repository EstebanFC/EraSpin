import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playTap } from '../lib/soundFx';

export interface LiveReactionEvent {
  id: string;
  emoji: string;
  senderName: string;
  senderAvatar?: string;
}

export const LIVE_REACTION_EMOJIS = ['🔥', '😂', '😱', '👏', '💀'] as const;

export const LiveReactionsOverlay: React.FC<{
  reactions: LiveReactionEvent[];
  large?: boolean;
}> = ({ reactions, large = false }) => {
  return (
    <div className="fixed inset-x-0 bottom-20 top-16 pointer-events-none z-[65] overflow-hidden">
      <AnimatePresence>
        {reactions.map((r, idx) => {
          const leftPct = 14 + ((r.id.charCodeAt(r.id.length - 1) * 19 + idx * 17) % 72);
          return (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 40, scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: large ? -340 : -220, scale: [0.7, 1.15, 1, 0.9] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.3, ease: 'easeOut' }}
              style={{ left: `${leftPct}%`, willChange: 'transform, opacity' }}
              className="absolute bottom-6 -translate-x-1/2 flex flex-col items-center gap-0.5"
            >
              <span className={large ? 'text-5xl drop-shadow-2xl' : 'text-3xl drop-shadow-xl'}>
                {r.emoji}
              </span>
              <span
                className={`${
                  large ? 'text-xs px-2.5 py-0.5' : 'text-[10px] px-2 py-0.5'
                } rounded-full bg-slate-950/85 border border-slate-700/80 text-slate-200 font-bold whitespace-nowrap shadow`}
              >
                {r.senderName}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export const LiveReactionBar: React.FC<{
  onSend: (emoji: string) => void;
  compact?: boolean;
}> = ({ onSend, compact = false }) => {
  const [coolingDown, setCoolingDown] = useState(false);

  const handleClick = (emoji: string) => {
    if (coolingDown) return;
    playTap();
    onSend(emoji);
    setCoolingDown(true);
    window.setTimeout(() => setCoolingDown(false), 850);
  };

  return (
    <div
      className={`inline-flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-full ${
        compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
      } shadow-md`}
    >
      {LIVE_REACTION_EMOJIS.map((emo) => (
        <button
          key={emo}
          type="button"
          disabled={coolingDown}
          onClick={() => handleClick(emo)}
          className={`${
            compact ? 'w-7 h-7 text-sm' : 'w-8 h-8 text-base'
          } rounded-full hover:bg-slate-800 active:scale-125 disabled:opacity-50 flex items-center justify-center transition-transform`}
          title={`Enviar ${emo}`}
        >
          {emo}
        </button>
      ))}
    </div>
  );
};

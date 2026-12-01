import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Shield, AlertTriangle, X } from 'lucide-react';
import { LocalPlayer, TimelineCard } from '../types';

interface StealCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePlayer: LocalPlayer;
  rivals: LocalPlayer[];
  onStealCard: (targetPlayerId: string, cardIndex: number) => void;
}

export const StealCardModal: React.FC<StealCardModalProps> = ({
  isOpen,
  onClose,
  activePlayer,
  rivals,
  onStealCard,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3">
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="w-full max-w-[420px] bg-slate-900 border border-cyan-500/50 rounded-3xl p-4 text-slate-100 shadow-2xl flex flex-col gap-3 max-h-[85vh] overflow-y-auto glow-cyan"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                <Swords className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-cyan-300">
                  ⚔️ Robo de Épocas
                </h3>
                <p className="text-[10px] text-slate-400">
                  Elige una carta de un rival para robarla a tu colección
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Rivals List */}
          <div className="flex flex-col gap-3 my-1">
            {rivals.length === 0 ? (
              <p className="text-xs text-center text-slate-400 py-4 italic">
                No hay rivales con cartas para robar.
              </p>
            ) : (
              rivals.map((rival) => {
                const hasShield = rival.instruments && rival.instruments.length > 0;

                return (
                  <div
                    key={rival.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{rival.avatar}</span>
                        <span>{rival.name}</span>
                        {hasShield && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] bg-amber-950 text-amber-300 px-1.5 py-0.2 rounded-full border border-amber-600/40">
                            <Shield className="w-3 h-3 text-amber-400" />
                            Escudo ({rival.instruments.length})
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {rival.timeline.length} cartas
                      </span>
                    </div>

                    {/* Rival Cards Carousel */}
                    {rival.timeline.length === 0 ? (
                      <p className="text-[11px] text-slate-500 italic py-1">
                        No tiene cartas disponibles.
                      </p>
                    ) : (
                      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
                        {rival.timeline.map((card, cIdx) => (
                          <button
                            key={cIdx}
                            type="button"
                            onClick={() => onStealCard(rival.id, cIdx)}
                            className="shrink-0 w-24 bg-slate-900 border border-slate-700/80 hover:border-cyan-400 hover:scale-105 active:scale-95 rounded-xl p-1.5 flex flex-col items-center text-center transition-all group shadow-md"
                          >
                            <div className="w-full aspect-square rounded-lg overflow-hidden bg-black mb-1 relative">
                              <img
                                src={card.cover_url || '/eraspin-logo.svg'}
                                alt={card.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-cyan-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Swords className="w-5 h-5 text-cyan-300" />
                              </div>
                            </div>
                            <span className="text-[10px] font-black text-amber-400 font-mono">
                              {card.year}
                            </span>
                            <span className="text-[9px] font-bold text-slate-200 truncate w-full">
                              {card.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

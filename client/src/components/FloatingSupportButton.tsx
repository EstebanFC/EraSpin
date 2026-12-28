import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, ExternalLink, Heart, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';

export const KOFI_DONATION_URL =
  (import.meta.env.VITE_DONATION_URL as string | undefined)?.trim() || 'https://ko-fi.com/eraspin';

interface FloatingSupportButtonProps {
  visible: boolean;
}

export const FloatingSupportButton: React.FC<FloatingSupportButtonProps> = ({ visible }) => {
  const [expandedPill, setExpandedPill] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Strictly Web-only (never rendered inside Android/iOS store apps for Play Store / App Store compliance)
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    if (!visible || isNative) return;
    setExpandedPill(true);
    const timer = window.setTimeout(() => {
      setExpandedPill(false);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [visible, isNative]);

  if (isNative || !visible) return null;

  return (
    <>
      <motion.button
        type="button"
        layout
        initial={{ opacity: 0, y: 18, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        onClick={() => setShowModal(true)}
        aria-label="Apoya a EraSpin en Ko-fi"
        title="Apóyame en Ko-fi"
        className={`fixed right-3.5 bottom-[84px] md:bottom-20 z-30 flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500/95 via-pink-500/95 to-purple-600/95 hover:from-amber-400 hover:to-purple-500 text-white border border-amber-200/50 shadow-[0_8px_24px_rgba(236,72,153,0.35)] backdrop-blur-md transition-shadow active:scale-95 ${
          expandedPill ? 'px-3.5 py-2' : 'w-11 h-11 p-0'
        }`}
      >
        <Coffee className="w-4 h-4 shrink-0" />
        <AnimatePresence initial={false}>
          {expandedPill && (
            <motion.span
              key="support-label"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.25 }}
              className="text-xs font-black tracking-wide whitespace-nowrap overflow-hidden"
            >
              Apóyame
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {showModal && (
        <div
          className="fixed inset-0 z-[88] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full max-w-[400px] bg-slate-900 border border-amber-400/45 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center text-slate-950 shadow-lg shrink-0">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white leading-tight">
                    ¿Te late EraSpin? ☕
                  </h3>
                  <p className="text-[11px] text-amber-300 font-semibold">
                    Proyecto indie hecho con pasión
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              EraSpin es un juego indie creado para prender fiestas y reuniones. Si te la pasaste increíble jugando, puedes invitarnos un café en <strong>Ko-fi</strong> para ayudarnos a mantener los servidores activos y agregar más canciones y modos.
            </p>

            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 text-[11px] text-slate-300 flex items-center gap-2">
              <Heart className="w-4 h-4 text-pink-400 fill-pink-500/40 shrink-0" />
              <span>Cualquier apoyo es 100% voluntario y hace una diferencia enorme. ¡Mil gracias!</span>
            </div>

            <a
              href={KOFI_DONATION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 hover:from-amber-300 hover:to-purple-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl transition active:scale-[0.98]"
            >
              <Coffee className="w-4 h-4" />
              <span>Invitar un café en Ko-fi</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </motion.div>
        </div>
      )}
    </>
  );
};

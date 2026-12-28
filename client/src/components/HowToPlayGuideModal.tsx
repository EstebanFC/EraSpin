import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Disc3,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Sparkles,
  Lightbulb,
  Wand2,
  Smartphone,
  Wifi,
  Tv,
  Calendar,
  Infinity as InfinityIcon,
  Swords,
  Heart,
  Flame,
  Award,
  Music2,
} from 'lucide-react';
import { playTap, playCorrect } from '../lib/soundFx';

interface HowToPlayGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOTAL_SLIDES = 4;

export const HowToPlayGuideModal: React.FC<HowToPlayGuideModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(0);
  const [demoPickedSlot, setDemoPickedSlot] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setStep(0);
    setDemoPickedSlot(null);
    onClose();
  };

  const handleNext = () => {
    playTap();
    if (step + 1 < TOTAL_SLIDES) {
      setStep((s) => s + 1);
    } else {
      handleClose();
    }
  };

  const handlePrev = () => {
    playTap();
    setStep((s) => Math.max(0, s - 1));
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
      onClick={handleClose}
    >
      <motion.div
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-[460px] max-h-[90dvh] bg-slate-900 border border-pink-500/40 rounded-3xl p-4 sm:p-5 text-slate-200 shadow-2xl flex flex-col gap-3.5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow">
              <Disc3 className="w-4 h-4 text-white animate-spin-slow" />
            </div>
            <div>
              <h3 className="font-black text-sm text-white leading-tight">Guía Rápida de EraSpin</h3>
              <span className="text-[10px] text-cyan-300 font-bold">
                Paso {step + 1} de {TOTAL_SLIDES}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="text-[11px] font-bold text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800 transition"
            >
              Saltar
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="w-7 h-7 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
              aria-label="Cerrar guía"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Slide Content */}
        <div className="flex-1 overflow-y-auto pr-0.5 min-h-[290px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="slide-0"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-3"
              >
                <div>
                  <h4 className="text-base font-black text-white">
                    1. Cómo acomodar las canciones
                  </h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Escucha 30 segundos de una canción misteriosa y decide si salió{' '}
                    <strong className="text-cyan-300">ANTES</strong>,{' '}
                    <strong className="text-purple-300">ENTRE</strong> o{' '}
                    <strong className="text-pink-300">DESPUÉS</strong> de las cartas que ya tienes.
                  </p>
                </div>

                {/* Interactive Mini Timeline Demo */}
                <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-pink-300 flex items-center gap-1">
                      <Music2 className="w-3.5 h-3.5" /> Ejemplo: suena una rola de <span className="underline">1992</span>
                    </span>
                    <span className="text-[10px] text-slate-400">¡Pruébalo aquí!</span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold px-1">
                    <span className="text-cyan-300">← Más vieja (Pasado)</span>
                    <span className="text-pink-300">Más nueva (Futuro) →</span>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    {/* Slot 0 (Correct for 1992!) */}
                    <button
                      type="button"
                      onClick={() => {
                        setDemoPickedSlot(0);
                        playCorrect();
                      }}
                      className={`flex-1 py-2.5 px-1 rounded-xl border-2 border-dashed flex flex-col items-center gap-1 transition ${
                        demoPickedSlot === 0
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 scale-105'
                          : 'border-cyan-500/50 bg-cyan-950/30 text-cyan-200 hover:border-cyan-400'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[9px] font-black leading-tight text-center">Antes 1998</span>
                    </button>

                    {/* Card 1998 */}
                    <div className="w-16 py-2.5 rounded-xl bg-slate-900 border border-slate-700 flex flex-col items-center text-center shrink-0">
                      <span className="text-base leading-none">💿</span>
                      <span className="text-xs font-black text-amber-300 mt-1">1998</span>
                      <span className="text-[8px] text-slate-400">Carta 1</span>
                    </div>

                    {/* Slot 1 */}
                    <button
                      type="button"
                      onClick={() => {
                        setDemoPickedSlot(1);
                        playTap();
                      }}
                      className={`flex-1 py-2.5 px-1 rounded-xl border-2 border-dashed flex flex-col items-center gap-1 transition ${
                        demoPickedSlot === 1
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[9px] font-black leading-tight text-center">98 ↔ 2012</span>
                    </button>

                    {/* Card 2012 */}
                    <div className="w-16 py-2.5 rounded-xl bg-slate-900 border border-slate-700 flex flex-col items-center text-center shrink-0">
                      <span className="text-base leading-none">💿</span>
                      <span className="text-xs font-black text-cyan-300 mt-1">2012</span>
                      <span className="text-[8px] text-slate-400">Carta 2</span>
                    </div>

                    {/* Slot 2 */}
                    <button
                      type="button"
                      onClick={() => {
                        setDemoPickedSlot(2);
                        playTap();
                      }}
                      className={`flex-1 py-2.5 px-1 rounded-xl border-2 border-dashed flex flex-col items-center gap-1 transition ${
                        demoPickedSlot === 2
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[9px] font-black leading-tight text-center">Después</span>
                    </button>
                  </div>

                  {demoPickedSlot === 0 ? (
                    <div className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ¡Exacto! 1992 va antes de 1998. Luego solo tocas “Confirmar Posición”.
                    </div>
                  ) : demoPickedSlot !== null ? (
                    <div className="text-[11px] font-bold text-rose-200 bg-rose-500/15 border border-rose-500/35 rounded-xl px-2.5 py-1.5">
                      Casi: 1992 es más vieja que 1998, toca el primer espacio <strong>“+ Antes 1998”</strong>.
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 text-center">
                      👆 Toca uno de los recuadros <strong>+</strong> para ubicar el año 1992
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2">
                  💡 <strong>Tip:</strong> Si dos canciones son del <strong>mismo año exacto</strong>, colocarla antes o después cuenta como acierto.
                </p>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="slide-1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-3"
              >
                <div>
                  <h4 className="text-base font-black text-white">
                    2. ¿Para qué sirven los Instrumentos? 🎸
                  </h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Durante tu turno verás el botón{' '}
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold text-[11px]">
                      ¿Te la sabes? (+1 🎸)
                    </span>
                    . Si escribes el <strong>Título y el Artista</strong> (≥95% cada uno), ganas <strong>1 instrumento</strong>.
                  </p>
                </div>

                <div className="bg-slate-950/90 border border-amber-500/35 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" /> Al juntar 3 Instrumentos:
                    </span>
                    <span className="text-base tracking-widest">🎸 🎷 🎹</span>
                  </div>

                  <div className="flex items-start gap-2.5 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                    <Lightbulb className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <strong className="text-white block">Pista de Década</strong>
                      <span className="text-slate-400 text-[11px]">
                        Te revela a qué década pertenece la canción actual para que no falles el tiro.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                    <Wand2 className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <strong className="text-white block">Comodín / +1 Vida</strong>
                      <span className="text-slate-400 text-[11px]">
                        Coloca la canción automáticamente en su año correcto (o te da ventaja en modos de supervivencia).
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-purple-200 bg-purple-500/15 border border-purple-500/30 rounded-xl px-2.5 py-1.5">
                    ⏳ En <strong>Salto Cuántico</strong> (años ocultos), gastar solo <strong>1 instrumento</strong> ilumina los años por 6 segundos.
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="slide-2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-3"
              >
                <div>
                  <h4 className="text-base font-black text-white">
                    3. Todos los formatos de juego
                  </h4>
                  <p className="text-xs text-slate-300 mt-1">
                    Juega solo, en pareja, con tu grupo por WhatsApp o en la tele de la sala:
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-950/85 border border-pink-500/30 rounded-2xl p-2.5 flex items-start gap-2">
                    <Smartphone className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Pass & Play</strong>
                      <span className="text-[11px] text-slate-400">2 a 16 jugadores pasándose 1 cel (6 modos).</span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-cyan-500/30 rounded-2xl p-2.5 flex items-start gap-2">
                    <Wifi className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Live Party</strong>
                      <span className="text-[11px] text-slate-400">Hasta 16 celulares en vivo. Audio en Host o en Todos.</span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-amber-500/30 rounded-2xl p-2.5 flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">EraSpin Diario</strong>
                      <span className="text-[11px] text-slate-400">5 canciones iguales cada día (cuentas con racha y XP).</span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-indigo-500/30 rounded-2xl p-2.5 flex items-start gap-2">
                    <InfinityIcon className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Solitario Infinito</strong>
                      <span className="text-[11px] text-slate-400">3 vidas y racha sin fin con tu mix de géneros.</span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-rose-500/30 rounded-2xl p-2.5 flex items-start gap-2">
                    <Swords className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Duelo 1 vs 1</strong>
                      <span className="text-[11px] text-slate-400">Juega 5 canciones y manda el link por WhatsApp.</span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-purple-500/30 rounded-2xl p-2.5 flex items-start gap-2">
                    <Tv className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Smart TV 16:9</strong>
                      <span className="text-[11px] text-slate-400">Pon el QR y la música en la tele para todos.</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="slide-3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-2.5"
              >
                <div>
                  <h4 className="text-base font-black text-white">
                    4. Extras de fiesta y personalización 🎉
                  </h4>
                  <p className="text-xs text-slate-300 mt-1">
                    Sácale todo el jugo a EraSpin con tu banda:
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="bg-slate-950/85 border border-amber-500/30 rounded-2xl p-2.5 flex items-start gap-2.5">
                    <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">Retos de Fiesta (opcional):</strong>{' '}
                      <span className="text-slate-300">
                        Activa modo <strong>🎉 Familiar</strong> o <strong>🍻 Fiesta +18</strong> al crear partida para que salgan retos divertidos al fallar.
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-cyan-500/30 rounded-2xl p-2.5 flex items-start gap-2.5">
                    <span className="text-sm leading-none mt-0.5">🔥</span>
                    <div>
                      <strong className="text-white">Reacciones en vivo:</strong>{' '}
                      <span className="text-slate-300">
                        Lanza emojis (🔥 😂 😱 👏 💀) durante Live Party para que vuelen en los celulares y en la Smart TV.
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-pink-500/30 rounded-2xl p-2.5 flex items-start gap-2.5">
                    <Heart className="w-4 h-4 text-pink-400 fill-pink-500/40 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">Guardar Rolón:</strong>{' '}
                      <span className="text-slate-300">
                        ¿Te gustó una canción al revelarse? Toca el ❤️ para guardarla en tu Perfil y abrirla directo en Spotify o YouTube.
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-950/85 border border-purple-500/30 rounded-2xl p-2.5 flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">Logros y Títulos Equipables:</strong>{' '}
                      <span className="text-slate-300">
                        En tu <strong>Perfil</strong> toca cualquier medalla desbloqueada (como <em>🧪 Fundador Alpha</em>) para lucir tu título en salas y ranking.
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dots + Navigation Controls */}
        <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={handlePrev}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 font-bold text-xs flex items-center gap-1 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Atrás
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  playTap();
                  setStep(i);
                }}
                aria-label={`Ir al paso ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === step ? 'w-6 bg-gradient-to-r from-pink-500 to-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-black text-xs flex items-center gap-1 shadow-lg transition active:scale-95"
          >
            <span>{step + 1 < TOTAL_SLIDES ? 'Siguiente' : '¡A jugar!'}</span>
            {step + 1 < TOTAL_SLIDES && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

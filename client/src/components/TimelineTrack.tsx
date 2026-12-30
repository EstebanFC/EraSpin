import React, { useRef, useEffect, useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { TimelineCard } from '../types';
import { VinylCard } from './VinylCard';

interface TimelineTrackProps {
  timeline: TimelineCard[];
  selectedIndex: number | null;
  onSelectSlot: (index: number) => void;
  disabled?: boolean;
  hideYears?: boolean;
  revealedCardIds?: number[];
}

export const TimelineTrack: React.FC<TimelineTrackProps> = ({
  timeline,
  selectedIndex,
  onSelectSlot,
  disabled = false,
  hideYears = false,
  revealedCardIds = [],
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showFirstTip, setShowFirstTip] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('eraspin_timeline_tip_seen_v1');
    } catch {
      return false;
    }
  });

  const dismissTip = () => {
    if (!showFirstTip) return;
    setShowFirstTip(false);
    try {
      localStorage.setItem('eraspin_timeline_tip_seen_v1', '1');
    } catch {
      // ignore
    }
  };

  const handleSlotPick = (idx: number) => {
    dismissTip();
    onSelectSlot(idx);
  };

  // Auto-scroll to selected slot if selected
  useEffect(() => {
    if (selectedIndex !== null && scrollRef.current) {
      const selectedEl = scrollRef.current.querySelector(`[data-slot-index="${selectedIndex}"]`);
      if (selectedEl) {
        selectedEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  return (
    <div className="w-full flex flex-col py-1">
      {/* First-time inline placement tip (auto-dismisses once user picks a slot or closes it) */}
      {showFirstTip && !disabled && (
        <div className="mx-3 mb-2 px-3 py-1.5 rounded-xl bg-cyan-950/75 border border-cyan-500/40 text-[11px] text-cyan-100 flex items-center justify-between gap-2 shadow">
          <span>
            👆 <strong>¿Cómo acomodar?</strong> Desliza tu línea, toca un espacio <strong>+</strong> (antes, entre o después) y presiona <strong>Confirmar</strong>.
          </span>
          <button
            type="button"
            onClick={dismissTip}
            className="text-cyan-300 hover:text-white p-0.5 shrink-0"
            aria-label="Cerrar consejo"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Scroll hints */}
      <div className="w-full flex items-center justify-between px-3 text-xs sm:text-sm text-slate-300 pb-2">
        <span className="flex items-center gap-0.5 text-slate-300 font-bold">
          <ChevronLeft className="w-4 h-4 text-cyan-400" /> Pasado
        </span>
        <span className="font-extrabold text-slate-100 tracking-wide bg-slate-800/90 px-3 py-1 rounded-full border border-slate-700 text-xs">
          Tu Línea ({timeline.length} {timeline.length === 1 ? 'canción' : 'canciones'})
        </span>
        <span className="flex items-center gap-0.5 text-slate-300 font-bold">
          Futuro <ChevronRight className="w-4 h-4 text-pink-400" />
        </span>
      </div>

      {/* Horizontal Scroll Area */}
      <div
        ref={scrollRef}
        className="w-full overflow-x-auto pb-3 pt-1 px-3 flex items-center gap-2.5 no-scrollbar scroll-smooth"
        style={{ scrollSnapType: 'x proximity', touchAction: 'pan-x pan-y' }}
      >
        {/* If timeline is empty */}
        {timeline.length === 0 && (
          <div className="w-full py-6 flex flex-col items-center justify-center">
            <button
              disabled={disabled}
              onClick={() => handleSlotPick(0)}
              className={`w-32 h-40 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-2.5 transition-all shadow-xl ${
                selectedIndex === 0
                  ? 'border-cyan-400 bg-cyan-950/60 glow-cyan text-cyan-200 ring-2 ring-cyan-400 scale-105'
                  : 'border-cyan-500/40 bg-slate-900/60 text-cyan-300 hover:border-cyan-400 hover:bg-slate-900 active:scale-95'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <Plus className="w-6 h-6 text-cyan-400 animate-pulse" />
              </div>
              <span className="text-xs font-black text-center px-2 uppercase tracking-wide">
                Toca para ubicar
              </span>
            </button>
          </div>
        )}

        {/* Timeline with cards and slots */}
        {timeline.map((card, idx) => {
          const isSlotBeforeSelected = selectedIndex === idx;
          // Hide redundant slot between two adjacent cards from the exact same year (e.g. 2015 ↔ 2015)
          const isRedundantSameYearSlot =
            !hideYears && idx > 0 && timeline[idx - 1].year === card.year;

          return (
            <React.Fragment key={`card_${card.song_id}_${idx}`}>
              {/* Insertion Slot BEFORE this card (skipped when adjacent cards share the exact same year) */}
              {!isRedundantSameYearSlot && (
                <button
                  type="button"
                  data-slot-index={idx}
                  disabled={disabled}
                  onClick={() => handleSlotPick(idx)}
                  className={`flex-shrink-0 h-44 landscape:h-48 rounded-2xl transition-all duration-200 flex flex-col items-center justify-center p-2 shadow-lg ${
                    isSlotBeforeSelected
                      ? 'w-28 border-2 border-cyan-400 bg-cyan-950/70 glow-cyan ring-2 ring-cyan-400 scale-105'
                      : 'w-16 border-2 border-dashed border-cyan-500/40 bg-slate-900/50 hover:border-cyan-400 hover:w-24 hover:bg-cyan-950/30 active:scale-95'
                  }`}
                  title={idx === 0 ? `Antes de ${card.year}` : `Entre ${timeline[idx - 1].year} y ${card.year}`}
                >
                  <div className={`rounded-full flex items-center justify-center transition-all ${
                    isSlotBeforeSelected ? 'w-9 h-9 bg-cyan-400 text-slate-950' : 'w-7 h-7 bg-cyan-500/20 text-cyan-400'
                  }`}>
                    <Plus className="w-5 h-5 font-black" />
                  </div>
                  <span className="text-[11px] font-extrabold text-cyan-100 mt-2 uppercase tracking-tight text-center leading-tight line-clamp-2 px-0.5">
                    {hideYears
                      ? (idx === 0 ? 'Al Inicio' : `Entre ${idx} y ${idx + 1}`)
                      : (idx === 0 ? `Antes ${card.year}` : `${timeline[idx - 1].year} ↔ ${card.year}`)}
                  </span>
                </button>
              )}

              {/* Revealed Card */}
              <div className="flex-shrink-0" style={{ scrollSnapAlign: 'center' }}>
                <VinylCard
                  size="compact"
                  title={card.title}
                  artist={card.artist}
                  year={card.year}
                  displayYear={hideYears && !revealedCardIds.includes(card.song_id) ? '???' : undefined}
                  coverUrl={card.cover_url}
                  isRevealed={true}
                />
              </div>
            </React.Fragment>
          );
        })}

        {/* Final Insertion Slot (AFTER the last card) */}
        {timeline.length > 0 && (
          <button
            type="button"
            data-slot-index={timeline.length}
            disabled={disabled}
            onClick={() => handleSlotPick(timeline.length)}
            className={`flex-shrink-0 h-44 landscape:h-48 rounded-2xl transition-all duration-200 flex flex-col items-center justify-center p-2 shadow-lg ${
              selectedIndex === timeline.length
                ? 'w-28 border-2 border-cyan-400 bg-cyan-950/70 glow-cyan ring-2 ring-cyan-400 scale-105'
                : 'w-16 border-2 border-dashed border-cyan-500/40 bg-slate-900/50 hover:border-cyan-400 hover:w-24 hover:bg-cyan-950/30 active:scale-95'
            }`}
            title={hideYears ? 'Al Final' : `Después de ${timeline[timeline.length - 1].year}`}
          >
            <div className={`rounded-full flex items-center justify-center transition-all ${
              selectedIndex === timeline.length ? 'w-9 h-9 bg-cyan-400 text-slate-950' : 'w-7 h-7 bg-cyan-500/20 text-cyan-400'
            }`}>
              <Plus className="w-5 h-5 font-black" />
            </div>
            <span className="text-[11px] font-extrabold text-cyan-100 mt-2 uppercase tracking-tight text-center leading-tight line-clamp-2 px-0.5">
              {hideYears ? 'Al Final' : `Después ${timeline[timeline.length - 1].year}`}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

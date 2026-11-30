import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { TimelineCard } from '../types';
import { VinylCard } from './VinylCard';

interface TimelineTrackProps {
  timeline: TimelineCard[];
  selectedIndex: number | null;
  onSelectSlot: (index: number) => void;
  disabled?: boolean;
}

export const TimelineTrack: React.FC<TimelineTrackProps> = ({
  timeline,
  selectedIndex,
  onSelectSlot,
  disabled = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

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
    <div className="w-full flex flex-col py-2">
      {/* Scroll hints */}
      <div className="w-full flex items-center justify-between px-3 text-[11px] text-slate-400 pb-1">
        <span className="flex items-center gap-0.5">
          <ChevronLeft className="w-3.5 h-3.5 text-slate-500" /> Pasado
        </span>
        <span className="font-semibold text-slate-300">
          Tu Línea del Tiempo ({timeline.length} {timeline.length === 1 ? 'canción' : 'canciones'})
        </span>
        <span className="flex items-center gap-0.5">
          Futuro <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
        </span>
      </div>

      {/* Horizontal Scroll Area */}
      <div
        ref={scrollRef}
        className="w-full overflow-x-auto pb-4 pt-2 px-4 flex items-center gap-2 no-scrollbar scroll-smooth"
        style={{ scrollSnapType: 'x proximity' }}
      >
        {/* If timeline is empty */}
        {timeline.length === 0 && (
          <div className="w-full py-8 flex flex-col items-center justify-center">
            <button
              disabled={disabled}
              onClick={() => onSelectSlot(0)}
              className={`w-28 h-36 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
                selectedIndex === 0
                  ? 'border-cyan-400 bg-cyan-950/40 glow-cyan text-cyan-300 ring-2 ring-cyan-400'
                  : 'border-slate-700 bg-slate-900/40 text-slate-400 hover:border-slate-500'
              }`}
            >
              <Plus className="w-6 h-6 animate-pulse" />
              <span className="text-[11px] font-bold text-center px-2">
                {selectedIndex === 0 ? 'Colocar Aquí' : 'Toca para ubicar'}
              </span>
            </button>
          </div>
        )}

        {/* Timeline with cards and slots */}
        {timeline.map((card, idx) => {
          const isSlotBeforeSelected = selectedIndex === idx;

          return (
            <React.Fragment key={`card_${card.song_id}_${idx}`}>
              {/* Insertion Slot BEFORE this card */}
              <button
                type="button"
                data-slot-index={idx}
                disabled={disabled}
                onClick={() => onSelectSlot(idx)}
                className={`flex-shrink-0 h-36 transition-all duration-200 flex flex-col items-center justify-center rounded-xl border ${
                  isSlotBeforeSelected
                    ? 'w-20 border-cyan-400 bg-cyan-950/60 glow-cyan ring-2 ring-cyan-400'
                    : 'w-8 border-dashed border-slate-700/80 bg-slate-900/30 hover:border-cyan-500/50 hover:w-14'
                }`}
              >
                <Plus
                  className={`transition-transform duration-200 ${
                    isSlotBeforeSelected ? 'w-6 h-6 text-cyan-300 scale-125' : 'w-4 h-4 text-slate-500'
                  }`}
                />
                {isSlotBeforeSelected && (
                  <span className="text-[9px] font-bold text-cyan-300 mt-1 uppercase tracking-tight text-center px-1">
                    {idx === 0 ? 'Antes de ' + card.year : `Entre años`}
                  </span>
                )}
              </button>

              {/* Revealed Card */}
              <div className="flex-shrink-0" style={{ scrollSnapAlign: 'center' }}>
                <VinylCard
                  size="compact"
                  title={card.title}
                  artist={card.artist}
                  year={card.year}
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
            onClick={() => onSelectSlot(timeline.length)}
            className={`flex-shrink-0 h-36 transition-all duration-200 flex flex-col items-center justify-center rounded-xl border ${
              selectedIndex === timeline.length
                ? 'w-20 border-cyan-400 bg-cyan-950/60 glow-cyan ring-2 ring-cyan-400'
                : 'w-8 border-dashed border-slate-700/80 bg-slate-900/30 hover:border-cyan-500/50 hover:w-14'
            }`}
          >
            <Plus
              className={`transition-transform duration-200 ${
                selectedIndex === timeline.length ? 'w-6 h-6 text-cyan-300 scale-125' : 'w-4 h-4 text-slate-500'
              }`}
            />
            {selectedIndex === timeline.length && (
              <span className="text-[9px] font-bold text-cyan-300 mt-1 uppercase tracking-tight text-center px-1">
                {`Después de ${timeline[timeline.length - 1].year}`}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

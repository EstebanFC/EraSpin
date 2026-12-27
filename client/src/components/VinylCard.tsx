import React from 'react';
import { motion } from 'framer-motion';
import { Disc3, Music2 } from 'lucide-react';

interface VinylCardProps {
  title?: string;
  artist?: string;
  year?: number;
  displayYear?: string;
  coverUrl?: string | null;
  isRevealed?: boolean;
  size?: 'normal' | 'compact';
  isSelected?: boolean;
  onClick?: () => void;
  className?: string;
}

export const VinylCard: React.FC<VinylCardProps> = ({
  title = '???',
  artist = 'Artista Misterioso',
  year,
  displayYear,
  coverUrl,
  isRevealed = false,
  size = 'normal',
  isSelected = false,
  onClick,
  className = '',
}) => {
  const isCompact = size === 'compact';

  return (
    <div
      onClick={onClick}
      className={`relative perspective-1000 select-none cursor-pointer ${
        isCompact
          ? 'w-32 h-44 landscape:w-36 landscape:h-48'
          : 'w-48 h-64 landscape:w-44 landscape:h-56'
      } ${className}`}
    >
      <motion.div
        className="w-full h-full preserve-3d"
        initial={false}
        animate={{ rotateY: isRevealed ? 180 : 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        style={{ willChange: 'transform' }}
      >
        {/* FRONT: Mystery Card (Vinyl Record Face) */}
        <div
          className={`absolute inset-0 backface-hidden rounded-2xl p-2.5 flex flex-col items-center justify-between border ${
            isSelected
              ? 'border-cyan-400 glow-cyan ring-2 ring-cyan-400'
              : 'border-slate-700/80 hover:border-pink-500/60'
          } bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/80 shadow-xl overflow-hidden`}
        >
          {/* Lightweight radial neon corner glow (avoids costly blur-xl inside 3D layers on mobile) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 100% 0%, rgba(236,72,153,0.18) 0%, transparent 45%), radial-gradient(circle at 0% 100%, rgba(6,182,212,0.16) 0%, transparent 45%)',
            }}
          />

          {/* Top Mystery Badge */}
          <div className="w-full flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-bold tracking-wider text-pink-400 flex items-center gap-1">
              <Disc3 className={`w-3.5 h-3.5 ${!isRevealed ? 'animate-spin-slow' : ''}`} />
              ERASPIN
            </span>
            <span className="bg-pink-950/80 text-pink-300 font-mono text-[10px] px-1.5 py-0.5 rounded-full border border-pink-700/40">
              ?
            </span>
          </div>

          {/* Vinyl Graphic in Center */}
          <div className="relative my-auto flex items-center justify-center">
            {/* Vinyl grooved circles */}
            <div
              className={`rounded-full border border-slate-700 flex items-center justify-center bg-zinc-950 shadow-inner ${
                isCompact ? 'w-16 h-16' : 'w-28 h-28'
              }`}
            >
              <div
                className={`rounded-full border border-slate-800 flex items-center justify-center ${
                  isCompact ? 'w-12 h-12' : 'w-20 h-20'
                }`}
              >
                {/* Vinyl Center label */}
                <div
                  className={`rounded-full bg-gradient-to-tr from-pink-600 to-purple-600 flex items-center justify-center text-white shadow-md ${
                    isCompact ? 'w-7 h-7' : 'w-11 h-11'
                  }`}
                >
                  <Music2 className={isCompact ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Mystery Text */}
          <div className="w-full text-center py-1">
            <div className="text-xs font-extrabold text-slate-200 tracking-wide">
              ¿DE QUÉ AÑO ES?
            </div>
            <div className="text-[11px] text-slate-400">Ubícala en el timeline</div>
          </div>
        </div>

        {/* BACK: Revealed Card (Artwork, Title, Artist & Year) */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl p-2 flex flex-col justify-between border border-amber-500/60 bg-gradient-to-b from-slate-900 via-slate-950 to-amber-950/30 shadow-2xl overflow-hidden glow-amber`}
        >
          {/* Top Year Badge */}
          <div className="w-full flex items-center justify-between pb-1">
            <span className="text-[11px] font-bold text-amber-400/90 tracking-widest uppercase">
              Año
            </span>
            <span className="bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-base px-2.5 py-0.5 rounded-md shadow-md tracking-wider">
              {displayYear !== undefined ? displayYear : (year || '????')}
            </span>
          </div>

          {/* Cover Art with EraSpin Logo Fallback */}
          <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-700/60 my-auto shadow-md">
            <img
              src={coverUrl || '/eraspin-logo.svg'}
              alt={title}
              className="w-full h-full object-cover"
              loading="lazy"
              onError={(e) => {
                // If remote artwork 404s, seamlessly switch to EraSpin logo
                const target = e.target as HTMLImageElement;
                if (!target.src.endsWith('/eraspin-logo.svg')) {
                  target.src = '/eraspin-logo.svg';
                }
              }}
            />
          </div>

          {/* Bottom Song Details */}
          <div className="w-full pt-1.5 text-center">
            <h4
              className={`font-extrabold text-slate-100 truncate leading-tight ${
                isCompact ? 'text-xs' : 'text-sm'
              }`}
              title={title}
            >
              {title}
            </h4>
            <p
              className={`text-slate-300 truncate leading-tight mt-0.5 font-medium ${
                isCompact ? 'text-[11px]' : 'text-xs'
              }`}
              title={artist}
            >
              {artist}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

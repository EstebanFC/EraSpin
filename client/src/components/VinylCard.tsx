import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Disc3, Music2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getVinylSkin, getCardSkin, VinylSkinId, CardSkinId } from '../lib/lobbyFrames';

interface VinylCardProps {
  title?: string;
  artist?: string;
  year?: number;
  displayYear?: string;
  coverUrl?: string | null;
  isRevealed?: boolean;
  size?: 'normal' | 'compact';
  isSelected?: boolean;
  vinylSkinId?: VinylSkinId | null;
  cardSkinId?: CardSkinId | null;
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
  vinylSkinId,
  cardSkinId,
  onClick,
  className = '',
}) => {
  const isCompact = size === 'compact';
  const { user } = useAuth();
  const skin = getVinylSkin(vinylSkinId !== undefined ? vinylSkinId : user?.equippedVinyl);
  const cardSkin = getCardSkin(cardSkinId !== undefined ? cardSkinId : user?.equippedCardSkin);

  // Cards mounted already revealed (e.g. timeline cards) render flat 2D to avoid iOS Safari WebKit
  // 3D preserve-3d/rotateY compositing bugs (blank, clipped or mirrored album covers on iPhone).
  const mountedRevealedRef = useRef(isRevealed);
  if (!isRevealed) {
    mountedRevealedRef.current = false;
  }
  const renderFlatRevealed = isRevealed && mountedRevealedRef.current;

  const sizeClass = isCompact
    ? 'w-32 h-44 landscape:w-36 landscape:h-48'
    : 'w-48 h-64 landscape:w-44 landscape:h-56';

  const revealedContent = (
    <>
      {/* Top Year Badge */}
      <div className="w-full flex items-center justify-between pb-1 shrink-0">
        <span className={`text-[11px] font-bold tracking-widest uppercase ${cardSkin.yearLabelClass}`}>
          Año
        </span>
        <span className={`${cardSkin.yearBadgeClass} font-black text-base px-2.5 py-0.5 rounded-md shadow-md tracking-wider`}>
          {displayYear !== undefined ? displayYear : (year || '????')}
        </span>
      </div>

      {/* Cover Art with EraSpin Logo Fallback — flex-1 min-h-0 + eager load avoids iOS Safari aspect-square & lazy-in-3D bugs */}
      <div className={`relative w-full flex-1 min-h-0 rounded-xl overflow-hidden bg-slate-900 border ${cardSkin.coverBorderClass} my-0.5 shadow-md`}>
        <img
          src={coverUrl || '/eraspin-logo.svg'}
          alt={title}
          className="w-full h-full object-cover block"
          loading="eager"
          decoding="async"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (!target.src.endsWith('/eraspin-logo.svg')) {
              target.src = '/eraspin-logo.svg';
            }
          }}
        />
      </div>

      {/* Bottom Song Details */}
      <div className="w-full pt-1 text-center shrink-0">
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
    </>
  );

  if (renderFlatRevealed) {
    return (
      <div
        onClick={onClick}
        className={`relative select-none cursor-pointer ${sizeClass} ${className}`}
      >
        <div
          className={`w-full h-full rounded-2xl p-2 flex flex-col justify-between border shadow-2xl overflow-hidden ${cardSkin.backCardClass}`}
        >
          {revealedContent}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative perspective-1000 select-none cursor-pointer ${sizeClass} ${className}`}
    >
      <motion.div
        className="w-full h-full preserve-3d"
        initial={false}
        animate={{ rotateY: isRevealed ? 180 : 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        style={{ willChange: 'transform', transformStyle: 'preserve-3d' }}
      >
        {/* FRONT: Mystery Card (Vinyl Record Face with Equipped Skin) */}
        <motion.div
          initial={false}
          animate={{ opacity: isRevealed ? 0 : 1 }}
          transition={{ duration: 0.01, delay: 0.22 }}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg) translateZ(1px)',
            pointerEvents: isRevealed ? 'none' : 'auto',
          }}
          className={`absolute inset-0 backface-hidden rounded-2xl p-2.5 flex flex-col items-center justify-between border ${
            isSelected
              ? 'border-cyan-400 glow-cyan ring-2 ring-cyan-400'
              : skin.cardBorderClass
          } ${skin.cardBgClass} shadow-xl overflow-hidden`}
        >
          {/* Lightweight radial neon corner glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: skin.cornerGlow }}
          />

          {/* Top Mystery Badge */}
          <div className="w-full flex items-center justify-between text-xs text-slate-400 px-1 relative z-10">
            <span className={`font-bold tracking-wider ${skin.brandTextClass} flex items-center gap-1`}>
              <Disc3 className={`w-3.5 h-3.5 ${!isRevealed ? 'animate-spin-slow' : ''}`} />
              ERASPIN
            </span>
            <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full border ${skin.badgeClass}`}>
              ?
            </span>
          </div>

          {/* Vinyl Graphic in Center */}
          <div className="relative my-auto flex items-center justify-center z-10">
            <div
              className={`rounded-full border flex items-center justify-center shadow-inner ${skin.discOuterClass} ${skin.extraDiscClass || ''} ${
                isCompact ? 'w-16 h-16' : 'w-28 h-28'
              }`}
            >
              <div
                className={`rounded-full border flex items-center justify-center ${skin.discInnerClass} ${
                  isCompact ? 'w-12 h-12' : 'w-20 h-20'
                }`}
              >
                <div
                  className={`rounded-full flex items-center justify-center shadow-md ${skin.labelClass} ${
                    isCompact ? 'w-7 h-7' : 'w-11 h-11'
                  }`}
                >
                  <Music2 className={isCompact ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Mystery Text */}
          <div className="w-full text-center py-1 relative z-10">
            <div className="text-xs font-extrabold text-slate-200 tracking-wide">
              ¿DE QUÉ AÑO ES?
            </div>
            <div className="text-[11px] text-slate-400">Ubícala en el timeline</div>
          </div>
        </motion.div>

        {/* BACK: Revealed Card (Artwork, Title, Artist & Year with Equipped Card Skin) */}
        <motion.div
          initial={false}
          animate={{ opacity: isRevealed ? 1 : 0 }}
          transition={{ duration: 0.01, delay: 0.22 }}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(1px)',
            pointerEvents: isRevealed ? 'auto' : 'none',
          }}
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl p-2 flex flex-col justify-between border shadow-2xl overflow-hidden ${cardSkin.backCardClass}`}
        >
          {revealedContent}
        </motion.div>
      </motion.div>
    </div>
  );
};

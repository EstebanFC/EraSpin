import React, { useId } from 'react';
import { getAvatarEffectClass } from '../lib/lobbyFrames';

interface AvatarVisualProps {
  avatar: string;
  effect?: string | null;
  className?: string;
  svgSizeClass?: string;
  disabled?: boolean;
}

/**
 * Renders either an animated emoji avatar or a custom animated inline SVG
 * for special Plus avatars (e.g., Alien piloting a glowing UFO with tractor beam).
 */
export const AvatarVisual: React.FC<AvatarVisualProps> = ({
  avatar,
  effect,
  className = '',
  svgSizeClass = 'w-[1.25em] h-[1.25em]',
  disabled = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const isAlienUfo = avatar === '🛸' && (effect === 'ufo_abduct' || !effect);

  if (isAlienUfo) {
    const beamId = `ufoBeam_${uid}`;
    const hullId = `ufoHull_${uid}`;
    const domeId = `ufoDome_${uid}`;
    return (
      <span
        className={`inline-flex items-center justify-center align-middle select-none ${
          disabled ? 'grayscale opacity-70' : ''
        } ${className}`}
        aria-label="Alien en OVNI Plus"
      >
        <svg
          viewBox="0 0 64 64"
          className={`${svgSizeClass} overflow-visible`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={beamId} x1="32" y1="34" x2="32" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#22d3ee" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={hullId} x1="8" y1="30" x2="56" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <linearGradient id={domeId} x1="32" y1="10" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a5f3fc" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#0891b2" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Animated Glowing Tractor Beam */}
          <polygon
            points="23,35 41,35 53,61 11,61"
            fill={`url(#${beamId})`}
            className={disabled ? '' : 'ufo-beam-pulse'}
          />

          {/* Floating Saucer + Alien Pilot Group */}
          <g className={disabled ? '' : 'ufo-hover-tilt'}>
            {/* Under-glow emitter */}
            <ellipse cx="32" cy="36" rx="11" ry="3.5" fill="#34d399" opacity="0.85" />

            {/* Alien Pilot inside Glass Dome */}
            <g>
              {/* Antennae */}
              <path d="M28 18 L25.5 13.5" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="25.2" cy="13" r="1.4" fill="#bef264" />
              <path d="M36 18 L38.5 13.5" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="38.8" cy="13" r="1.4" fill="#bef264" />

              {/* Alien Head */}
              <path
                d="M32 16 C26.5 16 24.5 20.5 26 25 C27 28 29.5 29.5 32 29.5 C34.5 29.5 37 28 38 25 C39.5 20.5 37.5 16 32 16 Z"
                fill="#4ade80"
                stroke="#166534"
                strokeWidth="1"
              />
              {/* Big Alien Eyes */}
              <ellipse cx="29" cy="22.8" rx="2.4" ry="1.6" transform="rotate(24 29 22.8)" fill="#020617" />
              <ellipse cx="35" cy="22.8" rx="2.4" ry="1.6" transform="rotate(-24 35 22.8)" fill="#020617" />
              {/* Eye highlights */}
              <circle cx="28.3" cy="22.1" r="0.65" fill="#ecfdf5" />
              <circle cx="34.3" cy="22.1" r="0.65" fill="#ecfdf5" />
              {/* Tiny smile */}
              <path d="M30.4 26.6 Q32 27.8 33.6 26.6" stroke="#14532d" strokeWidth="1.1" strokeLinecap="round" fill="none" />
            </g>

            {/* Translucent Glass Cockpit Dome */}
            <path
              d="M19 29 C19 17.5 24.5 11 32 11 C39.5 11 45 17.5 45 29 Z"
              fill={`url(#${domeId})`}
              stroke="#67e8f9"
              strokeWidth="1.5"
            />
            {/* Glass reflection arc */}
            <path
              d="M23 23 C24 17.5 27 14.5 30.5 13.8"
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* Main Metallic Saucer Hull */}
            <ellipse
              cx="32"
              cy="31"
              rx="25"
              ry="7.5"
              fill={`url(#${hullId})`}
              stroke="#e2e8f0"
              strokeWidth="1.5"
            />
            <ellipse cx="32" cy="29.5" rx="18" ry="3.2" fill="#0f172a" opacity="0.45" />

            {/* Blinking Neon Rim Lights */}
            <circle cx="14" cy="31.5" r="2.1" fill="#fde047" className={disabled ? '' : 'ufo-light-a'} />
            <circle cx="23" cy="34.2" r="2.1" fill="#22d3ee" className={disabled ? '' : 'ufo-light-b'} />
            <circle cx="32" cy="35" r="2.2" fill="#f472b6" className={disabled ? '' : 'ufo-light-a'} />
            <circle cx="41" cy="34.2" r="2.1" fill="#22d3ee" className={disabled ? '' : 'ufo-light-b'} />
            <circle cx="50" cy="31.5" r="2.1" fill="#fde047" className={disabled ? '' : 'ufo-light-a'} />
          </g>
        </svg>
      </span>
    );
  }

  return (
    <span
      className={`${disabled ? 'grayscale opacity-70' : getAvatarEffectClass(effect)} ${className}`}
    >
      {avatar}
    </span>
  );
};

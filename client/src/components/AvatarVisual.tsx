import React, { useId } from 'react';
import { getAvatarEffectClass } from '../lib/lobbyFrames';
import { renderStandardAvatarSvg } from './StandardAvatarSvgs';

interface AvatarVisualProps {
  avatar: string;
  effect?: string | null;
  className?: string;
  svgSizeClass?: string;
  disabled?: boolean;
}

/**
 * Renders either an animated emoji avatar or a custom animated inline SVG
 * for exclusive Plus avatars (Alien en OVNI, Gato DJ, Astronauta Vinilo,
 * Boombox Cyber, Calavera Disco, Corona Imperial).
 */
export const AvatarVisual: React.FC<AvatarVisualProps> = ({
  avatar,
  effect,
  className = '',
  svgSizeClass = 'w-[1.25em] h-[1.25em]',
  disabled = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const wrapClass = `inline-flex items-center justify-center align-middle select-none ${
    disabled ? 'grayscale opacity-70' : ''
  } ${className}`;

  // 1) Alien en OVNI Plus
  if (effect === 'ufo_abduct' || (avatar === '🛸' && !effect)) {
    const beamId = `ufoBeam_${uid}`;
    const hullId = `ufoHull_${uid}`;
    const domeId = `ufoDome_${uid}`;
    return (
      <span className={wrapClass} aria-label="Alien en OVNI Plus">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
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
          <polygon points="23,35 41,35 53,61 11,61" fill={`url(#${beamId})`} className={disabled ? '' : 'ufo-beam-pulse'} />
          <g className={disabled ? '' : 'ufo-hover-tilt'}>
            <ellipse cx="32" cy="36" rx="11" ry="3.5" fill="#34d399" opacity="0.85" />
            <g>
              <path d="M28 18 L25.5 13.5" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="25.2" cy="13" r="1.4" fill="#bef264" />
              <path d="M36 18 L38.5 13.5" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="38.8" cy="13" r="1.4" fill="#bef264" />
              <path
                d="M32 16 C26.5 16 24.5 20.5 26 25 C27 28 29.5 29.5 32 29.5 C34.5 29.5 37 28 38 25 C39.5 20.5 37.5 16 32 16 Z"
                fill="#4ade80"
                stroke="#166534"
                strokeWidth="1"
              />
              <ellipse cx="29" cy="22.8" rx="2.4" ry="1.6" transform="rotate(24 29 22.8)" fill="#020617" />
              <ellipse cx="35" cy="22.8" rx="2.4" ry="1.6" transform="rotate(-24 35 22.8)" fill="#020617" />
              <circle cx="28.3" cy="22.1" r="0.65" fill="#ecfdf5" />
              <circle cx="34.3" cy="22.1" r="0.65" fill="#ecfdf5" />
              <path d="M30.4 26.6 Q32 27.8 33.6 26.6" stroke="#14532d" strokeWidth="1.1" strokeLinecap="round" fill="none" />
            </g>
            <path d="M19 29 C19 17.5 24.5 11 32 11 C39.5 11 45 17.5 45 29 Z" fill={`url(#${domeId})`} stroke="#67e8f9" strokeWidth="1.5" />
            <path d="M23 23 C24 17.5 27 14.5 30.5 13.8" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
            <ellipse cx="32" cy="31" rx="25" ry="7.5" fill={`url(#${hullId})`} stroke="#e2e8f0" strokeWidth="1.5" />
            <ellipse cx="32" cy="29.5" rx="18" ry="3.2" fill="#0f172a" opacity="0.45" />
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

  // 2) Gato DJ Plus
  if (effect === 'svg_cat_dj') {
    const furId = `catFur_${uid}`;
    const hpId = `catHp_${uid}`;
    return (
      <span className={wrapClass} aria-label="Gato DJ Plus">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
          <defs>
            <linearGradient id={furId} x1="16" y1="16" x2="48" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
            <linearGradient id={hpId} x1="8" y1="12" x2="56" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          {/* Floating neon music note */}
          <g className={disabled ? '' : 'svg-note-float'}>
            <path d="M52 17 V9 L58 7.5 V15" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="50.2" cy="17.5" r="2.1" fill="#22d3ee" />
            <circle cx="56.2" cy="15.5" r="2.1" fill="#f472b6" />
          </g>
          <g className={disabled ? '' : 'svg-dj-bob'}>
            {/* Headphones arch */}
            <path d="M13 33 C13 15 21 10 32 10 C43 10 51 15 51 33" stroke={`url(#${hpId})`} strokeWidth="4.5" strokeLinecap="round" />
            {/* Cat ears */}
            <polygon points="18,27 16,13 28,21" fill={`url(#${furId})`} stroke="#e9d5ff" strokeWidth="1.2" />
            <polygon points="46,27 48,13 36,21" fill={`url(#${furId})`} stroke="#e9d5ff" strokeWidth="1.2" />
            <polygon points="19.5,24 18.5,16.5 25,21" fill="#f472b6" opacity="0.7" />
            <polygon points="44.5,24 45.5,16.5 39,21" fill="#f472b6" opacity="0.7" />
            {/* Cat head */}
            <ellipse cx="32" cy="36" rx="17" ry="15" fill={`url(#${furId})`} stroke="#e9d5ff" strokeWidth="1.5" />
            {/* Glowing Headphones earcups */}
            <rect x="8.5" y="29" width="7.5" height="14" rx="3.7" fill="#0f172a" stroke="#ec4899" strokeWidth="2" />
            <rect x="48" y="29" width="7.5" height="14" rx="3.7" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />
            {/* Cyber visor shades */}
            <rect x="19" y="29.5" width="26" height="8" rx="4" fill="#020617" stroke="#22d3ee" strokeWidth="1.6" className={disabled ? '' : 'svg-glasses-flash'} />
            <line x1="22" y1="33.5" x2="29" y2="33.5" stroke="#f472b6" strokeWidth="2" strokeLinecap="round" />
            <line x1="35" y1="33.5" x2="42" y2="33.5" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" />
            {/* Nose & whiskers */}
            <polygon points="32,40.5 29.8,38.5 34.2,38.5" fill="#f9a8d4" />
            <path d="M29.5 42.5 Q32 45 34.5 42.5" stroke="#fdf4ff" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M18 40 L23 41 M18 43 L23 43 M46 40 L41 41 M46 43 L41 43" stroke="#e9d5ff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          </g>
        </svg>
      </span>
    );
  }

  // 3) Astronauta Vinilo Plus
  if (effect === 'svg_astronaut') {
    const visorId = `astroVisor_${uid}`;
    const ringId = `astroRing_${uid}`;
    return (
      <span className={wrapClass} aria-label="Astronauta Vinilo Plus">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
          <defs>
            <linearGradient id={visorId} x1="18" y1="20" x2="46" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="55%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <linearGradient id={ringId} x1="6" y1="32" x2="58" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          {/* Twinkling stars */}
          <circle cx="11" cy="14" r="2" fill="#fde047" className={disabled ? '' : 'svg-gem-twinkle'} />
          <circle cx="54" cy="17" r="1.8" fill="#22d3ee" className={disabled ? '' : 'svg-gem-twinkle'} />
          <circle cx="52" cy="50" r="1.6" fill="#f472b6" className={disabled ? '' : 'svg-gem-twinkle'} />
          <g className={disabled ? '' : 'ufo-hover-tilt'}>
            {/* Orbiting golden vinyl ring */}
            <ellipse cx="32" cy="36" rx="27" ry="8" transform="rotate(-16 32 36)" stroke={`url(#${ringId})`} strokeWidth="2.5" opacity="0.9" />
            {/* Helmet */}
            <circle cx="32" cy="32" r="18" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
            {/* Antenna */}
            <line x1="32" y1="14" x2="32" y2="8" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="32" cy="7" r="2.4" fill="#f472b6" className={disabled ? '' : 'ufo-light-a'} />
            {/* Visor */}
            <rect x="19" y="22" width="26" height="19" rx="9.5" fill={`url(#${visorId})`} stroke="#0f172a" strokeWidth="2" />
            {/* Visor specular reflection */}
            <path d="M23 29 C24 25.5 27 24.5 31 24.5" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
            <circle cx="38" cy="33" r="1.5" fill="#fef08a" />
            {/* Ear pods */}
            <rect x="11" y="27" width="4" height="10" rx="2" fill="#38bdf8" />
            <rect x="49" y="27" width="4" height="10" rx="2" fill="#38bdf8" />
          </g>
        </svg>
      </span>
    );
  }

  // 4) Boombox Cyber Plus
  if (effect === 'svg_boombox') {
    const bodyId = `boomBody_${uid}`;
    return (
      <span className={wrapClass} aria-label="Boombox Cyber Plus">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
          <defs>
            <linearGradient id={bodyId} x1="8" y1="20" x2="56" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#3b0764" />
            </linearGradient>
          </defs>
          {/* Handle */}
          <path d="M18 22 V14 C18 12.5 19.5 11.5 21 11.5 H43 C44.5 11.5 46 12.5 46 14 V22" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
          {/* Main Boombox Body */}
          <rect x="6" y="21" width="52" height="31" rx="7" fill={`url(#${bodyId})`} stroke="#ec4899" strokeWidth="2.2" />
          {/* Left Bass Speaker */}
          <g className={disabled ? '' : 'svg-bass-thump'}>
            <circle cx="17.5" cy="37" r="8.5" fill="#090d16" stroke="#22d3ee" strokeWidth="2" />
            <circle cx="17.5" cy="37" r="4" fill="#ec4899" />
          </g>
          {/* Right Bass Speaker */}
          <g className={disabled ? '' : 'svg-bass-thump'}>
            <circle cx="46.5" cy="37" r="8.5" fill="#090d16" stroke="#22d3ee" strokeWidth="2" />
            <circle cx="46.5" cy="37" r="4" fill="#ec4899" />
          </g>
          {/* Center EQ Display */}
          <rect x="27.5" y="26.5" width="9" height="13" rx="2" fill="#020617" stroke="#a855f7" strokeWidth="1.2" />
          <rect x="29" y="31" width="1.6" height="7" rx="0.8" fill="#22d3ee" className={disabled ? '' : 'svg-eq-1'} />
          <rect x="31.2" y="29" width="1.6" height="9" rx="0.8" fill="#f472b6" className={disabled ? '' : 'svg-eq-2'} />
          <rect x="33.4" y="32" width="1.6" height="6" rx="0.8" fill="#fde047" className={disabled ? '' : 'svg-eq-3'} />
          {/* Cassette deck bottom */}
          <rect x="28" y="42.5" width="8" height="4.5" rx="1.2" fill="#334155" />
        </svg>
      </span>
    );
  }

  // 5) Calavera Disco Plus
  if (effect === 'svg_skull_disco') {
    const shadeId = `skullShade_${uid}`;
    return (
      <span className={wrapClass} aria-label="Calavera Disco Plus">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
          <defs>
            <linearGradient id={shadeId} x1="14" y1="24" x2="50" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>
          <g className={disabled ? '' : 'svg-dj-bob'}>
            {/* Skull cranium */}
            <path
              d="M32 10 C19 10 12 19 12 30 C12 37.5 16 42.5 21 45 V51 C21 53 22.5 54.5 24.5 54.5 H39.5 C41.5 54.5 43 53 43 51 V45 C48 42.5 52 37.5 52 30 C52 19 45 10 32 10 Z"
              fill="#f8fafc"
              stroke="#c084fc"
              strokeWidth="2"
            />
            {/* Glowing Cyber Sunglasses */}
            <g className={disabled ? '' : 'svg-glasses-flash'}>
              <rect x="13" y="24" width="17" height="11" rx="3.5" fill={`url(#${shadeId})`} stroke="#020617" strokeWidth="1.8" />
              <rect x="34" y="24" width="17" height="11" rx="3.5" fill={`url(#${shadeId})`} stroke="#020617" strokeWidth="1.8" />
              <line x1="30" y1="28.5" x2="34" y2="28.5" stroke="#020617" strokeWidth="2.4" />
              <line x1="16" y1="27.5" x2="21" y2="27.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
              <line x1="37" y1="27.5" x2="42" y2="27.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
            </g>
            {/* Nose */}
            <polygon points="32,37 29.2,42 34.8,42" fill="#0f172a" />
            {/* Teeth */}
            <line x1="27" y1="47" x2="27" y2="54" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
            <line x1="32" y1="47" x2="32" y2="54" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
            <line x1="37" y1="47" x2="37" y2="54" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      </span>
    );
  }

  // 6) Corona Imperial Plus
  if (effect === 'svg_crown_plus') {
    const goldId = `crownGold_${uid}`;
    return (
      <span className={wrapClass} aria-label="Corona Imperial Plus">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
          <defs>
            <linearGradient id={goldId} x1="10" y1="18" x2="54" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          {/* Twinkling halo sparkles */}
          <path d="M12 15 L14 11 L16 15 L14 19 Z" fill="#fef08a" className={disabled ? '' : 'svg-gem-twinkle'} />
          <path d="M49 14 L51 10 L53 14 L51 18 Z" fill="#38bdf8" className={disabled ? '' : 'svg-gem-twinkle'} />
          <g className={disabled ? '' : 'ufo-hover-tilt'}>
            {/* Crown body */}
            <path
              d="M11 45 L8 22 L22 32 L32 14 L42 32 L56 22 L53 45 Z"
              fill={`url(#${goldId})`}
              stroke="#fef9c3"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Crown base band */}
            <rect x="11" y="45" width="42" height="7" rx="3.5" fill="#d97706" stroke="#fef08a" strokeWidth="1.6" />
            {/* Crown tip pearls */}
            <circle cx="8" cy="21" r="2.6" fill="#fef08a" />
            <circle cx="32" cy="13" r="3.2" fill="#fef08a" />
            <circle cx="56" cy="21" r="2.6" fill="#fef08a" />
            {/* Glowing Gems */}
            <polygon points="32,33 36,38 32,43 28,38" fill="#22d3ee" stroke="#ecfeff" strokeWidth="1" className={disabled ? '' : 'svg-gem-twinkle'} />
            <circle cx="20" cy="39" r="2.6" fill="#f472b6" className={disabled ? '' : 'ufo-light-a'} />
            <circle cx="44" cy="39" r="2.6" fill="#34d399" className={disabled ? '' : 'ufo-light-b'} />
          </g>
        </svg>
      </span>
    );
  }

  // 7) Dragón Cyber Mítico (Box-Exclusive Mythic SVG)
  if (effect === 'svg_dragon_mythic') {
    const scaleId = `dragScale_${uid}`;
    const flameId = `dragFlame_${uid}`;
    return (
      <span className={wrapClass} aria-label="Dragón Cyber Mítico">
        <svg viewBox="0 0 64 64" className={`${svgSizeClass} overflow-visible`} fill="none">
          <defs>
            <linearGradient id={scaleId} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="48%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
            <linearGradient id={flameId} x1="32" y1="42" x2="32" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#f472b6" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Cosmic energy halo */}
          <circle cx="32" cy="32" r="26" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.7" className={disabled ? '' : 'svg-gem-twinkle'} />
          {/* Plasma breath glow */}
          <path d="M22 47 Q32 62 42 47 Z" fill={`url(#${flameId})`} className={disabled ? '' : 'ufo-beam-pulse'} />
          <g className={disabled ? '' : 'ufo-hover-tilt'}>
            {/* Swept cyber horns */}
            <path d="M22 20 L11 8 L26 16 Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.3" />
            <path d="M42 20 L53 8 L38 16 Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.3" />
            {/* Side fins */}
            <path d="M15 30 L7 25 L14 38 Z" fill="#22d3ee" />
            <path d="M49 30 L57 25 L50 38 Z" fill="#22d3ee" />
            {/* Dragon head */}
            <path
              d="M32 14 L46 24 L43 42 L32 49 L21 42 L18 24 Z"
              fill={`url(#${scaleId})`}
              stroke="#fef9c3"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Forehead mythic crystal */}
            <polygon points="32,18 35.5,24 32,29 28.5,24" fill="#22d3ee" stroke="#ffffff" strokeWidth="1" className={disabled ? '' : 'svg-gem-twinkle'} />
            {/* Glowing fierce plasma eyes */}
            <polygon points="22,30 29,33 23,35.5" fill="#fef08a" className={disabled ? '' : 'ufo-light-a'} />
            <polygon points="42,30 35,33 41,35.5" fill="#fef08a" className={disabled ? '' : 'ufo-light-a'} />
            {/* Snout nostrils & fangs */}
            <circle cx="29" cy="40" r="1.3" fill="#0f172a" />
            <circle cx="35" cy="40" r="1.3" fill="#0f172a" />
            <polygon points="26,44 28,48.5 30,44.5" fill="#ffffff" />
            <polygon points="38,44 36,48.5 34,44.5" fill="#ffffff" />
          </g>
        </svg>
      </span>
    );
  }

  const standardSvg = renderStandardAvatarSvg(avatar, svgSizeClass);
  if (standardSvg) {
    return (
      <span
        className={`inline-flex items-center justify-center align-middle select-none ${
          disabled ? 'grayscale opacity-70' : getAvatarEffectClass(effect)
        } ${className}`}
        aria-label={avatar}
      >
        {standardSvg}
      </span>
    );
  }

  return (
    <span className={`${disabled ? 'grayscale opacity-70' : getAvatarEffectClass(effect)} ${className}`}>
      {avatar}
    </span>
  );
};

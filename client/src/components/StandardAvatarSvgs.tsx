import React from 'react';

/**
 * Cross-platform unified vector SVG icons for all standard EraSpin avatars.
 * Guarantees 100% identical visual appearance across iOS, Android, Windows, macOS & Smart TV
 * instead of inconsistent system emoji fonts.
 */
export function renderStandardAvatarSvg(avatar: string, svgSizeClass: string): React.ReactNode | null {
  const cls = `${svgSizeClass} overflow-visible`;

  switch (avatar) {
    case '🎵':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M25 46V16L50 10V40" stroke="#ec4899" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25 25L50 19" stroke="#22d3ee" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="19" cy="48" rx="9" ry="7" transform="rotate(-15 19 48)" fill="#f472b6" stroke="#fdf2f8" strokeWidth="1.5" />
          <ellipse cx="44" cy="42" rx="9" ry="7" transform="rotate(-15 44 42)" fill="#22d3ee" stroke="#ecfeff" strokeWidth="1.5" />
        </svg>
      );
    case '🎸':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M40 24L53 11" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
          <path d="M51 8L57 14L53 18L47 12Z" fill="#f59e0b" />
          <path d="M22 25C15 26 11 33 13 40C14 45 19 51 25 52C32 54 39 49 40 42C41 37 44 33 41 28C37 22 30 24 22 25Z" fill="#ec4899" stroke="#fbcfe8" strokeWidth="2" />
          <circle cx="27" cy="38" r="5" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />
          <line x1="21" y1="44" x2="27" y2="38" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case '🎤':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M36 28L16 48C14 50 14 53 16 55C18 57 21 57 23 55L43 35" fill="#475569" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="43" cy="21" r="12" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="2.5" />
          <path d="M33 17L47 31M37 11L53 27" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="47" cy="17" r="2.5" fill="#ec4899" />
        </svg>
      );
    case '🎧':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M12 36V30C12 18 20.5 10 32 10C43.5 10 52 18 52 30V36" stroke="#22d3ee" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="8" y="32" width="11" height="20" rx="5.5" fill="#ec4899" stroke="#fce7f3" strokeWidth="1.8" />
          <rect x="45" y="32" width="11" height="20" rx="5.5" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.8" />
          <rect x="12" y="37" width="3" height="10" rx="1.5" fill="#0f172a" opacity="0.45" />
          <rect x="49" y="37" width="3" height="10" rx="1.5" fill="#0f172a" opacity="0.45" />
        </svg>
      );
    case '🎷':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M22 12H30C34 12 36 15 36 19V42C36 47 41 49 45 45L48 39" stroke="#f59e0b" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="49" cy="36" rx="7" ry="4.5" transform="rotate(-25 49 36)" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
          <circle cx="32" cy="24" r="2.2" fill="#fef9c3" />
          <circle cx="32" cy="31" r="2.2" fill="#fef9c3" />
          <circle cx="32" cy="38" r="2.2" fill="#fef9c3" />
        </svg>
      );
    case '🎹':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <rect x="7" y="14" width="50" height="36" rx="6" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="20" y1="15" x2="20" y2="49" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="32" y1="15" x2="32" y2="49" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="44" y1="15" x2="44" y2="49" stroke="#cbd5e1" strokeWidth="1.8" />
          <rect x="15" y="14" width="8" height="21" rx="2" fill="#0f172a" />
          <rect x="28" y="14" width="8" height="21" rx="2" fill="#0f172a" />
          <rect x="41" y="14" width="8" height="21" rx="2" fill="#ec4899" />
        </svg>
      );
    case '🥁':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <line x1="14" y1="12" x2="30" y2="24" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="50" y1="12" x2="34" y2="24" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="12" y="25" width="40" height="26" rx="6" fill="#ef4444" stroke="#fca5a5" strokeWidth="2" />
          <ellipse cx="32" cy="25" rx="20" ry="6" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" />
          <path d="M18 30L25 46L32 31L39 46L46 30" stroke="#fde047" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case '🔥':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M33 8C37 19 49 23 49 38C49 48.5 41.5 56 32 56C22.5 56 15 48.5 15 38C15 31 19 25 23 21C22 26 24.5 29 27 29C25 22 28 13 33 8Z" fill="#f97316" stroke="#fed7aa" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M32 28C35 33 41 36 41 43C41 48.5 37 52 32 52C27 52 23 48.5 23 43C23 38 27 34 32 28Z" fill="#fde047" />
        </svg>
      );
    case '🎺':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M10 34H42L54 22V46L42 34" fill="#f59e0b" stroke="#fef08a" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="20" y="25" width="14" height="9" rx="2" stroke="#fde047" strokeWidth="2.4" />
          <path d="M18 34C18 42 36 42 36 34" stroke="#f59e0b" strokeWidth="3.5" />
          <line x1="23" y1="20" x2="23" y2="25" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="27" y1="20" x2="27" y2="25" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="31" y1="20" x2="31" y2="25" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case '🎻':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M40 24L53 11" stroke="#b45309" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M24 23C18 24 16 31 19 35C14 39 14 48 21 52C28 56 36 52 38 45C42 41 43 34 38 29C35 24 30 22 24 23Z" fill="#d97706" stroke="#fde68a" strokeWidth="2" />
          <line x1="20" y1="45" x2="50" y2="15" stroke="#fef3c7" strokeWidth="1.8" />
          <line x1="12" y1="20" x2="52" y2="52" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case '🪩':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <line x1="32" y1="4" x2="32" y2="13" stroke="#94a3b8" strokeWidth="2.5" />
          <circle cx="32" cy="34" r="20" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
          <ellipse cx="32" cy="34" rx="10" ry="20" stroke="#0f172a" strokeWidth="1.6" opacity="0.5" />
          <line x1="12" y1="34" x2="52" y2="34" stroke="#0f172a" strokeWidth="1.6" opacity="0.5" />
          <line x1="15" y1="24" x2="49" y2="24" stroke="#0f172a" strokeWidth="1.4" opacity="0.45" />
          <line x1="15" y1="44" x2="49" y2="44" stroke="#0f172a" strokeWidth="1.4" opacity="0.45" />
          <rect x="24" y="25" width="7" height="7" rx="1" fill="#f472b6" opacity="0.9" />
          <rect x="33" y="35" width="7" height="7" rx="1" fill="#fef08a" opacity="0.9" />
          <path d="M54 14L56 10L58 14L56 18Z" fill="#fde047" />
          <path d="M8 20L10 17L12 20L10 23Z" fill="#f472b6" />
        </svg>
      );
    case '⚡':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <polygon points="36,6 14,35 30,35 26,58 50,28 34,28" fill="#facc15" stroke="#fef9c3" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case '👑':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M10 46L7 20L22 31L32 14L42 31L57 20L54 46Z" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" strokeLinejoin="round" />
          <rect x="10" y="46" width="44" height="7" rx="3.5" fill="#d97706" stroke="#fde047" strokeWidth="1.6" />
          <circle cx="32" cy="37" r="3.2" fill="#22d3ee" />
          <circle cx="20" cy="39" r="2.5" fill="#ec4899" />
          <circle cx="44" cy="39" r="2.5" fill="#34d399" />
        </svg>
      );
    case '🌟':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <polygon points="32,8 39,23 56,25 43,36 46,53 32,45 18,53 21,36 8,25 25,23" fill="#fde047" stroke="#f59e0b" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="5" fill="#ffffff" opacity="0.5" />
        </svg>
      );
    case '🚀':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M36 10C44 10 52 14 54 10C50 22 44 33 34 42L22 30C31 20 34 15 36 10Z" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 30L12 32L18 40Z" fill="#ec4899" />
          <path d="M34 42L32 52L24 46Z" fill="#ec4899" />
          <circle cx="38" cy="24" r="4.5" fill="#22d3ee" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M18 42C13 45 11 52 11 53C12 53 19 51 22 46Z" fill="#f97316" />
        </svg>
      );
    case '🦄':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <polygon points="34,20 46,6 40,24" fill="#fde047" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M18 52V32C18 22 25 18 35 19L48 27C50 29 49 34 45 36L36 37L38 52Z" fill="#f8fafc" stroke="#e879f9" strokeWidth="2" strokeLinejoin="round" />
          <path d="M18 26C12 29 12 38 18 42" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
          <path d="M22 20C16 21 14 27 17 31" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
          <circle cx="35" cy="27" r="2.3" fill="#0f172a" />
        </svg>
      );
    case '💿':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <circle cx="32" cy="32" r="23" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="16" stroke="#a855f7" strokeWidth="1.8" strokeDasharray="10 6" />
          <circle cx="32" cy="32" r="8.5" fill="#ec4899" stroke="#fbcfe8" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="3" fill="#020617" />
        </svg>
      );
    case '👾':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <rect x="16" y="20" width="32" height="22" rx="4" fill="#a855f7" stroke="#e9d5ff" strokeWidth="2" />
          <rect x="10" y="28" width="8" height="14" rx="2" fill="#a855f7" />
          <rect x="46" y="28" width="8" height="14" rx="2" fill="#a855f7" />
          <rect x="20" y="12" width="5" height="8" rx="1.5" fill="#22d3ee" />
          <rect x="39" y="12" width="5" height="8" rx="1.5" fill="#22d3ee" />
          <rect x="22" y="27" width="6" height="6" rx="1" fill="#020617" />
          <rect x="36" y="27" width="6" height="6" rx="1" fill="#020617" />
          <rect x="20" y="42" width="6" height="8" rx="1.5" fill="#ec4899" />
          <rect x="38" y="42" width="6" height="8" rx="1.5" fill="#ec4899" />
        </svg>
      );
    case '💀':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M32 10C19 10 12 19 12 30C12 37 16 42 21 45V51C21 53 23 54 25 54H39C41 54 43 53 43 51V45C48 42 52 37 52 30C52 19 45 10 32 10Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="23.5" cy="30" r="5" fill="#0f172a" />
          <circle cx="40.5" cy="30" r="5" fill="#0f172a" />
          <polygon points="32,36 29,42 35,42" fill="#0f172a" />
          <line x1="27" y1="47" x2="27" y2="54" stroke="#64748b" strokeWidth="2.2" />
          <line x1="32" y1="47" x2="32" y2="54" stroke="#64748b" strokeWidth="2.2" />
          <line x1="37" y1="47" x2="37" y2="54" stroke="#64748b" strokeWidth="2.2" />
        </svg>
      );
    case '🐱':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <polygon points="16,28 14,12 28,20" fill="#fb923c" stroke="#fed7aa" strokeWidth="1.8" />
          <polygon points="48,28 50,12 36,20" fill="#fb923c" stroke="#fed7aa" strokeWidth="1.8" />
          <ellipse cx="32" cy="37" rx="19" ry="16" fill="#fb923c" stroke="#fed7aa" strokeWidth="2" />
          <circle cx="25" cy="35" r="2.8" fill="#0f172a" />
          <circle cx="39" cy="35" r="2.8" fill="#0f172a" />
          <polygon points="32,41 29,38.5 35,38.5" fill="#f472b6" />
          <path d="M28 43.5Q32 46.5 36 43.5" stroke="#7c2d12" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case '🦊':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <polygon points="14,30 12,11 28,22" fill="#f97316" stroke="#fed7aa" strokeWidth="1.8" />
          <polygon points="50,30 52,11 36,22" fill="#f97316" stroke="#fed7aa" strokeWidth="1.8" />
          <polygon points="32,54 12,32 22,22 42,22 52,32" fill="#f97316" stroke="#fed7aa" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="32,54 20,40 44,40" fill="#fff7ed" />
          <circle cx="24" cy="34" r="2.6" fill="#0f172a" />
          <circle cx="40" cy="34" r="2.6" fill="#0f172a" />
          <circle cx="32" cy="48" r="3" fill="#0f172a" />
        </svg>
      );
    case '🐉':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M20 20L12 10L26 16Z" fill="#fde047" />
          <path d="M44 20L52 10L38 16Z" fill="#fde047" />
          <path d="M32 15L47 25L44 43L32 51L20 43L17 25Z" fill="#10b981" stroke="#a7f3d0" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="22,31 29,34 23,36" fill="#fde047" />
          <polygon points="42,31 35,34 41,36" fill="#fde047" />
          <circle cx="29" cy="42" r="1.6" fill="#064e3b" />
          <circle cx="35" cy="42" r="1.6" fill="#064e3b" />
        </svg>
      );
    case '👽':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M32 10C18 10 13 22 16 34C19 45 26 54 32 54C38 54 45 45 48 34C51 22 46 10 32 10Z" fill="#4ade80" stroke="#bbf7d0" strokeWidth="2" />
          <ellipse cx="24" cy="31" rx="6" ry="4" transform="rotate(25 24 31)" fill="#020617" />
          <ellipse cx="40" cy="31" rx="6" ry="4" transform="rotate(-25 40 31)" fill="#020617" />
          <circle cx="22.5" cy="29.5" r="1.4" fill="#ffffff" />
          <circle cx="38.5" cy="29.5" r="1.4" fill="#ffffff" />
          <path d="M28 44Q32 47 36 44" stroke="#14532d" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case '🤖':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <line x1="32" y1="10" x2="32" y2="18" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="9" r="3.5" fill="#ec4899" />
          <rect x="13" y="18" width="38" height="34" rx="8" fill="#64748b" stroke="#cbd5e1" strokeWidth="2.2" />
          <rect x="20" y="27" width="8" height="8" rx="2" fill="#22d3ee" />
          <rect x="36" y="27" width="8" height="8" rx="2" fill="#22d3ee" />
          <rect x="22" y="41" width="20" height="5" rx="2.5" fill="#0f172a" />
          <line x1="27" y1="41" x2="27" y2="46" stroke="#38bdf8" strokeWidth="1.6" />
          <line x1="32" y1="41" x2="32" y2="46" stroke="#38bdf8" strokeWidth="1.6" />
          <line x1="37" y1="41" x2="37" y2="46" stroke="#38bdf8" strokeWidth="1.6" />
        </svg>
      );
    case '💎':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <polygon points="18,14 46,14 56,28 32,54 8,28" fill="#22d3ee" stroke="#ecfeff" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="18,14 46,14 38,28 26,28" fill="#67e8f9" />
          <polygon points="26,28 38,28 32,54" fill="#06b6d4" />
          <line x1="8" y1="28" x2="56" y2="28" stroke="#ecfeff" strokeWidth="1.5" opacity="0.7" />
        </svg>
      );
    case '🌈':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M10 46A22 22 0 0 1 54 46" stroke="#ef4444" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M15 46A17 17 0 0 1 49 46" stroke="#facc15" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M20 46A12 12 0 0 1 44 46" stroke="#22c55e" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M25 46A7 7 0 0 1 39 46" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case '👻':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M16 52V28C16 17 23 10 32 10C41 10 48 17 48 28V52L41 47L35 52L29 47L23 52L16 52Z" fill="#f8fafc" stroke="#c084fc" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="26" cy="28" r="3.2" fill="#0f172a" />
          <circle cx="38" cy="28" r="3.2" fill="#0f172a" />
          <ellipse cx="32" cy="36" rx="3" ry="4" fill="#ec4899" />
        </svg>
      );
    case '🦖':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M18 52V36C18 22 24 14 38 14H48C51 14 53 17 53 20V25C53 27 51 29 48 29H37V34H44V39H36V52Z" fill="#22c55e" stroke="#bbf7d0" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="41" cy="20" r="2.3" fill="#0f172a" />
          <circle cx="42" cy="19.4" r="0.8" fill="#ffffff" />
          <line x1="40" y1="29" x2="40" y2="31.5" stroke="#ffffff" strokeWidth="2" />
          <line x1="45" y1="29" x2="45" y2="31.5" stroke="#ffffff" strokeWidth="2" />
        </svg>
      );
    case '🦋':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <ellipse cx="20" cy="26" rx="12" ry="10" transform="rotate(-20 20 26)" fill="#ec4899" stroke="#fbcfe8" strokeWidth="1.8" />
          <ellipse cx="44" cy="26" rx="12" ry="10" transform="rotate(20 44 26)" fill="#22d3ee" stroke="#cffafe" strokeWidth="1.8" />
          <ellipse cx="22" cy="41" rx="8" ry="7" fill="#a855f7" stroke="#e9d5ff" strokeWidth="1.5" />
          <ellipse cx="42" cy="41" rx="8" ry="7" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
          <rect x="30" y="18" width="4" height="28" rx="2" fill="#0f172a" />
        </svg>
      );
    case '📻':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <line x1="16" y1="22" x2="46" y2="10" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <rect x="9" y="21" width="46" height="31" rx="6" fill="#334155" stroke="#22d3ee" strokeWidth="2.2" />
          <circle cx="22" cy="37" r="8" fill="#0f172a" stroke="#ec4899" strokeWidth="2" />
          <rect x="35" y="28" width="14" height="6" rx="2" fill="#fde047" />
          <circle cx="38" cy="42" r="3" fill="#22d3ee" />
          <circle cx="46" cy="42" r="3" fill="#ec4899" />
        </svg>
      );
    default:
      return null;
  }
}

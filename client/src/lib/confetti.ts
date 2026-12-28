import confetti from 'canvas-confetti';
import { Capacitor } from '@capacitor/core';

export type ConfettiPreset = 'small' | 'correct' | 'bonus' | 'victory';
export type ConfettiThemeId =
  | 'default'
  | 'neon_cyber'
  | 'gold_rain'
  | 'fire_storm'
  | 'galaxy_stars'
  | 'rainbow_mega';

const CONFETTI_THEMES: Record<
  ConfettiThemeId,
  {
    colors: string[];
    shapes?: confetti.Shape[];
    scalarBoost?: number;
    countBoost?: number;
  }
> = {
  default: {
    colors: ['#ec4899', '#a855f7', '#06b6d4', '#f59e0b', '#34d399'],
  },
  neon_cyber: {
    colors: ['#ff2a85', '#00f5ff', '#a855f7', '#a3e635', '#f472b6'],
    shapes: ['circle', 'square'],
    scalarBoost: 1.05,
  },
  gold_rain: {
    colors: ['#fef08a', '#facc15', '#f59e0b', '#fbbf24', '#ffffff'],
    shapes: ['star', 'circle'],
    scalarBoost: 1.08,
  },
  fire_storm: {
    colors: ['#ef4444', '#f97316', '#f59e0b', '#fde047', '#fb7185'],
    shapes: ['circle', 'square'],
    scalarBoost: 1.05,
  },
  galaxy_stars: {
    colors: ['#c084fc', '#818cf8', '#38bdf8', '#f472b6', '#f8fafc'],
    shapes: ['star', 'circle'],
    scalarBoost: 1.12,
  },
  rainbow_mega: {
    colors: ['#ff2a85', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#a855f7'],
    shapes: ['star', 'circle', 'square'],
    scalarBoost: 1.14,
    countBoost: 1.22,
  },
};

let activeThemeId: ConfettiThemeId = 'default';
let canvasEl: HTMLCanvasElement | null = null;
let instance: confetti.CreateTypes | null = null;
let lastBurstAt = 0;
let cleanupTimers: number[] = [];
let visibilityListenerAttached = false;

export function setActiveConfettiStyle(styleId?: string | null): void {
  if (styleId && styleId in CONFETTI_THEMES) {
    activeThemeId = styleId as ConfettiThemeId;
  } else {
    activeThemeId = 'default';
  }
}

function isCompactMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return Capacitor.isNativePlatform() || window.innerWidth <= 768 || navigator.maxTouchPoints > 0;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getConfettiInstance(): confetti.CreateTypes | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;

  if (!canvasEl || !document.body.contains(canvasEl)) {
    canvasEl = document.createElement('canvas');
    canvasEl.setAttribute('aria-hidden', 'true');
    canvasEl.style.position = 'fixed';
    canvasEl.style.inset = '0';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.pointerEvents = 'none';
    canvasEl.style.zIndex = '9999';
    canvasEl.style.transform = 'translateZ(0)';
    document.body.appendChild(canvasEl);

    try {
      // Offload physics & drawing to a Web Worker (OffscreenCanvas) so Android/iOS UI stays 60fps
      instance = confetti.create(canvasEl, {
        resize: true,
        useWorker: true,
        disableForReducedMotion: true,
      });
    } catch {
      // Safe fallback for older WebViews without OffscreenCanvas
      instance = confetti.create(canvasEl, {
        resize: true,
        useWorker: false,
        disableForReducedMotion: true,
      });
    }
  }

  if (!visibilityListenerAttached) {
    visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resetConfetti();
      }
    });
  }

  return instance;
}

function clearPendingTimers(): void {
  for (const id of cleanupTimers) {
    window.clearTimeout(id);
  }
  cleanupTimers = [];
}

/**
 * Immediately clears any active or queued confetti particles (call on turn change or unmount
 * so particles never freeze on screen during transitions on mobile WebViews).
 */
export function resetConfetti(): void {
  clearPendingTimers();
  try {
    instance?.reset();
  } catch {
    // ignore worker teardown errors
  }
}

/**
 * Fires a smooth, mobile-tuned confetti burst off the main JS thread using the user's equipped theme
 * (or an explicit preview theme override).
 */
export function fireConfetti(
  preset: ConfettiPreset = 'correct',
  originOverride?: { x?: number; y?: number },
  themeOverride?: ConfettiThemeId
): void {
  if (prefersReducedMotion()) return;

  const now = Date.now();
  // Avoid stacking bursts back-to-back within 180ms (prevents frame drops on mobile)
  if (!themeOverride && preset !== 'victory' && now - lastBurstAt < 180) return;
  lastBurstAt = now;

  const fire = getConfettiInstance();
  if (!fire) return;

  const mobile = isCompactMobile();
  const theme = CONFETTI_THEMES[themeOverride || activeThemeId] || CONFETTI_THEMES.default;
  const countBoost = theme.countBoost ?? 1;
  const scalarBase = mobile ? 0.9 : 1;

  const baseOrigin = {
    x: originOverride?.x ?? 0.5,
    y: originOverride?.y ?? 0.65,
  };

  const common = {
    colors: theme.colors,
    ...(theme.shapes ? { shapes: theme.shapes } : {}),
    disableForReducedMotion: true,
    flat: mobile, // Flat 2D particles skip 3D tilt math & render noticeably faster on Android WebViews
    gravity: 1.15,
    decay: 0.91,
    ticks: mobile ? 115 : 155,
    scalar: Number((scalarBase * (theme.scalarBoost ?? 1)).toFixed(2)),
  };

  if (preset === 'small') {
    fire({
      ...common,
      particleCount: Math.round((mobile ? 24 : 42) * countBoost),
      spread: 58,
      startVelocity: 32,
      origin: baseOrigin,
    });
    return;
  }

  if (preset === 'correct') {
    fire({
      ...common,
      particleCount: Math.round((mobile ? 36 : 58) * countBoost),
      spread: 68,
      startVelocity: 38,
      origin: baseOrigin,
    });
    return;
  }

  if (preset === 'bonus') {
    fire({
      ...common,
      particleCount: Math.round((mobile ? 46 : 75) * countBoost),
      spread: 78,
      startVelocity: 42,
      origin: baseOrigin,
    });
    return;
  }

  // Victory: two clean, staggered side bursts instead of one massive 200-particle spike
  clearPendingTimers();
  const count = Math.round((mobile ? 42 : 70) * countBoost);
  fire({
    ...common,
    particleCount: count,
    angle: 60,
    spread: 62,
    startVelocity: 46,
    origin: { x: 0.12, y: 0.65 },
  });

  const t1 = window.setTimeout(() => {
    fire({
      ...common,
      particleCount: count,
      angle: 120,
      spread: 62,
      startVelocity: 46,
      origin: { x: 0.88, y: 0.65 },
    });
  }, 180);

  cleanupTimers.push(t1);
}

export function fireConfettiPreview(themeId?: string | null): void {
  const safeTheme: ConfettiThemeId =
    themeId && themeId in CONFETTI_THEMES ? (themeId as ConfettiThemeId) : 'default';
  fireConfetti('bonus', { x: 0.5, y: 0.55 }, safeTheme);
}

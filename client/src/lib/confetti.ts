import confetti from 'canvas-confetti';
import { Capacitor } from '@capacitor/core';

export type ConfettiPreset = 'small' | 'correct' | 'bonus' | 'victory';

const ERASPIN_COLORS = ['#ec4899', '#a855f7', '#06b6d4', '#f59e0b', '#34d399'];

let canvasEl: HTMLCanvasElement | null = null;
let instance: confetti.CreateTypes | null = null;
let lastBurstAt = 0;
let cleanupTimers: number[] = [];
let visibilityListenerAttached = false;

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
 * Fires a smooth, mobile-tuned confetti burst off the main JS thread.
 */
export function fireConfetti(
  preset: ConfettiPreset = 'correct',
  originOverride?: { x?: number; y?: number }
): void {
  if (prefersReducedMotion()) return;

  const now = Date.now();
  // Avoid stacking bursts back-to-back within 180ms (prevents frame drops on mobile)
  if (preset !== 'victory' && now - lastBurstAt < 180) return;
  lastBurstAt = now;

  const fire = getConfettiInstance();
  if (!fire) return;

  const mobile = isCompactMobile();
  const baseOrigin = {
    x: originOverride?.x ?? 0.5,
    y: originOverride?.y ?? 0.65,
  };

  const common = {
    colors: ERASPIN_COLORS,
    disableForReducedMotion: true,
    flat: mobile, // Flat 2D particles skip 3D tilt math & render noticeably faster on Android WebViews
    gravity: 1.15,
    decay: 0.91,
    ticks: mobile ? 115 : 155,
    scalar: mobile ? 0.9 : 1,
  };

  if (preset === 'small') {
    fire({
      ...common,
      particleCount: mobile ? 24 : 42,
      spread: 58,
      startVelocity: 32,
      origin: baseOrigin,
    });
    return;
  }

  if (preset === 'correct') {
    fire({
      ...common,
      particleCount: mobile ? 36 : 58,
      spread: 68,
      startVelocity: 38,
      origin: baseOrigin,
    });
    return;
  }

  if (preset === 'bonus') {
    fire({
      ...common,
      particleCount: mobile ? 46 : 75,
      spread: 78,
      startVelocity: 42,
      origin: baseOrigin,
    });
    return;
  }

  // Victory: two clean, staggered side bursts instead of one massive 200-particle spike
  clearPendingTimers();
  const count = mobile ? 42 : 70;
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

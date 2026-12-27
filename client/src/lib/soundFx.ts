// Lightweight Web Audio API synthesizer + mobile haptic vibration (zero external audio files)

const SFX_MUTED_KEY = 'eraspin_sfx_muted_v1';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSfxMuted(): boolean {
  try {
    return localStorage.getItem(SFX_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSfxMuted(muted: boolean): void {
  try {
    localStorage.setItem(SFX_MUTED_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage error
  }
}

export function toggleSfxMuted(): boolean {
  const next = !isSfxMuted();
  setSfxMuted(next);
  if (!next) {
    playTap();
  }
  return next;
}

export function vibrate(pattern: number | number[]): void {
  if (isSfxMuted()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported browsers
  }
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  endFreq?: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap(): void {
  vibrate(10);
  if (isSfxMuted()) return;
  playTone(620, 0, 0.045, 'triangle', 0.07, 480);
}

export function playTick(): void {
  if (isSfxMuted()) return;
  playTone(980, 0, 0.04, 'sine', 0.06, 760);
}

export function playCorrect(): void {
  vibrate([18, 35, 32]);
  if (isSfxMuted()) return;
  // Bright major arpeggio (C5 - E5 - G5 - C6)
  playTone(523.25, 0.0, 0.14, 'triangle', 0.14);
  playTone(659.25, 0.07, 0.15, 'triangle', 0.14);
  playTone(783.99, 0.14, 0.18, 'triangle', 0.15);
  playTone(1046.5, 0.21, 0.28, 'sine', 0.16);
}

export function playWrong(): void {
  vibrate([65, 40, 75]);
  if (isSfxMuted()) return;
  // Retro vinyl scratch / descending sawtooth
  playTone(280, 0.0, 0.14, 'sawtooth', 0.11, 130);
  playTone(195, 0.12, 0.22, 'sawtooth', 0.1, 82);
}

export function playBonus(): void {
  vibrate([16, 25, 16, 25, 38]);
  if (isSfxMuted()) return;
  playTone(587.33, 0.0, 0.12, 'triangle', 0.13);
  playTone(880.0, 0.06, 0.14, 'triangle', 0.14);
  playTone(1174.66, 0.12, 0.24, 'sine', 0.15);
}

export function playVictory(): void {
  vibrate([30, 40, 30, 40, 90]);
  if (isSfxMuted()) return;
  // Celebratory neon fanfare
  playTone(523.25, 0.0, 0.14, 'triangle', 0.15);
  playTone(659.25, 0.1, 0.14, 'triangle', 0.15);
  playTone(783.99, 0.2, 0.14, 'triangle', 0.16);
  playTone(1046.5, 0.3, 0.38, 'triangle', 0.18);
  playTone(783.99, 0.3, 0.38, 'sine', 0.1);
}

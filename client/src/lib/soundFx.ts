// Lightweight Web Audio API synthesizer + custom SFX Packs + mobile haptic vibration (0 KB audio assets)

const SFX_MUTED_KEY = 'eraspin_sfx_muted_v1';

export type SfxPackId = 'default' | 'arcade' | 'synthwave' | 'airhorn' | 'stadium';

let activeSfxPack: SfxPackId = 'default';
let audioCtx: AudioContext | null = null;

export function setActiveSfxPack(packId?: string | null): void {
  if (
    packId === 'arcade' ||
    packId === 'synthwave' ||
    packId === 'airhorn' ||
    packId === 'stadium'
  ) {
    activeSfxPack = packId;
  } else {
    activeSfxPack = 'default';
  }
}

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

function playNoiseCheer(startOffset: number, duration: number, gainPeak = 0.09): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.7;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, ctx.currentTime + startOffset);
  filter.Q.setValueAtTime(0.9, ctx.currentTime + startOffset);

  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + duration + 0.02);
}

export function playTap(): void {
  vibrate(10);
  if (isSfxMuted()) return;
  if (activeSfxPack === 'arcade') {
    playTone(880, 0, 0.04, 'square', 0.055, 660);
    return;
  }
  playTone(620, 0, 0.045, 'triangle', 0.07, 480);
}

export function playTick(): void {
  if (isSfxMuted()) return;
  playTone(980, 0, 0.04, 'sine', 0.06, 760);
}

export function playCorrect(packOverride?: SfxPackId): void {
  vibrate([18, 35, 32]);
  if (isSfxMuted() && !packOverride) return;
  const pack = packOverride || activeSfxPack;

  if (pack === 'arcade') {
    // 8-Bit Mario/Coin-style chiptune arpeggio
    playTone(987.77, 0.0, 0.07, 'square', 0.09);
    playTone(1318.51, 0.07, 0.24, 'square', 0.1);
    return;
  }

  if (pack === 'synthwave') {
    // Lush 80s neon analog triad
    playTone(440, 0.0, 0.34, 'sawtooth', 0.07);
    playTone(554.37, 0.04, 0.32, 'sawtooth', 0.07);
    playTone(659.25, 0.08, 0.32, 'triangle', 0.1);
    playTone(880, 0.12, 0.36, 'sine', 0.12);
    return;
  }

  if (pack === 'airhorn') {
    // Classic DJ Airhorn quick double-blast!
    for (const start of [0, 0.14]) {
      playTone(466.16, start, 0.11, 'sawtooth', 0.1, 478);
      playTone(587.33, start, 0.11, 'sawtooth', 0.09, 602);
      playTone(698.46, start, 0.11, 'square', 0.06, 712);
    }
    playTone(466.16, 0.28, 0.28, 'sawtooth', 0.11, 480);
    playTone(587.33, 0.28, 0.28, 'sawtooth', 0.09, 602);
    return;
  }

  if (pack === 'stadium') {
    // Brass horn stab + brief stadium cheer shimmer
    playTone(523.25, 0.0, 0.15, 'sawtooth', 0.08);
    playTone(659.25, 0.08, 0.16, 'sawtooth', 0.08);
    playTone(783.99, 0.16, 0.3, 'sawtooth', 0.09);
    playNoiseCheer(0.12, 0.42, 0.08);
    return;
  }

  // Default: Bright major arpeggio (C5 - E5 - G5 - C6)
  playTone(523.25, 0.0, 0.14, 'triangle', 0.14);
  playTone(659.25, 0.07, 0.15, 'triangle', 0.14);
  playTone(783.99, 0.14, 0.18, 'triangle', 0.15);
  playTone(1046.5, 0.21, 0.28, 'sine', 0.16);
}

export function playWrong(): void {
  vibrate([65, 40, 75]);
  if (isSfxMuted()) return;

  if (activeSfxPack === 'arcade') {
    playTone(330, 0.0, 0.1, 'square', 0.09, 260);
    playTone(220, 0.1, 0.12, 'square', 0.09, 150);
    playTone(140, 0.22, 0.2, 'square', 0.08, 90);
    return;
  }

  // Retro vinyl scratch / descending sawtooth
  playTone(280, 0.0, 0.14, 'sawtooth', 0.11, 130);
  playTone(195, 0.12, 0.22, 'sawtooth', 0.1, 82);
}

export function playBonus(): void {
  vibrate([16, 25, 16, 25, 38]);
  if (isSfxMuted()) return;
  if (activeSfxPack === 'arcade') {
    playTone(783.99, 0.0, 0.08, 'square', 0.09);
    playTone(1046.5, 0.07, 0.08, 'square', 0.09);
    playTone(1567.98, 0.14, 0.22, 'square', 0.1);
    return;
  }
  playTone(587.33, 0.0, 0.12, 'triangle', 0.13);
  playTone(880.0, 0.06, 0.14, 'triangle', 0.14);
  playTone(1174.66, 0.12, 0.24, 'sine', 0.15);
}

export function playVictory(packOverride?: SfxPackId): void {
  vibrate([30, 40, 30, 40, 90]);
  if (isSfxMuted() && !packOverride) return;
  const pack = packOverride || activeSfxPack;

  if (pack === 'arcade') {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, i * 0.085, i === 5 ? 0.35 : 0.09, 'square', 0.09));
    return;
  }

  if (pack === 'synthwave') {
    playTone(261.63, 0.0, 0.55, 'sawtooth', 0.07);
    playTone(523.25, 0.06, 0.45, 'sawtooth', 0.08);
    playTone(659.25, 0.14, 0.42, 'sawtooth', 0.08);
    playTone(783.99, 0.22, 0.42, 'triangle', 0.11);
    playTone(1046.5, 0.3, 0.5, 'sine', 0.14);
    return;
  }

  if (pack === 'airhorn') {
    for (const start of [0, 0.13, 0.26]) {
      playTone(466.16, start, 0.1, 'sawtooth', 0.11, 478);
      playTone(587.33, start, 0.1, 'sawtooth', 0.09, 602);
    }
    playTone(466.16, 0.4, 0.45, 'sawtooth', 0.12, 482);
    playTone(587.33, 0.4, 0.45, 'sawtooth', 0.1, 605);
    playTone(698.46, 0.4, 0.45, 'square', 0.07, 718);
    return;
  }

  if (pack === 'stadium') {
    playTone(523.25, 0.0, 0.14, 'sawtooth', 0.09);
    playTone(659.25, 0.12, 0.14, 'sawtooth', 0.09);
    playTone(783.99, 0.24, 0.14, 'sawtooth', 0.1);
    playTone(1046.5, 0.36, 0.45, 'sawtooth', 0.11);
    playNoiseCheer(0.18, 0.8, 0.11);
    return;
  }

  // Celebratory neon fanfare
  playTone(523.25, 0.0, 0.14, 'triangle', 0.15);
  playTone(659.25, 0.1, 0.14, 'triangle', 0.15);
  playTone(783.99, 0.2, 0.14, 'triangle', 0.16);
  playTone(1046.5, 0.3, 0.38, 'triangle', 0.18);
  playTone(783.99, 0.3, 0.38, 'sine', 0.1);
}

export function previewSfxPack(packId?: string | null): void {
  const safe: SfxPackId =
    packId === 'arcade' || packId === 'synthwave' || packId === 'airhorn' || packId === 'stadium'
      ? packId
      : 'default';
  playVictory(safe);
}

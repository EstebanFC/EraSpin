export interface ShareResultCardOptions {
  modeBadge: string;
  headline: string;
  subline: string;
  playerName: string;
  playerAvatar?: string;
  playerLevel?: number;
  stats: Array<{ label: string; value: string }>;
  accentFrom?: string;
  accentTo?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareCardBlob(opts: ShareResultCardOptions): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accentA = opts.accentFrom || '#ec4899';
  const accentB = opts.accentTo || '#06b6d4';

  // 1. Deep space gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070b18');
  bgGrad.addColorStop(0.5, '#110a24');
  bgGrad.addColorStop(1, '#04121f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Ambient neon glows
  const glow1 = ctx.createRadialGradient(180, 200, 20, 180, 200, 480);
  glow1.addColorStop(0, 'rgba(236, 72, 153, 0.34)');
  glow1.addColorStop(1, 'rgba(236, 72, 153, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(900, 1120, 20, 900, 1120, 520);
  glow2.addColorStop(0, 'rgba(6, 182, 212, 0.32)');
  glow2.addColorStop(1, 'rgba(6, 182, 212, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // 3. Outer neon card frame
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 54);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fill();
  const borderGrad = ctx.createLinearGradient(56, 56, W - 56, H - 56);
  borderGrad.addColorStop(0, accentA);
  borderGrad.addColorStop(0.5, '#a855f7');
  borderGrad.addColorStop(1, accentB);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 6;
  ctx.stroke();

  // 4. EraSpin Header Brand
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 58px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('ERASPIN', W / 2, 170);

  // Mode pill
  drawRoundedRect(ctx, W / 2 - 230, 202, 460, 58, 29);
  const pillGrad = ctx.createLinearGradient(W / 2 - 230, 202, W / 2 + 230, 260);
  pillGrad.addColorStop(0, accentA);
  pillGrad.addColorStop(1, accentB);
  ctx.fillStyle = pillGrad;
  ctx.fill();

  ctx.fillStyle = '#030712';
  ctx.font = '900 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(opts.modeBadge.toUpperCase(), W / 2, 240);

  // 5. Stylized Vinyl Emblem + Player Avatar
  const cx = W / 2;
  const cy = 445;
  ctx.beginPath();
  ctx.arc(cx, cy, 138, 0, Math.PI * 2);
  ctx.fillStyle = '#090d16';
  ctx.fill();
  ctx.strokeStyle = accentA;
  ctx.lineWidth = 5;
  ctx.stroke();

  for (const r of [118, 98, 78]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fillStyle = pillGrad;
  ctx.fill();

  ctx.font = '68px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.playerAvatar || '🎵', cx, cy + 4);
  ctx.textBaseline = 'alphabetic';

  // Player Name + Level
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(opts.playerName.slice(0, 22), W / 2, 650);

  if (opts.playerLevel) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`Nivel ${opts.playerLevel}`, W / 2, 692);
  }

  // 6. Giant Hero Score / Headline
  const scoreGrad = ctx.createLinearGradient(240, 760, W - 240, 880);
  scoreGrad.addColorStop(0, '#fde047');
  scoreGrad.addColorStop(0.5, '#f472b6');
  scoreGrad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = scoreGrad;
  ctx.font = '900 128px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(opts.headline, W / 2, 855);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(opts.subline.slice(0, 48), W / 2, 918);

  // 7. Stat Pills Row
  const stats = opts.stats.slice(0, 3);
  if (stats.length > 0) {
    const gap = 26;
    const totalW = W - 200;
    const boxW = (totalW - gap * (stats.length - 1)) / stats.length;
    const startX = 100;
    const boxY = 985;
    const boxH = 148;

    stats.forEach((st, idx) => {
      const bx = startX + idx * (boxW + gap);
      drawRoundedRect(ctx, bx, boxY, boxW, boxH, 26);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(st.value, bx + boxW / 2, boxY + 72);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(st.label.toUpperCase(), bx + boxW / 2, boxY + 114);
    });
  }

  // 8. Footer CTA
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('¿Puedes superar mi puntaje? 🎵', W / 2, 1205);

  ctx.fillStyle = '#22d3ee';
  ctx.font = '900 34px monospace';
  ctx.fillText('eraspin.app', W / 2, 1255);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
}

export async function shareOrDownloadResultImage(
  opts: ShareResultCardOptions,
  filename = 'eraspin-resultado.png'
): Promise<'shared' | 'downloaded' | 'failed'> {
  const blob = await renderShareCardBlob(opts);
  if (!blob) return 'failed';

  const file = new File([blob], filename, { type: 'image/png' });

  // Try native Web Share API with image file (works great on Android & iOS for WhatsApp/Instagram Stories!)
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof (navigator as any).canShare === 'function' &&
    (navigator as any).canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `EraSpin — ${opts.modeBadge}`,
        text: `${opts.headline} en ${opts.modeBadge} de EraSpin 🎵 https://eraspin.app`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Fall back to direct download if cancelled or unsupported
    }
  }

  // Fallback: instant PNG download
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

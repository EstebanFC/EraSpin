import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Sparkles, Check, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fireConfetti } from '../lib/confetti';
import { playBonus, playTick, playVictory } from '../lib/soundFx';

interface WheelSegment {
  label: string;
  coins: number;
  color: string;
}

const DEFAULT_SEGMENTS: WheelSegment[] = [
  { label: '+25 🪙', coins: 25, color: '#0ea5e9' },
  { label: '+40 🪙', coins: 40, color: '#8b5cf6' },
  { label: '+60 🪙', coins: 60, color: '#ec4899' },
  { label: '+80 🪙', coins: 80, color: '#10b981' },
  { label: '+120 🪙', coins: 120, color: '#f97316' },
  { label: '+200 🪙', coins: 200, color: '#06b6d4' },
  { label: '+350 🪙', coins: 350, color: '#a855f7' },
  { label: '500 👑', coins: 500, color: '#eab308' },
];

interface DailySpinWheelCardProps {
  onCoinsWon?: (newBalance: number, msg: string) => void;
}

export const DailySpinWheelCard: React.FC<DailySpinWheelCardProps> = ({ onCoinsWon }) => {
  const { isAuthenticated, authFetch, refreshUser, exitGuestToAuth } = useAuth();
  const [segments, setSegments] = useState<WheelSegment[]>(DEFAULT_SEGMENTS);
  const [canSpin, setCanSpin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [winBanner, setWinBanner] = useState<string | null>(null);
  const tickIntervalRef = useRef<number | null>(null);

  const loadWheel = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const res = await authFetch('/api/store/wheel/status');
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        if (Array.isArray(data.segments) && data.segments.length > 0) {
          setSegments(data.segments);
        }
        setCanSpin(Boolean(data.canSpin));
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    loadWheel();
    return () => {
      if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    };
  }, [loadWheel]);

  const handleSpin = async () => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (spinning || !canSpin) return;
    setSpinning(true);
    setWinBanner(null);

    try {
      const res = await authFetch('/api/store/wheel/spin', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setSpinning(false);
        setWinBanner(data?.error || 'Ya giraste la ruleta hoy. ¡Vuelve mañana!');
        setCanSpin(false);
        return;
      }

      const sliceCount = segments.length;
      const sliceDeg = 360 / sliceCount;
      const targetIndex = Number(data.segmentIndex) || 0;
      // Slice i's center is at angle (i * sliceDeg + sliceDeg / 2) clockwise from 12 o'clock.
      // Rotating wheel clockwise by (360 - centerAngle) brings slice i to the top pointer!
      const centerAngle = targetIndex * sliceDeg + sliceDeg / 2;
      const fullSpins = 5 * 360;
      const currentMod = rotationDeg % 360;
      const targetDelta = fullSpins + ((360 - centerAngle - currentMod + 360) % 360);
      setRotationDeg((prev) => prev + targetDelta);

      let ticks = 0;
      tickIntervalRef.current = window.setInterval(() => {
        ticks += 1;
        if (ticks <= 16) playTick();
        if (ticks > 20 && tickIntervalRef.current) {
          window.clearInterval(tickIntervalRef.current);
          tickIntervalRef.current = null;
        }
      }, 170);

      window.setTimeout(async () => {
        if (tickIntervalRef.current) {
          window.clearInterval(tickIntervalRef.current);
          tickIntervalRef.current = null;
        }
        setSpinning(false);
        setCanSpin(false);
        const msg = data.message || `¡Ganaste +${data.rewardCoins} SpinCoins! 🪙`;
        setWinBanner(msg);
        if (data.isJackpot) {
          playVictory();
          fireConfetti('victory');
        } else {
          playBonus();
          fireConfetti('bonus', { x: 0.5, y: 0.45 });
        }
        if (typeof data.coins === 'number') {
          onCoinsWon?.(data.coins, msg);
        }
        await refreshUser();
      }, 4250);
    } catch {
      setSpinning(false);
    }
  };

  const n = segments.length;
  const sliceAngle = 360 / n;
  const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  return (
    <div className="bg-gradient-to-br from-purple-950/75 via-slate-900 to-indigo-950/80 border border-pink-500/45 rounded-3xl p-4 flex flex-col items-center gap-3 shadow-2xl">
      <div className="w-full flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-black text-white flex items-center gap-1.5">
            <span>🎡</span> Ruleta Diaria de SpinCoins
          </h2>
          <p className="text-[11px] text-slate-300">
            1 giro gratis cada día • Premios de 25 a 500 🪙
          </p>
        </div>
        <span
          className={`text-[10px] font-black px-2.5 py-1 rounded-full border shrink-0 ${
            canSpin
              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 animate-pulse'
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}
        >
          {loading ? '...' : canSpin ? '¡Giro listo!' : 'Vuelve mañana'}
        </span>
      </div>

      {/* Wheel Visual */}
      <div className="relative w-56 h-56 flex items-center justify-center my-1">
        {/* Top Pointer Arrow */}
        <div
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[11px] border-r-[11px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_2px_6px_rgba(251,191,36,0.9)]"
        />

        {/* Rotating SVG Wheel */}
        <div
          className="w-52 h-52 rounded-full border-4 border-pink-400/80 shadow-[0_0_25px_rgba(236,72,153,0.4)] overflow-hidden"
          style={{
            transform: `rotate(${rotationDeg}deg)`,
            transition: spinning ? 'transform 4.2s cubic-bezier(0.14, 0.85, 0.2, 1)' : 'none',
            willChange: 'transform',
          }}
        >
          <svg viewBox="0 0 200 200" className="w-full h-full">
            {segments.map((seg, i) => {
              const startAngle = i * sliceAngle;
              const endAngle = (i + 1) * sliceAngle;
              const start = polarToCartesian(100, 100, 100, endAngle);
              const end = polarToCartesian(100, 100, 100, startAngle);
              const largeArc = sliceAngle > 180 ? 1 : 0;
              const d = `M 100 100 L ${start.x} ${start.y} A 100 100 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
              const midAngle = startAngle + sliceAngle / 2;
              const textPos = polarToCartesian(100, 100, 66, midAngle);
              return (
                <g key={i}>
                  <path d={d} fill={seg.color} stroke="#0f172a" strokeWidth="1.5" />
                  <text
                    x={textPos.x}
                    y={textPos.y}
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midAngle} ${textPos.x} ${textPos.y})`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.65)' }}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="22" fill="#0f172a" stroke="#fde047" strokeWidth="3" />
            <text x="100" y="102" textAnchor="middle" dominantBaseline="middle" fontSize="14">
              🪙
            </text>
          </svg>
        </div>
      </div>

      {winBanner && (
        <div className="w-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-100 text-xs font-black text-center px-3 py-2 rounded-2xl">
          {winBanner}
        </div>
      )}

      {!isAuthenticated ? (
        <button
          type="button"
          onClick={exitGuestToAuth}
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-black text-xs flex items-center justify-center gap-1.5"
        >
          <LogIn className="w-4 h-4" />
          Inicia sesión para girar gratis
        </button>
      ) : (
        <button
          type="button"
          disabled={!canSpin || spinning || loading}
          onClick={handleSpin}
          className={`w-full py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            canSpin && !spinning
              ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 text-white shadow-lg glow-pink'
              : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
          }`}
        >
          {spinning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Girando la ruleta...</span>
            </>
          ) : canSpin ? (
            <>
              <Sparkles className="w-4 h-4" />
              <span>¡Girar Ruleta Gratis Hoy!</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Giro diario usado • Regresa mañana</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { Gift, Flame, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fireConfetti } from '../lib/confetti';
import { playBonus } from '../lib/soundFx';

interface DailyBonusState {
  canClaim: boolean;
  claimedToday: boolean;
  currentStreak: number;
  nextDayIndex: number;
  nextReward: number;
  rewards: number[];
}

export const DailyLoginBonusCard: React.FC = () => {
  const { isAuthenticated, authFetch, refreshUser } = useAuth();
  const [status, setStatus] = useState<DailyBonusState | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [justClaimedMsg, setJustClaimedMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await authFetch('/api/store/daily-bonus');
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setStatus({
          canClaim: Boolean(data.canClaim),
          claimedToday: Boolean(data.claimedToday),
          currentStreak: Number(data.currentStreak || 0),
          nextDayIndex: Number(data.nextDayIndex || 0),
          nextReward: Number(data.nextReward || 30),
          rewards: Array.isArray(data.rewards) ? data.rewards : [30, 50, 75, 100, 130, 175, 250],
        });
      }
    } catch {
      // ignore offline
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  if (!isAuthenticated || !status) return null;

  const handleClaim = async () => {
    if (claiming || !status.canClaim) return;
    setClaiming(true);
    try {
      const res = await authFetch('/api/store/daily-bonus/claim', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('bonus', { x: 0.5, y: 0.35 });
        setJustClaimedMsg(data.message || `+${data.rewardCoins} SpinCoins 🪙`);
        await Promise.all([loadStatus(), refreshUser()]);
        window.setTimeout(() => setJustClaimedMsg(null), 4000);
      }
    } finally {
      setClaiming(false);
    }
  };

  // Once claimed today, show a sleek slim confirmation bar so HomeScreen stays spacious
  if (status.claimedToday) {
    const nextIdx = status.currentStreak % status.rewards.length;
    const tomorrowReward = status.rewards[nextIdx] || 30;
    return (
      <div className="w-full bg-slate-900/75 border border-emerald-500/30 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Check className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="font-black text-emerald-200 truncate">
              {justClaimedMsg || `Racha diaria: ${status.currentStreak} ${status.currentStreak === 1 ? 'día' : 'días'} 🔥`}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              Regresa mañana por +{tomorrowReward} SpinCoins 🪙
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {status.rewards.map((_, idx) => {
            const filled = idx < ((status.currentStreak - 1) % status.rewards.length) + 1;
            return (
              <span
                key={idx}
                className={`w-2 h-2 rounded-full ${filled ? 'bg-emerald-400' : 'bg-slate-700'}`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-gradient-to-br from-amber-950/75 via-slate-900/95 to-emerald-950/55 border border-amber-400/60 rounded-2xl p-3.5 flex flex-col gap-3 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-500 text-slate-950 flex items-center justify-center shrink-0 shadow">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black text-white">Recompensa Diaria</span>
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 inline-flex items-center gap-0.5">
                <Flame className="w-2.5 h-2.5 text-amber-400" /> Día {status.nextDayIndex + 1} de 7
              </span>
            </div>
            <p className="text-[10px] text-amber-100/80">
              Entra cada día para ganar hasta +250 🪙 SpinCoins
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={claiming}
          onClick={handleClaim}
          className="shrink-0 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg active:scale-95 transition flex items-center gap-1"
        >
          {claiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>+{status.nextReward} 🪙</span>}
        </button>
      </div>

      {/* 7-Day Escalating Strip */}
      <div className="grid grid-cols-7 gap-1">
        {status.rewards.map((amt, idx) => {
          const isPast = idx < status.nextDayIndex;
          const isToday = idx === status.nextDayIndex;
          return (
            <div
              key={idx}
              className={`rounded-lg py-1.5 px-0.5 text-center border flex flex-col items-center leading-tight ${
                isToday
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100 ring-1 ring-amber-300/60'
                  : isPast
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950/70 border-slate-800 text-slate-500'
              }`}
            >
              <span className="text-[8px] font-bold uppercase">D{idx + 1}</span>
              <span className="text-[10px] font-black font-mono mt-0.5">
                {isPast ? '✓' : amt}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

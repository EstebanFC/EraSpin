import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Check,
  Gift,
  Crown,
  Coffee,
  ExternalLink,
  LogIn,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { MobileContainer } from '../components/MobileContainer';
import { KOFI_DONATION_URL } from '../components/FloatingSupportButton';
import { useAuth } from '../context/AuthContext';
import { getApiUrl } from '../config/api';
import { LOBBY_FRAMES, LobbyFrameId, getLobbyFrame } from '../lib/lobbyFrames';
import { fireConfetti } from '../lib/confetti';
import { playBonus, playTap } from '../lib/soundFx';

interface StoreCatalogItem {
  key: string;
  name: string;
  badge: string;
  icon: string;
  category: 'pass' | 'modes' | 'songs' | 'cosmetic';
  priceMxn: number;
  priceUsd: string;
  tagline: string;
  perks: string[];
  owned: boolean;
  freeRightNow: boolean;
  recommended?: boolean;
}

export const StoreScreen: React.FC = () => {
  const { user, isAuthenticated, authFetch, updateProfile, refreshUser, exitGuestToAuth } = useAuth();
  const [items, setItems] = useState<StoreCatalogItem[]>([]);
  const [isAlphaPhase, setIsAlphaPhase] = useState(true);
  const [loading, setLoading] = useState(true);
  const [claimingKey, setClaimingKey] = useState<string | null>(null);
  const [savingFrame, setSavingFrame] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const isWebBrowser = !Capacitor.isNativePlatform();

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = isAuthenticated
        ? await authFetch('/api/store/catalog')
        : await fetch(getApiUrl('/api/store/catalog'));
      const data = await res.json().catch(() => null);
      if (data?.success && Array.isArray(data.items)) {
        setItems(data.items);
        setIsAlphaPhase(Boolean(data.isAlphaPhase));
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const showNotice = (text: string, ok = true) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleClaim = async (itemKey: string) => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (claimingKey) return;
    setClaimingKey(itemKey);
    try {
      const res = await authFetch('/api/store/claim', {
        method: 'POST',
        body: JSON.stringify({ itemKey }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('small', { y: 0.3 });
        showNotice(data.message || '¡Guardado en tu cuenta para siempre!', true);
        await Promise.all([loadCatalog(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo completar la acción.', false);
      }
    } finally {
      setClaimingKey(null);
    }
  };

  const handleClaimAllAlpha = async () => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (claimingKey) return;
    setClaimingKey('ALL');
    try {
      const res = await authFetch('/api/store/claim-all-alpha', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('victory');
        showNotice(data.message || '¡Todos los packs quedaron guardados en tu cuenta!', true);
        await Promise.all([loadCatalog(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudieron reclamar los packs.', false);
      }
    } finally {
      setClaimingKey(null);
    }
  };

  const handleEquipFrame = async (frameId: LobbyFrameId) => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (savingFrame) return;
    playTap();
    setSavingFrame(true);
    const res = await updateProfile({ equippedFrame: frameId === 'none' ? null : frameId });
    setSavingFrame(false);
    if (res.success) {
      showNotice(frameId === 'none' ? 'Marco clásico equipado.' : '¡Marco de lobby equipado!');
    }
  };

  const allOwned = items.length > 0 && items.every((i) => i.owned);
  const currentFrameId: LobbyFrameId = (user?.equippedFrame as LobbyFrameId) || 'none';
  const activeFrame = getLobbyFrame(currentFrameId);

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-28 gap-4">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            Tienda EraSpin
          </h1>
          <p className="text-[11px] text-slate-400">
            Tus desbloqueos se guardan en tu cuenta para siempre
          </p>
        </div>
        {isAlphaPhase && (
          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
            🧪 Etapa Alpha
          </span>
        )}
      </header>

      {toast && (
        <div
          className={`text-xs font-bold px-3.5 py-2.5 rounded-2xl shadow-lg flex items-center gap-2 border ${
            toast.ok
              ? 'bg-emerald-950/90 border-emerald-400/60 text-emerald-100'
              : 'bg-rose-950/90 border-rose-500/60 text-rose-100'
          }`}
        >
          {toast.ok ? (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <span className="text-rose-400 font-black shrink-0">✕</span>
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Alpha / Beta VIP Free Benefit Banner */}
      {isAlphaPhase && (
        <div className="bg-gradient-to-br from-emerald-950/80 via-slate-900 to-purple-950/60 border border-emerald-400/50 rounded-3xl p-4 flex flex-col gap-3 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-400 to-cyan-400 flex items-center justify-center text-slate-950 shrink-0 shadow-lg">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-white leading-snug">
                ¡Beneficio Exclusivo Alpha & Beta!
              </h2>
              <p className="text-[11px] text-emerald-100/85 leading-relaxed mt-0.5">
                Por probar EraSpin antes del lanzamiento a Producción, puedes reclamar <strong>todos los packs GRATIS de por vida</strong> y conservarás tu <strong>Marco Exclusivo 🧪 ALPHA</strong> en salas y Smart TV.
              </p>
            </div>
          </div>

          {!isAuthenticated ? (
            <button
              type="button"
              onClick={exitGuestToAuth}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <LogIn className="w-4 h-4" />
              Inicia sesión para guardar tus packs gratis de por vida
            </button>
          ) : allOwned ? (
            <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-2xl px-3.5 py-2 text-xs font-bold text-emerald-200 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              ¡Ya tienes TODOS los packs guardados en tu cuenta para siempre!
            </div>
          ) : (
            <button
              type="button"
              disabled={claimingKey !== null}
              onClick={handleClaimAllAlpha}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 hover:from-emerald-300 hover:to-amber-200 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
            >
              {claimingKey === 'ALL' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Reclamar Todo Gratis (Beneficio Alpha Vitalicio)</span>
            </button>
          )}
        </div>
      )}

      {/* Lobby Frame Selector + Live Preview */}
      <section className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-400" />
              Marco de Lobby y Smart TV
            </h2>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Así te verán cuando te unas a una sala Live Party o en la TV
            </p>
          </div>
        </div>

        {/* Live Lobby Card Preview */}
        <div className={`rounded-2xl border p-3 flex items-center justify-between gap-2.5 transition-all ${activeFrame.cardClass}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl bg-slate-950 border-2 flex items-center justify-center text-2xl shrink-0 ${activeFrame.avatarRingClass}`}
            >
              {user?.avatar || '🎵'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-black text-white truncate">
                  {user?.displayName || 'Tu Nombre'}
                </span>
                {activeFrame.badgeText && (
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${activeFrame.badgeClass}`}>
                    {activeFrame.badgeText}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-purple-200/90 font-semibold block truncate">
                {user?.equippedTitle || '✓ Listo para jugar'}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold text-slate-300 bg-slate-950/70 px-2 py-0.5 rounded-lg shrink-0">
            Vista previa
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LOBBY_FRAMES.map((frame) => {
            const isSelected = currentFrameId === frame.id;
            const canUse =
              frame.id === 'none' ||
              frame.id === 'alpha_neon' ||
              isAlphaPhase ||
              (user?.entitlements || []).includes('pass_all_access') ||
              (frame.requiresKey ? (user?.entitlements || []).includes(frame.requiresKey) : true);

            return (
              <button
                key={frame.id}
                type="button"
                disabled={!canUse || savingFrame}
                onClick={() => handleEquipFrame(frame.id)}
                className={`rounded-2xl p-2.5 border text-left transition flex flex-col gap-1 ${
                  isSelected
                    ? 'bg-pink-500/20 border-pink-400 ring-1 ring-pink-400/50'
                    : canUse
                      ? 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                      : 'bg-slate-950/40 border-slate-800/60 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black text-white truncate">{frame.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-pink-400 shrink-0" />}
                </div>
                {frame.badgeText ? (
                  <span className={`self-start text-[9px] font-black px-1.5 py-0.5 rounded-full ${frame.badgeClass}`}>
                    {frame.badgeText}
                  </span>
                ) : (
                  <span className="text-[9px] text-slate-500">Estándar</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Catalog Packs */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-300">
            Packs y Desbloqueos Permanentes
          </h2>
          <span className="text-[10px] text-slate-400">Pago único • Sin suscripciones</span>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-pink-400" />
            Cargando tienda...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {items.map((item) => (
              <div
                key={item.key}
                className={`rounded-3xl p-4 border flex flex-col justify-between gap-3 shadow-xl ${
                  item.recommended
                    ? 'md:col-span-2 bg-gradient-to-br from-amber-950/45 via-slate-900 to-purple-950/55 border-amber-400/60'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-slate-950 border border-slate-700 flex items-center justify-center text-2xl shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 block">
                          {item.badge}
                        </span>
                        <h3 className="text-sm font-black text-white leading-tight">{item.name}</h3>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {item.owned ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                          <Check className="w-3 h-3" /> Tuyo
                        </span>
                      ) : item.freeRightNow ? (
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] text-slate-500 line-through font-mono">
                            ${item.priceMxn} MXN
                          </span>
                          <span className="text-xs font-black text-emerald-300">GRATIS Alpha</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-end">
                          <span className="text-sm font-black text-amber-300">${item.priceMxn} MXN</span>
                          <span className="text-[9px] text-slate-400">${item.priceUsd} USD</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{item.tagline}</p>

                  <ul className="space-y-1 text-[11px] text-slate-300">
                    {item.perks.map((perk, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {item.owned ? (
                  <div className="w-full py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-xs text-center flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    Guardado en tu cuenta para siempre
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={claimingKey !== null}
                    onClick={() => handleClaim(item.key)}
                    className={`w-full py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] disabled:opacity-50 ${
                      item.recommended
                        ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 text-white shadow-lg'
                        : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white'
                    }`}
                  >
                    {claimingKey === item.key ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {!isAuthenticated
                        ? 'Inicia sesión para reclamar gratis'
                        : item.freeRightNow
                          ? 'Reclamar Gratis (Para siempre)'
                          : `Desbloquear por $${item.priceMxn} MXN`}
                    </span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Web-Only Ko-fi Donations Card (Hidden in Native Apps for Play Store / App Store Compliance) */}
      {isWebBrowser && (
        <section className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-pink-950/60 border border-amber-400/40 rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center text-slate-950 shrink-0 shadow-lg">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Apoya a EraSpin en Ko-fi ☕</h3>
              <p className="text-[11px] text-amber-100/80 mt-0.5">
                Cada café nos ayuda a mantener los servidores online y crear nuevos modos y catálogos.
              </p>
            </div>
          </div>

          <a
            href={KOFI_DONATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto shrink-0 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg transition active:scale-95"
          >
            <Coffee className="w-4 h-4" />
            <span>Invitar un café</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>
      )}
    </MobileContainer>
  );
};

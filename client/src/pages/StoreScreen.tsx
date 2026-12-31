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
  Target,
  Palette,
  Disc3,
  Music2,
  Tag,
  PartyPopper,
  Type,
  Coins,
  Volume2,
  Layers,
  Package,
  ArrowRightLeft,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { MobileContainer } from '../components/MobileContainer';
import { KOFI_DONATION_URL } from '../components/FloatingSupportButton';
import { AvatarVisual } from '../components/AvatarVisual';
import { DailySpinWheelCard } from '../components/DailySpinWheelCard';
import { BlindBoxOpeningModal, OpenedBoxResult } from '../components/BlindBoxOpeningModal';
import { useAuth } from '../context/AuthContext';
import { getApiUrl } from '../config/api';
import {
  LobbyFrameId,
  VinylSkinId,
  NameStyleId,
  ConfettiStyleId,
  SfxPackCosmeticId,
  CardSkinId,
  CONFETTI_STYLES,
  getLobbyFrame,
  getVinylSkin,
  getCardSkin,
  getNameStyleClass,
} from '../lib/lobbyFrames';
import { fireConfetti, fireConfettiPreview } from '../lib/confetti';
import { playBonus, playTap, previewSfxPack } from '../lib/soundFx';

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

interface CosmeticItem {
  key: string;
  type: 'avatar' | 'frame' | 'vinyl' | 'title' | 'name_style' | 'confetti' | 'sfx_pack' | 'card_skin';
  name: string;
  icon: string;
  priceCoins: number;
  rarity: 'comun' | 'epico' | 'legendario' | 'mitico';
  description: string;
  isSvgPlus?: boolean;
  boxOnly?: boolean;
  avatarChar?: string;
  avatarEffect?:
    | 'spin'
    | 'float'
    | 'pulse_glow'
    | 'beat'
    | 'glitch_neon'
    | 'alien_hover'
    | 'ufo_abduct'
    | 'svg_cat_dj'
    | 'svg_astronaut'
    | 'svg_skull_disco'
    | 'svg_boombox'
    | 'svg_crown_plus'
    | 'svg_dragon_mythic';
  frameId?: LobbyFrameId;
  vinylId?: VinylSkinId;
  titleLabel?: string;
  nameStyleId?: NameStyleId;
  confettiId?: ConfettiStyleId;
  sfxPackId?: SfxPackCosmeticId;
  cardSkinId?: CardSkinId;
  owned: boolean;
}

interface EraGemPack {
  sku: string;
  name: string;
  gems: number;
  bonusGems: number;
  bonusLabel?: string;
  priceMxn: number;
  priceUsd: string;
  badge?: string;
  icon: string;
  recommended?: boolean;
}

interface GemToCoinOffer {
  id: string;
  gemsCost: number;
  coinsReward: number;
  bonusLabel?: string;
  icon: string;
}

interface BlindBoxDef {
  key: 'box_neon' | 'box_legendary';
  name: string;
  icon: string;
  priceGems: number;
  tagline: string;
  badge: string;
  odds: Array<{ rarity: 'comun' | 'epico' | 'legendario' | 'mitico'; label: string; chancePct: number }>;
}

interface PassMission {
  key: string;
  cadence: 'daily' | 'weekly' | 'monthly' | 'milestone';
  icon: string;
  title: string;
  description: string;
  rewardCoins: number;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

function formatResetCountdown(targetMs?: number): string {
  if (!targetMs) return '';
  const diff = Math.max(60000, targetMs - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `Reinicia en ${days}d ${hours}h`;
  return `Reinicia en ${hours}h ${mins}m`;
}

export const StoreScreen: React.FC = () => {
  const { user, isAuthenticated, authFetch, updateProfile, refreshUser, exitGuestToAuth } = useAuth();
  const [activeTab, setActiveTab] = useState<'cosmetics' | 'boxes' | 'bank' | 'missions'>('cosmetics');
  const [bankSection, setBankSection] = useState<'gems' | 'exchange' | 'alpha'>('gems');
  const [cosmeticCategory, setCosmeticCategory] = useState<
    'avatar' | 'frame' | 'name_style' | 'confetti' | 'sfx_pack' | 'card_skin' | 'vinyl' | 'title'
  >('avatar');
  const [missionCadence, setMissionCadence] = useState<'daily' | 'weekly' | 'monthly' | 'milestone'>('daily');
  const [missionResets, setMissionResets] = useState<{ daily?: number; weekly?: number; monthly?: number }>({});
  const [items, setItems] = useState<StoreCatalogItem[]>([]);
  const [cosmetics, setCosmetics] = useState<CosmeticItem[]>([]);
  const [gemPacks, setGemPacks] = useState<EraGemPack[]>([]);
  const [gemToCoinOffers, setGemToCoinOffers] = useState<GemToCoinOffer[]>([]);
  const [blindBoxes, setBlindBoxes] = useState<BlindBoxDef[]>([]);
  const [openedBoxResult, setOpenedBoxResult] = useState<OpenedBoxResult | null>(null);
  const [alphaBonusClaimed, setAlphaBonusClaimed] = useState(false);
  const [alphaGemsClaimed, setAlphaGemsClaimed] = useState(false);
  const [missions, setMissions] = useState<PassMission[]>([]);
  const [claimableMissions, setClaimableMissions] = useState(0);
  const [coins, setCoins] = useState<number>(user?.coins ?? 0);
  const [gems, setGems] = useState<number>(user?.gems ?? 0);
  const [isAlphaPhase, setIsAlphaPhase] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const isWebBrowser = !Capacitor.isNativePlatform();

  useEffect(() => {
    if (typeof user?.coins === 'number') setCoins(user.coins);
    if (typeof user?.gems === 'number') setGems(user.gems);
  }, [user?.coins, user?.gems]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const fetchFn = isAuthenticated
        ? authFetch
        : (p: string) => fetch(getApiUrl(p));

      const [catRes, cosRes, misRes] = await Promise.all([
        fetchFn('/api/store/catalog'),
        fetchFn('/api/store/cosmetics'),
        isAuthenticated ? authFetch('/api/store/missions') : Promise.resolve(null),
      ]);

      const catData = await catRes.json().catch(() => null);
      if (catData?.success && Array.isArray(catData.items)) {
        setItems(catData.items);
        setIsAlphaPhase(Boolean(catData.isAlphaPhase));
      }

      const cosData = await cosRes.json().catch(() => null);
      if (cosData?.success && Array.isArray(cosData.items)) {
        setCosmetics(cosData.items);
        if (Array.isArray(cosData.gemPacks)) setGemPacks(cosData.gemPacks);
        if (Array.isArray(cosData.gemToCoinOffers)) setGemToCoinOffers(cosData.gemToCoinOffers);
        if (Array.isArray(cosData.blindBoxes)) setBlindBoxes(cosData.blindBoxes);
        if (typeof cosData.alphaBonusClaimed === 'boolean') setAlphaBonusClaimed(cosData.alphaBonusClaimed);
        if (typeof cosData.alphaGemsClaimed === 'boolean') setAlphaGemsClaimed(cosData.alphaGemsClaimed);
        if (typeof cosData.coins === 'number') setCoins(cosData.coins);
        if (typeof cosData.gems === 'number') setGems(cosData.gems);
      }

      if (misRes) {
        const misData = await misRes.json().catch(() => null);
        if (misData?.success && Array.isArray(misData.missions)) {
          setMissions(misData.missions);
          setClaimableMissions(Number(misData.claimableCount || 0));
          if (misData.resets) setMissionResets(misData.resets);
          if (typeof misData.coins === 'number') setCoins(misData.coins);
        }
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (text: string, ok = true) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleBuyCosmetic = async (item: CosmeticItem) => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey(item.key);
    try {
      const res = await authFetch('/api/store/buy-cosmetic', {
        method: 'POST',
        body: JSON.stringify({ itemKey: item.key }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('small', { y: 0.35 });
        if (typeof data.coins === 'number') setCoins(data.coins);
        showNotice(data.message || `¡${item.name} desbloqueado!`, true);
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo canjear este cosmético.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleEquipCosmetic = async (item: CosmeticItem) => {
    if (!isAuthenticated || busyKey) return;
    playTap();
    setBusyKey(`eq_${item.key}`);
    try {
      if (item.type === 'avatar' && item.avatarChar) {
        const res = await updateProfile({
          avatar: item.avatarChar,
          avatarEffect: item.avatarEffect || null,
        });
        if (res.success) showNotice(`¡${item.name} equipado!`, true);
      } else if (item.type === 'frame' && item.frameId) {
        const res = await updateProfile({ equippedFrame: item.frameId });
        if (res.success) showNotice(`¡${item.name} equipado!`, true);
      } else if (item.type === 'vinyl' && item.vinylId) {
        const res = await updateProfile({ equippedVinyl: item.vinylId });
        if (res.success) showNotice(`¡Vinilo ${item.name} equipado!`, true);
      } else if (item.type === 'title' && item.titleLabel) {
        const res = await updateProfile({ equippedTitle: item.titleLabel });
        if (res.success) showNotice(`¡Título ${item.name} equipado!`, true);
      } else if (item.type === 'name_style' && item.nameStyleId) {
        const res = await updateProfile({ equippedNameStyle: item.nameStyleId });
        if (res.success) showNotice(`¡${item.name} equipado!`, true);
      } else if (item.type === 'confetti' && item.confettiId) {
        const res = await updateProfile({ equippedConfetti: item.confettiId });
        if (res.success) {
          fireConfettiPreview(item.confettiId);
          showNotice(`¡${item.name} equipado!`, true);
        }
      } else if (item.type === 'sfx_pack' && item.sfxPackId) {
        const res = await updateProfile({ equippedSfxPack: item.sfxPackId });
        if (res.success) {
          previewSfxPack(item.sfxPackId);
          showNotice(`¡${item.name} equipado!`, true);
        }
      } else if (item.type === 'card_skin' && item.cardSkinId) {
        const res = await updateProfile({ equippedCardSkin: item.cardSkinId });
        if (res.success) {
          showNotice(`¡${item.name} equipado!`, true);
        }
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimAlphaCoins = async () => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey('ALPHA_COINS');
    try {
      const res = await authFetch('/api/store/claim-alpha-coins', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('victory');
        if (typeof data.coins === 'number') setCoins(data.coins);
        setAlphaBonusClaimed(true);
        showNotice(data.message || '¡+1,000 SpinCoins agregados a tu cuenta! 🪙', true);
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo reclamar el bono.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimAlphaGems = async () => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey('ALPHA_GEMS');
    try {
      const res = await authFetch('/api/store/claim-alpha-gems', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('victory');
        if (typeof data.gems === 'number') setGems(data.gems);
        setAlphaGemsClaimed(true);
        showNotice(data.message || '¡+100 EraGems 💎 agregadas!', true);
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo reclamar el bono de EraGems.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleExchangeGems = async (offer: GemToCoinOffer) => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey(`ex_${offer.id}`);
    try {
      const res = await authFetch('/api/store/exchange-gems', {
        method: 'POST',
        body: JSON.stringify({ offerId: offer.id }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('small', { y: 0.35 });
        if (typeof data.coins === 'number') setCoins(data.coins);
        if (typeof data.gems === 'number') setGems(data.gems);
        showNotice(data.message || '¡Canje realizado!', true);
        await refreshUser();
      } else {
        showNotice(data?.error || 'No se pudo realizar el canje.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenBox = async (box: BlindBoxDef) => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey(`box_${box.key}`);
    try {
      const res = await authFetch('/api/store/open-box', {
        method: 'POST',
        body: JSON.stringify({ boxKey: box.key }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.item) {
        if (typeof data.coins === 'number') setCoins(data.coins);
        if (typeof data.gems === 'number') setGems(data.gems);
        setOpenedBoxResult({
          boxKey: box.key,
          boxName: box.name,
          boxIcon: box.icon,
          boxPriceGems: box.priceGems,
          rolledRarity: data.rolledRarity,
          isDuplicate: Boolean(data.isDuplicate),
          refundCoins: Number(data.refundCoins || 0),
          item: data.item,
        });
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo abrir la caja.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimMission = async (mission: PassMission) => {
    if (!isAuthenticated || busyKey) return;
    setBusyKey(mission.key);
    try {
      const res = await authFetch(`/api/store/missions/${encodeURIComponent(mission.key)}/claim`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('small', { y: 0.3 });
        if (typeof data.coins === 'number') setCoins(data.coins);
        showNotice(data.message || `+${mission.rewardCoins} SpinCoins! 🪙`, true);
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo reclamar la misión.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimPack = async (itemKey: string) => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey(itemKey);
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
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudo completar la acción.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimAllAlpha = async () => {
    if (!isAuthenticated) {
      exitGuestToAuth();
      return;
    }
    if (busyKey) return;
    setBusyKey('ALL');
    try {
      const res = await authFetch('/api/store/claim-all-alpha', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        playBonus();
        fireConfetti('victory');
        showNotice(data.message || '¡Todos los packs quedaron guardados en tu cuenta!', true);
        await Promise.all([loadAll(), refreshUser()]);
      } else {
        showNotice(data?.error || 'No se pudieron reclamar los packs.', false);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const allPacksOwned = items.length > 0 && items.every((i) => i.owned);
  const rarityBadge = (r: CosmeticItem['rarity']) =>
    r === 'mitico'
      ? 'bg-gradient-to-r from-fuchsia-500/35 to-cyan-500/35 border-cyan-300/80 text-white'
      : r === 'legendario'
        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
        : r === 'epico'
          ? 'bg-purple-500/20 border-purple-400/60 text-purple-200'
          : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200';

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-28 gap-4">
      {/* Blind Box Animated Opening Modal */}
      <BlindBoxOpeningModal
        result={openedBoxResult}
        userDisplayName={user?.displayName}
        canReopen={Boolean(openedBoxResult && gems >= openedBoxResult.boxPriceGems)}
        reopening={Boolean(busyKey && busyKey.startsWith('box_'))}
        onEquipNow={async (wonItem) => {
          await handleEquipCosmetic({
            ...(wonItem as any),
            priceCoins: 0,
            owned: true,
          });
        }}
        onOpenAnother={() => {
          if (!openedBoxResult) return;
          const targetBox = blindBoxes.find((b) => b.key === openedBoxResult.boxKey);
          if (targetBox) {
            setOpenedBoxResult(null);
            window.setTimeout(() => handleOpenBox(targetBox), 50);
          }
        }}
        onClose={() => setOpenedBoxResult(null)}
      />

      {/* Header + Dual Wallet (SpinCoins + EraGems) */}
      <header className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            Tienda EraSpin
          </h1>
          <p className="text-[11px] text-slate-400">
            Cosméticos, Cajas Misteriosas y EraGems
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 border border-amber-400/50 px-2.5 py-1.5 rounded-2xl shadow">
            <span className="text-sm leading-none">🪙</span>
            <div className="leading-none">
              <span className="text-xs font-black text-amber-200 font-mono">{coins.toLocaleString('es-MX')}</span>
              <span className="text-[8px] text-amber-300/80 block font-bold">Coins</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className="flex items-center gap-1 bg-gradient-to-r from-fuchsia-500/25 to-cyan-500/20 border border-cyan-400/60 hover:border-cyan-300 px-2.5 py-1.5 rounded-2xl shadow transition active:scale-95"
            title="Ir al Banco de EraGems"
          >
            <span className="text-sm leading-none">💎</span>
            <div className="leading-none text-left">
              <span className="text-xs font-black text-cyan-100 font-mono">{gems.toLocaleString('es-MX')}</span>
              <span className="text-[8px] text-cyan-300/90 block font-bold">EraGems</span>
            </div>
          </button>
        </div>
      </header>

      {/* 4 Sub-Tabs: Tienda | Cajas 🎁 | Banco 💎 | Misiones */}
      <div className="grid grid-cols-4 bg-slate-900 border border-slate-800 p-1 rounded-2xl text-[11px] font-black gap-0.5">
        <button
          type="button"
          onClick={() => setActiveTab('cosmetics')}
          className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            activeTab === 'cosmetics'
              ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Palette className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Tienda</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('boxes')}
          className={`relative py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            activeTab === 'boxes'
              ? 'bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 text-white shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Package className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Cajas</span>
          {isAlphaPhase && isAuthenticated && !alphaGemsClaimed && (
            <span className="w-2 h-2 rounded-full bg-cyan-300 absolute top-1.5 right-1.5 animate-pulse" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bank')}
          className={`relative py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            activeTab === 'bank'
              ? 'bg-gradient-to-r from-cyan-400 to-amber-400 text-slate-950 shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Banco</span>
          {isAlphaPhase && isAuthenticated && (!alphaBonusClaimed || !alphaGemsClaimed) && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 absolute top-1.5 right-1.5 animate-pulse" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('missions')}
          className={`relative py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            activeTab === 'missions'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Target className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Misiones</span>
          {claimableMissions > 0 && (
            <span className="min-w-[15px] h-3.5 px-1 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black flex items-center justify-center">
              {claimableMissions}
            </span>
          )}
        </button>
      </div>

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

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-pink-400" />
          Cargando tienda...
        </div>
      ) : (
        <>
          {/* TAB 1: SPINCOINS COSMETICS */}
          {activeTab === 'cosmetics' && (
            <div className="flex flex-col gap-3.5">
              {/* 8 Sub-Category Filter Pills */}
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'avatar', label: '🎭 Avatares', count: cosmetics.filter((c) => c.type === 'avatar').length },
                    { id: 'frame', label: '🖼️ Marcos', count: cosmetics.filter((c) => c.type === 'frame').length },
                    { id: 'name_style', label: '✨ Nombres', count: cosmetics.filter((c) => c.type === 'name_style').length },
                    { id: 'confetti', label: '🎉 Confetti', count: cosmetics.filter((c) => c.type === 'confetti').length },
                    { id: 'sfx_pack', label: '🔊 Sonidos', count: cosmetics.filter((c) => c.type === 'sfx_pack').length },
                    { id: 'card_skin', label: '🃏 Tarjetas', count: cosmetics.filter((c) => c.type === 'card_skin').length },
                    { id: 'vinyl', label: '💿 Vinilos', count: cosmetics.filter((c) => c.type === 'vinyl').length },
                    { id: 'title', label: '🏷️ Títulos', count: cosmetics.filter((c) => c.type === 'title').length },
                  ] as const
                ).map((cat) => {
                  const active = cosmeticCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCosmeticCategory(cat.id)}
                      className={`py-2 px-1 rounded-xl border text-[10px] font-black transition flex flex-col items-center justify-center leading-tight gap-0.5 ${
                        active
                          ? 'bg-pink-500/20 border-pink-400 text-pink-100 shadow'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className="text-[9px] font-mono opacity-75">{cat.count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Avatars */}
              {cosmeticCategory === 'avatar' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                    Avatares Animados ({cosmetics.filter((c) => c.type === 'avatar').length})
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'avatar')
                      .map((item) => {
                        const isEquipped =
                          item.owned &&
                          user?.avatar === item.avatarChar &&
                          user?.avatarEffect === item.avatarEffect;
                        return (
                          <div
                            key={item.key}
                            className={`relative rounded-2xl p-3 flex flex-col justify-between gap-2.5 border ${
                              item.isSvgPlus
                                ? 'bg-gradient-to-b from-indigo-950/70 via-slate-900 to-purple-950/50 border-cyan-400/50 shadow-lg'
                                : 'bg-slate-900/90 border-slate-800'
                            }`}
                          >
                            {item.isSvgPlus && (
                              <span className="absolute top-2 right-2 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-pink-500 text-slate-950">
                                ✨ PLUS
                              </span>
                            )}
                            <div className="flex flex-col items-center text-center gap-1">
                              <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-3xl">
                                <AvatarVisual
                                  avatar={item.icon}
                                  effect={item.avatarEffect}
                                  svgSizeClass="w-11 h-11"
                                />
                              </div>
                              <span
                                className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                  item.rarity
                                )}`}
                              >
                                {item.rarity}
                              </span>
                              <div className="text-xs font-black text-white leading-tight">{item.name}</div>
                              <p className="text-[10px] text-slate-400 leading-snug">{item.description}</p>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-[11px] font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                                    : 'bg-pink-600 hover:bg-pink-500 text-white'
                                }`}
                              >
                                {isEquipped ? 'Equipado ✓' : 'Equipar ahora'}
                              </button>
                            ) : item.boxOnly ? (
                              <button
                                type="button"
                                onClick={() => setActiveTab('boxes')}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow"
                              >
                                <span>🎁 Solo en Cajas</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Special Animated Lobby Frames */}
              {cosmeticCategory === 'frame' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    Marcos Animados ({cosmetics.filter((c) => c.type === 'frame').length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'frame')
                      .map((item) => {
                        const frameDef = getLobbyFrame(item.frameId);
                        const isEquipped = item.owned && user?.equippedFrame === item.frameId;
                        return (
                          <div
                            key={item.key}
                            className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-3 ${frameDef.cardClass}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-sm font-black text-white">{item.name}</span>
                                  {frameDef.badgeText && (
                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${frameDef.badgeClass}`}>
                                      {frameDef.badgeText}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-200/85 mt-1 leading-snug">
                                  {item.description}
                                </p>
                              </div>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-xs font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/25'
                                }`}
                              >
                                {isEquipped ? 'Marco Equipado ✓' : 'Equipar Marco'}
                              </button>
                            ) : item.boxOnly ? (
                              <button
                                type="button"
                                onClick={() => setActiveTab('boxes')}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white font-black text-xs flex items-center justify-center gap-1 shadow"
                              >
                                <span>🎁 Exclusivo de Cajas</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shadow"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear Marco</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Animated Name Styles */}
              {cosmeticCategory === 'name_style' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5 text-pink-400" />
                    Estilos de Nombre Animados ({cosmetics.filter((c) => c.type === 'name_style').length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'name_style')
                      .map((item) => {
                        const isEquipped = item.owned && user?.equippedNameStyle === item.nameStyleId;
                        const previewName = user?.displayName || 'DJ EraSpin';
                        return (
                          <div
                            key={item.key}
                            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                          >
                            <div className="flex flex-col gap-1.5">
                              <div className="bg-slate-950 border border-slate-800/90 rounded-xl py-2.5 px-3 text-center">
                                <span className={`text-base font-black ${getNameStyleClass(item.nameStyleId)}`}>
                                  {previewName}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-white">{item.name}</span>
                                <span
                                  className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                    item.rarity
                                  )}`}
                                >
                                  {item.rarity}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-snug">{item.description}</p>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-xs font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                                    : 'bg-pink-600 hover:bg-pink-500 text-white'
                                }`}
                              >
                                {isEquipped ? 'Estilo Equipado ✓' : 'Equipar Estilo'}
                              </button>
                            ) : item.boxOnly ? (
                              <button
                                type="button"
                                onClick={() => setActiveTab('boxes')}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white font-black text-xs flex items-center justify-center gap-1 shadow"
                              >
                                <span>🎁 Exclusivo de Cajas</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Custom Confetti Explosions */}
              {cosmeticCategory === 'confetti' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <PartyPopper className="w-3.5 h-3.5 text-amber-400" />
                    Efectos de Confetti ({cosmetics.filter((c) => c.type === 'confetti').length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'confetti')
                      .map((item) => {
                        const isEquipped = item.owned && user?.equippedConfetti === item.confettiId;
                        const styleMeta = CONFETTI_STYLES.find((c) => c.id === item.confettiId);
                        return (
                          <div
                            key={item.key}
                            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-base">{item.icon}</span>
                                  <span className="text-xs font-black text-white">{item.name}</span>
                                  <span
                                    className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                      item.rarity
                                    )}`}
                                  >
                                    {item.rarity}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{item.description}</p>
                                {styleMeta && (
                                  <div className="flex items-center gap-1.5 mt-2">
                                    {styleMeta.swatches.map((hex, i) => (
                                      <span
                                        key={i}
                                        className="w-4 h-4 rounded-full border border-white/25 shadow"
                                        style={{ backgroundColor: hex }}
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  playTap();
                                  fireConfettiPreview(item.confettiId);
                                }}
                                className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-black text-cyan-200 transition active:scale-95"
                              >
                                Probar 🎉
                              </button>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-xs font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                }`}
                              >
                                {isEquipped ? 'Confetti Equipado ✓' : 'Equipar Confetti'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Sound FX Packs */}
              {cosmeticCategory === 'sfx_pack' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                    Packs de Sonidos SFX ({cosmetics.filter((c) => c.type === 'sfx_pack').length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'sfx_pack')
                      .map((item) => {
                        const isEquipped = item.owned && user?.equippedSfxPack === item.sfxPackId;
                        return (
                          <div
                            key={item.key}
                            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-lg">{item.icon}</span>
                                  <span className="text-xs font-black text-white">{item.name}</span>
                                  <span
                                    className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                      item.rarity
                                    )}`}
                                  >
                                    {item.rarity}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{item.description}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => previewSfxPack(item.sfxPackId)}
                                className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-black text-cyan-200 transition active:scale-95"
                              >
                                Probar 🔊
                              </button>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-xs font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                                    : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                                }`}
                              >
                                {isEquipped ? 'Sonido Equipado ✓' : 'Equipar Sonido'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Timeline Revealed Card Skins */}
              {cosmeticCategory === 'card_skin' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    Skins de Tarjetas del Timeline ({cosmetics.filter((c) => c.type === 'card_skin').length})
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'card_skin')
                      .map((item) => {
                        const cSkin = getCardSkin(item.cardSkinId);
                        const isEquipped = item.owned && user?.equippedCardSkin === item.cardSkinId;
                        return (
                          <div
                            key={item.key}
                            className={`rounded-2xl p-3 border flex flex-col justify-between gap-2.5 ${cSkin.backCardClass}`}
                          >
                            <div className="flex flex-col items-center text-center gap-1.5">
                              {/* Mini Timeline Card Preview */}
                              <div className="w-full flex items-center justify-between px-1">
                                <span className={`text-[9px] font-black uppercase ${cSkin.yearLabelClass}`}>Año</span>
                                <span className={`text-[11px] font-black px-2 py-0.5 rounded ${cSkin.yearBadgeClass}`}>
                                  1985
                                </span>
                              </div>
                              <div className={`w-12 h-12 rounded-xl bg-slate-950/90 border flex items-center justify-center text-2xl ${cSkin.coverBorderClass}`}>
                                {item.icon}
                              </div>
                              <span
                                className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                  item.rarity
                                )}`}
                              >
                                {item.rarity}
                              </span>
                              <div className="text-xs font-black text-white leading-tight">{item.name}</div>
                              <p className="text-[10px] text-slate-300/90 leading-snug">{item.description}</p>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-[11px] font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/25'
                                }`}
                              >
                                {isEquipped ? 'Tarjeta Equipada ✓' : 'Equipar Tarjetas'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Custom Vinyl Skins */}
              {cosmeticCategory === 'vinyl' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Disc3 className="w-3.5 h-3.5 text-cyan-400" />
                    Skins de Vinilo en Partida ({cosmetics.filter((c) => c.type === 'vinyl').length})
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {cosmetics
                      .filter((c) => c.type === 'vinyl')
                      .map((item) => {
                        const skin = getVinylSkin(item.vinylId);
                        const isEquipped = item.owned && user?.equippedVinyl === item.vinylId;
                        return (
                          <div
                            key={item.key}
                            className={`rounded-2xl p-3 border flex flex-col justify-between gap-2.5 ${skin.cardBgClass} ${skin.cardBorderClass}`}
                          >
                            <div className="flex flex-col items-center text-center gap-1.5">
                              {/* Mini Vinyl Disc Preview */}
                              <div
                                className={`w-16 h-16 rounded-full border flex items-center justify-center shadow-inner ${skin.discOuterClass} ${skin.extraDiscClass || ''}`}
                              >
                                <div className={`w-11 h-11 rounded-full border flex items-center justify-center ${skin.discInnerClass}`}>
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow ${skin.labelClass}`}>
                                    <Music2 className="w-3 h-3" />
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                  item.rarity
                                )}`}
                              >
                                {item.rarity}
                              </span>
                              <div className="text-xs font-black text-white leading-tight">{item.name}</div>
                              <p className="text-[10px] text-slate-300/90 leading-snug">{item.description}</p>
                            </div>

                            {item.owned ? (
                              <button
                                type="button"
                                disabled={isEquipped || busyKey !== null}
                                onClick={() => handleEquipCosmetic(item)}
                                className={`w-full py-2 rounded-xl text-[11px] font-black transition ${
                                  isEquipped
                                    ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                                    : 'bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-300/50 text-white'
                                }`}
                              >
                                {isEquipped ? 'Vinilo Equipado ✓' : 'Equipar Vinilo'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleBuyCosmetic(item)}
                                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                              >
                                {busyKey === item.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>🪙 {item.priceCoins}</span>
                                    <span>Canjear</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {/* Exclusive Shop Titles */}
              {cosmeticCategory === 'title' && (
                <section className="flex flex-col gap-2.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-purple-400" />
                    Títulos Exclusivos ({cosmetics.filter((c) => c.type === 'title').length})
                  </h2>
                  <div className="flex flex-col gap-2.5">
                    {cosmetics
                      .filter((c) => c.type === 'title')
                      .map((item) => {
                        const isEquipped = item.owned && user?.equippedTitle === item.titleLabel;
                        return (
                          <div
                            key={item.key}
                            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r from-pink-500/25 to-purple-500/25 border border-pink-400/50 text-pink-100">
                                  {item.titleLabel || `${item.icon} ${item.name}`}
                                </span>
                                <span
                                  className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${rarityBadge(
                                    item.rarity
                                  )}`}
                                >
                                  {item.rarity}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
                                {item.description}
                              </p>
                            </div>

                            <div className="shrink-0">
                              {item.owned ? (
                                <button
                                  type="button"
                                  disabled={isEquipped || busyKey !== null}
                                  onClick={() => handleEquipCosmetic(item)}
                                  className={`px-3 py-2 rounded-xl text-[11px] font-black transition ${
                                    isEquipped
                                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                                      : 'bg-purple-600 hover:bg-purple-500 text-white'
                                  }`}
                                >
                                  {isEquipped ? 'Equipado ✓' : 'Equipar'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyKey !== null}
                                  onClick={() => handleBuyCosmetic(item)}
                                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center gap-1"
                                >
                                  {busyKey === item.key ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <span>🪙 {item.priceCoins}</span>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 2: BLIND BOXES / CAJAS MISTERIOSAS (💎 EraGems) */}
          {activeTab === 'boxes' && (
            <div className="flex flex-col gap-4">
              {/* Alpha Tester Free +100 EraGems Gift Banner */}
              {isAlphaPhase && !alphaGemsClaimed && (
                <div className="bg-gradient-to-r from-fuchsia-950/85 via-slate-900 to-cyan-950/80 border border-cyan-400/60 rounded-3xl p-4 flex flex-col gap-3 shadow-xl">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-fuchsia-500 to-cyan-400 flex items-center justify-center text-2xl shrink-0 shadow-lg">
                      💎
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-black text-white">Bono Alpha: +100 EraGems Gratis</h2>
                      <p className="text-[11px] text-cyan-100/85 leading-relaxed mt-0.5">
                        Reclama 100 💎 gratis para probar las Cajas Misteriosas y el canje por SpinCoins.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={handleClaimAlphaGems}
                    className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-cyan-400 hover:from-fuchsia-400 hover:to-cyan-300 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-lg"
                  >
                    {busyKey === 'ALPHA_GEMS' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{!isAuthenticated ? 'Inicia sesión para reclamar +100 💎' : 'Reclamar +100 EraGems Gratis 💎'}</span>
                  </button>
                </div>
              )}

              {/* Mythic Box-Exclusive Showcase */}
              <div className="bg-gradient-to-br from-fuchsia-950/55 via-slate-900 to-cyan-950/55 border border-fuchsia-400/45 rounded-3xl p-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-fuchsia-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    Premios Míticos Exclusivos de Caja
                  </span>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-fuchsia-500/25 border border-cyan-300/60 text-white">
                    MÍTICO
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-950/80 border border-fuchsia-500/35 rounded-2xl p-2.5 flex flex-col items-center text-center gap-1">
                    <AvatarVisual avatar="🐉" effect="svg_dragon_mythic" svgSizeClass="w-10 h-10" />
                    <span className="text-[10px] font-black text-white leading-tight">Dragón Cyber</span>
                    <span className="text-[8px] text-cyan-300">Avatar SVG</span>
                  </div>
                  <div className="bg-slate-950/80 border border-fuchsia-500/35 rounded-2xl p-2.5 flex flex-col items-center text-center gap-1 justify-center">
                    <span className="text-[9px] font-black px-2 py-1 rounded-full bg-gradient-to-r from-fuchsia-500/40 to-cyan-400/40 border border-cyan-300/90 text-white frame-anim-mythic">
                      🌌 MÍTICO
                    </span>
                    <span className="text-[10px] font-black text-white leading-tight mt-1">Agujero Negro</span>
                    <span className="text-[8px] text-cyan-300">Marco Lobby</span>
                  </div>
                  <div className="bg-slate-950/80 border border-fuchsia-500/35 rounded-2xl p-2.5 flex flex-col items-center text-center gap-1 justify-center">
                    <span className="text-xs font-black name-style-supernova_mythic">Supernova</span>
                    <span className="text-[10px] font-black text-white leading-tight mt-1">Nombre Estelar</span>
                    <span className="text-[8px] text-cyan-300">Texto Animado</span>
                  </div>
                </div>
              </div>

              {/* Blind Boxes Grid with Disclosed Probabilities (Store Policy Compliant) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {blindBoxes.map((box) => {
                  const isVip = box.key === 'box_legendary';
                  const canAfford = gems >= box.priceGems;
                  return (
                    <div
                      key={box.key}
                      className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3.5 shadow-xl ${
                        isVip
                          ? 'bg-gradient-to-br from-fuchsia-950/80 via-slate-900 to-amber-950/55 border-fuchsia-400/80'
                          : 'bg-gradient-to-br from-cyan-950/60 via-slate-900 to-indigo-950/60 border-cyan-400/55'
                      }`}
                    >
                      <div className="flex flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border shadow-lg ${
                                isVip
                                  ? 'bg-gradient-to-tr from-fuchsia-600/40 to-amber-500/40 border-amber-300/60'
                                  : 'bg-gradient-to-tr from-cyan-600/35 to-purple-600/35 border-cyan-300/50'
                              }`}
                            >
                              {box.icon}
                            </div>
                            <div>
                              <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 block">
                                {box.badge}
                              </span>
                              <h3 className="text-base font-black text-white leading-tight">{box.name}</h3>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">{box.tagline}</p>

                        {/* Transparent Odds Disclosure */}
                        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-2.5 flex flex-col gap-1.5">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                            Probabilidades de recompensa:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {box.odds.map((o) => (
                              <span
                                key={o.rarity}
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${rarityBadge(o.rarity)}`}
                              >
                                {o.label}: {o.chancePct}%
                              </span>
                            ))}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            Si te sale un objeto repetido, se convierte automáticamente en 200–1,800 SpinCoins 🪙.
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => {
                          if (!isAuthenticated) {
                            exitGuestToAuth();
                          } else if (!canAfford) {
                            showNotice(`Necesitas ${box.priceGems} 💎 EraGems. Consíguelas en Banco o subiendo de racha.`, false);
                            setActiveTab('bank');
                          } else {
                            handleOpenBox(box);
                          }
                        }}
                        className={`w-full py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-lg transition active:scale-[0.98] disabled:opacity-50 ${
                          isVip
                            ? 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 text-white'
                            : 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950'
                        }`}
                      >
                        {busyKey === `box_${box.key}` ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <span>Abrir por {box.priceGems} 💎</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: BANK (DAILY WHEEL + ERAGEMS PACKS + EXCHANGE GEMS->COINS + ALPHA PACKS) */}
          {activeTab === 'bank' && (
            <div className="flex flex-col gap-3.5">
              {/* Sub-nav inside Bank */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-2xl text-[11px] font-black">
                <button
                  type="button"
                  onClick={() => setBankSection('gems')}
                  className={`py-1.5 rounded-xl transition ${
                    bankSection === 'gems' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🎡 Ruleta & 💎
                </button>
                <button
                  type="button"
                  onClick={() => setBankSection('exchange')}
                  className={`py-1.5 rounded-xl transition ${
                    bankSection === 'exchange' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🔄 💎 → 🪙
                </button>
                <button
                  type="button"
                  onClick={() => setBankSection('alpha')}
                  className={`py-1.5 rounded-xl transition ${
                    bankSection === 'alpha' ? 'bg-emerald-400 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🎁 Packs Alpha
                </button>
              </div>

              {bankSection === 'gems' && (
                <>
                  {/* Daily Free Spin Wheel */}
                  <DailySpinWheelCard
                    onCoinsWon={(newCoins, msg) => {
                      setCoins(newCoins);
                      showNotice(msg, true);
                    }}
                  />

                  {/* Alpha Tester Free Gems + Coins Gifts */}
                  {isAlphaPhase && (!alphaGemsClaimed || !alphaBonusClaimed) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {!alphaGemsClaimed && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={handleClaimAlphaGems}
                          className="p-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600/30 to-cyan-500/25 border border-cyan-400/55 text-left flex items-center justify-between gap-2 shadow active:scale-[0.98]"
                        >
                          <div>
                            <div className="text-xs font-black text-white">Regalo Alpha: +100 💎</div>
                            <div className="text-[10px] text-cyan-200/85">Para abrir Cajas Misteriosas</div>
                          </div>
                          <span className="px-2.5 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-[11px] shrink-0">
                            {busyKey === 'ALPHA_GEMS' ? '...' : 'Reclamar'}
                          </span>
                        </button>
                      )}
                      {!alphaBonusClaimed && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={handleClaimAlphaCoins}
                          className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/25 to-yellow-500/20 border border-amber-400/55 text-left flex items-center justify-between gap-2 shadow active:scale-[0.98]"
                        >
                          <div>
                            <div className="text-xs font-black text-white">Regalo Alpha: +1,000 🪙</div>
                            <div className="text-[10px] text-amber-200/85">SpinCoins gratis para probar</div>
                          </div>
                          <span className="px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-[11px] shrink-0">
                            {busyKey === 'ALPHA_COINS' ? '...' : 'Reclamar'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* EraGems Premium Packs (Paid in Production via Google Play / Stripe) */}
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 px-1">
                      <span>💎</span> Packs de EraGems (Moneda Premium)
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                      {gemPacks.map((pack) => {
                        const total = pack.gems + pack.bonusGems;
                        return (
                          <div
                            key={pack.sku}
                            className={`relative rounded-2xl p-3.5 border flex flex-col justify-between gap-3 ${
                              pack.recommended
                                ? 'bg-gradient-to-b from-fuchsia-950/65 via-slate-900 to-cyan-950/55 border-cyan-400/80 shadow-xl'
                                : 'bg-slate-900/90 border-slate-800'
                            }`}
                          >
                            {pack.badge && (
                              <span className="absolute -top-2 right-2.5 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-white shadow">
                                {pack.badge}
                              </span>
                            )}
                            <div className="flex flex-col items-center text-center gap-1 pt-1">
                              <span className="text-3xl leading-none">{pack.icon}</span>
                              <div className="text-xs font-black text-white mt-1">{pack.name}</div>
                              <div className="text-lg font-black text-cyan-200 font-mono leading-none">
                                {total.toLocaleString('es-MX')} 💎
                              </div>
                              {pack.bonusLabel ? (
                                <span className="text-[10px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                                  {pack.bonusLabel}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-500">Pack inicial</span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                showNotice(
                                  isAlphaPhase
                                    ? 'Los packs de EraGems estarán disponibles con Google Play al salir a Producción. ¡Reclama tu bono Alpha de +100 💎!'
                                    : 'Procesando compra...',
                                  true
                                )
                              }
                              className={`w-full py-2 rounded-xl font-black text-xs transition ${
                                pack.recommended
                                  ? 'bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-white shadow'
                                  : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-200'
                              }`}
                            >
                              {isAlphaPhase ? (
                                <span className="flex flex-col leading-tight">
                                  <span>${pack.priceMxn} MXN</span>
                                  <span className="text-[9px] opacity-80 font-bold">En Producción</span>
                                </span>
                              ) : (
                                <span>${pack.priceMxn} MXN</span>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-400 text-center px-2 leading-relaxed">
                      También puedes ganar EraGems gratis en el Día 7 de tu racha diaria (+5 💎) y en el Jackpot de la Ruleta (+10 💎).
                    </p>
                  </div>
                </>
              )}

              {/* Clash-style Exchange: EraGems (💎) -> SpinCoins (🪙) */}
              {bankSection === 'exchange' && (
                <div className="flex flex-col gap-3">
                  <div className="bg-gradient-to-r from-fuchsia-950/60 via-slate-900 to-amber-950/55 border border-amber-400/40 rounded-2xl p-3.5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                      <ArrowRightLeft className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-white">Canjear EraGems por SpinCoins</h3>
                      <p className="text-[11px] text-slate-300">
                        Convierte tus 💎 EraGems en bolsas de 🪙 SpinCoins al instante para comprar lo que quieras en la tienda.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {gemToCoinOffers.map((offer) => (
                      <div
                        key={offer.id}
                        className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3 text-center"
                      >
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-3xl">{offer.icon}</span>
                          <div className="text-lg font-black text-amber-300 font-mono">
                            +{offer.coinsReward.toLocaleString('es-MX')} 🪙
                          </div>
                          {offer.bonusLabel ? (
                            <span className="text-[10px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                              {offer.bonusLabel}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500">Canje directo</span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => handleExchangeGems(offer)}
                          className="w-full py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1 shadow"
                        >
                          {busyKey === `ex_${offer.id}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <span>Canjear {offer.gemsCost} 💎</span>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Alpha Lifetime Packs + Web-Only Ko-fi */}
              {bankSection === 'alpha' && (
                <div className="flex flex-col gap-4">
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
                            Reclama <strong>todos los packs GRATIS de por vida</strong> y conservarás tus desbloqueos y tu marco <strong>🧪 ALPHA</strong> cuando salgamos a Producción.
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
                          Inicia sesión para guardar tus packs gratis
                        </button>
                      ) : allPacksOwned ? (
                        <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-2xl px-3.5 py-2 text-xs font-bold text-emerald-200 flex items-center justify-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          ¡Ya tienes TODOS los packs guardados en tu cuenta para siempre!
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={handleClaimAllAlpha}
                          className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 hover:from-emerald-300 hover:to-amber-200 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
                        >
                          {busyKey === 'ALL' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                          <span>Reclamar Todo Gratis (Beneficio Alpha Vitalicio)</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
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
                            disabled={busyKey !== null}
                            onClick={() => handleClaimPack(item.key)}
                            className={`w-full py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] disabled:opacity-50 ${
                              item.recommended
                                ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 text-white shadow-lg'
                                : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white'
                            }`}
                          >
                            {busyKey === item.key ? (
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

                  {/* Web-Only Ko-fi Donations Card */}
                  {isWebBrowser && (
                    <section className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-pink-950/60 border border-amber-400/40 rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
                      <div className="flex items-center gap-3 text-center sm:text-left">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-pink-500 flex items-center justify-center text-slate-950 shrink-0 shadow-lg">
                          <Coffee className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-white">Apoya a EraSpin en Ko-fi ☕</h3>
                          <p className="text-[11px] text-slate-300 leading-relaxed max-w-[340px]">
                            ¿Te diviertes jugando? Invítame un cafecito para ayudar a mantener los servidores y agregar más canciones.
                          </p>
                        </div>
                      </div>
                      <a
                        href={KOFI_DONATION_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition active:scale-95"
                      >
                        <span>Donar en Ko-fi</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </section>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PASS MISSIONS (Daily / Weekly / Monthly / Milestones) */}
          {activeTab === 'missions' && (
            <div className="flex flex-col gap-3">
              {!isAuthenticated ? (
                <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 text-center flex flex-col items-center gap-3">
                  <Target className="w-9 h-9 text-amber-400" />
                  <h3 className="text-base font-black text-white">Misiones EraSpin</h3>
                  <p className="text-xs text-slate-400 max-w-[270px]">
                    Inicia sesión para cumplir misiones diarias, semanales y mensuales y ganar SpinCoins 🪙.
                  </p>
                  <button
                    type="button"
                    onClick={exitGuestToAuth}
                    className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-pink-500 text-slate-950 font-black text-xs flex items-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" />
                    Iniciar Sesión / Registrarme
                  </button>
                </div>
              ) : (
                <>
                  {/* Cadence Filter Pills */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'daily', label: '☀️ Diarias' },
                        { id: 'weekly', label: '📅 Semanales' },
                        { id: 'monthly', label: '🏆 Mensuales' },
                        { id: 'milestone', label: '⭐ Hitos' },
                      ] as const
                    ).map((c) => {
                      const readyCnt = missions.filter(
                        (m) => m.cadence === c.id && m.completed && !m.claimed
                      ).length;
                      const active = missionCadence === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setMissionCadence(c.id)}
                          className={`relative py-2 px-1.5 rounded-xl border text-[10px] font-black transition text-center ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>{c.label}</span>
                          {readyCnt > 0 && (
                            <span className="absolute -top-1.5 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black flex items-center justify-center shadow">
                              {readyCnt}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Period Reset Subtitle */}
                  {missionCadence !== 'milestone' && (
                    <div className="flex items-center justify-between text-[11px] px-1">
                      <span className="font-bold text-slate-300">
                        {missionCadence === 'daily'
                          ? 'Dificultad fácil'
                          : missionCadence === 'weekly'
                            ? 'Dificultad media'
                            : 'Dificultad alta'}
                      </span>
                      <span className="font-mono text-amber-300/90">
                        {formatResetCountdown(missionResets[missionCadence])}
                      </span>
                    </div>
                  )}

                  {missions
                    .filter((m) => m.cadence === missionCadence)
                    .map((m) => {
                      const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                      return (
                        <div
                          key={m.key}
                          className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                            m.claimed
                              ? 'bg-slate-900/50 border-slate-800/80 opacity-75'
                              : m.completed
                                ? 'bg-gradient-to-r from-emerald-950/60 via-slate-900 to-amber-950/50 border-emerald-400/55 shadow-lg'
                                : 'bg-slate-900/90 border-slate-800'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xl shrink-0">
                              {m.icon}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-black text-white">{m.title}</div>
                              <div className="text-[11px] text-slate-400 leading-snug">{m.description}</div>
                              <div className="mt-1.5 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                                  <div
                                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-mono font-bold text-slate-400 shrink-0">
                                  {m.progress}/{m.target}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {m.claimed ? (
                              <span className="text-[10px] font-black px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 block">
                                Reclamado ✓
                              </span>
                            ) : m.completed ? (
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleClaimMission(m)}
                                className="px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-amber-400 hover:from-emerald-300 hover:to-amber-300 text-slate-950 font-black text-xs shadow animate-pulse active:scale-95"
                              >
                                {busyKey === m.key ? '...' : `+${m.rewardCoins} 🪙`}
                              </button>
                            ) : (
                              <span className="text-xs font-black text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1.5 rounded-xl block font-mono">
                                +{m.rewardCoins} 🪙
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </>
              )}
            </div>
          )}

        </>
      )}
    </MobileContainer>
  );
};

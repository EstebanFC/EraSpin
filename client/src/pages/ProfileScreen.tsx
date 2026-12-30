import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Flame,
  Disc3,
  LogOut,
  Check,
  Copy,
  Save,
  LogIn,
  Award,
  Sparkles,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  X,
  KeyRound,
  FileText,
  UserPlus,
  Volume2,
  VolumeX,
  Shield,
  Share2,
  QrCode,
  Swords,
  Lock,
  Crown,
  Music2,
  Tag,
  PartyPopper,
  Type,
  Layers,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { AchievementsShowcase } from '../components/AchievementsShowcase';
import { FavoriteSongsCard } from '../components/FavoriteSongsCard';
import { AdminDashboardModal } from '../components/AdminDashboardModal';
import { ShareFriendCardModal, shareFriendInviteLink } from '../components/ShareFriendCardModal';
import { AvatarVisual } from '../components/AvatarVisual';
import { useAuth, USER_AVATARS } from '../context/AuthContext';
import {
  LOBBY_FRAMES,
  ANIMATED_AVATAR_COSMETICS,
  VINYL_SKINS,
  SHOP_TITLES,
  NAME_STYLES,
  CONFETTI_STYLES,
  SFX_PACKS,
  CARD_SKINS,
  LobbyFrameId,
  AvatarEffectId,
  VinylSkinId,
  NameStyleId,
  ConfettiStyleId,
  SfxPackCosmeticId,
  CardSkinId,
  getLobbyFrame,
  getNameStyleClass,
} from '../lib/lobbyFrames';
import { fireConfettiPreview } from '../lib/confetti';
import { isSfxMuted, toggleSfxMuted, previewSfxPack } from '../lib/soundFx';

interface ProfileScreenProps {
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onOpenPrivacyPolicy, onOpenTerms }) => {
  const { user, isAuthenticated, authFetch, updateProfile, logout, deleteAccount, changePassword, exitGuestToAuth } = useAuth();
  const [duelStats, setDuelStats] = useState<{ wins: number; losses: number; ties: number; pending: number } | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    authFetch('/api/duels/my/history')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.stats) {
          setDuelStats(data.stats);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, authFetch]);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatar, setAvatar] = useState(user?.avatar || '🎵');
  const [avatarEffect, setAvatarEffect] = useState<AvatarEffectId>(
    (user?.avatarEffect as AvatarEffectId) || null
  );
  const [saving, setSaving] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingFrame, setSavingFrame] = useState(false);
  const [savingVinyl, setSavingVinyl] = useState(false);
  const [savingNameStyle, setSavingNameStyle] = useState(false);
  const [savingConfetti, setSavingConfetti] = useState(false);
  const [savingSfx, setSavingSfx] = useState(false);
  const [savingCardSkin, setSavingCardSkin] = useState(false);
  const [sfxMuted, setSfxMutedState] = useState<boolean>(() => isSfxMuted());
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Change Password collapsible state
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Delete Account modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [shareLinkMsg, setShareLinkMsg] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!isAuthenticated || !user) {
    return (
      <MobileContainer variant="hub" className="px-5 pt-8 pb-28 justify-center items-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-4">
          <Award className="w-8 h-8 text-purple-400" />
        </div>
        <h2 className="text-xl font-black text-white">Modo Invitado</h2>
        <p className="text-xs text-slate-400 mt-2 max-w-[270px]">
          Crea una cuenta gratuita para subir de nivel, ganar XP en cada partida, guardar tu racha de victorias y personalizar tu perfil.
        </p>
        <button
          onClick={exitGuestToAuth}
          className="mt-6 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold px-6 py-3 rounded-2xl text-sm flex items-center gap-2 shadow-lg glow-pink"
        >
          <LogIn className="w-4 h-4" />
          Crear Cuenta / Iniciar Sesión
        </button>

        {onOpenPrivacyPolicy && (
          <button
            onClick={onOpenPrivacyPolicy}
            className="mt-4 text-xs text-slate-400 hover:text-cyan-300 underline flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Política de Privacidad
          </button>
        )}
      </MobileContainer>
    );
  }

  const xpInLevel = user.xp % 250;
  const xpProgressPct = Math.min(100, Math.round((xpInLevel / 250) * 100));
  const winRate = user.gamesPlayed > 0 ? Math.round((user.gamesWon / user.gamesPlayed) * 100) : 0;
  const activeFrame = getLobbyFrame(user.equippedFrame);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    const res = await updateProfile({
      displayName: displayName.trim() || user.displayName,
      avatar,
      avatarEffect,
    });
    setSaving(false);
    if (res.success) {
      setSavedMsg('¡Perfil actualizado!');
      setTimeout(() => setSavedMsg(null), 2500);
    } else {
      setSavedMsg(res.error || 'Error al guardar');
    }
  };

  const handleSelectFrame = async (frameId: LobbyFrameId) => {
    if (savingFrame) return;
    setSavingFrame(true);
    await updateProfile({ equippedFrame: frameId === 'none' ? null : frameId });
    setSavingFrame(false);
  };

  const handleSelectVinyl = async (vinylId: VinylSkinId) => {
    if (savingVinyl) return;
    setSavingVinyl(true);
    await updateProfile({ equippedVinyl: vinylId === 'classic' ? null : vinylId });
    setSavingVinyl(false);
  };

  const handleSelectNameStyle = async (styleId: NameStyleId) => {
    if (savingNameStyle) return;
    setSavingNameStyle(true);
    await updateProfile({ equippedNameStyle: styleId === 'default' ? null : styleId });
    setSavingNameStyle(false);
  };

  const handleSelectConfetti = async (confettiId: ConfettiStyleId) => {
    if (savingConfetti) return;
    setSavingConfetti(true);
    const res = await updateProfile({ equippedConfetti: confettiId === 'default' ? null : confettiId });
    setSavingConfetti(false);
    if (res.success) {
      fireConfettiPreview(confettiId);
    }
  };

  const handleSelectSfx = async (packId: SfxPackCosmeticId) => {
    if (savingSfx) return;
    setSavingSfx(true);
    const res = await updateProfile({ equippedSfxPack: packId === 'default' ? null : packId });
    setSavingSfx(false);
    if (res.success) {
      previewSfxPack(packId);
    }
  };

  const handleSelectCardSkin = async (skinId: CardSkinId) => {
    if (savingCardSkin) return;
    setSavingCardSkin(true);
    await updateProfile({ equippedCardSkin: skinId === 'default' ? null : skinId });
    setSavingCardSkin(false);
  };

  const handleCopyTag = async () => {
    try {
      await navigator.clipboard.writeText(user.friendTag);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingPwd) return;
    setPwdFeedback(null);
    if (newPwd.length < 6 || newPwd.length > 72) {
      setPwdFeedback({ ok: false, text: 'La nueva contraseña debe tener entre 6 y 72 caracteres.' });
      return;
    }
    if (newPwd !== confirmNewPwd) {
      setPwdFeedback({ ok: false, text: 'Las contraseñas nuevas no coinciden.' });
      return;
    }
    setChangingPwd(true);
    const res = await changePassword(currentPwd, newPwd);
    setChangingPwd(false);
    if (res.success) {
      setPwdFeedback({ ok: true, text: '¡Contraseña actualizada! Se cerraron otras sesiones por seguridad.' });
      setCurrentPwd('');
      setNewPwd('');
      setConfirmNewPwd('');
    } else {
      setPwdFeedback({ ok: false, text: res.error || 'No se pudo cambiar la contraseña.' });
    }
  };

  const requiresPasswordForAccount = user.hasPassword !== false;
  const acceptFriendRequests = user.acceptFriendRequests !== false;

  const handleToggleAcceptFriendRequests = async () => {
    if (savingPrivacy) return;
    setSavingPrivacy(true);
    await updateProfile({ acceptFriendRequests: !acceptFriendRequests });
    setSavingPrivacy(false);
  };

  const handleEquipTitle = async (title: string | null) => {
    if (savingTitle) return;
    setSavingTitle(true);
    await updateProfile({ equippedTitle: title });
    setSavingTitle(false);
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleting) return;
    if (requiresPasswordForAccount && deletePassword.length < 6) return;
    if (!requiresPasswordForAccount && deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR') return;

    setDeleteError(null);
    setDeleting(true);
    const res = await deleteAccount(
      requiresPasswordForAccount
        ? { password: deletePassword }
        : { confirmText: deleteConfirmText.trim().toUpperCase() }
    );
    setDeleting(false);
    if (!res.success) {
      setDeleteError(res.error || 'No se pudo eliminar la cuenta.');
    } else {
      setShowDeleteModal(false);
      setDeletePassword('');
      setDeleteConfirmText('');
    }
  };

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-28 gap-4">
      {/* Vinyl Rank Hero Card */}
      <div className={`relative overflow-hidden border rounded-3xl p-5 shadow-2xl ${activeFrame.cardClass}`}>
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl bg-slate-950/90 border-2 flex items-center justify-center text-4xl shadow-lg ${activeFrame.avatarRingClass}`}>
            <AvatarVisual avatar={user.avatar} effect={user.avatarEffect} svgSizeClass="w-12 h-12" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className={`text-xl font-black truncate ${getNameStyleClass(user.equippedNameStyle)}`}>
                {user.displayName}
              </h1>
              {activeFrame.badgeText && (
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${activeFrame.badgeClass}`}>
                  {activeFrame.badgeText}
                </span>
              )}
              {user.equippedTitle && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-500/25 to-purple-500/25 border border-pink-400/50 text-pink-200">
                  {user.equippedTitle}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              <button
                onClick={handleCopyTag}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-purple-300 bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 rounded-lg"
                title="Copiar Tag"
              >
                <span>{user.friendTag}</span>
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await shareFriendInviteLink(user);
                  if (res === 'copied') {
                    setShareLinkMsg('¡Link copiado!');
                    setTimeout(() => setShareLinkMsg(null), 2200);
                  }
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-200 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 px-2 py-0.5 rounded-lg transition"
                title="Compartir link para agregarte"
              >
                <Share2 className="w-3 h-3" />
                <span>{shareLinkMsg || 'Compartir'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-200 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 px-2 py-0.5 rounded-lg transition"
                title="Mostrar código QR de amigo"
              >
                <QrCode className="w-3 h-3" />
                <span>QR</span>
              </button>
            </div>
          </div>
        </div>

        {/* Level & XP Bar + SpinCoins */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5 gap-2 flex-wrap">
            <span className="font-black text-amber-300 flex items-center gap-1.5 flex-wrap">
              <Sparkles className="w-3.5 h-3.5" /> Nivel {user.level}
              <span className="text-[11px] font-mono bg-amber-500/15 border border-amber-400/40 text-amber-200 px-2 py-0.5 rounded-full">
                🪙 {user.coins ?? 0}
              </span>
              <span className="text-[11px] font-mono bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 px-2 py-0.5 rounded-full">
                💎 {user.gems ?? 0}
              </span>
            </span>
            <span className="text-slate-400 font-mono text-[11px]">
              {xpInLevel} / 250 XP ({user.xp} total)
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${xpProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
            <Disc3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{user.gamesPlayed}</div>
            <div className="text-[11px] text-slate-400 mt-1">Partidas</div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">
              {user.gamesWon}{' '}
              <span className="text-[11px] font-semibold text-amber-300/80">({winRate}%)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Victorias</div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{user.currentStreak}</div>
            <div className="text-[11px] text-slate-400 mt-1">Racha Actual</div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{user.bestStreak}</div>
            <div className="text-[11px] text-slate-400 mt-1">Mejor Racha</div>
          </div>
        </div>
      </div>

      {/* 1v1 Duels Record Strip */}
      {duelStats && (duelStats.wins + duelStats.losses + duelStats.ties + duelStats.pending > 0) && (
        <div className="bg-gradient-to-r from-rose-950/45 via-slate-900 to-amber-950/45 border border-amber-500/30 rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <Swords className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-white">Récord en Duelos 1 vs 1</div>
              <div className="text-[11px] text-slate-400">
                {duelStats.pending > 0
                  ? `${duelStats.pending} ${duelStats.pending === 1 ? 'reto pendiente' : 'retos pendientes'}`
                  : 'Historial guardado por cuenta'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs font-black shrink-0">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300">{duelStats.wins}W</span>
            <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300">{duelStats.losses}L</span>
            {duelStats.ties > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300">{duelStats.ties}E</span>
            )}
          </div>
        </div>
      )}

      {/* Achievements / Equippable Titles Showcase */}
      <AchievementsShowcase
        user={user}
        onEquipTitle={handleEquipTitle}
        savingTitle={savingTitle}
      />

      {/* Saved Favorite Songs ("Mis Rolones Guardados") */}
      <FavoriteSongsCard />

      {/* Edit Profile Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-300">
          Personalizar Perfil
        </h2>

        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1">Nombre Visible</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={24}
            className="w-full bg-slate-950 border border-slate-800 focus:border-pink-500 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1.5">Avatares Clásicos</label>
          <div className="grid grid-cols-8 gap-1.5 bg-slate-950/70 p-2 rounded-2xl border border-slate-800">
            {USER_AVATARS.map((emo) => (
              <button
                key={emo}
                type="button"
                onClick={() => {
                  setAvatar(emo);
                  setAvatarEffect(null);
                }}
                className={`h-9 rounded-xl flex items-center justify-center text-lg transition ${
                  avatar === emo && !avatarEffect
                    ? 'bg-pink-500/30 border border-pink-400 scale-105'
                    : 'hover:bg-slate-800 border border-transparent'
                }`}
              >
                <AvatarVisual avatar={emo} svgSizeClass="w-6 h-6" />
              </button>
            ))}
          </div>
        </div>

        {/* Animated Cosmetic Avatars (earned with SpinCoins in Store) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-pink-300">Avatares Animados (Tienda 🪙)</label>
            <span className="text-[10px] text-slate-400">Efectos en vivo</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 bg-slate-950/70 p-2 rounded-2xl border border-slate-800">
            {ANIMATED_AVATAR_COSMETICS.map((item) => {
              const owned = (user.entitlements || []).includes(item.key);
              const isSelected = avatar === item.char && avatarEffect === item.effect;
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!owned}
                  onClick={() => {
                    if (!owned) return;
                    setAvatar(item.char);
                    setAvatarEffect(item.effect);
                  }}
                  title={owned ? item.name : `${item.name} — Canjéalo con SpinCoins en Tienda`}
                  className={`relative py-2 px-1 rounded-xl flex flex-col items-center gap-0.5 border transition ${
                    isSelected
                      ? 'bg-pink-500/30 border-pink-400 scale-[1.03]'
                      : owned
                        ? 'bg-slate-900/90 border-slate-700 hover:border-pink-400/60'
                        : 'bg-slate-950/50 border-slate-800/70 opacity-45 cursor-not-allowed'
                  }`}
                >
                  {item.isSvgPlus && (
                    <span className="absolute -top-1.5 right-1 px-1 rounded bg-gradient-to-r from-cyan-400 to-pink-500 text-[7px] font-black text-slate-950 leading-tight">
                      PLUS
                    </span>
                  )}
                  <AvatarVisual
                    avatar={item.char}
                    effect={item.effect}
                    disabled={!owned}
                    className="text-xl leading-none"
                    svgSizeClass="w-7 h-7"
                  />
                  <span className="text-[9px] font-bold text-slate-300 truncate max-w-full flex items-center gap-0.5">
                    {!owned && <Lock className="w-2.5 h-2.5 text-slate-500 shrink-0" />}
                    {item.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Lobby & TV Frames directly in Profile */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" /> Marco de Lobby y Smart TV
            </label>
            <span className="text-[10px] text-slate-400">Se guarda al instante</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {LOBBY_FRAMES.map((frame) => {
              const currentFrameId: LobbyFrameId = (user.equippedFrame as LobbyFrameId) || 'none';
              const isSelected = currentFrameId === frame.id;
              const ents = user.entitlements || [];
              const unlocked =
                frame.id === 'none' ||
                frame.id === 'alpha_neon' ||
                (!frame.coinCosmetic && (user.isAlphaFounder !== false || ents.includes('pass_all_access') || (frame.requiresKey ? ents.includes(frame.requiresKey) : true))) ||
                (frame.coinCosmetic && Boolean(frame.requiresKey && ents.includes(frame.requiresKey)));

              return (
                <button
                  key={frame.id}
                  type="button"
                  disabled={!unlocked || savingFrame}
                  onClick={() => handleSelectFrame(frame.id)}
                  className={`rounded-xl p-2 border text-left transition flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-pink-500/20 border-pink-400 ring-1 ring-pink-400/50'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                        : 'bg-slate-950/40 border-slate-800/60 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-white truncate">{frame.name}</span>
                    {isSelected ? (
                      <Check className="w-3 h-3 text-pink-400 shrink-0" />
                    ) : !unlocked ? (
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    ) : null}
                  </div>
                  {frame.badgeText ? (
                    <span className={`self-start text-[9px] font-black px-1.5 py-0.2 rounded-full ${frame.badgeClass}`}>
                      {frame.badgeText}
                    </span>
                  ) : (
                    <span className="text-[9px] text-slate-500">Estándar</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Vinyl Skin for Gameplay */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-cyan-300 flex items-center gap-1">
              <Disc3 className="w-3.5 h-3.5" /> Skin de Vinilo en Partida
            </label>
            <span className="text-[10px] text-slate-400">Se guarda al instante</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {VINYL_SKINS.map((skin) => {
              const currentVinylId: VinylSkinId = (user.equippedVinyl as VinylSkinId) || 'classic';
              const isSelected = currentVinylId === skin.id;
              const unlocked =
                skin.id === 'classic' ||
                Boolean(skin.requiresKey && (user.entitlements || []).includes(skin.requiresKey));

              return (
                <button
                  key={skin.id}
                  type="button"
                  disabled={!unlocked || savingVinyl}
                  onClick={() => handleSelectVinyl(skin.id)}
                  title={unlocked ? skin.name : `${skin.name} — Canjéalo en la Tienda 🪙`}
                  className={`rounded-xl p-2 border flex flex-col items-center gap-1.5 transition ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 ring-1 ring-cyan-400/50'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-800 hover:border-cyan-400/50'
                        : 'bg-slate-950/40 border-slate-800/60 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full border flex items-center justify-center ${skin.discOuterClass} ${
                      unlocked ? skin.extraDiscClass || '' : 'grayscale'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center ${skin.labelClass}`}>
                      <Music2 className="w-2.5 h-2.5" />
                    </div>
                  </div>
                  <span className="text-[9px] font-bold text-slate-200 truncate max-w-full flex items-center gap-0.5">
                    {!unlocked && <Lock className="w-2.5 h-2.5 text-slate-500 shrink-0" />}
                    {skin.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Shop Titles */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-purple-300 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" /> Títulos de Tienda (🪙)
            </label>
            <span className="text-[10px] text-slate-400">Toca para equipar/quitar</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SHOP_TITLES.map((t) => {
              const unlocked = (user.entitlements || []).includes(t.key);
              const isSelected = user.equippedTitle === t.label;
              return (
                <button
                  key={t.key}
                  type="button"
                  disabled={!unlocked || savingTitle}
                  onClick={() => handleEquipTitle(isSelected ? null : t.label)}
                  title={unlocked ? t.label : `${t.name} — Canjéalo en la Tienda 🪙`}
                  className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-black flex items-center gap-1 transition ${
                    isSelected
                      ? 'bg-purple-500/30 border-purple-400 text-white shadow'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-700 text-slate-200 hover:border-purple-400/60'
                        : 'bg-slate-950/40 border-slate-800/70 text-slate-500 opacity-50 cursor-not-allowed'
                  }`}
                >
                  {!unlocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                  <span>{t.label}</span>
                  {isSelected && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Animated Name Styles */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-pink-300 flex items-center gap-1">
              <Type className="w-3.5 h-3.5" /> Estilo de Nombre Animado (🪙)
            </label>
            <span className="text-[10px] text-slate-400">Se guarda al instante</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {NAME_STYLES.map((st) => {
              const currentId: NameStyleId = (user.equippedNameStyle as NameStyleId) || 'default';
              const isSelected = currentId === st.id;
              const unlocked =
                st.id === 'default' ||
                Boolean(st.requiresKey && (user.entitlements || []).includes(st.requiresKey));
              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={!unlocked || savingNameStyle}
                  onClick={() => handleSelectNameStyle(st.id)}
                  className={`rounded-xl px-2.5 py-2 border text-left transition flex items-center justify-between gap-1 ${
                    isSelected
                      ? 'bg-pink-500/20 border-pink-400 ring-1 ring-pink-400/50'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-800 hover:border-pink-400/50'
                        : 'bg-slate-950/40 border-slate-800/60 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <span className={`text-[11px] font-black truncate ${unlocked ? st.className : 'text-slate-500'}`}>
                    {st.name}
                  </span>
                  {isSelected ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : !unlocked ? (
                    <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Confetti Theme */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
              <PartyPopper className="w-3.5 h-3.5" /> Efecto de Confetti en Partida (🪙)
            </label>
            <span className="text-[10px] text-slate-400">Toca para equipar y probar</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {CONFETTI_STYLES.map((cf) => {
              const currentId: ConfettiStyleId = (user.equippedConfetti as ConfettiStyleId) || 'default';
              const isSelected = currentId === cf.id;
              const unlocked =
                cf.id === 'default' ||
                Boolean(cf.requiresKey && (user.entitlements || []).includes(cf.requiresKey));
              return (
                <button
                  key={cf.id}
                  type="button"
                  disabled={!unlocked || savingConfetti}
                  onClick={() => handleSelectConfetti(cf.id)}
                  className={`rounded-xl px-2.5 py-2 border text-left transition flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-800 hover:border-amber-400/50'
                        : 'bg-slate-950/40 border-slate-800/60 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-white truncate">
                      {cf.icon} {cf.name}
                    </span>
                    {isSelected ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : !unlocked ? (
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    {cf.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-2.5 h-2.5 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable SFX Sound Pack */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-cyan-300 flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5" /> Pack de Sonidos SFX (🪙)
            </label>
            <span className="text-[10px] text-slate-400">Toca para equipar y escuchar</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {SFX_PACKS.map((sfx) => {
              const currentId: SfxPackCosmeticId = (user.equippedSfxPack as SfxPackCosmeticId) || 'default';
              const isSelected = currentId === sfx.id;
              const unlocked =
                sfx.id === 'default' ||
                Boolean(sfx.requiresKey && (user.entitlements || []).includes(sfx.requiresKey));
              return (
                <button
                  key={sfx.id}
                  type="button"
                  disabled={!unlocked || savingSfx}
                  onClick={() => handleSelectSfx(sfx.id)}
                  className={`rounded-xl px-2.5 py-2 border text-left transition flex flex-col gap-0.5 ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 ring-1 ring-cyan-400/50'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-800 hover:border-cyan-400/50'
                        : 'bg-slate-950/40 border-slate-800/60 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-white truncate">
                      {sfx.icon} {sfx.name}
                    </span>
                    {isSelected ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : !unlocked ? (
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    ) : null}
                  </div>
                  <span className="text-[9px] text-slate-400 truncate">{sfx.tagline}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Timeline Card Skin */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Skin de Tarjetas del Timeline (🪙)
            </label>
            <span className="text-[10px] text-slate-400">Se guarda al instante</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {CARD_SKINS.map((cs) => {
              const currentId: CardSkinId = (user.equippedCardSkin as CardSkinId) || 'default';
              const isSelected = currentId === cs.id;
              const unlocked =
                cs.id === 'default' ||
                Boolean(cs.requiresKey && (user.entitlements || []).includes(cs.requiresKey));
              return (
                <button
                  key={cs.id}
                  type="button"
                  disabled={!unlocked || savingCardSkin}
                  onClick={() => handleSelectCardSkin(cs.id)}
                  className={`rounded-xl px-2.5 py-2 border text-left transition flex items-center justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                      : unlocked
                        ? 'bg-slate-950/80 border-slate-800 hover:border-amber-400/50'
                        : 'bg-slate-950/40 border-slate-800/60 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <span className="text-[11px] font-black text-white truncate">
                    {cs.icon} {cs.name}
                  </span>
                  {isSelected ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : !unlocked ? (
                    <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Guardando...' : 'Guardar Cambios'}
        </button>

        {savedMsg && <p className="text-center text-xs font-semibold text-emerald-400">{savedMsg}</p>}
      </div>

      {/* Privacy & Session Actions */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4 flex flex-col gap-2.5">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
          Cuenta, Seguridad y Privacidad
        </h2>

        {/* Private Admin Dashboard Button (Strictly visible ONLY to admin account) */}
        {user.isAdmin && (
          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600/30 to-indigo-600/30 hover:from-purple-600/45 hover:to-indigo-600/45 border border-purple-400/50 text-purple-100 font-black text-xs flex items-center justify-center gap-2 shadow-md transition active:scale-[0.98]"
          >
            <Shield className="w-4 h-4 text-purple-300" />
            Panel Admin (Usuarios, Alpha y Reportes)
          </button>
        )}

        {/* Accept Friend Requests Privacy Toggle */}
        <div className="w-full py-3 px-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              acceptFriendRequests ? 'bg-cyan-500/15 text-cyan-400' : 'bg-slate-800 text-slate-400'
            }`}>
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100">
                Aceptar solicitudes de amistad
              </div>
              <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                {acceptFriendRequests
                  ? 'Otros jugadores pueden buscarte y enviarte solicitudes.'
                  : 'Oculto en búsquedas; nadie puede enviarte nuevas solicitudes.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={acceptFriendRequests}
            aria-label="Aceptar solicitudes de amistad"
            disabled={savingPrivacy}
            onClick={handleToggleAcceptFriendRequests}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${
              acceptFriendRequests ? 'bg-gradient-to-r from-pink-500 to-cyan-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                acceptFriendRequests ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Sound FX & Haptics Toggle */}
        <div className="w-full py-3 px-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              !sfxMuted ? 'bg-pink-500/15 text-pink-400' : 'bg-slate-800 text-slate-400'
            }`}>
              {!sfxMuted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100">
                Efectos de sonido y vibración
              </div>
              <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                {!sfxMuted
                  ? 'Sonidos al acertar, fallar, ganar y vibración táctil.'
                  : 'Efectos silenciados (la música del juego sigue sonando).'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={!sfxMuted}
            aria-label="Efectos de sonido y vibración"
            onClick={() => setSfxMutedState(toggleSfxMuted())}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              !sfxMuted ? 'bg-gradient-to-r from-pink-500 to-purple-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                !sfxMuted ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Change Password Toggle & Form (only shown when user has a local password) */}
        {requiresPasswordForAccount ? (
          <button
            type="button"
            onClick={() => {
              setShowChangePwd((v) => !v);
              setPwdFeedback(null);
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <KeyRound className="w-4 h-4 text-amber-400" />
            {showChangePwd ? 'Ocultar Cambio de Contraseña' : 'Cambiar Contraseña'}
          </button>
        ) : (
          <div className="w-full py-2 px-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-slate-400 text-[11px] flex items-center justify-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Inicio de sesión gestionado con tu cuenta de Google</span>
          </div>
        )}

        {showChangePwd && (
          <form onSubmit={handleChangePassword} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 flex flex-col gap-2.5">
            <input
              type="password"
              required
              maxLength={72}
              autoComplete="current-password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              placeholder="Contraseña actual"
              className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="password"
                required
                maxLength={72}
                autoComplete="new-password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Nueva contraseña (mín. 6)"
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <input
                type="password"
                required
                maxLength={72}
                autoComplete="new-password"
                value={confirmNewPwd}
                onChange={(e) => setConfirmNewPwd(e.target.value)}
                placeholder="Confirmar nueva contraseña"
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            {pwdFeedback && (
              <p className={`text-xs font-semibold ${pwdFeedback.ok ? 'text-emerald-400' : 'text-rose-300'}`}>
                {pwdFeedback.text}
              </p>
            )}
            <button
              type="submit"
              disabled={changingPwd || currentPwd.length < 6 || newPwd.length < 6}
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs transition"
            >
              {changingPwd ? 'Actualizando...' : 'Guardar Nueva Contraseña'}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {onOpenPrivacyPolicy && (
            <button
              onClick={onOpenPrivacyPolicy}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Política de Privacidad
            </button>
          )}
          {onOpenTerms && (
            <button
              onClick={onOpenTerms}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
            >
              <FileText className="w-4 h-4 text-purple-400" />
              Términos de Uso
            </button>
          )}
        </div>

        <button
          onClick={logout}
          className="w-full py-2.5 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <LogOut className="w-4 h-4" />
          Cerrar Sesión
        </button>

        <button
          onClick={() => {
            setDeleteError(null);
            setDeletePassword('');
            setDeleteConfirmText('');
            setShowDeleteModal(true);
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <Trash2 className="w-4 h-4" />
          Eliminar mi cuenta permanentemente
        </button>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-slate-900 border-2 border-rose-500/50 rounded-3xl p-5 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-base font-black text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Eliminar Cuenta
              </h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-rose-950/40 border border-rose-500/30 rounded-2xl p-3.5 text-xs text-rose-200 space-y-1.5 leading-relaxed">
              <p className="font-bold">Esta acción es permanente y no se puede deshacer.</p>
              <p className="text-rose-200/80">
                Se borrarán definitivamente tu usuario (<strong>{user.friendTag}</strong>), correo, nivel, XP, rachas, amigos y todas tus sesiones activas.
              </p>
            </div>

            <form onSubmit={handleConfirmDeleteAccount} className="flex flex-col gap-3">
              {requiresPasswordForAccount ? (
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Ingresa tu contraseña actual para confirmar
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={72}
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Escribe <span className="text-rose-400 font-mono">ELIMINAR</span> para confirmar
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="ELIMINAR"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono uppercase outline-none"
                  />
                </div>
              )}

              {deleteError && (
                <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-xl px-3 py-2">
                  {deleteError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    deleting ||
                    (requiresPasswordForAccount
                      ? deletePassword.length < 6
                      : deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR')
                  }
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleting ? 'Eliminando...' : 'Sí, eliminar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Admin Private Dashboard Modal */}
      {user.isAdmin && (
        <AdminDashboardModal
          isOpen={showAdminModal}
          onClose={() => setShowAdminModal(false)}
        />
      )}

      {/* Share Friend QR Modal */}
      <ShareFriendCardModal
        user={user}
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />
    </MobileContainer>
  );
};

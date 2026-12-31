import React, { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { Search, UserPlus, Check, X, Copy, Users, Gamepad2, Trash2, RefreshCw, LogIn, Clock, Ban, ShieldOff, Trophy, Flame, Share2, QrCode, Globe, Gift, Bell } from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { ShareFriendCardModal, shareFriendInviteLink } from '../components/ShareFriendCardModal';
import { AvatarVisual } from '../components/AvatarVisual';
import { useAuth } from '../context/AuthContext';
import { getLobbyFrame, getNameStyleClass } from '../lib/lobbyFrames';
import { shareReferralInvite } from '../lib/referral';
import { getWebNotificationPermission, requestWebNotificationPermission } from '../lib/pushNotifications';
import { FriendProfile, SearchUserResult, PresenceStatus, UserProfile } from '../types';

interface GlobalLeaderEntry extends UserProfile {
  rank: number;
  presence: PresenceStatus;
  isMe: boolean;
}

interface FriendsScreenProps {
  socket: Socket | null;
  initialAddFriendTag?: string;
  onClearInitialAddFriend?: () => void;
  onJoinFriendRoom: (roomCode: string) => void;
  onCreatePartyRoom?: (inviteFriendIds?: number[]) => void;
  onIncomingCountChange?: (count: number) => void;
}

function formatLastSeen(iso?: string | null): string {
  if (!iso) return 'Desconectado';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Hace un momento';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Hace un momento';
  if (mins < 60) return `Últ. vez hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Últ. vez hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Últ. vez hace ${days} d`;
  return 'Hace más de 1 mes';
}

export const FriendsScreen: React.FC<FriendsScreenProps> = ({
  socket,
  initialAddFriendTag,
  onClearInitialAddFriend,
  onJoinFriendRoom,
  onCreatePartyRoom,
  onIncomingCountChange,
}) => {
  const { user, isAuthenticated, authFetch, updateProfile, exitGuestToAuth } = useAuth();
  const [togglingRequests, setTogglingRequests] = useState(false);
  const [rankingTab, setRankingTab] = useState<'global' | 'friends'>('global');
  const [rankingSort, setRankingSort] = useState<'xp' | 'wins'>('xp');
  const [globalLeaders, setGlobalLeaders] = useState<GlobalLeaderEntry[]>([]);
  const [myGlobalRank, setMyGlobalRank] = useState<number | null>(null);
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [incoming, setIncoming] = useState<FriendProfile[]>([]);
  const [outgoing, setOutgoing] = useState<FriendProfile[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>([]);
  const [showBlocked, setShowBlocked] = useState(false);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState(() => initialAddFriendTag || '');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [copiedTag, setCopiedTag] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedInviteIds, setSelectedInviteIds] = useState<number[]>([]);
  const [webNotifPerm, setWebNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getWebNotificationPermission()
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const toggleInviteFriend = (friendId: number) => {
    setSelectedInviteIds((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  const onlineFriends = friends.filter((f) => f.presence === 'online');
  const allOnlineSelected =
    onlineFriends.length > 0 && onlineFriends.every((f) => selectedInviteIds.includes(f.id));

  const toggleSelectAllOnline = () => {
    if (allOnlineSelected) {
      setSelectedInviteIds([]);
    } else {
      setSelectedInviteIds(onlineFriends.map((f) => f.id));
    }
  };

  useEffect(() => {
    if (initialAddFriendTag && isAuthenticated) {
      setQuery(initialAddFriendTag);
    }
  }, [initialAddFriendTag, isAuthenticated]);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const loadFriends = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [res, blockedRes, globalRes] = await Promise.all([
        authFetch('/api/social/friends'),
        authFetch('/api/social/blocked'),
        authFetch('/api/social/leaderboard/global'),
      ]);
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setFriends(data.friends || []);
        setIncoming(data.incoming || []);
        setOutgoing(data.outgoing || []);
        onIncomingCountChange?.((data.incoming || []).length);
      } else {
        showFeedback('err', data?.error || 'No se pudo cargar tu lista de amigos.');
      }
      const bData = await blockedRes.json().catch(() => null);
      if (bData?.success) {
        setBlockedUsers(bData.blocked || []);
      }
      const gData = await globalRes.json().catch(() => null);
      if (gData?.success && Array.isArray(gData.leaders)) {
        setGlobalLeaders(gData.leaders);
        setMyGlobalRank(typeof gData.myRank === 'number' ? gData.myRank : null);
      }
    } catch {
      // ignore network hiccup
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch, onIncomingCountChange]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  // Real-time presence & friend request updates
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    const onStatusChanged = (payload: { userId: number; status: PresenceStatus; roomCode?: string }) => {
      setFriends((prev) => {
        const next = prev.map((f) =>
          f.id === payload.userId
            ? { ...f, presence: payload.status, roomCode: payload.roomCode || null }
            : f
        );
        const rank = (s: PresenceStatus) => (s === 'online' ? 0 : s === 'in_game' ? 1 : 2);
        return [...next].sort((a, b) => rank(a.presence) - rank(b.presence) || a.displayName.localeCompare(b.displayName));
      });
    };

    const onRefreshNeeded = () => {
      loadFriends();
    };

    socket.on('friend_status_changed', onStatusChanged);
    socket.on('friend_request_received', onRefreshNeeded);
    socket.on('friend_request_accepted', onRefreshNeeded);

    return () => {
      socket.off('friend_status_changed', onStatusChanged);
      socket.off('friend_request_received', onRefreshNeeded);
      socket.off('friend_request_accepted', onRefreshNeeded);
    };
  }, [socket, isAuthenticated, loadFriends]);

  // Debounced player search
  useEffect(() => {
    if (!isAuthenticated) return;
    const clean = query.trim();
    if (clean.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await authFetch(`/api/social/search?q=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (data?.success) {
          setSearchResults(data.results || []);
        }
      } catch {
        // ignore
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, isAuthenticated, authFetch]);

  const handleSendRequest = async (targetUserId: number) => {
    try {
      const res = await authFetch('/api/social/friends/request', {
        method: 'POST',
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      if (data?.success) {
        showFeedback('ok', data.message || 'Solicitud enviada');
        setSearchResults((prev) =>
          prev.map((u) =>
            u.id === targetUserId
              ? { ...u, relationship: data.status === 'accepted' ? 'friend' : 'outgoing_pending' }
              : u
          )
        );
        loadFriends();
      } else {
        showFeedback('err', data?.error || 'No se pudo enviar');
      }
    } catch {
      showFeedback('err', 'Error de red');
    }
  };

  const handleRespond = async (friendshipId: number, action: 'accept' | 'decline') => {
    try {
      const res = await authFetch('/api/social/friends/respond', {
        method: 'POST',
        body: JSON.stringify({ friendshipId, action }),
      });
      const data = await res.json();
      if (data?.success) {
        showFeedback('ok', action === 'accept' ? '¡Nuevo amigo agregado!' : 'Solicitud rechazada');
        loadFriends();
      }
    } catch {
      showFeedback('err', 'Error al responder');
    }
  };

  const handleRemoveFriend = async (friendId: number, name: string) => {
    try {
      const res = await authFetch(`/api/social/friends/${friendId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data?.success) {
        showFeedback('ok', `${name} eliminado de tus amigos`);
        loadFriends();
      }
    } catch {
      showFeedback('err', 'No se pudo eliminar');
    }
  };

  const handleBlockUser = async (targetUserId: number, name: string) => {
    try {
      const res = await authFetch('/api/social/block', {
        method: 'POST',
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      if (data?.success) {
        showFeedback('ok', `${name} ha sido bloqueado.`);
        loadFriends();
      } else {
        showFeedback('err', data?.error || 'No se pudo bloquear');
      }
    } catch {
      showFeedback('err', 'Error de red');
    }
  };

  const handleUnblockUser = async (targetUserId: number, name: string) => {
    try {
      const res = await authFetch(`/api/social/block/${targetUserId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data?.success) {
        showFeedback('ok', `${name} desbloqueado.`);
        loadFriends();
      }
    } catch {
      showFeedback('err', 'No se pudo desbloquear');
    }
  };

  const handleCopyTag = async () => {
    if (!user?.friendTag) return;
    try {
      await navigator.clipboard.writeText(user.friendTag);
      setCopiedTag(true);
      setTimeout(() => setCopiedTag(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const acceptFriendRequests = user?.acceptFriendRequests !== false;

  const handleToggleAcceptRequests = async () => {
    if (togglingRequests || !user) return;
    setTogglingRequests(true);
    const nextVal = !acceptFriendRequests;
    const res = await updateProfile({ acceptFriendRequests: nextVal });
    setTogglingRequests(false);
    if (res.success) {
      showFeedback(
        'ok',
        nextVal
          ? 'Solicitudes de amistad activadas.'
          : 'Solicitudes desactivadas. Ya nadie podrá agregarte.'
      );
    } else {
      showFeedback('err', res.error || 'No se pudo actualizar la privacidad.');
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <MobileContainer variant="hub" className="px-5 pt-8 pb-28 justify-center items-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-pink-500/15 border border-pink-500/30 flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-pink-400" />
        </div>
        <h2 className="text-xl font-black text-white">Agrega a tus Amigos</h2>
        <p className="text-xs text-slate-400 mt-2 max-w-[260px]">
          Inicia sesión o crea tu cuenta gratis para tener tu Tag único, ver quién está conectado e invitar a partidas con 1 toque.
        </p>
        <button
          onClick={exitGuestToAuth}
          className="mt-6 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold px-6 py-3 rounded-2xl text-sm flex items-center gap-2 shadow-lg glow-pink"
        >
          <LogIn className="w-4 h-4" />
          Iniciar Sesión / Registrarme
        </button>
      </MobileContainer>
    );
  }

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-28 gap-4">
      {/* Header + My Friend Tag */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            Amigos
          </h1>
          <p className="text-[11px] text-slate-400">
            {friends.filter((f) => f.presence !== 'offline').length} conectados • {friends.length} en total
          </p>
        </div>

        <button
          onClick={loadFriends}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white active:scale-95 transition"
          title="Actualizar"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
        </button>
      </div>

      {/* Main Responsive Desktop 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 flex flex-col gap-4">
      {/* Shareable Friend Tag Card with 1-Tap Link, QR & Copy */}
      <div className="w-full bg-gradient-to-r from-slate-900 via-purple-950/40 to-slate-900 border border-purple-500/30 rounded-2xl p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarVisual
              avatar={user.avatar}
              effect={user.avatarEffect}
              className="text-2xl shrink-0"
              svgSizeClass="w-8 h-8"
            />
            <div className="text-left min-w-0">
              <span className="text-[10px] uppercase tracking-widest text-purple-300/80 font-bold block">
                Tu Tag de Amigo
              </span>
              <span className={`font-mono font-black text-sm truncate block ${getNameStyleClass(user.equippedNameStyle)}`}>
                {user.friendTag}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyTag}
            className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 flex items-center gap-1 shrink-0 transition active:scale-95"
          >
            {copiedTag ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedTag ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await shareFriendInviteLink(user);
              if (res === 'copied') showFeedback('ok', '¡Link de amistad copiado para WhatsApp!');
            }}
            className="py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 hover:from-emerald-500/35 hover:to-cyan-500/35 border border-emerald-400/45 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Compartir Link</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-cyan-500/35 text-cyan-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <QrCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>Mi Código QR</span>
          </button>
        </div>

        {/* Invite & Earn +250 SpinCoins Referral Strip */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-amber-200 truncate">
                Invita amigos: +250 🪙 para ambos
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {(user.referralsCount ?? 0) > 0
                  ? `${user.referralsCount} ${user.referralsCount === 1 ? 'amigo invitado' : 'amigos invitados'} (+${(user.referralsCount || 0) * 250} 🪙)`
                  : 'Se agregan como amigos y reciben 250 SpinCoins'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const res = await shareReferralInvite(user);
              if (res === 'copied') showFeedback('ok', '¡Link de referido (+250 🪙) copiado!');
            }}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-[11px] shadow active:scale-95 transition"
          >
            Invitar +250 🪙
          </button>
        </div>
      </div>

      {/* Deep-Link Incoming Friend Banner (?addFriend=...) */}
      {initialAddFriendTag && (
        <div className="bg-cyan-950/60 border border-cyan-400/50 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-cyan-100">
          <span>
            👋 Buscando a <strong className="font-mono">{initialAddFriendTag}</strong> para agregarlo en 1 toque...
          </span>
          {onClearInitialAddFriend && (
            <button
              type="button"
              onClick={() => {
                onClearInitialAddFriend();
                setQuery('');
              }}
              className="text-cyan-300 hover:text-white p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <ShareFriendCardModal
        user={user}
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />

      {/* Web Browser Notification Prompt (only shown on Web when permission not yet granted/denied) */}
      {webNotifPerm === 'default' && (
        <div className="w-full bg-cyan-950/50 border border-cyan-500/40 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="text-[11px] text-cyan-100 leading-tight">
              <strong className="block">Activa alertas de invitación</strong>
              <span className="text-slate-400">Te avisaremos aunque estés en otra pestaña</span>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const p = await requestWebNotificationPermission();
              setWebNotifPerm(p);
              if (p === 'granted') showFeedback('ok', '🔔 ¡Notificaciones activadas en este navegador!');
            }}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[11px] active:scale-95 transition"
          >
            Activar
          </button>
        </div>
      )}

      {/* Quick Friend-Request Privacy Switch */}
      <div className="w-full bg-slate-900/80 border border-slate-800 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-200">
            Aceptar solicitudes de amistad
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            {acceptFriendRequests
              ? 'Visible en búsquedas para recibir solicitudes'
              : 'Privado — nadie puede buscarte ni agregarte'}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={acceptFriendRequests}
          aria-label="Aceptar solicitudes de amistad"
          disabled={togglingRequests}
          onClick={handleToggleAcceptRequests}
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

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={40}
          placeholder="Buscar por usuario o Tag#1234..."
          className="w-full bg-slate-900/90 border border-slate-800 focus:border-cyan-500 rounded-2xl pl-10 pr-9 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Search Results */}
      {query.trim().length >= 2 && (
        <div className="bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-3 flex flex-col gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center justify-between">
            <span>Resultados de búsqueda</span>
            {searching && <span className="text-slate-400 font-normal">Buscando...</span>}
          </div>
          {!searching && searchResults.length === 0 ? (
            <p className="text-xs text-slate-400 py-2 text-center">No se encontraron jugadores con "{query}".</p>
          ) : (
            searchResults.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between bg-slate-950/70 rounded-xl px-3 py-2 border border-slate-800/80"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarVisual avatar={u.avatar} effect={u.avatarEffect} svgSizeClass="w-7 h-7" />
                  <div className="truncate">
                    <div className="text-xs font-bold text-white truncate">{u.displayName}</div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {u.friendTag} • Nv.{u.level}
                    </div>
                  </div>
                </div>

                {u.relationship === 'friend' ? (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Amigos ✓
                  </span>
                ) : u.relationship === 'outgoing_pending' ? (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Enviada
                  </span>
                ) : (
                  <button
                    onClick={() => handleSendRequest(u.id)}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 active:scale-95 transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Agregar
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Incoming Friend Requests */}
      {incoming.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-pink-400 flex items-center gap-1.5">
            Solicitudes Recibidas
            <span className="bg-pink-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
              {incoming.length}
            </span>
          </h2>
          {incoming.map((req) => (
            <div
              key={req.friendshipId}
              className="bg-slate-900 border border-pink-500/30 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarVisual avatar={req.avatar} effect={req.avatarEffect} svgSizeClass="w-8 h-8" />
                <div className="truncate">
                  <div className="text-sm font-bold text-white truncate">{req.displayName}</div>
                  <div className="text-[10px] font-mono text-slate-400 truncate">{req.friendTag}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => handleRespond(req.friendshipId, 'accept')}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white p-2 rounded-xl transition active:scale-95"
                  title="Aceptar"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleRespond(req.friendshipId, 'decline')}
                  className="bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white p-2 rounded-xl transition active:scale-95"
                  title="Rechazar"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleBlockUser(req.id, req.displayName)}
                  className="bg-slate-800 hover:bg-rose-900/70 text-slate-400 hover:text-rose-300 p-2 rounded-xl transition active:scale-95"
                  title="Bloquear usuario"
                >
                  <Ban className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Friends List */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Tu Lista de Amigos ({friends.length})
          </h2>
          {onlineFriends.length >= 2 && onCreatePartyRoom && (
            <button
              type="button"
              onClick={toggleSelectAllOnline}
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition active:scale-95 ${
                allOnlineSelected
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-pink-500/15 border-pink-500/40 text-pink-200 hover:bg-pink-500/25'
              }`}
            >
              {allOnlineSelected
                ? '✓ Todos seleccionados'
                : `Seleccionar todos (${onlineFriends.length})`}
            </button>
          )}
        </div>

        {friends.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 text-center">
            <p className="text-sm font-bold text-slate-300">Aún no tienes amigos agregados</p>
            <p className="text-xs text-slate-500 mt-1">
              Usa el buscador de arriba o comparte tu tag <span className="text-purple-300 font-mono">{user.friendTag}</span>.
            </p>
          </div>
        ) : (
          friends.map((friend) => {
            const isOnline = friend.presence === 'online';
            const isInGame = friend.presence === 'in_game';
            const friendFrame = getLobbyFrame(friend.equippedFrame);
            return (
              <div
                key={friend.id}
                className={`border rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2 ${friendFrame.cardClass}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div className={`w-11 h-11 rounded-2xl bg-slate-950 border-2 flex items-center justify-center text-2xl ${friendFrame.avatarRingClass}`}>
                      <AvatarVisual avatar={friend.avatar} effect={friend.avatarEffect} svgSizeClass="w-8 h-8" />
                    </div>
                    <span
                      className={`w-3 h-3 rounded-full border-2 border-slate-900 absolute -bottom-0.5 -right-0.5 ${
                        isOnline ? 'bg-emerald-400' : isInGame ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                      <span className={getNameStyleClass(friend.equippedNameStyle)}>{friend.displayName}</span>
                      <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-md">
                        Nv.{friend.level}
                      </span>
                      {friendFrame.badgeText && (
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${friendFrame.badgeClass}`}>
                          {friendFrame.badgeText}
                        </span>
                      )}
                      {friend.equippedTitle && (
                        <span className="text-[9px] font-bold text-purple-200 bg-purple-500/20 border border-purple-400/40 px-1.5 py-0.5 rounded-full">
                          {friend.equippedTitle}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] flex items-center gap-1.5 mt-0.5">
                      {isInGame ? (
                        <span className="text-cyan-300 font-semibold">
                          🎮 En sala {friend.roomCode || ''}
                        </span>
                      ) : isOnline ? (
                        <span className="text-emerald-400 font-semibold">● En línea</span>
                      ) : (
                        <span className="text-slate-500">{formatLastSeen(friend.lastConnection)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isInGame && friend.roomCode ? (
                    <button
                      onClick={() => onJoinFriendRoom(friend.roomCode!)}
                      className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shadow active:scale-95 transition"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      Unirse
                    </button>
                  ) : isOnline && onCreatePartyRoom ? (
                    <button
                      type="button"
                      onClick={() => toggleInviteFriend(friend.id)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shadow active:scale-95 transition ${
                        selectedInviteIds.includes(friend.id)
                          ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                          : 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white'
                      }`}
                      title="Seleccionar para invitar a una Sala Live Party"
                    >
                      {selectedInviteIds.includes(friend.id) ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          En grupo
                        </>
                      ) : (
                        <>
                          <Gamepad2 className="w-3.5 h-3.5" />
                          Invitar
                        </>
                      )}
                    </button>
                  ) : null}
                  <button
                    onClick={() => handleRemoveFriend(friend.id, friend.displayName)}
                    className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                    title="Eliminar amigo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleBlockUser(friend.id, friend.displayName)}
                    className="p-2 rounded-xl text-slate-500 hover:text-amber-400 hover:bg-amber-500/10 transition"
                    title="Bloquear usuario"
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
      </div>

      {/* Right Column on PC: Global Top 20 + Friends Ranking Leaderboard */}
      <div className="lg:col-span-5 lg:sticky lg:top-4 flex flex-col gap-4">
      {/* Global Top 20 + Friends Ranking Leaderboard */}
      <section className="bg-slate-900/80 border border-amber-500/25 rounded-3xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              {rankingTab === 'global' ? (
                <Globe className="w-4 h-4 text-cyan-400" />
              ) : (
                <Trophy className="w-4 h-4 text-amber-400" />
              )}
              {rankingTab === 'global' ? 'Top 20 Global' : 'Ranking de Amigos'}
            </h2>
            {rankingTab === 'global' && myGlobalRank && (
              <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                Tu puesto: #{myGlobalRank}
              </span>
            )}
          </div>

          <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setRankingTab('global')}
              className={`px-2.5 py-1 rounded-lg transition ${
                rankingTab === 'global' ? 'bg-cyan-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
              }`}
            >
              🌍 Global
            </button>
            <button
              type="button"
              onClick={() => setRankingTab('friends')}
              className={`px-2.5 py-1 rounded-lg transition ${
                rankingTab === 'friends' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
              }`}
            >
              👥 Amigos
            </button>
          </div>
        </div>

        {rankingTab === 'friends' && (
          <div className="flex justify-end">
            <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setRankingSort('xp')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  rankingSort === 'xp' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                XP / Nivel
              </button>
              <button
                type="button"
                onClick={() => setRankingSort('wins')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  rankingSort === 'wins' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Victorias
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          {rankingTab === 'global' ? (
            globalLeaders.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">Cargando Top 20 Global...</p>
            ) : (
              globalLeaders.map((entry) => {
                const medal =
                  entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`;
                const entryFrame = getLobbyFrame(entry.equippedFrame);
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                      entry.isMe
                        ? 'bg-purple-500/20 border-purple-400/60 shadow'
                        : entry.rank <= 3
                          ? entryFrame.cardClass
                          : 'bg-slate-950/70 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-black text-sm shrink-0">{medal}</span>
                      <AvatarVisual
                        avatar={entry.avatar}
                        effect={entry.avatarEffect}
                        className="text-lg shrink-0"
                        svgSizeClass="w-7 h-7"
                      />
                      <div className="min-w-0">
                        <div className="font-bold truncate flex items-center gap-1.5 flex-wrap">
                          <span className={`truncate ${getNameStyleClass(entry.equippedNameStyle)}`}>
                            {entry.displayName}
                          </span>
                          {entry.isMe && (
                            <span className="text-[9px] font-black uppercase bg-purple-500/30 text-purple-200 px-1.5 py-0.5 rounded">
                              Tú
                            </span>
                          )}
                          {entryFrame.badgeText && (
                            <span className={`text-[8px] font-black px-1.5 py-0.2 rounded-full ${entryFrame.badgeClass}`}>
                              {entryFrame.badgeText}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2">
                          <span>Nv.{entry.level}</span>
                          {entry.equippedTitle && (
                            <span className="text-purple-300/90 truncate max-w-[130px]">{entry.equippedTitle}</span>
                          )}
                          {entry.bestStreak > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-orange-300/90">
                              <Flame className="w-2.5 h-2.5" /> {entry.bestStreak}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono">
                      <div className="font-black text-amber-300">{entry.xp} XP</div>
                      <div className="text-[10px] text-slate-400">{entry.gamesWon} 🏆</div>
                    </div>
                  </div>
                );
              })
            )
          ) : (
            [
              { ...user, isMe: true },
              ...friends.map((f) => ({ ...f, isMe: false })),
            ]
              .sort((a, b) =>
                rankingSort === 'xp'
                  ? b.xp - a.xp || b.gamesWon - a.gamesWon
                  : b.gamesWon - a.gamesWon || b.xp - a.xp
              )
              .slice(0, 10)
              .map((entry, idx) => {
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                      entry.isMe
                        ? 'bg-purple-500/15 border-purple-400/40'
                        : 'bg-slate-950/70 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-black text-sm shrink-0">{medal}</span>
                      <AvatarVisual
                        avatar={entry.avatar}
                        effect={entry.avatarEffect}
                        className="text-lg shrink-0"
                        svgSizeClass="w-7 h-7"
                      />
                      <div className="min-w-0">
                        <div className="font-bold truncate flex items-center gap-1.5">
                          <span className={`truncate ${getNameStyleClass(entry.equippedNameStyle)}`}>
                            {entry.displayName}
                          </span>
                          {entry.isMe && (
                            <span className="text-[9px] font-black uppercase bg-purple-500/30 text-purple-200 px-1.5 py-0.5 rounded">
                              Tú
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2">
                          <span>Nv.{entry.level}</span>
                          {entry.bestStreak > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-orange-300/90">
                              <Flame className="w-2.5 h-2.5" /> {entry.bestStreak}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono">
                      <div className="font-black text-amber-300">
                        {rankingSort === 'xp' ? `${entry.xp} XP` : `${entry.gamesWon} 🏆`}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {rankingSort === 'xp' ? `${entry.gamesWon} vic.` : `${entry.xp} XP`}
                      </div>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </section>
      </div>
      </div>

      {/* Outgoing Requests */}
      {outgoing.length > 0 && (
        <section className="flex flex-col gap-1.5 pt-1">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Solicitudes Pendientes ({outgoing.length})
          </h2>
          {outgoing.map((req) => (
            <div
              key={req.friendshipId}
              className="bg-slate-900/50 border border-slate-800/70 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <AvatarVisual avatar={req.avatar} effect={req.avatarEffect} svgSizeClass="w-5 h-5" />
                <span className="text-slate-300 font-semibold">{req.displayName}</span>
                <span className="text-slate-500 font-mono text-[10px]">{req.friendTag}</span>
              </div>
              <button
                onClick={() => handleRemoveFriend(req.id, req.displayName)}
                className="text-[10px] text-slate-400 hover:text-rose-400 font-semibold"
              >
                Cancelar
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Blocked Users Management */}
      {blockedUsers.length > 0 && (
        <section className="flex flex-col gap-2 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setShowBlocked((v) => !v)}
            className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200"
          >
            <span className="flex items-center gap-1.5">
              <ShieldOff className="w-3.5 h-3.5 text-amber-400" />
              Usuarios Bloqueados ({blockedUsers.length})
            </span>
            <span>{showBlocked ? 'Ocultar' : 'Mostrar'}</span>
          </button>

          {showBlocked &&
            blockedUsers.map((b) => (
              <div
                key={b.id}
                className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span>{b.avatar}</span>
                  <span className="text-slate-300 font-semibold truncate">{b.displayName}</span>
                  <span className="text-slate-500 font-mono text-[10px] truncate">{b.friendTag}</span>
                </div>
                <button
                  onClick={() => handleUnblockUser(b.id, b.displayName)}
                  className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 shrink-0"
                >
                  Desbloquear
                </button>
              </div>
            ))}
        </section>
      )}

      {/* Floating Multi-Friend Party Invite Action Bar */}
      {selectedInviteIds.length > 0 && onCreatePartyRoom && (
        <div className="fixed bottom-[78px] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[460px]">
          <div className="bg-slate-900/95 backdrop-blur-md border border-pink-500/60 rounded-2xl p-2.5 shadow-2xl shadow-pink-950/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex -space-x-1.5 shrink-0">
                {friends
                  .filter((f) => selectedInviteIds.includes(f.id))
                  .slice(0, 4)
                  .map((f) => (
                    <div
                      key={f.id}
                      className="w-7 h-7 rounded-full bg-slate-950 border border-pink-400/60 flex items-center justify-center text-sm"
                    >
                      <AvatarVisual avatar={f.avatar} effect={f.avatarEffect} svgSizeClass="w-5 h-5" />
                    </div>
                  ))}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-white truncate">
                  {selectedInviteIds.length}{' '}
                  {selectedInviteIds.length === 1 ? 'amigo seleccionado' : 'amigos seleccionados'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Les llegará invitación automática al crear sala
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedInviteIds([])}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                title="Limpiar selección"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const ids = [...selectedInviteIds];
                  setSelectedInviteIds([]);
                  onCreatePartyRoom(ids);
                }}
                className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-lg active:scale-95 transition"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Crear Sala ({selectedInviteIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </MobileContainer>
  );
};

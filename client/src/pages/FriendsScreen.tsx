import React, { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { Search, UserPlus, Check, X, Copy, Users, Gamepad2, Trash2, RefreshCw, LogIn, Clock, Ban, ShieldOff } from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { useAuth } from '../context/AuthContext';
import { FriendProfile, SearchUserResult, PresenceStatus, UserProfile } from '../types';

interface FriendsScreenProps {
  socket: Socket | null;
  onJoinFriendRoom: (roomCode: string) => void;
  onIncomingCountChange?: (count: number) => void;
}

export const FriendsScreen: React.FC<FriendsScreenProps> = ({
  socket,
  onJoinFriendRoom,
  onIncomingCountChange,
}) => {
  const { user, isAuthenticated, authFetch, exitGuestToAuth } = useAuth();
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [incoming, setIncoming] = useState<FriendProfile[]>([]);
  const [outgoing, setOutgoing] = useState<FriendProfile[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>([]);
  const [showBlocked, setShowBlocked] = useState(false);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [copiedTag, setCopiedTag] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const loadFriends = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [res, blockedRes] = await Promise.all([
        authFetch('/api/social/friends'),
        authFetch('/api/social/blocked'),
      ]);
      const data = await res.json();
      if (data?.success) {
        setFriends(data.friends || []);
        setIncoming(data.incoming || []);
        setOutgoing(data.outgoing || []);
        onIncomingCountChange?.((data.incoming || []).length);
      }
      const bData = await blockedRes.json().catch(() => null);
      if (bData?.success) {
        setBlockedUsers(bData.blocked || []);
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

      {/* Shareable Friend Tag Pill */}
      <button
        onClick={handleCopyTag}
        className="w-full bg-gradient-to-r from-slate-900 via-purple-950/40 to-slate-900 border border-purple-500/30 rounded-2xl px-4 py-3 flex items-center justify-between active:scale-[0.99] transition"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">{user.avatar}</span>
          <div className="text-left">
            <span className="text-[10px] uppercase tracking-widest text-purple-300/80 font-bold block">
              Tu Tag de Amigo
            </span>
            <span className="font-mono font-black text-sm text-white">{user.friendTag}</span>
          </div>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-200 flex items-center gap-1">
          {copiedTag ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedTag ? 'Copiado' : 'Copiar'}
        </span>
      </button>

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
                  <span className="text-xl">{u.avatar}</span>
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
                <span className="text-2xl">{req.avatar}</span>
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
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
          Tu Lista de Amigos ({friends.length})
        </h2>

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
            return (
              <div
                key={friend.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div className="w-11 h-11 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-2xl">
                      {friend.avatar}
                    </div>
                    <span
                      className={`w-3 h-3 rounded-full border-2 border-slate-900 absolute -bottom-0.5 -right-0.5 ${
                        isOnline ? 'bg-emerald-400' : isInGame ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                      <span>{friend.displayName}</span>
                      <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-md">
                        Nv.{friend.level}
                      </span>
                    </div>
                    <div className="text-[11px] flex items-center gap-1.5 mt-0.5">
                      {isInGame ? (
                        <span className="text-cyan-300 font-semibold">
                          🎮 En sala {friend.roomCode || ''}
                        </span>
                      ) : isOnline ? (
                        <span className="text-emerald-400 font-semibold">● En línea</span>
                      ) : (
                        <span className="text-slate-500">Desconectado</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isInGame && friend.roomCode && (
                    <button
                      onClick={() => onJoinFriendRoom(friend.roomCode!)}
                      className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shadow active:scale-95 transition"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      Unirse
                    </button>
                  )}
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
                <span>{req.avatar}</span>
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
    </MobileContainer>
  );
};

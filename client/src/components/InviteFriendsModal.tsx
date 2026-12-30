import React, { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { X, Send, Check, Users, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AvatarVisual } from './AvatarVisual';
import { getNameStyleClass } from '../lib/lobbyFrames';
import { FriendProfile } from '../types';

interface InviteFriendsModalProps {
  isOpen: boolean;
  roomCode: string;
  socket: Socket | null;
  initialInvitedIds?: number[];
  onClose: () => void;
}

export const InviteFriendsModal: React.FC<InviteFriendsModalProps> = ({
  isOpen,
  roomCode,
  socket,
  initialInvitedIds = [],
  onClose,
}) => {
  const { isAuthenticated, authFetch } = useAuth();
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [invitedIds, setInvitedIds] = useState<Record<number, boolean>>({});
  const [sendingAll, setSendingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialInvitedIds.length > 0) {
      setInvitedIds((prev) => {
        const next = { ...prev };
        for (const id of initialInvitedIds) {
          next[id] = true;
        }
        return next;
      });
    }
  }, [initialInvitedIds]);

  const loadFriends = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/social/friends');
      const data = await res.json();
      if (data?.success) {
        setFriends(data.friends || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      loadFriends();
    }
  }, [isOpen, loadFriends]);

  if (!isOpen) return null;

  const normalizedCode = roomCode.trim().toUpperCase();
  const isFriendInThisRoom = (f: FriendProfile) =>
    f.presence === 'in_game' && Boolean(f.roomCode) && f.roomCode!.trim().toUpperCase() === normalizedCode;

  const invitableOnlineFriends = friends.filter(
    (f) => f.presence === 'online' && !invitedIds[f.id] && !isFriendInThisRoom(f)
  );

  const handleInvite = (friendId: number) => {
    if (!socket || invitedIds[friendId]) return;
    setErrorMsg(null);
    socket.emit('send_match_invite', { roomCode: normalizedCode, receiverId: friendId }, (res: any) => {
      if (res?.success) {
        setInvitedIds((prev) => ({ ...prev, [friendId]: true }));
      } else {
        setErrorMsg(res?.error || 'No se pudo enviar la invitación.');
      }
    });
  };

  const handleInviteAllOnline = () => {
    if (!socket || sendingAll || invitableOnlineFriends.length === 0) return;
    setErrorMsg(null);
    setSendingAll(true);
    let remaining = invitableOnlineFriends.length;
    for (const friend of invitableOnlineFriends) {
      socket.emit('send_match_invite', { roomCode: normalizedCode, receiverId: friend.id }, (res: any) => {
        if (res?.success) {
          setInvitedIds((prev) => ({ ...prev, [friend.id]: true }));
        } else if (res?.error) {
          setErrorMsg(res.error);
        }
        remaining -= 1;
        if (remaining <= 0) {
          setSendingAll(false);
        }
      });
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-[420px] max-h-[80vh] bg-slate-900 border border-slate-700 rounded-3xl p-5 flex flex-col gap-3 shadow-2xl">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" />
              Invitar Amigos a Sala {roomCode}
            </h3>
            <p className="text-[11px] text-slate-400">Recibirán una alerta instantánea para unirse</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={loadFriends}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              title="Actualizar"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded-xl px-3 py-2 text-xs">
            {errorMsg}
          </div>
        )}

        {isAuthenticated && invitableOnlineFriends.length >= 2 && (
          <button
            type="button"
            onClick={handleInviteAllOnline}
            disabled={sendingAll}
            className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-[0.98] transition disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {sendingAll
              ? 'Enviando invitaciones...'
              : `Invitar a Todos en Línea (${invitableOnlineFriends.length})`}
          </button>
        )}

        <div className="overflow-y-auto flex-1 space-y-2 pr-1">
          {!isAuthenticated ? (
            <p className="text-xs text-slate-400 text-center py-6">
              Inicia sesión para invitar a tu lista de amigos directamente.
            </p>
          ) : loading && friends.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Cargando amigos...</p>
          ) : friends.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              Todavía no tienes amigos agregados. ¡Agrégalos desde la pestaña Amigos!
            </p>
          ) : (
            friends.map((friend) => {
              const inThisRoom = isFriendInThisRoom(friend);
              const sent = Boolean(invitedIds[friend.id]);
              const isOnline = friend.presence === 'online';
              const isInGame = friend.presence === 'in_game';
              return (
                <div
                  key={friend.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <AvatarVisual
                        avatar={friend.avatar}
                        effect={friend.avatarEffect}
                        className="text-2xl"
                        svgSizeClass="w-7 h-7"
                      />
                      <span
                        className={`w-2.5 h-2.5 rounded-full border-2 border-slate-950 absolute -bottom-0.5 -right-0.5 ${
                          isOnline ? 'bg-emerald-400' : isInGame ? 'bg-cyan-400' : 'bg-slate-600'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className={`text-sm font-bold truncate ${getNameStyleClass(friend.equippedNameStyle)}`}>
                        {friend.displayName}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {inThisRoom
                          ? 'Ya está en esta sala'
                          : isOnline
                            ? '● En línea'
                            : isInGame
                              ? `En sala ${friend.roomCode || ''}`
                              : 'Desconectado'}
                      </div>
                    </div>
                  </div>

                  {inThisRoom ? (
                    <span className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shrink-0">
                      En sala ✓
                    </span>
                  ) : (
                    <button
                      onClick={() => handleInvite(friend.id)}
                      disabled={sent}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shrink-0 ${
                        sent
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-cyan-600 hover:bg-cyan-500 text-white active:scale-95'
                      }`}
                    >
                      {sent ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Enviada
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" /> Invitar
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
        >
          Listo
        </button>
      </div>
    </div>
  );
};

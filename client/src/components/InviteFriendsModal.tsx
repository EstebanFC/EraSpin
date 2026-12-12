import React, { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { X, Send, Check, Users, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FriendProfile } from '../types';

interface InviteFriendsModalProps {
  isOpen: boolean;
  roomCode: string;
  socket: Socket | null;
  onClose: () => void;
}

export const InviteFriendsModal: React.FC<InviteFriendsModalProps> = ({
  isOpen,
  roomCode,
  socket,
  onClose,
}) => {
  const { isAuthenticated, authFetch } = useAuth();
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [invitedIds, setInvitedIds] = useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleInvite = (friendId: number) => {
    if (!socket || invitedIds[friendId]) return;
    setErrorMsg(null);
    socket.emit('send_match_invite', { roomCode, receiverId: friendId }, (res: any) => {
      if (res?.success) {
        setInvitedIds((prev) => ({ ...prev, [friendId]: true }));
      } else {
        setErrorMsg(res?.error || 'No se pudo enviar la invitación.');
      }
    });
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
              const sent = Boolean(invitedIds[friend.id]);
              const isOnline = friend.presence === 'online';
              const isInGame = friend.presence === 'in_game';
              return (
                <div
                  key={friend.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative">
                      <span className="text-2xl">{friend.avatar}</span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full border-2 border-slate-950 absolute -bottom-0.5 -right-0.5 ${
                          isOnline ? 'bg-emerald-400' : isInGame ? 'bg-cyan-400' : 'bg-slate-600'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{friend.displayName}</div>
                      <div className="text-[10px] text-slate-400">
                        {isOnline ? 'En línea' : isInGame ? 'En otra partida' : 'Desconectado'}
                      </div>
                    </div>
                  </div>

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

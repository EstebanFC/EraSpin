import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Share2, Copy, Check, QrCode } from 'lucide-react';
import { UserProfile } from '../types';
import { shareMatchResult } from '../lib/share';

export function buildFriendInviteUrl(friendTag: string): string {
  return `https://eraspin.app/?addFriend=${encodeURIComponent(friendTag)}`;
}

export async function shareFriendInviteLink(user: Pick<UserProfile, 'displayName' | 'friendTag'>) {
  const url = buildFriendInviteUrl(user.friendTag);
  return shareMatchResult({
    title: `Agrégamé en EraSpin (${user.displayName})`,
    text: `🎵 ¡Agrégamé en EraSpin para jugar juntos!\nMi usuario: ${user.friendTag}\nToca este link para enviarme solicitud directo:`,
    url,
  });
}

export const ShareFriendCardModal: React.FC<{
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}> = ({ user, isOpen, onClose }) => {
  const [copied, setCopied] = useState<'tag' | 'link' | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const inviteUrl = buildFriendInviteUrl(user.friendTag);

  const handleCopy = async (kind: 'tag' | 'link') => {
    try {
      await navigator.clipboard.writeText(kind === 'tag' ? user.friendTag : inviteUrl);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    const outcome = await shareFriendInviteLink(user);
    if (outcome === 'copied') {
      setShareMsg('¡Link copiado para pegar en WhatsApp!');
      setTimeout(() => setShareMsg(null), 2400);
    } else if (outcome === 'shared') {
      setShareMsg('¡Compartido!');
      setTimeout(() => setShareMsg(null), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] bg-slate-900 border border-purple-500/45 rounded-3xl p-5 shadow-2xl flex flex-col items-center gap-4 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between pb-2 border-b border-slate-800">
          <span className="text-sm font-black text-white flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-cyan-400" />
            Mi QR de Amigo
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-3xl">{user.avatar}</span>
          <div className="text-left">
            <div className="text-base font-black text-white leading-tight">{user.displayName}</div>
            <div className="text-xs font-mono font-bold text-purple-300">{user.friendTag}</div>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-3xl shadow-2xl glow-cyan">
          <QRCodeSVG value={inviteUrl} size={184} level="M" />
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed max-w-[280px]">
          Tu amigo solo escanea este QR con su cámara (o abre tu link) para enviarte solicitud en 1 toque.
        </p>

        <button
          type="button"
          onClick={handleShare}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
        >
          {shareMsg ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          <span>{shareMsg || 'Compartir Link por WhatsApp'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2 w-full">
          <button
            type="button"
            onClick={() => handleCopy('tag')}
            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] flex items-center justify-center gap-1"
          >
            {copied === 'tag' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied === 'tag' ? '¡Tag copiado!' : 'Copiar Tag'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('link')}
            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] flex items-center justify-center gap-1"
          >
            {copied === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied === 'link' ? '¡Link copiado!' : 'Copiar Link'}
          </button>
        </div>
      </div>
    </div>
  );
};

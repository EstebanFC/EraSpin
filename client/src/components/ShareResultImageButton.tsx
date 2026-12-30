import React, { useState } from 'react';
import { Camera, Check, Loader2 } from 'lucide-react';
import { ShareResultCardOptions, shareOrDownloadResultImage } from '../lib/shareCardCanvas';

interface ShareResultImageButtonProps {
  options: ShareResultCardOptions;
  filename?: string;
  className?: string;
}

export const ShareResultImageButton: React.FC<ShareResultImageButtonProps> = ({
  options,
  filename = 'eraspin-resultado.png',
  className = '',
}) => {
  const [busy, setBusy] = useState(false);
  const [doneLabel, setDoneLabel] = useState<string | null>(null);

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const outcome = await shareOrDownloadResultImage(options, filename);
      if (outcome === 'shared') {
        setDoneLabel('¡Compartido!');
      } else if (outcome === 'downloaded') {
        setDoneLabel('¡Imagen guardada!');
      }
      if (outcome !== 'failed') {
        window.setTimeout(() => setDoneLabel(null), 2600);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleClick}
      className={`py-2.5 px-4 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-60 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-[0.98] transition ${className}`}
    >
      {busy ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : doneLabel ? (
        <Check className="w-4 h-4 text-emerald-200" />
      ) : (
        <Camera className="w-4 h-4" />
      )}
      <span>{doneLabel || 'Tarjeta para Stories 📸'}</span>
    </button>
  );
};

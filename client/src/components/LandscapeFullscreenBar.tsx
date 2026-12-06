import React, { useState } from 'react';
import { Maximize2, Minimize2, Smartphone } from 'lucide-react';

interface LandscapeFullscreenButtonProps {
  isFullscreen: boolean;
  isLandscape: boolean;
  onToggle: () => void;
}

export const LandscapeFullscreenButton: React.FC<LandscapeFullscreenButtonProps> = ({
  isFullscreen,
  isLandscape,
  onToggle,
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 ${
        isFullscreen
          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
          : 'bg-gradient-to-r from-cyan-600/30 to-purple-600/30 border-cyan-400/60 text-cyan-200 hover:bg-cyan-600/40'
      }`}
      title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa y girar horizontal'}
    >
      {isFullscreen ? (
        <>
          <Minimize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Salir</span>
        </>
      ) : (
        <>
          <Maximize2 className="w-3.5 h-3.5" />
          <span>{isLandscape ? 'Completa' : 'Horizontal'}</span>
        </>
      )}
    </button>
  );
};

interface LandscapePromptBannerProps {
  isFullscreen: boolean;
  isLandscape: boolean;
  rotateHint: boolean;
  onEnterFullscreenLandscape: () => void;
}

export const LandscapePromptBanner: React.FC<LandscapePromptBannerProps> = ({
  isFullscreen,
  isLandscape,
  rotateHint,
  onEnterFullscreenLandscape,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || (isLandscape && isFullscreen)) return null;

  if (rotateHint && !isLandscape) {
    return (
      <div className="w-full my-1 px-3 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-950/90 via-indigo-950/90 to-purple-950/90 border border-cyan-400/70 text-cyan-100 text-xs font-bold flex items-center justify-between gap-2 shadow-lg">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-cyan-300 rotate-90 shrink-0 animate-pulse" />
          <span>¡Ahora gira tu celular horizontalmente 🔄 para aprovechar toda la pantalla!</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-white px-1 text-sm"
        >
          ✕
        </button>
      </div>
    );
  }

  if (isLandscape) return null;

  return (
    <div className="w-full my-1 px-3 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-950/90 via-purple-950/80 to-cyan-950/90 border border-cyan-500/50 shadow-lg flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4 text-cyan-300 rotate-90" />
        </div>
        <div className="text-left min-w-0">
          <p className="text-xs font-extrabold text-cyan-200 leading-tight">
            ¡Juega en Pantalla Horizontal!
          </p>
          <p className="text-[11px] text-slate-300 leading-snug">
            Pulsa el botón para pantalla completa y letras más grandes.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onEnterFullscreenLandscape}
          className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs shadow-md glow-cyan active:scale-95 flex items-center gap-1 whitespace-nowrap"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Girar</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-white p-1 text-xs"
          aria-label="Cerrar aviso"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

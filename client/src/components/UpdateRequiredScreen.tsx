import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { QRCodeSVG } from 'qrcode.react';
import { Download, RefreshCw, ShieldAlert, Sparkles, X, Tv, Smartphone, Globe } from 'lucide-react';
import { APP_VERSION, AppVersionInfo } from '../config/version';

interface UpdateRequiredScreenProps {
  versionInfo: AppVersionInfo;
  isTv: boolean;
  checking: boolean;
  onRecheck: () => void;
}

export async function performWebHardRefresh() {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // Fallback to standard reload
  }
  window.location.reload();
}

export const UpdateRequiredScreen: React.FC<UpdateRequiredScreenProps> = ({
  versionInfo,
  isTv,
  checking,
  onRecheck,
}) => {
  const [updatingWeb, setUpdatingWeb] = useState(false);
  const isNative = Capacitor.isNativePlatform();
  const downloadUrl = isTv ? versionInfo.downloads.tv : versionInfo.downloads.mobile;

  const handlePrimaryAction = async () => {
    if (!isNative) {
      setUpdatingWeb(true);
      await performWebHardRefresh();
      return;
    }
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#060913] text-slate-100 flex items-center justify-center p-5 overflow-y-auto">
      <div className="absolute inset-0 bg-gradient-to-tr from-rose-600/15 via-purple-600/15 to-cyan-500/15 pointer-events-none" />

      <div className="relative z-10 w-full max-w-[540px] bg-slate-900/95 border-2 border-pink-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-600 flex items-center justify-center shadow-xl glow-pink">
          <ShieldAlert className="w-8 h-8 text-white" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-300 bg-rose-500/15 border border-rose-500/40 px-3 py-1 rounded-full">
            Actualización Obligatoria
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-3 leading-tight">
            Tu versión de EraSpin ya no es compatible
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
            Para seguir jugando en línea con tus amigos necesitas actualizar a la última versión.
          </p>
        </div>

        {/* Version Comparison Pill */}
        <div className="w-full grid grid-cols-2 gap-3 bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
              Tu versión actual
            </span>
            <span className="text-base font-mono font-black text-rose-400">v{APP_VERSION}</span>
          </div>
          <div className="border-l border-slate-800">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
              Versión requerida
            </span>
            <span className="text-base font-mono font-black text-emerald-400">
              v{versionInfo.latestVersion}
            </span>
          </div>
        </div>

        {/* Release Notes */}
        {versionInfo.releaseNotes && (
          <div className="w-full bg-slate-950/70 border border-slate-800/90 rounded-2xl p-3.5 text-left">
            <div className="text-[11px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Novedades en v{versionInfo.latestVersion}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{versionInfo.releaseNotes}</p>
          </div>
        )}

        {/* TV QR Helper for Fire Stick / Android TV */}
        {isNative && isTv && (
          <div className="w-full bg-slate-950/80 border border-purple-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 text-left">
            <div className="bg-white p-2 rounded-xl shrink-0">
              <QRCodeSVG value={downloadUrl} size={96} level="M" />
            </div>
            <div className="text-xs text-slate-300 space-y-1">
              <div className="font-black text-purple-300 flex items-center gap-1.5">
                <Tv className="w-4 h-4" /> Cómo actualizar en Fire Stick / TV:
              </div>
              <p>
                Pulsa <strong>Descargar APK</strong> o escanea el QR / ingresa en <strong>Downloader</strong> el enlace de la versión <strong>v{versionInfo.latestVersion}</strong>. Se instalará encima sin borrar tus ajustes.
              </p>
            </div>
          </div>
        )}

        {/* Primary Action */}
        <div className="w-full flex flex-col gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={handlePrimaryAction}
            disabled={updatingWeb}
            className="w-full bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-500 hover:from-pink-500 hover:to-cyan-400 text-white font-black py-3.5 px-5 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-xl glow-pink transition-all active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-cyan-400"
          >
            {isNative ? (
              <>
                {isTv ? <Tv className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                <Download className="w-4 h-4" />
                <span>
                  Descargar {isTv ? 'EraSpin TV' : 'EraSpin'} v{versionInfo.latestVersion} (APK)
                </span>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4" />
                <RefreshCw className={`w-4 h-4 ${updatingWeb ? 'animate-spin' : ''}`} />
                <span>{updatingWeb ? 'Actualizando...' : `Actualizar Web a v${versionInfo.latestVersion}`}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRecheck}
            disabled={checking}
            className="w-full py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-slate-500"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin text-cyan-400' : ''}`} />
            {checking ? 'Verificando versión...' : 'Volver a comprobar'}
          </button>
        </div>

        {isNative && !isTv && (
          <p className="text-[11px] text-slate-500">
            Al abrir el archivo APK descargado, Android actualizará la app directamente sin cerrar tu sesión.
          </p>
        )}
      </div>
    </div>
  );
};

interface OptionalUpdateBannerProps {
  versionInfo: AppVersionInfo;
  isTv: boolean;
  onDismiss: () => void;
}

export const OptionalUpdateBanner: React.FC<OptionalUpdateBannerProps> = ({
  versionInfo,
  isTv,
  onDismiss,
}) => {
  const isNative = Capacitor.isNativePlatform();
  const downloadUrl = isTv ? versionInfo.downloads.tv : versionInfo.downloads.mobile;

  const handleUpdate = async () => {
    if (!isNative) {
      await performWebHardRefresh();
      return;
    }
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed top-3 left-0 right-0 z-[65] px-3 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-[460px] bg-slate-900/95 backdrop-blur-xl border border-emerald-500/50 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xl">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="text-xs text-slate-200 truncate">
            Nueva versión <strong className="text-emerald-300">v{versionInfo.latestVersion}</strong> disponible
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleUpdate}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black px-2.5 py-1 rounded-lg transition"
          >
            Actualizar
          </button>
          <button
            onClick={onDismiss}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Cerrar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

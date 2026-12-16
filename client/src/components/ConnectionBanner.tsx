import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

interface ConnectionBannerProps {
  isSocketConnected: boolean;
}

export const ConnectionBanner: React.FC<ConnectionBannerProps> = ({ isSocketConnected }) => {
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [bootGracePassed, setBootGracePassed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setBootGracePassed(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showOffline = !isBrowserOnline || (bootGracePassed && !isSocketConnected);
  if (!showOffline) return null;

  return (
    <div
      className="fixed left-0 right-0 z-[80] flex justify-center px-3 pointer-events-none"
      style={{ top: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
    >
      <div className="pointer-events-auto bg-amber-950/95 border border-amber-500/60 text-amber-100 px-3.5 py-2 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 text-xs font-bold">
        {!isBrowserOnline ? (
          <>
            <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Sin conexión a internet</span>
          </>
        ) : (
          <>
            <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
            <span>Reconectando con EraSpin...</span>
          </>
        )}
      </div>
    </div>
  );
};

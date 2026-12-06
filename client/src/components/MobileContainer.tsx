import React from 'react';
import { useWakeLock } from '../hooks/useWakeLock';

interface MobileContainerProps {
  children: React.ReactNode;
  className?: string;
  enableWakeLock?: boolean;
}

export const MobileContainer: React.FC<MobileContainerProps> = ({
  children,
  className = '',
  enableWakeLock = true,
}) => {
  useWakeLock(enableWakeLock);

  return (
    <div className="w-full min-h-[100dvh] flex justify-center bg-slate-950">
      <main
        className={`w-full max-w-[480px] sm:max-w-[580px] landscape:max-w-full min-h-[100dvh] flex flex-col relative bg-gradient-to-b from-slate-900 via-slate-950 to-black text-slate-100 shadow-2xl border-x border-slate-800/40 select-none ${className}`}
      >
        {children}
      </main>
    </div>
  );
};

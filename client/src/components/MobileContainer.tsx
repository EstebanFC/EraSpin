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
    <div className="w-full flex justify-center bg-slate-950 min-h-[100dvh] h-[100dvh] overflow-hidden">
      <main
        className={`w-full max-w-[430px] min-h-[100dvh] h-[100dvh] flex flex-col relative bg-gradient-to-b from-slate-900 via-slate-950 to-black text-slate-100 shadow-2xl border-x border-slate-800/40 select-none ${className}`}
        style={{ overscrollBehavior: 'none' }}
      >
        {children}
      </main>
    </div>
  );
};

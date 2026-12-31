import React from 'react';
import { useWakeLock } from '../hooks/useWakeLock';

export type ContainerVariant = 'narrow' | 'hub' | 'game';

interface MobileContainerProps {
  children: React.ReactNode;
  className?: string;
  enableWakeLock?: boolean;
  variant?: ContainerVariant;
}

const VARIANT_WIDTHS: Record<ContainerVariant, string> = {
  narrow: 'max-w-[460px] sm:max-w-[540px]',
  hub: 'max-w-[480px] sm:max-w-[720px] lg:max-w-[1180px] xl:max-w-[1360px]',
  game: 'max-w-[480px] sm:max-w-[720px] md:max-w-[1180px] xl:max-w-[1440px] landscape:max-w-full xl:landscape:max-w-[1440px]',
};

export const MobileContainer: React.FC<MobileContainerProps> = ({
  children,
  className = '',
  enableWakeLock = true,
  variant = 'game',
}) => {
  useWakeLock(enableWakeLock);

  return (
    <div
      className="w-full min-h-[100dvh] flex justify-center bg-[#060913]"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <main
        className={`w-full ${VARIANT_WIDTHS[variant]} min-h-[calc(100dvh-env(safe-area-inset-top))] flex flex-col relative bg-gradient-to-b from-slate-900/95 via-slate-950 to-black text-slate-100 shadow-2xl border-x border-slate-800/40 select-none ${className}`}
      >
        {children}
      </main>
    </div>
  );
};

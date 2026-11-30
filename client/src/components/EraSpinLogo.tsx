import React from 'react';

interface EraSpinLogoProps {
  className?: string;
  size?: number | string;
}

export const EraSpinLogo: React.FC<EraSpinLogoProps> = ({
  className = '',
  size = '100%',
}) => {
  return (
    <div
      className={`relative rounded-xl overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 border border-pink-500/30 ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/eraspin-logo.svg"
        alt="EraSpin Logo"
        className="w-full h-full object-contain p-2"
        onError={(e) => {
          // Fallback if SVG file fails
          (e.target as HTMLElement).style.display = 'none';
        }}
      />
    </div>
  );
};

import React from 'react';
import { Disc3, ShoppingBag, Users, UserCircle2 } from 'lucide-react';
import { AvatarVisual } from './AvatarVisual';

export type HubTab = 'home' | 'store' | 'friends' | 'profile';

interface BottomNavBarProps {
  activeTab: HubTab;
  onSelectTab: (tab: HubTab) => void;
  incomingRequestsCount?: number;
  userAvatar?: string;
  userAvatarEffect?: string | null;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
  incomingRequestsCount = 0,
  userAvatar,
  userAvatarEffect,
}) => {
  const tabs: Array<{ id: HubTab; label: string }> = [
    { id: 'home', label: 'Inicio' },
    { id: 'store', label: 'Tienda' },
    { id: 'friends', label: 'Amigos' },
    { id: 'profile', label: 'Perfil' },
  ];

  return (
    <nav className="fixed bottom-0 md:bottom-4 left-0 right-0 z-40 flex justify-center pointer-events-none px-0 md:px-4">
      <div className="pointer-events-auto w-full max-w-[480px] md:max-w-[440px] bg-slate-950/92 backdrop-blur-xl border-t md:border border-slate-800/90 md:rounded-2xl px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:py-2 grid grid-cols-4 gap-1.5 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] md:shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all active:scale-95 ${
                isActive
                  ? 'text-pink-400 bg-pink-500/10 border border-pink-500/25'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <div className="relative">
                {tab.id === 'home' && <Disc3 className={`w-5 h-5 ${isActive ? 'animate-spin-slow' : ''}`} />}
                {tab.id === 'store' && <ShoppingBag className={`w-5 h-5 ${isActive ? 'text-amber-300' : ''}`} />}
                {tab.id === 'friends' && <Users className="w-5 h-5" />}
                {tab.id === 'profile' &&
                  (userAvatar ? (
                    <AvatarVisual
                      avatar={userAvatar}
                      effect={userAvatarEffect}
                      svgSizeClass="w-5 h-5"
                    />
                  ) : (
                    <UserCircle2 className="w-5 h-5" />
                  ))}

                {tab.id === 'friends' && incomingRequestsCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-pink-500 text-white text-[9px] font-black flex items-center justify-center shadow">
                    {incomingRequestsCount > 9 ? '9+' : incomingRequestsCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold mt-1 tracking-wide">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

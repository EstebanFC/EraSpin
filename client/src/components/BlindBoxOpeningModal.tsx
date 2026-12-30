import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X, Check, RotateCcw } from 'lucide-react';
import { AvatarVisual } from './AvatarVisual';
import { getLobbyFrame, getNameStyleClass, getVinylSkin } from '../lib/lobbyFrames';
import { fireConfetti } from '../lib/confetti';
import { playBonus, playCorrect, playTick, playVictory } from '../lib/soundFx';

export interface OpenedBoxResult {
  boxKey: 'box_neon' | 'box_legendary';
  boxName: string;
  boxIcon: string;
  boxPriceGems: number;
  rolledRarity: 'comun' | 'epico' | 'legendario' | 'mitico';
  isDuplicate: boolean;
  refundCoins: number;
  item: {
    key: string;
    type: 'avatar' | 'frame' | 'vinyl' | 'title' | 'name_style' | 'confetti' | 'sfx_pack' | 'card_skin';
    name: string;
    icon: string;
    rarity: 'comun' | 'epico' | 'legendario' | 'mitico';
    description: string;
    avatarChar?: string;
    avatarEffect?: string;
    frameId?: string;
    vinylId?: string;
    titleLabel?: string;
    nameStyleId?: string;
    confettiId?: string;
    sfxPackId?: string;
    cardSkinId?: string;
  };
}

interface BlindBoxOpeningModalProps {
  result: OpenedBoxResult | null;
  userDisplayName?: string;
  canReopen: boolean;
  reopening: boolean;
  onEquipNow: (item: OpenedBoxResult['item']) => Promise<void>;
  onOpenAnother: () => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<
  OpenedBoxResult['rolledRarity'],
  { label: string; border: string; pill: string; glow: string }
> = {
  comun: {
    label: 'COMÚN',
    border: 'border-cyan-400/70 bg-gradient-to-b from-cyan-950/75 via-slate-900 to-slate-950',
    pill: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
    glow: 'shadow-[0_0_32px_rgba(34,211,238,0.38)]',
  },
  epico: {
    label: 'ÉPICO',
    border: 'border-purple-400/80 bg-gradient-to-b from-purple-950/80 via-slate-900 to-fuchsia-950/60',
    pill: 'bg-purple-500/25 border-purple-400/70 text-purple-200',
    glow: 'shadow-[0_0_38px_rgba(168,85,247,0.48)]',
  },
  legendario: {
    label: 'LEGENDARIO',
    border: 'border-amber-400/90 bg-gradient-to-b from-amber-950/85 via-slate-900 to-yellow-950/60',
    pill: 'bg-amber-500/25 border-amber-300/80 text-amber-200',
    glow: 'shadow-[0_0_45px_rgba(251,191,36,0.55)]',
  },
  mitico: {
    label: '✨ MÍTICO EXCLUSIVO ✨',
    border: 'border-fuchsia-400 bg-gradient-to-b from-fuchsia-950/90 via-slate-950 to-cyan-950/90 frame-anim-mythic',
    pill: 'bg-gradient-to-r from-fuchsia-500/40 via-amber-400/35 to-cyan-400/40 border-white/80 text-white',
    glow: 'shadow-[0_0_55px_rgba(236,72,153,0.75)]',
  },
};

export const BlindBoxOpeningModal: React.FC<BlindBoxOpeningModalProps> = ({
  result,
  userDisplayName = 'DJ EraSpin',
  canReopen,
  reopening,
  onEquipNow,
  onOpenAnother,
  onClose,
}) => {
  const [revealed, setRevealed] = useState(false);
  const [equipped, setEquipped] = useState(false);

  useEffect(() => {
    if (!result) return;
    setRevealed(false);
    setEquipped(false);

    const t1 = window.setTimeout(() => playTick(), 150);
    const t2 = window.setTimeout(() => playTick(), 420);
    const t3 = window.setTimeout(() => playTick(), 700);
    const t4 = window.setTimeout(() => playTick(), 960);

    const revealTimer = window.setTimeout(() => {
      setRevealed(true);
      if (result.rolledRarity === 'mitico' || result.rolledRarity === 'legendario') {
        playVictory();
        fireConfetti('victory');
      } else if (result.rolledRarity === 'epico') {
        playBonus();
        fireConfetti('bonus', { x: 0.5, y: 0.45 });
      } else {
        playCorrect();
        fireConfetti('small', { x: 0.5, y: 0.45 });
      }
    }, 1150);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(revealTimer);
    };
  }, [result]);

  if (!result) return null;

  const rStyle = RARITY_STYLES[result.rolledRarity];
  const { item } = result;

  const handleEquip = async () => {
    if (equipped) return;
    await onEquipNow(item);
    setEquipped(true);
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      {!revealed ? (
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-tr from-fuchsia-600 via-purple-600 to-cyan-500 border-4 border-white/60 flex items-center justify-center text-6xl shadow-[0_0_50px_rgba(236,72,153,0.75)] animate-box-shake">
            {result.boxIcon}
          </div>
          <div>
            <div className="text-base font-black text-white tracking-wider uppercase animate-pulse">
              Abriendo {result.boxName}...
            </div>
            <div className="text-xs text-cyan-300 mt-1">Girando probabilidades 💎</div>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ scale: 0.65, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className={`relative w-full max-w-[390px] rounded-3xl border-2 p-5 flex flex-col items-center text-center gap-4 ${rStyle.border} ${rStyle.glow}`}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-slate-950/70 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>

          <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${rStyle.pill}`}>
            {rStyle.label}
          </span>

          {/* Visual Item Showcase */}
          <div className="my-1 flex items-center justify-center">
            {item.type === 'avatar' ? (
              <div className="w-24 h-24 rounded-3xl bg-slate-950/90 border-2 border-white/25 flex items-center justify-center text-5xl shadow-2xl">
                <AvatarVisual avatar={item.icon} effect={item.avatarEffect} svgSizeClass="w-20 h-20" />
              </div>
            ) : item.type === 'name_style' ? (
              <div className="px-6 py-4 rounded-2xl bg-slate-950/90 border border-white/20">
                <span className={`text-2xl font-black ${getNameStyleClass(item.nameStyleId)}`}>
                  {userDisplayName}
                </span>
              </div>
            ) : item.type === 'frame' ? (
              <div className={`px-5 py-3 rounded-2xl border-2 ${getLobbyFrame(item.frameId).cardClass}`}>
                <span className="text-sm font-black text-white">{userDisplayName}</span>
                {getLobbyFrame(item.frameId).badgeText && (
                  <span className={`ml-2 text-[10px] font-black px-2 py-0.5 rounded-full ${getLobbyFrame(item.frameId).badgeClass}`}>
                    {getLobbyFrame(item.frameId).badgeText}
                  </span>
                )}
              </div>
            ) : item.type === 'vinyl' ? (
              (() => {
                const skin = getVinylSkin(item.vinylId);
                return (
                  <div className={`w-24 h-24 rounded-full border-2 flex items-center justify-center ${skin.discOuterClass} ${skin.extraDiscClass || ''}`}>
                    <div className={`w-16 h-16 rounded-full border flex items-center justify-center ${skin.discInnerClass}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base ${skin.labelClass}`}>
                        {item.icon}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-slate-950/90 border-2 border-white/25 flex items-center justify-center text-5xl shadow-2xl">
                {item.icon}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xl font-black text-white leading-tight">{item.name}</h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.description}</p>
          </div>

          {result.isDuplicate ? (
            <div className="w-full bg-amber-500/15 border border-amber-400/50 rounded-2xl px-3.5 py-2.5 text-xs font-black text-amber-200">
              Repetido → Convertido automáticamente en +{result.refundCoins} SpinCoins 🪙
            </div>
          ) : (
            <button
              type="button"
              disabled={equipped}
              onClick={handleEquip}
              className={`w-full py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition ${
                equipped
                  ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                  : 'bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 shadow-lg'
              }`}
            >
              {equipped ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              <span>{equipped ? '¡Equipado en tu perfil! ✓' : 'Equipar Ahora'}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              disabled={!canReopen || reopening}
              onClick={onOpenAnother}
              className="py-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 disabled:opacity-45 text-white font-black text-xs flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Otra ({result.boxPriceGems} 💎)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs"
            >
              Listo
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

import React from 'react';
import { Play, Pause, Volume2, Disc3 } from 'lucide-react';

interface AudioBarProps {
  isPlaying: boolean;
  progress: number; // 0 to 100
  currentTime: number;
  duration?: number;
  onTogglePlay?: () => void;
  showPlayButton?: boolean;
}

export const AudioBar: React.FC<AudioBarProps> = ({
  isPlaying,
  progress,
  currentTime,
  duration = 30,
  onTogglePlay,
  showPlayButton = true,
}) => {
  const secondsLeft = Math.max(0, Math.ceil(duration - currentTime));

  return (
    <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2 shadow-lg backdrop-blur-md">
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          {showPlayButton && onTogglePlay ? (
            <button
              onClick={onTogglePlay}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                isPlaying
                  ? 'bg-pink-600 text-white shadow-lg glow-pink'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
          ) : (
            <div className="w-8 h-8 rounded-full bg-pink-950/60 border border-pink-500/40 flex items-center justify-center text-pink-400">
              <Disc3 className={`w-4 h-4 ${isPlaying ? 'animate-spin-slow' : ''}`} />
            </div>
          )}

          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-pink-400" />
              Fragmento Musical
            </span>
            <span className="text-[10px] text-slate-400">
              {isPlaying ? 'Escuchando pista...' : 'En pausa'}
            </span>
          </div>
        </div>

        {/* Audio Waveform visualization */}
        <div className="flex items-center gap-1 h-5 px-2">
          {[40, 75, 100, 60, 90, 45, 80, 50].map((h, i) => (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-300 ${
                isPlaying
                  ? 'bg-gradient-to-t from-pink-500 to-cyan-400 animate-pulse'
                  : 'bg-slate-700'
              }`}
              style={{
                height: isPlaying ? `${Math.max(20, (h * (progress % 100)) / 100)}%` : '25%',
                animationDelay: `${i * 100}ms`,
              }}
            />
          ))}
        </div>

        {/* Countdown */}
        <div className="text-right">
          <span className="text-xs font-mono font-bold text-pink-400">
            {secondsLeft}s
          </span>
          <span className="text-[10px] text-slate-500 block">restantes</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 transition-all duration-150"
          style={{ width: `${Math.min(100, progress)}%` }}
        />
      </div>
    </div>
  );
};

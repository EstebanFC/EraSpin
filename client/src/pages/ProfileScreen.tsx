import React, { useState } from 'react';
import { Trophy, Flame, Disc3, LogOut, Check, Copy, Save, LogIn, Award, Sparkles } from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { useAuth, USER_AVATARS } from '../context/AuthContext';

export const ProfileScreen: React.FC = () => {
  const { user, isAuthenticated, updateProfile, logout, exitGuestToAuth } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatar, setAvatar] = useState(user?.avatar || '🎵');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isAuthenticated || !user) {
    return (
      <MobileContainer variant="hub" className="px-5 pt-8 pb-28 justify-center items-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-4">
          <Award className="w-8 h-8 text-purple-400" />
        </div>
        <h2 className="text-xl font-black text-white">Modo Invitado</h2>
        <p className="text-xs text-slate-400 mt-2 max-w-[270px]">
          Crea una cuenta gratuita para subir de nivel, ganar XP en cada partida, guardar tu racha de victorias y personalizar tu perfil.
        </p>
        <button
          onClick={exitGuestToAuth}
          className="mt-6 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold px-6 py-3 rounded-2xl text-sm flex items-center gap-2 shadow-lg glow-pink"
        >
          <LogIn className="w-4 h-4" />
          Crear Cuenta / Iniciar Sesión
        </button>
      </MobileContainer>
    );
  }

  const xpInLevel = user.xp % 250;
  const xpProgressPct = Math.min(100, Math.round((xpInLevel / 250) * 100));
  const winRate = user.gamesPlayed > 0 ? Math.round((user.gamesWon / user.gamesPlayed) * 100) : 0;

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    const res = await updateProfile({ displayName: displayName.trim() || user.displayName, avatar });
    setSaving(false);
    if (res.success) {
      setSavedMsg('¡Perfil actualizado!');
      setTimeout(() => setSavedMsg(null), 2500);
    } else {
      setSavedMsg(res.error || 'Error al guardar');
    }
  };

  const handleCopyTag = async () => {
    try {
      await navigator.clipboard.writeText(user.friendTag);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-28 gap-4">
      {/* Vinyl Rank Hero Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950/50 to-slate-900 border border-purple-500/30 rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-950/90 border-2 border-pink-500/50 flex items-center justify-center text-4xl shadow-lg">
            {user.avatar}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white truncate">{user.displayName}</h1>
            </div>
            <button
              onClick={handleCopyTag}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-mono text-purple-300 bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 rounded-lg"
            >
              <span>{user.friendTag}</span>
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Level & XP Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-black text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Nivel {user.level}
            </span>
            <span className="text-slate-400 font-mono text-[11px]">
              {xpInLevel} / 250 XP ({user.xp} total)
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${xpProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
            <Disc3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{user.gamesPlayed}</div>
            <div className="text-[11px] text-slate-400 mt-1">Partidas</div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">
              {user.gamesWon}{' '}
              <span className="text-[11px] font-semibold text-amber-300/80">({winRate}%)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Victorias</div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{user.currentStreak}</div>
            <div className="text-[11px] text-slate-400 mt-1">Racha Actual</div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{user.bestStreak}</div>
            <div className="text-[11px] text-slate-400 mt-1">Mejor Racha</div>
          </div>
        </div>
      </div>

      {/* Edit Profile Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-300">
          Personalizar Perfil
        </h2>

        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1">Nombre Visible</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={24}
            className="w-full bg-slate-950 border border-slate-800 focus:border-pink-500 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1.5">Avatar</label>
          <div className="grid grid-cols-8 gap-1.5 bg-slate-950/70 p-2 rounded-2xl border border-slate-800">
            {USER_AVATARS.map((emo) => (
              <button
                key={emo}
                type="button"
                onClick={() => setAvatar(emo)}
                className={`h-9 rounded-xl flex items-center justify-center text-lg transition ${
                  avatar === emo
                    ? 'bg-pink-500/30 border border-pink-400 scale-105'
                    : 'hover:bg-slate-800 border border-transparent'
                }`}
              >
                {emo}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Guardando...' : 'Guardar Cambios'}
        </button>

        {savedMsg && <p className="text-center text-xs font-semibold text-emerald-400">{savedMsg}</p>}
      </div>

      {/* Logout Button */}
      <button
        onClick={logout}
        className="w-full py-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98]"
      >
        <LogOut className="w-4 h-4" />
        Cerrar Sesión
      </button>
    </MobileContainer>
  );
};

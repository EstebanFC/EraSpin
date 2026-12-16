import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Disc3, Mail, Lock, User, Eye, EyeOff, ArrowRight, Sparkles, ShieldCheck, AlertCircle } from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { useAuth, USER_AVATARS } from '../context/AuthContext';

interface AuthScreenProps {
  onOpenPrivacyPolicy?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onOpenPrivacyPolicy }) => {
  const { login, register, continueAsGuest } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('🎵');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setInterval(() => {
      setCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownSec]);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || cooldownSec > 0) return;
    setError(null);

    if (mode === 'login') {
      const cleanId = identifier.trim();
      if (cleanId.length < 3 || password.length < 6) {
        setError('Ingresa tu usuario o correo y tu contraseña (mínimo 6 caracteres).');
        return;
      }
      setIsSubmitting(true);
      const res = await login(cleanId, password);
      setIsSubmitting(false);
      if (!res.success) {
        setError(res.error || 'Usuario/correo o contraseña incorrectos.');
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setCooldownSec(res.retryAfterSeconds);
        }
      }
    } else {
      const cleanUser = username.trim();
      const cleanEmail = email.trim().toLowerCase();
      const cleanDisplay = (displayName.trim() || cleanUser).slice(0, 24);

      if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(cleanUser)) {
        setError('El usuario debe tener 3–24 caracteres (letras, números, ".", "_" o "-").');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('Ingresa un correo electrónico válido.');
        return;
      }
      if (password.length < 6 || password.length > 72) {
        setError('La contraseña debe tener entre 6 y 72 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }

      setIsSubmitting(true);
      const res = await register({
        username: cleanUser,
        email: cleanEmail,
        password,
        displayName: cleanDisplay,
        avatar,
      });
      setIsSubmitting(false);
      if (!res.success) {
        setError(res.error || 'No se pudo crear tu cuenta.');
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setCooldownSec(res.retryAfterSeconds);
        }
      }
    }
  };

  return (
    <MobileContainer variant="narrow" className="px-5 py-7 justify-between">
      {/* Ambient studio vinyl glow */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-80 bg-gradient-to-tr from-pink-600/25 via-purple-600/20 to-cyan-500/25 rounded-full blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="relative z-10 flex flex-col items-center pt-2 pb-4">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative mb-3"
        >
          <div className="w-20 h-20 rounded-full bg-zinc-950 border-2 border-slate-700/80 flex items-center justify-center shadow-2xl">
            <div className="absolute inset-1.5 rounded-full border border-slate-800/80" />
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 flex items-center justify-center shadow-lg glow-pink">
              <Disc3 className="w-5 h-5 text-white animate-spin-slow" />
            </div>
          </div>
        </motion.div>

        <h1 className="text-3xl font-black tracking-wider bg-gradient-to-r from-pink-400 via-purple-200 to-cyan-400 bg-clip-text text-transparent">
          ERASPIN
        </h1>
        <p className="text-xs text-slate-400 text-center mt-1 max-w-[280px]">
          Guarda tus récords, agrega amigos e invítalos a partidas con un toque.
        </p>
      </div>

      {/* Auth Card */}
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl backdrop-blur-xl"
      >
        {/* Segmented Mode Switcher */}
        <div className="grid grid-cols-2 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'login'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'register'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
          {mode === 'login' ? (
            <>
              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                  Usuario o Correo
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    maxLength={120}
                    autoComplete="username"
                    placeholder="ej. esteban o correo@email.com"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    maxLength={72}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Avatar Picker */}
              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                  Elige tu Avatar
                </label>
                <div className="grid grid-cols-8 gap-1.5 bg-slate-950/70 p-2 rounded-2xl border border-slate-800">
                  {USER_AVATARS.map((emo) => (
                    <button
                      key={emo}
                      type="button"
                      onClick={() => setAvatar(emo)}
                      className={`h-9 rounded-xl flex items-center justify-center text-lg transition-all ${
                        avatar === emo
                          ? 'bg-pink-500/30 border border-pink-400 scale-105 shadow'
                          : 'hover:bg-slate-800 border border-transparent'
                      }`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                    Usuario
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={24}
                    autoComplete="username"
                    placeholder="dj_rock"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                    Apodo Visible
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={24}
                    placeholder="Tu nombre"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={120}
                    autoComplete="email"
                    placeholder="tu@correo.com"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl pl-10 pr-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      maxLength={72}
                      autoComplete="new-password"
                      placeholder="Mín. 6"
                      className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl px-3 pr-8 py-2 text-sm text-white placeholder-slate-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Mostrar contraseña"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                    Confirmar
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    maxLength={72}
                    autoComplete="new-password"
                    placeholder="Repetir"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded-xl px-3 py-2.5 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || cooldownSec > 0}
            className="w-full mt-1 bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-600 hover:from-pink-500 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-xl glow-pink transition-all active:scale-[0.98]"
          >
            {isSubmitting ? (
              <span>Conectando...</span>
            ) : cooldownSec > 0 ? (
              <span>Espera {cooldownSec}s para reintentar</span>
            ) : mode === 'login' ? (
              <>
                <span>Entrar a EraSpin</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Crear Cuenta Gratis</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500/80" />
          <span>Sesión cifrada con token firmado y revocable</span>
        </div>
      </motion.div>

      {/* Guest Option & Privacy Link */}
      <div className="relative z-10 w-full pt-4 pb-2 flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={continueAsGuest}
          className="w-full py-2.5 px-4 rounded-2xl bg-slate-900/70 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
        >
          Continuar como Invitado (sin lista de amigos)
        </button>

        {onOpenPrivacyPolicy && (
          <button
            type="button"
            onClick={onOpenPrivacyPolicy}
            className="text-[11px] text-slate-400 hover:text-cyan-300 underline transition-colors"
          >
            Política de Privacidad y Gestión de Datos
          </button>
        )}
      </div>
    </MobileContainer>
  );
};

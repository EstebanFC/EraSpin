import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Disc3,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { MobileContainer } from '../components/MobileContainer';
import { AlphaTesterModal } from '../components/AlphaTesterModal';
import { useAuth, USER_AVATARS } from '../context/AuthContext';
import { AvatarVisual } from '../components/AvatarVisual';
import { getPendingReferralTag } from '../lib/referral';

export interface InitialResetParams {
  email: string;
  code: string;
}

interface AuthScreenProps {
  onOpenPrivacyPolicy?: () => void;
  initialResetParams?: InitialResetParams | null;
  onClearResetParams?: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onOpenPrivacyPolicy,
  initialResetParams,
  onClearResetParams,
}) => {
  const { login, loginWithGoogle, register, requestPasswordReset, resetPassword, continueAsGuest } = useAuth();
  const pendingRefTag = getPendingReferralTag();
  const [mode, setMode] = useState<AuthMode>(() =>
    initialResetParams ? 'reset' : pendingRefTag ? 'register' : 'login'
  );
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [showAlphaModal, setShowAlphaModal] = useState(false);
  const isWebBrowser = !Capacitor.isNativePlatform();

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('🎵');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password Reset fields
  const [resetIdentifier, setResetIdentifier] = useState(() => initialResetParams?.email || '');
  const [resetCode, setResetCode] = useState(() =>
    (initialResetParams?.code || '').replace(/\D/g, '').slice(0, 6)
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resendCooldownSec, setResendCooldownSec] = useState(0);
  const [isResending, setIsResending] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(() =>
    initialResetParams
      ? 'Ingresa tu nueva contraseña para completar el restablecimiento.'
      : null
  );
  const [cooldownSec, setCooldownSec] = useState(0);

  // Sync if deep-link reset params arrive while mounted
  useEffect(() => {
    if (!initialResetParams) return;
    setResetIdentifier(initialResetParams.email || '');
    setResetCode((initialResetParams.code || '').replace(/\D/g, '').slice(0, 6));
    setNewPassword('');
    setConfirmNewPassword('');
    setError(null);
    setInfoMessage('Ingresa tu nueva contraseña para completar el restablecimiento.');
    setMode('reset');
  }, [initialResetParams]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setInterval(() => {
      setCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownSec]);

  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const t = setInterval(() => {
      setResendCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldownSec]);

  const switchMode = (next: AuthMode, preserveInfo = false) => {
    setMode(next);
    setError(null);
    if (!preserveInfo) {
      setInfoMessage(null);
    }
    if ((next === 'login' || next === 'register') && onClearResetParams) {
      onClearResetParams();
    }
  };

  const openForgotFlow = () => {
    if (identifier.trim() && !resetIdentifier.trim()) {
      setResetIdentifier(identifier.trim());
    }
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    switchMode('forgot');
  };

  const handleGoogleSignIn = async () => {
    if (isGoogleSubmitting || isSubmitting || cooldownSec > 0) return;
    setError(null);
    setInfoMessage(null);
    setIsGoogleSubmitting(true);
    const res = await loginWithGoogle();
    setIsGoogleSubmitting(false);
    if (!res.success && !res.cancelled) {
      setError(res.error || 'No se pudo iniciar sesión con Google.');
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setCooldownSec(res.retryAfterSeconds);
      }
    }
  };

  const handleResendCode = async () => {
    if (isResending || resendCooldownSec > 0) return;
    const cleanId = resetIdentifier.trim();
    if (cleanId.length < 3) {
      setError('Ingresa tu usuario o correo electrónico primero.');
      return;
    }
    setError(null);
    setIsResending(true);
    const res = await requestPasswordReset(cleanId);
    setIsResending(false);
    if (!res.success) {
      setError(res.error || 'No se pudo reenviar el código.');
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setResendCooldownSec(res.retryAfterSeconds);
      }
      return;
    }
    setInfoMessage(
      res.message ||
        'Si existe una cuenta asociada a ese usuario o correo, enviamos un nuevo código de 6 dígitos.'
    );
    setResendCooldownSec(res.cooldownSeconds || 60);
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
      return;
    }

    if (mode === 'register') {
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
      return;
    }

    if (mode === 'forgot') {
      const cleanId = resetIdentifier.trim();
      if (cleanId.length < 3) {
        setError('Ingresa tu nombre de usuario o correo electrónico.');
        return;
      }
      setIsSubmitting(true);
      const res = await requestPasswordReset(cleanId);
      setIsSubmitting(false);
      if (!res.success) {
        setError(res.error || 'No se pudo enviar el código de recuperación.');
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setCooldownSec(res.retryAfterSeconds);
        }
        return;
      }
      setInfoMessage(
        res.message ||
          'Si existe una cuenta asociada a ese usuario o correo, enviamos un código de 6 dígitos a su correo electrónico.'
      );
      setResendCooldownSec(res.cooldownSeconds || 60);
      setMode('reset');
      return;
    }

    if (mode === 'reset') {
      const cleanId = resetIdentifier.trim();
      const cleanCode = resetCode.replace(/\D/g, '');

      if (cleanId.length < 3) {
        setError('Ingresa tu nombre de usuario o correo electrónico.');
        return;
      }
      if (!/^\d{6}$/.test(cleanCode)) {
        setError('Ingresa el código de 6 dígitos que enviamos a tu correo.');
        return;
      }
      if (newPassword.length < 6 || newPassword.length > 72) {
        setError('La nueva contraseña debe tener entre 6 y 72 caracteres.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setError('Las contraseñas nuevas no coinciden.');
        return;
      }

      setIsSubmitting(true);
      const res = await resetPassword({
        identifier: cleanId,
        code: cleanCode,
        newPassword,
      });
      setIsSubmitting(false);

      if (!res.success) {
        setError(res.error || 'No se pudo restablecer la contraseña.');
        if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
          setCooldownSec(res.retryAfterSeconds);
        }
        return;
      }

      // Success: return cleanly to login with identifier prefilled
      setIdentifier(cleanId);
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setInfoMessage(
        res.message || 'Contraseña restablecida con éxito. Inicia sesión con tu nueva contraseña.'
      );
      switchMode('login', true);
    }
  };

  const isRecoveryMode = mode === 'forgot' || mode === 'reset';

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
        {pendingRefTag && (
          <div className="mt-2.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold text-center shadow">
            🎁 Invitado por <span className="font-mono text-white">{pendingRefTag}</span> • ¡Ambos ganan +250 🪙 al crear tu cuenta!
          </div>
        )}
      </div>

      {/* Auth Card */}
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl backdrop-blur-xl"
      >
        {!isRecoveryMode ? (
          /* Segmented Mode Switcher */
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
        ) : (
          /* Password Recovery Header */
          <div className="mb-4">
            <button
              type="button"
              onClick={() => switchMode(mode === 'reset' ? 'forgot' : 'login')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {mode === 'reset' ? 'Cambiar usuario o correo' : 'Volver a Iniciar Sesión'}
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-500/20 to-purple-500/25 border border-pink-500/35 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5 text-pink-400" />
              </div>
              <div>
                <h2 className="text-base font-black text-white leading-tight">
                  {mode === 'forgot' ? 'Recuperar Contraseña' : 'Crear Nueva Contraseña'}
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {mode === 'forgot'
                    ? 'Te enviaremos un código de 6 dígitos a tu correo.'
                    : 'Ingresa el código recibido y elige tu nueva contraseña.'}
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
          {infoMessage && (
            <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 rounded-xl px-3 py-2.5 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === 'login' && (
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
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={openForgotFlow}
                    className="text-[11px] font-semibold text-pink-400 hover:text-pink-300 transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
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
          )}

          {mode === 'register' && (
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
                      <AvatarVisual avatar={emo} svgSizeClass="w-6 h-6" />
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

          {mode === 'forgot' && (
            <>
              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                  Usuario o Correo Registrado
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    maxLength={120}
                    autoComplete="username"
                    placeholder="tu@correo.com o tu usuario"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold text-left transition-colors"
              >
                ¿Ya recibiste un código de 6 dígitos? Ingrésalo aquí →
              </button>
            </>
          )}

          {mode === 'reset' && (
            <>
              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                  Usuario o Correo
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    maxLength={120}
                    autoComplete="username"
                    placeholder="tu@correo.com o tu usuario"
                    className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                    Código de 6 Dígitos
                  </label>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={isResending || resendCooldownSec > 0}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
                    {resendCooldownSec > 0
                      ? `Reenviar en ${resendCooldownSec}s`
                      : isResending
                        ? 'Enviando...'
                        : 'Reenviar código'}
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  placeholder="000000"
                  className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl px-4 py-2.5 text-center text-xl font-mono font-black tracking-[0.45em] text-white placeholder-slate-600 outline-none transition-colors"
                />
                <p className="text-[10px] text-slate-500 mt-1 text-center">
                  Revisa tu bandeja de entrada o carpeta de spam (expira en 15 min).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                    Nueva Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      maxLength={72}
                      autoComplete="new-password"
                      placeholder="Mín. 6"
                      className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-pink-500 rounded-xl px-3 pr-8 py-2 text-sm text-white placeholder-slate-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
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
            disabled={isSubmitting || isGoogleSubmitting || cooldownSec > 0}
            className="w-full mt-1 bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-600 hover:from-pink-500 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-xl glow-pink transition-all active:scale-[0.98]"
          >
            {isSubmitting ? (
              <span>{mode === 'forgot' ? 'Enviando código...' : 'Procesando...'}</span>
            ) : cooldownSec > 0 ? (
              <span>Espera {cooldownSec}s para reintentar</span>
            ) : mode === 'login' ? (
              <>
                <span>Entrar a EraSpin</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : mode === 'register' ? (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Crear Cuenta Gratis</span>
              </>
            ) : mode === 'forgot' ? (
              <>
                <Mail className="w-4 h-4" />
                <span>Enviar Código de Verificación</span>
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Restablecer Contraseña</span>
              </>
            )}
          </button>

          {!isRecoveryMode && (
            <>
              <div className="flex items-center gap-3 my-0.5">
                <div className="h-px flex-1 bg-slate-800" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">o</span>
                <div className="h-px flex-1 bg-slate-800" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isGoogleSubmitting || isSubmitting || cooldownSec > 0}
                className="w-full bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-bold py-2.5 px-4 rounded-2xl text-sm flex items-center justify-center gap-2.5 shadow-md transition-all active:scale-[0.98]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{isGoogleSubmitting ? 'Conectando con Google...' : 'Continuar con Google'}</span>
              </button>
            </>
          )}
        </form>

        <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500/80" />
          <span>
            {isRecoveryMode
              ? 'Al restablecer se cerrarán tus sesiones activas por seguridad'
              : 'Sesión cifrada con token firmado y revocable'}
          </span>
        </div>
      </motion.div>

      {/* Guest Option & Privacy Link */}
      <div className="relative z-10 w-full pt-4 pb-2 flex flex-col items-center gap-2.5">
        {isRecoveryMode ? (
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="w-full py-2.5 px-4 rounded-2xl bg-slate-900/70 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
          >
            Recordé mi contraseña — Volver a Iniciar Sesión
          </button>
        ) : (
          <button
            type="button"
            onClick={continueAsGuest}
            className="w-full py-2.5 px-4 rounded-2xl bg-slate-900/70 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
          >
            Continuar como Invitado (sin lista de amigos)
          </button>
        )}

        {isWebBrowser && !isRecoveryMode && (
          <button
            type="button"
            onClick={() => setShowAlphaModal(true)}
            className="w-full py-2.5 px-4 rounded-2xl bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/40 text-emerald-200 hover:text-emerald-100 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>Únete a la Alpha en Android (Google Play)</span>
          </button>
        )}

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

      {isWebBrowser && (
        <AlphaTesterModal
          isOpen={showAlphaModal}
          onClose={() => setShowAlphaModal(false)}
        />
      )}
    </MobileContainer>
  );
};

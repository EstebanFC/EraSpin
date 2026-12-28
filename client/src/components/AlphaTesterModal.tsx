import React, { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  Mail,
  User,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getApiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

const GOOGLE_GROUP_ALPHA_URL = 'https://groups.google.com/g/eraspin-alpha';
const PLAY_ALPHA_TESTING_URL = 'https://play.google.com/apps/testing/com.eraspin.mobile';

interface AlphaTesterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlphaTesterModal: React.FC<AlphaTesterModalProps> = ({ isOpen, onClose }) => {
  const { user, token } = useAuth();
  const [showEmailFallback, setShowEmailFallback] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && user) {
      if (!email && user.email) setEmail(user.email);
      if (!name && user.displayName) setName(user.displayName);
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Ingresa un correo electrónico válido (el Gmail que usas en Google Play).');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(getApiUrl('/api/beta-signup'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: cleanEmail, name: name.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setError(data?.error || 'No se pudo registrar tu correo.');
      } else {
        setSuccessMsg(
          data.message || '¡Gracias! Te agregaremos al grupo de verificadores muy pronto.'
        );
      }
    } catch {
      setError('Sin conexión con el servidor. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto bg-slate-900 border border-emerald-500/45 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 shrink-0 shadow-lg">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white leading-tight">
                Únete a la Alpha en Android
              </h3>
              <p className="text-[11px] text-emerald-300/90 font-semibold">
                Acceso inmediato en 2 pasos • Sin esperar aprobación
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Ayúdanos a liberar <strong>EraSpin</strong> en Google Play y desbloquea la insignia exclusiva{' '}
          <span className="text-emerald-300 font-bold">🧪 Fundador Alpha</span> en tu perfil. Solo sigue estos 2 pasos con tu cuenta de Gmail:
        </p>

        {/* Instant 2-Step Google Group -> Google Play Flow */}
        <div className="flex flex-col gap-2.5">
          <div className="bg-slate-950/90 border border-emerald-500/35 rounded-2xl p-3.5 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0">
                1
              </span>
              <span className="text-xs font-black text-white">
                Únete al Grupo de Verificadores
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Abre el grupo y toca <strong>“Unirse al grupo”</strong> con el Gmail de tu Android. (Nadie puede publicar spam ahí.)
            </p>
            <a
              href={GOOGLE_GROUP_ALPHA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition active:scale-[0.98]"
            >
              <Users className="w-4 h-4" />
              <span>Paso 1: Unirme al Grupo Alpha</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="bg-slate-950/90 border border-cyan-500/35 rounded-2xl p-3.5 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-cyan-400 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0">
                2
              </span>
              <span className="text-xs font-black text-white">
                Acepta y descarga en Google Play
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Toca <strong>“Convertirse en verificador”</strong> y descarga la app oficial. Mantén la app instalada 14 días para ayudarnos a salir a producción.
            </p>
            <a
              href={PLAY_ALPHA_TESTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-200 font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
            >
              <Smartphone className="w-4 h-4 text-cyan-400" />
              <span>Paso 2: Abrir Google Play Alpha</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Collapsible Email Fallback */}
        <div className="border-t border-slate-800 pt-2.5">
          <button
            type="button"
            onClick={() => setShowEmailFallback((v) => !v)}
            className="w-full flex items-center justify-between text-[11px] font-bold text-slate-400 hover:text-slate-200 transition"
          >
            <span>¿Problemas con el grupo? Déjanos tu Gmail y te agregamos</span>
            {showEmailFallback ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showEmailFallback && (
            <div className="mt-3">
              {successMsg ? (
                <div className="bg-emerald-950/50 border border-emerald-500/45 rounded-2xl p-3 flex flex-col items-center text-center gap-2">
                  <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                  <p className="text-xs font-bold text-emerald-100 leading-relaxed">{successMsg}</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tucorreo@gmail.com"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl pl-10 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={50}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tu nombre (opcional)"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl pl-10 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                  {error && (
                    <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-xl px-3 py-1.5">
                      {error}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Enviando...' : 'Enviar mi Gmail'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

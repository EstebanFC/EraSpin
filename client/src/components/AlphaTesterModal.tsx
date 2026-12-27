import React, { useState, useEffect } from 'react';
import { X, Smartphone, Mail, User, CheckCircle2, ExternalLink, Sparkles } from 'lucide-react';
import { getApiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

const PLAY_ALPHA_TESTING_URL = 'https://play.google.com/apps/testing/com.eraspin.mobile';

interface AlphaTesterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlphaTesterModal: React.FC<AlphaTesterModalProps> = ({ isOpen, onClose }) => {
  const { user, token } = useAuth();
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
          data.message || '¡Gracias! Te agregaremos a la lista de verificadores de Google Play.'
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
        className="w-full max-w-[420px] bg-slate-900 border border-emerald-500/45 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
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
                Ayúdanos a lanzar EraSpin en Google Play Store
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
          Estamos en la fase final de <strong>Prueba Cerrada en Google Play</strong>. Déjanos el{' '}
          <strong>correo de Gmail</strong> que usas en tu teléfono Android para habilitarte la descarga oficial y ayudarnos probando la app durante 14 días.
        </p>

        {successMsg ? (
          <div className="bg-emerald-950/50 border border-emerald-500/45 rounded-2xl p-4 flex flex-col items-center text-center gap-3">
            <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            <p className="text-xs font-bold text-emerald-100 leading-relaxed">{successMsg}</p>
            <p className="text-[11px] text-slate-300">
              Una vez habilitado tu correo, abre este enlace desde tu Android para aceptar como verificador y descargar EraSpin:
            </p>
            <a
              href={PLAY_ALPHA_TESTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir Google Play Alpha
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                Tu Gmail de Google Play *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@gmail.com"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
                Tu Nombre / Apodo (opcional)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Carlos"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{submitting ? 'Registrando...' : 'Solicitar Acceso a la Alpha'}</span>
            </button>

            <a
              href={PLAY_ALPHA_TESTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-center text-[11px] text-cyan-300 hover:text-cyan-200 underline flex items-center justify-center gap-1 pt-0.5"
            >
              <span>¿Ya te dimos acceso? Descargar en Google Play</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </form>
        )}
      </div>
    </div>
  );
};

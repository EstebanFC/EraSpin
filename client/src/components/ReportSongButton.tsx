import React, { useState, useEffect } from 'react';
import { Flag, X, CheckCircle2, Send } from 'lucide-react';
import { getApiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

interface ReportSongButtonProps {
  songId?: number | null;
  songTitle?: string;
  songArtist?: string;
  songYear?: number;
  compact?: boolean;
}

const REPORT_REASONS = [
  { id: 'wrong_year', label: 'Año incorrecto' },
  { id: 'no_audio', label: 'No se escuchó el audio' },
  { id: 'wrong_info', label: 'Título o artista incorrecto' },
  { id: 'other', label: 'Otro problema' },
] as const;

export const ReportSongButton: React.FC<ReportSongButtonProps> = ({
  songId,
  songTitle,
  songArtist,
  songYear,
  compact = false,
}) => {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>('wrong_year');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSubmitted(false);
    setOpen(false);
    setNote('');
    setError(null);
  }, [songId]);

  if (!songId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submitted) return;
    setSubmitting(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(getApiUrl(`/api/songs/${songId}/report`), {
        method: 'POST',
        headers,
        body: JSON.stringify({ reason, note: note.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setError(data?.error || 'No se pudo enviar el reporte.');
      } else {
        setSubmitted(true);
        setTimeout(() => setOpen(false), 1100);
      }
    } catch {
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={submitted}
        className={`inline-flex items-center gap-1 rounded-lg border transition active:scale-95 ${
          submitted
            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 cursor-default'
            : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/80 text-slate-400 hover:text-amber-300'
        } ${compact ? 'px-2 py-1 text-[10px] font-bold' : 'px-2.5 py-1 text-[11px] font-semibold'}`}
        title="Reportar año incorrecto o problema de audio"
      >
        {submitted ? <CheckCircle2 className="w-3 h-3" /> : <Flag className="w-3 h-3" />}
        <span>{submitted ? 'Reportada' : 'Reportar canción'}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[380px] bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">Reportar canción</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {songTitle && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                <div className="font-bold text-slate-100 truncate">{songTitle}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {songArtist || 'Artista'} {songYear ? `• ${songYear}` : ''}
                </div>
              </div>
            )}

            {submitted ? (
              <div className="py-5 text-center flex flex-col items-center gap-2 text-emerald-300">
                <CheckCircle2 className="w-8 h-8" />
                <p className="text-xs font-bold">¡Gracias! Revisaremos esta canción pronto.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <div className="grid grid-cols-1 gap-1.5">
                  {REPORT_REASONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReason(opt.id)}
                      className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                        reason === opt.id
                          ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={240}
                  placeholder="Detalle opcional (ej. salió en 1998, no 2005)"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />

                {error && <p className="text-xs text-rose-300">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Enviando...' : 'Enviar reporte'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};

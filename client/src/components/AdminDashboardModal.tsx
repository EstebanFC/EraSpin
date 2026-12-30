import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Shield,
  Users,
  Flag,
  Smartphone,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Save,
  Loader2,
  Bell,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    active24h: number;
    active7d: number;
    activeSongs: number;
    totalDailyRuns: number;
    totalBetaTesters: number;
    pendingReports: number;
    pushDevices?: number;
    pushConfigured?: boolean;
    latestAppVersion?: string;
    quietHours?: {
      timezone: string;
      activeStartHour: number;
      activeEndHour: number;
      currentHour: number;
      isQuietHoursNow: boolean;
    };
  };
  pendingScheduledPushes?: Array<{
    id: number;
    target_version: string;
    custom_message: string | null;
    created_at: string;
  }>;
  recentUsers: Array<{
    id: number;
    username: string;
    tag_code: string;
    display_name: string;
    email: string;
    avatar: string;
    level: number;
    xp: number;
    games_played: number;
    games_won: number;
    solo_best_score: number;
    last_connection: string | null;
    created_at: string;
  }>;
  betaTesters: Array<{
    id: number;
    email: string;
    name: string | null;
    created_at: string;
  }>;
  songReports: Array<{
    id: number;
    song_id: number;
    reason: string;
    note: string | null;
    created_at: string;
    title: string;
    artist: string;
    release_year: number;
    reporter_username: string | null;
  }>;
}

function fmtTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-MX', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminDashboardModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<'overview' | 'testers' | 'reports'>('overview');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [editYears, setEditYears] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notifyVer, setNotifyVer] = useState('');
  const [notifyMsg, setNotifyMsg] = useState('');
  const [respectQuietHours, setRespectQuietHours] = useState(true);
  const [notifying, setNotifying] = useState(false);
  const [notifyFeedback, setNotifyFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/overview');
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error || 'No se pudo cargar el panel admin.');
      } else {
        setData(json);
        if (json.stats?.latestAppVersion) {
          setNotifyVer((prev) => prev || json.stats.latestAppVersion);
        }
      }
    } catch {
      setError('Error de conexión.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, loadData]);

  if (!isOpen) return null;

  const handleCopyAllTesters = async () => {
    if (!data?.betaTesters?.length) return;
    const text = data.betaTesters.map((t) => t.email).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleUpdateSongYear = async (reportId: number, songId: number) => {
    const raw = editYears[reportId];
    const year = Number(raw);
    if (!Number.isInteger(year) || year < 1940 || year > 2030) return;
    setBusyId(reportId);
    try {
      const res = await authFetch(`/api/admin/songs/${songId}`, {
        method: 'PATCH',
        body: JSON.stringify({ release_year: year, clearReports: true }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDismissReport = async (reportId: number) => {
    setBusyId(reportId);
    try {
      const res = await authFetch(`/api/admin/reports/${reportId}`, { method: 'DELETE' });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSendUpdatePush = async () => {
    if (notifying) return;
    setNotifying(true);
    setNotifyFeedback(null);
    try {
      const res = await authFetch('/api/admin/notify-update', {
        method: 'POST',
        body: JSON.stringify({
          version: notifyVer.trim() || data?.stats.latestAppVersion || '1.1.6',
          message: notifyMsg.trim() || undefined,
          respectQuietHours,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setNotifyFeedback({ ok: true, text: json.message || 'Notificación enviada.' });
        setNotifyMsg('');
        await loadData();
      } else {
        setNotifyFeedback({ ok: false, text: json?.error || 'No se pudo enviar la notificación.' });
      }
    } catch {
      setNotifyFeedback({ ok: false, text: 'Error de red enviando notificación.' });
    } finally {
      setNotifying(false);
    }
  };

  const handleCancelScheduledPush = async (jobId: number) => {
    try {
      const res = await authFetch(`/api/admin/notify-update/${jobId}`, { method: 'DELETE' });
      if (res.ok) {
        setNotifyFeedback({ ok: true, text: 'Envío programado cancelado.' });
        await loadData();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[620px] max-h-[88dvh] bg-slate-900 border border-purple-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-400" />
            <h3 className="text-sm sm:text-base font-black text-white">Panel Admin — EraSpin</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadData}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Actualizar"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
              tab === 'overview' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Usuarios</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('testers')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
              tab === 'testers' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Alpha ({data?.stats.totalBetaTesters ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
              tab === 'reports' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Reportes ({data?.stats.pendingReports ?? 0})</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3">
          {loading && !data ? (
            <div className="py-12 flex flex-col items-center gap-2 text-slate-400 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
              Cargando datos en vivo...
            </div>
          ) : error ? (
            <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded-2xl p-3 text-xs">
              {error}
            </div>
          ) : (
            data && (
              <>
                {tab === 'overview' && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                        <div className="text-lg font-black text-white">{data.stats.totalUsers}</div>
                        <div className="text-[10px] text-slate-400">Usuarios</div>
                      </div>
                      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                        <div className="text-lg font-black text-emerald-400">{data.stats.active24h}</div>
                        <div className="text-[10px] text-slate-400">Activos (24h)</div>
                      </div>
                      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                        <div className="text-lg font-black text-amber-300">{data.stats.totalDailyRuns}</div>
                        <div className="text-[10px] text-slate-400">Retos Diarios</div>
                      </div>
                      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                        <div className="text-lg font-black text-cyan-300">{data.stats.activeSongs}</div>
                        <div className="text-[10px] text-slate-400">Canciones</div>
                      </div>
                    </div>

                    {/* Push Update Broadcast Card */}
                    <div className="bg-slate-950/85 border border-cyan-500/35 rounded-2xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-black text-cyan-200 flex items-center gap-1.5">
                          <Bell className="w-3.5 h-3.5 text-cyan-400" />
                          Notificar Actualización Push ({data.stats.pushDevices ?? 0} disp.)
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            data.stats.pushConfigured
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                              : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                          }`}
                        >
                          {data.stats.pushConfigured ? 'FCM Activo' : 'Falta Firebase JSON'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={notifyVer}
                          onChange={(e) => setNotifyVer(e.target.value)}
                          placeholder="1.1.6"
                          className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white"
                        />
                        <input
                          type="text"
                          value={notifyMsg}
                          onChange={(e) => setNotifyMsg(e.target.value)}
                          placeholder="Mensaje opcional..."
                          className="col-span-2 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer select-none px-0.5">
                        <span className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={respectQuietHours}
                            onChange={(e) => setRespectQuietHours(e.target.checked)}
                            className="accent-cyan-400 rounded"
                          />
                          <span>
                            Respetar horario (9:00 AM – 9:00 PM MX)
                          </span>
                        </span>
                        {data.stats.quietHours?.isQuietHoursNow && (
                          <span className="text-[10px] font-bold text-amber-300">
                            🌙 Horario nocturno
                          </span>
                        )}
                      </label>
                      <button
                        type="button"
                        onClick={handleSendUpdatePush}
                        disabled={notifying}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {notifying
                          ? 'Procesando...'
                          : respectQuietHours && data.stats.quietHours?.isQuietHoursNow
                            ? '⏰ Programar Alerta para las 9:00 AM'
                            : 'Enviar Alerta Ahora a Desactualizados'}
                      </button>
                      {data.pendingScheduledPushes && data.pendingScheduledPushes.length > 0 && (
                        <div className="space-y-1 pt-1 border-t border-slate-800/80">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            Programados para las 9:00 AM ({data.pendingScheduledPushes.length})
                          </div>
                          {data.pendingScheduledPushes.map((job) => (
                            <div
                              key={job.id}
                              className="flex items-center justify-between gap-2 bg-slate-900/90 border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="min-w-0">
                                <span className="font-mono font-bold text-amber-200">v{job.target_version}</span>
                                {job.custom_message && (
                                  <span className="text-slate-400 ml-1.5 truncate">— {job.custom_message}</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCancelScheduledPush(job.id)}
                                className="text-[10px] font-bold text-rose-300 hover:text-rose-200 shrink-0 px-2 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/30"
                              >
                                Cancelar
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {notifyFeedback && (
                        <div
                          className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border ${
                            notifyFeedback.ok
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                          }`}
                        >
                          {notifyFeedback.text}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Últimas conexiones
                      </div>
                      {data.recentUsers.map((u) => (
                        <div
                          key={u.id}
                          className="bg-slate-950/75 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">
                              {u.avatar} {u.display_name}{' '}
                              <span className="font-mono text-[10px] text-slate-400">
                                ({u.username}#{u.tag_code})
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[10px] font-bold text-cyan-300">
                              Nv.{u.level} • {u.games_won}W • ♾️{u.solo_best_score}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {fmtTime(u.last_connection || u.created_at)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {tab === 'testers' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-300">
                        Interesados en Google Play Alpha ({data.betaTesters.length})
                      </span>
                      <button
                        type="button"
                        disabled={data.betaTesters.length === 0}
                        onClick={handleCopyAllTesters}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-[11px] flex items-center gap-1"
                      >
                        {copiedEmails ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedEmails ? '¡Copiados!' : 'Copiar todos los Gmail'}
                      </button>
                    </div>

                    {data.betaTesters.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        Aún no hay registros desde el botón Alpha de la web.
                      </p>
                    ) : (
                      data.betaTesters.map((t) => (
                        <div
                          key={t.id}
                          className="bg-slate-950/75 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-mono font-bold text-emerald-300 truncate">{t.email}</div>
                            {t.name && <div className="text-[10px] text-slate-400">{t.name}</div>}
                          </div>
                          <span className="text-[10px] text-slate-500 shrink-0">{fmtTime(t.created_at)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {tab === 'reports' && (
                  <div className="space-y-2">
                    {data.songReports.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        ¡Sin reportes pendientes! Todas las canciones están al día.
                      </p>
                    ) : (
                      data.songReports.map((rep) => (
                        <div
                          key={rep.id}
                          className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3 flex flex-col gap-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">
                                #{rep.song_id} • {rep.title} ({rep.release_year})
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">{rep.artist}</div>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 shrink-0">
                              {rep.reason}
                            </span>
                          </div>

                          {rep.note && (
                            <p className="text-[11px] text-amber-100/90 bg-slate-900 rounded-lg px-2.5 py-1.5">
                              “{rep.note}”
                            </p>
                          )}

                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="number"
                              min={1940}
                              max={2030}
                              value={editYears[rep.id] ?? String(rep.release_year)}
                              onChange={(e) =>
                                setEditYears((prev) => ({ ...prev, [rep.id]: e.target.value }))
                              }
                              className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white outline-none focus:border-amber-400"
                            />
                            <button
                              type="button"
                              disabled={busyId === rep.id}
                              onClick={() => handleUpdateSongYear(rep.id, rep.song_id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 disabled:opacity-50"
                            >
                              <Save className="w-3 h-3" /> Guardar año
                            </button>
                            <button
                              type="button"
                              disabled={busyId === rep.id}
                              onClick={() => handleDismissReport(rep.id)}
                              className="ml-auto px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white font-bold text-[11px] flex items-center gap-1 disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" /> Resolver
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
};

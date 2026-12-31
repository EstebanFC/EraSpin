import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  Flag,
  Smartphone,
  Globe,
  Tv,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Save,
  Loader2,
  Bell,
  Send,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { AvatarVisual } from '../components/AvatarVisual';
import { useAuth } from '../context/AuthContext';

interface AdminUserEntry {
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
  is_test_account?: number;
  platform?: string | null;
  app_version?: string | null;
  has_push?: number;
  has_mobile_app?: number;
}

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
    mobileAppUsers?: number;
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
  recentUsers: AdminUserEntry[];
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

export const AdminScreen: React.FC = () => {
  const { user, authFetch } = useAuth();
  const [tab, setTab] = useState<'overview' | 'testers' | 'reports'>('overview');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'app' | 'web'>('all');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [editYears, setEditYears] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);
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
    if (user?.isAdmin) {
      loadData();
    }
  }, [user?.isAdmin, loadData]);

  if (!user?.isAdmin) {
    return (
      <MobileContainer variant="hub" className="px-5 pt-10 pb-28 items-center justify-center text-center">
        <Shield className="w-10 h-10 text-rose-400 mb-2" />
        <p className="text-sm font-bold text-slate-300">Acceso restringido a administradores.</p>
      </MobileContainer>
    );
  }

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

  const handleDeleteUser = async (targetUserId: number) => {
    setBusyId(targetUserId);
    try {
      const res = await authFetch(`/api/admin/users/${targetUserId}`, { method: 'DELETE' });
      if (res.ok) {
        setConfirmDeleteUserId(null);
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

  const filteredUsers = (data?.recentUsers || []).filter((u) => {
    const hasApp = Boolean(u.has_mobile_app);
    if (platformFilter === 'app') return hasApp;
    if (platformFilter === 'web') return !hasApp;
    return true;
  });

  const appUsersCount = (data?.recentUsers || []).filter((u) => Boolean(u.has_mobile_app)).length;
  const webUsersCount = (data?.recentUsers || []).length - appUsersCount;

  const renderPlatformBadge = (u: AdminUserEntry) => {
    const plat = (u.platform || '').toLowerCase();
    const ver = u.app_version ? ` v${u.app_version}` : '';
    if (plat === 'android') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
          <Smartphone className="w-2.5 h-2.5" />
          Android{ver}
        </span>
      );
    }
    if (plat === 'ios') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold">
          <Smartphone className="w-2.5 h-2.5" />
          iOS{ver}
        </span>
      );
    }
    if (plat === 'tv') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-500/15 border border-purple-400/40 text-purple-200 text-[10px] font-bold">
          <Tv className="w-2.5 h-2.5" />
          TV{ver}
        </span>
      );
    }
    if (plat === 'web') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-semibold">
          <Globe className="w-2.5 h-2.5" />
          Web
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-500 text-[10px] font-semibold">
        Sin registro
      </span>
    );
  };

  return (
    <MobileContainer variant="hub" className="px-4 sm:px-8 pt-5 pb-28 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-purple-600/20 border border-purple-400/40 flex items-center justify-center text-purple-300">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white leading-tight">Panel Admin</h1>
            <p className="text-[11px] text-slate-400">
              Usuarios, instalaciones de app, Push y reportes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white active:scale-95 transition"
          title="Actualizar datos"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
        </button>
      </div>

      {/* Section Tabs */}
      <div className="grid grid-cols-3 bg-slate-900 p-1 rounded-2xl border border-slate-800 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            tab === 'overview' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Usuarios</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('testers')}
          className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            tab === 'testers' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Alpha ({data?.stats.totalBetaTesters ?? 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`py-2 rounded-xl flex items-center justify-center gap-1 transition ${
            tab === 'reports' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Reportes ({data?.stats.pendingReports ?? 0})</span>
        </button>
      </div>

      {loading && !data ? (
        <div className="py-16 flex flex-col items-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
          Cargando panel en vivo...
        </div>
      ) : error ? (
        <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded-2xl p-3.5 text-xs">
          {error}
        </div>
      ) : (
        data && (
          <>
            {tab === 'overview' && (
              <>
                {/* Live KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
                    <div className="text-lg font-black text-white">{data.stats.totalUsers}</div>
                    <div className="text-[10px] text-slate-400">Usuarios</div>
                  </div>
                  <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-3">
                    <div className="text-lg font-black text-emerald-300 flex items-center gap-1">
                      <Smartphone className="w-4 h-4" />
                      {data.stats.mobileAppUsers ?? appUsersCount}
                    </div>
                    <div className="text-[10px] text-emerald-200/80 font-semibold">Con App Móvil</div>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
                    <div className="text-lg font-black text-cyan-300">{data.stats.active24h}</div>
                    <div className="text-[10px] text-slate-400">Activos (24h)</div>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
                    <div className="text-lg font-black text-amber-300">{data.stats.totalDailyRuns}</div>
                    <div className="text-[10px] text-slate-400">Retos Diarios</div>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 col-span-2 sm:col-span-1">
                    <div className="text-lg font-black text-pink-300">{data.stats.activeSongs}</div>
                    <div className="text-[10px] text-slate-400">Canciones</div>
                  </div>
                </div>

                {/* Push Update Broadcast + User Roster — 2 columns on PC */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Push Update Broadcast & Scheduler Card */}
                <div className="lg:col-span-5 lg:sticky lg:top-4 bg-slate-900/90 border border-cyan-500/35 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs font-black text-cyan-200 flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-cyan-400" />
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
                      className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-mono text-white"
                    />
                    <input
                      type="text"
                      value={notifyMsg}
                      onChange={(e) => setNotifyMsg(e.target.value)}
                      placeholder="Mensaje opcional..."
                      className="col-span-2 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white"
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
                      <span>Respetar horario (9:00 AM – 9:00 PM MX)</span>
                    </span>
                    {data.stats.quietHours?.isQuietHoursNow && (
                      <span className="text-[10px] font-bold text-amber-300">🌙 Horario nocturno</span>
                    )}
                  </label>

                  <button
                    type="button"
                    onClick={handleSendUpdatePush}
                    disabled={notifying}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {notifying
                      ? 'Procesando...'
                      : respectQuietHours && data.stats.quietHours?.isQuietHoursNow
                        ? '⏰ Programar Alerta para las 9:00 AM'
                        : 'Enviar Alerta Ahora a Desactualizados'}
                  </button>

                  {data.pendingScheduledPushes && data.pendingScheduledPushes.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Programados para las 9:00 AM ({data.pendingScheduledPushes.length})
                      </div>
                      {data.pendingScheduledPushes.map((job) => (
                        <div
                          key={job.id}
                          className="flex items-center justify-between gap-2 bg-slate-950/90 border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-[11px]"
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
                      className={`text-[11px] font-semibold px-2.5 py-2 rounded-xl border ${
                        notifyFeedback.ok
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                          : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                      }`}
                    >
                      {notifyFeedback.text}
                    </div>
                  )}
                </div>

                {/* User Roster with Platform Filter */}
                <div className="lg:col-span-7 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Jugadores ({filteredUsers.length})
                    </div>
                    <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setPlatformFilter('all')}
                        className={`px-2.5 py-1 rounded-lg transition ${
                          platformFilter === 'all' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Todos ({data.recentUsers.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformFilter('app')}
                        className={`px-2.5 py-1 rounded-lg transition ${
                          platformFilter === 'app' ? 'bg-emerald-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        📱 Con App ({appUsersCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformFilter('web')}
                        className={`px-2.5 py-1 rounded-lg transition ${
                          platformFilter === 'web' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        🌐 Web ({webUsersCount})
                      </button>
                    </div>
                  </div>

                  {filteredUsers.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6 bg-slate-900/50 rounded-2xl border border-slate-800">
                      Sin jugadores en este filtro todavía.
                    </p>
                  ) : (
                    filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="bg-slate-900/85 border border-slate-800 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="mt-0.5 shrink-0">
                            <AvatarVisual avatar={u.avatar || '🎵'} svgSizeClass="w-7 h-7" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                              <span>{u.display_name}</span>
                              <span className="font-mono text-[10px] text-slate-400">
                                ({u.username}#{u.tag_code})
                              </span>
                              {u.is_test_account === 1 && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300">
                                  TEST
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              {renderPlatformBadge(u)}
                              {u.has_push === 1 && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[10px] font-bold">
                                  <Bell className="w-2.5 h-2.5" />
                                  Push
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <div className="text-[10px] font-bold text-cyan-300">
                              Nv.{u.level} • {u.games_won}W • ♾️{u.solo_best_score}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {fmtTime(u.last_connection || u.created_at)}
                            </div>
                          </div>
                          {u.id !== user.id && (
                            confirmDeleteUserId === u.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={busyId === u.id}
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black"
                                >
                                  Sí
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.id)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition"
                                title="Eliminar cuenta"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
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
                  <p className="text-xs text-slate-500 py-8 text-center bg-slate-900/50 rounded-2xl border border-slate-800">
                    Aún no hay registros desde el botón Alpha de la web.
                  </p>
                ) : (
                  data.betaTesters.map((t) => (
                    <div
                      key={t.id}
                      className="bg-slate-900/85 border border-slate-800 rounded-xl px-3 py-2.5 flex items-center justify-between text-xs"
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
                  <p className="text-xs text-slate-500 py-8 text-center bg-slate-900/50 rounded-2xl border border-slate-800">
                    ¡Sin reportes pendientes! Todas las canciones están al día.
                  </p>
                ) : (
                  data.songReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3 flex flex-col gap-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            #{rep.song_id} • {rep.title} ({rep.release_year})
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {rep.artist}
                            {rep.reporter_username ? ` • por ${rep.reporter_username}` : ''}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 shrink-0">
                          {rep.reason}
                        </span>
                      </div>
                      {rep.note && (
                        <div className="text-[11px] text-slate-300 bg-slate-950/80 rounded-xl px-2.5 py-1.5">
                          “{rep.note}”
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1940}
                            max={2030}
                            value={editYears[rep.id] ?? String(rep.release_year)}
                            onChange={(e) =>
                              setEditYears((prev) => ({ ...prev, [rep.id]: e.target.value }))
                            }
                            className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white"
                          />
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() => handleUpdateSongYear(rep.id, rep.song_id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 disabled:opacity-50"
                          >
                            <Save className="w-3 h-3" /> Guardar año
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === rep.id}
                          onClick={() => handleDismissReport(rep.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white text-[11px] font-bold flex items-center gap-1"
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
    </MobileContainer>
  );
};

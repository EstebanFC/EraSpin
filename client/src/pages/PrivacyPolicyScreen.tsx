import React, { useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Trash2,
  Lock,
  AlertTriangle,
  Database,
  Music2,
  Users,
  CheckCircle2,
  LogIn,
  FileText,
} from 'lucide-react';
import { MobileContainer } from '../components/MobileContainer';
import { useAuth } from '../context/AuthContext';

export type LegalPageMode = 'privacy' | 'terms' | 'delete_account';

interface PrivacyPolicyScreenProps {
  mode: LegalPageMode;
  onSwitchMode: (next: LegalPageMode) => void;
  onBack: () => void;
}

export const PrivacyPolicyScreen: React.FC<PrivacyPolicyScreenProps> = ({
  mode,
  onSwitchMode,
  onBack,
}) => {
  const { user, isAuthenticated, deleteAccount, exitGuestToAuth } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletedSuccess, setDeletedSuccess] = useState(false);

  const requiresPassword = user?.hasPassword !== false;

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (requiresPassword && !password) return;
    if (!requiresPassword && confirmText.trim().toUpperCase() !== 'ELIMINAR') return;

    setError(null);
    setSubmitting(true);
    const res = await deleteAccount(
      requiresPassword ? { password } : { confirmText: confirmText.trim().toUpperCase() }
    );
    setSubmitting(false);
    if (res.success) {
      setDeletedSuccess(true);
      setPassword('');
      setConfirmText('');
    } else {
      setError(res.error || 'No se pudo eliminar la cuenta.');
    }
  };

  return (
    <MobileContainer variant="hub" className="px-5 sm:px-8 py-6 gap-5 pb-14">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 border-b border-slate-800">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>

        <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 p-1 rounded-xl">
          <button
            onClick={() => onSwitchMode('privacy')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
              mode === 'privacy'
                ? 'bg-pink-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Privacidad
          </button>
          <button
            onClick={() => onSwitchMode('terms')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
              mode === 'terms'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Términos
          </button>
          <button
            onClick={() => onSwitchMode('delete_account')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
              mode === 'delete_account'
                ? 'bg-rose-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Eliminar
          </button>
        </div>
      </header>

      {mode === 'privacy' ? (
        <article className="flex flex-col gap-5 text-slate-300 text-xs sm:text-sm leading-relaxed">
          <div className="bg-gradient-to-br from-slate-900 via-purple-950/40 to-slate-900 border border-purple-500/30 rounded-3xl p-5 sm:p-6">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Documento Oficial
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Política de Privacidad de EraSpin
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Última actualización: diciembre 2026 • Aplica a EraSpin Web, EraSpin Android, EraSpin iOS/macOS y EraSpin TV.
            </p>
          </div>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              1. Datos que recopilamos
            </h2>
            <p>
              Puedes jugar EraSpin en <strong>Modo Invitado</strong> sin crear cuenta ni proporcionar datos personales. Si decides registrarte, recopilamos únicamente la información necesaria para tu perfil y funciones sociales:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li><strong>Credenciales de cuenta:</strong> nombre de usuario, correo electrónico y contraseña almacenada exclusivamente en formato hash seguro (<code>scrypt</code> con sal aleatoria única).</li>
              <li><strong>Perfil de jugador:</strong> apodo visible, avatar elegido, código identificador (<code>usuario#1234</code>), nivel, experiencia (XP), partidas jugadas, victorias y rachas.</li>
              <li><strong>Actividad social:</strong> lista de amigos, solicitudes de amistad e invitaciones temporales a salas de juego.</li>
            </ul>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-pink-400" />
              2. Cómo usamos tu información
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Autenticar tu sesión y sincronizar tu progreso entre dispositivos.</li>
              <li>Permitirte agregar amigos, ver quién está conectado y enviar invitaciones a salas en tiempo real.</li>
              <li>Proteger las cuentas contra accesos no autorizados mediante límites de intentos y tokens de sesión revocables.</li>
            </ul>
            <p className="text-emerald-300/90 font-semibold pt-1">
              EraSpin NO vende, alquila ni comparte tus datos personales con terceros con fines publicitarios.
            </p>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Music2 className="w-4 h-4 text-amber-400" />
              3. Fragmentos de audio y contenido de terceros
            </h2>
            <p>
              Los fragmentos de audio de 30 segundos y portadas utilizadas en el juego se reproducen en streaming directamente desde servicios públicos de vista previa (iTunes / Apple Music). EraSpin no descarga ni redistribuye archivos de audio completos en tu dispositivo.
            </p>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-purple-400" />
              4. Retención y seguridad
            </h2>
            <p>
              Todas las comunicaciones entre la aplicación y nuestros servidores se realizan mediante conexiones cifradas HTTPS/WSS. Conservamos los datos de tu cuenta únicamente mientras la mantengas activa. Al cerrar sesión, tu token activo se revoca de inmediato en el servidor.
            </p>
          </section>

          <section className="bg-rose-950/25 border border-rose-500/35 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-400" />
              5. Eliminación de cuenta y derechos del usuario
            </h2>
            <p>
              Puedes eliminar permanentemente tu cuenta y todos tus datos asociados en cualquier momento desde la pestaña <strong>Perfil &gt; Eliminar mi cuenta</strong> dentro de la aplicación, o directamente desde nuestra página pública de eliminación.
            </p>
            <button
              onClick={() => onSwitchMode('delete_account')}
              className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition active:scale-95"
            >
              <Trash2 className="w-4 h-4" />
              Ir a Eliminación de Cuenta
            </button>
          </section>

          <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400">
            <strong className="text-slate-200">6. Contacto y soporte:</strong> Si tienes preguntas sobre privacidad o requieres asistencia con tus datos, escríbenos a{' '}
            <a
              href="mailto:eraspin.support@gmail.com"
              className="text-cyan-400 underline font-semibold"
            >
              eraspin.support@gmail.com
            </a>{' '}
            o abre una solicitud en{' '}
            <a
              href="https://github.com/EstebanFC/EraSpin/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 underline"
            >
              github.com/EstebanFC/EraSpin
            </a>
            .
          </section>
        </article>
      ) : mode === 'terms' ? (
        <article className="flex flex-col gap-5 text-slate-300 text-xs sm:text-sm leading-relaxed">
          <div className="bg-gradient-to-br from-purple-950/50 via-slate-900 to-slate-900 border border-purple-500/40 rounded-3xl p-5 sm:p-6">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-purple-300 bg-purple-500/15 border border-purple-500/30 px-2.5 py-1 rounded-full mb-2.5">
              <FileText className="w-3.5 h-3.5" /> Condiciones de Uso
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Términos de Uso de EraSpin
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Última actualización: diciembre 2026 • Uso gratuito con fines de entretenimiento social.
            </p>
          </div>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
            <h2 className="text-sm sm:text-base font-black text-white">1. Aceptación y uso apropiado</h2>
            <p>
              Al usar EraSpin aceptas respetar a otros jugadores. No está permitido utilizar nombres de usuario o apodos ofensivos, suplantar identidades, abusar del sistema de invitaciones ni intentar manipular el funcionamiento del juego.
            </p>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
            <h2 className="text-sm sm:text-base font-black text-white">2. Moderación y bloqueo</h2>
            <p>
              Puedes bloquear en cualquier momento a cualquier usuario desde la pestaña <strong>Amigos</strong> para impedir que te encuentre, envíe solicitudes o te invite a partidas. Nos reservamos el derecho de suspender cuentas que infrinjan estas normas.
            </p>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
            <h2 className="text-sm sm:text-base font-black text-white">3. Contenido musical y propiedad intelectual</h2>
            <p>
              EraSpin reproduce exclusivamente fragmentos oficiales de vista previa (30 segundos) en streaming provistos por iTunes / Apple Music. Todos los derechos de autor de las canciones y portadas pertenecen a sus respectivos artistas y sellos discográficos.
            </p>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
            <h2 className="text-sm sm:text-base font-black text-white">4. Actualizaciones y disponibilidad</h2>
            <p>
              Para mantener la compatibilidad en partidas multijugador, algunas actualizaciones pueden ser obligatorias. Puedes eliminar tu cuenta en cualquier momento sin costo.
            </p>
          </section>
        </article>
      ) : (
        <article className="flex flex-col gap-5 text-slate-300 text-xs sm:text-sm leading-relaxed">
          <div className="bg-gradient-to-br from-rose-950/50 via-slate-900 to-slate-900 border border-rose-500/40 rounded-3xl p-5 sm:p-6">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 rounded-full mb-2.5">
              <Trash2 className="w-3.5 h-3.5" /> Gestión de Datos
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Eliminación de Cuenta de EraSpin
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              El borrado es inmediato, permanente e irreversible.
            </p>
          </div>

          <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm font-black text-white">¿Qué datos se eliminan permanentemente?</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Tu usuario, correo electrónico, apodo, avatar y credenciales de acceso.</li>
              <li>Todas tus sesiones activas en todos tus dispositivos.</li>
              <li>Tu lista de amigos, solicitudes pendientes e invitaciones a partidas.</li>
              <li>Tu nivel, experiencia (XP), historial de partidas ganadas y rachas.</li>
            </ul>
            <p className="text-xs text-slate-400 pt-1">
              No retenemos copias ocultas de tu cuenta tras confirmar la eliminación.
            </p>
          </section>

          {deletedSuccess ? (
            <div className="bg-emerald-950/40 border border-emerald-500/50 rounded-2xl p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h2 className="text-lg font-black text-white">Cuenta eliminada con éxito</h2>
              <p className="text-xs text-emerald-200/90">
                Tu perfil, correo, sesiones, amigos y estadísticas han sido borrados de forma permanente.
              </p>
              <button
                onClick={onBack}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl"
              >
                Volver al Inicio
              </button>
            </div>
          ) : isAuthenticated && user ? (
            <form
              onSubmit={handleDeleteSubmit}
              className="bg-slate-900/90 border border-rose-500/40 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-2.5 text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  Estás a punto de eliminar permanentemente la cuenta <strong>{user.friendTag}</strong> ({user.email}). Esta acción no se puede deshacer.
                </span>
              </div>

              {requiresPassword ? (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    Confirma con tu contraseña actual
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña actual"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    Escribe <span className="text-rose-400 font-mono">ELIMINAR</span> para confirmar
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="ELIMINAR"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono uppercase outline-none"
                  />
                </div>
              )}

              {error && (
                <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-xl px-3 py-2">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  submitting ||
                  (requiresPassword
                    ? password.length < 6
                    : confirmText.trim().toUpperCase() !== 'ELIMINAR')
                }
                className="w-full bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition"
              >
                <Trash2 className="w-4 h-4" />
                {submitting ? 'Eliminando cuenta...' : 'Confirmar y Eliminar Mi Cuenta Permanentemente'}
              </button>
            </form>
          ) : (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-black text-white">Cómo eliminar tu cuenta ahora</h2>
              <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm">
                <li>Inicia sesión con la cuenta que deseas eliminar.</li>
                <li>Ve a la pestaña <strong>Perfil</strong> (o vuelve a esta página <code>/delete-account</code>).</li>
                <li>Pulsa <strong>Eliminar mi cuenta</strong> e ingresa tu contraseña actual para confirmar.</li>
              </ol>
              <button
                onClick={() => {
                  exitGuestToAuth();
                  onBack();
                }}
                className="mt-2 inline-flex items-center gap-2 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition"
              >
                <LogIn className="w-4 h-4" />
                Iniciar sesión para eliminar cuenta
              </button>
            </div>
          )}
        </article>
      )}
    </MobileContainer>
  );
};

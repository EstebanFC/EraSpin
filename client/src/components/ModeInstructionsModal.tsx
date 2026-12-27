import React, { useState } from 'react';
import { HelpCircle, X, BookOpen, Trophy, Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import { PartyGameMode, RumbleVariant } from '../types';

export type AnyGameModeId = PartyGameMode | RumbleVariant;

export interface ModeInstructions {
  title: string;
  subtitle: string;
  goal: string;
  steps: string[];
  tip: string;
}

export const MODE_INSTRUCTIONS: Record<AnyGameModeId, ModeInstructions> = {
  classic: {
    title: 'Modo Clásico',
    subtitle: 'Línea de tiempo cronológica (Pass & Play)',
    goal: 'Sé el primero en completar la meta de cartas correctas en tu línea del tiempo.',
    steps: [
      'Cada jugador empieza con 1 canción revelada como punto de referencia.',
      'En tu turno, escucha el fragmento de 30s y elige si la canción salió ANTES, ENTRE o DESPUÉS de las que ya tienes.',
      'Si aciertas el orden cronológico, la carta se queda en tu línea; si fallas, pasa al siguiente jugador.',
      'Bonus: si adivinas el título y artista exactos en Trivia, ganas 1 instrumento (3 instrumentos = pista de década o comodín).',
    ],
    tip: 'Si dos canciones son del mismo año exacto, ubicarla a cualquiera de los dos lados cuenta como acierto.',
  },
  survival: {
    title: 'Supervivencia (Live Party)',
    subtitle: 'Todos juegan a la vez • 3 Vidas',
    goal: 'Mantente con vida hasta ser el último jugador en pie.',
    steps: [
      'Todos escuchan la misma canción simultáneamente y tienen 25 segundos para fijar su posición.',
      'Acertar suma la carta a tu timeline y te da puntos; fallar o no responder a tiempo te resta 1 vida ❤️.',
      'Cuando pierdes todas tus vidas quedas eliminado; gana quien sobreviva al final.',
    ],
    tip: 'Con 3 instrumentos ganados en Trivia puedes recuperar +1 vida extra en momentos críticos.',
  },
  race: {
    title: 'Carrera de Cartas (Live Party)',
    subtitle: 'Todos a la vez • Meta de cartas',
    goal: 'Sé el primero en alcanzar el número objetivo de cartas correctas.',
    steps: [
      'Todos compiten al mismo tiempo con un temporizador de 25 segundos por canción.',
      'No pierdes vidas al fallar, pero cada acierto te acerca a la meta de cartas.',
      'Gana quien complete primero la meta (si empatan en la misma ronda, decide el puntaje).',
    ],
    tip: 'Asegura primero las canciones obvias y usa tus comodines de 3 instrumentos para cerrar la última carta.',
  },
  bomb: {
    title: 'Bomba de Tiempo',
    subtitle: 'Speedrun de 10 segundos • 3 Vidas',
    goal: 'Sobrevive a la cuenta regresiva relámpago de 10 segundos por canción.',
    steps: [
      'Apenas empieza la música, corre una bomba de solo 10 segundos 💣.',
      'Si colocas mal la canción o la bomba llega a 0 antes de confirmar, explota y pierdes 1 vida.',
      'Gana el último jugador que conserve vidas (o el primero en completar la meta).',
    ],
    tip: 'No dudes demasiado: confía en tu primera intuición del sonido de la época (sintetizadores 80s, autotune 2010s, etc.).',
  },
  steal: {
    title: 'Robo de Épocas',
    subtitle: 'Duelos y robo de cartas rivales',
    goal: 'Arma tu línea del tiempo más rápido robando discos de tus oponentes.',
    steps: [
      'Cada vez que aciertas una canción (o activas el poder de robo), puedes arrebatar 1 carta del timeline de otro jugador.',
      'Los jugadores con instrumentos acumulados pueden defenderse y bloquear robos.',
      'Gana quien alcance primero la meta de cartas en su línea.',
    ],
    tip: 'Robar una carta clave de un año intermedio desarma la estrategia del líder y te acerca directo a la victoria.',
  },
  cursed_decade: {
    title: 'La Década Prohibida',
    subtitle: 'Trampa de década maldita + botón Sabotaje',
    goal: 'Evita colocar canciones de la década maldita y detecta la trampa a tiempo.',
    steps: [
      'Al inicio de cada ronda se anuncia una Década Maldita (ej. 1990–1999).',
      'Si crees que la canción pertenece a esa década maldita, NO la ubiques en el timeline: pulsa el botón 🚨 SABOTAJE.',
      'Si aciertas el sabotaje ganas puntos/bono; si colocas una canción maldita (o pulsas sabotaje por error), recibes penalización.',
    ],
    tip: 'Escucha el estilo de producción antes de tocar el timeline; el sabotaje correcto puede dar la vuelta a la partida.',
  },
  coop_partners: {
    title: 'Pistas Cómplices',
    subtitle: 'Juego por parejas (Oyente y Estratega)',
    goal: 'Coordinen en pareja para ordenar las canciones sin que el estratega oiga la pista.',
    steps: [
      'El Oyente escucha el fragmento (con audífonos o alejado) y puede dar pistas, tararear o describir la época sin decir el año exacto.',
      'El Estratega decide dónde ubicar la carta en la línea del tiempo.',
      'En cada turno cambian roles o suman cartas como equipo hasta llegar a la meta.',
    ],
    tip: 'Pistas como "sonaba en las fiestas de secundaria" o "es de la era del iPod" valen oro sin romper la regla.',
  },
  quantum_jump: {
    title: 'El Salto Cuántico',
    subtitle: 'Años ocultos (???) — Modo Extremo',
    goal: 'Ordena tu línea del tiempo usando pura memoria musical sin ver los años.',
    steps: [
      'Todas las cartas en tu timeline muestran "???" en lugar de su año real.',
      'Debes guiarte únicamente por las portadas, artistas y tu memoria cronológica relativa.',
      'Puedes gastar 1 instrumento de Trivia para iluminar temporalmente los años ocultos en tu turno.',
    ],
    tip: 'Presta mucha atención al orden en que ya están colocadas tus cartas: cada acierto te da un mapa mental de la época.',
  },
};

export const ModeInstructionsCard: React.FC<{ mode: AnyGameModeId; defaultOpen?: boolean }> = ({
  mode,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const info = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.classic;

  return (
    <div className="w-full rounded-2xl bg-slate-950/80 border border-slate-800 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-900/70 transition"
      >
        <span className="flex items-center gap-2 text-xs font-bold text-cyan-300">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          Instrucciones: {info.title}
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-800/80 flex flex-col gap-2 text-[11px] text-slate-300">
          <div className="flex items-start gap-1.5 text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-xl px-2.5 py-2">
            <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Objetivo:</strong> {info.goal}
            </span>
          </div>

          <ol className="list-decimal pl-4 space-y-1 leading-relaxed text-slate-300">
            {info.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>

          <div className="flex items-start gap-1.5 text-cyan-200/90 bg-cyan-500/10 border border-cyan-500/20 rounded-xl px-2.5 py-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
            <span>{info.tip}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const ModeInstructionsModal: React.FC<{
  mode: AnyGameModeId;
  isOpen: boolean;
  onClose: () => void;
}> = ({ mode, isOpen, onClose }) => {
  if (!isOpen) return null;
  const info = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.classic;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] bg-slate-900 border border-cyan-500/40 rounded-3xl p-5 shadow-2xl flex flex-col gap-3.5 max-h-[85dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm font-black text-white leading-tight">{info.title}</h3>
              <p className="text-[11px] text-slate-400">{info.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Cerrar instrucciones"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-start gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Objetivo:</strong> {info.goal}
          </span>
        </div>

        <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-200 leading-relaxed">
          {info.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>

        <div className="flex items-start gap-2 text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-500/25 rounded-2xl p-3">
          <Lightbulb className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <strong>Consejo:</strong> {info.tip}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-black text-xs"
        >
          ¡Entendido, a jugar!
        </button>
      </div>
    </div>
  );
};

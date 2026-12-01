import { getOverallVerdict } from '../game/engine';
import type { Player } from '../game/types';
import { HostCharacter } from './HostCharacter';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onExitToTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Juego en pausa"
      className="fixed inset-0 z-50 bg-[#111111]/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#F4F1EA] border-[4px] border-[#111111] shadow-hard-lg p-5 sm:p-6 flex flex-col gap-4">
        <div className="bg-[#FFE600] border-[3px] border-[#111111] px-3 py-1.5 -rotate-1 self-start">
          <h2 className="font-display text-xl sm:text-2xl uppercase text-[#111111]">
            CORTE COMERCIAL (PAUSA)
          </h2>
        </div>

        <p className="font-bold text-sm text-[#111111]">
          El anfitrión está afilando sus insultos mientras tomas aire.
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full bg-[#00E676] text-[#111111] border-[3px] border-[#111111] btn-mechanical py-2.5 font-display text-base uppercase cursor-pointer"
          >
            REANUDAR SHOW
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full bg-[#FFFFFF] text-[#111111] border-[3px] border-[#111111] btn-mechanical py-2.5 font-display text-base uppercase cursor-pointer"
          >
            REINICIAR PARTIDA
          </button>
          <button
            type="button"
            onClick={onExitToTitle}
            className="w-full bg-[#FF2A2A] text-[#FFFFFF] border-[3px] border-[#111111] btn-mechanical py-2.5 font-display text-base uppercase cursor-pointer"
          >
            SALIR AL TÍTULO
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  players: Player[];
  onPlayAgain: () => void;
  onExitToTitle: () => void;
}

export function GameOverModal({
  players,
  onPlayAgain,
  onExitToTitle,
}: GameOverModalProps) {
  const verdict = getOverallVerdict(players);
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const topPlayer = sortedPlayers[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Veredicto final"
      className="fixed inset-0 z-50 bg-[#111111]/90 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-[#F4F1EA] border-[4px] border-[#111111] shadow-hard-lg p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="bg-[#FF2A2A] text-[#FFFFFF] border-[3px] border-[#111111] px-2.5 py-1 font-display text-xs sm:text-sm uppercase -rotate-1">
            TRANSMISIÓN FINALIZADA
          </span>
          <span className="font-mono-tech text-xs font-bold uppercase text-[#111111]">
            VEREDICTO DEL CONDUCTOR
          </span>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl text-[#111111] uppercase leading-tight">
          {verdict.title}
        </h2>

        <HostCharacter
          mood={verdict.mood}
          dialogue={verdict.roast}
          roundStatus={verdict.mood === 'angry' ? 'wrong' : 'correct'}
          hostRage={verdict.mood === 'angry' ? 100 : 35}
          lastPointsDelta={topPlayer?.score ?? 0}
          compact
        />

        {/* Scoreboard / Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#FFFFFF] border-[3px] border-[#111111] p-2.5 shadow-hard-sm">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[#111111]/70">
              PUNTAJE MÁX
            </div>
            <div className="font-display text-lg sm:text-2xl font-mono-tech text-[#111111]">
              {topPlayer?.score ?? 0}
            </div>
          </div>
          <div className="bg-[#00E676] border-[3px] border-[#111111] p-2.5 shadow-hard-sm">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[#111111]">
              ACIERTOS
            </div>
            <div className="font-display text-lg sm:text-2xl font-mono-tech text-[#111111]">
              {topPlayer?.correctCount ?? 0}
            </div>
          </div>
          <div className="bg-[#FF2A2A] border-[3px] border-[#111111] p-2.5 shadow-hard-sm text-[#FFFFFF]">
            <div className="font-mono-tech text-[10px] font-bold uppercase">
              HUMILLACIONES
            </div>
            <div className="font-display text-lg sm:text-2xl font-mono-tech">
              {topPlayer?.wrongCount ?? 0}
            </div>
          </div>
        </div>

        {sortedPlayers.length > 1 && (
          <div className="bg-[#FFFFFF] border-[3px] border-[#111111] p-2.5 flex flex-col gap-1.5">
            {sortedPlayers.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between font-mono-tech text-xs sm:text-sm font-bold border-b last:border-b-0 border-[#111111]/20 pb-1 last:pb-0"
              >
                <span>
                  #{idx + 1} {p.name}
                </span>
                <span>
                  {p.score} PTS · {p.correctCount}✓ / {p.wrongCount}✗
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 bg-[#FFE600] hover:bg-[#00E676] text-[#111111] border-[4px] border-[#111111] btn-mechanical py-3 font-display text-base uppercase cursor-pointer"
          >
            JUGAR DE NUEVO
          </button>
          <button
            type="button"
            onClick={onExitToTitle}
            className="sm:w-44 bg-[#FFFFFF] text-[#111111] border-[4px] border-[#111111] btn-mechanical py-3 font-display text-sm uppercase cursor-pointer"
          >
            MENÚ PRINCIPAL
          </button>
        </div>
      </div>
    </div>
  );
}

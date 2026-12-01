import { Volume2, VolumeX, Pause, Radio, Mic, MicOff } from 'lucide-react';
import { getFilledTimerBlocks, TIMER_BLOCK_COUNT } from '../game/engine';
import type { Player } from '../game/types';
import type { VoiceStatus } from '../utils/liveAudioClient';

interface TopTickerBarProps {
  roomCode: string;
  currentRound: number;
  totalRounds: number;
  timeRemaining: number;
  secondsPerRound: number;
  players: Player[];
  activePlayerIndex: number;
  muted: boolean;
  voiceStatus: VoiceStatus;
  localVoiceActive?: boolean;
  micEnabled: boolean;
  onToggleMute: () => void;
  onToggleVoice: () => void;
  onToggleMic: () => void;
  onPause: () => void;
}

export function TopTickerBar({
  roomCode,
  currentRound,
  totalRounds,
  timeRemaining,
  secondsPerRound,
  players,
  activePlayerIndex,
  muted,
  voiceStatus,
  localVoiceActive = false,
  micEnabled,
  onToggleMute,
  onToggleVoice,
  onToggleMic,
  onPause,
}: TopTickerBarProps) {
  const filledBlocks = getFilledTimerBlocks(
    timeRemaining,
    secondsPerRound,
    TIMER_BLOCK_COUNT
  );
  const isUrgent = timeRemaining <= 5;
  const activePlayer = players[activePlayerIndex];

  const voiceBtnBg =
    voiceStatus === 'ready'
      ? 'bg-[#00E676] text-[#111111]'
      : voiceStatus === 'connecting'
        ? 'bg-[#FFE600] text-[#111111]'
        : localVoiceActive
          ? 'bg-[#FFE600] text-[#111111]'
          : voiceStatus === 'error'
            ? 'bg-[#FF2A2A] text-[#FFFFFF]'
            : 'bg-[#F4F1EA] text-[#111111]';

  const voiceBtnLabel =
    voiceStatus === 'ready'
      ? 'KORE ON'
      : voiceStatus === 'connecting'
        ? 'CONECT...'
        : localVoiceActive
          ? 'VOZ LOCAL'
          : voiceStatus === 'error'
            ? 'REINTENTAR'
            : 'VOZ OFF';

  return (
    <header className="w-full shrink-0 flex flex-col gap-1.5 sm:gap-2">
      {/* Pirate Broadcast News Ticker Strip */}
      <div className="w-full bg-[#111111] text-[#FFE600] border-[3px] border-[#111111] overflow-hidden flex items-center h-7 sm:h-8">
        <div className="bg-[#FF2A2A] text-[#FFFFFF] font-display text-[10px] sm:text-xs px-2.5 h-full flex items-center shrink-0 border-r-[3px] border-[#111111] -skew-x-6 -ml-1 pl-3.5 tracking-wider">
          EN VIVO
        </div>
        <div className="flex-1 overflow-hidden">
          <div className="animate-ticker font-mono-tech text-[10px] sm:text-xs font-bold uppercase tracking-wider whitespace-nowrap">
            <span className="mx-4">
              SEÑAL PIRATA ACTIVA · SALA {roomCode} · VOZ KORE EN DIRECTO · RESPONDE O SUFRE EL ESCARNIO ·
            </span>
            <span className="mx-4" aria-hidden="true">
              SEÑAL PIRATA ACTIVA · SALA {roomCode} · VOZ KORE EN DIRECTO · RESPONDE O SUFRE EL ESCARNIO ·
            </span>
          </div>
        </div>
      </div>

      {/* Main Status Deck: Room / Round / Player Score / Giant Timer + Controls */}
      <div className="w-full bg-[#FFFFFF] border-[3px] border-[#111111] shadow-hard-sm px-2 py-1.5 sm:px-4 sm:py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
        {/* Left: Room + Round + Active Player */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="bg-[#FFE600] border-[2px] border-[#111111] px-1.5 py-0.5 sm:px-2 sm:py-1 -rotate-1 shrink-0">
            <div className="font-mono-tech text-[8px] sm:text-[9px] font-bold uppercase leading-none text-[#111111]">
              RONDA
            </div>
            <div
              className="font-mono-tech text-xs sm:text-base font-extrabold leading-tight text-[#111111]"
              data-testid="round-counter"
            >
              {String(currentRound).padStart(2, '0')}/
              {String(totalRounds).padStart(2, '0')}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="font-mono-tech text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#111111]/75 truncate">
              {roomCode} · {activePlayer?.name}
            </div>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span
                className="font-display text-sm sm:text-xl leading-none text-[#111111] font-mono-tech whitespace-nowrap"
                data-testid="active-score"
              >
                {activePlayer?.score ?? 0} PTS
              </span>
              {activePlayer && activePlayer.streak > 1 && (
                <span className="font-mono-tech text-[9px] sm:text-[10px] font-extrabold bg-[#00E676] border-[2px] border-[#111111] px-1 leading-tight whitespace-nowrap">
                  x{activePlayer.streak}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center/Right: Giant Timer + Solid Block Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="flex flex-col items-end">
            <div className="flex items-baseline gap-1">
              <span
                className={`font-mono-tech font-extrabold text-lg sm:text-3xl leading-none ${
                  isUrgent ? 'text-[#FF2A2A]' : 'text-[#111111]'
                }`}
                data-testid="timer-value"
              >
                {String(timeRemaining).padStart(2, '0')}s
              </span>
            </div>
            {/* Solid Segmented Block Progress Bar */}
            <div
              className="flex items-center gap-[2px] sm:gap-[3px] mt-0.5 sm:mt-1 p-[2px] bg-[#111111]"
              role="progressbar"
              aria-label="Tiempo restante"
              aria-valuenow={timeRemaining}
              aria-valuemin={0}
              aria-valuemax={secondsPerRound}
            >
              {Array.from({ length: TIMER_BLOCK_COUNT }).map((_, i) => {
                const filled = i < filledBlocks;
                const blockColor = !filled
                  ? 'bg-[#2E2E2E]'
                  : isUrgent
                    ? 'bg-[#FF2A2A]'
                    : 'bg-[#FFE600]';
                return (
                  <div
                    key={i}
                    className={`w-2 sm:w-3.5 h-2 sm:h-3 transition-colors duration-100 ${blockColor}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Mute [M] & Pause [P] */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Activar sonido (M)' : 'Silenciar sonido (M)'}
              title={muted ? 'Activar sonido [M]' : 'Silenciar [M]'}
              className="w-9 h-9 sm:w-10 sm:h-10 bg-[#F4F1EA] border-[3px] border-[#111111] btn-mechanical-sm flex items-center justify-center cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[#111111]" strokeWidth={2.5} />
              ) : (
                <Volume2 className="w-4 h-4 text-[#111111]" strokeWidth={2.5} />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pausar juego (Esc)"
              title="Pausar [Esc]"
              className="w-9 h-9 sm:w-10 sm:h-10 bg-[#FFE600] border-[3px] border-[#111111] btn-mechanical-sm flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4 text-[#111111]" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Live Voice & Mic Strip (Inline on desktop, compact full-width row on mobile) */}
        <div className="w-full sm:w-auto flex items-center gap-1.5 pt-1 sm:pt-0 border-t-2 sm:border-t-0 border-[#111111]/15 sm:border-l-[2px] sm:border-[#111111]/20 sm:pl-2.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleVoice();
            }}
            data-testid="toggle-voice-btn"
            aria-label={
              voiceStatus === 'ready'
                ? 'Desconectar voz en vivo de Kore (V)'
                : localVoiceActive
                  ? 'Apagar voz local del anfitrión (V)'
                  : 'Conectar voz en vivo de Kore (V)'
            }
            title="Voz del anfitrión [V]"
            className={`flex-1 sm:flex-initial h-8 sm:h-10 px-2.5 border-[3px] border-[#111111] btn-mechanical-sm flex items-center justify-center gap-1.5 font-mono-tech text-[10px] sm:text-xs font-extrabold uppercase whitespace-nowrap cursor-pointer ${voiceBtnBg}`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
            <span>{voiceBtnLabel}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMic();
            }}
            data-testid="toggle-mic-btn"
            aria-label={
              micEnabled
                ? 'Silenciar tu micrófono'
                : 'Hablar con el anfitrión por micrófono'
            }
            title="Hablar con el anfitrión por micrófono"
            className={`flex-1 sm:flex-initial h-8 sm:h-10 px-2.5 border-[3px] border-[#111111] btn-mechanical-sm flex items-center justify-center gap-1.5 font-mono-tech text-[10px] sm:text-xs font-extrabold uppercase whitespace-nowrap cursor-pointer ${
              micEnabled
                ? 'bg-[#FF2A2A] text-[#FFFFFF]'
                : 'bg-[#F4F1EA] text-[#111111]'
            }`}
          >
            {micEnabled ? (
              <Mic className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
            ) : (
              <MicOff className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
            )}
            <span>{micEnabled ? 'MIC VIVO' : 'MIC OFF'}</span>
          </button>
        </div>
      </div>

      {/* Multi-player quick score strip when >= 2 players */}
      {players.length > 1 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {players.map((player, idx) => {
            const isActive = idx === activePlayerIndex;
            return (
              <div
                key={player.id}
                className={`border-[2px] border-[#111111] px-2 py-0.5 flex items-center justify-between font-mono-tech text-[11px] font-bold ${
                  isActive
                    ? 'bg-[#111111] text-[#FFE600]'
                    : 'bg-[#FFFFFF] text-[#111111]'
                }`}
              >
                <span className="truncate">{player.name}</span>
                <span className="shrink-0 ml-1">{player.score}</span>
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}

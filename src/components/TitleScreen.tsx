import { useState } from 'react';
import { HostCharacter } from './HostCharacter';
import type { CategoryId, GameConfig } from '../game/types';

interface TitleScreenProps {
  onStart: (config: Partial<GameConfig>, enableLiveVoice: boolean) => void;
}

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'MEZCLA MORTAL' },
  { id: 'ciencia', label: 'CIENCIA CRUEL' },
  { id: 'cultura', label: 'CULTURA POP' },
  { id: 'internet', label: 'INTERNET OSCURO' },
  { id: 'historia', label: 'HISTORIA BRUTAL' },
];

export function TitleScreen({ onStart }: TitleScreenProps) {
  const [playerCount, setPlayerCount] = useState<number>(1);
  const [playerNames, setPlayerNames] = useState<string[]>([
    'VÍCTIMA 1',
    'VÍCTIMA 2',
    'VÍCTIMA 3',
    'VÍCTIMA 4',
  ]);
  const [category, setCategory] = useState<CategoryId>('all');
  const [enableVoice, setEnableVoice] = useState<boolean>(true);

  const handleStartClick = () => {
    onStart(
      {
        playerNames: playerNames.slice(0, playerCount),
        category,
      },
      enableVoice
    );
  };

  return (
    <main className="w-full h-[100dvh] bg-halftone-newsprint flex flex-col justify-between p-3 sm:p-6 overflow-hidden">
      {/* Top Broadcast Strip */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between border-[3px] border-[#111111] bg-[#111111] text-[#FFE600] px-3 py-1.5 shrink-0">
        <span className="font-mono-tech text-[11px] sm:text-xs font-bold uppercase tracking-wider">
          CANAL PIRATA 666 · TRANSMISIÓN CLANDESTINA
        </span>
        <span className="bg-[#FF2A2A] text-[#FFFFFF] font-display text-[10px] sm:text-xs px-2 py-0.5 border-[2px] border-[#111111] -rotate-2">
          SIN PIEDAD
        </span>
      </div>

      {/* Center Stage: SVG Lockup + Host CRT Preview + Quick Setup */}
      <div className="w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col justify-center gap-3 sm:gap-5 py-2">
        {/* Bespoke Inline SVG Title Emblem over Calm Negative Space */}
        <div className="flex flex-col items-start gap-2">
          <svg
            viewBox="0 0 640 124"
            className="w-full max-w-[540px] h-auto select-none"
            role="img"
            aria-label="Trivia Tóxica"
          >
            {/* Hard shadow slab */}
            <rect x="10" y="12" width="622" height="104" fill="#111111" />
            {/* Main yellow banner */}
            <rect
              x="2"
              y="4"
              width="622"
              height="104"
              fill="#FFE600"
              stroke="#111111"
              strokeWidth="6"
            />
            {/* Red jagged accent corner */}
            <polygon
              points="550,4 624,4 624,78 585,48"
              fill="#FF2A2A"
              stroke="#111111"
              strokeWidth="4"
            />
            {/* Title typography */}
            <text
              x="24"
              y="52"
              fontFamily="Archivo Black, Impact, sans-serif"
              fontSize="44"
              fontWeight="900"
              fill="#111111"
              letterSpacing="-1"
            >
              TRIVIA
            </text>
            <text
              x="24"
              y="95"
              fontFamily="Archivo Black, Impact, sans-serif"
              fontSize="50"
              fontWeight="900"
              fill="#FF2A2A"
              stroke="#111111"
              strokeWidth="2.5"
              paintOrder="stroke fill"
              letterSpacing="-1"
            >
              TÓXICA
            </text>
            {/* Warning Bolt Icon */}
            <polygon
              points="586,16 566,50 582,50 572,82 604,42 586,42"
              fill="#FFE600"
              stroke="#111111"
              strokeWidth="3.5"
            />
          </svg>
        </div>

        {/* Two-column layout on desktop, compact stack on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-stretch">
          {/* Left: Host Preview */}
          <div className="lg:col-span-6 flex items-center">
            <HostCharacter
              mood="mocking"
              dialogue="¿OTRO VALIENTE EN EL SET? APRIETA EL BOTÓN AMARILLO SI TE ATREVES A QUEDAR EN RIDÍCULO."
              roundStatus="question"
              hostRage={25}
              lastPointsDelta={0}
              compact
            />
          </div>

          {/* Right: Game Setup Panel */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border-[4px] border-[#111111] shadow-hard p-3 sm:p-5 flex flex-col justify-between gap-3">
            {/* Players Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                CONCURSANTES EN SALA (TURNOS LOCALES)
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setPlayerCount(count)}
                    className={`py-1.5 border-[3px] border-[#111111] font-mono-tech text-xs sm:text-sm font-extrabold cursor-pointer ${
                      playerCount === count
                        ? 'bg-[#FFE600] text-[#111111] shadow-hard-sm'
                        : 'bg-[#F4F1EA] text-[#111111] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    {count} {count === 1 ? 'SOLO' : 'JUG.'}
                  </button>
                ))}
              </div>

              {playerCount > 1 && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {Array.from({ length: playerCount }).map((_, idx) => (
                    <input
                      key={idx}
                      type="text"
                      maxLength={14}
                      value={playerNames[idx]}
                      aria-label={`Nombre del jugador ${idx + 1}`}
                      onChange={(e) => {
                        const updated = [...playerNames];
                        updated[idx] = e.target.value;
                        setPlayerNames(updated);
                      }}
                      className="border-[2px] border-[#111111] bg-[#F4F1EA] px-2 py-1 font-mono-tech text-xs font-bold uppercase text-[#111111] focus:bg-[#FFE600] focus:outline-none"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Category Deck Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                MAZO DE TORTURA
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-2.5 py-1 border-[2px] border-[#111111] font-mono-tech text-[10px] sm:text-xs font-bold uppercase cursor-pointer whitespace-nowrap shrink-0 ${
                      category === cat.id
                        ? 'bg-[#111111] text-[#FFE600]'
                        : 'bg-[#FFFFFF] text-[#111111] hover:bg-[#FFE600]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Voice Toggle */}
            <button
              type="button"
              onClick={() => setEnableVoice((prev) => !prev)}
              aria-pressed={enableVoice}
              className={`w-full border-[3px] border-[#111111] px-3 py-2 flex items-center justify-between font-mono-tech text-xs font-extrabold uppercase cursor-pointer ${
                enableVoice
                  ? 'bg-[#00E676] text-[#111111]'
                  : 'bg-[#F4F1EA] text-[#111111]'
              }`}
            >
              <span>VOZ EN VIVO (KORE · GEMINI LIVE)</span>
              <span className="bg-[#111111] text-[#FFE600] px-2 py-0.5">
                {enableVoice ? 'ACTIVADA' : 'APAGADA'}
              </span>
            </button>

            {/* Primary Start CTA */}
            <button
              type="button"
              data-start="true"
              onClick={handleStartClick}
              className="w-full bg-[#FFE600] hover:bg-[#00E676] text-[#111111] border-[4px] border-[#111111] btn-mechanical py-3 sm:py-3.5 font-display text-base sm:text-xl uppercase tracking-wide cursor-pointer"
            >
              ¡EMPEZAR EL SHOW!
            </button>
          </div>
        </div>
      </div>

      {/* Single Flat Control Hint Line */}
      <footer className="w-full max-w-5xl mx-auto text-center font-mono-tech text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#111111] shrink-0 py-1">
        <span className="bg-[#F4F1EA] px-2 py-0.5 border-[2px] border-[#111111] inline-block">
          A-D RESPONDER · ENTER SIGUIENTE · V VOZ · M AUDIO · ESC PAUSA
        </span>
      </footer>
    </main>
  );
}

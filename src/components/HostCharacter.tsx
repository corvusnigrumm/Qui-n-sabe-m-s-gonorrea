import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { HostMood, RoundStatus } from '../game/types';
import type { VoiceStatus } from '../utils/liveAudioClient';

interface HostCharacterProps {
  mood: HostMood;
  dialogue: string;
  roundStatus: RoundStatus;
  hostRage: number;
  lastPointsDelta: number;
  compact?: boolean;
  isSpeaking?: boolean;
  voiceLevel?: number;
  micEnabled?: boolean;
  voiceStatus?: VoiceStatus;
  localVoiceActive?: boolean;
  playerSpeech?: string;
}

export function HostCharacter({
  mood,
  dialogue,
  roundStatus,
  hostRage,
  lastPointsDelta,
  compact = false,
  isSpeaking = false,
  voiceLevel = 0,
  micEnabled = false,
  voiceStatus = 'disconnected',
  localVoiceActive = false,
  playerSpeech = '',
}: HostCharacterProps) {
  const isAngry = mood === 'angry';
  const isMocking = mood === 'mocking';
  const showVideo = isSpeaking || isAngry || isMocking;

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (showVideo && videoRef.current) {
      videoRef.current.play().catch(() => {
        // Ignorar bloqueos de autoplay si aún no hay interacción
      });
    }
  }, [showVideo, dialogue]);

  const screenBg = isAngry
    ? '#FF2A2A'
    : isMocking
      ? '#00E676'
      : '#FFE600';

  const bubbleBg = isAngry
    ? 'bg-[#FFE600] text-[#111111]'
    : isMocking
      ? 'bg-[#00E676] text-[#111111]'
      : 'bg-[#FFFFFF] text-[#111111]';

  const bubbleTailFill = isAngry
    ? '#FFE600'
    : isMocking
      ? '#00E676'
      : '#FFFFFF';

  const stampText =
    roundStatus === 'wrong'
      ? 'ERROR FATAL'
      : roundStatus === 'timeout'
        ? 'TIEMPO CERO'
        : roundStatus === 'correct'
          ? `+${lastPointsDelta} PTS`
          : null;

  return (
    <div
      className={`w-full flex flex-row items-center gap-3 sm:gap-5 ${
        compact ? 'max-w-2xl' : 'max-w-4xl'
      }`}
    >
      {/* Retro CRT Monitor Frame */}
      <motion.div
        animate={
          isAngry
            ? {
                x: [0, -5, 5, -4, 4, 0],
                rotate: [0, -2, 2, -1, 1, 0],
                scale: [1, 1.04, 1],
              }
            : { x: 0, rotate: -1, scale: 1 }
        }
        transition={
          isAngry
            ? { duration: 0.35, ease: 'easeInOut' }
            : { duration: 0.25 }
        }
        className={`relative shrink-0 bg-[#111111] border-[4px] border-[#111111] shadow-hard p-1.5 sm:p-2 ${
          compact
            ? 'w-[128px] h-[116px] sm:w-[156px] sm:h-[140px]'
            : 'w-[144px] h-[126px] sm:w-[216px] sm:h-[188px] md:w-[244px] md:h-[212px]'
        }`}
      >
        {/* Top TV Rabbit-Ear Antenna Accents */}
        <div
          aria-hidden="true"
          className="absolute -top-3 left-5 w-1 h-3 bg-[#111111] -rotate-24 origin-bottom"
        />
        <div
          aria-hidden="true"
          className="absolute -top-3 left-8 w-1 h-3 bg-[#111111] rotate-24 origin-bottom"
        />

        {/* CRT Screen Area */}
        <div
          className="relative w-full h-[82%] border-[3px] border-[#111111] overflow-hidden flex items-center justify-center"
          style={{ backgroundColor: screenBg }}
        >
          {showVideo ? (
            <video
              ref={videoRef}
              src="/host_anim.mp4"
              autoPlay
              loop
              muted
              playsInline
              aria-label={
                isAngry
                  ? 'Anfitrión en estado de furia gritando'
                  : isMocking
                    ? 'Anfitrión con gesto burlón'
                    : 'Anfitrión hablando'
              }
              className="w-full h-full object-cover select-none"
              style={{
                filter: isAngry
                  ? 'saturate(1.35) contrast(1.12)'
                  : isMocking
                    ? 'saturate(1.2)'
                    : 'none',
              }}
            />
          ) : (
            <motion.img
              src="/host.png"
              alt="Anfitrión esperando respuesta"
              draggable={false}
              animate={{
                y: [0, -3, 0],
              }}
              transition={{
                duration: 2.6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="w-full h-full object-contain select-none p-0.5"
            />
          )}

          {/* CRT Scanline Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 crt-scanlines"
          />

          {/* Channel / Mood Stamp inside CRT */}
          <div className="absolute top-1 left-1 bg-[#111111] text-[#FFE600] font-mono-tech text-[9px] font-bold px-1 py-0.5 leading-none uppercase">
            {isAngry ? 'FURIA' : isMocking ? 'BURLA' : 'CH-666'}
          </div>

          {/* Live Voice / Mic Indicator inside CRT */}
          {(voiceStatus === 'ready' || micEnabled || localVoiceActive) && (
            <div
              className={`absolute top-1 right-1 font-mono-tech text-[8px] font-extrabold px-1 py-0.5 leading-none uppercase border border-[#111111] ${
                isSpeaking
                  ? 'bg-[#00E676] text-[#111111]'
                  : micEnabled
                    ? 'bg-[#FF2A2A] text-[#FFFFFF]'
                    : localVoiceActive
                      ? 'bg-[#FFE600] text-[#111111]'
                      : 'bg-[#111111] text-[#00E676]'
              }`}
            >
              {isSpeaking
                ? 'VOZ'
                : micEnabled
                  ? 'OYENDO'
                  : localVoiceActive
                    ? 'LOCAL'
                    : 'VOZ'}
            </div>
          )}
        </div>

        {/* Bottom CRT Hardware Strip: Rage Meter + 5-Bar Audio Equalizer */}
        <div className="h-[18%] flex items-center justify-between px-1 pt-1">
          <div className="flex items-center gap-1">
            <span className="font-mono-tech text-[8px] sm:text-[9px] font-bold text-[#F4F1EA] uppercase tracking-wider">
              IRA
            </span>
            <div className="w-10 sm:w-14 h-2.5 bg-[#2A2A2A] border border-[#F4F1EA] overflow-hidden">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${hostRage}%`,
                  backgroundColor: hostRage >= 60 ? '#FF2A2A' : '#FFE600',
                }}
              />
            </div>
          </div>

          {/* 5-bar mechanical audio level meter */}
          <div
            className="flex items-end gap-[2px] h-3"
            aria-hidden="true"
          >
            {[0.35, 0.7, 1.0, 0.65, 0.4].map((weight, idx) => {
              const barPct = isSpeaking
                ? Math.max(22, Math.min(100, Math.round(voiceLevel * weight * 115)))
                : micEnabled
                  ? 30
                  : 18;
              const barColor = isSpeaking
                ? '#00E676'
                : micEnabled
                  ? '#FF2A2A'
                  : '#555555';
              return (
                <span
                  key={idx}
                  className="w-[3px] transition-all duration-75"
                  style={{ height: `${barPct}%`, backgroundColor: barColor }}
                />
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Aggressive Comic Speech Bubble */}
      <div className="relative flex-1 min-w-0">
        {/* Sharp comic tail pointing left toward CRT host */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 28"
          className="absolute -left-[19px] top-1/2 -translate-y-1/2 w-[22px] h-[26px] z-10 pointer-events-none"
        >
          <polygon points="24,3 0,14 24,25" fill="#111111" />
          <polygon points="24,7 6,14 24,21" fill={bubbleTailFill} />
        </svg>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${mood}-${dialogue}`}
            initial={{ opacity: 0, scale: 0.96, x: 6 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`relative border-[4px] border-[#111111] shadow-hard px-3.5 py-2.5 sm:px-5 sm:py-3.5 ${bubbleBg}`}
          >
            {/* Outcome Stamp Tag */}
            {stampText && (
              <div
                className={`absolute -top-3.5 right-3 border-[3px] border-[#111111] px-2 py-0.5 font-display text-[10px] sm:text-xs tracking-wider shadow-hard-sm rotate-2 ${
                  roundStatus === 'correct'
                    ? 'bg-[#111111] text-[#00E676]'
                    : 'bg-[#FF2A2A] text-[#FFFFFF]'
                }`}
              >
                {stampText}
              </div>
            )}

            <p
              className={`font-display leading-snug tracking-tight break-words ${
                isAngry
                  ? 'text-xs sm:text-base md:text-lg uppercase'
                  : 'text-xs sm:text-sm md:text-base'
              }`}
              data-testid="host-dialogue"
            >
              “{dialogue}”
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Live User Mic Transcript Tag */}
        {playerSpeech && (
          <div className="mt-1.5 inline-block bg-[#111111] text-[#F4F1EA] border-[2px] border-[#111111] px-2 py-0.5 font-mono-tech text-[10px] sm:text-xs font-bold max-w-full truncate">
            TÚ: “{playerSpeech}”
          </div>
        )}
      </div>
    </div>
  );
}

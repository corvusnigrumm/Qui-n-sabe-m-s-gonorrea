import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Flame, Skull, Sparkles, Radio } from 'lucide-react';
import { tts } from '../services/ttsService';
import { sound } from '../services/soundEffects';

export default function HostCharacter({
  state = 'idle',
  mood,
  dialogue = '',
  player = '',
  playerName = '',
  isRoasting = false,
  autoSpeak = true,
  size = 'md',
  onDialogueEnd
}) {
  // ── Normalize props (legacy aliases) ──────────────────────────────────────
  const rawState = state !== 'idle' ? state : (mood || 'idle');
  const normalizedState =
    rawState === 'FURIOUS' || rawState === 'angry' ? 'angry'
      : rawState === 'BURLA' || rawState === 'mocking' ? 'mocking'
        : rawState === 'SMUG' || rawState === 'smug' ? 'smug'
          : rawState === 'DISGUST' ? 'disgust'
            : 'idle';

  const victimName = player || playerName || 'alguien';
  const cleanDialogue = dialogue
    ? dialogue.replace(/\{player\}|\{name\}/gi, victimName)
    : '';

  // ── Typewriter & Speech State ─────────────────────────────────────────────
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const intervalRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!cleanDialogue) {
      setDisplayedText('');
      setIsTyping(false);
      return;
    }

    setDisplayedText('');
    setIsTyping(true);
    let idx = 0;
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      idx += 1;
      setDisplayedText(cleanDialogue.slice(0, idx));
      if (idx >= cleanDialogue.length) {
        clearInterval(intervalRef.current);
        setIsTyping(false);
      }
    }, 22);

    if (autoSpeak) {
      setIsSpeaking(true);
      if (normalizedState === 'angry' || normalizedState === 'mocking' || isRoasting) {
        sound.playRoastSting();
      }
      tts.speak(cleanDialogue, {
        pitch: normalizedState === 'angry' ? 1.3 : normalizedState === 'mocking' ? 1.2 : 1.1,
        rate: normalizedState === 'angry' ? 1.15 : 1.0
      }).then(() => {
        setIsSpeaking(false);
        if (onDialogueEnd) onDialogueEnd();
      });
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      tts.stop();
      setIsSpeaking(false);
    };
  }, [cleanDialogue]);

  const handleSkipTyping = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setDisplayedText(cleanDialogue);
    setIsTyping(false);
  };

  const isAngry = normalizedState === 'angry';
  const isMocking = normalizedState === 'mocking';
  // Mostrar el video animado real cuando está hablando, furiosa, burlándose o en pleno roast
  const showVideo = isSpeaking || isAngry || isMocking || isRoasting;

  // Asegurar reproducción del video cuando aparece
  useEffect(() => {
    if (showVideo && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => { });
    }
  }, [showVideo, cleanDialogue]);

  // ── Framer Motion variants ────────────────────────────────────────────────
  const characterVariants = {
    idle: {
      y: [0, -7, 0],
      rotate: [0, 1.2, -1.2, 0],
      transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
    },
    smug: {
      y: [0, -5, 0],
      rotate: [1.5, 3, 1.5],
      scale: [1, 1.03, 1],
      transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' }
    },
    angry: {
      scale: [1, 1.06, 1.02, 1.08, 1.03],
      x: [-6, 6, -5, 5, -2, 2, 0],
      y: [-3, 3, -4, 4, 0],
      rotate: [-2, 2, -1.5, 1.5, 0],
      transition: { duration: 0.28, repeat: Infinity, ease: 'linear' }
    },
    mocking: {
      y: [0, -10, 0, -6, 0],
      rotate: [-3, 3, -2, 2.5, 0],
      scale: [1, 1.05, 1],
      transition: { duration: 0.55, repeat: Infinity, ease: 'easeInOut' }
    },
    disgust: {
      rotate: [0, -4, -3, -4],
      y: [0, 2, 0],
      transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const imgSize = { sm: 'w-28 h-28', md: 'w-44 h-44', lg: 'w-56 h-56' }[size] || 'w-44 h-44';
  const videoSize = { sm: 'w-48 aspect-video', md: 'w-72 md:w-80 aspect-video', lg: 'w-80 md:w-96 aspect-video' }[size] || 'w-72 aspect-video';
  const bubbleSize = { sm: 'max-w-xs text-xs', md: 'max-w-md text-sm md:text-base', lg: 'max-w-lg text-base md:text-lg' }[size] || 'max-w-md text-base';

  const imgFilter = isAngry
    ? 'drop-shadow(0 0 22px rgba(239,68,68,0.95)) saturate(1.4) hue-rotate(-10deg)'
    : isMocking
      ? 'drop-shadow(0 0 20px rgba(236,72,153,0.9)) saturate(1.3)'
      : normalizedState === 'smug'
        ? 'drop-shadow(0 0 18px rgba(57,255,20,0.65)) brightness(1.08)'
        : 'drop-shadow(0 0 12px rgba(57,255,20,0.4))';

  return (
    <div className="relative flex flex-col md:flex-row items-center justify-center gap-5 my-2 select-none w-full">

      {/* ── Character Visual Area ──────────────────────────────────────────── */}
      <div className="relative flex flex-col items-center">

        {/* Background aura glow */}
        <div className={`absolute -inset-5 rounded-full blur-3xl opacity-70 transition-colors duration-500 ${isAngry ? 'bg-red-600/50 animate-pulse'
            : isMocking ? 'bg-pink-600/40 animate-pulse'
              : normalizedState === 'smug' ? 'bg-toxic-neon/25 animate-pulse'
                : 'bg-purple-700/20'
          }`} />

        {/* Animated wrapper */}
        <motion.div
          animate={normalizedState}
          variants={characterVariants}
          className="relative z-10"
        >
          {showVideo ? (
            /* ── Video animado real (host_anim.mp4) en marco streamer ── */
            <div className={`relative ${videoSize} rounded-2xl overflow-hidden border-2 shadow-2xl bg-black transition-colors duration-300 ${isAngry
                ? 'border-red-500 shadow-red-600/60'
                : isMocking
                  ? 'border-pink-500 shadow-pink-600/50'
                  : 'border-toxic-neon shadow-toxic-neon/40'
              }`}>
              <video
                ref={videoRef}
                src="/host_anim.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Overlay indicador LIVE CAM */}
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 border border-white/15 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white">
                <Radio className={`w-3 h-3 ${isAngry ? 'text-red-500 animate-ping' : 'text-toxic-neon animate-pulse'}`} />
                <span>HOST CAM</span>
              </div>
            </div>
          ) : (
            /* ── Imagen transparente estática para estados tranquilos (idle/smug) ── */
            <div className={`relative ${imgSize}`}>
              <img
                src="/host.png"
                alt="La Host Tóxica"
                draggable={false}
                className="w-full h-full object-contain pointer-events-none"
                style={{
                  filter: imgFilter,
                  transition: 'filter 0.4s ease'
                }}
              />
            </div>
          )}
        </motion.div>

        {/* ── State badge ──────────────────────────────────────────────────── */}
        <div className="mt-2 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-black/95 border border-white/20 flex items-center gap-1 shadow-md z-20">
          {isAngry && <Flame className="w-3 h-3 text-red-500 animate-pulse" />}
          {isMocking && <Skull className="w-3 h-3 text-pink-500 animate-spin" />}
          {!isAngry && !isMocking && <Sparkles className="w-3 h-3 text-toxic-neon" />}
          <span className={
            isAngry ? 'text-red-400 font-black'
              : isMocking ? 'text-pink-400 font-black'
                : 'text-toxic-neon font-black'
          }>
            {isAngry ? '🔥 FURIOSA'
              : isMocking ? '💀 BURLA SÁDICA'
                : normalizedState === 'smug' ? '😏 SARCÁSTICA'
                  : '🎙️ EN VIVO'}
          </span>
          {isSpeaking && (
            <span className="ml-1 flex gap-0.5">
              {[0, 1, 2].map(i => (
                <span
                  key={i}
                  className="inline-block w-1 rounded-full bg-toxic-neon animate-bounce"
                  style={{ height: `${6 + i * 2}px`, animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </span>
          )}
        </div>
      </div>

      {/* ── Speech Bubble with Typewriter ─────────────────────────────────────── */}
      <AnimatePresence>
        {cleanDialogue && (
          <motion.div
            key={cleanDialogue}
            initial={{ opacity: 0, scale: 0.85, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: -10 }}
            transition={{ type: 'spring', damping: 15, stiffness: 200 }}
            onClick={handleSkipTyping}
            className={`relative z-20 ${bubbleSize} w-full p-4 rounded-2xl border-2 shadow-2xl cursor-pointer transition-colors duration-300 ${isAngry
                ? 'bg-gradient-to-br from-red-950 via-zinc-900 to-black border-red-500 text-red-50 shadow-red-900/50'
                : isMocking
                  ? 'bg-gradient-to-br from-purple-950 via-zinc-900 to-black border-pink-500 text-pink-50 shadow-purple-900/50'
                  : 'bg-gradient-to-br from-zinc-900 via-indigo-950 to-black border-toxic-neon/70 text-white shadow-emerald-950/40'
              }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
              <span className="text-xs font-black uppercase tracking-wider text-toxic-neon flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-toxic-neon animate-ping' : 'bg-white/30'}`} />
                La Host Tóxica
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSpeaking) { tts.stop(); setIsSpeaking(false); }
                  else { setIsSpeaking(true); tts.speak(cleanDialogue).then(() => setIsSpeaking(false)); }
                }}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
              >
                {isSpeaking
                  ? <Volume2 className="w-4 h-4 text-toxic-neon animate-pulse" />
                  : <VolumeX className="w-4 h-4 text-white/40" />}
              </button>
            </div>

            {/* Typewriter text */}
            <p className="font-medium leading-relaxed tracking-wide italic min-h-[48px]">
              "{displayedText}"
              {isTyping && (
                <span className="inline-block w-1.5 h-[1em] ml-0.5 align-middle bg-toxic-neon animate-pulse" />
              )}
            </p>

            {isTyping && (
              <p className="text-[10px] text-white/30 mt-1 text-right">Toca para saltar →</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Check, 
  X, 
  Clock, 
  ArrowRight, 
  Flame, 
  Sparkles, 
  Skull, 
  Laugh 
} from 'lucide-react';
import CharacterHost from './CharacterHost';
import { sound } from '../services/soundEffects';

export default function RoastRevealScreen({
  question,
  room,
  userId,
  isHost,
  onProceedToScoreboard
}) {
  const playersList = Object.entries(room.players || {});
  const correctIdx = question.correctIndex ?? question.options.findIndex(o => o.isCorrect === true);
  const correctOptObj = question.options[correctIdx];
  const correctOptionText = typeof correctOptObj === 'object' && correctOptObj !== null ? correctOptObj.text : correctOptObj;

  // Partition players into who failed vs who succeeded
  const failedPlayers = playersList.filter(([_, p]) => p.currentAnswer !== correctIdx);
  const correctPlayers = playersList.filter(([_, p]) => p.currentAnswer === correctIdx);

  // Active roasted player index for spotlight
  const [activeRoastIdx, setActiveRoastIdx] = useState(0);

  // Play initial reveal sound effect
  useEffect(() => {
    sound.playWhoosh();
    const timer = setTimeout(() => {
      if (failedPlayers.length > 0) {
        sound.playRoastSting();
      } else {
        sound.playCorrect();
      }
    }, 400);

    return () => clearTimeout(timer);
  }, []);

  // Determine current active roast target
  const currentVictim = failedPlayers.length > 0 ? failedPlayers[activeRoastIdx] : null;
  const victimId = currentVictim ? currentVictim[0] : null;
  const victimPlayer = currentVictim ? currentVictim[1] : null;

  // Build the specific roast text
  let activeDialogue = '';
  let activeMood = 'SMUG';

  if (failedPlayers.length === 0) {
    // Everyone got it right!
    activeMood = 'DISGUST';
    if (correctOptObj && correctOptObj.roast) {
      activeDialogue = correctOptObj.roast.replace(/\{player\}|\{name\}/gi, "todos");
    } else {
      activeDialogue = "¿Todos acertaron? Qué aburrido. Sospecho fuertemente que alguien tiene un grupo de WhatsApp abierto soplándose las respuestas.";
    }
  } else if (victimPlayer) {
    const chosenAnswer = victimPlayer.currentAnswer;
    const isTimeout = chosenAnswer === null || chosenAnswer === undefined;

    if (isTimeout) {
      activeMood = 'angry';
      activeDialogue = `¡${victimPlayer.name} ni siquiera marcó una opción! ¿Te congelaste del pánico o tus dos neuronas se fueron a almorzar?`;
    } else {
      activeMood = Math.random() > 0.4 ? 'angry' : 'mocking';
      const chosenOpt = question.options[chosenAnswer];
      const template = (typeof chosenOpt === 'object' && chosenOpt?.roast) ? chosenOpt.roast : question.roasts?.[chosenAnswer];
      const chosenText = typeof chosenOpt === 'object' && chosenOpt !== null ? chosenOpt.text : chosenOpt;

      if (template) {
        activeDialogue = template.replace(/\{player\}|\{name\}/gi, victimPlayer.name);
      } else {
        activeDialogue = `¡${victimPlayer.name} eligió "${chosenText}"! ¿Pero de qué manicomio te escapaste, pedazo de bestia?`;
      }
    }
  }

  // Auto-cycle through victims every 6 seconds if multiple failed
  useEffect(() => {
    if (failedPlayers.length <= 1) return;

    const interval = setInterval(() => {
      setActiveRoastIdx(prev => (prev + 1) % failedPlayers.length);
    }, 6500);

    return () => clearInterval(interval);
  }, [failedPlayers.length]);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-6 px-4 py-2">
      
      {/* Top Banner: Reveal Notice */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full flex items-center justify-between bg-black/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10"
      >
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-red-500 animate-pulse" />
          <span className="text-xs md:text-sm font-black uppercase tracking-wider text-red-400">
            EL CASTIGO DEL HOST
          </span>
        </div>

        {failedPlayers.length > 0 ? (
          <span className="text-xs font-bold text-red-400 bg-red-950/60 border border-red-500/40 px-3 py-1 rounded-xl">
            {failedPlayers.length} {failedPlayers.length === 1 ? 'humillado' : 'humillados'}
          </span>
        ) : (
          <span className="text-xs font-bold text-toxic-neon bg-emerald-950/60 border border-toxic-neon/40 px-3 py-1 rounded-xl">
            ¡Milagro! Todos acertaron
          </span>
        )}
      </motion.div>

      {/* Correct Answer Showcase Box */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 12 }}
        className="w-full p-5 md:p-6 rounded-3xl bg-gradient-to-b from-emerald-950/80 via-zinc-900 to-black border-2 border-toxic-neon glow-toxic shadow-2xl text-center relative overflow-hidden"
      >
        <p className="text-xs font-black uppercase tracking-widest text-toxic-neon mb-1 flex items-center justify-center gap-1.5">
          <Check className="w-4 h-4 stroke-[3]" />
          RESPUESTA CORRECTA
        </p>

        <h2 className="text-2xl md:text-4xl font-black text-white text-glow-toxic my-1">
          {correctOptionText}
        </h2>

        {question.explanation && (
          <p className="text-xs md:text-sm text-emerald-200/80 mt-2 italic max-w-xl mx-auto">
            💡 {question.explanation}
          </p>
        )}
      </motion.div>

      {/* The Toxic Host Animated Roast Centerpiece */}
      <div className="w-full flex justify-center">
        <CharacterHost
          mood={activeMood}
          dialogue={activeDialogue}
          playerName={victimPlayer?.name || ''}
          isRoasting={failedPlayers.length > 0}
          size="lg"
          autoSpeak={true}
        />
      </div>

      {/* Victims Carousel / Selector (if multiple failed) */}
      {failedPlayers.length > 1 && (
        <div className="w-full flex items-center justify-center gap-2 flex-wrap">
          <span className="text-xs text-white/50 font-bold mr-2">Elegir víctima para humillar:</span>
          {failedPlayers.map(([pId, p], idx) => {
            const isActive = idx === activeRoastIdx;
            return (
              <button
                key={pId}
                onClick={() => {
                  sound.playSelect();
                  setActiveRoastIdx(idx);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-red-600 text-white border-red-400 scale-105 shadow-lg shadow-red-600/40'
                    : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
                }`}
              >
                <Skull className="w-3.5 h-3.5" />
                {p.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Breakdown: Who got it right vs Who choked */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Acertaron */}
        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 backdrop-blur-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Sobrevivieron con dignidad ({correctPlayers.length})
          </h3>
          {correctPlayers.length === 0 ? (
            <p className="text-xs text-white/40 italic">Nadie. Absolutamente nadie.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {correctPlayers.map(([pId, p]) => (
                <span
                  key={pId}
                  className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {p.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Fallaron */}
        <div className="p-4 rounded-2xl bg-red-950/30 border border-red-500/20 backdrop-blur-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-red-400 mb-3 flex items-center gap-2">
            <Skull className="w-4 h-4" />
            El Muro de la Vergüenza ({failedPlayers.length})
          </h3>
          {failedPlayers.length === 0 ? (
            <p className="text-xs text-white/40 italic">Nadie falló en esta ronda.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {failedPlayers.map(([pId, p]) => {
                const isTimeout = p.currentAnswer === null || p.currentAnswer === undefined;
                return (
                  <span
                    key={pId}
                    className="px-3 py-1 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold flex items-center gap-1.5"
                  >
                    {isTimeout ? (
                      <Clock className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-red-400" />
                    )}
                    {p.name}
                    <span className="text-[10px] opacity-75 font-normal">
                      ({isTimeout ? 'Tiempo' : (typeof question.options[p.currentAnswer] === 'object' ? question.options[p.currentAnswer]?.text : question.options[p.currentAnswer])})
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Host Control: Advance to Scoreboard */}
      <div className="w-full max-w-md mt-2 flex flex-col items-center">
        {isHost ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onProceedToScoreboard}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white font-black text-base md:text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-purple-600/30 hover:shadow-purple-600/50 transition-all border border-white/20"
          >
            <span>Ver Tabla de Posiciones</span>
            <ArrowRight className="w-5 h-5" />
          </motion.button>
        ) : (
          <div className="w-full py-3 px-4 rounded-xl bg-white/5 border border-white/10 text-center animate-pulse">
            <p className="text-xs font-bold text-white/60">
              Esperando a que el Host cambie a la tabla de posiciones...
            </p>
          </div>
        )}
      </div>

    </div>
  );
}

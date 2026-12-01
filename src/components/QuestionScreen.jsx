import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Clock, CheckCircle2, AlertCircle, HelpCircle, Users } from 'lucide-react';
import HostCharacter from './HostCharacter';
import { sound } from '../services/soundEffects';

const OPTION_STYLES = [
  {
    letter: 'A',
    bg: 'bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600',
    border: 'border-red-400',
    selected: 'ring-4 ring-red-400 shadow-lg shadow-red-600/50'
  },
  {
    letter: 'B',
    bg: 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600',
    border: 'border-blue-400',
    selected: 'ring-4 ring-blue-400 shadow-lg shadow-blue-600/50'
  },
  {
    letter: 'C',
    bg: 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-black',
    border: 'border-yellow-300',
    selected: 'ring-4 ring-yellow-300 shadow-lg shadow-yellow-500/50'
  },
  {
    letter: 'D',
    bg: 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600',
    border: 'border-emerald-400',
    selected: 'ring-4 ring-emerald-400 shadow-lg shadow-emerald-600/50'
  }
];

export default function QuestionScreen({
  question,
  questionIndex,
  totalQuestions,
  room,
  userId,
  isHost,
  onAnswer,
  onTimeUp
}) {
  const [timeLeft, setTimeLeft] = useState(15);
  const myPlayer = room.players?.[userId];
  const hasAnswered = myPlayer?.currentAnswer !== null && myPlayer?.currentAnswer !== undefined;
  const timerTriggeredRef = useRef(false);

  // Calculate players who have answered
  const players = Object.values(room.players || {});
  const totalPlayers = players.length;
  const answeredCount = players.filter(p => p.currentAnswer !== null && p.currentAnswer !== undefined).length;
  const allAnswered = totalPlayers > 0 && answeredCount >= totalPlayers;

  // 15-second Countdown Timer
  useEffect(() => {
    setTimeLeft(15);
    timerTriggeredRef.current = false;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!timerTriggeredRef.current) {
            timerTriggeredRef.current = true;
            if (isHost && onTimeUp) {
              onTimeUp();
            }
          }
          return 0;
        }

        // Audio ticking
        if (prev <= 5) {
          sound.playTick(true);
        } else if (prev % 2 === 0) {
          sound.playTick(false);
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [questionIndex, isHost]);

  // Host checks if all answered -> advance
  useEffect(() => {
    if (isHost && allAnswered && !timerTriggeredRef.current && totalPlayers > 0) {
      timerTriggeredRef.current = true;
      // Brief 600ms pause so user sees their selection locked
      setTimeout(() => {
        if (onTimeUp) onTimeUp();
      }, 700);
    }
  }, [allAnswered, isHost, totalPlayers]);

  const handleSelectOption = (index) => {
    if (hasAnswered || timeLeft <= 0) return;
    sound.playSelect();
    onAnswer(index, timeLeft);
  };

  const timerPercentage = (timeLeft / 15) * 100;
  const isUrgent = timeLeft <= 5;

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 px-4 py-2">
      
      {/* Top Header: Question count, Category, Answered progress */}
      <div className="w-full flex items-center justify-between text-xs md:text-sm font-bold text-white/70">
        <span className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
          Pregunta {questionIndex + 1} de {totalQuestions}
        </span>

        <span className="text-toxic-neon uppercase tracking-wider font-extrabold bg-toxic-neon/10 px-3 py-1.5 rounded-xl border border-toxic-neon/30">
          {question.category}
        </span>

        <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
          <Users className="w-4 h-4 text-purple-400" />
          <span>{answeredCount} / {totalPlayers} listos</span>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full relative">
        <div className="w-full h-4 bg-zinc-900 rounded-full overflow-hidden border border-white/10 p-0.5">
          <motion.div
            initial={{ width: '100%' }}
            animate={{ width: `${timerPercentage}%` }}
            transition={{ ease: 'linear', duration: 1 }}
            className={`h-full rounded-full transition-colors ${
              isUrgent
                ? 'bg-gradient-to-r from-red-600 to-rose-500 animate-pulse'
                : timeLeft <= 9
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                : 'bg-gradient-to-r from-toxic-neon to-emerald-400'
            }`}
          />
        </div>

        {/* Circular Timer Display */}
        <div className="absolute -top-3 right-1/2 translate-x-1/2 flex items-center gap-1 bg-black/90 px-3 py-0.5 rounded-full border border-white/20 text-xs font-black shadow-lg">
          <Clock className={`w-3.5 h-3.5 ${isUrgent ? 'text-red-500 animate-spin' : 'text-toxic-neon'}`} />
          <span className={isUrgent ? 'text-red-400 text-sm font-black' : 'text-white'}>
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Question Card */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full p-6 md:p-8 rounded-3xl bg-gradient-to-b from-[#181a30] to-[#0e101f] border-2 border-white/15 shadow-2xl text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <h1 className="text-xl md:text-3xl font-black text-white leading-snug drop-shadow-md">
          {question.question}
        </h1>
      </motion.div>

      {/* Host Status Avatar */}
      <div className="w-full flex justify-center -my-2">
        <HostCharacter
          state={isUrgent ? 'angry' : 'smug'}
          dialogue={
            isUrgent
              ? '¡Se acaba el tiempo, apúrense analfabetos!'
              : 'Lean bien, aunque dudo que les alcance la comprensión lectora.'
          }
          size="sm"
          autoSpeak={false}
        />
      </div>

      {/* 4 Interactive Options Grid */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {question.options.map((option, idx) => {
          const style = OPTION_STYLES[idx];
          const isSelected = myPlayer?.currentAnswer === idx;
          const optionText = typeof option === 'object' && option !== null ? option.text : option;

          return (
            <motion.button
              key={idx}
              whileHover={!hasAnswered && timeLeft > 0 ? { scale: 1.02 } : {}}
              whileTap={!hasAnswered && timeLeft > 0 ? { scale: 0.98 } : {}}
              disabled={hasAnswered || timeLeft <= 0}
              onClick={() => handleSelectOption(idx)}
              className={`relative p-4 md:p-5 rounded-2xl text-left font-bold text-base md:text-lg flex items-center gap-4 transition-all border ${
                isSelected
                  ? `${style.bg} ${style.selected} border-white`
                  : hasAnswered
                  ? 'opacity-40 bg-zinc-900 border-white/10 text-white/50 cursor-not-allowed'
                  : `${style.bg} ${style.border} text-white shadow-lg active:scale-95`
              }`}
            >
              {/* Option Letter Tag */}
              <span className="w-9 h-9 rounded-xl bg-black/40 flex items-center justify-center font-black text-lg shrink-0 border border-white/20">
                {style.letter}
              </span>

              {/* Option Text */}
              <span className="flex-1 font-bold leading-snug">
                {optionText}
              </span>

              {/* Check if Selected */}
              {isSelected && (
                <CheckCircle2 className="w-6 h-6 text-white shrink-0 drop-shadow-md animate-bounce" />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Player Locked Feedback */}
      {hasAnswered && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full p-3 rounded-2xl bg-toxic-neon/10 border border-toxic-neon/40 text-center text-xs md:text-sm font-bold text-toxic-neon flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          Respuesta asegurada. Esperando a que los demás terminen de pensar...
        </motion.div>
      )}

    </div>
  );
}

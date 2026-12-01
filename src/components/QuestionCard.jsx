import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Users } from 'lucide-react';

const ARCADE_COLORS = [
  {
    letter: 'A',
    gradient: 'from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-red-600',
    border: 'border-red-400',
    selected: 'ring-4 ring-red-400 shadow-xl shadow-red-600/60'
  },
  {
    letter: 'B',
    gradient: 'from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600',
    border: 'border-blue-400',
    selected: 'ring-4 ring-blue-400 shadow-xl shadow-blue-600/60'
  },
  {
    letter: 'C',
    gradient: 'from-amber-500 via-yellow-500 to-orange-600 hover:from-amber-400 hover:to-yellow-500 text-black',
    border: 'border-yellow-300',
    selected: 'ring-4 ring-yellow-300 shadow-xl shadow-yellow-500/60'
  },
  {
    letter: 'D',
    gradient: 'from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600',
    border: 'border-emerald-400',
    selected: 'ring-4 ring-emerald-400 shadow-xl shadow-emerald-600/60'
  }
];

export default function QuestionCard({
  question,
  questionIndex,
  totalQuestions,
  timeLeft = 15,
  maxTime = 15,
  myAnswer = null,
  onSelectOption,
  answeredCount = 0,
  totalPlayers = 1
}) {
  const hasAnswered = myAnswer !== null && myAnswer !== undefined;
  const timePercentage = Math.max(0, (timeLeft / maxTime) * 100);
  const isUrgent = timeLeft <= 5;

  return (
    <div className="w-full flex flex-col items-center gap-4 select-none">
      
      {/* Header Info: Mobile-first bar */}
      <div className="w-full flex items-center justify-between text-xs font-bold text-white/70">
        <span className="bg-white/10 px-3 py-1 rounded-xl border border-white/10">
          Ronda {questionIndex + 1}/{totalQuestions}
        </span>

        <span className="text-toxic-neon uppercase tracking-wider font-extrabold bg-toxic-neon/10 px-3 py-1 rounded-xl border border-toxic-neon/30 truncate max-w-[150px]">
          {question.category || 'Trivia'}
        </span>

        <div className="flex items-center gap-1 bg-white/10 px-3 py-1 rounded-xl border border-white/10">
          <Users className="w-3.5 h-3.5 text-purple-400" />
          <span>{answeredCount}/{totalPlayers}</span>
        </div>
      </div>

      {/* Arcade Timer Bar */}
      <div className="w-full relative">
        <div className="w-full h-3.5 bg-black/80 rounded-full overflow-hidden border border-white/15 p-0.5">
          <motion.div
            initial={{ width: '100%' }}
            animate={{ width: `${timePercentage}%` }}
            transition={{ ease: 'linear', duration: 1 }}
            className={`h-full rounded-full ${
              isUrgent
                ? 'bg-gradient-to-r from-red-600 to-rose-500 animate-pulse'
                : timeLeft <= 8
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                : 'bg-gradient-to-r from-toxic-neon to-emerald-400'
            }`}
          />
        </div>

        <div className="absolute -top-3.5 right-1/2 translate-x-1/2 flex items-center gap-1 bg-black px-3 py-0.5 rounded-full border border-white/20 text-xs font-black shadow-lg">
          <Clock className={`w-3.5 h-3.5 ${isUrgent ? 'text-red-500 animate-spin' : 'text-toxic-neon'}`} />
          <span className={isUrgent ? 'text-red-400 font-black' : 'text-white'}>
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Question Card Display */}
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full p-5 md:p-7 rounded-3xl bg-gradient-to-b from-[#191b33] to-[#0d0e1c] border-2 border-white/15 shadow-2xl text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-44 h-20 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <h2 className="text-lg md:text-2xl font-black text-white leading-snug drop-shadow-md">
          {question.question}
        </h2>
      </motion.div>

      {/* 4 Interactive Options (Arcade Style High-Contrast Buttons) */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
        {question.options.map((option, idx) => {
          const color = ARCADE_COLORS[idx % ARCADE_COLORS.length];
          const isSelected = myAnswer === idx;
          const text = typeof option === 'object' && option !== null ? option.text : option;

          return (
            <motion.button
              key={idx}
              whileHover={!hasAnswered && timeLeft > 0 ? { scale: 1.02 } : {}}
              whileTap={!hasAnswered && timeLeft > 0 ? { scale: 0.98 } : {}}
              disabled={hasAnswered || timeLeft <= 0}
              onClick={() => onSelectOption && onSelectOption(idx)}
              className={`relative p-4 md:p-5 rounded-2xl text-left font-bold text-sm md:text-base flex items-center gap-3.5 transition-all border ${
                isSelected
                  ? `bg-gradient-to-r ${color.gradient} ${color.selected} border-white`
                  : hasAnswered
                  ? 'opacity-35 bg-zinc-900 border-white/10 text-white/40 cursor-not-allowed'
                  : `bg-gradient-to-r ${color.gradient} ${color.border} text-white shadow-lg active:scale-95`
              }`}
            >
              {/* Option Letter Tag */}
              <span className="w-8 h-8 rounded-xl bg-black/40 flex items-center justify-center font-black text-sm shrink-0 border border-white/20">
                {color.letter}
              </span>

              {/* Text */}
              <span className="flex-1 font-bold leading-snug">
                {text}
              </span>

              {/* Selected Checkmark */}
              {isSelected && (
                <CheckCircle2 className="w-6 h-6 text-white shrink-0 drop-shadow-md animate-bounce" />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Answer Locked Status */}
      {hasAnswered && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full p-2.5 rounded-xl bg-toxic-neon/10 border border-toxic-neon/40 text-center text-xs font-bold text-toxic-neon flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          Respuesta bloqueada. Esperando a los demás jugadores...
        </motion.div>
      )}

    </div>
  );
}

import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, ArrowRight, Award, Zap, TrendingUp, Skull } from 'lucide-react';
import CharacterHost from './CharacterHost';
import { AVATAR_COLORS } from './Lobby';

export default function ScoreboardScreen({
  room,
  userId,
  isHost,
  currentQuestionIndex,
  totalQuestions,
  onNextQuestion
}) {
  const players = Object.entries(room.players || {}).map(([id, p]) => ({
    id,
    ...p
  }));

  // Sort descending by score
  players.sort((a, b) => (b.score || 0) - (a.score || 0));

  const maxScore = Math.max(...players.map(p => p.score || 100), 100);
  const isLastQuestion = currentQuestionIndex + 1 >= totalQuestions;

  const leader = players[0];
  const lastPlayer = players[players.length - 1];

  // Commentary
  let commentary = "La competencia está reñida... pero reñida en ver quién tiene menos vergüenza.";
  if (leader && leader.score > 300) {
    commentary = `${leader.name} va de primero. Se nota que no tienes vida social y te pasas el día en la computadora.`;
  }
  if (lastPlayer && lastPlayer.score === 0 && players.length > 1) {
    commentary = `${lastPlayer.name} todavía tiene CERO puntos. ¿Viniste a jugar o a servir de adorno?`;
  }

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-6 px-4 py-2">
      
      {/* Top Banner */}
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" />
          <h2 className="text-sm md:text-base font-black uppercase tracking-wider text-white">
            TABLA DE POSICIONES (Ronda {currentQuestionIndex + 1}/{totalQuestions})
          </h2>
        </div>

        <span className="text-xs font-bold text-toxic-neon bg-toxic-neon/10 border border-toxic-neon/30 px-3 py-1 rounded-xl">
          {isLastQuestion ? '¡Última ronda terminada!' : 'En juego'}
        </span>
      </div>

      {/* Host Commentary */}
      <CharacterHost
        mood="SMUG"
        dialogue={commentary}
        size="sm"
        autoSpeak={true}
      />

      {/* Leaderboard List */}
      <div className="w-full flex flex-col gap-3">
        {players.map((player, index) => {
          const isMe = player.id === userId;
          const percentage = Math.max(8, ((player.score || 0) / maxScore) * 100);
          const color = AVATAR_COLORS[index % AVATAR_COLORS.length];

          return (
            <motion.div
              key={player.id}
              initial={{ x: -25, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: index * 0.08 }}
              className={`relative p-4 rounded-2xl border transition-all flex items-center gap-4 overflow-hidden ${
                isMe
                  ? 'bg-toxic-neon/10 border-toxic-neon shadow-lg shadow-toxic-neon/10'
                  : 'bg-[#131427] border-white/10'
              }`}
            >
              {/* Background Score Progress Fill */}
              <div
                className="absolute inset-y-0 left-0 bg-white/[0.04] pointer-events-none rounded-2xl"
                style={{ width: `${percentage}%` }}
              />

              {/* Position Rank */}
              <div className="w-8 flex items-center justify-center shrink-0">
                {index === 0 ? (
                  <span className="text-2xl" title="1º Lugar">👑</span>
                ) : index === 1 ? (
                  <span className="text-xl" title="2º Lugar">🥈</span>
                ) : index === 2 ? (
                  <span className="text-xl" title="3º Lugar">🥉</span>
                ) : index === players.length - 1 && players.length > 2 ? (
                  <Skull className="w-5 h-5 text-red-500" title="Último lugar" />
                ) : (
                  <span className="font-mono font-black text-sm text-white/50">#{index + 1}</span>
                )}
              </div>

              {/* Avatar Initial */}
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${color} flex items-center justify-center font-black text-lg text-white shadow-md shrink-0 border border-white/20`}
              >
                {player.name.charAt(0).toUpperCase()}
              </div>

              {/* Player Name & Tag */}
              <div className="flex-1 min-w-0 z-10">
                <div className="flex items-center gap-2">
                  <p className="font-extrabold text-sm md:text-base text-white truncate">
                    {player.name}
                  </p>
                  {isMe && (
                    <span className="text-[10px] uppercase font-black bg-toxic-neon text-black px-2 py-0.5 rounded-full">
                      TÚ
                    </span>
                  )}
                  {player.isHost && (
                    <span className="text-[10px] uppercase font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                      HOST
                    </span>
                  )}
                </div>

                {/* Points gained this round */}
                {player.lastRoundPoints > 0 ? (
                  <p className="text-xs text-toxic-neon font-bold flex items-center gap-1 mt-0.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +{player.lastRoundPoints} pts en esta ronda
                  </p>
                ) : (
                  <p className="text-xs text-red-400/70 font-semibold mt-0.5">
                    +0 pts (falló o tiempo expirado)
                  </p>
                )}
              </div>

              {/* Total Score Badge */}
              <div className="text-right z-10 shrink-0">
                <span className="text-2xl md:text-3xl font-black font-mono text-white tracking-tight">
                  {player.score || 0}
                </span>
                <span className="text-[10px] block font-bold text-white/40 uppercase">
                  PUNTOS
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Host Navigation Button */}
      <div className="w-full max-w-md mt-2 flex flex-col items-center">
        {isHost ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onNextQuestion}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-toxic-neon via-emerald-400 to-toxic-400 text-black font-black text-base md:text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-toxic-neon/30 hover:shadow-toxic-neon/50 transition-all border-2 border-black"
          >
            <span>{isLastQuestion ? 'VER PODIO FINAL' : 'SIGUIENTE PREGUNTA'}</span>
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </motion.button>
        ) : (
          <div className="w-full py-3 px-4 rounded-xl bg-white/5 border border-white/10 text-center animate-pulse">
            <p className="text-xs font-bold text-white/60">
              Esperando a que el Host avance a la siguiente ronda...
            </p>
          </div>
        )}
      </div>

    </div>
  );
}

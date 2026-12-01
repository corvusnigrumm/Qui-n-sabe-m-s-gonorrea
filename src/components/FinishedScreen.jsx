import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Trophy, Skull, RotateCcw, Award, Flame, HeartCrack } from 'lucide-react';
import CharacterHost from './CharacterHost';
import { sound } from '../services/soundEffects';
import { HOST_DIALOGUES } from '../data/questions';

export default function FinishedScreen({
  room,
  userId,
  isHost,
  onPlayAgain
}) {
  const players = Object.entries(room.players || {}).map(([id, p]) => ({
    id,
    ...p
  }));

  // Sort descending by score
  players.sort((a, b) => (b.score || 0) - (a.score || 0));

  const winner = players[0] || { name: 'Nadie', score: 0 };
  const runnerUp = players[1];
  const third = players[2];
  const loser = players.length > 1 ? players[players.length - 1] : null;

  // Trigger celebration confetti & fanfare
  useEffect(() => {
    sound.playFanfare();

    // Multistage confetti explosion
    const duration = 3.5 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#39ff14', '#ec4899', '#8b5cf6', '#eab308']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#39ff14', '#ec4899', '#8b5cf6', '#eab308']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  // Host dialogues
  const championDialogue = HOST_DIALOGUES.finishedChampion[0].replace(/\{winnerName\}/g, winner.name);
  const loserDialogue = loser 
    ? HOST_DIALOGUES.finishedLoser[0].replace(/\{loserName\}/g, loser.name)
    : "Bueno, al menos nadie quedó en último lugar absoluto.";

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-6 px-4 py-4">
      
      {/* Title */}
      <div className="text-center">
        <span className="text-xs font-black uppercase tracking-widest text-toxic-neon">
          FIN DE LA PARTIDA
        </span>
        <h1 className="text-3xl md:text-5xl font-black text-white text-glow-toxic">
          PODIO DE LA VERGÜENZA
        </h1>
      </div>

      {/* Host Roast on Winner */}
      <CharacterHost
        mood="BURLA"
        dialogue={championDialogue}
        playerName={winner.name}
        size="md"
        autoSpeak={true}
      />

      {/* 3D Visual Podium */}
      <div className="w-full flex items-end justify-center gap-2 md:gap-4 my-4 max-w-lg">
        
        {/* 2nd Place */}
        {runnerUp && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex-1 flex flex-col items-center"
          >
            <span className="text-2xl mb-1">🥈</span>
            <span className="text-xs font-bold text-white truncate max-w-[90px]">{runnerUp.name}</span>
            <span className="text-[11px] font-mono text-zinc-400 mb-2">{runnerUp.score} pts</span>
            <div className="w-full h-28 rounded-t-2xl bg-gradient-to-t from-slate-800 to-slate-600 border-t-2 border-slate-400 flex items-center justify-center font-black text-2xl text-slate-300 shadow-lg">
              2
            </div>
          </motion.div>
        )}

        {/* 1st Place (Winner) */}
        <motion.div
          initial={{ y: 70, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex-1 flex flex-col items-center z-10"
        >
          <div className="relative">
            <span className="text-4xl animate-bounce block">👑</span>
          </div>
          <span className="text-sm font-black text-amber-300 truncate max-w-[120px]">{winner.name}</span>
          <span className="text-xs font-mono font-bold text-toxic-neon mb-2">{winner.score} pts</span>
          <div className="w-full h-40 rounded-t-2xl bg-gradient-to-t from-amber-700 via-amber-500 to-yellow-400 border-t-4 border-yellow-200 flex flex-col items-center justify-center font-black text-4xl text-black shadow-2xl shadow-yellow-500/30">
            1
            <Trophy className="w-6 h-6 text-black mt-1" />
          </div>
        </motion.div>

        {/* 3rd Place */}
        {third && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex-1 flex flex-col items-center"
          >
            <span className="text-2xl mb-1">🥉</span>
            <span className="text-xs font-bold text-white truncate max-w-[90px]">{third.name}</span>
            <span className="text-[11px] font-mono text-zinc-400 mb-2">{third.score} pts</span>
            <div className="w-full h-20 rounded-t-2xl bg-gradient-to-t from-amber-900 to-amber-700 border-t-2 border-amber-600 flex items-center justify-center font-black text-2xl text-amber-300 shadow-lg">
              3
            </div>
          </motion.div>
        )}

      </div>

      {/* Humillación Máxima al Último Lugar */}
      {loser && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="w-full max-w-xl p-6 rounded-3xl bg-gradient-to-b from-red-950/80 via-zinc-950 to-black border-2 border-red-500/60 glow-red shadow-2xl text-center"
        >
          <div className="flex items-center justify-center gap-2 text-red-500 mb-2">
            <Skull className="w-6 h-6 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-widest text-red-400">
              EL REY DE LOS BURROS (ÚLTIMO LUGAR)
            </span>
            <Skull className="w-6 h-6 animate-pulse" />
          </div>

          <h3 className="text-3xl font-black text-white text-glow-pink">
            {loser.name}
          </h3>

          <p className="text-sm font-mono text-red-400 mt-1 mb-3">
            Con un paupérrimo total de {loser.score || 0} puntos
          </p>

          <div className="p-4 rounded-2xl bg-black/60 border border-red-500/30 text-xs md:text-sm text-red-200 italic leading-relaxed">
            "{loserDialogue}"
          </div>
        </motion.div>
      )}

      {/* Rematch Button for Host */}
      <div className="w-full max-w-md mt-4 flex flex-col items-center">
        {isHost ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onPlayAgain}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-toxic-neon via-emerald-400 to-toxic-400 text-black font-black text-base md:text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-toxic-neon/30 hover:shadow-toxic-neon/50 transition-all border-2 border-black"
          >
            <RotateCcw className="w-5 h-5 stroke-[2.5]" />
            <span>JUGAR OTRA PARTIDA (REVANCHA)</span>
          </motion.button>
        ) : (
          <div className="w-full py-3 px-4 rounded-xl bg-white/5 border border-white/10 text-center animate-pulse">
            <p className="text-xs font-bold text-white/60">
              Esperando a que el Host configure la revancha...
            </p>
          </div>
        )}
      </div>

    </div>
  );
}

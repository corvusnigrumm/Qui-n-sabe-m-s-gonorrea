import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Copy, 
  Check, 
  Crown, 
  Play, 
  Sparkles, 
  Share2, 
  Settings, 
  Volume2, 
  Flame 
} from 'lucide-react';
import CharacterHost from './CharacterHost';
import { HOST_DIALOGUES } from '../data/questions';
import { sound } from '../services/soundEffects';

export const AVATAR_COLORS = [
  'from-pink-500 to-rose-600',
  'from-purple-500 to-indigo-600',
  'from-cyan-500 to-blue-600',
  'from-emerald-400 to-teal-600',
  'from-amber-400 to-orange-600',
  'from-fuchsia-500 to-purple-700',
  'from-lime-400 to-green-600',
  'from-red-500 to-rose-700'
];

export default function Lobby({
  room,
  userId,
  isHost,
  onStartGame,
  onOpenAudioSettings,
  onOpenFirebaseSettings
}) {
  const [copied, setCopied] = useState(false);
  const players = Object.entries(room.players || {});
  const playerCount = players.length;

  // Random welcome dialogue from host
  const [welcomeDialogue] = useState(() => {
    const list = HOST_DIALOGUES.welcome;
    return list[Math.floor(Math.random() * list.length)];
  });

  const copyRoomCode = () => {
    navigator.clipboard.writeText(room.roomCode);
    sound.playSelect();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyShareLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`;
    navigator.clipboard.writeText(url);
    sound.playSelect();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-6 px-4 py-4">
      
      {/* Top Bar with Settings */}
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-toxic-neon animate-pulse" />
          <span className="text-xs uppercase tracking-widest text-white/60 font-bold">
            Sala en vivo: <span className="text-toxic-neon">{room.roomCode}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAudioSettings}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-toxic-neon transition-all flex items-center gap-1.5 text-xs font-semibold"
            title="Ajustes de Voz y Sonido"
          >
            <Volume2 className="w-4 h-4" />
            <span className="hidden sm:inline">Voz del Host</span>
          </button>

          <button
            onClick={onOpenFirebaseSettings}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-purple-400 transition-all flex items-center gap-1.5 text-xs font-semibold"
            title="Conexión Firebase"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Firebase</span>
          </button>
        </div>
      </div>

      {/* Host Character Welcoming */}
      <CharacterHost
        mood="SMUG"
        dialogue={welcomeDialogue}
        size="md"
      />

      {/* Room Code Showcase Box */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md p-6 rounded-3xl bg-gradient-to-b from-[#181a2e] to-[#0f101f] border-2 border-toxic-neon/50 glow-toxic flex flex-col items-center text-center shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-toxic-neon/10 rounded-full blur-2xl pointer-events-none" />

        <p className="text-xs uppercase font-black tracking-widest text-toxic-neon mb-1">
          CÓDIGO DE LA SALA
        </p>

        <div className="flex items-center justify-center gap-3 my-2">
          <span className="text-5xl md:text-6xl font-black tracking-widest font-mono text-white text-glow-toxic">
            {room.roomCode}
          </span>
          <button
            onClick={copyRoomCode}
            className="p-3 rounded-2xl bg-toxic-neon text-black hover:bg-toxic-300 active:scale-95 transition-all shadow-lg font-bold"
            title="Copiar Código"
          >
            {copied ? <Check className="w-6 h-6 stroke-[3]" /> : <Copy className="w-6 h-6 stroke-[2.5]" />}
          </button>
        </div>

        <p className="text-xs text-white/60 mt-1 mb-4">
          Comparte este código o el enlace directo para que tus amigos entren desde su móvil o PC.
        </p>

        <button
          onClick={copyShareLink}
          className="flex items-center gap-2 text-xs font-bold text-white/80 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl border border-white/10 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
          Copiar Enlace Directo
        </button>
      </motion.div>

      {/* Players Section */}
      <div className="w-full bg-[#121324]/80 rounded-3xl border border-white/10 p-6 backdrop-blur-md">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-toxic-neon" />
            <h2 className="text-lg font-black tracking-wide text-white">
              Víctimas Conectadas ({playerCount}/10)
            </h2>
          </div>
          <span className="text-xs font-semibold text-white/50">
            {playerCount < 2 ? 'Faltan jugadores' : '¡Listo para jugar!'}
          </span>
        </div>

        {/* Players Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {players.map(([pId, player], idx) => {
            const isMe = pId === userId;
            const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];

            return (
              <motion.div
                key={pId}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`relative p-3 rounded-2xl border flex flex-col items-center text-center transition-all ${
                  isMe
                    ? 'bg-toxic-neon/10 border-toxic-neon shadow-lg shadow-toxic-neon/20'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                {/* Crown for Host */}
                {player.isHost && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-black p-1 rounded-full shadow-md">
                    <Crown className="w-3.5 h-3.5 fill-black stroke-black" />
                  </div>
                )}

                {/* Avatar Initial Circle */}
                <div
                  className={`w-12 h-12 rounded-full bg-gradient-to-tr ${color} flex items-center justify-center font-black text-xl text-white shadow-inner mb-2 border-2 border-white/20`}
                >
                  {player.name.charAt(0).toUpperCase()}
                </div>

                {/* Name */}
                <p className="font-bold text-sm text-white truncate w-full px-1">
                  {player.name}
                </p>

                {/* Status indicator */}
                <div className="flex items-center gap-1 mt-1">
                  <span className="w-2 h-2 rounded-full bg-toxic-neon animate-pulse" />
                  <span className="text-[11px] text-white/50 font-medium">
                    {player.isHost ? 'Host' : isMe ? 'Tú' : 'Listo'}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Multi-tab tip if alone */}
        {playerCount < 2 && (
          <div className="mt-4 p-3 rounded-2xl bg-purple-950/40 border border-purple-500/30 text-xs text-purple-200 flex items-center gap-3">
            <Flame className="w-5 h-5 text-purple-400 shrink-0" />
            <div>
              <p className="font-bold">¿Quieres probar la sincronización multijugador ahora mismo?</p>
              <p className="text-purple-300/80">
                Abre una ventana de incógnito o en otro navegador, entra con este mismo código <strong className="text-white">({room.roomCode})</strong> y pon otro nombre. ¡Verás cómo se sincroniza en vivo!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Host Action Button / Waiting Message */}
      <div className="w-full max-w-md flex flex-col items-center">
        {isHost ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onStartGame}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-toxic-neon via-emerald-400 to-toxic-400 text-black font-black text-lg md:text-xl uppercase tracking-wider flex items-center justify-center gap-3 shadow-xl shadow-toxic-neon/30 hover:shadow-toxic-neon/50 transition-all border-2 border-black"
          >
            <Play className="w-6 h-6 fill-black stroke-black" />
            ¡INICIAR PARTIDA!
          </motion.button>
        ) : (
          <div className="w-full py-4 px-6 rounded-2xl bg-white/5 border border-white/10 text-center animate-pulse">
            <p className="text-sm font-bold text-toxic-neon flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4" />
              Esperando a que el Host inicie la masacre...
            </p>
          </div>
        )}
      </div>

    </div>
  );
}

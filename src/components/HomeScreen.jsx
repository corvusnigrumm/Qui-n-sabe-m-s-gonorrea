import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, 
  LogIn, 
  PlusCircle, 
  Skull, 
  Volume2, 
  Settings, 
  Flame, 
  HelpCircle,
  Sparkles
} from 'lucide-react';
import CharacterHost from './CharacterHost';
import { sound } from '../services/soundEffects';

export default function HomeScreen({
  onCreateRoom,
  onJoinRoom,
  onOpenAudioSettings,
  onOpenFirebaseSettings,
  initialRoomCode = ''
}) {
  const [nickname, setNickname] = useState(() => {
    return localStorage.getItem('trivia_nickname') || '';
  });
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [activeTab, setActiveTab] = useState(initialRoomCode ? 'join' : 'create');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
      setActiveTab('join');
    }
  }, [initialRoomCode]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setError('Escribe un Nickname para que Don Tóxico sepa a quién insultar.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    localStorage.setItem('trivia_nickname', nickname.trim());
    sound.playSelect();

    try {
      await onCreateRoom(nickname.trim());
    } catch (err) {
      setError(err.message || 'Error al crear la sala.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setError('Escribe un Nickname.');
      return;
    }
    if (!roomCode.trim() || roomCode.trim().length < 4) {
      setError('Introduce un código de sala válido de 4 letras.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    localStorage.setItem('trivia_nickname', nickname.trim());
    sound.playSelect();

    try {
      await onJoinRoom(roomCode.trim().toUpperCase(), nickname.trim());
    } catch (err) {
      setError(err.message || 'No se pudo entrar a la sala.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-6 px-4 py-8">
      
      {/* Top Controls */}
      <div className="w-full flex justify-end gap-2">
        <button
          onClick={onOpenAudioSettings}
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-toxic-neon transition-all flex items-center gap-1.5 text-xs font-semibold"
          title="Ajustes de Voz del Host"
        >
          <Volume2 className="w-4 h-4" />
          <span>Voz del Host</span>
        </button>

        <button
          onClick={onOpenFirebaseSettings}
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-purple-400 transition-all flex items-center gap-1.5 text-xs font-semibold"
          title="Configuración Firebase"
        >
          <Settings className="w-4 h-4" />
          <span>Firebase</span>
        </button>
      </div>

      {/* Main Title / Logo */}
      <div className="text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-toxic-neon/10 border border-toxic-neon/30 text-toxic-neon text-xs font-black uppercase tracking-widest mb-3"
        >
          <Skull className="w-4 h-4 animate-bounce" />
          Party Game Multijugador Tóxico
        </motion.div>

        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight drop-shadow-xl text-glow-toxic">
          TRIVIA <span className="text-toxic-neon">TÓXICA</span>
        </h1>
        <p className="text-xs md:text-sm text-white/60 font-medium mt-1">
          ¿Quién sabe más o quién es más ignorante?
        </p>
      </div>

      {/* Host Preview / Greeting */}
      <CharacterHost
        mood="SMUG"
        dialogue="¿Crees que eres el más inteligente de tu grupo? Prepárate para ser humillado públicamente."
        size="md"
        autoSpeak={false}
      />

      {/* Tabs: Crear Sala vs Unirse */}
      <div className="w-full bg-[#131427] p-1.5 rounded-2xl border border-white/10 flex gap-1">
        <button
          onClick={() => {
            sound.playSelect();
            setActiveTab('create');
            setError('');
          }}
          className={`flex-1 py-3 rounded-xl font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
            activeTab === 'create'
              ? 'bg-toxic-neon text-black shadow-lg shadow-toxic-neon/20'
              : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          Crear Sala (Host)
        </button>

        <button
          onClick={() => {
            sound.playSelect();
            setActiveTab('join');
            setError('');
          }}
          className={`flex-1 py-3 rounded-xl font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
            activeTab === 'join'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}
        >
          <LogIn className="w-4 h-4" />
          Unirse a Sala
        </button>
      </div>

      {/* Form Card */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full bg-gradient-to-b from-[#181a30] to-[#0d0e1c] p-6 rounded-3xl border-2 border-white/10 shadow-2xl"
      >
        <form onSubmit={activeTab === 'create' ? handleCreate : handleJoin} className="flex flex-col gap-4">
          
          {/* Nickname Input */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-white/80 mb-2">
              Tu Nickname / Apodo:
            </label>
            <input
              type="text"
              maxLength={15}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ej. Carlos, La Fiera, Genio..."
              className="w-full bg-[#0a0a14] border-2 border-white/15 rounded-2xl px-4 py-3.5 text-white font-bold text-base focus:border-toxic-neon focus:outline-none transition-colors placeholder:text-white/20"
              required
            />
          </div>

          {/* Room Code Input (Only if joining) */}
          {activeTab === 'join' && (
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-white/80 mb-2">
                Código de Sala (4 Letras):
              </label>
              <input
                type="text"
                maxLength={4}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="Ej. X9K2"
                className="w-full bg-[#0a0a14] border-2 border-white/15 rounded-2xl px-4 py-3.5 text-white font-black text-2xl tracking-widest text-center uppercase focus:border-purple-500 focus:outline-none transition-colors placeholder:text-white/20 font-mono"
                required
              />
            </div>
          )}

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-3 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs font-bold text-center flex items-center justify-center gap-1.5"
            >
              <Flame className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Submit Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={isSubmitting}
            type="submit"
            className={`w-full py-4 rounded-2xl font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl transition-all border-2 border-black ${
              activeTab === 'create'
                ? 'bg-toxic-neon text-black shadow-toxic-neon/30 hover:bg-toxic-300'
                : 'bg-purple-600 text-white shadow-purple-600/30 hover:bg-purple-500'
            }`}
          >
            {isSubmitting ? (
              <span className="animate-pulse">Conectando...</span>
            ) : activeTab === 'create' ? (
              <>
                <Play className="w-5 h-5 fill-black" />
                <span>Crear Sala y Ser Host</span>
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>Entrar a la Sala</span>
              </>
            )}
          </motion.button>
        </form>
      </motion.div>

      {/* Quick rules banner */}
      <div className="w-full text-center text-xs text-white/40 flex items-center justify-center gap-4">
        <span>🎮 2 a 10 Jugadores</span>
        <span>⚡ 15s por Pregunta</span>
        <span>💀 Roasts Personalizados</span>
      </div>

    </div>
  );
}

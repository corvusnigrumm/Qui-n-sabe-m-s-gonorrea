import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Volume2, Mic, Play, Sliders } from 'lucide-react';
import { tts } from '../services/ttsService';
import { sound } from '../services/soundEffects';

export default function AudioSettingsModal({ isOpen, onClose }) {
  const [voices, setVoices] = useState([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [pitch, setPitch] = useState(tts.pitch);
  const [rate, setRate] = useState(tts.rate);
  const [soundEnabled, setSoundEnabled] = useState(!sound.muted);

  useEffect(() => {
    if (isOpen) {
      const vList = tts.getSpanishVoices();
      setVoices(vList.length > 0 ? vList : tts.voices);
      if (tts.selectedVoice) {
        setSelectedVoiceUri(tts.selectedVoice.voiceURI);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTest = () => {
    sound.playRoastSting();
    tts.speak("¡Probando, probando! A ver si con este tono me entiendes mejor, pedazo de bestia.", {
      pitch,
      rate
    });
  };

  const handleVoiceChange = (e) => {
    const uri = e.target.value;
    setSelectedVoiceUri(uri);
    tts.setVoice(uri);
  };

  const handlePitchChange = (e) => {
    const val = parseFloat(e.target.value);
    setPitch(val);
    tts.setPitch(val);
  };

  const handleRateChange = (e) => {
    const val = parseFloat(e.target.value);
    setRate(val);
    tts.setRate(val);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.setMuted(!next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-md bg-[#141528] border-2 border-white/20 rounded-3xl p-6 shadow-2xl relative"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
          <Sliders className="w-5 h-5 text-toxic-neon" />
          <h2 className="text-lg font-black text-white">Ajustes de Voz del Host</h2>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          
          {/* Voice selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1">
              Voz en Español (TTS)
            </label>
            <select
              value={selectedVoiceUri}
              onChange={handleVoiceChange}
              className="w-full bg-[#0a0a14] border border-white/20 rounded-xl px-3 py-2 text-white font-medium focus:border-toxic-neon focus:outline-none text-xs"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Tone / Pitch */}
          <div>
            <div className="flex justify-between text-xs font-bold text-white/70 mb-1">
              <span>Tono / Sarcasmo (Pitch): {pitch.toFixed(2)}</span>
              <span className="text-toxic-neon">
                {pitch > 1.2 ? 'Agresivo / Agudo' : pitch < 0.9 ? 'Grave / Demoníaco' : 'Sarcástico Normal'}
              </span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.05"
              value={pitch}
              onChange={handlePitchChange}
              className="w-full accent-toxic-neon cursor-pointer"
            />
          </div>

          {/* Speed / Rate */}
          <div>
            <div className="flex justify-between text-xs font-bold text-white/70 mb-1">
              <span>Velocidad (Rate): {rate.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.4"
              step="0.05"
              value={rate}
              onChange={handleRateChange}
              className="w-full accent-toxic-neon cursor-pointer"
            />
          </div>

          {/* Sound FX Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
            <span className="text-xs font-bold text-white">Efectos de sonido (campanas, abucheos, timer)</span>
            <button
              onClick={toggleSound}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-colors ${
                soundEnabled ? 'bg-toxic-neon text-black' : 'bg-white/10 text-white/40'
              }`}
            >
              {soundEnabled ? 'ACTIVADOS' : 'MUTED'}
            </button>
          </div>

          {/* Test Voice Button */}
          <button
            onClick={handleTest}
            className="w-full mt-2 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            Probar Insulto de Prueba
          </button>

        </div>
      </motion.div>
    </div>
  );
}

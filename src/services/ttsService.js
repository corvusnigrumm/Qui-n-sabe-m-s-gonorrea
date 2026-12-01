// Web Speech API (TTS) Service for the Toxic Host
class TTSService {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.enabled = true;
    this.rate = 1.05;
    this.pitch = 1.15; // Slightly higher/sharper for condescending/sarcastic tone
    this.volume = 1.0;
    this.selectedVoice = null;
    this.voices = [];
    this.initVoices();
  }

  initVoices() {
    if (!this.synth) return;

    const load = () => {
      this.voices = this.synth.getVoices();
      // Look for Spanish voices
      const spanishVoice = this.voices.find(v => v.lang.startsWith('es') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Microsoft') || v.name.includes('Paulina') || v.name.includes('Jorge') || v.name.includes('Monica')));
      this.selectedVoice = spanishVoice || this.voices.find(v => v.lang.startsWith('es')) || this.voices[0] || null;
    };

    load();
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = load;
    }
  }

  getSpanishVoices() {
    return this.voices.filter(v => v.lang.startsWith('es'));
  }

  setVoice(voiceUri) {
    const v = this.voices.find(voice => voice.voiceURI === voiceUri);
    if (v) this.selectedVoice = v;
  }

  setPitch(pitch) {
    this.pitch = pitch;
  }

  setRate(rate) {
    this.rate = rate;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  speak(text, options = {}) {
    if (!this.enabled || !this.synth) return Promise.resolve();

    return new Promise((resolve) => {
      this.stop(); // Stop any pending utterance

      // Filter and clean text for natural speech pronunciation
      const cleanText = text
        .replace(/¿|¡/g, '')
        .replace(/\.\.\./g, ', ')
        .replace(/[\*\_]/g, '');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.voice = this.selectedVoice;
      utterance.pitch = options.pitch || this.pitch;
      utterance.rate = options.rate || this.rate;
      utterance.volume = options.volume || this.volume;

      utterance.onend = () => resolve();
      utterance.onerror = (e) => {
        console.warn("TTS Error:", e);
        resolve();
      };

      // Workaround for Chrome long utterance bug
      this.synth.speak(utterance);
    });
  }

  // Speak a tailored roast with dramatic mocking emphasis
  speakRoast(playerName, roastText) {
    const introPhrases = [
      `Atención a todos... `,
      `Miren esta joyita... `,
      `No puede ser... `,
      `Dios mío... `,
      `Pero qué tenemos aquí... `
    ];
    const intro = introPhrases[Math.floor(Math.random() * introPhrases.length)];
    const fullText = `${intro} ${roastText}`;
    return this.speak(fullText, { pitch: 1.2, rate: 1.05 });
  }

  speakPraise(playerName, quip) {
    const fullText = `¡Vaya milagro! ${playerName}. ${quip}`;
    return this.speak(fullText, { pitch: 1.05, rate: 1.1 });
  }

  speakTimeout(playerName) {
    const timeouts = [
      `${playerName}... ¿te quedaste congelado o las dos neuronas hicieron corto circuito?`,
      `A ${playerName} se le acabó el tiempo mirando la pantalla como estatua. ¡Qué vergüenza!`,
      `El cerebro de ${playerName} no pudo procesar la pregunta a tiempo. Increíble.`
    ];
    const picked = timeouts[Math.floor(Math.random() * timeouts.length)];
    return this.speak(picked, { pitch: 1.15, rate: 1.0 });
  }
}

export const tts = new TTSService();

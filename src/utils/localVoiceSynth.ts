import type { HostMood } from '../game/types';

export interface LocalVoiceCallbacks {
  onSpeakingChange?: (speaking: boolean) => void;
  onLevel?: (level: number) => void;
}

class LocalVoiceSynth {
  private callbacks: LocalVoiceCallbacks = {};
  private muted = false;
  private pulseTimer: number | null = null;
  private speakDelayTimer: number | null = null;
  private isSpeaking = false;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voicesListenerBound = false;
  private currentAudio: HTMLAudioElement | null = null;

  public setCallbacks(callbacks: LocalVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      ('speechSynthesis' in window || typeof Audio !== 'undefined')
    );
  }

  public prime() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!this.voicesListenerBound) {
      this.voicesListenerBound = true;
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.cachedVoice = null;
        this.pickSpanishVoice();
      });
    }
    this.pickSpanishVoice();
  }

  private pickSpanishVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    if (this.cachedVoice && voices.includes(this.cachedVoice)) {
      return this.cachedVoice;
    }

    const spanishVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith('es')
    );
    const pool = spanishVoices.length > 0 ? spanishVoices : voices;

    const preferred =
      pool.find((v) =>
        /monica|paulina|helena|sabina|lucia|laura|elena|paloma|carmen|google español|microsoft/i.test(
          v.name
        )
      ) ?? pool[0];

    this.cachedVoice = preferred ?? null;
    return this.cachedVoice;
  }

  private startLevelPulse(mood: HostMood) {
    this.stopLevelPulse();
    let phase = 0;
    this.pulseTimer = window.setInterval(() => {
      if (!this.isSpeaking) {
        this.stopLevelPulse();
        return;
      }
      phase += 0.55;
      const base = mood === 'angry' ? 0.65 : 0.45;
      const wave = Math.abs(
        Math.sin(phase) * 0.45 + Math.cos(phase * 1.7) * 0.25
      );
      this.callbacks.onLevel?.(Math.min(1, base + wave * 0.5));
    }, 65);
  }

  private stopLevelPulse() {
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }

  public stop() {
    if (this.speakDelayTimer !== null) {
      window.clearTimeout(this.speakDelayTimer);
      this.speakDelayTimer = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // Ignorar errores al detener audio
      }
      this.currentAudio = null;
    }
    this.stopLevelPulse();
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.callbacks.onSpeakingChange?.(false);
      this.callbacks.onLevel?.(0);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignorar errores de cancelación
      }
    }
  }

  public speak(text: string, mood: HostMood, audioUrl?: string) {
    if (this.muted || !this.isSupported()) return;
    const clean = text.trim();
    if (!clean && !audioUrl) return;

    this.stop();

    // 1. Si hay un archivo de audio local (.mp3 / .wav), intentar reproducirlo primero
    if (audioUrl && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(audioUrl);
        this.currentAudio = audio;

        const finishAudio = () => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          this.stopLevelPulse();
          if (this.isSpeaking) {
            this.isSpeaking = false;
            this.callbacks.onSpeakingChange?.(false);
            this.callbacks.onLevel?.(0);
          }
        };

        audio.onplay = () => {
          this.isSpeaking = true;
          this.callbacks.onSpeakingChange?.(true);
          this.startLevelPulse(mood);
        };
        audio.onended = finishAudio;
        audio.onerror = () => {
          finishAudio();
          // Fallback automático a TTS del navegador si el archivo no existe o falla
          if (clean) this.speakWithTTS(clean, mood);
        };

        audio.play().catch(() => {
          finishAudio();
          if (clean) this.speakWithTTS(clean, mood);
        });
        return;
      } catch {
        // Fallback a TTS
      }
    }

    // 2. Síntesis de voz gratuita nativa del navegador
    if (clean) {
      this.speakWithTTS(clean, mood);
    }
  }

  private speakWithTTS(clean: string, mood: HostMood) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    this.prime();
    const wasBusy =
      window.speechSynthesis.speaking || window.speechSynthesis.pending;

    const dispatchSpeak = () => {
      this.speakDelayTimer = null;
      if (this.muted) return;
      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        const voice = this.pickSpanishVoice();
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = 'es-ES';
        }

        if (mood === 'angry') {
          utterance.pitch = 1.18;
          utterance.rate = 1.12;
        } else if (mood === 'mocking') {
          utterance.pitch = 1.06;
          utterance.rate = 0.96;
        } else {
          utterance.pitch = 1.02;
          utterance.rate = 1.04;
        }
        utterance.volume = 1;

        utterance.onstart = () => {
          this.isSpeaking = true;
          this.callbacks.onSpeakingChange?.(true);
          this.startLevelPulse(mood);
        };

        utterance.onboundary = () => {
          if (this.isSpeaking) {
            this.callbacks.onLevel?.(mood === 'angry' ? 0.95 : 0.78);
          }
        };

        const finish = () => {
          this.stopLevelPulse();
          if (this.isSpeaking) {
            this.isSpeaking = false;
            this.callbacks.onSpeakingChange?.(false);
            this.callbacks.onLevel?.(0);
          }
        };

        utterance.onend = finish;
        utterance.onerror = finish;

        window.speechSynthesis.speak(utterance);
      } catch {
        this.stopLevelPulse();
      }
    };

    if (wasBusy) {
      this.speakDelayTimer = window.setTimeout(dispatchSpeak, 30);
    } else {
      dispatchSpeak();
    }
  }
}

export const localVoice = new LocalVoiceSynth();

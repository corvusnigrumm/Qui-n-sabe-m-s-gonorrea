// Web Audio API Sound Effects Synthesizer
// Guarantees audio playback without needing external assets or broken links

class SoundEffectsService {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.5;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  playTone(freq, type, duration, gainStart = 0.3, gainEnd = 0.01) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainStart * this.volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, gainEnd * this.volume), this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // Chime when an answer is locked
  playSelect() {
    this.playTone(600, 'sine', 0.08, 0.2, 0.01);
  }

  // Ticking sound during timer countdown
  playTick(isUrgent = false) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const freq = isUrgent ? 880 : 440;
    this.playTone(freq, 'triangle', 0.04, isUrgent ? 0.3 : 0.15, 0.001);
  }

  // Correct answer sound
  playCorrect() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.25, 0.3, 0.01);
      }, i * 90);
    });
  }

  // Error buzzer
  playBuzzer() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(90, this.ctx.currentTime + 0.4);

      gain.gain.setValueAtTime(0.4 * this.volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.45);
    } catch (e) {}
  }

  // Fail trombone (Wah wah wah wahhh)
  playSadTrombone() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const notes = [
      { f: 293.66, d: 0.35 }, // D4
      { f: 277.18, d: 0.35 }, // C#4
      { f: 261.63, d: 0.35 }, // C4
      { f: 246.94, d: 0.7 }   // B3 (slide)
    ];

    let delay = 0;
    notes.forEach((note, index) => {
      setTimeout(() => {
        try {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';

          const now = this.ctx.currentTime;
          osc.frequency.setValueAtTime(note.f, now);
          if (index === 3) {
            osc.frequency.linearRampToValueAtTime(note.f - 25, now + note.d);
          }

          gain.gain.setValueAtTime(0.3 * this.volume, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + note.d);

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start();
          osc.stop(now + note.d);
        } catch (e) {}
      }, delay);
      delay += note.d * 1000 + 40;
    });
  }

  // Toxic dramatic laugh / sting
  playRoastSting() {
    this.playBuzzer();
    setTimeout(() => {
      this.playSadTrombone();
    }, 250);
  }

  // Dramatic Whoosh for reveal
  playWhoosh() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const bufferSize = this.ctx.sampleRate * 0.3;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(2500, this.ctx.currentTime + 0.15);
      filter.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.3);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.4 * this.volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start();
    } catch (e) {}
  }

  // Fanfare for winner
  playFanfare() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const chords = [
      { f: 523.25, t: 0 },
      { f: 659.25, t: 150 },
      { f: 783.99, t: 300 },
      { f: 1046.50, t: 450 },
      { f: 1318.51, t: 650 },
    ];

    chords.forEach(({ f, t }) => {
      setTimeout(() => {
        this.playTone(f, 'square', 0.35, 0.25, 0.01);
      }, t);
    });
  }
}

export const sound = new SoundEffectsService();

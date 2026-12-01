import type { GameVoiceEvent } from '../game/liveProtocol';

export type VoiceStatus = 'disconnected' | 'connecting' | 'ready' | 'error';

export interface LiveAudioCallbacks {
  onStatusChange?: (status: VoiceStatus) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onOutputLevel?: (level: number) => void;
  onOutputTranscript?: (text: string, isNewTurn: boolean) => void;
  onInputTranscript?: (text: string) => void;
  onError?: (message: string) => void;
}

function float32ToBase64Pcm16(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export class LiveAudioClient {
  private ws: WebSocket | null = null;
  private status: VoiceStatus = 'disconnected';
  private callbacks: LiveAudioCallbacks = {};

  private outputCtx: AudioContext | null = null;
  private outputGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private nextStartTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private meterRaf: number | null = null;
  private isSpeaking = false;
  private isMuted = false;
  private isNewTranscriptTurn = true;

  private inputCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micProcessor: ScriptProcessorNode | null = null;
  private micActive = false;

  public setCallbacks(callbacks: LiveAudioCallbacks) {
    this.callbacks = callbacks;
  }

  public getStatus(): VoiceStatus {
    return this.status;
  }

  public isMicEnabled(): boolean {
    return this.micActive;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.outputGain && this.outputCtx) {
      this.outputGain.gain.setValueAtTime(
        muted ? 0 : 1,
        this.outputCtx.currentTime
      );
    }
  }

  private setStatus(next: VoiceStatus) {
    this.status = next;
    this.callbacks.onStatusChange?.(next);
  }

  private ensureOutputContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.outputCtx) {
      this.outputCtx = new AudioCtx({ sampleRate: 24000 });
      this.outputGain = this.outputCtx.createGain();
      this.outputGain.gain.value = this.isMuted ? 0 : 1;
      this.analyser = this.outputCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.outputGain.connect(this.analyser);
      this.analyser.connect(this.outputCtx.destination);
    }
    if (this.outputCtx.state === 'suspended') {
      this.outputCtx.resume().catch(() => {});
    }
    return this.outputCtx;
  }

  private startLevelMeter() {
    if (this.meterRaf !== null) return;
    const dataArray = new Uint8Array(128);

    const tick = () => {
      if (!this.analyser || this.activeSources.size === 0) {
        if (this.isSpeaking) {
          this.isSpeaking = false;
          this.callbacks.onSpeakingChange?.(false);
          this.callbacks.onOutputLevel?.(0);
        }
        this.meterRaf = null;
        return;
      }

      this.analyser.getByteTimeDomainData(dataArray);
      let sumSq = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const norm = (dataArray[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / dataArray.length);
      const level = Math.min(1, rms * 3.8);
      this.callbacks.onOutputLevel?.(level);
      this.meterRaf = window.requestAnimationFrame(tick);
    };

    this.meterRaf = window.requestAnimationFrame(tick);
  }

  private clearOutputQueue() {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeSources.clear();
    this.nextStartTime = 0;
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.callbacks.onSpeakingChange?.(false);
      this.callbacks.onOutputLevel?.(0);
    }
  }

  private playAudioChunk(base64: string) {
    const ctx = this.ensureOutputContext();
    if (!ctx || !this.outputGain) return;

    const samples = base64Pcm16ToFloat32(base64);
    if (samples.length === 0) return;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.outputGain);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.02;
    }

    const startAt = this.nextStartTime;
    this.nextStartTime = startAt + buffer.duration;

    this.activeSources.add(source);
    if (!this.isSpeaking) {
      this.isSpeaking = true;
      this.callbacks.onSpeakingChange?.(true);
    }
    this.startLevelMeter();

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && this.isSpeaking) {
        this.isSpeaking = false;
        this.callbacks.onSpeakingChange?.(false);
        this.callbacks.onOutputLevel?.(0);
      }
    };

    source.start(startAt);
  }

  public async connect(): Promise<void> {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.ensureOutputContext();
    this.setStatus('connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/live`;

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === 'ready') {
        this.setStatus('ready');
        return;
      }

      if (msg.type === 'audio' && typeof msg.audio === 'string') {
        this.playAudioChunk(msg.audio);
        return;
      }

      if (msg.type === 'interrupted') {
        this.clearOutputQueue();
        this.isNewTranscriptTurn = true;
        return;
      }

      if (
        msg.type === 'outputTranscript' &&
        typeof msg.text === 'string'
      ) {
        this.callbacks.onOutputTranscript?.(
          msg.text,
          this.isNewTranscriptTurn
        );
        this.isNewTranscriptTurn = false;
        return;
      }

      if (msg.type === 'inputTranscript' && typeof msg.text === 'string') {
        this.callbacks.onInputTranscript?.(msg.text);
        return;
      }

      if (msg.type === 'turnComplete') {
        this.isNewTranscriptTurn = true;
        return;
      }

      if (msg.type === 'error' && typeof msg.message === 'string') {
        this.setStatus('error');
        this.callbacks.onError?.(msg.message);
      }
    };

    ws.onerror = () => {
      this.setStatus('error');
      this.callbacks.onError?.(
        'No se pudo conectar con el canal de voz en vivo.'
      );
    };

    ws.onclose = () => {
      this.stopMicrophone();
      this.clearOutputQueue();
      if (this.status !== 'error') {
        this.setStatus('disconnected');
      }
      this.ws = null;
    };
  }

  public sendGameEvent(event: GameVoiceEvent) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (this.status !== 'ready') return;
    // Clear stale speech from previous round before narrating next cue
    this.clearOutputQueue();
    this.isNewTranscriptTurn = true;
    this.ws.send(JSON.stringify({ type: 'event', event }));
  }

  public async startMicrophone(): Promise<boolean> {
    if (this.micActive) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.callbacks.onError?.(
        'Tu navegador no permite capturar audio del micrófono.'
      );
      return false;
    }

    if (this.status !== 'ready') {
      await this.connect();
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      if (inputCtx.state === 'suspended') {
        await inputCtx.resume();
      }

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (e) => {
        if (!this.micActive || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
          return;
        }
        const channel = e.inputBuffer.getChannelData(0);
        const base64 = float32ToBase64Pcm16(channel);
        this.ws.send(JSON.stringify({ type: 'audio', audio: base64 }));
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);

      this.micStream = stream;
      this.inputCtx = inputCtx;
      this.micSource = source;
      this.micProcessor = processor;
      this.micActive = true;
      return true;
    } catch {
      this.callbacks.onError?.(
        'Permiso de micrófono denegado. Puedes seguir jugando y escuchando al anfitrión.'
      );
      return false;
    }
  }

  public stopMicrophone() {
    this.micActive = false;
    try {
      this.micProcessor?.disconnect();
      this.micSource?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    this.micProcessor = null;
    this.micSource = null;

    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => {});
      this.inputCtx = null;
    }
  }

  public disconnect() {
    this.stopMicrophone();
    this.clearOutputQueue();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.setStatus('disconnected');
  }
}

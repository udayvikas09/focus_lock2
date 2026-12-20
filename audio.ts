export type SoundscapeMode = 'off' | 'brown' | 'rain' | 'drone';

export const SOUNDSCAPE_OPTIONS: { id: SoundscapeMode; label: string }[] = [
  { id: 'off', label: 'Silent' },
  { id: 'brown', label: 'Brown noise' },
  { id: 'rain', label: 'Soft rain' },
  { id: 'drone', label: 'Warm drone' },
];

/**
 * Synthesizes gentle ambient soundscapes purely with the Web Audio API.
 * Zero external audio files required.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private mode: SoundscapeMode = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private clearActive(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Already disconnected
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'brown' | 'pink'): AudioBuffer {
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public setVolume(vol: number): void {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.ctx && this.masterGain && this.mode !== 'off') {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.5, this.ctx.currentTime, 0.08);
    }
  }

  public setMode(next: SoundscapeMode): void {
    if (next === this.mode) return;
    this.mode = next;

    if (next === 'off') {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(0, now, 0.08);
        window.setTimeout(() => {
          if (this.mode === 'off') this.clearActive();
        }, 260);
      } else {
        this.clearActive();
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.clearActive();

    if (next === 'brown') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown');
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 380;

      source.connect(filter);
      filter.connect(this.masterGain);
      source.start();

      this.activeSources.push(source);
      this.activeNodes.push(filter);
    } else if (next === 'rain') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink');
      source.loop = true;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 420;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2200;

      // Subtle slow swell to evoke falling rain
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.12;
      const modGain = ctx.createGain();
      modGain.gain.value = 0.88;

      lfo.connect(lfoGain);
      lfoGain.connect(modGain.gain);

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(modGain);
      modGain.connect(this.masterGain);

      source.start();
      lfo.start();

      this.activeSources.push(source, lfo);
      this.activeNodes.push(highpass, lowpass, lfoGain, modGain);
    } else if (next === 'drone') {
      const freqs = [110, 164.81, 220];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 360;
      filter.connect(this.masterGain);
      this.activeNodes.push(filter);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.22 : idx === 1 ? 0.08 : 0.06;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.activeSources.push(osc);
        this.activeNodes.push(g);
      });
    }

    this.masterGain.gain.setTargetAtTime(this.volume * 0.5, ctx.currentTime, 0.18);
  }
}

export const ambientAudio = new AmbientAudioEngine();

// Web Audio API Synthesizer for Lab Sound FX & Haptic Clicks
// Extended with 6 experiment-tuned synthesis methods

class LabAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  // Active nodes for continuous synth (spring oscillation, etc.)
  private continuousNodes: Map<string, { osc: OscillatorNode; gain: GainNode }> = new Map();

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // ─── Generic Utilities ─────────────────────────────────────────────────────

  /** Soft tactile click for switches, presets, or buttons */
  playClick(pitch: number = 600, duration: number = 0.04) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.4, this.ctx.currentTime + duration);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {}
  }

  /** Notch tick for slider dragging */
  playSliderTick() {
    this.playClick(1100, 0.02);
  }

  /** Optical laser toggle or spark */
  playLaserBeep() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1760, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch {}
  }

  // ─── Experiment-Tuned Synthesis Methods ────────────────────────────────────

  /**
   * Pitched harmonic resonance — pendulum swing, wave resonance, heat hum.
   * @param frequencyHz - physical natural frequency of the system
   * @param amplitude - 0.0 to 1.0 normalized amplitude
   * @param duration - seconds (default 0.4)
   */
  playResonance(frequencyHz: number, amplitude: number = 0.5, duration: number = 0.4) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const freq = Math.max(20, Math.min(2000, frequencyHz));
      const osc = this.ctx.createOscillator();
      const modOsc = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      // FM synthesis: carrier at freq, modulated by freq * 0.5
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      modOsc.type = 'sine';
      modOsc.frequency.setValueAtTime(freq * 0.5, this.ctx.currentTime);
      modGain.gain.setValueAtTime(freq * 0.3, this.ctx.currentTime);

      const vol = Math.max(0.01, Math.min(0.14, amplitude * 0.12));
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, this.ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime + duration * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      modOsc.connect(modGain);
      modGain.connect(osc.frequency);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      modOsc.start();
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
      modOsc.stop(this.ctx.currentTime + duration);
    } catch {}
  }

  /**
   * Capacitor / solenoid spark discharge sound.
   * Higher voltage = sharper, harsher burst.
   * @param voltageV - circuit voltage (0 to ~20V)
   */
  playSparkDischarge(voltageV: number) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const bufferSize = 2048;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 200);
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(400 + Math.min(voltageV, 20) * 20, this.ctx.currentTime);
      filter.Q.setValueAtTime(0.5, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();
      source.stop(this.ctx.currentTime + 0.06);
    } catch {}
  }

  /**
   * Water bubble plunge — depth dependent (deeper = lower pitch, longer duration).
   * Used for hydrostatic probe, hydrometer fluid switch.
   * @param depthCm - immersion depth in cm (0 to 30)
   */
  playFluidBubble(depthCm: number) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const startFreq = Math.max(100, 400 - depthCm * 6);
      const endFreq = startFreq * 0.4;
      const dur = 0.08 + depthCm * 0.003;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + dur);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + dur);
    } catch {}
  }

  /**
   * Pendulum swing air-swoosh at zero-crossing peak velocity.
   * @param velocityMps - tangential velocity in m/s
   * @param maxVelocity - normalization reference
   */
  playPendulumSwing(velocityMps: number, maxVelocity: number = 3.0) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const bufferSize = 4096;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        // Brown noise (accumulate for spectral tilt)
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.6));
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      const normalizedV = Math.min(1, Math.abs(velocityMps) / Math.max(0.01, maxVelocity));
      gain.gain.setValueAtTime(normalizedV * 0.06, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();
      source.stop(this.ctx.currentTime + 0.12);
    } catch {}
  }

  /**
   * Total Internal Reflection transition — plays once when critial angle crossed.
   */
  playLaserTIR() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1760, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(3520, this.ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.07, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.06);
    } catch {}
  }

  /**
   * Spring oscillation continuous hum — tuned to actual natural frequency.
   * Call startSpringHum() when simulation starts; stopSpringHum() on pause.
   * @param naturalFreqHz - omega_n / (2 * pi)
   * @param amplitude - 0.0 to 1.0 normalized amplitude
   */
  startSpringHum(naturalFreqHz: number, amplitude: number) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      this.stopSpringHum(); // clear any existing hum
      const freq = Math.max(20, Math.min(800, naturalFreqHz * 2));
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      const vol = Math.max(0, Math.min(0.08, amplitude * 0.06));
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this.continuousNodes.set('spring', { osc, gain });
    } catch {}
  }

  stopSpringHum() {
    try {
      const node = this.continuousNodes.get('spring');
      if (node) {
        node.gain.gain.exponentialRampToValueAtTime(0.001, (this.ctx?.currentTime ?? 0) + 0.1);
        setTimeout(() => {
          try { node.osc.stop(); } catch {}
        }, 150);
        this.continuousNodes.delete('spring');
      }
    } catch {}
  }

  updateSpringHum(naturalFreqHz: number, amplitude: number) {
    try {
      const node = this.continuousNodes.get('spring');
      if (!node || !this.ctx) return;
      const freq = Math.max(20, Math.min(800, naturalFreqHz * 2));
      const vol = Math.max(0, Math.min(0.08, amplitude * 0.06));
      node.osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      node.gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    } catch {}
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.continuousNodes.forEach((n) => {
        try { n.gain.gain.setValueAtTime(0, this.ctx?.currentTime ?? 0); } catch {}
      });
    }
    return this.isMuted;
  }
}

export const labAudio = new LabAudioEngine();

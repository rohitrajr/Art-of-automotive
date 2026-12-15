/**
 * Procedural Web Audio Engine Synthesizer for AOA.
 * Muted by default; starts AudioContext strictly on user interaction.
 */
export class EngineAudioEngine {
  private ctx: AudioContext | null = null;
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscTurbo: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private turboGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private active = false;
  private currentGear = 1;
  private shiftDip = 1;
  private prevVelocity = 0;
  private lastBackfireMs = 0;

  public isRunning(): boolean {
    return this.active;
  }

  public start(): void {
    if (this.active) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.value = 52;

    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.value = 26;

    const oscTurbo = ctx.createOscillator();
    oscTurbo.type = 'sine';
    oscTurbo.frequency.value = 820;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    filter.Q.value = 3.2;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.makeSaturationCurve(22);

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    const turboGain = ctx.createGain();
    turboGain.gain.value = 0.0001;

    oscMain.connect(filter);
    oscSub.connect(filter);
    filter.connect(shaper);
    shaper.connect(masterGain);

    oscTurbo.connect(turboGain);
    turboGain.connect(masterGain);

    masterGain.connect(ctx.destination);

    // Pre-generate short noise buffer for exhaust backfire pops
    const sampleRate = ctx.sampleRate;
    const buf = ctx.createBuffer(1, Math.floor(sampleRate * 0.14), sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.032));
    }
    this.noiseBuffer = buf;

    oscMain.start();
    oscSub.start();
    oscTurbo.start();

    masterGain.gain.setTargetAtTime(0.06, ctx.currentTime, 0.08);

    this.oscMain = oscMain;
    this.oscSub = oscSub;
    this.oscTurbo = oscTurbo;
    this.filter = filter;
    this.masterGain = masterGain;
    this.turboGain = turboGain;
    this.active = true;
  }

  public stop(): void {
    if (!this.active) return;
    this.active = false;
    try {
      this.oscMain?.stop();
      this.oscSub?.stop();
      this.oscTurbo?.stop();
      this.ctx?.close();
    } catch {
      // Ignore already-closed AudioContext errors
    }
    this.oscMain = null;
    this.oscSub = null;
    this.oscTurbo = null;
    this.filter = null;
    this.masterGain = null;
    this.turboGain = null;
    this.ctx = null;
  }

  public update(velocity: number, turbo: boolean): void {
    if (!this.active || !this.ctx || !this.oscMain || !this.oscSub || !this.filter || !this.masterGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const absVel = Math.min(90, Math.abs(velocity));
    const normSpeed = absVel / 65;

    // Gear threshold detection (1-6)
    const targetGear =
      absVel < 10 ? 1 : absVel < 22 ? 2 : absVel < 35 ? 3 : absVel < 50 ? 4 : absVel < 68 ? 5 : 6;

    if (targetGear > this.currentGear) {
      this.shiftDip = 0.7;
    }
    this.currentGear = targetGear;
    this.shiftDip += (1 - this.shiftDip) * 0.12;

    // Sudden deceleration -> exhaust backfire pop
    const nowMs = performance.now();
    if (this.prevVelocity > 24 && absVel < 6 && nowMs - this.lastBackfireMs > 700) {
      this.triggerBackfire();
      this.lastBackfireMs = nowMs;
    }
    this.prevVelocity = absVel;

    const baseFreq = (48 + normSpeed * 155 + (turbo ? 72 : 0)) * this.shiftDip;
    this.oscMain.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.04);

    const filterCutoff = 220 + normSpeed * 1450 + (turbo ? 900 : 0);
    this.filter.frequency.setTargetAtTime(filterCutoff, now, 0.05);

    const targetVol = 0.045 + Math.min(0.11, normSpeed * 0.09) + (turbo ? 0.04 : 0);
    this.masterGain.gain.setTargetAtTime(targetVol, now, 0.06);

    if (this.oscTurbo && this.turboGain) {
      this.oscTurbo.frequency.setTargetAtTime(760 + normSpeed * 900 + (turbo ? 650 : 0), now, 0.05);
      this.turboGain.gain.setTargetAtTime(turbo ? 0.045 : 0.0001, now, 0.06);
    }
  }

  private triggerBackfire(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 1.4;

    const popGain = this.ctx.createGain();
    popGain.gain.setValueAtTime(0.42, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    src.connect(bp);
    bp.connect(popGain);
    popGain.connect(this.masterGain);
    src.start(now);
  }

  private makeSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }
}

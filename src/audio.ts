/** Small, procedural sound kit for the DRIFTFALL greybox. */
export class AudioKit {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted = false;

  /** Call from a user gesture to create and resume the browser audio context. */
  unlock(): void {
    if (
      typeof window === "undefined" ||
      typeof window.AudioContext === "undefined"
    )
      return;

    try {
      if (this.context === null) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === "suspended")
        void this.context.resume().catch(() => undefined);
    } catch {
      // Audio is an optional enhancement; unsupported or blocked audio stays silent.
    }
  }

  mute(value: boolean): void {
    this.muted = value;
    const context = this.context;
    const master = this.master;
    if (context !== null && master !== null) {
      master.gain.setTargetAtTime(value ? 0 : 0.72, context.currentTime, 0.018);
    }
  }

  play(name: string): void {
    const context = this.context;
    const master = this.master;
    if (
      context === null ||
      master === null ||
      context.state !== "running" ||
      this.muted
    )
      return;

    switch (name) {
      case "splash":
        this.noiseBurst(.23,.22,480,3400,-.05);
        this.tone(310,104,.12,"sine",.08,.03);
        break;
      case "step":
        this.tone(145, 75, 0.055, "triangle", 0.11, -0.08);
        break;
      case "jump":
        this.sweep(190, 620, 0.18, "sine", 0.2);
        break;
      case "dodge":
        this.noiseBurst(0.16, 0.16, 1500, 5200, -0.12);
        break;
      case "pulse":
        this.sweep(740, 125, 0.28, "sine", 0.24);
        break;
      case "hit":
        this.hitSound();
        break;
      case "hurt":
        this.sweep(210, 58, 0.24, "sawtooth", 0.25);
        break;
      case "warn":
        this.warning();
        break;
      case "win":
        this.victory();
        break;
      case "click":
        this.tone(920, 640, 0.045, "square", 0.1);
        break;
      default:
        break;
    }
  }

  private tone(
    startHz: number,
    endHz: number,
    duration: number,
    shape: OscillatorType,
    level: number,
    pan = 0,
  ): void {
    const context = this.context;
    const master = this.master;
    if (context === null || master === null) return;

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(Math.max(1, startHz), now);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(1, endHz),
      now + duration,
    );
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(
      level,
      now + Math.min(0.008, duration * 0.22),
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    panner.pan.value = pan;
    oscillator.connect(gain);
    gain.connect(panner);
    panner.connect(master);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      panner.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  }

  private sweep(
    startHz: number,
    endHz: number,
    duration: number,
    shape: OscillatorType,
    level: number,
  ): void {
    this.tone(startHz, endHz, duration, shape, level);
    if (shape !== "sine")
      this.noiseBurst(duration * 0.55, level * 0.28, 500, 3200);
  }

  private hitSound(): void {
    this.tone(118, 48, 0.12, "triangle", 0.28);
    this.noiseBurst(0.075, 0.24, 180, 1800);
  }

  private warning(): void {
    this.tone(520, 390, 0.13, "square", 0.12);
    const context = this.context;
    if (context !== null) {
      // Offset the second alert pulse without retaining a timer or background task.
      const master = this.master;
      if (master !== null)
        this.delayedTone(0.18, 520, 390, 0.13, "square", 0.12, master);
    }
  }

  private delayedTone(
    delay: number,
    startHz: number,
    endHz: number,
    duration: number,
    shape: OscillatorType,
    level: number,
    master: GainNode,
  ): void {
    const context = this.context;
    if (context === null) return;
    const now = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(startHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(endHz, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  }

  private victory(): void {
    this.tone(392, 392, 0.16, "sine", 0.18);
    this.delayedMasterTone(0.11, 494, 494, 0.19, 0.16);
    this.delayedMasterTone(0.23, 587, 784, 0.32, 0.2);
  }

  private delayedMasterTone(
    delay: number,
    startHz: number,
    endHz: number,
    duration: number,
    level: number,
  ): void {
    const master = this.master;
    if (master !== null)
      this.delayedTone(delay, startHz, endHz, duration, "sine", level, master);
  }

  private noiseBurst(
    duration: number,
    level: number,
    lowHz: number,
    highHz: number,
    pan = 0,
  ): void {
    const context = this.context;
    const master = this.master;
    if (context === null || master === null) return;

    const now = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    source.buffer = this.getNoiseBuffer(context);
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(Math.max(20, lowHz), now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(20, highHz),
      now + duration,
    );
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(
      level,
      now + Math.min(0.006, duration * 0.18),
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    panner.pan.value = pan;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(master);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      panner.disconnect();
    };
    source.start(now, 0, duration);
  }

  private getNoiseBuffer(context: AudioContext): AudioBuffer {
    if (this.noise !== null) return this.noise;
    const length = context.sampleRate;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) samples[i] = Math.random() * 2 - 1;
    this.noise = buffer;
    return buffer;
  }
}

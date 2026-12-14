type Mode = "title" | "orbit" | "wild" | "fight" | "end";
type CallKind = "pebble" | "hook" | "nix" | "boss" | "impact" | "tap";

/** Procedural score and sound design for Driftfall. Call start() from a user gesture. */
export class Score {
  private context?: AudioContext;
  private master?: GainNode;
  private music?: GainNode;
  private ambience?: GainNode;
  private effects?: GainNode;
  private modeValue: Mode = "title";
  private unlocked = false;
  private muted = false;
  private timer?: number;
  private beat = 0;
  private windSource?: AudioBufferSourceNode;
  private windGain?: GainNode;
  private birdTimer?: number;
  private readonly bpm: Record<Mode, number> = {
    title: 52,
    orbit: 68,
    wild: 76,
    fight: 112,
    end: 58,
  };
  private readonly chords: Record<Mode, number[][]> = {
    title: [
      [0, 7, 12, 19],
      [-3, 4, 9, 16],
      [-5, 2, 7, 14],
      [-8, -1, 4, 11],
    ],
    orbit: [
      [0, 7, 12, 16],
      [-5, 2, 7, 11],
      [-3, 4, 9, 14],
      [-8, -1, 4, 7],
    ],
    wild: [
      [0, 7, 12, 19],
      [2, 9, 14, 17],
      [-3, 4, 9, 16],
      [-5, 2, 7, 14],
    ],
    fight: [
      [0, 7, 12, 15],
      [-3, 4, 9, 16],
      [-5, 2, 7, 14],
      [-8, -1, 4, 11],
    ],
    end: [
      [0, 7, 12, 19],
      [-5, 2, 7, 14],
      [-8, -1, 4, 11],
      [0, 7, 12, 19],
    ],
  };

  start(): void {
    if (typeof window === "undefined" || !("AudioContext" in window)) return;
    if (!this.context) this.createAudio();
    const ctx = this.context;
    if (!ctx) return;
    void ctx
      .resume()
      .then(() => {
        this.unlocked = true;
        if (!this.timer) this.schedule();
        this.updateLevels();
      })
      .catch(() => {
        /* A later user gesture can retry unlock. */
      });
  }

  mode(state: Mode): void {
    if (state === this.modeValue) return;
    this.modeValue = state;
    if (this.unlocked) this.updateLevels();
  }

  mute(muted: boolean): void {
    this.muted = muted;
    if (this.unlocked) this.updateLevels();
  }

  call(kind: CallKind): void {
    if (!this.unlocked || !this.context || !this.effects || this.muted) return;
    const t = this.context.currentTime;
    switch (kind) {
      case "pebble":
        this.pluck(760, 0.13, 0.16, "sine", t);
        this.pluck(1120, 0.075, 0.08, "triangle", t + 0.035);
        break;
      case "hook":
        this.sweep(410, 105, 0.28, 0.15, t, "triangle");
        break;
      case "nix":
        this.chirp(920, 1540, 0.22, 0.14, t);
        break;
      case "boss":
        this.sweep(92, 38, 1.15, 0.3, t, "sawtooth");
        this.pluck(184, 0.6, 0.11, "sine", t + 0.08);
        break;
      case "impact":
        this.noiseHit(0.2, 0.22, t);
        this.sweep(120, 48, 0.24, 0.2, t, "triangle");
        break;
      case "tap":
        this.pluck(520, 0.045, 0.09, "sine", t);
        break;
    }
  }

  private createAudio(): void {
    const Ctx = window.AudioContext;
    this.context = new Ctx();
    const ctx = this.context;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.music = ctx.createGain();
    this.music.gain.value = 0.48;
    this.ambience = ctx.createGain();
    this.ambience.gain.value = 0.42;
    this.effects = ctx.createGain();
    this.effects.gain.value = 0.7;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 18;
    limiter.ratio.value = 3;
    this.music.connect(this.master);
    this.ambience.connect(this.master);
    this.effects.connect(this.master);
    this.master.connect(limiter);
    limiter.connect(ctx.destination);
    this.createWind();
  }

  private updateLevels(): void {
    if (!this.context || !this.master || !this.music || !this.ambience) return;
    const t = this.context.currentTime;
    const fade = (node: GainNode, value: number, duration = 1.8) => {
      node.gain.cancelScheduledValues(t);
      node.gain.setTargetAtTime(value, t, duration / 4);
    };
    fade(this.master, this.muted ? 0 : 0.82, 0.2);
    fade(
      this.music,
      this.modeValue === "title"
        ? 0.34
        : this.modeValue === "fight"
          ? 0.55
          : 0.42,
    );
    fade(
      this.ambience,
      this.modeValue === "fight" ? 0.18 : this.modeValue === "end" ? 0.28 : 0.4,
    );
    if (this.windGain)
      fade(
        this.windGain,
        this.modeValue === "fight"
          ? 0.012
          : this.modeValue === "end"
            ? 0.025
            : 0.045,
        3,
      );
  }

  private schedule = (): void => {
    if (!this.context || !this.unlocked) {
      this.timer = undefined;
      return;
    }
    const ctx = this.context;
    const interval = 60 / this.bpm[this.modeValue] / 2;
    const now = ctx.currentTime;
    const bar = Math.floor(this.beat / 8) % 4;
    const step = this.beat % 8;
    const chord = this.chords[this.modeValue][bar];
    const root =
      this.modeValue === "fight" ? 43 : this.modeValue === "end" ? 48 : 50;

    if (step === 0) {
      chord.forEach((semitones, i) => {
        const freq = this.note(root + 12 + semitones);
        this.pad(freq, 3.2, i === 0 ? 0.043 : 0.021, now, i * 0.025);
      });
      // A slow, open fifth anchors the score without crowding the world.
      this.pad(
        this.note(root - 12),
        2.8,
        this.modeValue === "fight" ? 0.025 : 0.035,
        now,
        0.015,
      );
    }
    if (this.modeValue === "fight") this.combatBeat(step, now, root);
    else if (this.modeValue === "wild" && step === 4 && Math.random() < 0.42)
      this.pluck(
        this.note(root + 24 + [7, 12, 14, 19][Math.floor(Math.random() * 4)]),
        1.1,
        0.035,
        "sine",
        now,
      );
    else if (this.modeValue === "orbit" && step === 6 && Math.random() < 0.35)
      this.pluck(this.note(root + 31), 1.4, 0.025, "sine", now);

    this.beat++;
    this.timer = window.setTimeout(this.schedule, interval * 1000);
  };

  private combatBeat(step: number, t: number, root: number): void {
    if (step === 0 || step === 4) this.kick(t, step === 0 ? 0.16 : 0.11);
    if (step === 2 || step === 6) this.noiseHit(0.055, 0.035, t, 6500);
    if (step % 2 === 1)
      this.pluck(this.note(root + 12), 0.11, 0.032, "triangle", t);
    if (step === 3 || step === 7) this.noiseHit(0.035, 0.022, t, 9000);
  }

  private createWind(): void {
    const ctx = this.context!;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * 0.6;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 620;
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 75;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.075;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(low.frequency);
    source.connect(low);
    low.connect(high);
    high.connect(gain);
    gain.connect(this.ambience!);
    source.start();
    lfo.start();
    this.windSource = source;
    this.windGain = gain;
    this.birdTimer = window.setInterval(() => {
      if (
        !this.unlocked ||
        this.modeValue === "fight" ||
        this.modeValue === "title" ||
        this.modeValue === "end" ||
        Math.random() > 0.42
      )
        return;
      this.chirp(
        1650 + Math.random() * 700,
        1250 + Math.random() * 900,
        0.16 + Math.random() * 0.12,
        0.013,
        ctx.currentTime + Math.random() * 0.3,
      );
    }, 3600);
  }

  private pad(
    freq: number,
    duration: number,
    volume: number,
    at: number,
    detune: number,
  ): void {
    if (!this.context || !this.music) return;
    const ctx = this.context;
    for (const [wave, cents, level] of [
      ["sine", -5, 0.72],
      ["triangle", 5, 0.28],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 950;
      osc.type = wave;
      osc.frequency.value = freq;
      osc.detune.value = cents + detune * 30;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(volume * level, at + 0.55);
      gain.gain.setTargetAtTime(0.0001, at + duration * 0.55, duration * 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.music);
      osc.start(at);
      osc.stop(at + duration + 1.1);
    }
  }

  reefNotes(notes: number[]) {
    if (!this.context) return;
    const start = this.context.currentTime;
    notes.forEach((n, i) => {
      if (n !== 3)
        this.pluck(
          [196, 246.94, 293.66, 0, 65.4][n],
          1.6,
          0.105,
          "sine",
          start + i * 0.52,
        );
    });
  }
  private pluck(
    freq: number,
    duration: number,
    volume: number,
    wave: OscillatorType,
    at: number,
  ): void {
    if (!this.context || !this.effects) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(this.effects);
    osc.start(at);
    osc.stop(at + duration + 0.03);
  }

  private sweep(
    from: number,
    to: number,
    duration: number,
    volume: number,
    at: number,
    wave: OscillatorType,
  ): void {
    if (!this.context || !this.effects) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + duration);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(this.effects);
    osc.start(at);
    osc.stop(at + duration + 0.04);
  }

  private chirp(
    from: number,
    to: number,
    duration: number,
    volume: number,
    at: number,
  ): void {
    if (!this.context || !this.effects) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2300;
    filter.Q.value = 1.2;
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.effects);
    osc.start(at);
    osc.stop(at + duration + 0.03);
  }

  private kick(at: number, volume: number): void {
    if (!this.context || !this.effects) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(105, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.17);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.21);
    osc.connect(gain);
    gain.connect(this.effects);
    osc.start(at);
    osc.stop(at + 0.23);
  }

  private noiseHit(
    duration: number,
    volume: number,
    at: number,
    cutoff = 3400,
  ): void {
    if (!this.context || !this.effects) return;
    const ctx = this.context;
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.effects);
    source.start(at);
    source.stop(at + duration + 0.01);
  }

  private note(semitone: number): number {
    return 440 * Math.pow(2, (semitone - 69) / 12);
  }
}

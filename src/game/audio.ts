type SfxName =
  | "shoot_ar"
  | "shoot_smg"
  | "shoot_shotgun"
  | "shoot_sniper"
  | "hit"
  | "kill"
  | "hurt"
  | "dash"
  | "reload"
  | "empty"
  | "pickup"
  | "zone"
  | "loser"
  | "winner"
  | "spawn"
  | "click";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem("zone-breach.muted") === "1";
    } catch {
      this.muted = false;
    }
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 24;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.42;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    void this.ctx.resume();

    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  get isMuted() {
    return this.muted;
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem("zone-breach.muted", m ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  private get ready() {
    return !!(this.ctx && this.master && this.ctx.state === "running" && !this.muted);
  }

  private noise(dur: number, gain: number, freq: number, q = 1, type: BiquadFilterType = "bandpass") {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private tone(
    freq: number,
    dur: number,
    gain: number,
    type: OscillatorType = "sine",
    slideTo?: number
  ) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  play(name: SfxName) {
    if (!this.ready) return;
    switch (name) {
      case "shoot_ar":
        this.noise(0.11, 0.5, 1500, 0.8);
        this.tone(120, 0.09, 0.25, "square", 55);
        break;
      case "shoot_smg":
        this.noise(0.07, 0.35, 2100, 1.1);
        this.tone(150, 0.06, 0.16, "square", 70);
        break;
      case "shoot_shotgun":
        this.noise(0.28, 0.85, 700, 0.6);
        this.tone(70, 0.22, 0.4, "sawtooth", 32);
        break;
      case "shoot_sniper":
        this.noise(0.34, 0.75, 900, 0.5);
        this.tone(180, 0.3, 0.3, "square", 40);
        break;
      case "hit":
        this.noise(0.05, 0.22, 3200, 2);
        break;
      case "kill":
        this.noise(0.2, 0.4, 500, 0.6);
        this.tone(320, 0.16, 0.22, "triangle", 120);
        this.tone(880, 0.1, 0.1, "sine", 1320);
        break;
      case "hurt":
        this.noise(0.16, 0.5, 300, 0.8);
        this.tone(90, 0.2, 0.3, "sawtooth", 50);
        break;
      case "dash":
        this.noise(0.22, 0.3, 900, 0.4, "highpass");
        break;
      case "reload":
        this.noise(0.05, 0.28, 2600, 3);
        window.setTimeout(() => this.noise(0.06, 0.24, 1700, 3), 130);
        break;
      case "empty":
        this.noise(0.04, 0.2, 3400, 4);
        this.tone(280, 0.04, 0.08, "square");
        break;
      case "pickup":
        this.tone(660, 0.09, 0.16, "sine");
        window.setTimeout(() => this.tone(990, 0.12, 0.14, "sine"), 70);
        break;
      case "zone":
        this.tone(220, 0.5, 0.14, "sine", 180);
        this.tone(330, 0.55, 0.08, "triangle", 260);
        break;
      case "loser":
        this.tone(220, 0.7, 0.2, "triangle", 70);
        window.setTimeout(() => this.tone(160, 0.9, 0.18, "sine", 50), 170);
        break;
      case "winner":
        [523, 659, 784, 1047].forEach((f, i) =>
          window.setTimeout(() => this.tone(f, 0.4, 0.16, "triangle"), i * 130)
        );
        break;
      case "spawn":
        this.tone(140, 0.28, 0.12, "sawtooth", 240);
        break;
      case "click":
        this.tone(700, 0.045, 0.1, "square", 500);
        break;
    }
  }
}

export const sfx = new SoundEngine();

export function initAudio() {
  sfx.init();
}

// Procedural Web Audio: wind, fire, footsteps, chops, animals, rifle, engine.
export class Sfx {
  ctx: AudioContext | null = null; master!: GainNode; windG!: GainNode; stormG!: GainNode; stormF!: BiquadFilterNode; engG!: GainNode; engO!: OscillatorNode; engF!: BiquadFilterNode;
  fireG!: GainNode; rev!: ConvolverNode; noiseBuf!: AudioBuffer;
  private hurtF: BiquadFilterNode | null = null;
  private beatG: GainNode | null = null;
  private clips = new Map<string, AudioBuffer>();
  private beds = false;
  private circleAt = 0;
  private yellowAt = 0;
  private yellAt = 0;
  private painAt = 0;
  private painWho = new WeakMap<object, number>();
  private painSelf = {};
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const C = new AudioContext();
    this.ctx = C;
    this.master = C.createGain(); this.master.gain.value = 0.8;
    this.hurtF = C.createBiquadFilter(); this.hurtF.type = 'lowpass'; this.hurtF.frequency.value = 18000; this.hurtF.Q.value = 0.5;
    this.master.connect(this.hurtF); this.hurtF.connect(C.destination);
    this.beatG = C.createGain(); this.beatG.gain.value = 0;
    const beatF = C.createBiquadFilter(); beatF.type = 'lowpass'; beatF.frequency.value = 160;
    const beat = C.createOscillator(); beat.type = 'sine'; beat.frequency.value = 52;
    beat.connect(beatF); beatF.connect(this.beatG); this.beatG.connect(C.destination); beat.start();
    const len = C.sampleRate * 2;
    this.noiseBuf = C.createBuffer(1, len, C.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 * 0.5 + w * 0.08; }
    // reverb
    this.rev = C.createConvolver();
    const ir = C.createBuffer(2, C.sampleRate * 2.5, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3); }
    this.rev.buffer = ir;
    const rg = C.createGain(); rg.gain.value = 0.35; this.rev.connect(rg); rg.connect(this.master);
    this.windG = C.createGain(); this.windG.gain.value = 0; this.windG.connect(this.master);
    this.stormF = C.createBiquadFilter(); this.stormF.type = 'lowpass'; this.stormF.frequency.value = 18000; this.stormF.Q.value = 0.7;
    this.stormG = C.createGain(); this.stormG.gain.value = 0; this.stormG.connect(this.stormF); this.stormF.connect(this.master);
    void this.loadClips();
    // fire crackle bed
    const fn = C.createBufferSource(); fn.buffer = this.noiseBuf; fn.loop = true; fn.playbackRate.value = 0.6;
    const ff = C.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 700;
    this.fireG = C.createGain(); this.fireG.gain.value = 0;
    fn.connect(ff); ff.connect(this.fireG); this.fireG.connect(this.master); fn.start();
    // engine
    this.engO = C.createOscillator(); this.engO.type = 'sawtooth'; this.engO.frequency.value = 40;
    this.engF = C.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 300;
    this.engG = C.createGain(); this.engG.gain.value = 0;
    this.engO.connect(this.engF); this.engF.connect(this.engG); this.engG.connect(this.master); this.engO.start();
  }
  t() { return this.ctx ? this.ctx.currentTime : 0; }
  private async loadClips() {
    if (!this.ctx || this.beds) return;
    this.beds = true;
    const C = this.ctx;
    const grab = async (url: string) => {
      const r = await fetch(url);
      return C.decodeAudioData(await r.arrayBuffer());
    };
    try {
      const [wind, storm, howl, attack, hit, die, c1, c2, c3, rifle, yellow, hey, axeRun] = await Promise.all([
        grab('/assets/audio/vento.mp3'),
        grab('/assets/audio/bufera.mp3'),
        grab('/assets/audio/ululato.mp3'),
        grab('/assets/audio/attacco.mp3'),
        grab('/assets/audio/lupo-colpito.mp3'),
        grab('/assets/audio/lupo-morte.mp3'),
        grab('/assets/audio/accerchiamento1.mp3'),
        grab('/assets/audio/accerchiamento2.mp3'),
        grab('/assets/audio/accerchiamento3.mp3'),
        grab('/assets/audio/fucile.mp3'),
        grab('/assets/audio/giallo.mp3'),
        grab('/assets/audio/hei.mp3'),
        grab('/assets/audio/ascia-corsa.mp3'),
      ]);
      this.clips.set('howl', howl);
      this.clips.set('attack', attack);
      this.clips.set('hit', hit);
      this.clips.set('die', die);
      this.clips.set('c1', c1);
      this.clips.set('c2', c2);
      this.clips.set('c3', c3);
      this.clips.set('rifle', rifle);
      this.clips.set('yellow', yellow);
      this.clips.set('hey', hey);
      this.clips.set('axeRun', axeRun);
      const loop = (buf: AudioBuffer, g: GainNode) => {
        const s = C.createBufferSource();
        s.buffer = buf; s.loop = true; s.connect(g); s.start();
      };
      loop(wind, this.windG);
      loop(storm, this.stormG);
    } catch { /* keep the rest of the mix if a file is missing */ }
  }
  private playClip(name: string, vol: number, opt?: { spread?: number; low?: number; rev?: number }) {
    const buf = this.clips.get(name);
    if (!buf || !this.ctx) return false;
    const C = this.ctx, t = this.t();
    const s = C.createBufferSource(); s.buffer = buf;
    const spread = opt?.spread ?? 0;
    s.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread;
    const g = C.createGain();
    g.gain.setValueAtTime(vol * (1 + (Math.random() * 2 - 1) * 0.12), t);
    s.connect(g);
    let out: AudioNode = g;
    if (opt?.low && opt.low > 0 && opt.low < 17000) {
      const f = C.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opt.low;
      g.connect(f);
      out = f;
    }
    out.connect(this.master);
    if (opt?.rev && opt.rev > 0) {
      const send = C.createGain();
      send.gain.value = opt.rev;
      out.connect(send);
      send.connect(this.rev);
    }
    s.start(t);
    return true;
  }
  setAmb(_wind: number, inside: boolean, fire: number, engine: number, speed: number, stormBed = 0, muffled = false) {
    if (!this.ctx) return;
    const t = this.t();
    const duck = inside ? 0.35 : 1;
    const hush = muffled ? 0.5 : 1;
    this.windG.gain.setTargetAtTime(0.4 * duck, t, 0.5);
    this.stormG.gain.setTargetAtTime(Math.max(0, stormBed) * 0.35 * hush * (inside ? 0.55 : 1), t, 0.65);
    this.stormF.frequency.setTargetAtTime(muffled ? 620 : inside ? 2400 : 18000, t, 0.7);
    this.fireG.gain.setTargetAtTime(fire * 0.18, t, 0.2);
    this.engG.gain.setTargetAtTime(engine * 0.12, t, 0.1);
    this.engO.frequency.setTargetAtTime(38 + speed * 4.5, t, 0.1);
    this.engF.frequency.setTargetAtTime(220 + speed * 40, t, 0.1);
    if (fire > 0.05 && Math.random() < fire * 0.25) this.noise(0.02, 2500 + Math.random() * 3000, fire * 0.25, 'highpass');
  }
  noise(dur: number, freq: number, vol: number, type: BiquadFilterType = 'bandpass', toRev = false, rate = 1) {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t();
    const s = C.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rate;
    const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = C.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); if (toRev) g.connect(this.rev);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  tone(f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine', toRev = false, delay = 0) {
    if (!this.ctx) return;
    const C = this.ctx, t = this.t() + delay;
    const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); if (toRev) g.connect(this.rev);
    o.start(t); o.stop(t + dur + 0.05);
  }
  step(deep: number) { this.noise(0.12 + deep * 0.06, 900 - deep * 300, 0.07 + deep * 0.03, 'lowpass', false, 0.7); this.noise(0.05, 3000, 0.02, 'highpass'); }
  chop() { this.tone(180, 60, 0.15, 0.4, 'triangle'); this.noise(0.12, 1200, 0.3, 'bandpass', true); }
  swing() { this.noise(0.18, 1800, 0.12, 'bandpass', false, 1.5); }
  hit() { this.tone(120, 50, 0.12, 0.35, 'square'); this.noise(0.1, 600, 0.25); }
  hurt(who?: object) {
    this.pain(who, true);
  }
  shot(dist = 0) {
    const far = Math.max(0, dist - 12);
    const low = dist > 12 ? Math.max(700, 5200 - far * 160) : 0;
    const rev = dist > 12 ? Math.min(0.7, 0.34 + far * 0.012) : 0.16;
    const vol = dist > 12 ? Math.max(0.18, 0.62 - far * 0.01) : 0.7;
    if (this.clips.get('rifle')) {
      this.playClip('rifle', vol, { spread: 0.055, low, rev });
      return;
    }
    this.noise(0.9, dist > 12 ? low : 800, vol, 'lowpass', true, 0.8); this.tone(90, 30, 0.5, 0.7, 'sine');
  }
  /** dry crack, layered over the gunshot when the round is a headshot */
  headshot() {
    this.tone(2100, 380, 0.06, 0.2, 'square');
    this.tone(1600, 700, 0.08, 0.1, 'triangle', false, 0.012);
    this.noise(0.045, 3800, 0.16, 'highpass');
  }
  /** CoD-style hit confirmation. Body is one dry tick; a headshot is the same tick doubled. */
  hitTic(crit = false) {
    this.noise(0.035, crit ? 6200 : 4800, crit ? 0.2 : 0.13, 'highpass', false, crit ? 1.35 : 1.6);
    this.tone(crit ? 3400 : 2650, crit ? 1600 : 1100, 0.032, crit ? 0.11 : 0.07, 'square');
    if (crit) {
      this.noise(0.03, 5400, 0.16, 'highpass', false, 1.15);
      this.tone(2800, 1200, 0.028, 0.09, 'square', false, 0.032);
    }
  }
  /** 0..1 wound pressure: muffles the world more as health falls, and ticks a buried heartbeat */
  setWound(level: number) {
    if (!this.ctx || !this.hurtF || !this.beatG) return;
    const k = Math.max(0, Math.min(1, level));
    const t = this.t();
    const freq = k < 0.012 ? 18000 : 480 + Math.pow(1 - k, 1.4) * 12500;
    this.hurtF.frequency.setTargetAtTime(freq, t, k > 0.2 ? 0.18 : 0.4);
    const bpm = 64 + k * 52;
    const phase = (this.ctx.currentTime * bpm / 60) % 1;
    const thump = phase < 0.07 ? 1 : phase < 0.14 ? 0.4 : 0;
    this.beatG.gain.setTargetAtTime(k < 0.08 ? 0 : k * 0.22 * thump, t, 0.02);
  }
  /** cone just turned yellow: one bark, then at least 4s before another */
  alertYellow() {
    if (!this.ctx || this.t() < this.yellowAt) return;
    this.yellowAt = this.t() + 4;
    this.playClip('yellow', 0.62, { spread: 0.075 });
  }
  /** cone just turned red. False when another raider yelled in the last 2.2s. */
  spotted() {
    if (!this.ctx || this.t() < this.yellAt) return false;
    this.yellAt = this.t() + 2.2;
    this.playClip('hey', 0.7, { spread: 0.08 });
    return true;
  }
  /** the axe raider, once, as he closes in. Shares the yell gate so two never shout together. */
  axeRush() {
    if (!this.ctx || this.t() < this.yellAt) return false;
    this.yellAt = this.t() + 2.2;
    this.playClip('axeRun', 0.66, { spread: 0.08 });
    return true;
  }
  twang() { this.tone(220, 90, 0.16, 0.22, 'triangle'); this.noise(0.12, 2400, 0.05, 'highpass'); }
  private bowDrawEl: HTMLAudioElement | null = null;
  private bowLooseEl: HTMLAudioElement | null = null;
  private hookBow() {
    if (this.bowDrawEl || typeof Audio === 'undefined') return;
    const draw = new Audio(encodeURI('attachments/caricamento arco.mp3'));
    const loose = new Audio(encodeURI('attachments/scocco freccia.mp3'));
    draw.preload = 'auto';
    loose.preload = 'auto';
    this.bowDrawEl = draw;
    this.bowLooseEl = loose;
  }
  /** string creak from the start. Stopped by stopBowDraw on release or on the loose. */
  startBowDraw() {
    this.start();
    this.hookBow();
    const a = this.bowDrawEl;
    if (!a) { this.bowCreak(); return; }
    try {
      a.pause();
      a.currentTime = 0;
      void a.play().catch(() => this.bowCreak());
    } catch { this.bowCreak(); }
  }
  stopBowDraw() {
    const a = this.bowDrawEl;
    if (!a) return;
    try { a.pause(); a.currentTime = 0; } catch { /* already quiet */ }
  }
  /** loose. Volume 0.65..1 and rate 0.92..1.06 follow the draw. */
  looseBow(charge: number) {
    this.stopBowDraw();
    const k = Math.max(0, Math.min(1, (charge - 0.12) / 0.88));
    const a = this.bowLooseEl;
    if (a) {
      try {
        a.volume = 0.65 + 0.35 * k;
        a.playbackRate = 0.92 + 0.14 * k;
        a.currentTime = 0;
        void a.play().catch(() => this.bowLooseSynth(k));
        return;
      } catch { /* fall through */ }
    }
    this.bowLooseSynth(k);
  }
  private bowCreak() {
    this.tone(190, 80, 0.28, 0.07, 'triangle');
    this.noise(0.07, 700, 0.05, 'bandpass');
  }
  private bowLooseSynth(k: number) {
    this.tone(260 - k * 50, 80, 0.11, 0.12 + k * 0.12, 'triangle');
    this.noise(0.09, 2000 + k * 800, 0.05 + k * 0.04, 'highpass');
  }
  click() { this.tone(900, 600, 0.05, 0.08, 'square'); }
  pick() { this.tone(600, 900, 0.08, 0.08, 'triangle'); }
  craft() { this.noise(0.25, 1500, 0.15); this.tone(400, 700, 0.15, 0.08, 'triangle', false, 0.1); }
  /** soft work rhythm while a recipe is held. k is 0..1 along the bar */
  craftPulse(k = 0) {
    const n = Math.max(0, Math.min(1, k));
    this.noise(0.045, 700 + n * 900, 0.045, 'bandpass', false, 1.1);
    this.tone(160 + n * 70, 90, 0.05, 0.035, 'triangle');
  }
  /** crisp snap when the bar hits 100% */
  craftDone() {
    this.tone(540, 920, 0.07, 0.11, 'triangle');
    this.tone(880, 1400, 0.1, 0.07, 'sine', false, 0.045);
    this.noise(0.06, 2800, 0.05, 'highpass');
  }
  ignite() { this.noise(0.8, 500, 0.4, 'lowpass', false, 0.5); }
  sizzle() { this.noise(0.32, 2800, 0.16, 'highpass', false, 1.7); this.noise(0.18, 1600, 0.1, 'bandpass', false, 2.4); this.tone(880, 1500, 0.1, 0.035, 'triangle'); }
  howl(dist = 28) {
    const d = typeof dist === 'number' && isFinite(dist) ? Math.max(0, dist) : 28;
    const vol = Math.max(0.62, Math.min(0.95, 1.08 - d / 95));
    return this.playClip('howl', vol, { rev: 0.2 });
  }
  wolfAttack() { this.playClip('attack', 0.45); }
  wolfHit() { this.playClip('hit', 0.45); }
  wolfDie() { this.playClip('die', 0.45); }
  wolfCircle() {
    if (!this.ctx || this.t() < this.circleAt) return;
    this.circleAt = this.t() + 3.4 + Math.random() * 3.2;
    this.playClip('c' + (1 + Math.floor(Math.random() * 3)), 0.45);
  }
  growl() { this.noise(0.9, 140, 0.5, 'lowpass', true, 0.4); this.tone(70, 50, 0.9, 0.25, 'sawtooth'); }
  snarl() { this.noise(0.4, 400, 0.3, 'bandpass', false, 0.7); this.tone(150, 110, 0.4, 0.12, 'sawtooth'); }
  /** one pain voice at a time. Same body is silent for 1.6s; a second voice inside 0.9s is dropped. */
  private pain(who: object | undefined, player: boolean) {
    if (!this.ctx) return false;
    const id = who ?? this.painSelf;
    const now = this.t();
    if (now < (this.painWho.get(id) ?? 0) || now < this.painAt) return false;
    this.painWho.set(id, now + 1.6);
    this.painAt = now + 0.9;
    const j = 0.92 + Math.random() * 0.16;
    const vol = (player ? 0.16 : 0.11) * (0.88 + Math.random() * 0.24);
    if (player) this.tone(260 * j, 120 * j, 0.22, vol, 'sawtooth');
    else { this.tone(210 * j, 130 * j, 0.26, vol, 'sawtooth', true); this.noise(0.2, 700 + Math.random() * 500, vol * 0.7); }
    return true;
  }
  shout(who?: object) { return this.pain(who, false); }
  engineStart() { for (let i = 0; i < 3; i++) this.tone(60, 90, 0.18, 0.2, 'sawtooth', false, i * 0.22); this.tone(40, 70, 0.9, 0.25, 'sawtooth', false, 0.7); }
  thump() { this.tone(80, 40, 0.2, 0.4, 'sine'); this.noise(0.15, 300, 0.3, 'lowpass'); }
}
export const sfx = new Sfx();

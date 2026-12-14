// Procedural Web Audio: wind, fire, footsteps, chops, animals, rifle, engine.
export class Sfx {
  ctx: AudioContext | null = null; master!: GainNode; windG!: GainNode; windF!: BiquadFilterNode; engG!: GainNode; engO!: OscillatorNode; engF!: BiquadFilterNode;
  fireG!: GainNode; rev!: ConvolverNode; noiseBuf!: AudioBuffer;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const C = new AudioContext();
    this.ctx = C;
    this.master = C.createGain(); this.master.gain.value = 0.8; this.master.connect(C.destination);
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
    // wind bed
    const wn = C.createBufferSource(); wn.buffer = this.noiseBuf; wn.loop = true;
    this.windF = C.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 400; this.windF.Q.value = 0.6;
    this.windG = C.createGain(); this.windG.gain.value = 0;
    wn.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.master); wn.start();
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
  setAmb(wind: number, inside: boolean, fire: number, engine: number, speed: number) {
    if (!this.ctx) return;
    const t = this.t();
    this.windG.gain.setTargetAtTime((0.04 + wind * 0.22) * (inside ? 0.35 : 1), t, 0.5);
    this.windF.frequency.setTargetAtTime(300 + wind * 500 + Math.sin(t * 0.7) * 120 * wind, t, 0.3);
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
  hurt() { this.tone(260, 120, 0.25, 0.18, 'sawtooth'); }
  shot() { this.noise(0.9, 800, 1.0, 'lowpass', true, 0.8); this.tone(90, 30, 0.5, 0.7, 'sine'); }
  twang() { this.tone(220, 90, 0.16, 0.22, 'triangle'); this.noise(0.12, 2400, 0.05, 'highpass'); }
  click() { this.tone(900, 600, 0.05, 0.08, 'square'); }
  pick() { this.tone(600, 900, 0.08, 0.08, 'triangle'); }
  craft() { this.noise(0.25, 1500, 0.15); this.tone(400, 700, 0.15, 0.08, 'triangle', false, 0.1); }
  ignite() { this.noise(0.8, 500, 0.4, 'lowpass', false, 0.5); }
  sizzle() { this.noise(0.32, 2800, 0.16, 'highpass', false, 1.7); this.noise(0.18, 1600, 0.1, 'bandpass', false, 2.4); this.tone(880, 1500, 0.1, 0.035, 'triangle'); }
  howl(dist = 1) {
    const v = 0.12 / dist;
    this.tone(320, 520, 1.2, v, 'sine', true); this.tone(520, 380, 1.6, v, 'sine', true, 1.1);
  }
  growl() { this.noise(0.9, 140, 0.5, 'lowpass', true, 0.4); this.tone(70, 50, 0.9, 0.25, 'sawtooth'); }
  snarl() { this.noise(0.4, 400, 0.3, 'bandpass', false, 0.7); this.tone(150, 110, 0.4, 0.12, 'sawtooth'); }
  shout() { this.tone(220, 160, 0.35, 0.12, 'sawtooth', true); this.noise(0.3, 900, 0.1); }
  engineStart() { for (let i = 0; i < 3; i++) this.tone(60, 90, 0.18, 0.2, 'sawtooth', false, i * 0.22); this.tone(40, 70, 0.9, 0.25, 'sawtooth', false, 0.7); }
  thump() { this.tone(80, 40, 0.2, 0.4, 'sine'); this.noise(0.15, 300, 0.3, 'lowpass'); }
}
export const sfx = new Sfx();

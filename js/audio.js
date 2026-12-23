// Everything you hear is synthesised here: engine, effects, alien chatter and a generative score per shift.
const Sound = {
  on: true, music: true, ctx: null, mood: 0,
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC();
    this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; const cp = c.createDynamicsCompressor(); this.out.connect(cp); cp.connect(c.destination);
    this.fx = c.createGain(); this.fx.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = this.music ? .5 : 0; this.mus.connect(this.out);
    const dl = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter(); dl.delayTime.value = .37; fb.gain.value = .42; wet.gain.value = .35; lp.frequency.value = 2200; this.echo = dl; dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(this.mus);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = n; src.loop = true; const bp = this.engF = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = .7; this.engG = c.createGain(); this.engG.gain.value = 0; src.connect(bp); bp.connect(this.engG); this.engG.connect(this.fx); src.start();
    const o = this.hum = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 70; this.humG = c.createGain(); this.humG.gain.value = 0; o.connect(this.humG); this.humG.connect(this.fx); o.start();
    this.next = c.currentTime + .1; this.step = 0; setInterval(() => this.tick(), 60);
  },
  setOn(v) { this.on = v; if (this.ctx) this.out.gain.setTargetAtTime(v ? .8 : 0, this.ctx.currentTime, .05); },
  setMusic(v) { this.music = v; if (this.ctx) this.mus.gain.setTargetAtTime(v ? .5 : 0, this.ctx.currentTime, .1); },
  engine(p, sp) { if (!this.ctx) return; const t = this.ctx.currentTime; this.engG.gain.setTargetAtTime(p * .13, t, .05); this.engF.frequency.setTargetAtTime(260 + p * 380 + sp * .7, t, .08); this.humG.gain.setTargetAtTime(p * .05 + (sp > 0 ? .012 : 0), t, .06); this.hum.frequency.setTargetAtTime(62 + p * 26 + sp * .09, t, .08); },
  tone(f, d, v = .2, type = 'sine', f2 = f, at = 0, to) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(to || this.fx); o.start(t); o.stop(t + d + .02); },
  hiss(d, v, f, f2 = f, type = 'lowpass', at = 0) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(this.fx); s.start(t, Math.random()); s.stop(t + d); },
  talk(p) { if (!this.ctx) return; const base = 170 + (p.look.hue % 90) * 3 + p.look.shape * 60; for (let i = 0; i < 6; i++) { const f = base * (1 + Math.random() * .5); this.tone(f, .09, .05, i % 2 ? 'triangle' : 'square', f * (.8 + Math.random() * .5), i * .085); } },
  play(t, e = {}) {
    const T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a);
    ({ land: () => { H(.18, .2, 500, 120); if (e.q === 2) { T(660, .25, .1, 'sine', 660); T(990, .4, .09, 'sine', 990, .07); } else if (!e.q) T(110, .2, .2, 'square', 60); },
      thud: () => { H(.25, .4, 700, 90); T(90, .25, .35, 'sine', 40); }, scrape: () => H(.09, .06, 2400, 900, 'bandpass'), hit: () => { H(.22, .32, 1600, 120); T(180, .22, .22, 'sawtooth', 50); },
      wreck: () => { H(1.3, .7, 1500, 60); T(140, 1, .4, 'sawtooth', 28); }, boost: () => { H(.45, .3, 500, 3200, 'bandpass'); T(150, .35, .14, 'sawtooth', 520); }, pulse: () => { T(520, .6, .25, 'sine', 60); H(.5, .16, 2600, 200); },
      mote: () => [784, 988, 1175, 1568].forEach((f, i) => T(f, .3, .09, 'triangle', f, i * .06)), paid: () => [523, 659, 784, 1047].forEach((f, i) => T(f, .35, .12, 'triangle', f, i * .07)), board: () => { T(392, .15, .12, 'triangle'); T(587, .25, .12, 'triangle', 587, .1); },
      call: () => { T(880, .12, .07, 'sine'); T(1174, .2, .07, 'sine', 1174, .13); }, gaveup: () => { T(330, .25, .12, 'triangle', 300); T(233, .5, .12, 'triangle', 200, .2); }, siren: () => { for (let i = 0; i < 4; i++) T(440, .45, .09, 'sawtooth', 700, i * .8); }, flare: () => H(2.2, .32, 300, 1800, 'bandpass'),
      charge: () => T(90, 1.3, .1, 'sawtooth', 700), bolt: () => { H(1.6, .75, 6000, 80); H(.12, .5, 5000, 2000, 'highpass'); }, crack: () => H(.12, .22, 4200, 2000, 'highpass'), shatter: () => { H(.2, .1, 5200, 2500, 'highpass'); }, warp: () => { T(200, .5, .2, 'sine', 1400); T(1500, .5, .1, 'triangle', 250, .1); }, splash: () => H(.5, .3, 1400, 300),
      near: () => H(.25, .12, 900, 2600, 'bandpass'), click: () => T(700, .06, .08, 'triangle', 900), buy: () => [440, 660, 880].forEach((f, i) => T(f, .2, .1, 'triangle', f, i * .05)), over: () => [262, 330, 392, 523, 659].forEach((f, i) => T(f, .9, .1, 'triangle', f, i * .11)) })[t]?.();
  },
  // score: [root MIDI, scale, tempo, chord degrees, lead wave]
  scores: [[53, [0, 2, 4, 7, 9], 84, [0, 3, 1, 4], 'triangle'], [55, [0, 2, 4, 6, 7, 9, 11], 96, [0, 1, 4, 3], 'triangle'], [50, [0, 2, 3, 5, 7, 9, 10], 88, [0, 3, 6, 4], 'sawtooth'], [48, [0, 2, 3, 5, 7, 8, 10], 104, [0, 5, 2, 6], 'square'], [57, [0, 2, 3, 7, 8], 70, [0, 2, 1, 3], 'sine'], [51, [0, 2, 4, 6, 7, 9, 11], 78, [0, 4, 1, 5], 'sine'], [49, [0, 1, 3, 5, 7, 8, 10], 80, [0, 1, 5, 4], 'triangle'], [54, [0, 2, 4, 6, 8, 10], 76, [0, 2, 4, 1], 'sine'], [52, [0, 2, 3, 5, 7, 9, 10], 112, [0, 6, 3, 4], 'triangle'], [46, [0, 1, 4, 5, 7, 8, 11], 66, [0, 1, 3, 0], 'sawtooth']],
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    const [root, sc, bpm, ch, wave] = this.scores[this.mood], beat = 60 / bpm / 4, nt = (d, o = 0) => 440 * 2 ** ((root + sc[mod(d, sc.length)] + 12 * (Math.floor(d / sc.length) + o) - 69) / 12);
    while (this.next < c.currentTime + .2) {
      const s = this.step++, at = this.next - c.currentTime, bar = Math.floor(s / 16), d = ch[bar % ch.length], b = s % 16;
      if (this.music && this.on) {
        if (b === 0) for (const k of [0, 2, 4]) this.pad(nt(d + k), beat * 17, at);
        if (b === 0 || b === 6 || b === 10 && bar % 2) this.tone(nt(d, -1), beat * 3.4, .2, 'triangle', nt(d, -1), at, this.mus);
        const pat = [0, 2, 4, 5, 4, 2, 7, 4]; if (b % 2 === 0 && (Math.sin(s * 12.9 + bar) > -.45)) { const f = nt(d + pat[(b / 2 + bar) % 8], 1); this.tone(f, beat * 2.6, wave === 'square' || wave === 'sawtooth' ? .022 : .05, wave, f, at, this.echo); }
        if (this.playing && b % 4 === 2) this.hat(at); if (this.playing && b % 8 === 0) this.tone(120, .14, .24, 'sine', 42, at, this.mus);
      }
      this.next += beat;
    }
  },
  pad(f, d, at) { const c = this.ctx, t = c.currentTime + at; for (const k of [-4, 4]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = k * 2; l.type = 'lowpass'; l.frequency.setValueAtTime(300, t); l.frequency.linearRampToValueAtTime(900, t + d / 2); l.frequency.linearRampToValueAtTime(300, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.03, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); o.connect(l); l.connect(g); g.connect(this.mus); o.start(t); o.stop(t + d); } },
  hat(at) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; h.type = 'highpass'; h.frequency.value = 7000; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0005, t + .05); s.connect(h); h.connect(g); g.connect(this.mus); s.start(t, Math.random()); s.stop(t + .06); }
};

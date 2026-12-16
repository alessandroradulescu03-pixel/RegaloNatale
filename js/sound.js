// Audio opzionale. Parte spento, si accende solo con un tocco (regola di iOS e WhatsApp).
// Se in audio/ c'è il file indicato in config.js viene usato quello,
// altrimenti un suono leggero sintetizzato al momento (nessun brano protetto).

export class Sound {
  constructor(files) {
    this.files = files;
    this.enabled = false;
    this.ctx = null;
    this.buffers = {};
    this.ambient = null;
  }

  async unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(this.ctx.destination);
    // carica i file personali, se esistono
    await Promise.all(Object.entries(this.files).map(async ([name, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.arrayBuffer();
        this.buffers[name] = await new Promise((ok, ko) => this.ctx.decodeAudioData(data, ok, ko));
      } catch (e) { /* file assente: si usa il sintetizzato */ }
    }));
  }

  async toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      await this.unlock();
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
    return this.enabled;
  }

  play(name) {
    if (!this.enabled || !this.ctx) return;
    if (this.buffers[name]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[name];
      src.connect(this.master);
      src.start();
      return;
    }
    const synth = { seal: () => this.crack(), open: () => this.paper(), reveal: () => this.shimmer(), sign: () => this.pen() }[name];
    if (synth) synth();
  }

  startAmbient() {
    if (!this.ctx || this.ambient) return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
    out.connect(this.master);

    if (this.buffers.ambient) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.ambient;
      src.loop = true;
      src.connect(out);
      src.start();
      this.ambient = { out, nodes: [src] };
      return;
    }
    // pad caldo: accordo Re minore 9 molto basso, filtrato, con respiro lento
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    filter.connect(out);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    const nodes = [lfo];
    [73.42, 110, 146.83, 174.61, 220, 329.63].forEach((f, i) => {
      [-4, 4].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = i < 2 ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.detune.value = det;
        const g = ctx.createGain();
        g.gain.value = 0.045 / (1 + i * 0.4);
        o.connect(g).connect(filter);
        o.start();
        nodes.push(o);
      });
    });
    this.ambient = { out, nodes };
  }

  stopAmbient() {
    if (!this.ambient || !this.ctx) return;
    const { out, nodes } = this.ambient;
    const t = this.ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(0, t + 1.2);
    setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 1300);
    this.ambient = null;
  }

  noise(duration) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    return src;
  }

  crack() {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = this.noise(0.25);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.7, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
  }

  paper() {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = this.noise(1.4);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.linearRampToValueAtTime(2600, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.3);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
  }

  shimmer() {
    const ctx = this.ctx, t = ctx.currentTime;
    [587.33, 880, 1174.66, 1760, 2349.32].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain();
      const st = t + i * 0.09;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.09 / (1 + i * 0.3), st + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 2.6);
      o.connect(g).connect(this.master);
      o.start(st); o.stop(st + 2.7);
    });
  }

  pen() {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = this.noise(2.6);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 3500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.035, t + 0.2);
    g.gain.linearRampToValueAtTime(0.0001, t + 2.5);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t);
  }
}

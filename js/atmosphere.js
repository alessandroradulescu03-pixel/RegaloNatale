// Atmosfera: neve su tre profondità + polvere dorata illuminata da una luce laterale.
// Un solo canvas 2D, niente WebGL: leggero anche su iPhone non recenti.

import { REDUCED } from './motion.js';

const GOLD = [214, 177, 92];
const WARM = [245, 241, 233];

export class Atmosphere {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.flakes = [];
    this.dust = [];
    this.sparks = [];
    this.level = 0;        // 0 → 1: quanto è "accesa" la scena
    this.levelTarget = 0;
    this.glow = 0;         // calore extra (apertura busta)
    this.glowTarget = 0;
    this.touch = null;
    this.running = false;
    this.lowPower = (navigator.hardwareConcurrency || 4) <= 4;

    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    this.onVis = () => { document.hidden ? this.stop() : this.start(); };

    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVis);

    const onTouch = (e) => {
      const t = e.touches ? e.touches[0] : e;
      if (t) this.touch = { x: t.clientX, y: t.clientY, life: 1 };
    };
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('pointermove', onTouch, { passive: true });

    this.populate();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.5 : 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.cv.width = Math.round(this.w * this.dpr);
    this.cv.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  populate() {
    const area = (this.w * this.h) / (390 * 844);
    const k = (this.lowPower ? 0.65 : 1) * Math.min(1.6, Math.max(0.7, area));
    const nFlakes = Math.round((REDUCED ? 25 : 80) * k);
    const nDust = Math.round((REDUCED ? 20 : 70) * k);
    this.flakes = Array.from({ length: nFlakes }, () => this.newFlake(true));
    this.dust = Array.from({ length: nDust }, () => this.newDust());
  }

  newFlake(anywhere) {
    // z: 0 = lontano, 1 = vicino alla camera
    const z = Math.random() ** 1.6;
    return {
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : -10,
      z,
      r: 0.5 + z * 2.4,
      vy: 0.15 + z * 0.75,
      vx: 0,
      sway: Math.random() * Math.PI * 2,
      a: 0.18 + z * 0.55,
    };
  }

  newDust() {
    return {
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      r: Math.random() * 1.3 + 0.3,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.12 - 0.04,
      tw: Math.random() * Math.PI * 2,
      ts: 0.01 + Math.random() * 0.025,
    };
  }

  setLevel(v) { this.levelTarget = v; }
  setGlow(v) { this.glowTarget = v; }

  // Spinta radiale: la neve viene allontanata dal punto (x, y)
  push(x, y, force = 6) {
    for (const f of this.flakes) {
      const dx = f.x - x, dy = f.y - y;
      const d = Math.hypot(dx, dy) || 1;
      const k = force * (0.3 + f.z) * Math.max(0, 1 - d / (this.w * 1.1));
      f.vx += (dx / d) * k;
      f.y += (dy / d) * k * 0.4;
    }
  }

  // Scintille dorate che escono da un punto
  burst(x, y, n = 60, spread = 1) {
    if (REDUCED) n = Math.round(n * 0.3);
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6 * spread;
      const sp = 1.2 + Math.random() * 4.2;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: Math.random() * 1.6 + 0.5,
        life: 1,
        decay: 0.006 + Math.random() * 0.012,
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  stop() { this.running = false; }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(2.5, (now - this.last) / 16.67);
    this.last = now;
    const { ctx, w, h } = this;

    this.level += (this.levelTarget - this.level) * 0.02 * dt;
    this.glow += (this.glowTarget - this.glow) * 0.03 * dt;

    ctx.clearRect(0, 0, w, h);
    if (this.level < 0.003) { requestAnimationFrame(this.frame); return; }

    if (this.touch) this.touch.life -= 0.02 * dt;
    const t = this.touch && this.touch.life > 0 ? this.touch : null;

    // neve
    for (const f of this.flakes) {
      f.sway += 0.01 * dt;
      f.vx *= 0.96;
      if (t) {
        const dx = f.x - t.x, dy = f.y - t.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 9000) { const d = Math.sqrt(d2) || 1; f.vx += (dx / d) * 0.25 * t.life * (0.4 + f.z); }
      }
      f.x += (Math.sin(f.sway) * 0.25 * (0.4 + f.z) + f.vx) * dt;
      f.y += f.vy * dt;
      if (f.y > h + 10 || f.x < -30 || f.x > w + 30) Object.assign(f, this.newFlake(false));
      ctx.globalAlpha = f.a * this.level;
      ctx.fillStyle = `rgb(${WARM[0]},${WARM[1]},${WARM[2]})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }

    // polvere dorata, più luminosa a sinistra (luce laterale)
    for (const p of this.dust) {
      p.tw += p.ts * dt;
      if (t) {
        const dx = p.x - t.x, dy = p.y - t.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 6400) { const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * 0.05 * t.life; p.vy += (dy / d) * 0.05 * t.life; }
      }
      p.vx *= 0.99; p.vy *= 0.99;
      p.x += (p.vx + 0.02) * dt; p.y += (p.vy - 0.02 - this.glow * 0.25) * dt;
      if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
      const side = 1 - (p.x / w) * 0.65;
      const a = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.tw))) * side * (0.55 + this.glow * 0.9) * this.level;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = `rgb(${GOLD[0]},${GOLD[1]},${GOLD[2]})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + this.glow * 0.6), 0, 6.2832);
      ctx.fill();
    }

    // scintille
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.vx *= 0.975; s.vy = s.vy * 0.975 + 0.035;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) { this.sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.life > 0.6 ? '#FFF3D1' : '#D6B15C';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(this.frame);
  }
}

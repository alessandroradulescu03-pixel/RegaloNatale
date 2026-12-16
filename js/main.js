import { CONFIG, ASSETS } from './config.js';
import { EASE, REDUCED, wait, anim, setWords, wordsIn, wordsOut, fadeUp, fadeOut } from './motion.js';
import { Atmosphere } from './atmosphere.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const el = {
  world: $('world'), envStage: $('envStage'), env: $('env'), card: $('card'), cardGlow: $('cardGlow'),
  innerGlow: $('innerGlow'), flap: $('flap'), seal: $('seal'), sealGlow: $('sealGlow'),
  sealL: $('sealL'), sealR: $('sealR'), sealCrack: $('sealCrack'),
  bgPlate: $('bgPlate'), bgVideo: $('bgVideo'), burst: $('burstVideo'),
  farLight: document.querySelector('.sky__far-light'), sideLight: document.querySelector('.sky__side-light'),
  beam: document.querySelector('.sky__beam'),
  ticketLayer: $('ticketLayer'), ticketPos: $('ticketPos'), ticket: $('ticket'), ticketImg: $('ticketImg'),
  ticketPaper: $('ticketPaper'), ticketSheen: $('ticketSheen'), ticketShadow: $('ticketShadow'),
  introUi: $('introUi'), caption: $('caption'), openBtn: $('openBtn'),
  story: $('story'), storyLine: $('storyLine'), readyBtn: $('readyBtn'),
  dedication: $('dedication'), dedLine: $('dedLine'), signature: $('signature'), replayBtn: $('replayBtn'),
  soundBtn: $('soundBtn'), focus: $('focus'), focusImg: $('focusImg'),
};

const atmo = new Atmosphere($('atmo'));
const sound = new Sound(CONFIG.audio);
const state = { phase: 'intro', ticketSrc: null, ticketReady: null, layout: {}, gyro: false };

/* ---------------------------------------------------------
   Testi dal config
   --------------------------------------------------------- */
$('envTitle').textContent = CONFIG.envelope.title;
$('envSubtitle').textContent = CONFIG.envelope.subtitle;
$('openLabel').textContent = CONFIG.intro.cta;
$('readyLabel').textContent = CONFIG.ready.cta;
$('replayLabel').textContent = CONFIG.replay;
el.ticket.setAttribute('aria-label', CONFIG.ticket.alt);
el.ticketImg.alt = CONFIG.ticket.alt;

/* ---------------------------------------------------------
   Asset: prima il file locale in assets/, poi quello su Higgsfield
   --------------------------------------------------------- */
function loadImage(list) {
  return new Promise((resolve) => {
    const tryAt = (i) => {
      if (i >= list.length) return resolve(null);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(list[i]);
      img.onerror = () => tryAt(i + 1);
      img.src = list[i];
    };
    tryAt(0);
  });
}
const both = (a) => [a.local, a.remote].filter(Boolean);

async function prepareAssets() {
  // texture della busta, del sigillo e della carta: arrivano come variabili CSS
  const root = document.documentElement.style;
  let [envTex, sealTex, paperTex, bg] = await Promise.all([
    loadImage(both(ASSETS.envelope)), loadImage(both(ASSETS.seal)),
    loadImage(both(ASSETS.paper)), loadImage(both(ASSETS.background)),
  ]);
  const cls = document.documentElement.classList;
  // percorsi assoluti: dentro una variabile CSS un percorso relativo verrebbe letto rispetto a css/
  const abs = (u) => (u ? new URL(u, document.baseURI).href : u);
  [envTex, sealTex, paperTex] = [envTex, sealTex, paperTex].map(abs);
  if (envTex) { root.setProperty('--env-tex', `url("${envTex}")`); cls.add('has-env-tex'); }
  if (sealTex) { root.setProperty('--seal-tex', `url("${sealTex}")`); cls.add('has-seal-tex'); }
  if (paperTex) root.setProperty('--paper-tex', `url("${paperTex}")`);
  if (bg) { el.bgPlate.style.backgroundImage = `url("${bg}")`; el.bgVideo.poster = bg; }
}

function setupVideos() {
  const addSources = (video, a) => {
    const list = [
      [a.local.replace(/\.mp4$/, '.webm'), 'video/webm'],
      [a.local, 'video/mp4'],
      [a.remote, 'video/mp4'],
    ];
    list.forEach(([src, type]) => {
      const s = document.createElement('source');
      s.src = src; s.type = type;
      video.appendChild(s);
    });
  };
  addSources(el.bgVideo, ASSETS.ambient);
  addSources(el.burst, ASSETS.burst);
  [el.bgVideo, el.burst].forEach((v) => { v.muted = true; v.playsInline = true; v.load(); });

  // loop morbido: il video parte dal fotogramma identico all'immagine di sfondo,
  // quindi prima della fine si dissolve sull'immagine e riparte senza salti
  el.bgVideo.playbackRate = 0.6;
  let fading = false;
  el.bgVideo.addEventListener('timeupdate', () => {
    const v = el.bgVideo;
    if (!v.duration || fading) return;
    if (v.duration - v.currentTime < 1.1) {
      fading = true;
      anim(v, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'linear' }).then(() => {
        v.currentTime = 0;
        v.play().catch(() => {});
        anim(v, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'linear' }).then(() => { fading = false; });
      });
    }
  });
}

function playBg() {
  el.bgVideo.playbackRate = 0.6;
  const p = el.bgVideo.play();
  if (p) p.catch(() => { /* niente autoplay (es. risparmio energetico): resta l'immagine */ });
}

state.ticketReady = loadImage(both(ASSETS.ticket)).then(async (src) => {
  state.ticketSrc = src;
  if (!src) return null;
  el.ticketImg.src = src;
  el.focusImg.src = src;
  try { await el.ticketImg.decode(); } catch (e) {}
  return src;
});

/* ---------------------------------------------------------
   Misure: tutto calcolato sullo schermo reale del telefono
   --------------------------------------------------------- */
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
document.body.appendChild(probe);

function layout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cs = getComputedStyle(probe);
  const st = parseFloat(cs.paddingTop) || 0;
  const sb = parseFloat(cs.paddingBottom) || 0;
  document.documentElement.style.setProperty('--app-h', vh + 'px');

  // scena 4: biglietto grande, protagonista
  const top4 = st + 60;
  const bottom4 = vh - sb - 28;
  const h4 = Math.min(bottom4 - top4, (vw - 32) * 1.5);
  const tw = h4 / 1.5;
  const cy4 = (top4 + bottom4) / 2;

  // scena 5: spazio per la dedica sotto, biglietto mai coperto
  const dedH = el.dedication.offsetHeight;
  const top5 = st + 56;
  const bottom5 = vh - sb - 12 - dedH - 16;
  const h5 = Math.min(bottom5 - top5, h4);
  const s5 = Math.max(0.45, h5 / h4);
  const cy5 = top5 + (h4 * s5) / 2;

  state.layout = { vw, vh, st, sb, tw, cy4, s5, cy5 };
  el.ticketPos.style.setProperty('--tw', tw + 'px');
  el.ticketPos.style.setProperty('--tcy', cy4 + 'px');
  if (state.phase === 'dedication') {
    el.ticketPos.style.transform = `translate3d(0, ${cy5 - cy4}px, 0) scale(${s5})`;
  }
}
window.addEventListener('resize', () => { layout(); });
window.addEventListener('orientationchange', () => setTimeout(layout, 300));

/* ---------------------------------------------------------
   Audio
   --------------------------------------------------------- */
el.soundBtn.addEventListener('click', async () => {
  const on = await sound.toggle();
  el.soundBtn.setAttribute('aria-pressed', String(on));
  el.soundBtn.setAttribute('aria-label', on ? "Disattiva l'audio" : "Attiva l'audio");
});

/* ---------------------------------------------------------
   Helpers
   --------------------------------------------------------- */
function show(node, on = true) {
  node.style.visibility = on ? 'visible' : 'hidden';
  if (on && node.style.opacity === '0') node.style.opacity = '';
  node.dataset.on = String(on);
}
function press(btn) {
  btn.classList.add('is-pressed');
  setTimeout(() => btn.classList.remove('is-pressed'), 260);
}
function centerOf(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
}
function cancelAll(nodes) {
  nodes.forEach((n) => n && n.getAnimations().forEach((a) => {
    if (typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation) return;
    a.cancel();
  }));
}

/* ---------------------------------------------------------
   SCENA 1 — la busta misteriosa
   --------------------------------------------------------- */
async function sceneIntro(first = true) {
  state.phase = 'intro';
  setWords(el.caption, CONFIG.intro.caption);

  if (first) {
    await wait(500);
    playBg();
    // la luce lontana si accende, la stanza prende forma
    anim(el.bgPlate, [{ opacity: 0 }, { opacity: 1 }], { duration: 3200, easing: EASE.camera });
    anim(el.bgVideo, [{ opacity: 0 }, { opacity: 1 }], { duration: 3200, easing: EASE.camera });
    anim(el.farLight, [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 4200, easing: EASE.camera });
    anim(el.sideLight, [{ opacity: 0 }, { opacity: 1 }], { duration: 4000, delay: 600, easing: EASE.camera });
    atmo.setLevel(1);
    el.soundBtn.classList.add('is-visible');
    // la camera entra lentissima nella stanza
    anim(el.world, [
      { transform: 'translate3d(0, 2%, -260px)' },
      { transform: 'translate3d(0, 0, 0)' },
    ], { duration: 7000, easing: EASE.camera });
    await wait(1600);
  } else {
    anim(el.world, [
      { transform: 'translate3d(0, 2%, -160px)' },
      { transform: 'translate3d(0, 0, 0)' },
    ], { duration: 3600, easing: EASE.camera });
  }

  // la busta emerge dal buio
  await anim(el.env, [
    { opacity: 0, transform: 'translate3d(0, 40px, -220px) rotateX(18deg)' },
    { opacity: 1, transform: 'translate3d(0, 0, 0) rotateX(0deg)' },
  ], { duration: 2800, easing: EASE.arrive }).then((a) => {
    // stato finale fissato in linea: nessuna animazione resta attaccata alla busta 3D
    el.env.style.opacity = 1; el.env.style.transform = 'none'; a.cancel();
  });
  el.envStage.classList.add('is-idle');

  show(el.introUi);
  await wordsIn(el.caption);
  show(el.openBtn);
  await fadeUp(el.openBtn, { duration: 1100 });
  state.phase = 'waiting';
}

/* ---------------------------------------------------------
   SCENA 2 — apertura
   --------------------------------------------------------- */
async function sceneOpen() {
  if (state.phase !== 'waiting') return;
  state.phase = 'opening';
  requestGyro();

  fadeOut(el.introUi, { duration: 500 }).then(() => show(el.introUi, false));
  el.envStage.classList.remove('is-idle');

  // 1. la busta reagisce al tocco
  anim(el.env, [
    { transform: 'translate3d(0,0,0) scale(1)' },
    { transform: 'translate3d(0,0,0) scale(0.965)', offset: 0.3 },
    { transform: 'translate3d(0,0,0) scale(1)' },
  ], { duration: 520, easing: EASE.camera });

  // 2. la camera si avvicina al sigillo
  anim(el.world, [
    { transform: 'translate3d(0,0,0) scale(1)' },
    { transform: 'translate3d(0, 4%, 140px) scale(1)' },
  ], { duration: 2200, easing: EASE.camera });
  await wait(450);

  // 3. il sigillo si illumina
  anim(el.sealGlow, [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1100, easing: EASE.arrive });
  await wait(900);

  // 4. una linea dorata lo attraversa
  await anim(el.sealCrack, [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 420, easing: EASE.arrive });
  sound.play('seal');
  if (navigator.vibrate) navigator.vibrate(18);

  // 5. il sigillo si rompe: due metà con peso e rotazione
  const sc = centerOf(el.seal);
  atmo.burst(sc.x, sc.y, 45, 0.9);
  anim(el.sealCrack, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
  anim(el.sealGlow, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: EASE.leave });
  anim(el.sealL, [
    { transform: 'translate3d(0,0,0) rotate(0deg)', opacity: 1 },
    { transform: 'translate3d(-14px,-10px,20px) rotate(-14deg)', opacity: 1, offset: 0.25 },
    { transform: 'translate3d(-46px,140px,40px) rotate(-70deg)', opacity: 0 },
  ], { duration: 1150, easing: 'cubic-bezier(0.3, 0, 0.8, 0.6)' });
  anim(el.sealR, [
    { transform: 'translate3d(0,0,0) rotate(0deg)', opacity: 1 },
    { transform: 'translate3d(16px,-12px,20px) rotate(16deg)', opacity: 1, offset: 0.25 },
    { transform: 'translate3d(52px,150px,40px) rotate(80deg)', opacity: 0 },
  ], { duration: 1200, easing: 'cubic-bezier(0.3, 0, 0.8, 0.6)' });
  await wait(260);

  // 6. la parte superiore si apre
  sound.play('open');
  anim(el.flap, [
    { transform: 'translateZ(6px) rotateX(0deg)' },
    { transform: 'translateZ(6px) rotateX(150deg)', offset: 0.7 },
    { transform: 'translateZ(-2px) rotateX(180deg)' },
  ], { duration: 1500, easing: EASE.fold });
  // a metà apertura il lembo passa dietro la carta (anche dove il 3D viene appiattito)
  setTimeout(() => el.env.insertBefore(el.flap, el.card), 900 * (REDUCED ? 0.25 : 1));
  await wait(500);

  // 7–9. luce calda dall'interno, particelle, la neve viene spinta via
  anim(el.innerGlow, [{ opacity: 0, transform: 'scale(0.7)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1600, easing: EASE.arrive });
  const ec = centerOf(el.env);
  atmo.setGlow(1);
  atmo.push(ec.x, ec.r.top, 7);
  atmo.burst(ec.x, ec.r.top + 6, 70, 0.6);
  await wait(500);

  // 10. la carta crema emerge
  await anim(el.card, [
    { transform: 'translateZ(2px) translate3d(0,0,0)' },
    { transform: 'translateZ(2px) translate3d(0,-46%,0)' },
  ], { duration: 2000, easing: EASE.arrive });
}

/* ---------------------------------------------------------
   SCENA 3 — il messaggio
   --------------------------------------------------------- */
async function sceneStory() {
  state.phase = 'story';
  // la camera arretra e abbassa la busta: lo spazio in alto è per le parole
  anim(el.world, [
    { transform: 'translate3d(0, 4%, 140px)' },
    { transform: 'translate3d(0, 30%, -200px)' },
  ], { duration: 2400, easing: EASE.camera });
  anim(el.innerGlow, [{ opacity: 1 }, { opacity: 0.55 }], { duration: 2400 });
  atmo.setGlow(0.45);
  await wait(1200);

  show(el.story);
  el.story.style.opacity = 1;
  for (const line of CONFIG.story) {
    el.storyLine.className = 'story__line' + (line.accent ? ' is-accent' : '');
    el.storyLine.style.opacity = 1;
    setWords(el.storyLine, line.text);
    await wordsIn(el.storyLine);
    await wait(line.hold);
    await wordsOut(el.storyLine);
    await wait(450);
  }

  el.storyLine.className = 'story__line is-question';
  el.storyLine.style.opacity = 1;
  setWords(el.storyLine, CONFIG.ready.question);
  anim(el.innerGlow, [{ opacity: 0.55 }, { opacity: 1 }], { duration: 2000 });
  await wordsIn(el.storyLine, { stagger: 160, duration: 1800 });
  show(el.readyBtn);
  await fadeUp(el.readyBtn, { duration: 1000 });
  state.phase = 'ready';
}

/* ---------------------------------------------------------
   SCENA 4 — la rivelazione
   --------------------------------------------------------- */
async function sceneReveal() {
  if (state.phase !== 'ready') return;
  state.phase = 'reveal';
  press(el.readyBtn);
  await state.ticketReady;
  layout();

  fadeOut(el.story, { duration: 700 }).then(() => { show(el.story, false); show(el.readyBtn, false); });
  sound.play('reveal');

  // la carta si illumina
  await anim(el.cardGlow, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: EASE.arrive });

  // il biglietto prende il posto della carta, nella stessa posizione
  const { tw, cy4, vw } = state.layout;
  const c = el.card.getBoundingClientRect();
  const s0 = c.width / tw;
  const dx = c.left + c.width / 2 - vw / 2;
  const dy = c.top + c.height / 2 - cy4;
  const frac = Math.min(1, c.height / (c.width * 1.5));
  const inset = ((1 - frac) / 2) * 100;

  el.ticketPos.style.transform = '';
  el.ticketLayer.classList.add('is-on');
  el.card.style.visibility = 'hidden';

  // lo sfondo si scurisce, la busta si allontana fuori fuoco
  anim(el.bgVideo, [{ opacity: 1 }, { opacity: 0.25 }], { duration: 2200, easing: EASE.camera });
  anim(el.bgPlate, [{ opacity: 1 }, { opacity: 0.25 }], { duration: 2200, easing: EASE.camera });
  anim(el.envStage, [
    { opacity: 1, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' },
    { opacity: 0, transform: 'translate3d(0, 26vh, -260px)', filter: REDUCED ? 'blur(0px)' : 'blur(8px)' },
  ], { duration: 1900, easing: EASE.leave });

  // un fascio di luce attraversa la scena + esplosione di luce dorata
  anim(el.beam, [
    { opacity: 0, transform: 'translate3d(0,0,0) rotate(18deg)' },
    { opacity: 1, offset: 0.4 },
    { opacity: 0, transform: 'translate3d(260vw,0,0) rotate(18deg)' },
  ], { duration: 2000, easing: EASE.camera });
  playBurst();

  // il biglietto viene estratto e presentato: rotazione, avvicinamento, assestamento
  const glowFrom = REDUCED ? 'brightness(1)' : 'brightness(1.7)';
  anim(el.ticketPaper, [{ opacity: 1 }, { opacity: 1, offset: 0.22 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }], { duration: 2800, easing: 'linear' });
  anim(el.ticketShadow, [
    { opacity: 0, transform: 'scale(0.4)' },
    { opacity: 0.35, transform: 'scale(1.3) translateY(30px)', offset: 0.45 },
    { opacity: 0.85, transform: 'scale(1) translateY(0)' },
  ], { duration: 2800, easing: EASE.camera });
  const morph = el.ticket.animate([
    { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s0})`, clipPath: `inset(${inset}% 0% ${inset}% 0% round 3px)`, filter: glowFrom },
    { transform: `translate3d(${dx * 0.45}px, ${dy * 0.4 - 30}px, 160px) scale(${s0 * 1.05}) rotateX(24deg) rotateY(-28deg) rotateZ(-4deg)`, clipPath: 'inset(0% 0% 0% 0% round 12px)', filter: 'brightness(1.2)', offset: 0.38 },
    { transform: 'translate3d(0, -8px, 70px) scale(1.015) rotateX(-5deg) rotateY(7deg) rotateZ(1deg)', clipPath: 'inset(0% 0% 0% 0% round 12px)', filter: 'brightness(1)', offset: 0.74 },
    { transform: 'translate3d(0, 0, 0) scale(1) rotateX(0deg) rotateY(0deg) rotateZ(0deg)', clipPath: 'inset(0% 0% 0% 0% round 12px)', filter: 'brightness(1)' },
  ], { duration: (REDUCED ? 0.25 : 1) * 2800, easing: EASE.camera, fill: 'both' });

  await wait(1250);
  const tc = { x: vw / 2, y: cy4 };
  atmo.burst(tc.x, tc.y, 110, 1.3);
  atmo.push(tc.x, tc.y, 5);
  await morph.finished.catch(() => {});
  try { morph.commitStyles(); } catch (e) {}
  morph.cancel();
  el.ticket.style.filter = 'none';
  el.ticket.style.transform = 'none';

  // riflesso che attraversa la superficie
  sheen();
  el.ticketLayer.classList.add('is-interactive');
  atmo.setGlow(0.6);

  // qualche secondo per guardarlo
  await wait(3600);
  await sceneDedication();
}

function playBurst() {
  const v = el.burst;
  try { v.currentTime = 0; } catch (e) {}
  const p = v.play();
  if (p) p.catch(() => {});
  anim(v, [{ opacity: 0 }, { opacity: 0.75, offset: 0.15 }, { opacity: 0.6, offset: 0.6 }, { opacity: 0 }], { duration: 5200, easing: 'linear' });
}

function sheen() {
  return anim(el.ticketSheen, [{ left: '-70%' }, { left: '130%' }], { duration: 1600, easing: EASE.camera });
}

/* ---------------------------------------------------------
   SCENA 5 — la dedica
   --------------------------------------------------------- */
async function sceneDedication() {
  state.phase = 'dedication';
  layout();
  const { cy4, cy5, s5 } = state.layout;
  el.ticketPos.style.transformOrigin = '50% 50%';
  await anim(el.ticketPos, [
    { transform: 'translate3d(0,0,0) scale(1)' },
    { transform: `translate3d(0, ${cy5 - cy4}px, 0) scale(${s5})` },
  ], { duration: 1800, easing: EASE.camera }).then((a) => { try { a.commitStyles(); a.cancel(); } catch (e) {} });

  show(el.dedication);
  setWords(el.dedLine, CONFIG.dedication.line);
  await wordsIn(el.dedLine, { stagger: 110, duration: 1700 });
  await wait(900);
  await writeSignature();
  await wait(500);
  state.phase = 'done';
  show(el.replayBtn);
  idleSheen();
  await fadeUp(el.replayBtn, { duration: 900, distance: 8 });
}

let sheenTimer = null;
function idleSheen() {
  clearInterval(sheenTimer);
  sheenTimer = setInterval(() => { if (state.phase === 'done' && !document.hidden) sheen(); }, 6500);
}

/* firma scritta a mano: tratto che si disegna + inchiostro che riempie */
function buildSignature() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = el.signature;
  svg.innerHTML = '';
  svg.setAttribute('aria-label', CONFIG.dedication.signature);
  const defs = document.createElementNS(NS, 'defs');
  const clip = document.createElementNS(NS, 'clipPath');
  clip.id = 'sigClip';
  const rect = document.createElementNS(NS, 'rect');
  rect.setAttribute('x', '-40'); rect.setAttribute('y', '-10');
  rect.setAttribute('width', '0'); rect.setAttribute('height', '100');
  clip.appendChild(rect); defs.appendChild(clip); svg.appendChild(defs);
  const text = document.createElementNS(NS, 'text');
  text.setAttribute('x', '160'); text.setAttribute('y', '50');
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('clip-path', 'url(#sigClip)');
  text.textContent = CONFIG.dedication.signature;
  svg.appendChild(text);
  return { rect, text };
}

async function writeSignature() {
  const { rect, text } = buildSignature();
  sound.play('sign');
  const duration = REDUCED ? 400 : 2800;
  const start = performance.now();
  text.style.strokeDasharray = '900';
  text.style.strokeDashoffset = '900';
  await new Promise((resolve) => {
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // la penna rallenta all'inizio e alla fine delle parole
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      rect.setAttribute('width', String(e * 440));
      text.style.strokeDashoffset = String(900 * (1 - e));
      text.style.fillOpacity = String(Math.max(0, (t - 0.35) / 0.65));
      if (t < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}

/* ---------------------------------------------------------
   Biglietto: risposta al tocco, inclinazione col dito, giroscopio
   --------------------------------------------------------- */
let drag = null;
const tilt = { x: 0, y: 0, gx: 0, gy: 0 };
function applyTilt(smooth) {
  el.ticket.style.transition = smooth ? 'transform 0.6s cubic-bezier(0.16,1,0.3,1)' : 'transform 0.08s linear';
  const rx = tilt.x + tilt.gx, ry = tilt.y + tilt.gy;
  el.ticket.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${drag ? 1.02 : 1})`;
}
el.ticket.addEventListener('pointerdown', (e) => {
  if (!el.ticketLayer.classList.contains('is-interactive')) return;
  drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  el.ticket.setPointerCapture?.(e.pointerId);
  applyTilt(true);
});
el.ticket.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const r = el.ticket.getBoundingClientRect();
  const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
  tilt.y = Math.max(-1, Math.min(1, nx)) * 12;
  tilt.x = Math.max(-1, Math.min(1, -ny)) * 12;
  applyTilt(false);
});
const release = () => {
  if (!drag) return;
  const tap = drag.moved < 8 && performance.now() - drag.t < 350;
  drag = null;
  tilt.x = 0; tilt.y = 0;
  applyTilt(true);
  if (tap) {
    const r = el.ticket.getBoundingClientRect();
    atmo.burst(r.left + r.width / 2, r.top + r.height * 0.4, 28, 1.4);
    sheen();
    el.focus.hidden = false;
    anim(el.focus, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: EASE.arrive });
  }
};
el.ticket.addEventListener('pointerup', release);
el.ticket.addEventListener('pointercancel', release);
el.focus.addEventListener('click', () => {
  fadeOut(el.focus, { duration: 280 }).then(() => { el.focus.hidden = true; el.focus.getAnimations().forEach((a) => a.cancel()); });
});

function requestGyro() {
  if (REDUCED || state.gyro) return;
  const listen = () => {
    state.gyro = true;
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || drag || !el.ticketLayer.classList.contains('is-interactive')) return;
      tilt.gy = Math.max(-1, Math.min(1, e.gamma / 35)) * 5;
      tilt.gx = Math.max(-1, Math.min(1, (e.beta - 55) / 35)) * -5;
      applyTilt(false);
    });
  };
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    DOE.requestPermission().then((r) => { if (r === 'granted') listen(); }).catch(() => {});
  } else if (DOE) {
    listen();
  }
}

/* ---------------------------------------------------------
   Riguarda il tuo regalo
   --------------------------------------------------------- */
async function replay() {
  if (state.phase !== 'done') return;
  state.phase = 'replay';
  clearInterval(sheenTimer);
  press(el.replayBtn);
  el.ticketLayer.classList.remove('is-interactive');

  await Promise.all([
    fadeOut(el.dedication, { duration: 700 }),
    anim(el.ticketLayer, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: EASE.leave }),
  ]);

  cancelAll([el.env, el.envStage, el.card, el.cardGlow, el.innerGlow, el.flap, el.seal, el.sealGlow, el.sealL, el.sealR,
    el.sealCrack, el.ticket, el.ticketPos, el.ticketPaper, el.ticketShadow, el.ticketLayer, el.dedication, el.dedLine,
    el.replayBtn, el.story, el.storyLine, el.readyBtn, el.openBtn, el.caption, el.introUi, el.bgVideo, el.bgPlate, el.world]);
  el.ticketLayer.classList.remove('is-on');
  el.env.insertBefore(el.flap, el.seal);
  el.env.style.opacity = 0;
  el.ticketPos.style.transform = '';
  el.ticket.style.transform = '';
  el.ticket.style.transition = '';
  el.card.style.visibility = '';
  el.signature.innerHTML = '';
  [el.dedication, el.replayBtn, el.story, el.readyBtn, el.openBtn].forEach((n) => show(n, false));
  el.bgVideo.style.opacity = 1;
  el.bgPlate.style.opacity = 1;
  atmo.setGlow(0);
  await sceneIntro(false);
}

/* ---------------------------------------------------------
   Collegamenti
   --------------------------------------------------------- */
async function startOpen() {
  if (state.phase !== 'waiting') return;
  press(el.openBtn);
  await sceneOpen();
  await sceneStory();
}
el.openBtn.addEventListener('click', startOpen);
el.env.addEventListener('click', startOpen);
el.env.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startOpen(); } });
el.readyBtn.addEventListener('click', sceneReveal);
el.replayBtn.addEventListener('click', replay);

/* ---------------------------------------------------------
   Avvio
   --------------------------------------------------------- */
(async function boot() {
  [el.introUi, el.openBtn, el.story, el.readyBtn, el.dedication, el.replayBtn].forEach((n) => show(n, false));
  layout();
  setupVideos();
  atmo.start();
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  await Promise.all([fonts, Promise.race([prepareAssets(), new Promise((r) => setTimeout(r, 3500))])]);
  layout();
  sceneIntro(true);
})();

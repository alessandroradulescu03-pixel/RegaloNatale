// Linguaggio di movimento: poche curve, sempre le stesse, ognuna con un ruolo.

export const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const EASE = {
  // Oggetti che arrivano e si posano: partenza decisa, arrivo lunghissimo
  arrive: 'cubic-bezier(0.16, 1, 0.3, 1)',
  // Camera virtuale: accelera e frena con dolcezza, mai uno scatto
  camera: 'cubic-bezier(0.65, 0, 0.35, 1)',
  // Oggetti che se ne vanno o cadono: prendono velocità, come col peso
  leave: 'cubic-bezier(0.7, 0, 0.84, 0)',
  // Carta che si piega: un filo di inerzia alla fine, senza rimbalzi
  fold: 'cubic-bezier(0.34, 1.12, 0.64, 1)',
  // Testo: entrata morbida
  text: 'cubic-bezier(0.22, 1, 0.36, 1)',
};

// Durate di riferimento (ms)
export const DUR = {
  textIn: 1500,
  textOut: 900,
  wordStagger: 90,
  camera: 1800,
  object: 1300,
};

const SCALE = REDUCED ? 0.25 : 1;

export const wait = (ms) => new Promise((r) => setTimeout(r, ms * SCALE));

// Web Animations API con promessa; lo stato finale resta applicato
export function anim(el, keyframes, opts = {}) {
  if (!el) return Promise.resolve();
  const a = el.animate(keyframes, {
    duration: (opts.duration ?? DUR.object) * SCALE,
    delay: (opts.delay ?? 0) * SCALE,
    easing: opts.easing ?? EASE.arrive,
    fill: 'both',
    iterations: opts.iterations ?? 1,
  });
  return a.finished.then(() => a).catch(() => a);
}

// Divide una frase in parole mascherate per l'entrata parola per parola
export function setWords(el, text) {
  el.textContent = '';
  el.setAttribute('aria-label', text);
  text.split(' ').forEach((w, i, arr) => {
    const mask = document.createElement('span');
    mask.className = 'w';
    mask.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.textContent = w;
    mask.appendChild(inner);
    el.appendChild(mask);
    if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
}

export function wordsIn(el, { stagger = DUR.wordStagger, duration = DUR.textIn } = {}) {
  el.style.opacity = 1;
  const words = [...el.querySelectorAll('.w > span')];
  const blur = REDUCED ? 'blur(0px)' : 'blur(10px)';
  return Promise.all(words.map((w, i) => anim(w, [
    { transform: 'translate3d(0, 60%, 0)', opacity: 0, filter: blur },
    { transform: 'translate3d(0, 0, 0)', opacity: 1, filter: 'blur(0px)' },
  ], { duration, delay: i * stagger, easing: EASE.text })));
}

export function wordsOut(el, { duration = DUR.textOut } = {}) {
  return anim(el, [
    { opacity: 1, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' },
    { opacity: 0, transform: 'translate3d(0,-14px,0)', filter: REDUCED ? 'blur(0px)' : 'blur(8px)' },
  ], { duration, easing: EASE.leave }).then((a) => { el.style.opacity = 0; a.cancel(); });
}

export function fadeUp(el, { duration = 1200, delay = 0, distance = 16 } = {}) {
  el.style.visibility = 'visible';
  return anim(el, [
    { opacity: 0, transform: `translate3d(0, ${distance}px, 0)` },
    { opacity: 1, transform: 'translate3d(0, 0, 0)' },
  ], { duration, delay, easing: EASE.arrive });
}

export function fadeOut(el, { duration = 600, delay = 0 } = {}) {
  return anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration, delay, easing: EASE.leave })
    .then((a) => { el.style.opacity = 0; a.cancel(); });
}

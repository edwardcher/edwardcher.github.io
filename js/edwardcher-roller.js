/* Edwardcher Roller: a precision trackball that moves through anything in order.
   It knows positions, never content. The host says where it is and moves when it is told to.

   const roller = EdwardcherRoller(element, {
     position: () => first,          where the host is now
     total: () => items.length,      how many items there are
     step: 4,                        items per movement, 1 by default; a number or a function
     circular: false,                stop at the ends, or go round
     navigate: p => show(p),         called for each movement the ball completes
     roll: (at, moving) => {},       optional: the exact place in steps on every frame, to move content with the ball
     describe: p => 'Text',          optional: what a screen reader hears
     label: 'Browse stories'
   });
   roller.by(1), roller.by(-1)       for Previous and Next, so the ball turns with them
   roller.sync()                     after the host moved by other means */
'use strict';
(root => {
const TRAVEL = 64;      // px of finger travel for one step
const WHEEL = 170;      // px of trackpad travel for one step: a trackpad flick reports far more than a finger does
const CARRY = 240;      // ms of travel that a release velocity carries
const FLICK = 0.25;     // px/ms, below this a release only settles
const NUDGE = 0.2;      // of a step: a gentle roll this long is meant
const SLOP = 6;         // px before a press becomes a roll

/* The last step is always full: 0, 4, 8 and 10 for 14 items in fours. */
const units = (total, step) => Math.max(0, Math.ceil(total / step));
const startOf = (unit, total, step) => Math.min(unit * step, Math.max(0, total - step));
const unitOf = (position, total, step) => position >= total - step ? Math.max(0, units(total, step) - 1) : Math.floor(position / step);
const wrap = (unit, count) => ((unit % count) + count) % count;

/* Where a release comes to rest, in whole steps. `velocity` is in steps per ms. */
function land(at, velocity, from, count, circular) {
  let target = Math.round(at + velocity * CARRY);
  const travelled = at - from;
  if (Math.abs(velocity) * TRAVEL >= FLICK) target = velocity > 0 ? Math.max(target, Math.floor(at) + 1, from + 1) : Math.min(target, Math.ceil(at) - 1, from - 1);
  else if (target === from && Math.abs(travelled) >= NUDGE) target = from + Math.sign(travelled);
  return circular ? target : Math.max(0, Math.min(count - 1, target));
}
/* Speed over the last 90 ms, so a finger that stops before lifting does not fling. */
function speed(samples, now) {
  const recent = samples.filter(s => now - s.t <= 90), a = recent[0], b = recent[recent.length - 1];
  return recent.length > 1 && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
}
/* One continuous movement from here to rest: it keeps the speed it is given, slows without a step and never overshoots
   in its own direction. It depends on time alone, so a slow display shows the same movement as a fast one. */
function motion(at, target, velocity) {
  const distance = target - at, along = velocity * distance > 0, v = along ? velocity : velocity * .3;
  const w = Math.max(along ? v / distance : 0, 1 / (100 + 45 * Math.min(4, Math.abs(distance))));
  return t => { const b = v - w * distance, e = Math.exp(-w * t); return { at: target + (b * t - distance) * e, velocity: (b - w * (b * t - distance)) * e }; };
}
/* Past the last step the ball gives a little, and no more. */
const give = (raw, count) => { const held = Math.max(0, Math.min(count - 1, raw)), over = raw - held; return held + Math.sign(over) * .14 * (1 - Math.exp(-Math.abs(over))); };

if (typeof module !== 'undefined' && module.exports) { module.exports = { units, startOf, unitOf, wrap, land, speed, motion, give, TRAVEL }; return; }

/* The engraving: twelve meridians and five parallels on a unit sphere, tilted in its socket. */
const TILT = .42, LEAN = -.3, lines = [];
for (let m = 0; m < 12; m++) lines.push({ strong: m % 3 === 0, points: Array.from({ length: 13 }, (_, i) => { const lat = -1.32 + i * .22, a = m * Math.PI / 6; return [Math.cos(lat) * Math.sin(a), Math.sin(lat), Math.cos(lat) * Math.cos(a)]; }) });
for (let p = -2; p <= 2; p++) lines.push({ strong: p === 0, points: Array.from({ length: 41 }, (_, i) => { const lat = p * .5, a = i * Math.PI / 20; return [Math.cos(lat) * Math.sin(a), Math.sin(lat), Math.cos(lat) * Math.cos(a)]; }) });

root.EdwardcherRoller = (host, options) => {
  const { position, total, navigate, roll = () => {}, circular = false, describe = p => String(p + 1), label = 'Browse' } = options;
  const step = () => typeof options.step === 'function' ? options.step() : options.step ?? 1;
  const count = () => units(total(), step()), here = () => unitOf(position(), total(), step());
  const bound = unit => circular ? unit : Math.max(0, Math.min(count() - 1, unit));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ball = document.createElement('div'), canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  host.classList.add('ed-roller');
  ball.className = 'ed-roller-ball'; ball.tabIndex = 0;
  for (const [k, v] of Object.entries({ role: 'slider', 'aria-label': label, 'aria-orientation': 'horizontal', 'aria-valuemin': '1' })) ball.setAttribute(k, v);
  canvas.setAttribute('aria-hidden', 'true'); ball.append(canvas); host.replaceChildren(ball);

  // `at` is the place in steps. In a circle it keeps counting, so the ball never jumps back.
  let at = here(), turned = 0, last = at, velocity = 0, target = at, drag = null, wheel = null, frame = 0, ink = '', size = 0;

  function measure() {
    size = canvas.clientWidth; if (!size) return;
    const scale = Math.min(3, devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(size * scale); ink = getComputedStyle(ball).color; draw();
  }
  function draw() {
    turned += at - last; last = at;
    if (!size) return;
    const r = size / 2, scale = canvas.width / size, yaw = -turned * TRAVEL / r;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(TILT), st = Math.sin(TILT), cl = Math.cos(LEAN), sl = Math.sin(LEAN);
    const near = [new Path2D(), new Path2D(), new Path2D()], strong = [new Path2D(), new Path2D(), new Path2D()];
    for (const line of lines) {
      let before = null;
      for (const [x, y, z] of line.points) {
        const x1 = x * cy + z * sy, z1 = z * cy - x * sy, y2 = y * ct - z1 * st, z2 = z1 * ct + y * st;
        const now = [(x1 * cl - y2 * sl) * (r - 1), (x1 * sl + y2 * cl) * (r - 1), z2];
        if (before && z2 > .02 && before[2] > .02) { const path = (line.strong ? strong : near)[Math.min(2, Math.floor((z2 + before[2]) * 1.5))]; path.moveTo(before[0], before[1]); path.lineTo(now[0], now[1]); }
        before = now;
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.lineCap = 'round';
    // A cut has a dark side and a lit side.
    for (const [shift, colour, dim] of [[.9, '#000', .8], [0, ink, 1]]) {
      g.setTransform(scale, 0, 0, scale, (r + shift) * scale, (r + shift) * scale); g.strokeStyle = colour;
      [near, strong].forEach((set, k) => set.forEach((path, depth) => { g.lineWidth = k ? 1.35 : .9; g.globalAlpha = [.2, .42, .62][depth] * (k ? 1.4 : 1) * dim; g.stroke(path); }));
    }
    g.globalAlpha = 1;
  }
  function say() {
    const n = count(), unit = wrap(Math.round(at), n || 1), first = startOf(unit, total(), step());
    ball.setAttribute('aria-valuemax', String(Math.max(1, n))); ball.setAttribute('aria-valuenow', String(unit + 1));
    ball.setAttribute('aria-valuetext', n ? describe(first) : ''); ball.setAttribute('aria-disabled', String(n < 2));
  }
  function pass() {
    const n = count(), unit = circular ? wrap(Math.round(at), n) : bound(Math.round(at));
    if (unit !== here()) navigate(startOf(unit, total(), step()));
  }
  function show() { pass(); draw(); roll(at, true); }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function rest() { stop(); at = target = bound(Math.round(at)); velocity = 0; pass(); draw(); say(); host.classList.remove('is-moving'); roll(at, false); }
  function begin() { stop(); host.classList.add('is-moving'); }
  function glide(to, from = velocity) {
    stop(); target = bound(to);
    if (calm.matches || document.hidden) { at = target; rest(); return; }
    const path = motion(at, target, from), start = performance.now();
    host.classList.add('is-moving');
    const tick = now => {
      const s = path(Math.max(0, now - start)); at = circular ? s.at : give(s.at, count()); velocity = s.velocity;
      if (Math.abs(s.at - target) < .0015 && Math.abs(velocity) < .00002) { at = target; rest(); return; }
      show(); frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  const by = n => { if (count() > 1) glide((frame ? target : Math.round(at)) + n); };

  /* Finger and mouse. A press on a moving ball catches it. */
  ball.addEventListener('pointerdown', e => {
    if (drag || !e.isPrimary || e.button > 0 || count() < 2) return;
    const caught = !!frame; stop(); clearTimeout(wheel?.timer); wheel = null;
    drag = { id: e.pointerId, x: e.clientX, from: at, start: Math.round(at), moved: caught, samples: [{ x: e.clientX, t: e.timeStamp }] };
    velocity = 0; host.classList.add('is-held');
    try { ball.setPointerCapture(e.pointerId); } catch { /* The pointer has already gone. */ }
  });
  ball.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    drag.samples.push({ x: e.clientX, t: e.timeStamp }); if (drag.samples.length > 24) drag.samples.shift();
    if (!drag.moved) { if (Math.abs(dx) < SLOP) return; drag.moved = true; drag.x += Math.sign(dx) * SLOP; }
    if (!host.classList.contains('is-moving')) begin();
    const raw = drag.from - (e.clientX - drag.x) / TRAVEL; at = circular ? raw : give(raw, count());
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (drag) calm.matches ? pass() : show(); });
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, samples, start } = drag; drag = null; stop(); host.classList.remove('is-held');
    if (!moved) return;
    const v = e.type === 'pointercancel' ? 0 : -speed(samples, e.timeStamp) / TRAVEL;
    glide(land(at, v, start, count(), circular), v);
  };
  ball.addEventListener('pointerup', release); ball.addEventListener('pointercancel', release);
  ball.addEventListener('dragstart', e => e.preventDefault());
  ball.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); });

  /* A trackpad brings its own momentum, then a long quiet tail. The ball follows the first and settles on the second. */
  ball.addEventListener('wheel', e => {
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1, dx = (e.deltaX || (e.shiftKey ? e.deltaY : 0)) * unit;
    if (e.ctrlKey || drag || count() < 2 || (!wheel && Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY * unit))) return;
    e.preventDefault();
    const settle = () => { const w = wheel; if (!w || w.done) return; w.done = true; glide(land(at, 0, w.from, count(), circular), Math.sign(at - w.from) * .001); };
    if (!wheel || (wheel.done && Math.abs(dx) > Math.max(10, wheel.before * 1.6))) { clearTimeout(wheel?.timer); wheel = { from: Math.round(at), raw: at, peak: 0, before: 0, done: false }; begin(); }
    clearTimeout(wheel.timer);
    wheel.timer = setTimeout(() => { settle(); wheel = null; }, 110);
    wheel.peak = Math.max(wheel.peak, Math.abs(dx)); wheel.before = Math.abs(dx);
    if (wheel.done) return;
    wheel.raw += dx / WHEEL; at = circular ? wheel.raw : give(wheel.raw, count());
    if (!circular) wheel.raw = Math.max(-1, Math.min(count(), wheel.raw));
    if (wheel.peak > 12 && Math.abs(dx) < wheel.peak * .2) settle();
    else if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (wheel && !wheel.done) calm.matches ? pass() : show(); });
  }, { passive: false });

  /* Arrows, Home and End, and h and l as in vim. */
  ball.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || count() < 2) return;
    const move = { ArrowRight: 1, ArrowUp: 1, l: 1, ArrowLeft: -1, ArrowDown: -1, h: -1 }[e.key];
    if (move) by(move); else if (e.key === 'Home' || e.key === 'End') { const n = count(), base = circular ? Math.floor(Math.round(at) / n) * n : 0; glide(base + (e.key === 'End' ? n - 1 : 0)); } else return;
    e.preventDefault(); e.stopPropagation();
  });
  new ResizeObserver(measure).observe(canvas);
  say(); roll(at, false);
  return {
    element: ball, by, get moving() { return !!(frame || drag || wheel && !wheel.done); },
    /* The host moved on its own. The ball takes the new place without pretending that somebody rolled it. */
    sync() { if (this.moving) return; at = last = target = here(); say(); roll(at, false); }
  };
};
})(typeof window === 'undefined' ? globalThis : window);

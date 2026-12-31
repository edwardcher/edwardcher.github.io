/* The drawing of the navigator: five places, one person, a sun that crosses the day, and the strands between them. */
import { animate, beside, curve, ease, ground, mix, person } from '../strands.mjs';
import { PLACES, STRANDS } from './rules.mjs';

const WIDE = { w: 800, h: 520, me: [400, 392], size: 1.12, art: 1, sun: [400, 300, 176], at: { decision: [140, 116], design: [660, 116], idea: [104, 282], customer: [700, 282], home: [612, 446] }, text: 15 };
const TALL = { w: 380, h: 610, me: [190, 410], size: .92, art: .74, sun: [190, 312, 92], at: { decision: [76, 88], design: [304, 88], idea: [62, 262], customer: [318, 262], home: [268, 540] }, text: 14 };

/* Each vignette stands on y = 0 and is about 110 wide. */
const lines = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const ART = {
  decision: s => [s('path', { class: 'face', d: 'M-62 0C-46-12-34-34-22-44L0-78L14-56L28-46C38-32 48-12 64 0Z' }), s('path', { class: 'fine', d: `${lines(7, i => `M${-4 - i * 7} ${-66 + i * 10}C${-10 - i * 6} ${-52 + i * 8} ${-12 - i * 6} ${-40 + i * 6} ${-20 - i * 6} ${-26 + i * 4}`)}M0-78C4-60-6-52 0-40S12-22 4-10M14-56C16-44 24-36 26-22M28-46C32-34 38-24 42-10` }), s('path', { class: 'flag', d: 'M0-78V-98L16-91L0-85' })],
  design: s => [s('path', { class: 'face', d: 'M-44-4V-36L-22-46L0-36V-4L-22 6ZM0-4V-62L24-72L48-62V-4L24 6Z' }), s('path', { class: 'line', d: 'M-44-36L-22-27L0-36M-22-27V6M0-62L24-52L48-62M24-52V6' }), s('path', { class: 'fine', d: `${lines(5, i => `M${-19 + i * 4} ${-25 - i * 1.7}V${3 - i * 1.7}`)}${lines(6, i => `M${27 + i * 4} ${-50 - i * 1.7}V${3 - i * 1.7}`)}M-60 6H64M24-90V-78M-60-72A70 70 0 0 1 24-90M58-62H68M58-4H68M63-62V-4` })],
  customer: s => [s('path', { class: 'face', d: 'M-60 0C-60-24-52-32-42-33A11 12 0 1 1-32-33C-22-32-16-24-16 0ZM16 0C16-24 24-32 32-33A11 12 0 1 1 42-33C52-32 60-24 60 0Z' }), s('path', { class: 'fine', d: `${lines(6, i => `M${-54 + i * 6} ${-22 - (i % 3) * 2}C${-55 + i * 6}-14 ${-55 + i * 6}-8 ${-54 + i * 6} 0`)}${lines(6, i => `M${24 + i * 6} ${-24 - (i % 3) * 2}C${25 + i * 6}-14 ${25 + i * 6}-8 ${24 + i * 6} 0`)}M-72 0H72` }), s('path', { class: 'line', d: 'M-20-58C-8-68 8-68 20-58M-12-49C-4-55 4-55 12-49' })],
  idea: s => [s('path', { class: 'face', d: 'M0-8C-16-18-38-18-56-10V-40C-38-48-16-46 0-36C16-46 38-48 56-40V-10C38-18 16-18 0-8Z' }), s('path', { class: 'line', d: 'M0-36V-8M-60-5C-40-13-16-12 0-2C16-12 40-13 60-5' }), s('path', { class: 'fine', d: `${lines(4, i => `M-48 ${-34 + i * 6}C-34 ${-40 + i * 6}-18 ${-38 + i * 6}-7 ${-31 + i * 6}M48 ${-34 + i * 6}C34 ${-40 + i * 6} 18 ${-38 + i * 6} 7 ${-31 + i * 6}`)}` }), s('path', { class: 'leaf', d: 'M0-40C-2-56 4-66 2-80M2-62C10-64 16-70 17-78C8-78 3-72 2-62M2-70C-6-71-12-77-13-85C-4-85 1-79 2-70' })],
  home: s => [s('path', { class: 'face', d: 'M-46 0V-32H46V0ZM-62-30C-44-36-30-48-22-58H24C32-48 46-36 62-30Z' }), s('path', { class: 'pane', d: 'M-32-24H-8V-6H-32ZM10-24H34V-6H10Z' }), s('path', { class: 'line', d: 'M-20-24V-6M-32-15H-8M22-24V-6M10-15H34' }), s('path', { class: 'fine', d: `${lines(9, i => `M${-24 + i * 6}-57L${-48 + i * 12}-34`)}M-70 0H70M56 0C54-12 60-20 58-30M58-18C64-22 70-22 74-28M58-24C52-28 50-32 50-38` })],
};
export const CSS = `
.vig { stroke: var(--i-head, #f1f5f3); color: var(--second); cursor: default; } .face { fill: var(--i-ground, #000); stroke-width: 1.7; } .vig .line { stroke-width: 1.4; } .fine { stroke-width: .8; opacity: .6; } .flag { stroke: var(--second); fill: var(--second); stroke-width: 1.6; } .leaf { stroke: var(--tone); stroke-width: 1.5; } .pane { stroke-width: 1.4; fill: var(--i-ground, #000); transition: fill 1.2s; } .lit .pane { fill: var(--i-sun, var(--second)); }
.vig text { fill: var(--i-head, #f1f5f3); stroke: var(--i-ground, #000); stroke-width: 5px; paint-order: stroke; text-anchor: middle; font-weight: 640; } .vig .n { font-weight: 500; fill: var(--i-body2, #b3c0ba); } .vig[data-kind=here] .n { fill: var(--tone); } .vig[data-kind=left] .n { fill: var(--second); } .vig { opacity: .62; transition: opacity .8s; } .vig[data-kind] { opacity: 1; }
.str { stroke: var(--tone); stroke-width: 1.15; transition: stroke .9s; } .str.left { stroke: var(--second); } .arc { stroke: var(--i-quiet, #9dada5); stroke-width: 1; opacity: .45; } .disc { fill: var(--i-sun, var(--second)); } .glow { fill: var(--i-sun, var(--second)); opacity: .12; } .sky { transition: transform 1.2s cubic-bezier(.5, 0, .3, 1); }
`;
export function scene({ s, h, calm, signal }) {
  let map = null, assign = Array(STRANDS).fill('design'), now = null, state = null, end = null; const svg = s('svg', { class: 'art', role: 'img', 'aria-label': '' });
  const strands = Array.from({ length: STRANDS }, () => s('path', { class: 'str' }));

  function spine(place) {
    const [x, y] = map.me, [px, py] = map.at[place], from = [x, y - 6 * map.size], to = [px, py - (place === 'home' ? 12 : 8)], dx = to[0] - from[0], dy = to[1] - from[1], bow = (place === 'home' ? -.16 : .2) * Math.sign(dx);
    return [0, .22, .5, .78, 1].map((t, i) => [from[0] + dx * t + dy * bow * Math.sin(Math.PI * t) * (i === 3 ? .55 : 1), from[1] + dy * t - dx * bow * Math.sin(Math.PI * t) * (i === 3 ? .55 : 1)]);
  }
  function lay() {
    const seen = {}, size = {}; for (const p of assign) size[p] = (size[p] ?? 0) + 1;
    return assign.map(p => { const i = seen[p] = (seen[p] ?? -1) + 1, n = size[p], k = n === 1 ? 0 : -1 + 2 * i / (n - 1), full = Math.min(1, .12 + n / 24) * map.size; return beside(spine(p), [5, 24, 32, 22, 9].map(w => w * full), k); });
  }
  const draw = lines => { now = lines; lines.forEach((p, i) => strands[i].setAttribute('d', curve(p))); };
  /* Strands move only when they must: those that a place no longer holds go where they are missing. */
  function share(next) {
    const want = { ...next.left }; want[next.at] = (want[next.at] ?? 0) + next.here; const have = {}, free = [];
    assign.forEach((p, i) => { have[p] = (have[p] ?? 0) + 1; if (have[p] > (want[p] ?? 0)) free.push(i); });
    for (const [p, n] of Object.entries(want)) for (let k = Math.min(have[p] ?? 0, n); k < n; k++) assign[free.shift()] = p;
  }
  function label() {
    for (const [id, g] of Object.entries(map.nodes)) {
      const n = state.at === id ? state.here : state.left[id] ?? 0, kind = state.at === id ? 'here' : n ? 'left' : null; kind ? g.dataset.kind = kind : delete g.dataset.kind;
      g.querySelector('.n').textContent = n ? `${n} ${kind === 'here' ? 'here' : 'stayed'}` : ''; if (id === 'home') g.classList.toggle('lit', state.at === 'home');
    }
    strands.forEach((p, i) => p.classList.toggle('left', assign[i] !== state.at));
    svg.setAttribute('aria-label', words(state));
    const a = Math.PI * (1 - state.day); map.sky.style.transform = `translate(${map.sun[0] + Math.cos(a) * map.sun[2]}px, ${map.sun[1] - Math.sin(a) * map.sun[2]}px)`;
  }
  function build(narrow) {
    map = { ...(narrow ? TALL : WIDE), narrow }; svg.setAttribute('viewBox', `0 0 ${map.w} ${map.h}`);
    const [cx, cy, r] = map.sun, k = map.narrow ? .62 : 1; map.nodes = {}; map.sky = s('g', { class: 'sky' }, s('circle', { class: 'glow', r: 40 * k }), s('circle', { class: 'glow', r: 27 * k }), s('circle', { class: 'disc', r: 15 * k }));
    const hills = `M${cx - r * 1.5} ${cy}C${cx - r * 1.1} ${cy - 16 * k} ${cx - r * .9} ${cy - 26 * k} ${cx - r * .6} ${cy - 9 * k}S${cx - r * .1} ${cy - 22 * k} ${cx + r * .2} ${cy - 8 * k}S${cx + r * .9} ${cy - 30 * k} ${cx + r * 1.5} ${cy}`;
    const vigs = Object.entries(map.at).map(([id, [x, y]]) => map.nodes[id] = s('g', { class: 'vig', transform: `translate(${x} ${y})` }, s('g', { transform: `scale(${map.art})` }, ART[id](s)), s('text', { y: map.text + 8, 'font-size': map.text, text: PLACES[id] }), s('text', { class: 'n', y: map.text * 2 + 11, 'font-size': map.text - 1 })));
    svg.replaceChildren(s('path', { class: 'arc', d: `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}` }), map.sky, s('path', { class: 'arc hills', d: hills, fill: 'var(--i-ground, #000)' }), s('path', { class: 'ground', d: ground(map.me[0], map.me[1] + 14, narrow ? 82 : 128) }), s('g', {}, strands), ...vigs, person(s, map.me[0], map.me[1], map.size));
  }
  const words = v => { const rest = Object.entries(v.left).filter(([, n]) => n); return `${v.here} of ${STRANDS} strands are with ${PLACES[v.at].toLowerCase()}.${rest.length ? ` Elsewhere: ${rest.map(([p, n]) => `${n} with ${PLACES[p].toLowerCase()}`).join(', ')}.` : ''}`; };
  function set(next, { still = false } = {}) {
    end?.(); state = next; share(next); label(); const from = now, to = lay(); if (!from || still) return draw(to);
    end = animate(t => { const u = ease(t); draw(from.map((p, i) => mix(p, to[i], u))); }, { ms: 1100, calm: calm(), signal });
  }
  const watch = new ResizeObserver(([e]) => { const narrow = e.contentRect.width < 560; if (e.contentRect.width && narrow !== map.narrow) setTimeout(() => { end?.(); end = null; build(narrow); if (state) { label(); draw(lay()); } }); });
  build(false); watch.observe(svg); signal.addEventListener('abort', () => watch.disconnect());
  return { svg, set, words };
}

/* The drawing: one piece of work in the middle, and five lamps around it. A lamp lights its own part and leaves the rest in the dark. */
import { animate, ease } from '../strands.mjs';
import { BONDS, GROUP, SIDES } from './rules.mjs';

const WIDE = {
  w: 820, h: 590, step: 80, size: 1, label: 14.5, agent: [118, 372], gate: [218, 372],
  group: [476, 356, 218, 48], brief: [476, 186, 204, 34], copy: [476, 496, 200, 38],
  at: { identity: [112, 526], authority: [152, 134], intent: [476, 40], behaviour: [724, 160], control: [720, 536] },
};
const TALL = {
  w: 380, h: 708, step: 66, size: .84, label: 13, agent: [68, 576], gate: [150, 576],
  group: [190, 318, 172, 40], brief: [190, 176, 164, 28], copy: [190, 446, 160, 31],
  at: { identity: [68, 678], authority: [72, 494], intent: [190, 30], behaviour: [292, 92], control: [300, 536] },
};
const n = v => Math.round(v * 10) / 10;
export const GLYPH = {
  identity: 'M10 3.2A3.6 3.6 0 1 1 9.9 3.2ZM3.4 17C3.8 12.8 6.4 11.4 10 11.4S16.2 12.8 16.6 17',
  authority: 'M3.5 17V9.5A6.5 6.5 0 0 1 16.5 9.5V17M7.5 17V10A2.5 2.5 0 0 1 12.5 10V17',
  intent: 'M10 2.8A7.2 7.2 0 1 1 9.9 2.8ZM10 7.2A2.8 2.8 0 1 1 9.9 7.2Z',
  behaviour: 'M2.4 10C5 5.6 7.6 4.4 10 4.4S15 5.6 17.6 10C15 14.4 12.4 15.6 10 15.6S5 14.4 2.4 10ZM10 7.6A2.4 2.4 0 1 1 9.9 7.6Z',
  control: 'M5.2 7.2H12A4.4 4.4 0 0 1 12 16H7M8.4 3.6L4.8 7.2L8.4 10.8',
};
export const CSS = `
.world { position: relative; margin: 0 0 4px; } .world .art { display: block; width: 100%; height: auto; overflow: visible; fill: none; stroke-linecap: round; stroke-linejoin: round; }
.ring { stroke: var(--i-edge, #55665e); stroke-width: 1.2; stroke-dasharray: 1 7; } .bond { stroke: var(--tone); stroke-width: 2; opacity: 0; transition: opacity .5s; } .bond[data-on] { opacity: .85; }
.beam { opacity: 0; transition: opacity .55s; } .beam[data-on] { opacity: 1; } .beam stop { stop-color: var(--lamp); } .lamp-intent { --lamp: var(--second); } .beam, .lamp { --lamp: var(--tone); } .beam.lamp-intent { --lamp: var(--second); }
.part { transition: opacity .55s; } .world[data-lit] .part { opacity: .42; } .world[data-lit] .part[data-on] { opacity: 1; }
.slab { fill: var(--i-panel, #0c1411); stroke: var(--i-head, #f1f5f3); stroke-width: 1.5; } .edge { fill: var(--i-ground, #000); stroke: var(--i-head, #f1f5f3); stroke-width: 1.5; } .rim { stroke: var(--i-quiet, #9dada5); stroke-width: .8; opacity: .55; }
.brief { fill: var(--second); fill-opacity: .07; stroke: var(--second); stroke-width: 1.4; } .slot { stroke: var(--second); stroke-width: 1.8; fill: none; } .slot.gone { stroke-width: 1.5; stroke-dasharray: 2.5 4; opacity: .85; } .slot.open { stroke: var(--i-bad, #ff9f8f); stroke-dasharray: none; } .q { fill: var(--i-bad, #ff9f8f); font: 700 14px ui-monospace, Menlo, monospace; text-anchor: middle; }
.plumb { stroke: var(--second); stroke-width: .9; opacity: .45; stroke-dasharray: 1.5 4.5; transition: opacity .4s; } .plumb.bad { stroke: var(--i-bad, #ff9f8f); stroke-width: 1.8; opacity: 1; stroke-dasharray: none; }
.copy { fill: none; stroke: var(--i-quiet, #9dada5); stroke-width: 1.3; stroke-dasharray: 5 5; } .copy[data-live] { fill: var(--i-panel, #0c1411); stroke: var(--tone); }
.who .solid { fill: var(--body); stroke: var(--i-head, #f1f5f3); stroke-width: 1.5; transition: opacity .6s, transform .6s cubic-bezier(.4, 0, .2, 1); } .who .shade { stroke: var(--i-head, #f1f5f3); stroke-width: .8; opacity: .4; transition: opacity .6s; } .who .hollow { stroke: var(--i-quiet, #9dada5); stroke-width: 1.2; stroke-dasharray: 2.5 3.5; opacity: 0; transition: opacity .5s; }
.who { --body: var(--figure); } .who.out .solid { opacity: 0; transform: translateY(-16px); } .who.out .shade { opacity: 0; } .who.out .hollow { opacity: 1; } .who.bad .solid { stroke: var(--i-bad, #ff9f8f); stroke-width: 2.4; } .who.bad .hollow { stroke: var(--i-bad, #ff9f8f); stroke-width: 2.2; } .drafts { transition: opacity .5s; } .drafts[data-off] { opacity: 0; }
.tag { fill: var(--i-body, #d5ddd9); font-weight: 600; text-anchor: middle; stroke: var(--i-ground, #000); stroke-width: 4px; paint-order: stroke; } .tag.bad { fill: var(--i-bad, #ff9f8f); } .word { fill: var(--i-body2, #b3c0ba); stroke: var(--i-ground, #000); stroke-width: 4px; paint-order: stroke; }
.path { stroke: var(--i-quiet, #9dada5); stroke-width: 1.2; stroke-dasharray: 2 6; } .agent { fill: var(--i-panel, #0c1411); stroke: var(--tone); stroke-width: 1.8; } .prompt { stroke: var(--tone); stroke-width: 2.4; } .arch { fill: var(--i-panel, #0c1411); stroke: var(--i-head, #f1f5f3); stroke-width: 1.6; } .call { fill: var(--tone); opacity: 0; }
.back { stroke: var(--i-quiet, #9dada5); stroke-width: 1.6; } .barred .back { stroke: var(--i-bad, #ff9f8f); } .bar { stroke: var(--i-bad, #ff9f8f); stroke-width: 2.6; opacity: 0; } .barred .bar { opacity: 1; }
.lamps { list-style: none; margin: 0; padding: 0; } .lamps button { position: absolute; transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 6px 15px 6px 11px; border: 1.5px solid var(--i-edge, #55665e); border-radius: 999px; background: var(--i-ground, #000); color: var(--i-head, #f1f5f3); font-size: 15.5px; font-weight: 640; line-height: 1.2; white-space: nowrap; transition: border-color .3s, box-shadow .3s; }
.lamps button svg { width: 20px; height: 20px; fill: none; stroke: var(--lamp); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; flex: none; } .lamps .lamp-intent { --lamp: var(--second); } .lamps button:hover, .lamps button[data-near] { border-color: var(--lamp); } .lamps button[aria-pressed=true] { border-color: var(--lamp); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lamp) 26%, transparent); }
.lamps button[data-state]::after { content: ''; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--i-good, #8fe0b3); background: var(--i-good, #8fe0b3); flex: none; } .lamps button[data-state=no]::after { background: none; border-color: var(--i-bad, #ff9f8f); }
@container (max-width: 559px) { .lamps button { font-size: 14.5px; padding: 5px 12px 5px 9px; gap: 6px; } .lamps button svg { width: 18px; height: 18px; } }
`;

export function scene({ s, h, calm, signal, choose }) {
  let map, parts, state = { side: null, real: GROUP.map(() => true), draft: null, found: [], missed: [] }, stop = null;
  const svg = s('svg', { class: 'art', 'aria-hidden': 'true' }), buttons = {};
  const lamps = h('ul', { class: 'lamps' }, Object.entries(SIDES).map(([id, side]) => h('li', {}, buttons[id] = h('button', { type: 'button', class: `lamp lamp-${id}`, 'aria-pressed': 'false', onclick: () => choose(id) }, s('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, s('path', { d: GLYPH[id] })), side.name))));
  const box = h('div', { class: 'world' }, svg, lamps);

  const spot = ([cx, cy, , ry], i) => { const k = i - 2; return [cx + k * map.step, cy + ry * .34 * (1 - (k / 2) ** 2) - ry * .1]; };
  const disc = ([x, y, rx, ry], c, depth) => [depth && s('path', { class: 'edge', d: `M${x - rx} ${y}V${y + depth}A${rx} ${ry} 0 0 0 ${x + rx} ${y + depth}V${y}` }), s('ellipse', { class: c, cx: x, cy: y, rx, ry }), s('ellipse', { class: 'rim', cx: x, cy: y, rx: rx - 9, ry: ry - 6 })];
  /* A figure stands on y = 0 and is 66 tall. */
  const FIGURE = 'M-15 0V-22C-15-35-9-41-5-43A11 11 0 1 1 5-43C9-41 15-35 15-22V0A15 4.6 0 0 1-15 0Z';
  function figures(where, size, named) {
    return GROUP.map((m, i) => {
      const [x, y] = spot(where, i);
      const [cx, cy, rx, ry] = where, below = cy + ry * Math.sqrt(1 - ((x - cx) / rx) ** 2) + 32 - y;
      const label = named && s('text', { class: 'tag', y: n(below + (map === TALL && i % 2 ? 14 : 0)), 'font-size': map.label, text: m.role });
      return s('g', { class: 'who', transform: `translate(${n(x)} ${n(y)})` }, s('g', { transform: `scale(${size})` }, s('path', { class: 'hollow', d: FIGURE }), s('path', { class: 'solid', d: FIGURE }), s('path', { class: 'shade', d: 'M7-1V-24M10.5-2V-22M3.5-.5V-25' })), label);
    });
  }
  /* The light: from the lamp to both ends of what it falls on. */
  function beam(id, [x, y, rx, ry]) {
    const [lx, ly] = map.at[id], a = Math.atan2(y - ly, (x - lx) * ry / rx), px = -Math.sin(a) * rx, py = Math.cos(a) * ry, key = `light-${id}`;
    return s('g', { class: `beam lamp-${id}`, 'data-id': id }, s('defs', {}, s('linearGradient', { id: key, gradientUnits: 'userSpaceOnUse', x1: lx, y1: ly, x2: x, y2: y }, s('stop', { offset: '0', 'stop-opacity': '.34' }), s('stop', { offset: '1', 'stop-opacity': '.1' }))),
      s('path', { fill: `url(#${key})`, d: `M${n(lx + px * .04)} ${n(ly + py * .04)}L${n(x + px)} ${n(y + py)}L${n(x - px)} ${n(y - py)}L${n(lx - px * .04)} ${n(ly - py * .04)}Z` }), s('ellipse', { cx: x, cy: y, rx, ry, fill: `url(#${key})` }));
  }
  function build(narrow) {
    map = narrow ? TALL : WIDE; svg.setAttribute('viewBox', `0 0 ${map.w} ${map.h}`);
    const { agent: [ax, ay], gate: [gx, gy], group, brief, copy, at, size } = map, order = Object.keys(SIDES), mid = [map.w / 2, map.h / 2];
    for (const [id, [x, y]] of Object.entries(at)) buttons[id].style.cssText = `left:${x / map.w * 100}%;top:${y / map.h * 100}%`;
    const tall = { 'identity authority': 'M68 678C6 630 6 540 72 494', 'authority intent': 'M72 494C-34 400-34 70 190 30', 'behaviour control': 'M292 92C418 190 418 440 300 536' };
    const arc = (a, b) => { if (narrow && tall[`${a} ${b}`]) return tall[`${a} ${b}`]; const [x1, y1] = at[a], [x2, y2] = at[b], mx = (x1 + x2) / 2, my = (y1 + y2) / 2, k = narrow ? .12 : .5; return `M${x1} ${y1}Q${n(mx + (mx - mid[0]) * k)} ${n(my + (my - mid[1]) * k)} ${x2} ${y2}`; };
    const way = narrow ? `M${ax + 26} ${ay}H${gx}C${gx + 60} ${gy} 190 ${copy[1] + 90} 190 ${group[1] + group[3]}` : `M${ax + 30} ${ay}H${group[0] - group[2]}`;
    const real = figures(group, size, true), drafts = figures(copy, size * .74, false), plumbs = GROUP.map((m, i) => { const [x, y] = spot(brief, i), [, y2] = spot(group, i); return s('path', { class: 'plumb', d: `M${x} ${n(y + 9)}V${n(y2 - 70 * size)}` }); });
    const slots = GROUP.map((m, i) => { const [x, y] = spot(brief, i); return s('g', { transform: `translate(${n(x)} ${n(y)})` }, s('ellipse', { class: `slot${m.stays ? '' : ' gone'}`, rx: 19 * size, ry: 7.5 * size }), s('text', { class: 'q', y: 5, text: '' })); });
    const [rx, ry] = [copy[0] + copy[2], copy[1]], back = `M${rx - 6} ${ry + 6}C${rx + (narrow ? 26 : 50)} ${ry - 8} ${rx + (narrow ? 26 : 56)} ${group[1] + 40} ${group[0] + group[2] - 4} ${group[1] + 26}`;
    parts = {
      real, drafts, plumbs, slots, way: s('path', { class: 'path', d: way }), calls: Array.from({ length: 4 }, () => s('circle', { class: 'call', r: 4.5 })),
      bonds: BONDS.map(b => s('path', { class: 'bond', d: arc(...b.between) })), copy: s('ellipse', { class: 'copy', cx: copy[0], cy: copy[1], rx: copy[2], ry: copy[3] }),
      beams: [beam('identity', [ax, ay + 4, 46, 40]), beam('authority', [gx, gy - 20, 42, 52]), beam('intent', brief), beam('behaviour', [group[0], group[1] - 14, group[2], group[3] + 18]), beam('control', [copy[0], copy[1], copy[2] + 14, copy[3] + 10])],
    };
    parts.draftBox = s('g', { class: 'drafts' }, drafts); const [bx, by] = [rx + (narrow ? 10 : 34), (ry + group[1]) / 2 + 16];
    parts.control = s('g', { class: 'part', 'data-part': 'control' }, parts.copy, s('path', { class: 'back', d: back }), s('path', { class: 'back', d: `M${group[0] + group[2] + 9} ${group[1] + 26}L${group[0] + group[2] - 4} ${group[1] + 26}L${group[0] + group[2] + 2} ${group[1] + 38}` }), s('path', { class: 'bar', d: `M${bx - 9} ${by - 9}L${bx + 9} ${by + 9}M${bx + 9} ${by - 9}L${bx - 9} ${by + 9}` }), parts.draftBox);
    svg.replaceChildren(s('path', { class: 'ring', d: order.map((id, i) => arc(id, order[(i + 1) % 5])).join('') }), ...parts.bonds, ...parts.beams,
      s('g', { class: 'part', 'data-part': 'authority' }, parts.way), parts.control,
      s('g', { class: 'part', 'data-part': 'identity' }, s('path', { class: 'agent', d: `M${ax} ${ay - 32}L${ax + 28} ${ay - 16}V${ay + 16}L${ax} ${ay + 32}L${ax - 28} ${ay + 16}V${ay - 16}Z` }), s('path', { class: 'prompt', d: `M${ax - 11} ${ay - 8}L${ax - 2} ${ay}L${ax - 11} ${ay + 8}M${ax + 2} ${ay + 8}H${ax + 12}` })),
      s('g', { class: 'part', 'data-part': 'authority' }, s('path', { class: 'arch', d: `M${gx - 24} ${gy + 26}V${gy - 28}A24 24 0 0 1 ${gx + 24} ${gy - 28}V${gy + 26}H${gx + 14}V${gy - 26}A14 14 0 0 0 ${gx - 14} ${gy - 26}V${gy + 26}Z` })),
      s('g', { class: 'part', 'data-part': 'behaviour' }, disc(group, 'slab', 14), real),
      s('g', { class: 'part', 'data-part': 'intent' }, plumbs, disc(brief, 'brief', 0), slots), parts.calls);
    paint();
  }
  function paint() {
    const { side, real, draft, found = [], missed = [], gap, blocked, states } = state, bad = new Set([...found, ...missed]), shown = draft ?? real;
    side ? box.dataset.lit = side : delete box.dataset.lit;
    const on = (node, yes) => yes ? node.dataset.on = '' : delete node.dataset.on;
    svg.querySelectorAll('.part').forEach(p => on(p, p.dataset.part === side)); parts.beams.forEach(b => on(b, b.dataset.id === side)); parts.bonds.forEach((b, i) => on(b, BONDS[i].between.includes(side)));
    // A check is about two things: what was agreed and what is there. Both stay in the light.
    if (side === 'behaviour') svg.querySelectorAll('[data-part=intent]').forEach(p => on(p, true)); if (side === 'behaviour' && draft) on(parts.control, true);
    if (side === 'intent' && bad.size) svg.querySelectorAll('[data-part=behaviour]').forEach(p => on(p, true)); if (side === 'authority' && draft) on(parts.control, true); if (side === 'authority' && !draft && states) svg.querySelectorAll('[data-part=behaviour]').forEach(p => on(p, true));
    for (const [id, b] of Object.entries(buttons)) { b.setAttribute('aria-pressed', String(id === side)); BONDS.some(x => x.between.includes(side) && x.between.includes(id) && id !== side) ? b.dataset.near = '' : delete b.dataset.near; states?.[id] ? b.dataset.state = states[id] : delete b.dataset.state; }
    parts.real.forEach((g, i) => { g.classList.toggle('out', !real[i]); g.classList.toggle('bad', !draft && bad.has(i)); g.querySelector('.tag').classList.toggle('bad', !draft && bad.has(i)); });
    parts.drafts.forEach((g, i) => { g.classList.toggle('out', !shown[i]); g.classList.toggle('bad', !!draft && bad.has(i)); });
    draft ? delete parts.draftBox.dataset.off : parts.draftBox.dataset.off = ''; draft ? parts.copy.dataset.live = '' : delete parts.copy.dataset.live;
    parts.plumbs.forEach((p, i) => p.classList.toggle('bad', bad.has(i)));
    parts.slots.forEach((g, i) => { const open = gap && GROUP[i].stays; g.firstChild.classList.toggle('open', !!open); g.lastChild.textContent = open ? '?' : ''; });
    parts.control.classList.toggle('barred', !!blocked);
  }
  /* Permitted calls, as they pass the gate. */
  function send(calls) {
    const way = parts.way, long = way.getTotalLength(); parts.calls.forEach(c => c.style.opacity = 0);
    stop = animate(t => parts.calls.forEach((c, i) => { const u = Math.min(1, Math.max(0, t * 1.6 - i * .15)); if (i >= calls.length || u === 0 || u === 1) return void (c.style.opacity = 0); const p = way.getPointAtLength(long * ease(u)); c.setAttribute('cx', n(p.x)); c.setAttribute('cy', n(p.y)); c.style.opacity = 1; }), { ms: 1100, calm: calm(), signal });
  }
  function set(next) { stop?.(); stop = null; state = { ...next }; if (next.calls && !calm()) { const held = { ...next, real: next.from.real, draft: next.from.draft }; state = held; paint(); send(next.calls); const mine = state; setTimeout(() => { if (state === mine && !signal.aborted) { state = { ...next }; paint(); } }, 650); } else paint(); }
  build(false);
  const watch = new ResizeObserver(([e]) => { const narrow = e.contentRect.width < 560; if (e.contentRect.width && narrow !== (map === TALL)) setTimeout(() => build(narrow)); });
  watch.observe(box); signal.addEventListener('abort', () => watch.disconnect());
  return { box, set, buttons };
}

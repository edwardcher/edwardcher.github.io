/* Passkeys in a post-quantum world: the years when an organisation accepts both the old and the new. */
import { drag } from '../instrument.mjs?v=8';
import { START, YEARS, assess, groups, movedBy } from './rules.mjs';

const W = 700, H = 300, span = YEARS[1] - YEARS[0];
const X = year => (year - YEARS[0]) / span * W, n = v => Math.round(v).toLocaleString('en-GB');
const quarter = y => `${['January', 'April', 'July', 'October'][Math.round((y - Math.floor(y)) * 4)]} ${Math.floor(y)}`;

export default {
  id: 'overlap', version: '1.3.0', label: 'MODEL_ / The day the old key stops working', method: 'simulation',
  question: 'When would you stop accepting the old credentials?',
  lead: 'Drag the line to choose the day.',
  scenario: { ...START },
  assumptions: [
    'Devices are replaced evenly over the cycle, starting in 2027.',
    'A device replaced before you buy compatible ones is replaced by another old one, and stays for a whole cycle.',
    'Upgrades in place take a year, once applications accept the new algorithm.',
    'Your planning date is a date you choose to plan against. It does not forecast a quantum computer.',
    'Devices whose capability is unknown are counted apart. Unknown does not mean incompatible.',
  ],
  limits: [
    'It does not say when, or whether, today’s signatures will be forged.',
    'It covers sign-in credentials. Transport, firmware, attestation and certificates need their own plans.',
    'It does not know your devices. Replace every number with your inventory and your suppliers’ answers.',
  ],
  roles: { tone: '#6fd0dc', 'new-wash': '#0b2b31', amber: '#e0a25c', 'old-wash': '#3a2814', stone: '#8f8676', stop: '#ff6f5e', frame: '#2b4a50', line: '#24343a', wire: '#45606a', head: '#fff #f1f5f3 #e6ebe8', on: '#0a1214', warn: '#ffd9a0', 'warn-wash': '#2a1d08', body2: '#c3d0d2 #b3c0c2', quiet: '#93a5a9', bad: '#ff9686', good: '#8fe0c0' },
  css: `
:host { --tone: #6fd0dc; }
.sea { position: relative; touch-action: pan-y; cursor: ew-resize; user-select: none; -webkit-user-select: none; } .sea svg { display: block; width: 100%; height: clamp(230px, 44cqi, 320px); }
.old { fill: #3a2814; stroke: #e0a25c; } .new { fill: #0b2b31; stroke: #6fd0dc; } .hatch { fill: url(#unknown); stroke: #8f8676; } .cut { fill: #ff6f5e; } .double { fill: url(#double); } .late { fill: #ff6f5e; opacity: .14; } .sea path { stroke-width: 1.5; vector-effect: non-scaling-stroke; } .cut, .double { stroke: none; } .sea { border: 1px solid #2b4a50; }
.line { position: absolute; inset-block: 0; width: 0; border-left: 3px solid #fff; pointer-events: none; } .line::after { content: ''; position: absolute; top: 50%; left: -15.5px; width: 28px; height: 28px; margin-top: -14px; border-radius: 50%; background: #fff; } .line.plan { border-left: 2px dashed #ffd9a0; } .line.plan::after { display: none; }
.line::before { content: attr(data-says); position: absolute; top: 0; left: 0; padding: 4px 8px; background: #fff; color: #0a1214; font: 600 12.5px/1.25 'Avenir Next', system-ui, sans-serif; white-space: nowrap; } .line[data-side=left]::before { left: auto; right: 0; } .line.plan::before { top: auto; bottom: 0; background: #2a1d08; color: #ffd9a0; } .years { display: flex; justify-content: space-between; font-size: 13px; color: #93a5a9; padding-top: 6px; } .key { display: flex; flex-wrap: wrap; gap: 4px 18px; margin: 10px 0 0; padding: 0; list-style: none; font-size: 14px; color: #c3d0d2; } .key li::before { content: ''; display: inline-block; width: 13px; height: 13px; margin-right: 7px; vertical-align: -1px; background: var(--c); box-shadow: inset 0 0 0 1px var(--e, transparent); }
.verdict { font-size: clamp(1.15rem, 3.6cqi, 1.35rem); line-height: 1.42; color: #f1f5f3; margin: 18px 0 8px; min-height: 5.6em; } .verdict b { font-weight: 680; } .verdict b.bad { color: #ff9686; } .verdict b.good { color: #8fe0c0; } .hint { color: #b3c0c2; min-height: 3.2em; }
.dials { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); gap: 4px 28px; } .dials label { display: grid; grid-template-columns: 1fr auto; gap: 0 12px; font-size: 15px; line-height: 1.35; padding-top: 10px; } .dials output { font-weight: 640; color: #f1f5f3; font-variant-numeric: tabular-nums; } .dials input[type=range] { grid-column: 1 / -1; }
input[type=range] { appearance: none; -webkit-appearance: none; width: 100%; height: 40px; margin: 0; background: none; } input[type=range]::-webkit-slider-runnable-track { height: 2px; background: #45606a; } input[type=range]::-moz-range-track { height: 2px; background: #45606a; } input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -11px; border-radius: 50%; background: var(--tone); } input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: var(--tone); }
.first { grid-template-columns: 1fr; margin-top: 10px; } .more { border-top: 1px solid #24343a; margin-top: 14px; } .more > summary { cursor: pointer; padding: 13px 0; color: #e6ebe8; font-weight: 600; }
.key li[hidden] { display: none; } .tidy { display: flex; gap: 12px; align-items: center; min-height: var(--tap); margin-top: 6px; font-size: 15px; cursor: pointer; } .tidy input { width: 18px; height: 18px; margin: 0; accent-color: var(--tone); flex: none; }`,

  view({ stage, h, s, scenario, publish, say, signal }) {
    const now = { ...scenario };
    let timer = 0, touched = false;
    const areas = Object.fromEntries(['new', 'old', 'double', 'hatch', 'cut'].map(c => [c, s('path', { class: c })])), late = s('rect', { class: 'late', y: 0, height: H });
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      s('defs', {}, s('pattern', { id: 'unknown', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, s('rect', { width: 7, height: 7, style: 'fill:var(--i-plan, #14130f)' }), s('rect', { width: 1.5, height: 7, style: 'fill:var(--i-stone, #8f8676)' })), s('pattern', { id: 'double', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-45)' }, s('rect', { width: 2.5, height: 9, style: 'fill:var(--i-amber, #e0a25c)' }))),
      areas.new, areas.old, areas.double, areas.hatch, areas.cut, late);
    const spare = h('li', { style: '--c:repeating-linear-gradient(45deg,var(--i-amber, #e0a25c) 0 2px,var(--i-new-wash, #0b2b31) 2px 6px)', text: 'Has moved, and the old one still works' });
    const line = h('div', { class: 'line' }), plan = h('div', { class: 'line plan' });
    const sea = h('div', { class: 'sea' }, svg, plan, line);
    const verdict = h('p', { class: 'verdict' }), hint = h('p', { class: 'hint' });
    const dials = {};
    const dial = (key, name, min, max, step, show) => {
      const out = h('output', {}), input = h('input', { type: 'range', min, max, step, value: now[key], 'aria-label': name, oninput: e => { now[key] = +e.target.value; touched = true; draw(); } });
      dials[key] = () => { input.value = now[key]; out.textContent = show(now[key]); input.setAttribute('aria-valuetext', show(now[key])); };
      return h('label', {}, h('span', { text: name }), out, input);
    };
    const year = y => Number.isInteger(y) ? String(y) : quarter(y), pc = v => `${v}%`;
    const first = h('div', { class: 'dials first' }, dial('withdraw', 'Stop accepting the old credentials', ...YEARS, .25, year));
    const set = h('div', { class: 'dials' }, dial('planning', 'Your planning date for forged signatures', 2028, YEARS[1], 1, year),
      dial('buy', 'Start buying compatible devices', 2027, 2036, 1, year), dial('services', 'Applications accept the new algorithm', 2027, 2036, 1, year),
      dial('cycle', 'A device is kept for', 2, 8, 1, v => `${v} years`), dial('upgradable', 'Devices that can be upgraded', 0, 100, 5, pc), dial('unknown', 'Devices nobody is sure about', 0, 60, 5, pc));
    const tidy = h('label', { class: 'tidy' }, h('input', { type: 'checkbox', checked: now.tidy, onchange: e => { now.tidy = e.target.checked; touched = true; draw(); } }), 'Withdraw each person’s old credential as soon as they have moved');
    stage.append(sea, h('div', { class: 'years', 'aria-hidden': 'true' }, [2027, 2030, 2033, 2036, 2039, 2042].map(y => h('span', { text: y }))),
      h('ul', { class: 'key' }, h('li', { style: '--c:var(--i-new-wash, #0b2b31);--e:var(--i-tone, #6fd0dc)', text: 'Moved to the new one' }), h('li', { style: '--c:var(--i-old-wash, #3a2814);--e:var(--i-amber, #e0a25c)', text: 'Only has the old one' }), spare, h('li', { style: '--c:repeating-linear-gradient(135deg,var(--i-stone, #8f8676) 0 1.5px,var(--i-plan, #14130f) 1.5px 5px)', text: 'Nobody is sure' }), h('li', { style: '--c:var(--i-stop, #ff6f5e)', text: 'Cannot sign in' })),
      first, tidy, verdict, hint, h('details', { class: 'more' }, h('summary', { text: 'Use your own dates and devices' }), set));
    drag(sea, x => { now.withdraw = Math.round((YEARS[0] + x * span) * 4) / 4; touched = true; draw(); }, signal);

    // Share of people, drawn from the bottom up: moved, still old, nobody is sure.
    function band(from, to, low, high) {
      const top = [], bottom = [];
      for (let t = from; t <= to + 1e-9; t += .125) { top.push(`${X(t).toFixed(1)} ${(H - high(t) * H).toFixed(1)}`); bottom.unshift(`${X(t).toFixed(1)} ${(H - low(t) * H).toFixed(1)}`); }
      return top.length > 1 ? `M${top.join('L')}L${bottom.join('L')}Z` : '';
    }
    function draw() {
      if (now.unknown > 100 - now.upgradable) now.unknown = 100 - now.upgradable;
      Object.values(dials).forEach(f => f());
      const g = groups(now), r = assess(now), cache = new Map();
      const moved = t => { if (!cache.has(t)) { const m = movedBy(t, now); cache.set(t, (m.upgraded + m.replaced) / now.people); } return cache.get(t); };
      const known = 1 - g.unknown / now.people, w = now.withdraw;
      areas.new.setAttribute('d', band(...YEARS, () => 0, moved)); areas.old.setAttribute('d', band(YEARS[0], w, moved, () => known));
      areas.double.setAttribute('d', now.tidy ? '' : band(YEARS[0], w, () => 0, moved)); areas.hatch.setAttribute('d', band(...YEARS, () => known, () => 1)); areas.cut.setAttribute('d', band(w, YEARS[1], moved, () => known));
      late.setAttribute('x', X(now.planning)); late.setAttribute('width', Math.max(0, X(w) - X(now.planning)));
      line.style.left = `${X(w) / W * 100}%`; plan.style.left = `${X(now.planning) / W * 100}%`; line.dataset.says = `Stop, ${quarter(w)}`; plan.dataset.says = `Plan, ${now.planning}`; line.dataset.side = X(w) > W * .6 ? 'left' : 'right'; plan.dataset.side = X(now.planning) > W * .75 ? 'left' : 'right';
      const bad = t => h('b', { class: 'bad', text: t }), good = t => h('b', { class: 'good', text: t }), parts = [`Withdraw in ${quarter(w)} and `];
      parts.push(r.stranded ? bad(`${n(r.stranded)} people cannot sign in`) : good('everyone with a known device has moved'), r.stranded ? ', unless you buy them a new device first' : '', r.unknown ? `. For ${n(r.unknown)} more, nobody can tell you yet. ` : '. ');
      parts.push(r.yearsLate ? bad(now.tidy ? 'Old keys that are still accepted stay open to forgery' : `An old key still opens all ${n(now.people)} accounts`) : good('No old key is accepted after your planning date'), r.yearsLate ? ` for ${r.yearsLate} ${r.yearsLate === 1 ? 'year' : 'years'} past your planning date.` : '.');
      const idle = r.moved && !now.tidy ? ` By then ${n(r.moved)} people have moved, and every one of their old credentials still works.` : ''; spare.hidden = now.tidy;
      verdict.replaceChildren(...parts);
      const tail = now.buy > YEARS[0] ? `Old devices bought before ${now.buy} stay in use for ${now.cycle} years, so the last known person moves around ${Math.ceil(r.lastKnownMove)}.` : `The last known person moves around ${Math.ceil(r.lastKnownMove)}.`;
      const tips = r.lastKnownMove > now.planning ? `${tail} That is after your planning date. No withdrawal date solves this. Buying compatible devices sooner does.` : r.stranded && Math.ceil(r.lastKnownMove) < now.planning ? `${tail} Between then and ${now.planning} there is room to withdraw without locking anybody out.` : tail;
      hint.textContent = tips + idle;
      clearTimeout(timer);
      if (touched) timer = setTimeout(() => { const text = `${verdict.textContent} ${tips}${idle}`; say(text); publish({ inputs: { ...now }, observations: [{ ...groups(now), ...r }], interpretation: text }); }, 350);
    }
    signal.addEventListener('abort', () => clearTimeout(timer));
    draw();
  },
};

/* The Cost of Doing Nothing: what each answer does to the money over three years, and how long the old route stays open. */
import { HORIZON, OPTIONS, START, course, decide, turningPoint } from './rules.mjs';

const INK = { act: 'var(--i-coral, #ff8562)', phase: 'var(--i-amber, #f2c14e)', prepare: 'var(--i-leaf, #8fd08a)', defer: 'var(--i-sky, #7fbde6)', retain: 'var(--i-stone, #bdb5a6)' }, NONE = 'var(--i-line, #2a261e)';
// A canvas cannot read a colour by name, so it is told what the name means here and now.
const paint = (colour, at) => { const [, name, plain] = /^var\((--[\w-]+), (#\w+)\)$/.exec(colour); return getComputedStyle(at).getPropertyValue(name).trim() || plain; };
const MAX = { annual: 240000, extra: 300000 };
const money = v => `${v < 0 ? '−' : ''}S$${Math.abs(Math.round(v)).toLocaleString('en-GB')}`;
const name = id => OPTIONS.find(o => o.id === id);

export default {
  id: 'crossover', version: '1.3.0', label: 'MODEL_ / Where the answer changes', method: 'simulation',
  question: 'Act, phase, prepare, defer or retain: where does your case fall?',
  lead: 'Change the two figures that decide it. The colour under each slider is the option that comes out best there.',
  scenario: { ...START },
  assumptions: [
    'Every option is compared over the same 36 months. The full investment counts, whenever it is made.',
    'Savings begin when the rollout ends, and only for costs that really stop.',
    'Preparing means working on the obstacle, which halves the wait.',
    'Phasing starts with the part that has no obstacle. Running two phases adds 15% to the investment.',
    'Retaining is the baseline of zero. That does not mean it is free.',
  ],
  limits: [
    'It leaves out discounting, financing, tax, incident losses and anything after month 36.',
    'It puts no price on exposure. The months are shown beside the money so that somebody has to weigh them.',
    'The figures are illustrative. Use dated ledger entries, contracts and ticket volumes of your own.',
  ],
  roles: { plan: '#080704', grid: '#f0b8580a', frame: '#4a4130', line: '#2e291d #34302a', wire: '#7d7159 #5e5646', head: '#f1f5f3 #fff #e6ebe8', body2: '#bdb7aa', quiet: '#b3a88f #a8a192 #857e72' },
  css: `
:host { --tone: #f0b858; }
.course { border: 1px solid #4a4130; border-radius: 4px; background-color: #080704; background-image: linear-gradient(#f0b8580a 1px, transparent 1px); background-size: 100% 24px; padding: 8px 0 0; } .course svg { display: block; width: 100%; }
.course path { fill: none; stroke-width: 1.75; stroke-linejoin: round; opacity: .8; } .course .best { stroke-width: 3.5; opacity: 1; } .course .open { stroke-dasharray: 3 5; } .course .axis { stroke: #7d7159; stroke-width: 1; opacity: 1; } .course text { font: 12px ui-monospace, Menlo, monospace; fill: #b3a88f; } .course .month { stroke: #2e291d; stroke-width: 1; opacity: 1; } .course text.end { font: 500 13px 'Avenir Next', system-ui, sans-serif; } .course text.end.best { font-weight: 700; } .course circle { stroke: #080704; stroke-width: 2; }
.legend { margin: 0; padding: 8px 14px 10px; border-top: 1px solid #2e291d; font-size: 14px; line-height: 1.4; color: #b3a88f; }
.verdict { font-size: clamp(1.2rem, 3.8cqi, 1.45rem); line-height: 1.4; color: #f1f5f3; margin: 20px 0 6px; } .turn { color: #bdb7aa; margin: 0 0 8px; }
table { width: 100%; border-collapse: collapse; margin: 12px 0 8px; font-size: 15px; font-variant-numeric: tabular-nums; } th { text-align: left; font-weight: 500; color: #a8a192; font-size: 13.5px; padding: 6px 0; vertical-align: bottom; line-height: 1.3; } td { padding: 9px 0; border-top: 1px solid #34302a; } th:not(:first-child), td:not(:first-child) { text-align: right; padding-left: 12px; } td i { display: inline-block; width: 16px; height: 3px; margin-right: 10px; vertical-align: 4px; } tr.best td { color: #fff; font-weight: 660; } tr.out td { color: #857e72; } tr.out td:first-child { text-decoration: line-through; }
.more { border-top: 1px solid #34302a; margin-top: 14px; } .more > summary { cursor: pointer; padding: 13px 0; color: #e6ebe8; font-weight: 600; } .more p { font-size: 15px; color: #bdb7aa; }
.dials { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); gap: 4px 28px; } .dials.first { margin: 0 0 16px; } .dials label { display: grid; grid-template-columns: 1fr auto; gap: 0 12px; font-size: 15px; line-height: 1.35; padding-top: 6px; align-content: start; } .dials output { font-weight: 640; color: #f1f5f3; font-variant-numeric: tabular-nums; } .dials input, .dials canvas { grid-column: 1 / -1; } .dials canvas { display: block; width: calc(100% - 24px); margin: -7px 12px 0; height: 6px; image-rendering: pixelated; }
input[type=range] { appearance: none; -webkit-appearance: none; width: 100%; height: 40px; margin: 0; background: none; } input[type=range]::-webkit-slider-runnable-track { height: 2px; background: #5e5646; } input[type=range]::-moz-range-track { height: 2px; background: #5e5646; } input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -11px; border-radius: 50%; background: var(--tone); } input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: var(--tone); }`,

  view({ stage, h, s, scenario, publish, say, signal }) {
    const now = { ...scenario }, STEP = 5000; let timer = 0, touched = false, width = 0;
    const svg = s('svg', { role: 'img', 'aria-label': 'Money over 36 months for each option. The table below gives the results.' }), chart = h('div', { class: 'course' }, svg, h('p', { class: 'legend', text: 'Dashed: the old route is still open. Solid: it is closed.' }));
    const verdict = h('p', { class: 'verdict' }), turn = h('p', { class: 'turn' }), body = h('tbody', {}), dials = {}, strips = {};
    const dial = (key, title, min, max, step, show, get = v => v, set = v => v, strip) => {
      const out = h('output', {}), input = h('input', { type: 'range', min, max, step, 'aria-label': title, oninput: e => { now[key] = get(+e.target.value); touched = true; draw(); } });
      dials[key] = () => { input.value = set(now[key]); out.textContent = show(now[key]); input.setAttribute('aria-valuetext', show(now[key])); };
      if (strip) strips[key] = h('canvas', { width: max / step + 1, height: 1, 'aria-hidden': 'true' });
      return h('label', {}, h('span', { text: title }), out, input, strip ? strips[key] : null);
    };
    const months = v => v === 1 ? '1 month' : `${v} months`, same = v => v;
    stage.append(h('div', { class: 'dials first' }, dial('extra', 'Extra cost of starting today', 0, MAX.extra, STEP, money, same, same, true), dial('annual', 'Yearly cost that ends', 0, MAX.annual, STEP, money, same, same, true)),
      chart, verdict, turn,
      h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Option' }), h('th', { text: 'After 3 years' }), h('th', { text: 'Old route closes' }))), body),
      h('details', { class: 'more' }, h('summary', { text: 'Use your own case' }), h('p', { text: 'Deferring can win when preparing is expensive, the price is falling and no part can start early.' }), h('div', { class: 'dials' },
        dial('investment', 'Investment', 20000, 500000, 10000, money), dial('rollout', 'Rollout takes', 1, 18, 1, months), dial('wait', 'Waiting means', 3, 24, 1, months),
        dial('priceChange', 'Price if you start later', -50, 50, 5, v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}%` : 'The same'),
        dial('easyShare', 'Part that can start without the obstacle', 0, 90, 10, v => v ? `${v}%` : 'None'),
        dial('prepareCost', 'Preparing costs', 0, 150000, 5000, money),
        dial('deadline', 'The old route must close by', 1, HORIZON + 1, 1, v => v === null ? 'No deadline' : `Month ${v}`, v => v > HORIZON ? null : v, v => v ?? HORIZON + 1))));

    // One figure moves and the others stay: which option wins at each point of the slider.
    function strip(key) { const c = strips[key], g = c.getContext('2d'); for (let i = 0; i < c.width; i++) { g.fillStyle = paint(INK[decide({ ...now, [key]: i * STEP }).best?.id] ?? NONE, chart); g.fillRect(i, 0, 1, 1); } }
    addEventListener('edwardcher:view', () => Object.keys(strips).forEach(strip), { signal });
    function lines(r) {
      const w = width = chart.clientWidth, H = 250; if (!w) return;
      const paths = r.rows.filter(x => x.possible).map(x => ({ ...x, points: course(now, x.id) })), values = paths.flatMap(p => p.points.map(q => q[1])), high = Math.max(60000, ...values), low = Math.min(-60000, ...values);
      const room = w >= 480 ? 74 : 0, x = m => 14 + m / HORIZON * (w - 28 - room), y = v => 14 + (high - v) / (high - low) * (H - 48), to = p => `${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`;
      const drawn = paths.sort((a, b) => (a.id === r.best?.id) - (b.id === r.best?.id)).flatMap(p => {
        const cut = p.never ? HORIZON : p.closed, before = p.points.filter(q => q[0] <= cut), after = p.points.filter(q => q[0] >= cut), cls = p.id === r.best?.id ? 'best' : '', stroke = INK[p.id];
        return [s('path', { class: `${cls} open`, stroke, d: `M${before.map(to).join('L')}` }), p.never || after.length < 2 ? null : s('path', { class: cls, stroke, d: `M${after.map(to).join('L')}` }), p.never ? null : s('circle', { cx: x(cut), cy: y(after[0][1]), r: cls ? 6 : 4.5, fill: stroke })];
      });
      // Each line is named where it ends. Names that would touch are moved apart, in the order of the money.
      const ends = []; if (room) { const at = paths.map(p => ({ p, y: y(p.points.at(-1)[1]) + 4 })).sort((a, b) => a.y - b.y); at.forEach((e, i) => { e.y = Math.max(e.y, i ? at[i - 1].y + 16 : 14); }); for (let i = at.length - 1, floor = H - 30; i >= 0; i--, floor -= 16) at[i].y = Math.min(at[i].y, floor); ends.push(...at.map(e => s('text', { class: `end ${e.p.id === r.best?.id ? 'best' : ''}`, x: x(HORIZON) + 9, y: e.y, style: `fill:${INK[e.p.id]}`, text: name(e.p.id).name }))); }
      svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.setAttribute('height', H);
      svg.replaceChildren(s('path', { class: 'axis', d: `M14 ${y(0)}H${x(HORIZON)}` }), ...[12, 24, 36].map(m => s('path', { class: 'month', d: `M${x(m)} 10V${H - 28}` })), ...(w < 260 ? [0, 12, 36] : [0, 12, 24, 36]).map(m => s('text', { x: x(m), y: H - 9, 'text-anchor': m ? m === 36 ? 'end' : 'middle' : 'start' }, m === 36 ? 'Month 36' : m || 'Today')), ...drawn.filter(Boolean), ...ends);
    }
    function draw() {
      Object.values(dials).forEach(f => f()); Object.keys(strips).forEach(strip);
      const r = decide(now), best = r.best && name(r.best.id); lines(r);
      const line = !best ? 'Nothing here closes the old route in time. The deadline, the scope or the interim control has to change before the money matters.'
        : !r.next ? `Only ${best.doing} closes the old route in time. The money does not decide this one.`
        : r.margin === 0 ? `On money alone, ${best.doing} and ${name(r.next.id).doing} come out the same.`
        : best.id === 'retain' ? `Here ${best.doing} costs the least. The next best, ${name(r.next.id).doing}, would leave you ${money(r.margin)} worse off after three years.`
        : `Here ${best.doing} leaves you ${money(r.margin)} better off than ${name(r.next.id).doing}.`;
      const moves = [['extra', 5000, MAX.extra, v => `starting today costs ${money(v)} extra`], ['annual', -5000, 0, v => `only ${money(v)} a year really ends`], ['annual', 5000, MAX.annual, v => `${money(v)} a year really ends`]]
        .map(([k, step, limit, say]) => { const t = turningPoint(now, k, step, limit); return t && t.to && { text: `${name(t.to).doing} if ${say(t.value)}` }; }).filter(Boolean).slice(0, 2);
      verdict.replaceChildren(line); turn.textContent = !best ? '' : moves.length ? `The answer becomes ${moves.map(m => m.text).join(', or ')}.` : 'Neither figure alone changes that answer.';
      body.replaceChildren(...r.rows.map(x => h('tr', { class: `${r.best?.id === x.id ? 'best' : ''} ${x.allowed ? '' : 'out'}` }, h('td', {}, h('i', { style: `background:${INK[x.id]}` }), name(x.id).name), h('td', { text: x.possible ? money(x.net) : 'Not possible' }), h('td', { text: !x.possible ? '' : x.never ? 'Stays open' : `Month ${x.closed}` }))));
      clearTimeout(timer);
      if (touched) timer = setTimeout(() => { const text = `${line} ${turn.textContent}`; say(text); publish({ inputs: { ...now }, observations: [...r.rows, { best: r.best?.id ?? null, margin: r.margin }], interpretation: text }); }, 350);
    }
    const seen = new ResizeObserver(() => { if (chart.clientWidth !== width) lines(decide(now)); }); seen.observe(chart); signal.addEventListener('abort', () => { seen.disconnect(); clearTimeout(timer); });
    draw();
  },
};

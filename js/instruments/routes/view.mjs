/* The password is a vulnerability: one sheet, read two ways. Down a column is what the programme reports.
   Across a row is what a group of people can still do. The reader decides which job comes next. */
import { JOBS, ROUTES, START, apply, effect, measure, stateOf } from './rules.mjs';

const count = n => n.toLocaleString('en-GB'), said = Object.fromEntries(ROUTES.map(r => [r.id, r.name]));
const TINT = { exposed: 'var(--i-coral, #f5925a)', second: 'var(--i-amber, #ecc95e)', unchecked: 'var(--i-violet, #bcc4f2)', finished: 'var(--i-good, #45b985)' };
const HEIGHT = 400;                                                       // pixels for everybody who is not finished at the start
const percent = v => v > 99.9 && v < 100 ? '99.9%' : `${Math.round(v)}%`, points = v => `${v < 0 ? 'fell' : 'rose'} ${Math.abs(v).toFixed(1)} points`;

export default {
  id: 'routes', version: '1.1.0', label: 'MODEL_ / Finished routes, unfinished people', method: 'simulation',
  question: 'Every route is nearly done. Are the people?',
  lead: 'Read down for a route, as the report does. Read across for the people. A block is a password that still works.',
  scenario: START,
  assumptions: [
    'The estate is invented, and written out below. Nothing in it was measured.',
    'A person is finished when no route takes their password and every route was checked.',
    'People who also need a second, independent check still depend on the password, so they are counted apart.',
    'The report takes the route that nobody checked as finished, as reports often do.',
    'A check would find 250 of the 1,000 unchecked people still open. That number is made up, because it cannot be known before the check.',
  ],
  limits: [
    'It says nothing about your own estate. For that, match people across routes and put the groups in.',
    'Everybody counts the same. An administrator should not wait because few people are like them.',
    'It leaves out what each job costs, and gives no probability of a breach.',
  ],
  roles: { frame: '#2b3a35', plan: '#040807 #000', card: '#0e130f #0b0f18', chosen: '#0e1714', line: '#1d2b26 #222c28 #2a3531 #1d2623', wire: '#34574a #7a8a83', edge: '#55665e', 'tone-edge': '#8f7532', head: '#f1f5f3', body: '#dbe4e0 #e6ebe8 #d5ddd9 #dff3e9', body2: '#c4d0ca #b9c6bf #b3c0ba', quiet: '#9dada5', good: '#79c9a2 #45b985', 'good-wash': '#0b1a14', violet: '#bcc4f2 #dfe4fb', 'violet-line': '#bcc4f255' },
  css: `
:host { --tone: #f2c14e; --rule: #2b3a35; --cols: repeat(4, minmax(0, 1fr)) minmax(46px, .8fr); }
.sheet { margin-top: 6px; border: 1px solid var(--rule); border-radius: 4px; background: #040807; }
.head { display: grid; grid-template-columns: var(--cols); } .head > * { border-right: 1px solid var(--rule); padding: 11px 9px 9px; min-width: 0; } .head > :last-child { border: 0; }
.head button { display: grid; align-content: start; grid-template-rows: auto auto auto auto; gap: 3px; text-align: left; border-top: 0; border-left: 0; border-bottom: 0; background: none; font-size: 14px; line-height: 1.3; color: #dbe4e0; } .head button:not(:disabled):hover { background: #0e1714; } .head button:focus-visible { outline-offset: -3px; }
.head strong { font: 640 clamp(19px, 4.4cqi, 27px)/1.15 inherit; font-size: clamp(19px, 4.4cqi, 27px); font-weight: 640; letter-spacing: -.02em; color: #f1f5f3; font-variant-numeric: tabular-nums; } .head em { font-style: normal; font-weight: 620; font-size: 14px; color: var(--tone); justify-self: start; margin-top: 5px; padding: 3px 9px; border: 1px solid #8f7532; border-radius: 3px; } .head button:disabled em { color: #79c9a2; border-color: transparent; padding-inline: 0; }
.head p { display: grid; align-content: start; grid-template-rows: auto auto auto auto; gap: 3px; margin: 0; font-size: 14px; line-height: 1.3; color: #dbe4e0; } .head p small { font-size: 13px; color: #9dada5; margin-top: 9px; } @container (max-width: 420px) { .head > * { padding: 9px 5px 8px; } .head button, .head p { font-size: 12.5px; grid-template-rows: 2.6em auto auto auto; } .head em { font-size: 12.5px; padding: 3px 5px; } .head p small { font-size: 12px; } .head strong { font-size: 18px; } .end { gap: 5px; font-size: 12.5px; } } @container (max-width: 300px) { .head > * { padding-inline: 4px; } .head button, .head p { font-size: 11.5px; } .head em { font-size: 12px; padding-inline: 4px; } .head strong { font-size: 16.5px; } .head p small { font-size: 11px; } }
.head .bar { height: 4px; background: #1d2b26; margin-top: 3px; } .head .bar::before { content: ''; display: block; height: 100%; width: var(--v); background: #79c9a2; transition: width .55s cubic-bezier(.6, 0, .2, 1); } .head p .bar::before { background: var(--tone); } .head > :last-child { background: #0e130f; } .rows { border-top: 1px solid var(--rule); } .row { display: grid; grid-template-columns: var(--cols); height: var(--k); border-bottom: 1px solid #000; position: relative; }
.row > * { position: relative; border-right: 1px solid var(--rule); } .row > :last-child { border: 0; }
.cell::before { content: ''; position: absolute; left: 0; right: 0; top: calc(50% - .5px); height: 1px; background: #34574a; } .cell::after { content: ''; position: absolute; inset: 0; background: var(--c); transform: scaleX(0); transform-origin: right; transition: transform .55s cubic-bezier(.6, 0, .2, 1); } .cell[data-open]::after { transform: none; } .cell[data-check] { background: repeating-linear-gradient(-45deg, #bcc4f255 0 2px, transparent 2px 8px); } .cell[data-check]::before { background: none; }
.cell button { position: absolute; inset: 0; margin: auto; width: 100%; max-width: 84px; height: var(--tap); border: 1px solid #bcc4f2; border-radius: 3px; background: #0b0f18; color: #dfe4fb; font-weight: 620; font-size: 14px; padding: 0 2px; }
.end { display: flex; align-items: center; gap: 8px; padding-left: 9px; font-size: 13px; line-height: 1; color: #c4d0ca; font-variant-numeric: tabular-nums; } .end::before { content: ''; width: 5px; align-self: stretch; background: var(--c); transition: background .4s .3s; } .end { padding-left: 0; }
.all { height: 54px; border-top: 0; margin-top: 7px; background: #0b1a14; } .all .cell::before { background: #45b985; } .all .end { font-size: 14px; color: #dff3e9; } .rows p { margin: 0; padding: 7px 9px 9px; font-size: 13px; color: #9dada5; }
.finding { font-size: clamp(1.25rem, 4.6cqi, 1.6rem); line-height: 1.3; color: #f1f5f3; margin: 20px 0 8px; letter-spacing: -.012em; text-wrap: balance; } .finding b { font-weight: 650; } .told { color: #c4d0ca; margin: 0 0 14px; min-height: 3.2em; }
.sum { list-style: none; margin: 0; padding: 0; font-size: 15px; line-height: 1.4; } .sum li { display: grid; grid-template-columns: 12px 5.2rem 1fr; gap: 0 12px; align-items: baseline; padding: 8px 0; border-top: 1px solid #222c28; color: #b9c6bf; } .sum i { width: 10px; height: 10px; background: var(--c, none); align-self: center; } .sum b { color: #f1f5f3; font-weight: 640; font-variant-numeric: tabular-nums; text-align: right; font-size: 16px; } .sum .total { border-top-color: #7a8a83; color: #f1f5f3; }
.log { margin: 18px 0 0; padding: 0; list-style: none; font-size: 15px; } .log li { display: grid; grid-template-columns: 1fr auto; gap: 0 14px; padding: 8px 0; border-top: 1px solid #222c28; color: #e6ebe8; } .log span { color: #9dada5; font-variant-numeric: tabular-nums; } .log span + span { text-align: right; } .log li > :last-child { grid-column: 1 / -1; }
details { border-top: 1px solid #2a3531; } .log:not(:empty) + details, .sum + .log:empty + details { margin-top: 20px; } summary { cursor: pointer; padding: 12px 0; color: #d5ddd9; font-weight: 600; } details p { color: #b3c0ba; font-size: 15px; }
.wide { overflow-x: auto; } table { width: 100%; border-collapse: collapse; font-size: 14.5px; margin-bottom: 14px; } th { text-align: left; font-weight: 500; color: #9dada5; font-size: 13.5px; } th, td { padding: 6px 10px 6px 0; border-bottom: 1px solid #1d2623; vertical-align: middle; } td input { width: 6rem; min-height: 40px; background: none; border: 0; border-bottom: 1px solid #55665e; text-align: right; font-size: 16px; font-variant-numeric: tabular-nums; }
@media print { .cell::after, .cell[data-check], .end::before, .sum i { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }`,

  view({ stage, h, scenario, publish, say, signal, calm }) {
    let first = structuredClone(scenario.groups), groups = first.map((g, i) => ({ ...g, from: i })), log = [];
    const head = h('div', { class: 'head' }), rows = h('div', { class: 'rows' }), finding = h('p', { class: 'finding' }), told = h('p', { class: 'told' }), sum = h('ul', { class: 'sum' }), list = h('ol', { class: 'log' }), range = h('p'), table = h('div', { class: 'wide' });
    stage.append(h('div', { class: 'sheet', role: 'group', 'aria-label': 'Four routes across, and the people down' }, head, rows), finding, told, sum, list,
      h('details', {}, h('summary', { text: 'What the four percentages could not tell you' }), range),
      h('details', {}, h('summary', { text: 'The groups behind the sheet, and your own' }), h('p', { text: 'Everybody in a group is in the same position. Change how many there are, and the sheet starts again.' }), table));
    const buttons = Object.fromEntries(ROUTES.map(r => [r.id, h('button', { type: 'button', onclick: () => job(r.id) })])), result = h('p'); head.append(...ROUTES.map(r => buttons[r.id]), result);
    let scale = 1; const drawn = [];

    // Rows are drawn once and then only change, so that a password is seen to go.
    function rule() {
      drawn.length = 0; rows.replaceChildren(); scale = HEIGHT / Math.max(1, groups.filter(g => stateOf(g) !== 'finished').reduce((n, g) => n + g.people, 0));
      for (const g of groups) if (g.people && stateOf(g) !== 'finished') add(g);
      const done = groups.filter(g => stateOf(g) === 'finished').reduce((n, g) => n + g.people, 0); if (done) rows.append(h('div', { class: 'row all', style: `--c:${TINT.finished}` }, ROUTES.map(() => h('span', { class: 'cell' })), h('span', { class: 'end', text: count(done) })), h('p', { text: 'The last band is everybody who was finished from the start. It is not drawn to scale.' }));
    }
    function add(g, after) {
      const end = h('span', { class: 'end' }), cells = ROUTES.map(() => h('span', { class: 'cell' })), el = h('div', { class: 'row' }, cells, end); g.el = el; drawn.push({ el, cells, end }); after ? after.after(el) : rows.append(el);
    }
    function paint() {
      const m = measure(groups);
      for (const g of groups) { const d = drawn.find(x => x.el === g.el); if (!d) continue; const state = stateOf(g), tall = g.people * scale;
        d.el.style.setProperty('--k', `${Math.max(3, tall)}px`); d.el.style.setProperty('--c', TINT[state]); d.end.textContent = tall > 13 ? count(g.people) : '';
        ROUTES.forEach((r, i) => { const c = d.cells[i]; if (g.open.includes(r.id)) c.style.setProperty('--c', TINT[state]); c.toggleAttribute('data-open', g.open.includes(r.id)); c.toggleAttribute('data-check', g.unchecked === r.id); if (g.unchecked === r.id) { if (!c.firstChild) c.append(h('button', { type: 'button', text: 'Check', 'aria-label': `Check the ${count(g.people)} people in ${r.name.toLowerCase()} that nobody looked at`, onclick: () => job('check') })); } else c.replaceChildren(); }); }
      for (const r of m.routes) { const b = buttons[r.id]; b.disabled = !r.open; b.replaceChildren(h('span', { text: r.short }), h('strong', { text: percent(r.reported) }), h('i', { class: 'bar', style: `--v:${r.reported}%` }), h('em', { text: r.open ? 'Finish' : 'Finished' })); b.setAttribute('aria-label', r.open ? `Finish ${r.name.toLowerCase()}. ${percent(r.reported)} finished, ${count(r.open)} people left` : `${r.name}: finished`); }
      result.replaceChildren(h('span', { text: 'People' }), h('strong', { text: percent(100 * m.counts.finished / m.people) }), h('i', { class: 'bar', style: `--v:${100 * m.counts.finished / m.people}%` }), h('small', { text: 'finished' }));
      const all = m.average === 100; finding.replaceChildren(all ? 'Every route reports ' : 'The average route is ', h('b', { text: all ? '100%' : `${percent(m.average)} finished` }), '. ', ...(m.unfinished ? [h('b', { text: `${count(m.unfinished)} of ${count(m.people)} people` }), ' are not.'] : ['So is everybody.']));
      sum.replaceChildren(...[['exposed', '', 'password still works alone'], ['second', '+ ', 'password works, with a second check'], ['unchecked', '+ ', 'no open route known, and one never checked']].map(([k, sign, text]) => h('li', { style: `--c:${TINT[k]}` }, h('i'), h('b', { text: sign + count(m.counts[k]) }), h('span', { text }))), h('li', { class: 'total' }, h('i'), h('b', { text: `= ${count(m.unfinished)}` }), h('span', { text: `not finished, ${(100 * m.unfinished / m.people).toFixed(1).replace('.0', '')}% of everybody` })));
      list.replaceChildren(...log.map(l => h('li', {}, h('span', { style: 'color:inherit', text: l.job === 'check' ? 'Checked the older applications' : `Finished ${said[l.job].toLowerCase()}` }), h('b', { style: 'font-weight:640', text: `${count(l.finished)} people` }), h('span', { text: `The report ${points(l.report)}` }))));
      return m;
    }
    function tell(m) {
      const e = log.at(-1); let line;
      if (!e) line = 'Which route would you finish first?';
      else if (m.average === 100 && m.counts.unchecked) line = `Every route now reports 100%. Nobody has looked at ${count(m.counts.unchecked)} people, so that is a guess.`;
      else if (e.job === 'check') line = `${e.report < 0 ? 'The report fell, and nothing got worse. ' : ''}${count(e.finished)} people turned out to be finished, and ${count(e.touched - e.finished)} never were.`;
      else if (e.finished === e.touched) line = `All ${count(e.touched)} people on that route are finished with it.`;
      else line = `${count(e.touched)} passwords went, and ${count(e.finished)} people are finished. The other ${count(e.touched - e.finished)} still have one that works elsewhere.`;
      told.textContent = line; return line;
    }
    function job(id) {
      const before = groups, e = effect(groups, id); if (!e.touched) return; log.push(e); const spare = new Map(before.filter(g => g.unchecked && g.el).map(g => [g.from, g.el]));
      groups = apply(before, id); if (id === 'check') { const seen = new Set(); for (const g of groups) if (spare.has(g.from)) { if (seen.has(g.from)) { g.el = null; add(g, spare.get(g.from)); } seen.add(g.from); } }
      const m = paint(), line = tell(m); (buttons[id]?.disabled !== false ? [...stage.querySelectorAll('.head button:not(:disabled), .cell button')][0] ?? stage.querySelector('summary') : null)?.focus({ preventScroll: true });
      say(`${finding.textContent} ${line}`); result.animate?.([{ background: 'var(--i-good-wash, #17352a)' }, { background: 'transparent' }], { duration: calm() ? 0 : 900 }); share(m, line);
    }
    function share(m, line) { publish({ inputs: { groups: first, jobs: log.map(l => l.job) }, observations: [{ report: Object.fromEntries(m.routes.map(r => [r.id, r.reported])), averageReported: m.average, people: m.counts, unfinished: m.unfinished, sameReportAllows: m.bounds }, ...log], interpretation: `${finding.textContent} ${line}` }); }
    function begin() {
      groups = first.map((g, i) => ({ ...g, from: i })); log = []; const m = measure(groups); rule(); paint(); tell(m);
      range.textContent = `Four percentages do not say whether they describe the same people. This report would look the same with anything from ${count(m.bounds[0])} to ${count(m.bounds[1])} people unfinished. Here it is ${count(m.unfinished)}, which only a list of people matched across the routes can show.`; return m;
    }
    const where = g => g.open.length ? g.open.map(id => said[id]).join(', ') : g.unchecked ? `None known. ${said[g.unchecked]} never checked` : 'None';
    table.append(h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Password still works on' }), h('th', { text: 'Second check' }), h('th', { text: 'People' }))), h('tbody', {}, first.map((g, i) => h('tr', {}, h('td', { text: where(g) }), h('td', { text: g.open.length ? g.second ? 'Yes' : 'No' : '' }),
      h('td', {}, h('input', { type: 'text', inputMode: 'numeric', value: count(g.people), 'aria-label': `People: ${where(g)}`, onchange: ev => { const v = Number(ev.target.value.replace(/[\s,]/g, '')); if (!Number.isInteger(v) || v < 0 || v > 1e7 || v + first.reduce((n, x, j) => n + (j === i ? 0 : x.people), 0) === 0) { ev.target.value = count(first[i].people); return; } first = first.map((x, j) => j === i ? { ...x, people: v, ...(x.unchecked ? { found: Math.round(v * x.found / Math.max(1, x.people)) } : {}) } : x); ev.target.value = count(v); share(begin(), told.textContent); } })))))));
    begin();
  },
};

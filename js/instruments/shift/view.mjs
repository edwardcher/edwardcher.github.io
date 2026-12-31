/* The Case for Smart Cards: one shift on one time scale, worked with three credentials.
   Everything is drawn at once. The reader decides what goes wrong, and sees who stands still and for how long. */
import { CREDENTIALS, MINUTES, SHIFT, START, compare, workShift } from './rules.mjs';

const TONE = { 'built-in': 'var(--i-amber, #ffb454)', key: 'var(--i-sky, #74c0fc)', card: 'var(--i-good, #5fe3a1)' };
const EVENTS = ['fails', 'sign', 'lost', 'withdrawn'];                    // the moments that can cost time
const clock = (t, night) => { const m = Math.round(t) + (night ? 18 : 6) * 60; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const time = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const list = names => names.length > 2 ? 'all three' : names.map(n => n.name.toLowerCase()).join(' and ');

export default {
  id: 'shift', version: '1.3.0', label: 'MODEL_ / One shift, three credentials', method: 'simulation',
  question: 'Which credential gets the crew through the shift?',
  lead: 'Choose what goes wrong. The blocks are time lost, drawn to scale.',
  scenario: { situation: START, minutes: MINUTES },
  assumptions: [
    `A workstation change takes ${MINUTES.move} minutes, enrolling again ${MINUTES.enrol}, a new laptop ${MINUTES.laptop}, finding a reader ${MINUTES.findReader}.`,
    `A new security key takes ${MINUTES.newKey} minutes and a spare ${MINUTES.spareKey}. A new card takes ${MINUTES.newCard}.`,
    `Getting a record approved without a signature of your own takes ${MINUTES.noSignature} minutes.`,
    'The help desk and the card desk are open by day and closed at night.',
    'The built-in key is not synced to other devices. The security key has no certificate application.',
  ],
  limits: [
    'The durations are illustrations. Your own trial has to supply them, and it may change the winner.',
    'It counts time lost on the shift. It leaves out the price of readers, cards, issuance and support.',
    'It does not judge assurance, or whether the terminal shows the record that is really being signed.',
  ],
  roles: { plan: '#04090c', frame: '#2c4350', line: '#17262f #1d2f3a', edge: '#46606e #86a1ae', wire: '#5d7885', head: '#f1f5f3 #e6ebe8', body: '#dce7ec', body2: '#c3d0d6 #b7c7cf', quiet: '#8ba0aa', chosen: '#101a20', stop: '#ff8f7d', night: '#13234d', dusk: '#0d1a3a00' },
  css: `
:host { --tone: #5fe3a1; }
.wrong { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0 0 12px; } .wrong button { min-height: var(--tap); border: 1px solid #46606e; border-radius: 3px; background: none; color: #dce7ec; font-size: 14.5px; line-height: 1.25; padding: 4px 10px; text-align: left; display: flex; align-items: center; gap: 9px; } .wrong button::before { content: ''; flex: none; width: 11px; height: 11px; border: 1.5px solid #86a1ae; border-radius: 2px; } .wrong button[aria-pressed=true] { border-color: #f1f5f3; background: #101a20; } .wrong button[aria-pressed=true]::before { background: #ff8f7d; border-color: #ff8f7d; } @container (max-width: 420px) { .wrong button { font-size: 13.5px; padding: 6px 7px; gap: 6px; } } @container (max-width: 330px) { .wrong { display: flex; flex-wrap: wrap; gap: 6px; } .wrong button { flex: 1 1 auto; } }
.board { border: 1px solid #2c4350; border-radius: 4px; background: #04090c; padding: 10px 14px 12px; } .time { position: relative; }
.time::before { content: ''; position: absolute; inset: 46px 0 22px; background: repeating-linear-gradient(90deg, #17262f 0 1px, transparent 1px calc(100% / 6)); }
.marks { position: relative; height: 46px; } .marks button { position: absolute; top: 0; width: 44px; height: 44px; margin-left: -22px; border: 0; background: none; padding: 0; font: 600 13px/1 ui-monospace, Menlo, monospace; color: #dce7ec; display: grid; place-items: center; } .marks button span { width: 26px; height: 26px; display: grid; place-items: center; border: 1.5px solid #86a1ae; border-radius: 50%; background: #04090c; } .marks button[aria-pressed=true] span { background: #f1f5f3; color: #04090c; border-color: #f1f5f3; }
.rule { position: absolute; top: 36px; bottom: 22px; width: 0; border-left: 1px dashed #5d7885; } .rule.on { border-left: 1.5px solid #f1f5f3; }
.lane { position: relative; padding: 9px 0 22px; } .lane text { font: 12px ui-monospace, Menlo, monospace; fill: #c3d0d6; text-anchor: middle; paint-order: stroke; stroke: #04090c; stroke-width: 6px; } .lane.least b { color: var(--c); } .lane.least b::before { content: 'least  '; white-space: pre; font: 12px ui-monospace, Menlo, monospace; } .lane:not(.least) b { font-weight: 500; } .night .time { background: linear-gradient(90deg, #0d1a3a00, #13234d 34%, #13234d 80%, #0d1a3a00); } .lane div { position: relative; display: flex; justify-content: space-between; gap: 12px; font-size: 15px; line-height: 1.3; } .lane strong, .lane b { background: #04090c; } .night .lane strong, .night .lane b { background: none; } .lane strong { color: var(--c); font-weight: 640; padding-right: 7px; } .lane b { color: #f1f5f3; font-weight: 640; font-variant-numeric: tabular-nums; padding-left: 7px; }
.lane svg { display: block; width: 100%; height: 26px; margin-top: 7px; position: relative; overflow: visible; } .lane .on { stroke: var(--c); stroke-width: 2.5; } .lane .off { fill: #04090c; stroke: var(--c); stroke-width: 1.5; } .lane .hatch { stroke: var(--c); stroke-width: 1; opacity: .75; }
.hours { display: flex; justify-content: space-between; font: 12px/22px ui-monospace, Menlo, monospace; color: #8ba0aa; height: 22px; }
.why { border: 1px solid #2c4350; border-top: 0; border-radius: 0 0 4px 4px; padding: 12px 14px 4px; margin-top: -3px; } .why h4 { margin: 0 0 6px; font-size: 16px; } .why ul { list-style: none; margin: 0; padding: 0; } .why li { display: grid; grid-template-columns: 7.4rem 1fr; gap: 0 12px; padding: 8px 0; border-top: 1px solid #17262f; font-size: 15px; line-height: 1.4; color: #c3d0d6; } .why strong { color: var(--c); font-weight: 620; } @container (max-width: 420px) { .why li { grid-template-columns: 1fr; } }
.verdict { font-size: clamp(1.15rem, 3.8cqi, 1.35rem); line-height: 1.4; color: #f1f5f3; margin: 20px 0 6px; } .trade { color: #b7c7cf; margin: 0 0 6px; }
.more { margin-top: 12px; border-top: 1px solid #1d2f3a; } .more > summary { cursor: pointer; padding: 13px 0; color: #e6ebe8; font-weight: 600; } .set { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 0 28px; } .set label { display: flex; gap: 11px; align-items: center; min-height: calc(var(--tap) + 4px); border-bottom: 1px solid #1d2f3a; cursor: pointer; font-size: 15px; line-height: 1.35; } .set input { width: 18px; height: 18px; margin: 0; accent-color: var(--tone); flex: none; }`,

  view({ stage, h, s, scenario, publish, say, signal }) {
    const now = { ...START, ...scenario.situation }, minutes = { ...MINUTES, ...scenario.minutes }; let run, picked = 'fails', width = 0;
    const place = t => `${t / SHIFT * 100}%`, named = id => id === 'lost' ? 'It is lost' : id === 'sign' ? 'A record needs approval' : id === 'fails' ? 'The workstation fails' : 'Signing authority is withdrawn';
    const flip = (key, text) => { const b = h('button', { type: 'button', text, onclick: () => { now[key] = !now[key]; if (now[key] && key !== 'night') picked = key; changed(); } }); b.dataset.key = key; return b; };
    const wrong = h('div', { class: 'wrong', role: 'group', 'aria-label': 'What goes wrong' }, flip('fails', 'Workstation fails'), flip('lost', 'Credential lost'), flip('night', 'Night shift'));
    const marks = h('div', { class: 'marks', role: 'group', 'aria-label': 'Moments in the shift' }), rules = h('div', {}), hours = h('div', { class: 'hours', 'aria-hidden': 'true' });
    const lanes = Object.fromEntries(CREDENTIALS.map(c => { const total = h('b'), line = s('svg', { 'aria-hidden': 'true' }); return [c.id, { total, line, el: h('div', { class: 'lane', style: `--c:${TONE[c.id]}` }, h('div', {}, h('strong', { text: c.name }), total), line) }]; }));
    const bench = h('div', { class: 'time' }, rules, marks, CREDENTIALS.map(c => lanes[c.id].el), hours), why = h('div', { class: 'why' }), verdict = h('p', { class: 'verdict' }), trade = h('p', { class: 'trade' });

    function paint() {
      const w = width = bench.clientWidth, x = t => t / SHIFT * w; if (!w) return;
      const least = Math.min(...CREDENTIALS.map(c => run[c.id].lost)), same = CREDENTIALS.every(c => run[c.id].lost === least); bench.parentNode.classList.toggle('night', now.night);
      for (const c of CREDENTIALS) {
        lanes[c.id].el.classList.toggle('least', !same && run[c.id].lost === least); const { steps, lost } = run[c.id], stops = steps.filter(e => e.lost), line = []; let from = 0;
        for (const e of stops) {
          const a = x(e.at), b = Math.max(a + 3, x(Math.min(SHIFT, e.at + e.lost))); line.push(s('path', { class: 'on', d: `M${from} 13H${a}` }), s('rect', { class: 'off', x: a, y: 3, width: b - a, height: 20 }));
          let d = ''; for (let i = a + 5; i < b; i += 5) d += `M${i} 4L${Math.max(a, i - 5)} 22`; line.push(s('path', { class: 'hatch', d })); if (e.lost >= 20) line.push(s('text', { x: Math.min(w - 24, Math.max(24, (a + b) / 2)), y: 38, text: time(Math.min(e.lost, SHIFT - e.at)) })); from = b;
        }
        if (from < w) line.push(s('path', { class: 'on', d: `M${from} 13H${w}` })); lanes[c.id].line.setAttribute('viewBox', `0 0 ${w} 26`); lanes[c.id].line.replaceChildren(...line);
        lanes[c.id].total.textContent = !lost ? 'Nothing lost' : `${time(lost)} lost${run[c.id].finished ? '' : ', shift over'}`;
      }
    }
    function explain() {
      const at = Object.fromEntries(run.card.steps.map(e => [e.id, e])); if (!at[picked]) picked = 'sign';
      const seen = EVENTS.filter(id => at[id]), nominal = { fails: 220, sign: 330, lost: 480, withdrawn: 600 };
      marks.replaceChildren(...seen.map((id, i) => h('button', { type: 'button', style: `left:${place(nominal[id])}`, 'aria-pressed': String(id === picked), 'aria-label': `${clock(nominal[id], now.night)}. ${named(id)}`, onclick: () => { picked = id; explain(); marks.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } }, h('span', { text: i + 1 }))));
      rules.replaceChildren(...seen.map(id => h('i', { class: `rule ${id === picked ? 'on' : ''}`, style: `left:${place(nominal[id])}` })));
      why.replaceChildren(h('h4', { text: `${seen.indexOf(picked) + 1}. ${named(picked)}, ${clock(nominal[picked], now.night)}` }), h('ul', {}, CREDENTIALS.map(c => { const e = run[c.id].steps.find(e => e.id === picked); return h('li', { style: `--c:${TONE[c.id]}` }, h('strong', { text: c.name }), h('span', { text: `${e.why}${e.lost ? ` ${e.state === 'stop' ? 'The rest of the shift is lost.' : `${time(e.lost)}.`}` : ''}` })); })));
    }
    function result() {
      const lost = Object.fromEntries(CREDENTIALS.map(c => [c.id, run[c.id].lost])), least = Math.min(...Object.values(lost)), best = CREDENTIALS.filter(c => lost[c.id] === least), c = compare(now, minutes), rival = CREDENTIALS.find(x => x.id === c.rival).name.toLowerCase();
      verdict.textContent = best.length === 3 ? 'All three lose the same.' : `On this shift the ${list(best)} ${best.length === 1 ? 'loses' : 'lose'} the least time.`;
      trade.textContent = c.saves <= 0 ? `Even when nothing is lost, the ${rival} does as well as the card or better here. The card needs a different reason.`
        : c.costs <= 0 ? `The card saves ${time(c.saves)} against the ${rival} on an ordinary shift, and does no worse when it is lost.`
        : `Against the ${rival}, the card saves ${time(c.saves)} on an ordinary shift and gives back ${time(c.costs)} on the shift when it is lost. It stays ahead if cards are lost less than once in about ${Math.ceil(c.level)} shifts per person.`;
      return { observations: CREDENTIALS.map(x => ({ credential: x.id, minutesLost: lost[x.id], finished: run[x.id].finished, steps: run[x.id].steps })).concat({ comparison: c }), interpretation: `${verdict.textContent} Lost: ${CREDENTIALS.map(x => `${x.name.toLowerCase()} ${lost[x.id] ? time(lost[x.id]) : 'nothing'}`).join(', ')}. ${trade.textContent}` };
    }
    function draw() {
      run = workShift(now, minutes); for (const b of wrong.children) b.setAttribute('aria-pressed', String(now[b.dataset.key]));
      hours.replaceChildren(...[0, 240, 480, 720].map(t => h('span', { text: clock(t, now.night) }))); paint(); explain(); return result();
    }
    function changed() { const r = draw(); say(r.interpretation); publish({ inputs: { situation: { ...now }, minutes }, ...r }); }
    const tick = (label, get, set) => h('label', {}, h('input', { type: 'checkbox', checked: get(), onchange: e => { set(e.target.checked); changed(); } }), label), flag = (label, key) => tick(label, () => now[key], v => { now[key] = v; });
    stage.append(wrong, h('div', { class: 'board' }, bench), why, verdict, trade,
      h('details', { class: 'more' }, h('summary', { text: 'What the organisation has in place' }), h('div', { class: 'set' }, tick('Everybody has a laptop of their own', () => now.desks === 'own', v => { now.desks = v ? 'own' : 'shared'; }), flag('Every workstation has a card reader', 'readers'), flag('A service can sign records in their name', 'signing'), flag('Everybody has a spare security key', 'spare'), flag('Card functions can be withdrawn one at a time', 'separate'))));
    const seen = new ResizeObserver(() => { if (bench.clientWidth !== width) paint(); }); seen.observe(bench); signal.addEventListener('abort', () => seen.disconnect()); draw();
  },
};

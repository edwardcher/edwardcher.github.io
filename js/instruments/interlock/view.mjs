/* Patching in the age of agentic attacks: the hours before the fix, and the interlock on reopening. */
import { CONDITIONS, NOTICE, TASKS, openDay } from './rules.mjs';
import { contract, record as evidence } from './lab.mjs';

const clock = t => `${String(t % 24).padStart(2, '0')}:00${t >= 24 ? ' next day' : ''}`, hours = n => n === 1 ? '1 hour' : `${n} hours`;
const LEVERS = { checkout: 'Checkout', portal: 'Admin portal', supplier: 'Supplier' };

export default {
  id: 'interlock', version: '2.2.0', contract, label: 'LAB_ / Eleven hours without a fix', method: 'simulation',
  question: 'The admin portal has a flaw. The fix is eleven hours away. What stays open?',
  lead: 'It is 10:00. Customers pay through checkout. Staff send refunds through the admin portal, which anybody on the internet can reach. A supplier has a connection of its own.',
  scenario: { conditions: CONDITIONS },
  assumptions: [
    'You have one team. Time passes only while it works.',
    'An attack on the open portal is assumed three hours after the notice. That is a planning figure and not a forecast.',
    'Closing the portal really closes that route. Trying it from outside is how you find out.',
    'The logs go back nine days, and you want to know about thirty.',
  ],
  limits: [
    'The platform, the hours and the findings are hypothetical.',
    'It counts hours. It puts no price on a breach, a lost sale or a refund done by hand.',
    'A portal that may open means that these four conditions are met. The incident owner still decides.',
  ],
  roles: { plan: '#080703', grid: '#f2d37a0b', card: '#14110a #100d06 #1d190f', chosen: '#1b170b', frame: '#54492a', line: '#3b3423', wire: '#6d6343', edge: '#5f5437', head: '#efe6cc #f1f5f3 #f4ecd2', body2: '#bdb49c #cdc4ad', quiet: '#cbbd90 #a99d78 #9c937d #7f7866', good: '#8fe0b3 #6fcf85', stop: '#ff7058', bad: '#ff8f7b #ff9a86', shut: '#b7a56d', warn: '#d9b13b' },
  css: `
:host { --tone: #f2d37a; }
.panel { border: 1px solid #54492a; border-radius: 4px 4px 0 0; background-color: #080703; background-image: linear-gradient(#f2d37a0b 1px, transparent 1px), linear-gradient(90deg, #f2d37a0b 1px, transparent 1px); background-size: 22px 22px; } .panel svg { display: block; width: 100%; }
.rail { fill: none; stroke: #6d6343; stroke-width: 1.5; stroke-linejoin: round; } .run { fill: none; stroke-width: 3; stroke-linejoin: round; } .run.ok { stroke: #8fe0b3; } .run.risk { stroke: #ff7058; } .run.held { visibility: hidden; } .working .run { stroke-dasharray: 9 7; animation: go .5s linear infinite; } @keyframes go { to { stroke-dashoffset: -32; } }
.panel text { fill: #efe6cc; font: 600 14.5px 'Avenir Next', system-ui, sans-serif; } .arm { stroke: #efe6cc; stroke-width: 2.5; transition: transform .25s; transform: rotate(-34deg); } .arm.off { transform: none; } .pin { fill: #080703; stroke: #efe6cc; stroke-width: 1.8; } .lock { fill: #ff7058; stroke: #ff7058; stroke-width: 2; } .lock.free { fill: none; stroke: #6fcf85; } .panel text.held { font: 12.5px ui-monospace, SFMono-Regular, Menlo, monospace; fill: #cbbd90; } .into { fill: #8fe0b3; } .into.risk { fill: #ff7058; } .into.held { fill: #6d6343; } .tick { stroke: #54492a; } .end { fill: #14110a; stroke: #b7a56d; stroke-width: 1.5; } .panel text.dark { text-anchor: middle; }
.levers { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 1px solid #54492a; border-top: 0; } .lever { display: grid; gap: 2px; justify-items: start; text-align: left; background: #100d06; border: 0; border-right: 1px solid #54492a; border-radius: 0; min-height: 54px; padding: 7px clamp(8px, 2.6cqi, 16px); line-height: 1.25; } .lever:last-child { border-right: 0; } .lever:hover:enabled { background: #1b170b; } .lever:focus-visible { outline-offset: -3px; } .lever strong { font-size: 15px; color: #efe6cc; font-weight: 620; } .lever span { font: 13px/1.3 ui-monospace, Menlo, monospace; color: #8fe0b3; } .lever.risk span { color: #ff8f7b; } .lever[aria-pressed=true] span { color: #cbbd90; } .lever.stuck { animation: stuck .3s; } @keyframes stuck { 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
@container (max-width: 250px) { .lever { padding-inline: 6px; } .lever strong { font-size: 13.5px; } } .strip { border: 1px solid #54492a; border-top: 0; border-radius: 0 0 4px 4px; background: #080703; padding: 9px 12px 8px; } .strip svg { display: block; width: 100%; overflow: visible; } .strip text { font: 12px ui-monospace, Menlo, monospace; fill: #a99d78; } .strip .now { fill: #f1f5f3; } .strip .axis { stroke: #54492a; stroke-width: 1; } .strip .seg { stroke-width: 7; } .strip .seg.bad { stroke: #ff7058; } .strip .seg.shut { stroke: #b7a56d; } .strip .seg.good { stroke: #8fe0b3; } .strip .hand { stroke: #f1f5f3; stroke-width: 2; } .strip .in { fill: #ff7058; } .key { white-space: nowrap; margin-left: .5em; } .key::before { content: ''; display: inline-block; width: 14px; height: 7px; background: var(--c); margin-right: 6px; vertical-align: .08em; } .strip p { margin: 0 0 6px; line-height: 1.6; font-size: 13.5px; color: #bdb49c; }
.note { font-size: 18px; line-height: 1.45; color: #f1f5f3; margin: 18px 0 10px; min-height: 2.9em; }
.count { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; border-block: 1px solid #3b3423; padding: 12px 0; font-size: 14px; line-height: 1.3; color: #bdb49c; } .count b { display: block; font-size: 22px; color: #f4ecd2; font-weight: 640; line-height: 1.2; }
h4 { margin: 20px 0 4px; font-size: 17px; color: #f1f5f3; } .jobs button { display: flex; justify-content: space-between; align-items: center; gap: 14px; width: 100%; max-width: 35rem; min-height: var(--tap); border: 0; border-bottom: 1px solid #3b3423; background: none; text-align: left; padding: 4px 0; font-size: 15px; line-height: 1.35; } .jobs button span:last-child { color: #d9b13b; white-space: nowrap; } .jobs button:hover:enabled span:first-child { text-decoration: underline; text-underline-offset: .25em; } .jobs button:disabled { color: #7f7866; } .jobs button:disabled span:last-child { color: #7f7866; }
.locks { list-style: none; margin: 10px 0; padding: 0; } .locks li { padding: 9px 0 9px 32px; position: relative; line-height: 1.4; color: #f4ecd2; } .locks li::before { content: ''; position: absolute; left: 2px; top: 13px; width: 15px; height: 15px; border: 3px solid #ff7058; background: #ff7058; border-radius: 3px; } .locks li[data-free] { color: #bdb49c; } .locks li[data-free]::before { border-color: #6fcf85; background: none; }
.bar { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; } .register { margin: 0; padding: 0; list-style: none; font-size: 15px; } .register li { display: grid; grid-template-columns: 5.6rem 1fr; gap: 10px; padding: 7px 0; color: #cdc4ad; line-height: 1.4; } .register li.bad { color: #ff9a86; } .register time { color: #9c937d; font-variant-numeric: tabular-nums; }
.change { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 6px 26px; } .change label { display: grid; gap: 4px; font-size: 15px; } .change select { min-height: var(--tap); background: #1d190f; border: 1px solid #5f5437; border-radius: 3px; padding: 0 10px; font-size: 16px; color: #f4ecd2; }`,

  view({ stage, h, s, scenario, prove, clearProof, made, say, calm, signal, pause }) {
    let box, busy = false, parts, wide = null;
    const conditions = { ...CONDITIONS, ...scenario.conditions };
    const panel = h('div', { class: 'panel' }), note = h('p', { class: 'note', role: 'status' }), counts = h('div', { class: 'count' }), below = h('div', {});
    const levers = Object.entries(LEVERS).map(([id, name]) => {
      const state = h('span', {});
      const el = h('button', { type: 'button', class: 'lever', onclick: () => pull(id) }, h('strong', { text: name }), state);
      return { id, el, state };
    });
    const strip = h('div', { class: 'strip' }); let track = [];
    /* The day so far: how the portal stood in each hour, when the fix is due, and when somebody came in. */
    function hoursDrawn() {
      const { day } = box, w = strip.clientWidth - 24, from = NOTICE; if (w < 50) return;
      if (track.at(-1)?.[0] !== day.time || track.at(-1)[1] !== day.open.portal) track.push([day.time, day.open.portal]);
      const fixAt = conditions.fix === null ? null : NOTICE + conditions.fix, to = Math.max(NOTICE + 14, day.time + 1, (fixAt ?? 0) + 2), x = t => (t - from) / (to - from) * w, hh = t => `${String(t % 24).padStart(2, '0')}:00`, line = (cls, a, b) => s('path', { class: `seg ${cls}`, d: `M${x(a)} 14H${x(b)}` });
      const segments = track.slice(0, -1).flatMap(([a, open], i) => { const b = track[i + 1][0]; if (a === b) return []; if (!open) return [line('shut', a, b)]; const turn = Math.min(b, Math.max(a, fixAt ?? Infinity)); return [turn > a ? line('bad', a, turn) : null, b > turn ? line('good', turn, b) : null]; });
      const near = fixAt !== null && Math.abs(x(day.time) - x(fixAt)) < 76, label = (t, text, cls = '') => s('text', { class: cls, x: x(t), y: 37, 'text-anchor': x(t) < 24 ? 'start' : x(t) > w - 40 ? 'end' : 'middle' }, text);
      strip.replaceChildren(h('p', {}, 'The admin portal, hour by hour. ', h('span', { class: 'key', style: '--c:var(--i-stop, #ff7058)', text: 'open, unfixed' }), h('span', { class: 'key', style: '--c:var(--i-shut, #b7a56d)', text: 'closed' }), h('span', { class: 'key', style: '--c:var(--i-good, #8fe0b3)', text: 'fixed' })), s('svg', { viewBox: `0 0 ${w} 42`, height: 42, role: 'img', 'aria-label': `It is ${clock(day.time)}. ${fixAt === null ? 'There is no fix yet.' : `The fix is due at ${clock(fixAt)}.`}` }, s('path', { class: 'axis', d: `M0 14H${w}` }), Array.from({ length: Math.floor(to - from) + 1 }, (_, i) => s('path', { class: 'tick', d: `M${x(from + i)} ${i % 3 ? 11 : 8}V${i % 3 ? 17 : 20}` })), segments, fixAt === null ? null : s('path', { class: 'axis', d: `M${x(fixAt)} 4V24`, 'stroke-dasharray': '3 3', style: 'stroke:var(--i-head, #efe6cc)' }), day.breached === null ? null : s('path', { class: 'in', d: `M${x(day.breached) - 6} 0h12l-6 9z` }), s('path', { class: 'hand', d: `M${x(day.time)} 5V23` }), label(day.time, hh(day.time), 'now'), fixAt === null || near ? null : label(fixAt, `Fix ${hh(fixAt)}`)));
    }
    stage.append(panel, h('div', { class: 'levers', role: 'group', 'aria-label': 'Close or open a line' }, levers.map(l => l.el)), strip, note, counts, below);

    function lay() {
      if (box) hoursDrawn(); const next = panel.clientWidth >= 520; if (next === wide || !panel.clientWidth) return; wide = next;
      const W = wide ? 680 : 340, H = wide ? 214 : 226, gate = W * .46, end = W - (wide ? 104 : 86), join = W * .64, y = { checkout: wide ? 48 : 50, portal: wide ? 114 : 120, supplier: wide ? 180 : 190 };
      const way = { checkout: `M0 ${y.checkout}H${end}`, portal: `M0 ${y.portal}H${end}`, supplier: `M0 ${y.supplier}H${join - 40}L${join} ${y.portal}H${end}` };
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Line diagram. Checkout and the admin portal each run to payments through a switch. The supplier’s line joins the portal’s line after its switch.' });
      parts = {};
      for (const id of Object.keys(way)) svg.append(s('path', { class: 'rail', d: way[id] }));
      for (const id of Object.keys(way)) { parts[id] = { full: s('path', { class: `run ${id === 'checkout' ? 'ok' : 'risk'}`, d: way[id] }), short: s('path', { class: `run ${id === 'checkout' ? 'ok' : 'risk'}`, d: `M0 ${y[id]}H${gate - 12}` }) }; svg.append(parts[id].full, parts[id].short); }
      const names = { checkout: 'Customers', portal: wide ? 'Staff, and the internet' : 'Staff and internet', supplier: 'Supplier' };
      for (const id of Object.keys(way)) {
        const arm = s('path', { class: 'arm', d: 'M0 0H30' }); parts[id].arm = arm;
        svg.append(s('text', { x: 10, y: y[id] - 14, text: names[id] }), s('path', { d: `M${gate} ${y[id]}h30`, style: 'stroke:var(--i-plan, #080703)', 'stroke-width': 6 }), s('g', { transform: `translate(${gate} ${y[id]})` }, arm), s('circle', { class: 'pin', cx: gate, cy: y[id], r: 4 }), s('circle', { class: 'pin', cx: gate + 30, cy: y[id], r: 4 }));
      }
      const mid = (y.checkout + y.portal) / 2; svg.append(s('rect', { class: 'end', x: end, y: y.checkout - 22, width: W - end - 8, height: y.portal - y.checkout + 44, rx: 3 }), s('text', { class: 'dark', x: end + (W - end - 8) / 2, y: mid + 5, text: 'Payments' }));
      // The interlock itself: one mark for each condition that holds the portal's switch.
      parts.locks = box.locks().map((_, i) => s('rect', { class: 'lock', x: gate + 44 + i * 14, y: y.portal - 25, width: 8, height: 8, rx: 1 })); parts.met = s('text', { class: 'held', x: gate + 104, y: y.portal - 17 });
      parts.into = { checkout: s('path', { class: 'into', d: `M${end - 11} ${y.checkout - 6}l11 6-11 6z` }), portal: s('path', { class: 'into', d: `M${end - 11} ${y.portal - 6}l11 6-11 6z` }) };
      svg.append(...parts.locks, wide ? parts.met : '', ...Object.values(parts.into)); panel.replaceChildren(svg); draw();
    }
    function draw() {
      const { day } = box, runs = { checkout: box.checkoutRuns(), portal: day.open.portal, supplier: day.open.supplier };
      hoursDrawn();
      const safe = box.locks()[0].free && !day.over?.holding.length;
      if (parts) {
        const locks = box.locks(), met = locks.filter(l => l.free).length; parts.locks.forEach((mark, i) => mark.classList.toggle('free', locks[i].free)); parts.met.textContent = `${met} of ${locks.length} met`;
        parts.into.checkout.classList.toggle('held', !runs.checkout); parts.into.portal.classList.toggle('held', !runs.portal && !runs.supplier); parts.into.portal.classList.toggle('risk', runs.supplier && !locks[0].free || runs.portal && !safe);
      }
      if (parts) for (const id of Object.keys(runs)) { const p = parts[id]; p.full.classList.toggle('held', !runs[id]); p.short.classList.toggle('held', runs[id]); p.arm.classList.toggle('off', runs[id]); if (id === 'portal') for (const x of [p.full, p.short]) { x.classList.toggle('risk', !safe); x.classList.toggle('ok', safe); } }
      for (const l of levers) { l.el.setAttribute('aria-pressed', String(!day.open[l.id])); l.state.textContent = day.open[l.id] ? 'Open' : 'Closed'; l.el.disabled = !!day.over; l.el.classList.toggle('risk', day.open[l.id] && (l.id === 'portal' && !safe || l.id === 'supplier' && !box.locks()[0].free)); }
      const x = day.hours; counts.replaceChildren(...[[x.dangerous, 'portal open and unfixed'], [x.checkoutLost, 'checkout lost'], [x.byHand, 'refunds by hand']].map(([n, text]) => h('div', {}, h('b', { text: `${n} h` }), text)));
    }
    const register = () => box.day.register.length ? [h('h4', { text: 'The register' }), h('ol', { class: 'register' }, box.day.register.map(r => h('li', { class: r.bad ? 'bad' : '' }, h('time', { text: r.until ? `${clock(r.at).slice(0, 5)}–${clock(r.until).slice(0, 5)}` : clock(r.at).slice(0, 5) }), h('span', { text: r.text }))))] : [];

    function choices(refused) {
      const { day } = box, fixed = box.locks()[0].free;
      const jobs = h('div', { class: 'jobs' }, TASKS.map(t => { const done = day.done.includes(t.id) && t.id !== 'try'; return h('button', { type: 'button', disabled: done, onclick: () => spend(() => box.work(t.id)) }, h('span', { text: t.name }), h('span', { text: done ? 'Done' : hours(t.hours) })); }));
      const bar = h('div', { class: 'bar' });
      if (!fixed) bar.append(h('button', { type: 'button', class: 'soft', text: conditions.fix === null ? 'Wait until tomorrow' : 'Wait for the fix', onclick: () => spend(() => { box.wait(); return conditions.fix === null ? 'A day has passed and there is still no fix.' : 'The fix is verified on every running copy.'; }) }));
      if (fixed || day.time >= 33) bar.append(h('button', { type: 'button', class: 'soft', text: day.open.portal ? 'Hand over the day' : 'Leave it closed and hand over', onclick: () => { box.handOver(); finish(); } }));
      const locks = refused ? [h('ul', { class: 'locks' }, box.locks().map(l => h('li', { 'data-free': l.free, text: l.free ? l.freed : l.held }))), h('div', { class: 'bar' }, h('button', { type: 'button', class: 'soft', text: 'Open it anyway', onclick: () => { box.lever('portal', { force: true }); finish(); } }))] : [];
      below.replaceChildren(...locks, h('h4', { text: 'Put the team to work' }), jobs, bar, ...register());
    }
    const tell = text => { note.textContent = text; };
    // The work list is long on a phone. Bring the box back into view so that its effect can be seen.
    const look = () => { if (note.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); };
    async function spend(run) {
      if (busy) return; busy = true; look();
      const was = box.day.breached, before = box.locks()[0].free, found = run(); panel.classList.add('working'); draw(); await pause(700); if (signal.aborted) return;
      panel.classList.remove('working'); busy = false;
      const came = was === null && box.day.breached !== null ? `At ${clock(box.day.breached)} somebody came in through the admin portal. ` : '';
      tell(`${came}${found}${!before && box.locks()[0].free && !/fix is verified/.test(found) ? ' The fix is now verified on every running copy.' : ''}${box.locks()[0].free && !box.day.open.portal ? ' Open the portal when you think it can.' : ''}`);
      choices(); record(note.textContent);
    }
    function pull(id) {
      if (busy) return;
      const r = box.lever(id), lever = levers.find(l => l.id === id).el;
      if (!r.moved) {
        lever.classList.remove('stuck'); void lever.offsetWidth; lever.classList.add('stuck');
        tell(`The portal stays closed. ${r.holding.length === 1 ? 'One thing is' : `${['', '', 'Two', 'Three', 'Four'][r.holding.length]} things are`} holding it.`); choices(true); record(note.textContent); return;
      }
      draw();
      if (box.day.over) { finish(); return; }
      const open = box.day.open[id];
      tell({ checkout: open ? 'Customers can pay again.' : 'Nobody can buy anything now.', supplier: open ? 'The supplier is connected again.' : 'The supplier is cut off. Support requests will have to wait.', portal: conditions.separate ? 'The portal is closed and checkout carries on. Refunds go by hand from now.' : 'The portal is closed. Checkout ran through it, so checkout has stopped too.' }[id]);
      choices(); record(note.textContent);
    }
    function finish() {
      const { day } = box, { how, holding } = day.over, gain = [];
      draw(); look();
      if (day.breached !== null) gain.push(`Somebody came in at ${clock(day.breached)}. ${day.done.includes('rebuild') && day.done.includes('credentials') ? 'They have been put out, and what they did in between is a separate investigation.' : 'The fix does not put them out again.'}`);
      if (how === 'released') gain.push(`The portal is open again at ${clock(day.time)}, and you can say why. ${day.hours.checkoutLost ? '' : 'Checkout never stopped. '}${day.done.includes('logs') ? '' : 'Nobody read the nine days of logs there are, and somebody should.'}`);
      if (how === 'forced') gain.push('You opened it against the conditions. If nobody was inside before nine, you have saved some refunds by hand. If somebody was, these are still true:');
      if (how === 'handed-over') gain.push(day.open.portal ? 'The portal is fixed, and it was never closed. These are still true:' : holding.length ? 'The portal stays closed tonight. The next shift needs to know why:' : 'Nothing holds it closed now. The next shift can open the portal.');
      const line = gain.join(' '); tell(line); say(line);
      const untried = day.hours.byHand && !day.done.includes('try') ? h('p', { text: 'You never tried the closed route from outside, so the closed hours above are an assumption.' }) : null;
      below.replaceChildren(...[holding.length ? h('ul', { class: 'locks' }, holding.map(l => h('li', { text: l.held }))) : null, untried, h('div', { class: 'bar' }, h('button', { type: 'button', class: 'act', text: 'Run the day again', onclick: begin })), ...register(), ...another()].filter(Boolean));
      record(line);
    }
    const another = () => {
      const pick = (name, key, list) => { const options = list.some(([v]) => v === conditions[key]) ? list : [...list, [conditions[key], `At ${clock(NOTICE + conditions[key])}`]]; return h('label', {}, name, h('select', { onchange: e => { conditions[key] = JSON.parse(e.target.value); } }, options.map(([v, text]) => h('option', { value: JSON.stringify(v), selected: conditions[key] === v, text })))); };
      return [h('h4', { text: 'Or change the day first' }), h('div', { class: 'change' }, pick('The fix arrives', 'fix', [[3, 'At noon'], [12, 'At 21:00'], [null, 'There is none yet']]), pick('An attack is assumed', 'harm', [[1, 'At 10:00'], [3, 'At noon'], [8, 'At 17:00']]), pick('Checkout and the portal', 'separate', [[true, 'Can be separated'], [false, 'Share one route']]))];
    };
    const record = text => prove(evidence({ box, conditions: { ...conditions }, made: made(), interpretation: text }));
    function begin() { clearProof(); box = openDay(conditions); track = [[NOTICE, true]]; tell('The notice came at 09:00. All three lines are open. Every hour from here is yours to spend.'); draw(); choices(); }
    begin();
    const watch = new ResizeObserver(() => requestAnimationFrame(lay)); watch.observe(panel); signal.addEventListener('abort', () => watch.disconnect()); lay();
  },
};

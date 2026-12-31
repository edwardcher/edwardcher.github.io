/* The cost of discontinuity: a short practice, three rounds, and what happened. Below it, a breadcrumb for real work. */
import { INK, animate, ease } from '../strands.mjs';
import { BREAK, CHANGES, CONDITIONS, FIELDS, JARS, after, markdown, noteCheck, plan, result, round } from './rules.mjs';

const sec = ms => `${(ms / 1000).toFixed(1)} s`, GAP = 260;                 // a blank moment, so that a double tap cannot skip a change
const draft = {};                                                         // in this page only
const TOKEN = { leaf: 'M0 9C-1 2 1-4 0-9C7-6 9 3 0 9C-9 3-7-6 0-9', stone: 'M-9 3C-10-4-3-8 3-6S11 1 8 5S-7 8-9 3Z', seed: 'M0-9C5-4 6 3 0 9C-6 3-5-4 0-9ZM0-4V4' };

export default {
  id: 'discontinuity', version: '1.0.0', label: 'LAB_ / The cost of discontinuity', method: 'operation',
  question: 'What does an interruption take from you, and what can a note give back?',
  lead: 'Three closed jars. Eight small changes in each round. Keep the counts in your head, and take the time you need.',
  scenario: {},
  assumptions: ['All three rounds use the same step sizes, and every jar changes before and after the middle. The order of the rounds is drawn at random.', 'Time runs from the moment a change is shown until you go on. Time spent on the interruption and on the note is kept apart.'],
  limits: ['You get better as you go, so later rounds have an advantage. Repeating the lab gives you another order.', 'Three numbers for half a minute is a small thing to hold. Real work is larger, lasts longer and has reasons in it.', 'One reader and three rounds cannot show an effect. They can show you what it felt like, and what you did.'],
  css: `${INK}
:host { --tone: #72e9b5; --second: #e6b86b; }
.where { font-size: 14px; color: var(--i-quiet, #9dada5); margin: 0 0 4px; } .title { font-size: clamp(1.12rem, 3.5cqi, 1.36rem); line-height: 1.34; font-weight: 640; color: var(--i-head, #f1f5f3); margin: 0 0 8px; outline: 0; text-wrap: balance; }
.jar { stroke: var(--i-head, #f1f5f3); stroke-width: 1.7; } .jar .fine { stroke-width: .8; opacity: .5; } .jar .lid { fill: var(--i-ground, #000); } .jar text { fill: var(--i-head, #f1f5f3); stroke: none; font-size: 15px; text-anchor: middle; font-weight: 600; } .jar .count { font-size: 34px; font-weight: 680; } .jar.idle { opacity: .5; } .jar { transition: opacity .3s; } .tok { stroke: var(--tone); stroke-width: 1.8; fill: var(--i-ground, #000); } .tok.out { stroke: var(--second); }
.change { min-height: 2.9em; font-size: clamp(1.4rem, 5cqi, 1.9rem); font-weight: 660; line-height: 1.3; text-align: center; color: var(--i-head, #f1f5f3); margin: 14px 0 10px; outline: 0; } .change small { display: block; font-size: 15px; font-weight: 400; color: var(--i-body2, #b3c0ba); }
.go { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; } .mid { justify-content: center; } .big { min-width: 104px; min-height: calc(var(--tap) + 4px); padding: 4px 14px; border: 1.5px solid var(--tone); border-radius: 8px; background: none; color: var(--i-head, #f1f5f3); font-weight: 650; }
.note { border-left: 3px solid var(--second); padding: 2px 0 2px 14px; color: var(--i-head, #f1f5f3); white-space: pre-wrap; } label.box { display: block; font-weight: 620; color: var(--i-head, #f1f5f3); } textarea { display: block; width: 100%; min-height: 60px; margin-top: 6px; padding: 9px 12px; border: 1.5px solid var(--i-edge, #55665e); border-radius: 6px; background: transparent; color: var(--i-head, #f1f5f3); font-size: 16px; line-height: 1.45; resize: vertical; }
.counts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; } .counts > div { text-align: center; } .counts b { display: block; margin-bottom: 6px; color: var(--i-head, #f1f5f3); } .counts output { display: block; font-size: 32px; font-weight: 680; color: var(--i-head, #f1f5f3); font-variant-numeric: tabular-nums; } .pair { display: flex; justify-content: center; gap: 8px; } .pair button { width: var(--tap); height: var(--tap); padding: 0; border: 1.5px solid var(--i-edge, #55665e); border-radius: 50%; background: none; font-size: 19px; line-height: 1; color: var(--i-head, #f1f5f3); }
.wrap { overflow-x: auto; } table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; } :is(th, td) { padding: 10px 10px 10px 0; text-align: left; border-top: 1px solid var(--i-line, #ffffff24); vertical-align: top; } thead th { border: 0; font-size: 14.5px; color: var(--i-head, #f1f5f3); } tbody th { font-weight: 400; color: var(--i-body2, #b3c0ba); } td { color: var(--i-head, #f1f5f3); font-weight: 600; }
.fine { font-size: 14.5px; color: var(--i-body2, #b3c0ba); max-width: 66ch; } .own { margin-top: 26px; border-top: 1px solid var(--i-line, #ffffff24); } .own summary { cursor: pointer; padding: 14px 0; font-weight: 640; color: var(--i-head, #f1f5f3); } .own label { display: block; margin: 12px 0 0; color: var(--i-body2, #b3c0ba); font-size: 14.5px; } .own label b { color: var(--i-head, #f1f5f3); font-size: 16px; margin-right: 8px; }
`,
  view({ stage, h, s, scenario, publish, say, calm, signal }) {
    const clock = scenario.now ?? (() => performance.now()), game = h('div'), button = (text, run, kind = 'act') => h('button', { class: kind, type: 'button', text, onclick: run });
    let seed = scenario.seed ?? crypto.getRandomValues(new Uint32Array(1))[0], turn = 0, rounds, results, away = false;
    const left = () => { away = true; }; addEventListener('blur', left, { signal }); document.addEventListener('visibilitychange', () => { if (document.hidden) left(); }, { signal });
    const show = (where, title, ...nodes) => { const head = h('p', { class: 'title', tabIndex: -1, text: title }); game.replaceChildren(h('p', { class: 'where', text: where }), head, ...nodes); head.focus({ preventScroll: true }); if (game.getBoundingClientRect().top < 0) game.scrollIntoView({ block: 'start' }); say(title); };

    /* The jars. Closed while you count: a token falls in or rises out, and the lid keeps the total to itself. */
    function shelf(counts = null) {
      const svg = s('svg', { class: 'art', viewBox: '0 0 600 190', 'aria-hidden': 'true' }), groups = JARS.map((j, i) => s('g', { class: 'jar', transform: `translate(${110 + i * 190} 172)` },
        s('path', { class: 'lid', d: 'M-40 0C-50-2-52-14-52-28V-66C-52-82-42-86-34-92V-100H34V-92C42-86 52-82 52-66V-28C52-14 50-2 40 0Z' }), s('path', { class: 'fine', d: 'M-44-30V-64M-38-14V-74M44-30V-64M38-14V-74M-34-96H34M-52-52C-30-46 30-46 52-52' }), counts ? s('text', { class: 'count', y: -34, text: counts[i] }) : s('path', { class: 'tok', style: 'opacity:.85', transform: 'translate(0 -44) scale(1.5)', d: TOKEN[j.key] }), s('path', { class: 'lid', d: 'M-38-100V-110H38V-100Z' }), s('text', { y: 17, text: j.name }))), air = s('g');
      svg.append(...groups, air);
      return { svg, drop(c) {
        groups.forEach((g, i) => g.classList.toggle('idle', i !== c.jar)); const n = Math.abs(c.by), x = 110 + c.jar * 190, tokens = Array.from({ length: n }, () => s('path', { class: `tok${c.by < 0 ? ' out' : ''}`, d: TOKEN[JARS[c.jar].key] })); air.replaceChildren(...tokens);
        animate(t => tokens.forEach((p, i) => { const u = ease(t); p.setAttribute('transform', `translate(${x + (i - (n - 1) / 2) * 30} ${c.by > 0 ? 8 + 26 * u : 52 - 34 * u}) scale(1.15)`); }), { ms: 420, calm: calm(), signal });
      } };
    }
    const words = c => `${Math.abs(c.by)} ${JARS[c.jar].name.toLowerCase().slice(0, Math.abs(c.by) === 1 ? (JARS[c.jar].key === 'leaf' ? 0 : -1) : undefined) || 'leaf'} ${c.by > 0 ? (Math.abs(c.by) === 1 ? 'goes in' : 'go in') : (Math.abs(c.by) === 1 ? 'comes out' : 'come out')}`;

    /* Changes from..to, one press each. Resolves with their times. */
    function changes(where, r, from, to, note) {
      return new Promise(done => {
        const jars = shelf(), text = h('p', { class: 'change', tabIndex: -1 }), next = button('Next', step), times = []; let i = from, shown;
        show(where, from ? 'You are back. Go on counting.' : 'Keep the three counts in your head.', note ? h('p', { class: 'note', text: `Your note: ${note}` }) : '', jars.svg, text, h('div', { class: 'go mid' }, next));
        function put() { const c = r.changes[i]; text.replaceChildren(words(c), h('small', { text: `Change ${i + 1} of ${r.changes.length}` })); jars.drop(c); say(words(c)); next.disabled = false; shown = clock(); }
        function step() { times.push(clock() - shown); next.disabled = true; if (++i === to) return done(times); text.replaceChildren(); setTimeout(() => { if (!signal.aborted) { put(); next.focus({ preventScroll: true }); } }, GAP); }
        put(); next.focus({ preventScroll: true });
      });
    }
    const opening = (where, r) => new Promise(done => show(where, 'This is where the jars start. Then they close.', shelf(r.start).svg, h('div', { class: 'go mid' }, button('Close the jars', done))));
    const between = (where, list) => new Promise(done => { let i = 0; const go = () => { if (i === list.length) return done(); const [a, b] = list[i++]; show(`${where}: an interruption, ${i} of ${list.length}`, 'Somebody needs a quick answer. Odd or even?', h('p', { class: 'change', text: `${a} + ${b}` }), h('div', { class: 'go mid' }, ['Odd', 'Even'].map(t => button(t, go, 'big')))); }; go(); });
    const noting = where => new Promise(done => { const area = h('textarea', { rows: 2, maxLength: 160 }), from = clock(); show(where, 'An interruption is coming. Leave yourself a note.', h('label', { class: 'box' }, 'Whatever will help you to go on', area), h('div', { class: 'go' }, button('Leave the note', () => done({ text: area.value.trim(), ms: clock() - from })))); area.focus({ preventScroll: true }); });
    const asking = where => new Promise(done => { const v = [0, 0, 0], outs = JARS.map(() => h('output', { text: '0' })), set = (i, by) => { v[i] = Math.min(9, Math.max(0, v[i] + by)); outs[i].textContent = v[i]; }; show(where, 'What is in the jars now?', h('div', { class: 'counts' }, JARS.map((j, i) => h('div', { role: 'group', 'aria-label': j.name }, h('b', { text: j.name }), outs[i], h('div', { class: 'pair' }, h('button', { type: 'button', text: '−', 'aria-label': `One fewer: ${j.name}`, onclick: () => set(i, -1) }), h('button', { type: 'button', text: '+', 'aria-label': `One more: ${j.name}`, onclick: () => set(i, 1) }))))), h('p', { class: 'fine', style: 'margin-top:14px', text: 'If you have lost count, give your best guess.' }), h('div', { class: 'go' }, button('Open the jars', () => done(v)))); });

    function intro() { game.replaceChildren(shelf().svg, h('p', { class: 'fine', style: 'margin-top:14px', text: 'A practice with four changes comes first. Then three rounds: one in peace, one with a sudden interruption, one with time for a note. Nobody sees the result but you.' }), h('div', { class: 'go' }, button('Practise', practise), button('Skip the practice', begin, 'soft'))); }
    async function practise() { const full = round(seed ^ 0x5a5a), r = { ...full, changes: full.changes.slice(0, 4) }; await opening('Practice', r); await changes('Practice', r, 0, 4); const v = await asking('Practice'), want = after(r); show('Practice', v.every((x, i) => x === want[i]) ? 'All three are right.' : 'This is what was in them.', shelf(want).svg, h('div', { class: 'go' }, button('Begin the three rounds', begin), button('Practise again', () => { seed = (seed + 77) | 0; practise(); }, 'soft'))); }
    async function begin() {
      rounds = plan(seed, turn); results = [];
      for (const [i, r] of rounds.entries()) {
        const where = `Round ${i + 1} of 3`; await new Promise(done => show(where, { steady: 'This round is yours. Nobody will interrupt.', sudden: 'In this round, somebody will interrupt you without warning.', noted: 'In this round, you may write a note before the interruption.' }[r.condition], h('div', { class: 'go' }, button('Show me the jars', done))));
        away = false; await opening(where, r); let note = null, times = await changes(where, r, 0, BREAK);
        if (r.condition === 'noted') note = await noting(where); if (r.condition !== 'steady') await between(where, r.sums);
        times = times.concat(await (r.condition === 'steady' ? changes(where, r, BREAK, CHANGES) : changes(where, r, BREAK, CHANGES, note?.text || null)));
        const given = await asking(where); results.push({ ...result(r, given, times), note, away, check: note ? noteCheck(note.text, r) : null });
      }
      finish();
    }
    function finish() {
      const by = Object.fromEntries(results.map(r => [r.condition, r])), cols = Object.keys(CONDITIONS).map(k => by[k]), row = (name, f) => h('tr', {}, h('th', { scope: 'row', text: name }), cols.map(r => h('td', { text: f(r) }))), n = by.noted, c = n.check;
      const text = `In peace you had ${by.steady.right} of 3 jars right, after the interruption ${by.sudden.right}, and with a note ${n.right}.`, went = r => `${r.pause >= 0 ? '+' : '−'}${sec(Math.abs(r.pause))}`;
      show('What happened', text, h('div', { class: 'wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: '' }), cols.map(r => h('th', { scope: 'col', text: CONDITIONS[r.condition].name })))), h('tbody', {},
        row('Jars right', r => `${r.right} of 3`), row('You said', r => r.given.join(', ')), row('They held', r => r.want.join(', ')), row('Time on the eight changes', r => sec(r.total)), row('The fifth change, against your usual', went), row('Time for the note', r => r.note ? sec(r.note.ms) : 'None'), row('Came', r => ['first', 'second', 'third'][results.indexOf(r)])))),
        h('p', { class: 'fine', style: 'margin-top:12px', text: `The fifth change is the one after the interruption. In the peaceful round it follows the fourth without a break, so it shows how much that number moves by itself.${cols.some(r => r.away) ? ' You left the page during a round, so its times mean little.' : ''}` }),
        h('p', { text: !n.note.text ? 'You left the note empty, so the third column had nothing to help it.' : c?.true ? `Your note said ${c.said.join(', ')}, and that was true. After it, you had only four changes to keep in mind.` : c ? `Your note said ${c.said.join(', ')}. At that moment the jars held ${c.held.join(', ')}. The note kept the mistake safe for you until you came back.` : 'Compare your note with the result. Did it hold what you needed, or what was easiest to write?' }),
        h('p', { class: 'fine', text: 'This is what happened once. The order, practice and the day all play a part.' }), h('div', { class: 'go' }, button('Again, in another order', () => { turn++; begin(); })));
      publish({ inputs: { seed, turn, order: rounds.map(r => r.condition) }, observations: results.map(({ note, check, ...r }) => ({ ...r, noteMs: note?.ms ?? null, noteWasTrue: check?.true ?? null })), interpretation: text });
    }

    const state = h('p', { class: 'fine', role: 'status', style: 'min-height:1.6em;margin:10px 0 0' }), by = h('textarea', { readOnly: true, hidden: true, 'aria-label': 'Your breadcrumb as Markdown' });
    async function copy() { try { await navigator.clipboard.writeText(markdown(draft)); state.textContent = 'Copied as Markdown.'; } catch { by.value = markdown(draft); by.hidden = false; by.focus(); by.select(); state.textContent = 'The browser did not allow copying. The text is selected below, ready to copy by hand.'; } }
    function save() { const url = URL.createObjectURL(new Blob([markdown(draft)], { type: 'text/markdown;charset=utf-8' })); h('a', { href: url, download: 'breadcrumb.md' }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000); state.textContent = 'Saved as breadcrumb.md.'; }
    stage.append(game, h('details', { class: 'own' }, h('summary', { text: 'Leave a breadcrumb for work of your own' }), h('p', { class: 'fine', text: 'It stays on this page and is gone when you leave, so copy or save it first.' }), FIELDS.map(f => h('label', {}, h('b', { text: f.name }), f.ask, h('textarea', { rows: 2, value: draft[f.key] ?? '', oninput: e => { draft[f.key] = e.target.value; by.hidden = true; state.textContent = ''; } }))), h('div', { class: 'go' }, button('Copy', copy), button('Save as Markdown', save, 'soft')), state, by)); intro();
  },
};

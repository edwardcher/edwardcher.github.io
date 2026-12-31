/* The part every article instrument shares: mounting, records and small drawing helpers.
   It knows nothing about any subject. An instrument is a plain object, described in docs/article-instruments.md.

   mount(host, instrument, options) puts it into any element, on any page:
     options.scenario   replaces parts of the instrument's own starting inputs
     options.clock      () => Date, for repeatable records
     options.label      false when the page already shows a heading of its own
     options.onResult   record => {}, called whenever there is a new result
   It returns { record(), restart(), unmount() }. The host also emits `instrument-result`. */
import { passed } from './lab.mjs';

export const RECORD_SCHEMA = 'edwardcher.instrument-record/1';

/* What actually happened, said once and the same way everywhere. */
export const METHODS = {
  operation: 'Real operations, carried out in this browser.',
  simulation: 'A simulation. The same inputs always give the same result.',
  imported: 'Evidence recorded earlier by a separate program.',
};

export function makeRecord(instrument, result, now) {
  return {
    schema: RECORD_SCHEMA,
    instrument: instrument.id,
    version: instrument.version,
    question: instrument.question,
    method: result.method ?? instrument.method,
    made: now.toISOString(),
    inputs: result.inputs,
    assumptions: instrument.assumptions,
    observations: result.observations,
    interpretation: result.interpretation,
    limits: instrument.limits,
  };
}

const NS = 'http://www.w3.org/2000/svg';
function build(node, props, children) {
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'text') node.textContent = v;
    else if (k in node && !(node instanceof SVGElement) && !k.includes('-') && k !== 'list' && k !== 'form') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(9).filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
export const h = (tag, props, ...children) => build(document.createElement(tag), props, children);
export const s = (tag, props, ...children) => build(document.createElementNS(NS, tag), props, children);

/* The colours have roles, so that an instrument whose host is marked data-adapts can take the page's Boardroom colours. Without them it is dark.
   An instrument that writes its colours as they are on the dark page says once what each of them is for, in `roles`: { head: '#f1f5f3 #fff', … }.
   Here every such colour becomes var(--i-<role>, <the colour itself>). The dark page sets no --i- colour, so it draws exactly what is written. */
export function named(css, roles = {}) {
  const role = new Map(Object.entries(roles).flatMap(([name, colours]) => colours.split(' ').map(c => [c, name])));
  return css.replace(/#[0-9a-f]{3,8}\b/gi, c => role.has(c) ? `var(--i-${role.get(c)}, ${c})` : c);
}

/* --tap is the height of a control: compact beside the words for a mouse, and 44px for a finger. */
const BASE = `
:host { --tap: 36px; } @media (pointer: coarse), (max-width: 700px) { :host { --tap: 44px; } }
:host { display: block; container-type: inline-size; margin: 2.2rem 0 2.6rem; color: var(--i-body, #d5ddd9); font: 400 16px/1.6 'Avenir Next', Avenir, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; overflow-wrap: break-word; text-align: start; -webkit-text-size-adjust: 100%; }
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
.eyebrow { font: 600 13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--tone, #72e9b5); margin: 0; }
.ask { font-size: clamp(1.35rem, 5cqi, 1.85rem); line-height: 1.22; letter-spacing: -.02em; font-weight: 640; color: var(--i-head, #f1f5f3); margin: .3rem 0 .5rem; text-wrap: balance; }
.lead { margin: 0 0 1.2rem; color: var(--i-body2, #b3c0ba); max-width: 60ch; }
p { margin: 0 0 .8rem; }
button, select, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; touch-action: manipulation; }
button:disabled { cursor: default; }
:focus-visible { outline: 2px solid var(--tone, #72e9b5); outline-offset: 3px; }
.act { min-height: var(--tap); padding: .3rem 1rem; border: 0; border-radius: 999px; background: var(--i-act, var(--tone, #72e9b5)); color: var(--i-on, #06110c); font-size: 15px; line-height: 1.35; font-weight: 600; }
.act:disabled { opacity: .45; }
.guess .act { background: var(--i-choice, var(--tone, #72e9b5)); color: var(--i-choice-ink, #06110c); box-shadow: inset 0 0 0 1.5px var(--i-choice-edge, transparent); } /* one of several answers, not the one thing to do */
.soft { min-height: var(--tap); padding: .3rem .9rem; font-size: 15px; line-height: 1.35; border: 1px solid var(--i-edge, #3c4a44); border-radius: 999px; background: none; color: var(--i-body, #d5ddd9); }
.soft:hover { border-color: var(--tone, #72e9b5); }
.about { margin-top: 1.4rem; font-size: 14px; color: var(--i-quiet, #9dada5); display: flex; flex-wrap: wrap; gap: .1rem 1.3rem; align-items: baseline; }
.about details { flex: 1 1 14rem; min-width: 0; }
.about summary { cursor: pointer; padding: 11px 0; color: var(--i-body2, #b9c6bf); }
.about h4 { margin: .7rem 0 .15rem; font-size: 14px; color: var(--i-body, #d5ddd9); }
.about ul { margin: 0; padding-left: 1.1rem; }
.about .link { min-height: var(--tap); border: 0; background: none; padding: 0; color: var(--i-body2, #b9c6bf); text-decoration: underline; text-decoration-color: var(--i-edge, #55665e); text-underline-offset: .25em; font-size: 14px; }
.proof { border-top: 1px solid var(--i-line, #ffffff24); margin-top: 1.8rem; font-size: 15px; } .proof > summary, .method > summary { cursor: pointer; padding: 13px 0; color: var(--i-head, #e6ebe8); font-weight: 600; }
.proof summary b { font-weight: 600; color: var(--i-good, #8fe0b3); } .proof summary b.bad { color: var(--i-bad, #ff9f8f); } .proof h4, .method h4 { margin: 1rem 0 .3rem; font-size: 15px; color: var(--i-head, #e6ebe8); }
.proof ol { list-style: none; margin: 0; padding: 0; } .proof li { display: grid; grid-template-columns: 5.4rem 1fr auto; gap: 0 12px; padding: 7px 0; border-top: 1px solid var(--i-line, #ffffff14); line-height: 1.4; font-size: 14.5px; } .proof li span:first-child { color: var(--i-quiet, #9dada5); } .proof li b { font-weight: 600; color: var(--i-good, #8fe0b3); } .proof li[data-bad] b { color: var(--i-bad, #ff9f8f); }
.proof details { border-top: 1px solid var(--i-line, #ffffff14); } .proof details summary { cursor: pointer; padding: 11px 0; font-size: 14.5px; color: var(--i-body, #c9d3ce); } .proof details small { color: var(--i-quiet, #9dada5); margin-left: .5em; } .proof pre { margin: 0 0 12px; padding: 12px; max-height: 320px; overflow: auto; background: var(--tech-ground, #0c100f); border-radius: 8px; font: 12.5px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--tech-ink, #c9d8d1); white-space: pre-wrap; overflow-wrap: anywhere; }
.method { border-top: 1px solid var(--i-line, #ffffff24); font-size: 15px; } .method dl { margin: 0 0 1rem; display: grid; gap: 2px 18px; } .method dt { color: var(--i-quiet, #9dada5); font-size: 14px; margin-top: 8px; } .method dd { margin: 0; color: var(--i-body, #c9d3ce); line-height: 1.5; } .method dd p { margin: 0 0 3px; } @container (min-width: 560px) { .method dl { grid-template-columns: 9rem 1fr; } .method dt { margin: 0; } .method dd { margin-bottom: 8px; } }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; } }
@media print { .about .link, .act, .soft { display: none; } }
`;

export function mount(host, instrument, options = {}) {
  const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const clock = options.clock ?? (() => new Date());
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let last = null, session = null;

  // Page shortcuts look at the event target, which from outside is this host. While somebody types, say so.
  const typing = on => on ? host.setAttribute('contenteditable', 'false') : host.removeAttribute('contenteditable');
  const field = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  shadow.addEventListener('focusin', e => typing(field(e)));
  shadow.addEventListener('focusout', () => typing(false));

  function start() {
    session?.abort();
    session = new AbortController();
    last = null;
    const live = h('p', { class: 'sr', role: 'status' }), stage = h('div', { class: 'stage' }), proof = h('div'), { contract } = instrument; let turn = 0;
    const save = h('button', { class: 'link', type: 'button', disabled: true, text: 'Save the record', onclick: () => download(last) });
    shadow.replaceChildren(
      h('style', { text: BASE + named(instrument.css, instrument.roles) }),
      options.label === false ? '' : h('p', { class: 'eyebrow', text: instrument.label }),
      h('h3', { class: 'ask', text: instrument.question }),
      h('p', { class: 'lead', text: instrument.lead }),
      stage, live, proof, contract ? method(instrument) : '',
      h('footer', { class: 'about' },
        contract ? h('p', { style: 'flex:1 1 14rem;margin:0', text: METHODS[instrument.method] }) : h('details', {}, h('summary', { text: METHODS[instrument.method] + ' What it assumes, and what it cannot show' }),
          h('h4', { text: 'It assumes' }), h('ul', {}, instrument.assumptions.map(t => h('li', { text: t }))),
          h('h4', { text: 'It cannot show' }), h('ul', {}, instrument.limits.map(t => h('li', { text: t })))),
        h('button', { class: 'link', type: 'button', text: 'Start again', onclick: () => { start(); shadow.querySelector('.ask').scrollIntoView({ block: 'nearest' }); } }), save));
    const done = record => { last = record; save.disabled = false; host.dispatchEvent(new CustomEvent('instrument-result', { detail: last, bubbles: true })); options.onResult?.(last); };
    instrument.view({
      stage, h, s, signal: session.signal,
      scenario: { ...instrument.scenario, ...options.scenario },
      calm: () => calm.matches,
      say: text => { live.textContent = text; },
      pause: ms => new Promise(done => setTimeout(done, calm.matches ? 0 : ms)),
      publish: result => done(makeRecord(instrument, result, clock())),
      /* A lab hands over its evidence record, or the promise of one. Only the latest counts. */
      async prove(evidence) {
        const mine = ++turn, record = await evidence; if (mine !== turn || session.signal.aborted) return null;
        const open = proof.querySelector('.proof')?.open; proof.replaceChildren(evidencePanel(record, open)); done(record); return record;
      },
      clearProof() { turn++; proof.replaceChildren(); },
      made: () => clock(),
    });
  }
  start();
  return { record: () => last, restart: start, unmount() { session.abort(); shadow.replaceChildren(h('slot')); typing(false); } };
}

/* What the run did, for somebody who wants to check it: the cases, then each artefact as it was. */
function evidencePanel(record, open) {
  const good = passed(record.cases), all = record.cases.length, yes = v => v === true ? 'yes' : v === false ? 'no' : String(v), from = { execution: 'made by this run', fixture: 'written in advance', participant: 'supplied by you' };
  return h('details', { class: 'proof', open: open || null }, h('summary', {}, 'Evidence: ', h('b', { class: good === all ? '' : 'bad', text: `${good} of ${all} checks came out as they must` })),
    h('ol', {}, record.cases.map(c => h('li', { 'data-bad': c.expected !== c.observed || null }, h('span', { text: { control: 'Control', negative: 'Must fail', case: 'This run' }[c.kind] }), h('span', { text: c.name }), h('b', { text: yes(c.observed) })))),
    record.upstream.length ? [h('h4', { text: 'Relies on another lab' }), record.upstream.map(u => h('p', { text: `The ${u.lab} lab, ${u.origin}. ${u.checked.join(' ')}` }))] : '',
    h('h4', { text: 'What passed between them' }), record.artefacts.map(a => h('details', {}, h('summary', {}, a.name, h('small', { text: from[a.origin] })), h('pre', { tabIndex: 0, text: typeof a.value === 'string' ? a.value : JSON.stringify(a.value, null, 2) }))));
}
function method({ contract: c, assumptions, limits }) {
  const many = list => list.map(t => h('p', { text: t })), row = (name, value) => [h('dt', { text: name }), h('dd', {}, Array.isArray(value) ? many(value) : value)];
  return h('details', { class: 'method' }, h('summary', { text: 'Method, scope and how to repeat it' }), h('dl', {},
    row('Environment', c.environment), row('It needs', c.prerequisites), row('What runs', c.operation), row('Control', c.control), row('Must fail', c.negatives), row('It establishes', c.establishes), row('It leaves open', [...c.leavesOpen, ...limits]), row('It assumes', assumptions), row('To repeat it', c.repeat)));
}

function download(record) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2) + '\n'], { type: 'application/json' }));
  h('a', { href: url, download: `${record.instrument ?? record.lab}-record.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Follow a mouse, pen or finger across an element. `move` receives the place inside it, from 0 to 1.
   A finger that is only scrolling past changes nothing: it has to tap, or to set off sideways. */
export function drag(element, move, signal) {
  const at = e => { const b = element.getBoundingClientRect(); move(Math.min(1, Math.max(0, (e.clientX - b.x) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.y) / b.height))); };
  let held = null, from = null, going = false;
  const on = (type, run) => element.addEventListener(type, run, { signal });
  on('pointerdown', e => { if (e.button || held !== null) return; held = e.pointerId; from = e; going = e.pointerType !== 'touch'; element.setPointerCapture(held); if (going) at(e); });
  on('pointermove', e => {
    if (e.pointerId !== held) return;
    const x = Math.abs(e.clientX - from.clientX), y = Math.abs(e.clientY - from.clientY);
    if (going ||= x > 6 && x > y) at(e);
  });
  on('pointerup', e => { if (e.pointerId !== held) return; if (!going && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) < 7) at(e); held = null; });
  on('pointercancel', e => { if (e.pointerId === held) held = null; });
}

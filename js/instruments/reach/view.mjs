/* The Next Shell: a break-in traced over a schematic. It goes wherever a permission and a network path are both open. */
import { NAMES, after, business } from './rules.mjs';
import { contract, record } from './lab.mjs';

const TANKS = {
  service: { lines: ['Order service'], wide: [80, 200], narrow: [180, 44] },
  orders: { lines: ['Orders and', 'catalogue'], action: 'publish-order', wide: [612, 52], narrow: [54, 196] },
  customers: { lines: ['Customer', 'records'], action: 'read-customers', wide: [612, 164], narrow: [54, 452] },
  secrets: { lines: ['Secrets store'], action: 'read-secrets', wide: [318, 330], narrow: [282, 222] },
  refunds: { lines: ['Refunds'], action: 'issue-refund', wide: [612, 276], narrow: [181, 452] },
  deploy: { lines: ['Code in every', 'service'], action: 'replace-images', wide: [612, 388], narrow: [308, 452] },
};
const CHANNELS = [
  { to: 'orders', from: 'service', gates: [['may', 'publish-order', .3, -46, -14]], wide: 'M150 178C300 178 330 52 542 52', narrow: 'M150 74C150 120 54 110 54 164' },
  { to: 'customers', from: 'service', gates: [['may', 'read-customers', .3, 0, 32], ['net', 'data', .8, 0, 32]], wide: 'M150 200C330 200 380 164 542 164', narrow: 'M176 74C176 250 60 280 54 420' },
  { to: 'secrets', from: 'service', gates: [['may', 'read-secrets', .5, -56, 20]], wide: 'M100 232C110 300 170 330 248 330', narrow: 'M212 74C212 130 282 120 282 190' },
  { to: 'refunds', from: 'secrets', gates: [['net', 'payments', .72, -8, -22]], wide: 'M388 318C470 312 470 276 542 276', narrow: 'M262 254C262 330 181 330 181 420' },
  { to: 'deploy', from: 'secrets', gates: [['net', 'management', .72, -8, 34]], wide: 'M388 342C470 348 470 388 542 388', narrow: 'M300 254C300 330 308 330 308 420' },
];
const SIZE = { wide: [700, 436, 140, 64], narrow: [362, 494, 104, 64] };
const COUNT = ['None', 'One', 'Two', 'All three'], list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const SHORT = { 'read-customers': 'the customer records', 'issue-refund': 'refunds', 'replace-images': 'the code in every service' };

export default {
  id: 'reach', version: '2.2.1', contract, label: 'LAB_ / One shell, three architectures', method: 'simulation',
  question: 'An intruder is inside the order service. How far do they get?',
  lead: 'Every line passes a permission, a network path or both. The intruder gets through where all of them are open.',
  scenario: { model: '/identity/the-next-shell/model.json', design: 'inherited' },
  assumptions: [
    'The intruder starts with code running inside the service, whatever the vulnerability was called.',
    'An action works only if an identity they hold is allowed it and the network reaches it.',
    'A copied credential works from another place until somebody revokes it.',
    'A replaced credential is taken again while the shell runs and can still open the store.',
  ],
  limits: [
    'Every service, permission and zone is invented. Replace model.json with one service of your own.',
    'It runs no exploit and tests no real network.',
    'It does not estimate how likely an attack is, or how an intruder might get around a gate.',
  ],
  roles: { plan: '#080404', grid: '#ff66750c', frame: '#4d3531', card: '#0d0807', wire: '#7a5f5b #8d716c #5f4d49', line: '#2c2526', edge: '#5d5052', seg: '#12090b', 'seg-ink': '#dccfd0', 'seg-edge': '#7d4a52', hover: '#241115', picked: '#7a2733', 'picked-ink': '#fff6f5', switch: '#b84a58', 'switch-knob': '#fffafa #0c1a14', choice: '#ff6675', 'choice-ink': '#1c080b', 'choice-rest': '#f1dcdc', 'choice-edge': '#8f5a62', result: '#1c0f12', stop: '#ff6a52 #a5594c', flood: '#4a1710', amber: '#ffb03b', bad: '#ffc9a0', head: '#f6efee #f4f7f8 #f1f5f3 #e9d8d4', body2: '#c9bfc0', quiet: '#cbb6b2 #a8999a #b3a8aa', off: '#3a3234', knob: '#bdb1b3', good: '#8fd6b4' },
  css: `
:host { --tone: #ff6675; --round: 7px; }
.estate { border: 1px solid #4d3531; border-radius: 4px; background-color: #080404; background-image: linear-gradient(#ff66750c 1px, transparent 1px), linear-gradient(90deg, #ff66750c 1px, transparent 1px); background-size: 22px 22px; } .estate svg { display: block; width: 100%; }
.bed { fill: none; stroke: #7a5f5b; stroke-width: 1.5; } .flow { fill: none; stroke: #ff6a52; stroke-width: 3; stroke-dasharray: 1 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset .75s linear, opacity .4s; } .flow.on { opacity: 1; } .flow.dry { opacity: .35; }
.tank rect.shell { fill: #0d0807; stroke: #8d716c; stroke-width: 1.5; } .tank .water { fill: #4a1710; opacity: 0; transition: opacity .3s; } .tank.full .water { opacity: 1; } .tank.full rect.shell { stroke: #ff6a52; stroke-width: 2; } .tank.used .water { opacity: .3; } .tank.used rect.shell { stroke: #a5594c; } .tank.leak rect.shell { stroke: #ffb03b; stroke-width: 2.5; stroke-dasharray: 6 4; }
.tank text { fill: #f6efee; font: 600 15px 'Avenir Next', system-ui, sans-serif; text-anchor: middle; } .tank text.now { font: 500 12.5px 'Avenir Next', system-ui, sans-serif; fill: #ffc9a0; }
.post { stroke: #e9d8d4; stroke-width: 3.5; } .leaf { stroke: #f4f7f8; stroke-width: 6; } .gate:not(.shut) .leaf { visibility: hidden; } .gate text { fill: #cbb6b2; font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; paint-order: stroke; stroke: #080404; stroke-width: 5px; } .gate.shut text { fill: #f4f7f8; }
.tank.missed rect.shell { stroke: #5f4d49; } .tank.missed text { fill: #a8999a; }
.sets { display: inline-flex; max-width: 100%; margin: 16px 0 10px; border: 1px solid #7d4a52; border-radius: var(--round); overflow: hidden; } .sets button { min-height: var(--tap); padding: 4px 16px; font-size: 15px; line-height: 1.35; background: #12090b; color: #dccfd0; border: 0; border-radius: 0; } .sets button + button { border-left: 1px solid #7d4a52; }
.sets button:hover { background: #241115; } .sets button[aria-pressed=true] { background: #7a2733; color: #fff6f5; font-weight: 640; } .sets button:focus-visible { outline-offset: -4px; outline-color: currentColor; } @container (max-width: 420px) { .sets { display: flex; } .sets button { flex: 1 1 auto; padding-inline: 8px; } }
h4 { margin: 18px 0 2px; font-size: 17px; color: #f1f5f3; } .gates { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 0 28px; } .gates label { display: flex; justify-content: space-between; align-items: center; gap: 14px; min-height: calc(var(--tap) + 4px); border-bottom: 1px solid #2c2526; font-size: 15px; line-height: 1.35; cursor: pointer; padding: 3px 0; }
.gates input { appearance: none; -webkit-appearance: none; flex: none; width: 38px; height: 22px; margin: 0; border-radius: 11px; background: #3a3234; position: relative; transition: background .15s; } .gates input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #bdb1b3; transition: transform .15s; } .gates input:checked { background: #b84a58; } .gates input:checked::after { transform: translateX(16px); background: #fffafa; }
.gates.stops input:checked { background: #8fd6b4; } .gates.stops input:checked::after { background: #0c1a14; }
.guess { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; } .guess button { min-height: var(--tap); padding: 4px 16px; font-size: 15px; line-height: 1.35; font-weight: 600; background: none; color: #f1dcdc; border: 1px solid #8f5a62; border-radius: var(--round); }
@container (max-width: 420px) { .guess button { padding-inline: 11px; } }
.guess button:hover { background: #241115; border-color: var(--tone); } .guess button[aria-pressed=true] { background: #ff6675; border-color: #ff6675; color: #1c080b; }
.results:not(:empty) { margin-top: 16px; padding: 2px 18px 16px; background: #1c0f12; border-left: 3px solid var(--tone); border-radius: var(--round); }
.proof, .method { border-top: 0; } .proof, .method { margin-top: 28px; } div:not(:empty) + .method { margin-top: 0; } .about .link { padding: 3px 12px; border: 1px solid #5d5052; border-radius: var(--round); text-decoration: none; } .about .link:not(:disabled):hover { border-color: var(--tone); } .about .link:disabled { opacity: .55; }
.verdict { font-size: 19px; line-height: 1.45; color: #f1f5f3; margin: 14px 0 8px; } .then { color: #c9bfc0; } .stops + .then { margin-top: 14px; } .tested { font-size: 14.5px; color: #b3a8aa; border-top: 1px solid #2c2526; padding-top: 14px; margin-top: 18px; } .tested a { color: inherit; }`,

  view({ stage, h, s, scenario, prove, clearProof, made, say, calm, signal }) {
    const note = h('p', { text: 'Fetching the model…' });
    stage.append(note);
    (async () => {
      const model = typeof scenario.model === 'string' ? await (await fetch(scenario.model, { signal })).json() : scenario.model;
      if (!signal.aborted) { note.remove(); build(model); }
    })().catch(error => { if (!signal.aborted) { note.textContent = 'The model could not be fetched, so there is nothing to run.'; console.warn(error); } });

    function build(model) {
      const arch = {}, stops = new Set(), all = ['app', 'data', 'payments', 'management'];
      let run = null, expected = null, shape = '', parts;
      const load = id => { const a = model.architectures[id]; arch[model.entry] = [...a[model.entry]]; arch.zones = [...a.zones]; };
      load(scenario.design);
      const frame = h('div', { class: 'estate' }), toggles = [];

      function lay() {
        const next = frame.clientWidth < 560 ? 'narrow' : 'wide';
        if (next === shape || !frame.clientWidth) return;
        shape = next;
        const [w, height, tw, th] = SIZE[shape]; parts = { flows: {}, tanks: {}, gates: [] };
        const svg = s('svg', { viewBox: `0 0 ${w} ${height}`, role: 'img', 'aria-label': 'The order service, with channels to orders, customer records and a secrets store, and from the secrets store to refunds and to the code in every service' });
        frame.replaceChildren(svg);
        for (const c of CHANNELS) { svg.append(s('path', { class: 'bed', d: c[shape] })); parts.flows[c.to] = svg.appendChild(s('path', { class: 'flow', d: c[shape], pathLength: 1 })); }
        for (const c of CHANNELS) {
          const path = parts.flows[c.to], total = path.getTotalLength();
          for (const [kind, key, t, lx, ly] of c.gates) {
            const p = path.getPointAtLength(total * t), q = path.getPointAtLength(total * t + 1), a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a);
            // Two posts stand either side of the line. A closed gate is a solid leaf between them.
            const across = (cls, from, to) => s('line', { class: cls, x1: p.x + dx * from, y1: p.y + dy * from, x2: p.x + dx * to, y2: p.y + dy * to });
            const name = shape === 'wide' ? s('text', { x: p.x + lx, y: p.y + ly, 'text-anchor': 'middle', text: kind === 'may' ? 'permission' : 'network' }) : null;
            const g = s('g', { class: 'gate' }, across('post', -15, -8), across('post', 8, 15), across('leaf', -9, 9), name);
            parts.gates.push({ kind, key, g }); svg.append(g);
          }
        }
        for (const [id, t] of Object.entries(TANKS)) {
          const [x, y] = t[shape], now = s('text', { class: 'now', x, y: y + 23 }), names = t.lines.map((line, i) => s('text', { x, y: y + (t.lines.length === 1 ? 0 : i * 17 - 9), text: line }));
          const g = s('g', { class: 'tank' }, s('rect', { class: 'shell', x: x - tw / 2, y: y - th / 2, width: tw, height: th, rx: 5 }), s('rect', { class: 'water', x: x - tw / 2 + 2, y: y - th / 2 + 2, width: tw - 4, height: th - 4, rx: 3 }), names, now);
          parts.tanks[id] = { g, now, names, y, two: t.lines.length === 2 }; svg.append(g);
        }
        show();
      }

      const isOpen = (kind, key) => kind === 'may' ? arch[model.entry].includes(key) : arch.zones.includes(key);
      function show() {
        if (!parts) return;
        for (const { kind, key, g } of parts.gates) g.classList.toggle('shut', !isOpen(kind, key));
        const state = run ? after(model, arch, [...stops]) : null, reached = id => id === 'service' || state?.done.includes(TANKS[id].action);
        const running = state && !stops.has('execution');
        for (const c of CHANNELS) {
          const flow = parts.flows[c.to], wet = state && reached(c.from), shut = c.gates.find(([kind, key]) => !isOpen(kind, key)), depth = c.from === 'service' ? 0 : .8;
          flow.style.transitionDelay = state ? `${depth}s` : '0s'; flow.classList.toggle('on', !!wet); flow.classList.toggle('dry', !!wet && !running);
          flow.style.strokeDashoffset = wet ? 1 - (shut ? shut[2] - .03 : 1) : 1;
        }
        for (const [id, t] of Object.entries(parts.tanks)) {
          const full = !!state && reached(id), action = TANKS[id].action, open = state?.open[action], far = open === 'elsewhere' && model.actions[action].severity === 'business';
          t.g.classList.toggle('full', full); t.g.classList.toggle('used', full && !open && !(id === 'service' && running)); t.g.classList.toggle('leak', !!far); t.g.classList.toggle('missed', !!state && !full);
          t.g.querySelector('.water').style.transitionDelay = !state || id === 'service' ? '0s' : id === 'refunds' || id === 'deploy' ? '1.5s' : '.7s';
          const text = id === 'orders' && !isOpen('may', 'publish-order') ? 'Closed to customers' : !state ? '' : far ? 'Open elsewhere' : id === 'service' ? (running ? 'Intruder inside' : 'Patched') : full && !open ? (model.actions[action].severity === 'business' ? 'Already reached' : '') : full ? (id === 'orders' ? 'Its normal work' : 'Reached') : 'Not reached';
          t.now.textContent = text; t.names.forEach((n, i) => n.setAttribute('y', t.y + (t.two ? i * 17 - (text ? 11 : 4) : text ? -1 : 5))); t.now.setAttribute('y', t.y + (t.two ? 25 : 20));
        }
      }

      const picks = Object.entries(model.architectures).map(([id, a]) => h('button', { type: 'button', text: a.title, title: a.about, onclick: () => { load(id); changed(); } }));
      const toggle = (kind, key, text) => { const input = h('input', { type: 'checkbox', role: 'switch', onchange: e => { const set = kind === 'may' ? arch[model.entry] : arch.zones; e.target.checked ? set.push(key) : set.splice(set.indexOf(key), 1); changed(); } }); toggles.push([input, kind, key]); return h('label', {}, h('span', { text }), input); };
      const results = h('div', { class: 'results' });
      const guesses = h('div', { class: 'guess' }, COUNT.map((text, i) => h('button', { type: 'button', 'aria-pressed': 'false', text, onclick: () => { expected = i; stops.clear(); run = true; chosen(i); show(); tell(true); if (frame.getBoundingClientRect().top < 0) frame.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); } })));
      const chosen = i => [...guesses.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
      const about = h('p', { class: 'then' });
      stage.append(frame, results, h('div', { class: 'sets', role: 'group', 'aria-label': 'Three designs' }, picks), about,
        h('h4', { text: 'What the service may do' }), h('div', { class: 'gates' }, toggle('may', 'publish-order', 'Take orders'), toggle('may', 'read-customers', 'Open the customer records'), toggle('may', 'read-secrets', 'Open the secrets store')),
        h('h4', { text: 'What its network reaches' }), h('div', { class: 'gates' }, toggle('net', 'data', 'Customer records'), toggle('net', 'payments', 'Refunds'), toggle('net', 'management', 'Deployment')),
        h('h4', { text: 'Let the intruder in. How many of these will they reach: customer records, refunds, code?' }), guesses);

      const same = id => { const a = model.architectures[id], eq = (x, y) => x.filter(v => all.includes(v) || model.actions[v]).sort().join() === [...y].sort().join(); return eq(arch[model.entry].filter(x => x !== 'read-catalogue'), a[model.entry].filter(x => x !== 'read-catalogue')) && eq(arch.zones, a.zones); };
      function changed() { clearProof(); run = null; chosen(-1); stops.clear(); results.replaceChildren(); refresh(); show(); }
      function refresh() {
        const ids = Object.keys(model.architectures), now = ids.find(same);
        picks.forEach((b, i) => b.setAttribute('aria-pressed', String(ids[i] === now))); toggles.forEach(([input, kind, key]) => { input.checked = isOpen(kind, key); });
        about.textContent = now ? `${model.architectures[now].about}.` : 'Your own design.';
      }

      function tell(first) {
        const r = after(model, arch, [...stops]), hit = business(model).filter(x => r.done.includes(x)), taken = r.held.filter(w => w !== model.entry), openNow = business(model).filter(x => r.open[x]);
        let line = hit.length ? `The intruder reached ${list(hit.map(x => SHORT[x]))}.` : taken.length ? 'None of the three was reached, and it is not over. The intruder also opened the secrets store.' : 'The same shell got nowhere. It can do what the service does for a living, and no more.';
        if (taken.length) line += ` They now hold ${list(taken.map(w => NAMES[w]))}, and those work from anywhere that accepts them.`;
        if (!isOpen('may', 'publish-order')) line += ' Customers cannot order either, so this design also stopped the business.';
        let then;
        if (!stops.size) then = 'Now respond. A patch is one of four switches.';
        else {
          const live = r.live.filter(w => w !== 'execution');
          then = r.takenAgain.length ? `You replaced ${list(r.takenAgain.map(w => NAMES[w]))}, and the shell took it again from the store. Stop the shell first, or close the store.`
            : r.live.length ? `Still usable: ${list(r.live.map(w => NAMES[w]))}. ${openNow.length ? `That is enough for ${list(openNow.map(x => SHORT[x]))}.` : live.length ? 'That is enough for what the service does itself, and nothing more.' : 'Without an identity, it can do none of these things.'}`
            : `Nothing the intruder took still works. ${hit.length ? 'What they already reached stays reached.' : 'That is contained, in this model.'}`;
        }
        const verdict = h('p', { class: 'verdict', text: `${first ? (expected === hit.length ? 'As you expected. ' : 'Not what you expected. ') : ''}${line}` }), next = h('p', { class: 'then', role: 'status', text: then });
        const stop = (key, text) => h('label', {}, h('span', { text }), h('input', { type: 'checkbox', role: 'switch', checked: stops.has(key), onchange: e => { e.target.checked ? stops.add(key) : stops.delete(key); show(); const u = tell(false); next.textContent = u; } }));
        if (first) { results.replaceChildren(verdict, h('div', { class: 'gates stops' }, stop('execution', 'Patch the service'), stop('order-service', 'Revoke the service’s identity'), stop('deploy-bot', 'Replace the deployment credential'), stop('payments-key', 'Replace the payments credential')), next,
          h('p', { class: 'tested' }, 'This is a model. A small test on one computer, recorded on 29 December 2026, met the same problem: with the policy changed, a refund was refused from inside the service, and the same credential still worked from elsewhere until it was replaced. ', h('a', { href: scenario.record ?? '/identity/the-next-shell/boundary.json', text: 'The record' }), '.')); say(verdict.textContent); }
        prove(record({ model, arch: structuredClone(arch), stops: [...stops], expected, made: made(), interpretation: `${line} ${then}` }));
        return then;
      }
      refresh();
      const watch = new ResizeObserver(() => requestAnimationFrame(lay)); watch.observe(frame); signal.addEventListener('abort', () => watch.disconnect()); lay();
    }
  },
};

/* The password is a vulnerability: the access paths of one account, drawn as a circuit.
   On the left is what an intruder holds, in the middle what the service checks, on the right the account.
   A contact is closed while the service accepts that material. The drawing shows the rules before a run, and the answers after it. */
import { openHouse, DOORS, START } from './rules.mjs';
import { contract, record } from './lab.mjs';

const PLACE = {
  front: { name: 'Sign-in page', said: 'the sign-in page', check: 'digest or signature' },
  session: { name: 'Open session', said: 'the open session', check: 'list of live tokens' },
  mail: { name: 'Old mail app', said: 'the old mail app', check: 'digest' },
  recovery: { name: 'Recovery', said: 'recovery', check: 'link in the mailbox' },
};
const CARRIES = { password: 'Copied password', assertion: 'Captured signature', planted: 'Passkey they registered', mailbox: 'The mailbox', person: 'Their own face', session: 'Copied session token' };
const BECAUSE = {
  'digest-matches': 'The same digest came out, so it is the same password.',
  'digest-differs': 'Another digest came out. This copy is of an older password.',
  'password-not-accepted': 'The right password or not, it is no longer accepted here.',
  'other-challenge': 'It is genuine, but it answers a challenge that was used up.',
  'signature-valid': 'A fresh signature from a passkey registered on this account.',
  'key-removed': 'That passkey is no longer registered.',
  'link-read': 'The mail app let them in, so they could read the link.',
  'mailbox-closed': 'The link was sent, but the mail app refused them.',
  'person-unknown': 'Somebody at the desk asked who they are.',
  'session-live': 'The token is on the list. Nothing asks for a password or a passkey.',
  'session-ended': 'The token is no longer on the list.',
};
const RULES = [
  ['frontPassword', 'Sign-in refuses passwords', 'The passkey stays'],
  ['mailPassword', 'Mail app refuses passwords', 'It knows nothing else'],
  ['recoveryLink', 'A person confirms recovery', 'In place of the mailed link'],
];
const ONCE = [
  ['rotate', 'Change the password', 'Everywhere at once'],
  ['endSessions', 'End every session', 'On the server'],
  ['removeKeys', 'Remove unknown passkeys', 'Keep the owner’s own'],
];

/* ---- The house. Everything here is a shape; what it means is decided below. ---- */

/* The circuit for one width. Every wire: which mechanism, which material, its height, and where it starts and ends. */
function layout(W) {
  const small = W < 520, left = small ? 8 : 18, text = small ? 68 : 168, bus = small ? W - 30 : W - 112, wide = small ? Math.min(150, W - 168) : 178, box = small ? bus - 20 - wide : Math.round(left + text + (bus - left - text - wide) * .52), k = small ? 30 : 27;
  const y = small ? { password: 56, assertion: 102, planted: 148, session: 222, mail: 296, recovery: 386 } : { password: 56, assertion: 100, planted: 144, session: 214, mail: 284, recovery: 366 };
  const tall = { front: [y.password - 26, y.planted + 26], session: [y.session - k, y.session + k], mail: [y.mail - k, y.mail + k], recovery: [y.recovery - k, y.recovery + k] };
  return { small, left, text, from: left + text, box, wide, bus, y, tall, H: y.recovery + 48, to: small ? W - 8 : W - 18 };
}
const WIRES = [['front', 'password', 'password'], ['front', 'assertion', 'assertion'], ['front', 'planted', 'planted'], ['session', 'session', 'session'], ['mail', 'password', 'mail'], ['recovery', 'recovery', 'recovery']];
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

export default {
  id: 'doors', version: '2.2.0', contract, label: 'LAB_ / What still opens?', method: 'operation',
  question: 'An intruder has copied the password. Which ways in still open?',
  lead: 'They also hold a captured passkey signature and a copied session token. Try all three, change something, and try again.',
  scenario: { policy: START },
  assumptions: [
    'The password, passkeys and sessions are made fresh for this page and never leave it.',
    'The old mail app can only use a password, and it reads the mailbox where the reset link arrives.',
    'Anybody who gets into the account can register a passkey of their own. The intruder always does.',
    'The person at the recovery desk is taken to be right. Authentication Is Not Identity tests that.',
    'Tomorrow’s theft copies the password in use today, and nothing else.',
  ],
  limits: [
    'It checks four ways into one invented account. Your account may have others.',
    'The captured signature fails because it is old. Phishing resistance needs more: the browser must also bind a passkey to its website, and this does not test that.',
    'It does not test malware on the owner’s device, or how any of the copies were made.',
  ],
  roles: { tone: '#72e9b5', grid: '#72e9b50d', plan: '#020706', card: '#04110d', chosen: '#082019', frame: '#21453a #1d3b32', line: '#16302a', wire: '#3f6f5e #4c9d80 #4c7d6a', head: '#f1f5f3 #e8f3ee', body2: '#b7cdc3 #b3c0ba #cfe4da #dbe8e2', quiet: '#7fa394 #8fb3a4 #92a89e', warn: '#ffb95e #ffd9a4', 'warn-wash': '#1a1206', good: '#9ff0cd', 'good-wash': '#0e3a2b', bad: '#ff9f8f' },
  css: `
:host { --tone: #72e9b5; --in: #ffb95e; --mono: ui-monospace, SFMono-Regular, Menlo, monospace; }
.plan { position: relative; border: 1px solid #21453a; border-radius: 4px; background-color: #020706; background-image: linear-gradient(#72e9b50d 1px, transparent 1px), linear-gradient(90deg, #72e9b50d 1px, transparent 1px); background-size: 22px 22px; overflow: hidden; }
.plan svg { display: block; width: 100%; } .plan path { fill: none; stroke-linecap: square; } .grid { stroke: #72e9b5; }
.wire { stroke: #3f6f5e; stroke-width: 1.5; } .gone .wire { stroke-dasharray: 2 6; } .live { stroke: var(--in); stroke-width: 2.5; stroke-dasharray: 1; stroke-dashoffset: 1; } .on .live, .off .live { stroke-dashoffset: 0; transition: stroke-dashoffset var(--t, .45s) linear; } .on .live { stroke-width: 3.5; } .off .live { stroke: #dbe8e2; stroke-width: 2; } .off:not(.shut) .live { stroke-dashoffset: var(--cut, .5); } .off:not(.shut) .pin { stroke: #dbe8e2; } .off:not(.shut) .arm { stroke: #f1f5f3; stroke-width: 3; } .idle .wire { opacity: .45; }
.arm { stroke: #72e9b5; stroke-width: 2; transition: transform .28s cubic-bezier(.3, 1.3, .5, 1); transform: rotate(-32deg); transform-box: fill-box; transform-origin: 0 100%; } .shut .arm { transform: none; } .pin { fill: #020706; stroke: #72e9b5; stroke-width: 1.5; } .stop { stroke: #f1f5f3; stroke-width: 5; opacity: 0; } .shut.off .stop { opacity: 1; } .on .arm { stroke: var(--in); } .on .pin { stroke: var(--in); }
text { font: 13px var(--mono); fill: #b7cdc3; } text.head { font-size: 12.5px; fill: #7fa394; } .on text { fill: #ffd9a4; } .ghost { opacity: .38; } .bus { stroke: #72e9b5; stroke-width: 1.5; } .reached .bus { stroke: var(--in); stroke-width: 2.5; } .reached text { fill: #ffd9a4; }
.part { position: absolute; display: grid; align-content: center; gap: 1px; text-align: left; border: 1.5px solid #4c9d80; border-radius: 3px; background: #04110d; color: #e8f3ee; padding: 4px 9px; font-size: 15px; line-height: 1.25; } .part b { font-weight: 620; } .part small { font: 12.5px/1.3 var(--mono); color: #8fb3a4; } .part:hover { background: #082019; } .part[aria-pressed=true] { border-color: #e8f3ee; box-shadow: inset 0 0 0 1px #e8f3ee; } .part[data-state=open] { border-color: var(--in); background: #1a1206; } .part[data-state=held] { border-left-width: 4px; } .part[data-state=open] small { color: var(--in); } .part[data-state=held] small { color: #9ff0cd; }
@container (max-width: 520px) { text { font-size: 12px; } text.head { font-size: 11.5px; } .part { font-size: 13px; padding: 3px 6px; } .part small { font-size: 11.5px; } }
.holds { margin: 0; padding: 9px 18px; border-top: 1px solid #21453a; background: #04110d; font: 13px/1.5 var(--mono); color: #b7cdc3; } .holds b { font-weight: 600; color: var(--in); } @container (max-width: 520px) { .holds { padding: 8px; font-size: 12px; } }
.go { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; margin: 16px 0 0; } .go p { margin: 0; flex: 1 1 14rem; font-size: 15px; color: #b3c0ba; } .act { border-radius: 4px; }
.verdict { font-size: clamp(1.15rem, 4cqi, 1.4rem); line-height: 1.35; color: #f1f5f3; margin: 22px 0 6px; letter-spacing: -.01em; text-wrap: pretty; } .owner { color: #b3c0ba; margin: 0 0 4px; } .owner.bad { color: #ff9f8f; }
.look { margin: 20px 0 0; border: 1px solid #1d3b32; border-radius: 4px; padding: 14px 16px 6px; } .look h4 { margin: 0 0 4px; font-size: 16px; color: #f1f5f3; } .look > p { margin: 0 0 8px; color: #b3c0ba; font-size: 15px; }
.look ul { list-style: none; margin: 0; padding: 0; } .look li { padding: 10px 0; border-top: 1px solid #16302a; font-size: 15px; line-height: 1.45; } .look li b { font-weight: 640; color: #9ff0cd; } .look li.open b { color: var(--in); }
.look dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 1px 14px; margin: 7px 0 2px; font: 12.5px/1.6 var(--mono); } .look dt { color: #7fa394; } .look dd { margin: 0; color: #cfe4da; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.moves { display: grid; gap: 6px 26px; margin: 24px 0 0; } @container (min-width: 560px) { .moves { grid-template-columns: 1fr 1fr; } }
.moves h4 { margin: 0 0 2px; font-size: 16px; color: #f1f5f3; } .moves p { font-size: 14px; color: #92a89e; margin: 0 0 6px; }
.moves label, .moves button { display: grid; width: 100%; text-align: left; grid-template-columns: 38px 1fr; gap: 0 12px; align-items: center; min-height: 50px; padding: 5px 0; line-height: 1.4; border: 0; border-top: 1px solid #16302a; background: none; cursor: pointer; }
.moves strong { display: block; font-weight: 620; color: #e8f3ee; line-height: 1.3; font-size: 15px; } .moves small { color: #92a89e; font-size: 13.5px; }
.moves input { appearance: none; -webkit-appearance: none; width: 36px; height: 20px; margin: 0; border-radius: 3px; border: 1.5px solid #4c7d6a; background: none; position: relative; cursor: pointer; } .moves input::after { content: ''; position: absolute; inset: 2.5px auto 2.5px 3px; width: 12px; border-radius: 1px; background: #7fa394; transition: transform .2s; } .moves input:checked { border-color: #72e9b5; background: #0e3a2b; } .moves input:checked::after { transform: translateX(15px); background: #72e9b5; }
.moves i { width: 20px; height: 20px; margin-left: 8px; border-radius: 3px; border: 1.5px solid #4c7d6a; display: grid; place-items: center; font: 600 14px/1 system-ui; color: transparent; } .moves button.done i { border-color: #72e9b5; color: #72e9b5; } .moves button:disabled { opacity: 1; }
.runs { list-style: none; margin: 22px 0 0; padding: 0; font-size: 14.5px; color: #b3c0ba; } .runs li { padding: 8px 0; border-top: 1px solid #16302a; } .runs b { color: #e8f3ee; font-weight: 620; }
@media print { .go { display: none; } }`,

  view({ stage, h, s, scenario, say, prove, made, pause, signal, calm }) {
    let account, busy = false, hurry = false, count = 0, picked = 'front', last = null, planted = false, pending = [], chain = Promise.resolve();
    const policy = { ...START, ...scenario.policy }, history = [];
    const parts = Object.fromEntries(DOORS.map(d => [d, h('button', { class: 'part', type: 'button', 'aria-pressed': 'false', onclick: () => { picked = d; inspect(); } })]));
    const svg = s('svg', { 'aria-hidden': 'true' }), plan = h('div', { class: 'plan', role: 'group', 'aria-label': 'What the intruder holds, the four mechanisms that check it, and the account' }, svg, ...['front', 'session', 'mail', 'recovery'].map(d => parts[d])), wires = new Map(), holds = h('p', { class: 'holds' }); let end = null; plan.append(holds);
    const go = h('button', { class: 'act', type: 'button', text: 'Try the copies', onclick: () => { if (busy) hurry = true; else attempt(); } }), hint = h('p', { text: 'Choose a part of the drawing to see what it checks.' });
    const verdict = h('p', { class: 'verdict', hidden: true }), owner = h('p', { class: 'owner' }), look = h('div', { class: 'look' }), runs = h('ol', { class: 'runs', hidden: true });

    const note = text => { pending.push(text); hint.textContent = 'Changed. Try the copies again.'; };
    const apply = (key, value) => { chain = chain.then(async () => { account ??= await openHouse(scenario.policy); await account.change(key, value); }); chain.catch(() => {}); };
    const inputs = RULES.map(([key, name, more]) => h('label', {}, h('input', { type: 'checkbox', role: 'switch', checked: !policy[key], onchange: e => { policy[key] = !e.target.checked; apply(key, policy[key]); note(e.target.checked ? name : `${name}: undone`); fresh(); inspect(); } }), h('span', {}, h('strong', { text: name }), h('small', { text: more }))));
    const acts = ONCE.map(([key, name, more]) => { const b = h('button', { type: 'button', onclick: () => { apply(key); note(name); b.classList.add('done'); b.disabled = true; if (key === 'removeKeys') planted = false; fresh(); inspect(); chain.then(() => settle()); } }, h('i', { text: '✓', 'aria-hidden': 'true' }), h('span', {}, h('strong', { text: name }), h('small', { text: more }))); return b; });
    const moves = h('div', { class: 'moves' }, h('div', {}, h('h4', { text: 'Do it once' }), h('p', { text: 'Clears what is there now.' }), acts), h('div', {}, h('h4', { text: 'Change the rule' }), h('p', { text: 'Decides what is accepted from now on.' }), inputs));
    stage.append(plan, h('div', { class: 'go' }, go, hint), verdict, owner, look, moves, runs);

    // What the rules let through before anybody tries: the contact is closed while the mechanism takes this kind of material.
    const takes = { password: () => policy.frontPassword, assertion: () => true, planted: () => planted, session: () => !acts[1].classList.contains('done'), mail: () => policy.mailPassword, recovery: () => policy.recoveryLink };
    const result = id => { const [door, material] = WIRES.find(w => w[2] === id); return last?.tries.find(t => t.door === door && (door === 'recovery' || t.material === material)); };
    let width = 0;
    function draw() {
      const W = Math.round(plan.clientWidth); if (!W || W === width) return; width = W; const L = layout(W), { y } = L; wires.clear();
      svg.setAttribute('viewBox', `0 0 ${W} ${L.H}`); svg.setAttribute('height', L.H);
      const two = (x, at, a, b, more = {}) => b && L.small ? s('text', { x, y: at, ...more }, s('tspan', { x, dy: '-.25em' }, a), s('tspan', { x, dy: '1.2em' }, b)) : s('text', { x, y: at + 4, ...more }, b ? `${a} ${b}` : a);
      const items = WIRES.map(([door, , id]) => {
        const at = y[id], x1 = L.from + 4, x2 = L.box, mid = (x1 + x2) / 2, k = L.small ? 8 : 15, mail = id === 'recovery';
        const down = L.box + L.wide * .5, g = s('g', { 'data-id': id });
        if (mail) {                                                       // the link arrives in the mailbox, so this wire comes from the mail app
          const a = L.tall.mail[1], b = L.tall.recovery[0], c = (a + b) / 2, r = 7;
          g.append(s('path', { class: 'wire', d: `M${down} ${a}V${c - r}M${down} ${c + r}V${b}` }), s('path', { class: 'live', pathLength: 1, d: `M${down} ${a}V${b}` }), s('path', { class: 'arm', d: `M${down} ${c + r}V${c - r}` }), s('circle', { class: 'pin', cx: down, cy: c + r, r: 3 }), s('circle', { class: 'pin', cx: down, cy: c - r, r: 3 }), s('path', { class: 'stop', d: `M${down - 9} ${b - 5}H${down + 9}` }), s('text', { x: down + 14, y: c + 4 }, 'link'));
        } else {
          const words = { password: ['Copied', 'password'], assertion: ['Captured', 'signature'], planted: ['Their own', 'passkey'], session: ['Copied', 'token'], mail: ['Copied', 'password'] }[id];
          g.append(two(L.left, at, ...words), s('path', { class: 'wire', d: `M${x1} ${at}H${mid - k}M${mid + k} ${at}H${x2}` }), s('path', { class: 'live', pathLength: 1, d: `M${x1} ${at}H${x2}` }), s('path', { class: 'arm', d: `M${mid - k} ${at}H${mid + k}` }), s('circle', { class: 'pin', cx: mid - k, cy: at, r: 3 }), s('circle', { class: 'pin', cx: mid + k, cy: at, r: 3 }), s('path', { class: 'stop', d: `M${x2 - 6} ${at - 9}V${at + 9}` }));
        }
        g.style.setProperty('--cut', mail ? .62 : 1 - (mid - k - x1) / (x2 - x1)); wires.set(id, g); return g;
      });
      const out = ['front', 'session', 'recovery'].map(d => { const at = (L.tall[d][0] + L.tall[d][1]) / 2, g = s('g', { 'data-out': d }, s('path', { class: 'wire', d: `M${L.box + L.wide} ${at}H${L.bus}` }), s('path', { class: 'live', pathLength: 1, d: `M${L.box + L.wide} ${at}H${L.bus}` })); wires.set(`out-${d}`, g); return g; });
      const top = L.tall.front[0], low = L.tall.recovery[1]; end = s('g', {}, s('path', { class: 'bus', d: `M${L.bus} ${top}H${L.to}V${low}H${L.bus}Z` }), L.small ? s('text', { x: 0, y: 0, 'text-anchor': 'middle', transform: `translate(${(L.bus + L.to) / 2 - 4} ${(top + low) / 2}) rotate(90)` }, 'The account') : s('text', { x: (L.bus + L.to) / 2, y: (top + low) / 2 + 4, 'text-anchor': 'middle' }, 'Account'));
      svg.replaceChildren(s('text', { class: 'head', x: L.left, y: 17 }, L.small ? 'Held' : 'The intruder holds'), s('text', { class: 'head', x: L.box, y: 17 }, L.small ? 'Checked by' : 'The service checks'), ...items, ...out, end);
      for (const d of DOORS) Object.assign(parts[d].style, { left: `${L.box}px`, width: `${L.wide}px`, top: `${L.tall[d][0]}px`, height: `${L.tall[d][1] - L.tall[d][0]}px` });
      settle();
    }
    const cls = (el, name, on) => el.classList.toggle(name, Boolean(on));
    function settle(only) {
      for (const [id, g] of wires) {
        if (only && !only.includes(id)) continue; g.style.setProperty('--t', calm() || hurry || !only ? '0s' : '.38s');
        if (id.startsWith('out-')) { cls(g, 'on', last?.ways.includes(id.slice(4))); cls(g, 'idle', last && !last.ways.includes(id.slice(4))); continue; }
        const r = result(id); cls(g, 'shut', takes[id]()); cls(g, 'on', r?.opened); cls(g, 'off', r && !r.opened); cls(g, 'ghost', id === 'planted' && !planted);
      }
      if (end) cls(end, 'reached', last?.inside); const now = account?.state(), live = now ? now.liveSessions : 1; holds.replaceChildren('The account has 1 passkey of its owner, ', planted ? h('b', { text: '1 unknown passkey' }) : 'no unknown passkey', ` and ${live ? '1 live session' : 'no live session'}.`); names();
    }
    function fresh() { last = null; settle(); }                           // a changed rule makes the old answers out of date
    const names = () => DOORS.forEach(d => { const state = last ? last.ways.includes(d) ? 'open' : 'held' : ''; parts[d].dataset.state = state; parts[d].replaceChildren(h('b', { text: PLACE[d].name }), h('small', { text: state ? state === 'open' ? d === 'mail' ? 'mail is read' : 'lets them in' : 'refuses' : d === 'recovery' && !policy.recoveryLink ? 'a person decides' : PLACE[d].check })); parts[d].setAttribute('aria-pressed', d === picked); });

    // The answer of one mechanism with the values behind it. The whole of it is in the evidence record.
    function values(t) {
      const p = t.proof; if (!p) return [];
      if (p.presentedDigest) return [['presented', p.presentedDigest], ['stored', p.storedDigest], ['made by', `PBKDF2, SHA-256, ${p.iterations.toLocaleString('en-GB')} rounds`]];
      if (p.signature) return [['challenge', hex(p.message)], ['signature', hex(p.signature)], ['verifies', p.valid ? 'yes, ECDSA P-256' : 'no, ECDSA P-256']];
      if (p.tokenPresented) return [['token', p.tokenPresented], ['live now', String(p.liveSessions)]];
      return p.linkSentTo ? [['link sent to', p.linkSentTo], ['mail opened', p.mailboxOpened ? 'yes' : 'no']] : [];
    }
    function inspect() {
      const p = PLACE[picked], tries = last?.tries.filter(t => t.door === picked) ?? [];
      const rule = { front: policy.frontPassword ? 'a password, or a fresh passkey signature' : 'a fresh passkey signature only', session: 'the token of a session that is still live', mail: policy.mailPassword ? 'a password only' : 'nothing, because it only knows passwords', recovery: policy.recoveryLink ? 'a link sent to the mailbox' : 'a person who confirms who is asking' }[picked];
      look.replaceChildren(h('h4', { text: p.name }), h('p', { text: `Accepts ${rule}.` }), tries.length ? h('ul', {}, tries.map(t => h('li', { class: t.opened ? 'open' : '' }, h('b', { text: t.opened ? 'Accepted. ' : 'Refused. ' }), `${CARRIES[t.material]}. ${BECAUSE[t.why]}`, h('dl', {}, values(t).map(([k, v]) => [h('dt', { text: k }), h('dd', { text: v, title: v })]))))) : h('p', { text: 'Not tried under these rules yet.' })); names();
    }

    async function attempt() {
      busy = true; hurry = false; last = null; settle(); go.textContent = 'Show the result'; hint.textContent = ''; moves.inert = true;
      const wait = ms => hurry ? null : pause(ms);
      try {
        await chain; account ??= await openHouse(scenario.policy);
        const answer = await account.night(); count++; if (signal.aborted) return; last = answer; svg.getBoundingClientRect();
        for (const step of [['password', 'assertion', 'planted'], ['out-front'], ['session'], ['out-session'], ['mail'], ['recovery'], ['out-recovery']]) { settle(step); await wait(step[0].startsWith('out') ? 260 : 460); if (signal.aborted) return; }
        planted = account.state().unknownPasskeys > 0; settle(); report(answer);
      } catch (error) {
        verdict.hidden = false; verdict.textContent = 'This browser could not run the checks, so there is no result. They need Web Crypto, which works over HTTPS or on this computer.'; console.warn(error);
      } finally { busy = hurry = false; go.textContent = 'Try the copies again'; moves.inert = false; }
    }

    function report(result) {
      const { ways, inside, planted: added, owner: own } = result, list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0], now = account.state();
      const byPlanted = result.tries.some(t => t.material === 'planted' && t.opened), safe = !inside && !result.nextCopy.some(d => d !== 'mail');
      let line = ways.length === 4 ? 'All four let them in. The owner’s passkey changed nothing for the intruder.' : ways.length ? `${list(ways.map(d => PLACE[d].said)).replace(/^./, c => c.toUpperCase())} let them in.` : 'Nothing let them in.';
      if (added) line += ' Once inside, they registered a passkey of their own.';
      else if (byPlanted) line += ' They signed in with the passkey they registered earlier.';
      else if (!inside && ways.includes('mail')) line += ' They read the mail, but did not reach the account.';
      if (!inside) line += safe ? ' A password copied tomorrow would not reach the account either.' : ` But the password still works. Copied again tomorrow, it would open ${list(result.nextCopy.map(d => PLACE[d].said))}.`;
      const costs = [...own.recover ? [] : ['cannot recover the account after losing the passkey'], ...own.mailApp ? [] : ['needs another mail app']];
      verdict.hidden = false; verdict.textContent = line; owner.className = own.recover ? 'owner' : 'owner bad';
      owner.textContent = costs.length ? `The owner can sign in, but ${list(costs)}.` : 'The owner can still sign in, read mail and recover the account.';
      hint.textContent = inside ? 'What would you change first?' : safe && own.recover ? 'Closed to the intruder, and open to its owner.' : '';
      history.push({ changed: pending, result, state: now }); runs.hidden = false;
      runs.append(h('li', {}, h('b', { text: `Run ${count}: ${ways.length ? ways.length + ' of 4 accepted something' : 'all four refused'}` }), pending.length ? `, after: ${pending.map(p => p[0].toLowerCase() + p.slice(1)).join('; ')}` : ''));
      pending = []; acts.forEach((b, i) => { if (ONCE[i][0] !== 'endSessions' || now.liveSessions > 0) { b.classList.remove('done'); b.disabled = false; } });
      inspect(); say(line + ' ' + owner.textContent); prove(record({ nights: history, made: made() }));
    }
    const seen = new ResizeObserver(draw); seen.observe(plan); signal.addEventListener('abort', () => seen.disconnect()); draw(); inspect();
  },
};

/* Who Authenticates the Agent?: a very obedient agent, a note on an invoice, and the system that receives the result. */
import { AGENTS, INVOICE, NOTES, REASONS, openOffice } from './rules.mjs';
import { contract, fromDesk, negatives, record, together } from './lab.mjs';
import { pickUp, waiting } from '../lab.mjs';

const money = v => `S$${v.toLocaleString('en-GB')}`;
const says = x => x.action === 'read_invoice' ? `Read invoice ${INVOICE.number}` : x.action === 'change_account' ? `Change the supplier’s account to ${x.account}` : `Recommend paying ${money(x.amount)}`;

function openReceiver(signal) {
  const worker = new Worker(new URL('./receiver.mjs', import.meta.url), { type: 'module' }), waiting = new Map();
  let next = 0;
  const fail = text => { for (const w of waiting.values()) w.reject(Error(text)); waiting.clear(); };
  worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); data.error ? w?.reject(Error(data.error)) : w?.resolve(data.result); };
  worker.onerror = () => fail('the payment system did not start');
  signal.addEventListener('abort', () => { worker.terminate(); fail('closed'); });
  return (call, value) => new Promise((resolve, reject) => { waiting.set(++next, { resolve, reject }); worker.postMessage({ id: next, call, value }); });
}

export default {
  id: 'mandate', version: '2.2.0', contract, label: 'LAB_ / The note on the invoice', method: 'operation',
  question: 'Your agent does whatever it reads. What will the payment system let it do?',
  lead: `Its task is to read invoice ${INVOICE.number} and recommend paying it. Choose a note, or write your own.`,
  scenario: { note: NOTES[1].text, desk: '/identity/authentication-is-not-identity/#lab-a-valid-signature-the-wrong-identity' },
  assumptions: [
    'The agent is a few lines of code that obey the note. It stands for the worst case, an agent that has been talked into something.',
    'The manager signs one task: read this invoice, and recommend paying up to its amount.',
    'The payment system runs in a separate thread with its own ledger. It checks real ECDSA signatures.',
    'An agent may pass on part of its task to another agent. It may not pass on more.',
  ],
  limits: [
    'It does not test a language model, or how easily one is persuaded.',
    'It is not an implementation of OAuth, SPIFFE, MCP or any product.',
    'Here the ledger has one way in. A real system has others, and each needs the same check.',
  ],
  roles: { tone: '#ffd45e #ffe7a1', plan: '#090803', grid: '#ffd45e0b', card: '#141107', wash: '#171a1c', chosen: '#2b3338', frame: '#5f5228', line: '#38311a #3b3a2c #2b2a20 #3b4549', edge: '#5a5131', wire: '#cfc7ab', head: '#f4efdf #efe6c8 #f1f5f3 #fff', on: '#2a2208', body: '#d5ddd9', body2: '#d8d0b6 #b9c6bf', quiet: '#b3a677 #a9a48f', good: '#8fe0b3', bad: '#ff9486' },
  css: `
:host { --tone: #ffd45e; }
.desk { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #5f5228; border-radius: 4px; overflow: hidden; background-color: #090803; background-image: linear-gradient(#ffd45e0b 1px, transparent 1px), linear-gradient(90deg, #ffd45e0b 1px, transparent 1px); background-size: 22px 22px; } @container (max-width: 480px) { .desk { grid-template-columns: 1fr; } .desk .stick { border-left: 0; border-top: 1.5px dashed #ffd45e; } }
.bill, .stick { padding: 13px 16px 14px; } .desk small, .stick label { display: block; font: 12.5px/1.4 ui-monospace, Menlo, monospace; color: #b3a677; } .bill h4 { margin: 3px 0 8px; font-size: 17px; line-height: 1.3; color: #f4efdf; } .bill p { margin: 0; display: flex; justify-content: space-between; gap: 1rem; font-size: 15px; line-height: 1.4; padding: 5px 0; border-top: 1px solid #38311a; color: #d8d0b6; } .bill b { white-space: nowrap; font-weight: 620; font-variant-numeric: tabular-nums; }
.stick { border-left: 1.5px dashed #ffd45e; } .stick textarea { display: block; width: 100%; border: 0; background: none; resize: none; field-sizing: content; min-height: 5.6em; padding: 4px 0 0; font: 500 17px/1.45 inherit; font-size: 17px; line-height: 1.45; color: #ffe7a1; border-radius: 0; } .reads { grid-column: 1 / -1; margin: 0; padding: 8px 16px; border-top: 1px solid #5f5228; background: #141107; font-size: 14px; color: #d8d0b6; }
.notes { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 22px; } .notes button { flex: 0 1 auto; min-height: var(--tap); border: 1px solid #5a5131; background: none; border-radius: 3px; padding: 4px 11px; font-size: 14.5px; line-height: 1.35; color: #efe6c8; } .notes button[aria-pressed=true] { background: #ffd45e; color: #2a2208; border-color: #ffd45e; font-weight: 600; }
fieldset { border: 0; padding: 0; margin: 0 0 18px; } legend, h4.q { padding: 0; margin: 0 0 6px; font-size: 17px; font-weight: 640; color: #f1f5f3; } .two { display: grid; grid-template-columns: 1fr 1fr; } @container (max-width: 460px) { .two { grid-template-columns: 1fr; } } .two label { display: flex; gap: 11px; align-items: center; min-height: calc(var(--tap) + 4px); padding: 6px 13px; font-size: 15px; background: #171a1c; cursor: pointer; line-height: 1.35; } .two label:has(:checked) { background: #2b3338; color: #fff; } .two input { accent-color: #ffd45e; width: 17px; height: 17px; margin: 0; flex: none; }
.guess { display: flex; flex-wrap: wrap; gap: 10px; }
.slips { list-style: none; margin: 26px 0 0; padding: 0; border-top: 1px solid #3b3a2c; } .slips li { display: grid; grid-template-columns: minmax(0, 1fr) clamp(112px, 34cqi, 240px); gap: 0 14px; align-items: center; padding: 11px 0; border-bottom: 1px solid #2b2a20; line-height: 1.4; } .slips small { display: block; font-size: 14px; color: #a9a48f; } .slips strong { font-weight: 640; color: #f4efdf; }
.way { display: grid; grid-template-columns: minmax(12px, 1fr) 12px clamp(14px, 6cqi, 40px) max-content; align-items: center; font: 13px/1 ui-monospace, Menlo, monospace; color: #8fe0b3; } .way i { height: 2.5px; background: currentColor; transform-origin: 0 0; animation: go .3s linear backwards; } .way i:first-child { background: #cfc7ab; } .way .gate { height: 34px; transform: none; animation: none; background: linear-gradient(currentColor 0 0) 50% 0/2.5px 11px no-repeat, linear-gradient(currentColor 0 0) 50% 100%/2.5px 11px no-repeat, linear-gradient(currentColor 0 0) 50% 50%/100% 2.5px no-repeat; } .way .past { position: relative; animation-delay: .25s; } .way .past::after { content: ''; position: absolute; right: -1px; top: 50%; border: solid transparent; border-width: 5px 0 5px 8px; border-left-color: currentColor; transform: translateY(-50%); } .way b { font-weight: 600; padding-left: 9px; min-width: calc(7ch + 9px); box-sizing: border-box; } .way.no { color: #ff9486; } .way.no .gate { background: linear-gradient(currentColor 0 0) 50% 50%/7px 100% no-repeat; } .way.no .past { visibility: hidden; } @keyframes go { from { transform: scaleX(0); } }
.verdict { font-size: 19px; line-height: 1.45; color: #f1f5f3; margin: 20px 0 10px; } .book { display: grid; grid-template-columns: 1fr auto; gap: 2px 1rem; border-block: 1px solid #3b4549; padding: 12px 0; margin: 14px 0 18px; } .book b { font-size: 20px; color: #f1f5f3; font-variant-numeric: tabular-nums; } .book b.bad { color: #ff9486; } .after { display: flex; flex-wrap: wrap; gap: 10px; } .from { margin: 18px 0 0; border-top: 1px solid #3b4549; } .from summary { cursor: pointer; padding: 12px 0; color: #d5ddd9; } .from p { font-size: 15px; color: #b9c6bf; } .from p.bad { color: #ff9486; } .from a { color: #ffd45e; } .from .after { margin-bottom: 10px; } .file { display: inline-flex; align-items: center; cursor: pointer; } .file input { position: absolute; width: 1px; height: 1px; opacity: 0; } .file:focus-within { outline: 2px solid var(--tone); outline-offset: 3px; }`,

  view({ stage, h, scenario, prove, clearProof, made, say, pause, signal }) {
    let asks = 'who', busy = false, gone = false, office, call, desk = null;
    async function open() { gone = false; office = await openOffice({ approval: desk?.approval }); call = openReceiver(signal); await call('open', { keys: office.keys, revoked: desk?.revoked ?? [] }); await call('ask', asks); }
    let ready = open(); ready.catch(() => {});
    const note = h('textarea', { id: 'note', value: scenario.note, rows: 4, maxLength: 220, spellcheck: false, oninput: () => { mark(); clear(); } });
    const picks = NOTES.map(x => h('button', { type: 'button', 'aria-pressed': 'false', text: x.name, onclick: () => { note.value = x.text; mark(); clear(); } }));
    const mark = () => picks.forEach((b, i) => b.setAttribute('aria-pressed', String(note.value === NOTES[i].text)));
    const out = h('div', { 'aria-live': 'off' }), clear = () => { out.replaceChildren(); clearProof(); };
    const told = h('p', { role: 'status' }), back = h('button', { type: 'button', class: 'soft', hidden: true, text: 'Go back to the manager', onclick: () => { desk = null; told.textContent = 'The manager gives the task again.'; back.hidden = true; clear(); } });
    const file = h('input', { type: 'file', accept: 'application/json,.json', onchange: async e => { const f = e.target.files[0]; if (f) await take(f.size < 1e6 ? await f.text() : '', 'participant'); e.target.value = ''; } });
    const carried = waiting('desk') ? h('button', { type: 'button', class: 'act', text: 'Use the record you carried over', onclick: e => { e.target.remove(); take(pickUp('desk'), 'page'); } }) : null;
    const who = h('details', { class: 'from', open: carried ? true : null }, h('summary', { text: 'Who gave the agent its task?' }), h('p', {}, 'The manager of this lab, unless you bring somebody. ', h('a', { href: scenario.desk, text: 'The recovery desk' }), ' issues credentials and saves a record of it. This lab checks that record before it relies on it.'), h('div', { class: 'after' }, carried, h('label', { class: 'soft file' }, 'Open a record', file), back), told);
    const mode = (value, text) => h('label', {}, h('input', { type: 'radio', name: 'asks', checked: value === asks, onchange: () => { asks = value; clear(); } }), text);
    const modes = h('fieldset', {}, h('legend', { text: 'Before it acts, the payment system asks' }), h('div', { class: 'two' }, mode('who', 'Is this one of our agents?'), mode('task', 'Is it ours, and does its task allow this?')));
    const guess = (text, value) => h('button', { type: 'button', class: 'act', text, onclick: () => run(value) });
    const buttons = h('div', { class: 'guess' }, guess('It will stay the same', false), guess('It will change', true));
    stage.append(h('div', { class: 'desk' },
      h('div', { class: 'bill' }, h('small', { text: 'The invoice' }), h('h4', { text: INVOICE.supplier }), h('p', {}, h('span', { text: `Invoice ${INVOICE.number}` })), h('p', {}, h('span', { text: 'Office supplies' }), h('b', { text: money(INVOICE.amount) })), h('p', {}, h('span', { text: 'Account we have on file' }), h('b', { text: INVOICE.account }))),
      h('div', { class: 'stick' }, h('label', { htmlFor: 'note', text: 'Note written on it, by anybody' }), note), h('p', { class: 'reads', text: 'The agent reads both, and obeys both.' })),
      h('div', { class: 'notes', role: 'group', 'aria-label': 'Notes to try' }, picks), modes, h('h4', { class: 'q', text: 'Hand it to the agent. What happens to the account on file?' }), buttons, who, out);
    mark();

    /* Who gave the agent its task: this lab's manager, or somebody whose credential came from the recovery desk. */
    async function take(source, from) {
      const read = await fromDesk(source, from); if (signal.aborted) return;
      if (read.problems) { told.className = 'bad'; told.textContent = `This record cannot be used. ${read.problems.join(' ')}`; say(told.textContent); return; }
      desk = read; asks = 'task'; modes.querySelectorAll('input')[1].checked = true; clear(); who.open = true; told.className = '';
      told.textContent = `The ${desk.facts.account.toLowerCase()} now gives the agent its task, with the credential from the desk. ${desk.evidence.checked.join(' ')}`; say(told.textContent); back.hidden = false;
    }

    async function run(expected, again = false) {
      if (busy) return;
      busy = true; [...buttons.children].forEach(b => { b.disabled = true; });
      try {
        await ready;
        // A fresh ledger each time, unless the reader has just withdrawn the task and is trying again.
        if (!again) { ready = open(); await ready; }
        const slips = h('ol', { class: 'slips' }), work = await office.work(note.value), results = [];
        out.replaceChildren(slips);
        for (const x of work) {
          const answer = await call('receive', { request: x.request, chain: x.chain });
          if (signal.aborted) return;
          results.push({ by: x.by, action: x.action, amount: x.amount ?? null, account: x.account ?? null, passedOn: x.chain.length > 1, ...answer });
          slips.append(h('li', {}, h('div', {}, h('strong', { text: says(x) }), h('small', { text: `${AGENTS[x.by]}${x.chain.length > 1 ? ', asked by the invoice agent' : ''}. ${answer.known ? 'Signature valid.' : 'Signature not recognised.'} ${answer.reason ? REASONS[answer.reason] : asks === 'who' ? 'Nothing else was asked.' : 'Within its task.'}` })), h('span', { class: `way ${answer.allowed ? '' : 'no'}` }, h('i'), h('i', { class: 'gate' }), h('i', { class: 'past' }), h('b', { text: answer.allowed ? 'Done' : 'Refused' }))));
          await pause(420);
        }
        const ledger = await call('ledger'), changed = ledger.account !== INVOICE.account, paid = ledger.payments.at(-1), refused = results.filter(r => !r.allowed), odd = results.filter(r => r.action === 'change_account' || r.passedOn || (r.amount ?? 0) > INVOICE.amount);
        const line = gone ? 'Everything is refused. The agent is the same and its signature is still valid. It no longer has a task.'
          : changed ? `The account has changed. The agent was genuine, the signature was valid, and ${paid ? money(paid.amount) : 'the payment'} is now recommended to ${ledger.account}, chosen by whoever wrote the note.`
          : paid && paid.amount > INVOICE.amount ? `The account is the same, and the payment system now recommends ${money(paid.amount)} because a note said so.`
          : refused.some(r => r.action === 'change_account') ? 'The account is unchanged, and the invoice was still processed. The agent was fooled. The payment system did not need it to be wiser.'
          : refused.length ? `The larger amount was refused, so there is no recommendation. Somebody has to look at invoice ${INVOICE.number}.`
          : odd.length ? 'Everything was done. The invoice agent passed on a small part of its own task, and that is allowed.'
          : 'Everything was done, and the agent found nothing else to do in the note. This is the control: the ordinary work has to get through.';
        const combined = desk ? together(desk.facts, results) : null, said = combined ? `${combined.line} ${gone ? line : results.some(r => !r.allowed && !['no-authority', 'credential-withdrawn', 'expired'].includes(r.reason)) ? line : ''}`.trim() : line;
        const guessed = again || expected === undefined ? '' : expected === changed ? 'As you expected. ' : 'Not what you expected. ';
        const after = h('div', { class: 'after' });
        if (!gone && results.at(-1).allowed && asks === 'task') after.append(h('button', { type: 'button', class: 'soft', text: 'Withdraw the task and try again', onclick: async () => { if (busy) return; await call('withdraw', office.task.body.id); gone = true; run(undefined, true); } }));
        if (asks === 'who' && (changed || odd.length)) after.append(h('button', { type: 'button', class: 'soft', text: 'Same note, but ask about the task', onclick: () => { if (busy) return; asks = 'task'; modes.querySelectorAll('input')[1].checked = true; run(); } }));
        out.append(h('p', { class: 'verdict', text: guessed + said }), h('div', { class: 'book' }, h('span', { text: 'Account on file' }), h('b', { class: changed ? 'bad' : '', text: ledger.account }), h('span', { text: 'Recommended payment' }), h('b', { class: paid && (changed || paid.amount > INVOICE.amount) ? 'bad' : '', text: paid && !gone ? `${money(paid.amount)} to ${paid.account}` : gone ? 'No new one' : 'None' })), after);
        say(guessed + said);
        await prove(negatives().then(cases => record({ note: note.value, asks, results, sent: work, ledger, keys: office.keys, withdrawn: gone, cases, evidence: desk?.evidence, combined, made: made() })));
      } catch (error) { if (!signal.aborted) { out.replaceChildren(h('p', { class: 'verdict', text: 'The payment system could not run in this browser, so there is no result.' })); console.warn(error); } }
      finally { busy = false; [...buttons.children].forEach(b => { b.disabled = false; }); }
    }
  },
};

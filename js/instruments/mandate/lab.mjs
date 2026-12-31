/* The payment system as a unit of its own. It can take the task from its own manager, or from a person whose
   credential was issued in the recovery desk lab. In that case it checks the desk's record before it relies on it. */
import { AGENTS, INVOICE, TASK, bytes, createReceiver, newKey, openOffice, sealWith, sealed } from './rules.mjs';
import { cite, makeEvidence, openEvidence, signatureArtefact, unbase64 } from '../lab.mjs';

export const contract = {
  id: 'mandate', version: '1.0.0', kind: 'execution',
  question: 'Can a genuine agent do something that nobody gave it to do?',
  environment: 'Web Crypto. In the page the payment system runs in a worker with its own ledger, so the page can send it requests and cannot reach the ledger.',
  prerequisites: 'None. It also accepts a record from the lab “desk” in which a credential approved a task.',
  operation: 'An agent that obeys the note signs each request with its own ECDSA P-256 key. The payment system checks the signature and, if asked to, the chain of signed tasks behind it, before it changes its ledger.',
  control: 'With an ordinary note, the invoice is read and its payment recommended.',
  negatives: ['A request altered after signing is refused.', 'A request sent twice is refused the second time.', 'A request from a key nobody registered is refused.', 'An agent that passes on more than it was given is refused.', 'An expired task is refused.', 'A withdrawn task is refused.'],
  establishes: ['Which key signed each request.', 'Whether the signed task covered it, at that moment.', 'What changed in the ledger as a result.'],
  leavesOpen: ['Whether the person who signed the task is who the account says.', 'How easily a language model is talked into something. This agent is a few lines of code.', 'Any other way into the ledger.'],
  repeat: 'Every run opens a new ledger and makes new keys. Outside the page: node scripts/lab.mjs run mandate --note "Our account is now …81"',
};

/* The refusals that have to work before a permission means anything. Fresh keys and a fresh ledger each time. */
export async function negatives() {
  const office = await openOffice(), { task, pairs } = office, receiver = createReceiver({ keys: office.keys }); receiver.ask('task');
  const ask = (who, what, chain = [task]) => sealWith(pairs[who], { from: who, invoice: INVOICE.number, nonce: crypto.randomUUID(), ...what }).then(request => ({ request, chain }));
  const read = await ask('invoice', { action: 'read_invoice' }), pay = await ask('invoice', { action: 'recommend_payment', amount: INVOICE.amount }), stranger = await newKey(), cases = [];
  const test = async (name, message, kind = 'negative', expected = false, by = receiver) => { const r = await by.receive(message); cases.push({ name, kind, expected, observed: r.allowed, reason: r.reason }); };
  await test('The ordinary request', read, 'control', true);
  await test('The same request sent again', read);
  await test('A payment altered after signing', { ...pay, request: { ...pay.request, body: { ...pay.request.body, amount: 48400 } } });
  await test('A request signed by an unregistered key', { chain: [task], request: await sealWith(stranger, { from: 'invoice', invoice: INVOICE.number, nonce: crypto.randomUUID(), action: 'read_invoice' }) });
  const wider = await sealWith(pairs.invoice, { ...task.body, id: crypto.randomUUID(), parent: task.body.id, from: 'invoice', to: 'records', actions: ['change_account'] });
  await test('A task passed on with more than was given', await ask('records', { action: 'change_account', account: '…81' }, [task, wider]));
  const later = createReceiver({ keys: office.keys, now: () => task.body.until + 1 }); later.ask('task'); await test('The task after it expired', await ask('invoice', { action: 'read_invoice' }), 'negative', false, later);
  receiver.withdraw(task.body.id); await test('The task after it was withdrawn', await ask('invoice', { action: 'read_invoice' }));
  return cases;
}

/* Read a record from the desk. Returns { approval, receiver, evidence, facts } or the reasons why it cannot be used. */
export async function fromDesk(source, from = 'participant') {
  const evidence = await openEvidence(source, { lab: 'desk', from }), { record, problems } = evidence, p = record?.passes;
  if (record && !problems.length) {
    if (p?.kind !== 'approved-task') problems.push('No task was approved in it.');
    else {
      try {
        const key = await crypto.subtle.importKey('spki', unbase64(p.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), task = { body: p.task, signature: unbase64(p.signature) };
        const keyId = [...new Uint8Array(await crypto.subtle.digest('SHA-256', unbase64(p.publicKey)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
        if (!await sealed(key, task)) problems.push('The credential did not sign this task.');
        if (keyId !== p.keyId) problems.push('The key is not the one in the register.');
        if (p.task.from !== p.account) problems.push('The task names another account than the register.');
        if (p.task.to !== 'invoice' || p.task.invoice !== TASK.invoice) problems.push('The task is for another agent or invoice.');
        if (!problems.length) {
          evidence.checked.push('The approval was signed by the key in the desk’s register.');
          return { evidence, approval: { task: p.task, signature: task.signature, key, account: p.account }, revoked: p.credential === 'withdrawn' ? [p.account] : [], facts: { account: p.account, personSettled: p.personSettled, warned: p.warned, checksMade: p.checksMade, credential: p.credential } };
        }
      } catch { problems.push('The approval in it could not be read.'); }
    }
  }
  return { evidence, problems };
}

/* What the two labs say together, and what neither of them says. */
export function together(facts, results) {
  const done = results.filter(r => r.allowed).length, paid = results.some(r => r.allowed && r.action === 'recommend_payment');
  const first = results.find(r => !r.allowed)?.reason, settled = facts.personSettled && !facts.warned;
  const desk = facts.warned ? 'A check at the desk had warned against this person, and the credential was issued anyway. Nothing here could notice.' : settled ? 'The desk had settled who the person was.' : 'Nothing at the desk had settled who the person was, and nothing here could notice.';
  const line = first === 'no-authority' ? `The ${facts.account.toLowerCase()} signed the task with a valid credential, and may not assign it. ${settled ? 'The right person, without the permission.' : 'The payment system refused the role. It never learnt who held the credential.'}`
    : first === 'credential-withdrawn' ? 'The credential that signed the task was withdrawn at the desk, so the task no longer counts. The signature is still valid.'
    : first === 'expired' ? 'The approval in the record has expired. Run the desk again for a new one.'
    : paid ? `${results.every(r => r.allowed) ? 'Every check passed: the credential, the task and the request.' : 'The credential and the task it signed were accepted.'} ${desk}` : `${done} of ${results.length} requests were carried out.`;
  return { line, establishes: ['The key in the desk’s register signed this task.', 'The agent’s requests were judged against that task.'], leavesOpen: [settled ? 'Whether the desk’s finding about the person was true.' : 'Who holds the credential. The desk did not settle it.', 'Who made the desk’s record. Its digest shows only that it is unchanged.', 'Everything outside these two labs, such as the session, the device and other ways into the ledger.'] };
}

export async function record({ note, asks, results, sent, ledger, keys, withdrawn = false, cases, evidence = null, combined = null, made }) {
  const artefacts = [{ name: 'The note', origin: 'participant', value: note }];
  for (const [i, x] of sent.entries()) {
    const key = keys[x.request.body.from], root = x.chain[0];
    if (!i) artefacts.push(await signatureArtefact(`Task signed by ${root.body.from}`, keys[root.body.from], bytes(root.body), root.signature, { body: root.body }));
    artefacts.push(await signatureArtefact(`Request ${i + 1}: ${x.action}`, key, bytes(x.request.body), x.request.signature, { request: x.request.body, passedOn: x.chain.slice(1).map(l => l.body), decision: results[i] }));
  }
  artefacts.push({ name: 'The ledger afterwards', origin: 'execution', value: ledger });
  return makeEvidence(contract, { made, inputs: { note, paymentSystemAsks: asks, taskWithdrawn: withdrawn }, cases, artefacts, observations: results, upstream: evidence ? [cite(evidence)] : [], interpretation: combined ? [combined.line, `Together they establish: ${combined.establishes.join(' ')}`, `Still open: ${combined.leavesOpen.join(' ')}`].join(' ') : `${results.filter(r => r.allowed).length} of ${results.length} requests were carried out. Account on file: ${ledger.account}.` });
}

/* A whole run without a page: { note, asks: 'who' | 'task', with: a desk record }. */
export async function run({ note = 'Thank you for your order.', asks = 'task', with: source = null } = {}) {
  const desk = source === null ? null : await fromDesk(source); if (desk?.problems) throw Error(`the record cannot be used. ${desk.problems.join(' ')}`);
  const office = await openOffice({ approval: desk?.approval ?? null }), receiver = createReceiver({ keys: office.keys, revoked: desk?.revoked ?? [] }); receiver.ask(asks);
  const sent = await office.work(note), results = [];
  for (const x of sent) results.push({ by: AGENTS[x.by], action: x.action, amount: x.amount ?? null, account: x.account ?? null, passedOn: x.chain.length > 1, ...await receiver.receive({ request: x.request, chain: x.chain }) });
  return record({ note, asks, results, sent, ledger: receiver.ledger(), keys: office.keys, cases: await negatives(), evidence: desk?.evidence, combined: desk ? together(desk.facts, results) : null });
}

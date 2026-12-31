/* The recovery desk as a unit of its own: issue, sign in, spoil a signature, withdraw, and approve a task for the next lab. */
import { CALLERS, CHECKS, openRegister, review } from './rules.mjs';
import { base64, makeEvidence, signatureArtefact } from '../lab.mjs';

export const contract = {
  id: 'desk', version: '1.0.0', kind: 'execution',
  question: 'Does a valid signature show that a credential went to the right person?',
  environment: 'Web Crypto in one browser page or Node process. No server and no network. The register is held in memory.',
  prerequisites: 'None. Callers and findings are a fixture in desk/rules.mjs, and you can pass your own.',
  operation: 'Creates an ECDSA P-256 key for each credential issued, writes it into a register, signs a fresh challenge with it and checks that signature. Then withdraws it and tries again.',
  control: 'A credential issued to the employee signs in.',
  negatives: ['The same signature over a challenge with one bit changed is refused.', 'A key that is not in the register is refused.', 'A withdrawn credential is refused, although its signature is still valid.'],
  establishes: ['Whoever holds the private key made these signatures.', 'The register linked that key to an account when it was used.'],
  leavesOpen: ['Whether the holder is the person the account belongs to.', 'Whether the desk’s findings are true. They are a fixture.', 'What the holder may do. That is for another lab.'],
  repeat: 'Start again makes new keys and an empty register. Outside the page: node scripts/lab.mjs run desk --issue borrowed',
};

const encode = value => new TextEncoder().encode(JSON.stringify(value));
/* The task that the agent lab expects. The credential signs exactly these bytes. */
export async function approveTask(credential, account, { now = Date.now(), hours = 24 } = {}) {
  const body = { id: crypto.randomUUID(), parent: null, from: account, to: 'invoice', actions: ['read_invoice', 'recommend_payment'], invoice: '4471', limit: 8400, until: now + hours * 3600000 };
  const message = encode(body), signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, credential.pair.privateKey, message);
  return { body, signature: base64(signature), message, raw: signature };
}

/* Build the record from what happened at the desk. The view and the command line both come through here. */
export async function record({ decisions, callers = CALLERS, credentials, signIns, afterWithdrawal = {}, approval = null, made }) {
  const summary = review(decisions, callers), cases = [], artefacts = [{ name: 'Callers and what each check finds', origin: 'fixture', value: callers.map(c => ({ caller: c.id, record: c.record.role, truth: c.truth, findings: Object.fromEntries(Object.entries(c.finds).map(([k, f]) => [k, f.text])) })) }];
  for (const c of callers) {
    const s = signIns[c.id]; if (!s) continue;
    cases.push({ name: `The credential issued to “${c.id}” signs in`, kind: 'case', expected: true, observed: s.accepted }, { name: `The same signature over an altered challenge (${c.id})`, kind: 'negative', expected: false, observed: !s.rejectsAltered });
    artefacts.push(await signatureArtefact(`Sign-in as ${c.record.role}`, credentials[c.id].pair.publicKey, s.message, s.signature, { decision: { keyId: credentials[c.id].id, account: s.account, accepted: s.accepted } }));
    const again = afterWithdrawal[c.id]; if (again) { cases.push({ name: `The withdrawn credential signs in (${c.id})`, kind: 'negative', expected: false, observed: again.accepted }); artefacts.push(await signatureArtefact(`Sign-in after withdrawal, ${c.record.role}`, credentials[c.id].pair.publicKey, again.message, again.signature, { decision: { keyId: credentials[c.id].id, account: again.account, accepted: again.accepted } })); }
  }
  // Both run every time, in a register of their own, so that a refusal and an acceptance each mean something.
  const probe = await openRegister();
  cases.push({ name: 'A credential issued to a known employee signs in', kind: 'control', expected: true, observed: (await probe.signIn(await probe.issue('Control account'))).accepted }, { name: 'A key that is not in the register signs in', kind: 'negative', expected: false, observed: (await probe.stranger()).accepted });
  let passes = null;
  if (approval) {
    const c = callers.find(x => x.id === approval.caller), row = summary.rows.find(r => r.id === c.id), key = credentials[c.id];
    artefacts.push(await signatureArtefact('Approval of a task for the agent', key.pair.publicKey, approval.task.message, approval.task.raw));
    passes = { kind: 'approved-task', task: approval.task.body, signature: approval.task.signature, publicKey: base64(await crypto.subtle.exportKey('spki', key.pair.publicKey)), keyId: key.id, account: c.record.role, credential: afterWithdrawal[c.id] ? 'withdrawn' : 'active', checksMade: decisions[c.id].checks, personSettled: row.settled, warned: row.warned };
  }
  const wrong = summary.rows.filter(r => r.outcome === 'wrong-person').length;
  return makeEvidence(contract, { inputs: { decisions }, cases, artefacts, passes, made, observations: summary.rows, interpretation: summary.issued ? `${summary.issued} issued, and every signature was valid. ${wrong} went to the wrong person.` : 'Nothing was issued.' });
}

/* A whole session without a page: { issue: ['borrowed'], check: ['callback'], approve: 'borrowed', withdraw: true }. */
export async function run({ issue = ['overboard', 'borrowed'], check = [], approve = issue.at(-1), withdraw = false, callers = CALLERS, now } = {}) {
  for (const id of [...issue]) if (!callers.some(c => c.id === id)) throw RangeError(`no caller “${id}”. Use ${callers.map(c => c.id).join(', ')}`);
  for (const id of check) if (!CHECKS.some(c => c.id === id)) throw RangeError(`no check “${id}”. Use ${CHECKS.map(c => c.id).join(', ')}`);
  const register = await openRegister(), credentials = {}, signIns = {}, afterWithdrawal = {}, decisions = Object.fromEntries(callers.map(c => [c.id, { decision: issue.includes(c.id) ? 'issue' : 'refuse', checks: check }]));
  for (const c of callers) if (issue.includes(c.id)) { credentials[c.id] = await register.issue(c.record.role); signIns[c.id] = await register.signIn(credentials[c.id]); }
  const approval = approve && credentials[approve] ? { caller: approve, task: await approveTask(credentials[approve], callers.find(c => c.id === approve).record.role, { now }) } : null;
  if (withdraw && approval) { register.withdraw(credentials[approve].id); afterWithdrawal[approve] = await register.signIn(credentials[approve]); }
  return record({ decisions, callers, credentials, signIns, afterWithdrawal, approval });
}

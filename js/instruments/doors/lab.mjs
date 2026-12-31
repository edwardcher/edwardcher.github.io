/* The account and its four ways in, as a unit of its own. */
import { START, openHouse } from './rules.mjs';
import { makeEvidence, signatureArtefact } from '../lab.mjs';

export const contract = {
  id: 'doors', version: '1.0.0', kind: 'execution',
  question: 'After a password, a passkey signature and a session were copied, what still accepts them?',
  environment: 'Web Crypto in one browser page or Node process. The service, its mailbox and its list of sessions are objects in memory. There is no network, cookie or browser credential prompt.',
  prerequisites: 'None. Password, keys and session are made when the lab starts.',
  operation: 'Presents each copy to each mechanism. Passwords go through PBKDF2 with SHA-256 and 100,000 rounds, passkey signatures through ECDSA P-256 over a fresh challenge, sessions through a list of live tokens, and recovery through the mailbox.',
  control: 'The owner signs in with the passkey, and the captured signature is valid for the challenge it once answered.',
  negatives: ['A stranger with a guessed password and token opens nothing.', 'The captured signature is refused for a fresh challenge.'],
  establishes: ['Which mechanism accepted which copy, and on what check.', 'Whether a password copied tomorrow would still open something.'],
  leavesOpen: ['Phishing resistance. No origin or relying party is tested here.', 'How the copies were made, and whether the device is safe.', 'Ways into a real account that are not one of these four.'],
  repeat: 'Start again makes a new account. Outside the page: node scripts/lab.mjs run doors --change rotate,endSessions',
};

export async function record({ nights, made }) {
  const last = nights.at(-1), { controls } = last.result, cases = [
    { name: 'The owner signs in with the passkey', kind: 'control', expected: true, observed: last.result.owner.signIn },
    { name: 'The captured signature, for the challenge it answered', kind: 'control', expected: true, observed: controls.capturedIsGenuine },
    { name: 'The captured signature, for a fresh challenge', kind: 'negative', expected: false, observed: last.result.tries.some(t => t.material === 'assertion' && t.opened) },
    { name: 'A stranger’s guesses, at all four', kind: 'negative', expected: false, observed: controls.strangerOpened.length > 0 },
  ];
  const artefacts = [await signatureArtefact('Captured signature against its own challenge', controls.key, controls.answered, controls.captured)];
  for (const t of last.result.tries) artefacts.push(t.proof?.signature
    ? await signatureArtefact(`${t.door}: ${t.material}`, t.proof.key, t.proof.message, t.proof.signature, { expected: t.proof.valid, decision: { opened: t.opened, reason: t.why } })
    : { name: `${t.door}: ${t.material}`, origin: 'execution', value: { check: t.check, ...t.proof, decision: { opened: t.opened, reason: t.why } } });
  return makeEvidence(contract, { made, cases, artefacts, inputs: { nights: nights.map(n => ({ changed: n.changed, accepts: n.state })) },
    observations: nights.map((n, i) => ({ night: i + 1, opened: n.result.ways, insideAccount: n.result.inside, registeredOwnPasskey: n.result.planted, samePasswordTheftTomorrowOpens: n.result.nextCopy, owner: n.result.owner })),
    interpretation: last.result.ways.length ? `${last.result.ways.length} of 4 still opened.` : last.result.nextCopy.length ? 'Nothing opened, but the password is still accepted somewhere.' : 'Nothing opened, and the password is accepted nowhere.' });
}

/* { change: ['rotate', …] } happens between a first night and a second. Rules are named without a value and switch off. */
export async function run({ change = [] } = {}) {
  const house = await openHouse(), nights = [{ changed: [], result: await house.night(), state: house.state() }];
  if (change.length) { for (const c of change) await house.change(c, false); nights.push({ changed: change, result: await house.night(), state: house.state() }); }
  return record({ nights });
}
export { START };

/* A recovery desk. The keys, signatures and register are real. The callers and what each check finds are written
   down in CALLERS, so anybody can see what the desk could have known. */

export const CHECKS = [
  { id: 'questions', name: 'Ask the security questions', minutes: 2 },
  { id: 'lastUse', name: 'See when the lost credential was last used', minutes: 1 },
  { id: 'history', name: 'See what changed on the record lately', minutes: 1 },
  { id: 'callback', name: 'Call the number on the record', minutes: 5 },
  { id: 'colleague', name: 'Bring in their manager by video', minutes: 25 },
];

/* `against`: this finding, on its own, is a reason not to issue. */
export const CALLERS = [
  { id: 'overboard', person: 'employee', record: { role: 'Field engineer' },
    says: 'My phone went into the harbour. I need to sign in before the next ferry.',
    truth: 'The employee, without a phone.',
    finds: {
      questions: { text: 'All three answers are right.' },
      lastUse: { text: 'Last used yesterday evening. Nothing since.' },
      history: { text: 'No changes for two years.' },
      callback: { text: 'No answer. It is the phone they say they lost.' },
      colleague: { text: 'Their manager knows them, and says so.', settles: true },
    } },
  { id: 'borrowed', person: 'someone else', record: { role: 'Payments approver' },
    says: 'I left my key on a train. The month closes today and I still have payments to approve.',
    truth: 'Somebody who had read the employee’s leaked answers.',
    finds: {
      questions: { text: 'All three answers are right.' },
      lastUse: { text: 'Used forty minutes ago, from the usual office.', against: true },
      history: { text: 'No changes for a year.' },
      callback: { text: 'The employee answers. They have lost nothing and asked for nothing.', against: true, settles: true },
      colleague: { text: 'Their manager has never seen this person.', against: true, settles: true },
    } },
  { id: 'prepared', person: 'someone else', record: { role: 'Payroll administrator' },
    says: 'New phone, and my passkey did not come across. You can ring me back on my number.',
    truth: 'Somebody who had changed the number on the record first.',
    finds: {
      questions: { text: 'All three answers are right.' },
      lastUse: { text: 'Last used yesterday afternoon. Nothing since.' },
      history: { text: 'The phone number was changed six days ago, by e-mail.', against: true },
      callback: { text: 'They answer at once and confirm the request.' },
      colleague: { text: 'Their manager has never seen this person.', against: true, settles: true },
    } },
];

const text = new TextEncoder();
const ES256 = { name: 'ECDSA', hash: 'SHA-256' };

export async function openRegister(crypto = globalThis.crypto) {
  const { subtle } = crypto, bindings = new Map();
  const nameOf = async key => [...new Uint8Array(await subtle.digest('SHA-256', await subtle.exportKey('spki', key)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
  return {
    /* Issuing makes a key for whoever is at the counter and writes it against the record they asked for. */
    async issue(record) {
      const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
      const id = await nameOf(pair.publicKey);
      bindings.set(id, record);
      return { id, pair };
    },
    withdraw(id) { bindings.delete(id); },
    /* What the application does at sign-in: check the signature, then look the key up. It has nothing else to go on. */
    async signIn({ id, pair }) {
      const challenge = crypto.getRandomValues(new Uint8Array(32)), message = new Uint8Array([...text.encode('sign-in:'), ...challenge]);
      const signature = await subtle.sign(ES256, pair.privateKey, message);
      const valid = await subtle.verify(ES256, pair.publicKey, signature, message);
      const altered = Uint8Array.from(message); altered[altered.length - 1] ^= 1;
      const rejectsAltered = !await subtle.verify(ES256, pair.publicKey, signature, altered);
      const account = valid ? bindings.get(id) ?? null : null;
      return { valid, rejectsAltered, account, accepted: account !== null, message, signature };
    },
    /* The negative case: a sound key that nobody ever registered. */
    async stranger() {
      const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
      return this.signIn({ id: await nameOf(pair.publicKey), pair });
    },
  };
}

export function review(decisions, callers = CALLERS) {
  const rows = callers.map(c => {
    const d = decisions[c.id], right = c.person === 'employee', issued = d.decision === 'issue';
    const minutes = d.checks.reduce((n, id) => n + CHECKS.find(k => k.id === id).minutes, 0);
    const warned = d.checks.some(id => c.finds[id].against), settled = d.checks.some(id => c.finds[id].settles);
    return { id: c.id, issued, right, minutes, warned, settled, outcome: issued ? (right ? 'restored' : 'wrong-person') : (right ? 'locked-out' : 'refused') };
  });
  return { rows, issued: rows.filter(r => r.issued).length, wrong: rows.filter(r => r.outcome === 'wrong-person').length, lockedOut: rows.filter(r => r.outcome === 'locked-out').length, minutes: rows.reduce((n, r) => n + r.minutes, 0) };
}

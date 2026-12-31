/* One account, four mechanisms that let somebody in, and an intruder who comes back every night.
   Each mechanism accepts one kind of material, and each answer comes from a check that really runs:
     sign-in page   a password (PBKDF2), or a signature over a fresh challenge (ECDSA)
     old mail app   a password
     recovery       a link that arrives in the mailbox, or a person at a desk
     open session   a token, looked up in the list of live sessions
   What the intruder holds changes over time. Getting in lets them register a passkey of their own. */

const text = new TextEncoder();
const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
const ES256 = { name: 'ECDSA', hash: 'SHA-256' };
export const ITERATIONS = 100_000;

export const DOORS = ['front', 'mail', 'recovery', 'session'];
export const START = { frontPassword: true, mailPassword: true, recoveryLink: true };
/* Rules last and can be taken back. The other three happen once, at the moment they are done. */
export const ACTS = ['rotate', 'endSessions', 'removeKeys'];

export async function openHouse(policy = {}, crypto = globalThis.crypto) {
  const { subtle } = crypto, random = n => crypto.getRandomValues(new Uint8Array(n)), rules = { ...START };
  for (const k of Object.keys(START)) if (k in policy) rules[k] = Boolean(policy[k]);
  const newKey = () => subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  const derive = async (secret, salt) => {
    const key = await subtle.importKey('raw', text.encode(secret), 'PBKDF2', false, ['deriveBits']);
    return hex(new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256)));
  };
  const signer = pair => challenge => subtle.sign(ES256, pair.privateKey, challenge);

  // What the service keeps. It never keeps the password itself.
  let salt = random(16), password = hex(random(12)), stored = await derive(password, salt), rotations = 0;
  const own = await newKey(), registered = new Map([['owner', own.publicKey]]), first = hex(random(16)), sessions = new Set([first]);

  // Copied earlier, while the owner was signing in. The signature answered a challenge that is now used up.
  const answered = random(32), captured = await signer(own)(answered);
  const intruder = { password, assertion: captured, session: first, sign: null, key: null };
  const owner = { get password() { return password; }, sign: signer(own), key: own.publicKey };
  const guess = { password: hex(random(12)), session: hex(random(16)) };                 // the control: guesses, and nothing else

  // Which registered passkey, if any, signed this challenge. `proof` is what somebody else needs to check it again.
  async function verifies(challenge, signature, holder) {
    let who = null; for (const [name, key] of registered) if (await subtle.verify(ES256, key, signature, challenge)) who = name;
    return { who, proof: { key: holder, message: challenge, signature, valid: await subtle.verify(ES256, holder, signature, challenge) } };
  }
  const answer = (door, material, opened, check, why, proof) => ({ door, material, opened, check, why, proof });
  async function byPassword(door, secret, accepted) {
    if (!accepted) return answer(door, 'password', false, 'sign-in rule', 'password-not-accepted');
    const digest = await derive(secret, salt), same = digest === stored;
    return answer(door, 'password', same, 'PBKDF2 digest', same ? 'digest-matches' : 'digest-differs', { salt: hex(salt), iterations: ITERATIONS, presentedDigest: digest, storedDigest: stored });
  }

  /* Everything that somebody can present at one mechanism, and what it answered. */
  async function present(bag, door) {
    const tries = [];
    if (door === 'front') {
      const challenge = random(32);
      if (bag.password) tries.push(await byPassword(door, bag.password, rules.frontPassword));
      if (bag.assertion) { const { who, proof } = await verifies(challenge, bag.assertion, own.publicKey); tries.push(answer(door, 'assertion', Boolean(who), 'signature over a fresh challenge', who ? 'signature-valid' : 'other-challenge', proof)); }
      if (bag.sign) { const { who, proof } = await verifies(challenge, await bag.sign(challenge), bag.key); tries.push(answer(door, bag === intruder ? 'planted' : 'passkey', Boolean(who), 'signature over a fresh challenge', who ? 'signature-valid' : 'key-removed', proof)); }
    } else if (door === 'mail') {
      if (bag.password) tries.push(await byPassword(door, bag.password, rules.mailPassword));
    } else if (door === 'recovery') {
      if (!rules.recoveryLink) tries.push(answer(door, 'person', bag === owner, 'person at a desk', bag === owner ? 'person-known' : 'person-unknown'));
      else {
        const link = hex(random(16)), mailbox = (await present(bag, 'mail')).some(t => t.opened), read = mailbox ? link : null;
        tries.push(answer(door, 'mailbox', read === link, 'link sent to the mailbox', mailbox ? 'link-read' : 'mailbox-closed', { linkSentTo: 'mailbox', mailboxOpened: mailbox }));
      }
    } else if (bag.session) {
      const live = sessions.has(bag.session);
      tries.push(answer(door, 'session', live, 'list of live sessions', live ? 'session-live' : bag === intruder ? 'session-ended' : 'session-unknown', { tokenPresented: `${bag.session.slice(0, 8)}…`, liveSessions: sessions.size }));
    }
    return tries;
  }
  const all = async bag => (await Promise.all(DOORS.map(d => present(bag, d)))).flat();
  const opened = tries => DOORS.filter(d => tries.some(t => t.door === d && t.opened));

  return {
    state: () => ({ ...rules, passwordsChanged: rotations, liveSessions: sessions.size, unknownPasskeys: registered.size - 1 }),
    async change(name, value) {
      if (name in START) rules[name] = Boolean(value);
      else if (name === 'rotate') { salt = random(16); password = hex(random(12)); stored = await derive(password, salt); rotations++; }
      else if (name === 'endSessions') sessions.clear();
      else if (name === 'removeKeys') registered.delete('intruder');
      else throw RangeError(name);
    },
    /* One night. Reading the mail is not yet the account. The account is reached by signing in, by the link, or by the session. */
    async night() {
      const tries = await all(intruder), ways = opened(tries), inside = ways.some(d => d !== 'mail');
      let planted = false;
      if (inside && !registered.has('intruder')) { const pair = await newKey(); registered.set('intruder', pair.publicKey); intruder.sign = signer(pair); intruder.key = pair.publicKey; planted = true; }
      const mine = opened(await all(owner)), stranger = opened(await all(guess));
      // The same theft tomorrow: only today's password, copied again.
      const next = opened((await Promise.all(['front', 'mail', 'recovery'].map(d => present({ password }, d)))).flat());
      return {
        tries, ways, inside, planted, nextCopy: next,
        owner: { signIn: mine.includes('front'), mailApp: mine.includes('mail'), recover: mine.includes('recovery') },
        controls: { strangerOpened: stranger, capturedIsGenuine: await subtle.verify(ES256, own.publicKey, captured, answered), key: own.publicKey, answered, captured },
      };
    },
  };
}

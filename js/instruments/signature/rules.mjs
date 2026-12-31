/* Checks a signed publication of this website, in this browser, with ML-DSA-65 and SHA-384.
   Nothing is assumed: if neither the browser nor the pinned library can check the signature, the answer is "unsupported". */

export const ALGORITHM = 'ML-DSA-65';
export const PAGE = '/identity/passkeys-post-quantum/';
export const SENTENCE = 'Phishing is an operational problem today.';
/* Key Alpha. It arrives with the page, so it cannot vouch for the page. A careful reader gets it from somewhere else. */
export const FINGERPRINT = '544050ba2f3d8fde17ee2a9ebc326d97ac9abc47e964349ed2c9022fb5b4d76067c2ef03659b6cbb1e30aaf952cf119e';
/* noble-post-quantum 0.8.1. See vendor/README.md. The page's own signature covers this digest, and so the library. */
export const LIBRARY = { url: new URL('./vendor/ml-dsa-65.mjs', import.meta.url), name: 'noble-post-quantum 0.8.1', sha384: '1212e6fdfbfc844f44e43cb868077d38be84ef30e2fe9fc63f6a2e3e565ee02db89791652e33d1b2f8e691bf2805fa23' };

const SPKI_HEAD = Uint8Array.from([0x30, 0x82, 7, 0xb2, 0x30, 0x0b, 6, 9, 0x60, 0x86, 0x48, 1, 0x65, 3, 4, 3, 0x12, 3, 0x82, 7, 0xa1, 0]);
const text = new TextEncoder();
export const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
export const sha384 = async bytes => hex(new Uint8Array(await crypto.subtle.digest('SHA-384', bytes)));

export function readKey(pem) {
  const body = /^-----BEGIN PUBLIC KEY-----([\sA-Za-z0-9+/=]+)-----END PUBLIC KEY-----\s*$/.exec(pem);
  if (!body) throw Error('not a public key');
  const der = Uint8Array.from(atob(body[1].replace(/\s/g, '')), c => c.charCodeAt(0));
  if (der.length !== SPKI_HEAD.length + 1952 || SPKI_HEAD.some((b, i) => der[i] !== b)) throw Error(`not an ${ALGORITHM} key`);
  return der;
}
const wrapKey = raw => Uint8Array.from([...SPKI_HEAD, ...raw]);

export function readList(manifest) {
  const lines = manifest.split('\n'), facts = {}, files = new Map();
  if (lines.pop() !== '') throw Error('list is cut short');
  for (const line of lines) {
    const fact = /^# ([a-z-]+): (.+)$/.exec(line), file = /^([0-9a-f]{96}) {2}(\/\S*)$/.exec(line);
    if (fact && !files.size && !(fact[1] in facts)) facts[fact[1]] = fact[2];
    else if (file && !files.has(file[2])) files.set(file[2], file[1]);
    else throw Error('list has a line it should not have');
  }
  if (Number(facts.resources) !== files.size) throw Error('list is incomplete');
  return { facts, files };
}

/* The browser's own ML-DSA if it has one, otherwise the pinned library, otherwise nothing. */
export async function findVerifier({ native = true, library = loadLibrary } = {}) {
  if (native) try {
    const probe = await crypto.subtle.generateKey({ name: ALGORITHM }, false, ['sign', 'verify']);
    if (probe.publicKey) return { by: 'browser', async verify(key, message, signature) {
      return crypto.subtle.verify({ name: ALGORITHM }, await crypto.subtle.importKey('spki', key, { name: ALGORITHM }, false, ['verify']), signature, message);
    } };
  } catch { /* not supported here */ }
  try {
    const dsa = await library();
    return { by: 'library', verify: async (key, message, signature) => dsa.verify(signature, message, key.slice(SPKI_HEAD.length)) };
  } catch (error) { return { by: 'none', reason: String(error.message ?? error), verify: null }; }
}

let loaded;
export function loadLibrary() {
  return loaded ??= (async () => {
    const source = await (await fetch(LIBRARY.url)).arrayBuffer();
    if (await sha384(source) !== LIBRARY.sha384) throw Error('the library is not the one this page expects');
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    try { return (await import(url)).ml_dsa65; } finally { URL.revokeObjectURL(url); }
  })().catch(error => { loaded = undefined; throw error; });
}

export async function check(set, verifier, trusted = FINGERPRINT) {
  const message = text.encode(set.list), pageDigest = await sha384(text.encode(set.page));
  const key = readKeyOrBytes(set.key), keyPrint = await sha384(key);
  let signature = 'unsupported', control = null;
  if (verifier.verify) {
    signature = await verifier.verify(key, message, set.signature) ? 'valid' : 'invalid';
    // Control: one flipped bit must be refused, or this verifier says yes to anything.
    const spoiled = Uint8Array.from(set.signature); spoiled[100] ^= 1;
    control = !await verifier.verify(key, message, spoiled);
    if (!control) signature = 'unsupported';
  }
  let list = null;
  try { list = readList(set.list); } catch { /* reported as a page that is not listed */ }
  return { signature, control, checkedBy: verifier.by, page: list?.files.get(PAGE) === pageDigest, key: keyPrint === trusted, release: list?.facts.release ?? null, algorithm: list?.facts['signature-algorithm'] ?? null, listed: list?.files.size ?? 0, pageDigest, keyPrint };
}
const readKeyOrBytes = key => typeof key === 'string' ? readKey(key) : key;

/* Four things an attacker could do, each undoing the check that caught the one before. */
export const ATTEMPTS = {
  none: async set => set,
  page: async (set, words) => ({ ...set, page: set.page.replace(SENTENCE, () => words) }),
  async list(set, words) {
    const next = await ATTEMPTS.page(set, words), was = readList(set.list).files.get(PAGE);
    return { ...next, list: set.list.replace(was, await sha384(text.encode(next.page))) };
  },
  async sign(set, words, older, library = loadLibrary) {
    const next = await ATTEMPTS.list(set, words), dsa = await library();
    const pair = dsa.keygen(crypto.getRandomValues(new Uint8Array(32))), key = wrapKey(pair.publicKey);
    const list = next.list.replace(/^# signing-key: .*$/m, `# signing-key: sha384:${await sha384(key)}`);
    return { ...next, list, key, signature: dsa.sign(text.encode(list), pair.secretKey) };
  },
  older: async (set, words, older) => older,
};

export const noticed = r => r.signature === 'unsupported' ? 'unsupported' : r.signature !== 'valid' ? 'signature' : !r.page ? 'page' : !r.key ? 'key' : 'nothing';

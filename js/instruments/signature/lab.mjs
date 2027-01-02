/* The check of this website's own signature, as a unit of its own. */
import { ALGORITHM, ATTEMPTS, FINGERPRINT, SENTENCE, check, findVerifier, noticed, readList } from './rules.mjs';
import { base64, makeEvidence } from '../lab.mjs';

export const contract = {
  id: 'signature', version: '1.0.0', kind: 'execution',
  question: 'Which change to a signed page gets past the check?',
  environment: `Published files of this website, SHA-384 from Web Crypto, and ${ALGORITHM} from the browser or from one pinned library.`,
  prerequisites: 'A browser with Web Crypto over HTTPS. Without its own ML-DSA, the browser fetches one 57 KB library from this website.',
  operation: 'Hashes the page, looks the hash up in the signed list, checks the list’s signature and compares the key with a fingerprint. Then carries out one attack on copies in memory and checks again.',
  control: 'The published files pass unchanged.',
  negatives: ['The same signature with one bit changed is refused.', 'A changed page, a changed list and a stranger’s key each fail at a different check.'],
  establishes: ['Whether these bytes are the ones that this key signed.'],
  leavesOpen: ['Whether a newer release exists.', 'Whether the article is right.', 'Anything about passkeys, TLS or an organisation’s readiness.'],
  repeat: 'Nothing on the website changes, so choose another step and check again. Outside the page: node scripts/lab.mjs run signature --step sign',
};
/* What a signed list says that it covers. Each release has its own scope, so the page never states one of its own. */
export function coverage(list, result) {
  const { facts, files } = readList(list), trusted = result?.signature === 'valid' && result.key;
  return { release: facts.release, scope: facts.scope, files: files.size, text: `${!result ? 'Scope named in this list' : trusted ? `Signed scope of release ${facts.release}` : 'Scope named in this list, not verified'}: ${facts.scope}.` };
}
const EXPECT = { none: 'nothing', page: 'page', list: 'signature', sign: 'key', older: 'nothing' };

export async function record({ step, sentence, source, result, original, set, expected = null, made, interpretation }) {
  const ok = original.signature === 'valid' && original.page && original.key;
  return makeEvidence(contract, { made, inputs: { step, sentence, source, expected, trustedFingerprint: FINGERPRINT }, interpretation,
    cases: result.signature === 'unsupported' ? [] : [{ name: 'The published files, unchanged', kind: 'control', expected: true, observed: ok }, { name: 'The signature with one bit changed', kind: 'negative', expected: false, observed: !result.control }, ...(sentence === SENTENCE && !['none', 'older'].includes(step) ? [] : [{ name: `What notices the step “${step}”`, kind: 'case', expected: EXPECT[step], observed: noticed(result) }])],
    artefacts: [{ name: 'The checks', origin: 'execution', value: result }, { name: 'The signed list', origin: source.startsWith('this') ? 'execution' : 'fixture', value: set.list },
      { name: 'The signature over that list', origin: 'execution', value: { algorithm: ALGORITHM, bytes: set.signature.length, base64: base64(set.signature), publicKeyPem: typeof set.key === 'string' ? set.key : undefined } }] });
}

/* `load(path)` returns bytes from the samples folder, so that Node can read them from disk. */
export async function run({ step = 'none', sentence = 'Phishing is no longer a problem.', load, library } = {}) {
  if (!(step in ATTEMPTS)) throw RangeError(`no step “${step}”. Use ${Object.keys(ATTEMPTS).join(', ')}`);
  const read = async (release, keyFrom = release) => { const t = async p => new TextDecoder().decode(await load(p)); return { list: await t(`${release}/manifest.txt`), signature: new Uint8Array(await load(`${release}/manifest.sig`)), key: await t(`${keyFrom}/public-key.pem`), page: await t(`${release}/article.txt`) }; };
  const now = await read('2.1.358'), older = await read('2.1.356', '2.1.358'), tool = await findVerifier(library ? { library } : {}), set = await ATTEMPTS[step](now, sentence, older, library), result = await check(set, tool);
  return record({ step, sentence: ['none', 'older'].includes(step) ? SENTENCE : sentence, source: 'published release 2.1.358', result, original: await check(now, tool), set, interpretation: { page: 'The page check noticed.', signature: 'The signature noticed.', key: 'Only the fingerprint noticed.', nothing: 'Nothing noticed.', unsupported: 'No ML-DSA was available, so there is no result.' }[noticed(result)] });
}

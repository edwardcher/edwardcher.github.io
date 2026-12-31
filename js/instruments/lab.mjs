/* What every lab shares, with or without a page: its evidence record, and the checks on a record from another lab.
   Runs in browsers and in Node. `node scripts/lab.mjs` uses the same code.

   A lab is described by a contract: question, environment, operation, control, negatives, establishes, leavesOpen, repeat.
   A record holds what one run did:
     cases      { name, kind: 'control' | 'negative' | 'case', expected, observed }
     artefacts  { name, origin: 'execution' | 'fixture' | 'participant', value } and, for a signature that anybody can check again,
                value: { algorithm, publicKey, message, signature, expected }, all base64 except the last
     upstream   the records it relied on: lab, digest, origin and what was checked
   The digest shows that a record is as it was saved. It does not say who made it. */

export const EVIDENCE = 'edwardcher.lab-evidence/1';
const text = new TextEncoder(), ES256 = { name: 'ECDSA', hash: 'SHA-256' };
export const base64 = data => { let s = ''; for (const b of new Uint8Array(data)) s += String.fromCharCode(b); return btoa(s); };
export const unbase64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* One spelling for one value, so that a digest does not depend on the order of keys. */
export const canonical = v => Array.isArray(v) ? `[${v.map(x => canonical(x ?? null)).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}` : JSON.stringify(v);
export async function digestOf(record) {
  const { digest, ...rest } = record;
  return `sha256:${[...new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(canonical(rest))))].map(b => b.toString(16).padStart(2, '0')).join('')}`;
}

/* A signature with everything needed to check it again somewhere else. */
export async function signatureArtefact(name, key, message, signature, { expected = true, origin = 'execution', ...more } = {}) {
  return { name, origin, value: { algorithm: 'ECDSA P-256 with SHA-256, raw r and s', publicKey: base64(await crypto.subtle.exportKey('spki', key)), message: base64(message), signature: base64(signature), expected, ...more } };
}
export async function verifies({ publicKey, message, signature }) {
  const key = await crypto.subtle.importKey('spki', unbase64(publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify(ES256, key, unbase64(signature), unbase64(message));
}

export async function makeEvidence(contract, { inputs, cases = [], artefacts = [], observations = [], interpretation = '', upstream = [], passes = null, made = new Date() }) {
  const plain = JSON.parse(JSON.stringify({
    schema: EVIDENCE, lab: contract.id, version: contract.version, question: contract.question, made: made.toISOString(), kind: contract.kind,
    environment: contract.environment, operation: contract.operation, inputs, cases, artefacts, observations, interpretation, upstream, passes,
    establishes: contract.establishes, leavesOpen: contract.leavesOpen,
  }));
  return { ...plain, digest: await digestOf(plain) };
}

/* Read a record from another lab as a stranger would. It is usable only when `problems` is empty.
   Every signature in it is checked again here, and has to come out as the record says. */
export async function openEvidence(source, { lab, major = '1', from = 'participant' } = {}) {
  const problems = [], checked = []; let record;
  try { record = typeof source === 'string' ? JSON.parse(source) : structuredClone(source); } catch { return { record: null, problems: ['It is not JSON.'], checked, from }; }
  if (record?.schema !== EVIDENCE) return { record: null, problems: ['It is not a lab evidence record.'], checked, from };
  if (lab && record.lab !== lab) problems.push(`It comes from the lab “${record.lab}”, and “${lab}” is needed.`);
  if (String(record.version).split('.')[0] !== major) problems.push(`Version ${record.version} is not one this lab can read.`);
  if (await digestOf(record) !== record.digest) problems.push('It has been changed since it was saved.'); else checked.push('The digest matches.');
  for (const c of record.cases ?? []) if (c.expected !== c.observed) problems.push(`Its own case failed: ${c.name}.`);
  const signed = (record.artefacts ?? []).filter(a => a.value?.signature && a.value?.publicKey);
  for (const a of signed) { let ok = false; try { ok = await verifies(a.value); } catch { ok = null; } if (ok !== a.value.expected) problems.push(`A signature does not come out as recorded: ${a.name}.`); }
  if (signed.length && !problems.length) checked.push(signed.length === 1 ? 'Its signature was checked again here.' : `Its ${signed.length} signatures were checked again here.`);
  return { record, problems, checked, from };
}
/* What a downstream record says about the one it relied on. */
export const cite = ({ record, from, checked }) => ({ lab: record.lab, version: record.version, digest: record.digest, made: record.made, origin: from === 'page' ? 'saved by the lab itself, in this browser' : 'supplied by the participant', checked, establishes: record.establishes, leavesOpen: record.leavesOpen });

/* Carry one record to the next article. It stays in this tab, only after the reader asks for it, and is read once. */
const SLOT = 'edwardcher.lab-evidence';
export const handOver = record => { try { sessionStorage.setItem(SLOT, JSON.stringify(record)); return true; } catch { return false; } };
export const waiting = lab => { try { const s = sessionStorage.getItem(SLOT); return s && JSON.parse(s).lab === lab ? s : null; } catch { return null; } };
export const pickUp = lab => { const s = waiting(lab); if (s) sessionStorage.removeItem(SLOT); return s; };

export const passed = cases => cases.filter(c => c.expected === c.observed).length;

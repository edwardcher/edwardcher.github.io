/* One certificate, four jobs. The parser, the signature check and the purpose rules are the inspector's own.
   This is not path validation: no revocation, no policies, no name constraints. Open questions stay open. */
import { parseInput, inspect, verify } from './core.mjs?v=176';
import { diagnose, extension } from './diagnostics.mjs';
import { samples } from './sample.mjs';

export const JOBS = {
  logon: { name: 'Log on to Windows', profile: 'Windows Smart Card Logon', purpose: 'Smart card logon' },
  client: { name: 'Identify a client, in mutual TLS', profile: 'Mutual TLS / Client Authentication', purpose: 'TLS client' },
  server: { name: 'Serve a website', profile: 'TLS Server Authentication', purpose: 'TLS server' },
  code: { name: 'Sign software', profile: 'Code Signing', purpose: 'Code signing' },
};

/* `anchors` holds the fingerprints of the authorities that this one system has been told to trust. */
export async function examine(leaf, issuer, job, anchors, now = Date.now()) {
  const { profile, purpose } = JOBS[job], rules = diagnose(leaf, profile, '', now);
  const signed = await verify(leaf, issuer) === 'Signature verified';
  const eku = extension(leaf, '2.5.29.37'), uses = eku?.decoded && Array.isArray(eku.value) ? eku.value : [];
  const anchored = signed && anchors.includes(issuer.fingerprint);
  const who = extension(leaf, '2.5.29.17')?.value?.find(x => x.value.startsWith('UPN: '))?.value.slice(5) ?? null;
  const rows = [
    ['Can it be read?', 'yes', leaf.subject],
    ['Did this authority sign it?', signed ? 'yes' : 'no', signed ? `The signature matches the key of ${issuer.subject}.` : 'The signature does not match.'],
    ['Does this system trust the authority?', anchored ? 'yes' : 'no', anchored ? 'Its administrator added the authority to the list.' : 'The authority is not on the list. The signature is still good.'],
    ['Is it within its dates?', rules.find(r => r.label === 'Validity interval').state === 'pass' ? 'yes' : 'no', `${leaf.notBefore.slice(0, 10)} to ${leaf.notAfter.slice(0, 10)}`],
    ['Was it made for this job?', uses.includes(purpose) ? 'yes' : 'no', uses.length ? `Its permitted uses: ${uses.join(', ')}.` : 'It names no permitted use.'],
    job === 'server' ? ['Whom does it identify?', extension(leaf, '2.5.29.17')?.value?.some(x => x.type === 'DNS') ? 'open' : 'no', 'It contains no host name, so no browser could match it with a website.']
      : job === 'code' ? ['Whom does it identify?', 'open', `${leaf.subject}. Whether that is a publisher you accept is your decision.`]
      : ['Whom does it identify?', 'open', `${who ?? leaf.subject}. Which account that is, only the directory${job === 'client' ? ' or the application' : ''} can say.`],
    ['Has it been revoked?', 'open', 'Nobody asked. This page goes to no network.'],
  ].map(([ask, state, evidence]) => ({ ask, state, evidence }));
  return { rows, refused: rows.filter(r => r.state === 'no'), open: rows.filter(r => r.state === 'open') };
}

export async function evidence() {
  const [leaf, ca] = await Promise.all(parseInput(samples.smartcard).map(inspect));  // the certificate, then the root that signed it
  return { leaf, ca };
}

export async function mount(root) {
  const { leaf, ca } = await evidence(); let job = 'logon', trusted = true;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const word = { yes: 'Yes', no: 'No', open: 'Open' };
  async function draw() {
    const r = await examine(leaf, ca, job, trusted ? [ca.fingerprint] : []);
    const trust = r.refused.some(x => x.ask.includes('trust')), other = r.refused.filter(x => !x.ask.includes('trust'));
    root.querySelector('.oc-result').innerHTML = `<ol>${r.rows.map(x => `<li class="${x.state}"><span>${x.ask}</span><b>${word[x.state]}</b><p>${esc(x.evidence)}</p></li>`).join('')}</ol>
    <p class="oc-end"><strong>${r.refused.length ? 'Refuse it.' : 'Nothing here speaks against it.'}</strong> ${r.refused.length ? (trust && other.length ? 'The authority is unknown here, and even a trusted one would not make this the right certificate for the job.' : trust ? 'The certificate did not change. This system was simply never told to trust the authority.' : 'It is genuine, current and from a trusted authority. It was made for another job.') : `That is not yet a yes. ${['No', 'One', 'Two', 'Three'][r.open.length]} questions are open, and this page cannot answer them.`}</p>`;
    root.querySelectorAll('[data-job]').forEach(b => b.setAttribute('aria-pressed', b.dataset.job === job));
  }
  root.querySelector('.oc-jobs').innerHTML = Object.entries(JOBS).map(([k, j]) => `<button type="button" data-job="${k}">${j.name}</button>`).join('');
  root.addEventListener('click', e => { const b = e.target.closest('[data-job]'); if (b) { job = b.dataset.job; draw(); } });
  root.querySelector('input').addEventListener('change', e => { trusted = e.target.checked; draw(); });
  root.hidden = false; await draw();
  if (location.hash === '#one-certificate') root.scrollIntoView();
}
if (typeof document !== 'undefined') { const root = document.getElementById('one-certificate'); if (root) mount(root); }

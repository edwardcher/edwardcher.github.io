/* One case to solve, on the Diagnose page. It uses the token parser, the signature check, the sample tokens and
   the journey viewer of app.js. Only the comparison with what an application expects is here. */

/* What one token says, against what one application expects. Each answer stands alone: none of them implies the next. */
export function tokenChecks(payload, signature, expected, now) {
  const aud = Array.isArray(payload.aud) ? payload.aud : payload.aud === undefined ? [] : [payload.aud];
  const roles = [].concat(payload.role ?? []);
  return {
    signature: { ok: signature.status === 'verified', found: signature.status === 'verified' ? 'It matches the public key of the provider.' : signature.message, means: 'The token was made by whoever holds the private key, and nobody changed it since.' },
    time: { ok: typeof payload.exp === 'number' && payload.exp > now && !(payload.nbf > now), found: typeof payload.exp === 'number' ? `It expires on ${new Date(payload.exp * 1000).toISOString().slice(0, 10)}.` : 'It has no expiry.', means: 'It may still be used, by the clock of this device.' },
    issuer: { ok: Boolean(expected.issuer) && payload.iss === expected.issuer, found: payload.iss ?? 'missing', wanted: expected.issuer, means: 'It comes from the provider that the application is set up to trust.' },
    audience: { ok: Boolean(expected.audience) && aud.includes(expected.audience), found: aud.join(', ') || 'missing', wanted: expected.audience, means: 'It was made for this application, and not for another one.' },
    permission: { ok: roles.includes(expected.role), found: roles.join(', ') || 'none', wanted: expected.role, means: 'The application lets this person do what they ask for.' },
  };
}

export function startCase({ loadFixtures, parseJWT, verifySignature, journeys, journeySet, importOidcTrace, page, showToast }) {
  const box = document.getElementById('case'); if (!box) return;
  const EXPECTED = { issuer: 'https://mock.identity-workbench.example/issuer', audience: 'demo-client', role: 'approver' };
  const ASK = { signature: 'Is the signature good?', time: 'Is it still valid?', issuer: 'Is it from the right provider?', audience: 'Is it for this application?' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let fixed = false, opened = new Set(), results = null;

  const row = (key, ask, r, open) => `<li class="${open ? (r.ok ? 'ok' : 'bad') : ''}"><button type="button" data-check="${key}" aria-expanded="${open}"><span>${ask}</span><b>${open ? (r.ok ? 'Yes' : 'No') : 'Check'}</b></button>${open ? `<div>${r.wanted ? `<p><i>In the token</i> <code>${esc(r.found)}</code></p>` : `<p>${esc(r.found)}</p>`}${r.wanted ? `<p><i>${key === 'permission' ? 'Needed' : 'The application expects'}</i> <code>${esc(r.wanted)}</code></p>` : ''}<p>${r.ok ? r.means : key === 'audience' ? 'This is why. The token is genuine, and it is meant for somebody else.' : key === 'permission' ? 'The token is fine, and the answer is still no. That is the application’s decision, and no provider makes it.' : 'This would be a reason to refuse it.'}</p></div>` : ''}</li>`;

  function draw(focus) {
    const found = opened.has('audience'), all = Object.keys(ASK).every(k => opened.has(k));
    box.querySelector('.case-body').innerHTML = `<div class="case-token" role="group" aria-label="Which token"><button type="button" data-token="before" aria-pressed="${!fixed}">The refused token</button><button type="button" data-token="after" aria-pressed="${fixed}"${found || fixed ? '' : ' disabled'}>After the fix</button></div>
    <ol class="case-checks">${Object.entries(ASK).map(([k, ask]) => row(k, ask, results[k], opened.has(k))).join('')}${fixed ? row('permission', 'May this person approve a payment?', results.permission, opened.has('permission')) : ''}</ol>
    <div class="case-end" aria-live="polite">${fixed ? `<p><strong>The person is in.</strong> ${opened.has('permission') ? 'Four checks said that the token can be trusted here. The fifth is about something else: what this person may do.' : 'All four checks pass. One question is still open.'}</p><button type="button" class="secondary" data-flow="case-own-client">See the corrected login</button>`
      : found ? `<p><strong>Found it.</strong> Somebody added the new application to the registration of an old one and copied its client ID. The provider did exactly what it was asked. ${all ? '' : 'The other checks would have told you only that the token is genuine.'}</p><div class="actionbar"><button type="button" class="primary" data-token="after">Give it its own client ID →</button><button type="button" class="secondary" data-flow="case-wrong-client">See where it went wrong</button></div>`
      : `<p>${opened.size ? 'That one is fine, so the reason is somewhere else.' : 'Which one would you check first?'}</p>`}</div>`;
    if (focus) box.querySelector(focus)?.focus({ preventScroll: true });
  }

  async function use(after) {
    fixed = after;
    try {
      const f = await loadFixtures(), p = parseJWT(f.tokens[after ? 'valid' : 'audience']);
      results = tokenChecks(p.payload, await verifySignature(p, f.jwks), EXPECTED, Math.floor(Date.now() / 1000));
      opened = new Set(after ? Object.keys(ASK) : []);
      draw(after ? '[data-check=permission]' : null);
    } catch (e) { box.querySelector('.case-body').innerHTML = `<p>The sample token could not be loaded: ${esc(e.message)}</p>`; }
  }

  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.check) { opened.add(b.dataset.check); draw(`[data-check=${b.dataset.check}]`); }
    else if (b.dataset.token) use(b.dataset.token === 'after');
    else if (b.dataset.flow) {
      const r = await fetch(`./samples/${b.dataset.flow}.oidcflow`); if (!r.ok) return showToast('The login trace could not be loaded.');
      const text = await r.text(), title = /^# title: (.*)$/m.exec(text)[1], there = journeys.findIndex(j => j.title === title);
      if (there >= 0) { journeySet(there); } else importOidcTrace(text);
      page('journeys'); document.querySelector('.journey-flow-panel').scrollIntoView({ block: 'start' });
    }
  });
  use(false);
  const open = () => { if (location.hash === '#case') { page('diagnose'); box.scrollIntoView({ block: 'start' }); } };
  addEventListener('hashchange', open); open();
}

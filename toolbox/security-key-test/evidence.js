/* What was asked for, and what the answer shows. Reads the finished exchange and changes nothing.
   A classic script, because lab.js is one. Also loaded by tests/security-key-evidence.test.mjs. */
(function (root) {
  const flagsOf = b64 => {
    if (!b64) return null;
    const raw = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
    return raw.length < 37 ? null : raw.charCodeAt(32);
  };
  /* state: met | gap (accepted, but not what the setting suggests) | open (this page cannot know) */
  function compare(d) {
    if (d?.state !== 'ok') return [];
    const reg = d.operation === 'registration', req = d.request || {}, res = d.response || {}, v = d.verification || {}, sel = req.authenticatorSelection || {};
    const flags = flagsOf(res.authenticatorData), rows = [], uv = reg ? sel.userVerification : req.userVerification;
    const add = (asked, came, state) => rows.push({ asked, came, state });
    if (uv === 'required') add('PIN or biometric: required', v.userVerified ? 'The key says it checked the user.' : 'The key did not check the user.', v.userVerified ? 'met' : 'gap');
    else add(`PIN or biometric: ${uv}`, v.userVerified ? 'The key checked the user anyway.' : 'The key did not check the user, and that was accepted.', v.userVerified ? 'met' : 'gap');
    if (reg) {
      const rk = res.extensions?.credProps?.rk;
      if (sel.residentKey === 'required') add('Sign-in without a username: required', rk === true ? 'The browser reports that the key holds the credential.' : rk === false ? 'The browser reports that the key does not hold it.' : 'The browser does not report it. A discoverable sign-in will show it.', rk === true ? 'met' : rk === false ? 'gap' : 'open');
      else if (rk === true) add(`Sign-in without a username: ${sel.residentKey}`, 'The key stored the credential anyway. It uses a slot.', 'gap');
      if (sel.authenticatorAttachment === 'cross-platform') add('A separate authenticator', res.authenticatorAttachment === 'cross-platform' ? 'Reported as separate. A phone is too.' : res.authenticatorAttachment === 'platform' ? 'Reported as built into this device.' : 'Not reported.', res.authenticatorAttachment === 'cross-platform' ? 'met' : res.authenticatorAttachment === 'platform' ? 'gap' : 'open');
      add(req.excludeCredentials?.length ? `Not one of ${req.excludeCredentials.length} registered under this name` : 'No exclusion list was sent', req.excludeCredentials?.length ? 'A new credential was made.' : 'This name had no record here, so nothing could be refused.', req.excludeCredentials?.length ? 'met' : 'open');
      add('Which model it is', v.aaguid ? 'It names a model. Nobody checked the proof.' : 'It names no model.', 'open');
    } else {
      add('Signed with the registered private key', 'The signature fits the public key saved in this browser.', 'met');
      if (!req.allowCredentials?.length) add('Find the account without a name', 'The key chose the credential and returned its user handle.', 'met');
      add('Counter', v.signCount ? `It moved forward to ${v.signCount}.` : 'This key does not count, so a copy would not show.', v.signCount ? 'met' : 'open');
    }
    if (flags !== null) add('A key that cannot be copied', flags & 8 ? 'This credential may be synced to other devices.' : 'The key says that the credential cannot be backed up. Nobody checked the proof.', flags & 8 ? 'gap' : 'open');
    return rows;
  }

  const INVESTIGATIONS = {
    pin: {
      title: 'Registered with a PIN. Asked for it again?', question: 'You register with a PIN required. Then you sign in with a policy that does not ask for one. Does the sign-in still show that you were checked?',
      guesses: ['Yes, the key remembers', 'Not necessarily'],
      steps: [{ profile: 'pin', say: 'Register with a PIN required.', op: 'registration' }, { profile: 'hardware', say: 'Sign in without asking for a PIN.', op: 'authentication' }],
      read: d => d.verification.userVerified ? 'This time the key checked you although nobody asked. Another key may not, and this policy would accept that too.' : 'The sign-in was accepted without a check. Registration says nothing about later sign-ins. Ask each time, and check each answer.',
    },
    name: {
      title: 'Who are you, without a username?', question: 'You register so that the key holds the credential, then sign in without saying who you are. Where does the name come from?',
      guesses: ['From the browser’s records', 'From the key'],
      steps: [{ profile: 'discoverable', say: 'Register and require that the key holds the credential.', op: 'registration' }, { profile: 'discoverable', say: 'Sign in without a username.', op: 'discoverable authentication' }],
      read: d => d.verification.userHandleMatched ? 'From the key. The request named no credential, and the key returned the user handle it had stored. The browser’s record was needed only for the public key.' : 'The request named no credential, and one came back.',
    },
    twice: {
      title: 'The same key, twice', question: 'You register the same key twice under the same name. What happens the second time?',
      guesses: ['A second credential', 'It is refused'],
      steps: [{ profile: 'hardware', say: 'Register the key.', op: 'registration' }, { profile: 'hardware', say: 'Register the same key again, under the same name.', op: 'registration', refuse: true }],
      read: d => d.error?.name === 'InvalidStateError' ? 'It was refused, because the request listed the first credential. Under another name this page sends no list, so the same key is accepted again.' : d.error ? 'It was not completed. The browser does not say why, so this is not proof that the key was recognised.' : 'A second credential was made. Either it was another key, or the browser did not pass the list on.',
    },
    forget: {
      title: 'Remove the record. Is the credential gone?', question: 'You register so that the key holds the credential, then remove the record in this browser. What does the key do at the next sign-in?',
      guesses: ['It has forgotten too', 'It still answers'],
      steps: [{ profile: 'discoverable', say: 'Register and require that the key holds the credential. Do this twice, with a new test identity the second time.', op: 'registration' }, { profile: 'discoverable', say: 'Remove the first record under “Browser records”. Then sign in without a username and choose the removed one.', op: 'discoverable authentication', refuse: true }],
      read: d => /not in this lab/.test(d.error?.message || '') ? 'The key still answered. Only this browser had forgotten the public key. To remove the credential itself you need the manager of the key.' : d.error ? 'It was not completed, and the browser does not say why.' : 'You chose a credential that this browser still knows. Try again with the removed one.',
    },
  };
  const api = { compare, INVESTIGATIONS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.keyEvidence = api;

  if (typeof document === 'undefined') return;
  const box = document.getElementById('investigations'), out = document.getElementById('evidence-rows');
  if (!box) return;
  const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), text === undefined ? props : { textContent: text, ...props });
  let current = null, guess = null, step = 0, result = '', stepNote = '';
  const act = { registration: 'enroll', authentication: 'auth', 'discoverable authentication': 'discover' };
  function draw(focus) {
    const list = el('div', undefined, { className: 'inv-list' });
    for (const [id, i] of Object.entries(INVESTIGATIONS)) { const b = el('button', i.title, { type: 'button' }); b.dataset.inv = id; b.setAttribute('aria-pressed', String(current === id)); list.append(b); }
    const body = el('div', undefined, { className: 'inv-body' });
    if (current) {
      const i = INVESTIGATIONS[current]; body.append(el('p', i.question));
      const g = el('div', undefined, { className: 'inv-guess' }); g.append(el('span', 'What do you expect?'));
      i.guesses.forEach((t, n) => { const b = el('button', t, { type: 'button', disabled: step > 0 }); b.dataset.guess = n; b.setAttribute('aria-pressed', String(guess === n)); g.append(b); }); body.append(g);
      if (guess !== null) {
        const ol = el('ol'); i.steps.forEach((s, n) => { const li = el('li', s.say); if (n < step) li.className = 'done'; if (n === step) { const b = el('button', 'Do this step', { type: 'button' }); b.dataset.run = ''; li.append(b); if (stepNote) li.append(el('p', stepNote, { className: 'inv-note' })); } ol.append(li); }); body.append(ol);
        if (result) { const r = el('div', undefined, { className: 'inv-result' }); r.append(el('p', `You expected: ${i.guesses[guess]}.`), el('p', result)); const again = el('button', 'Start again', { type: 'button' }); again.dataset.again = ''; r.append(again); body.append(r); }
      }
    }
    box.replaceChildren(list, body); if (focus) box.querySelector(focus)?.focus({ preventScroll: true });
  }
  const reset = () => { guess = null; step = 0; result = ''; stepNote = ''; };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.inv) { current = current === b.dataset.inv ? null : b.dataset.inv; reset(); draw(`[data-inv=${b.dataset.inv}]`); }
    else if (b.dataset.guess) { guess = +b.dataset.guess; draw(`[data-guess="${guess}"]`); }
    else if ('again' in b.dataset) { reset(); draw(`[data-inv=${current}]`); }
    else if ('run' in b.dataset) {
      const s = INVESTIGATIONS[current].steps[step], p = document.getElementById('test-profile');
      p.value = s.profile; p.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById(act[s.op]).click();   // the person's own click starts the browser's dialog; the page never answers it
    }
  });
  addEventListener('fido-lab-diagnostic', e => {
    const d = e.detail, rows = compare(d);
    if (out) { out.hidden = !rows.length; out.replaceChildren(...rows.length ? [el('h3', 'What was asked, and what came back'), ...rows.map(r => { const li = el('div', undefined, { className: `ev ev-${r.state}` }); li.append(el('b', r.asked), el('span', r.came), el('i', { met: 'Shown', gap: 'Look here', open: 'Not proven' }[r.state])); return li; })] : []); }
    if (!current || guess === null || !['ok', 'error', 'interrupted'].includes(d.state)) return;
    const i = INVESTIGATIONS[current], s = i.steps[step]; if (!s || s.op !== d.operation) return;
    if (step === i.steps.length - 1 && (d.state === 'ok' || s.refuse)) { result = i.read(d); step++; stepNote = ''; }
    else if (d.state === 'ok') { step++; stepNote = ''; }
    else stepNote = d.error?.name === 'InvalidStateError' ? 'This key already has a credential under this name. Choose “New test identity” above the buttons, then try again.' : 'It was not completed. Try again when you are ready.';
    draw();
  });
  if (!root.PublicKeyCredential) box.before(el('p', 'This browser cannot use security keys here. You can still read the investigations.', { className: 'inv-note' }));
  draw();
})(typeof window === 'undefined' ? globalThis : window);

/* From a public report to the next thing worth doing. The reader answers three questions about their own business.
   No score and no verdict about a breach: a report cannot know whether this reader's accounts are in it. */

export const QUESTIONS = {
  uses: { ask: 'Do we use this service, or does a supplier of ours?', answers: { yes: 'Yes', no: 'No', unknown: 'I don’t know' } },
  reach: { ask: 'What can those accounts reach?', answers: { admin: 'Administration or money', data: 'Data about people', little: 'Little', unknown: 'I don’t know' } },
  signin: { ask: 'How do our people sign in there?', answers: { password: 'With a password', strong: 'Single sign-on or a passkey', unknown: 'I don’t know' } },
};

export function evidence(r) {
  return {
    Reported: [r.kind !== 'claim' && `${r.source} lists it${r.date && r.date !== 'Unknown' ? ` since ${r.date}` : ''}.`, r.kind !== 'claim' && r.classes?.length ? `Data listed: ${r.classes.join(', ')}.` : null, r.locationMethod === 'source' ? `The source names the country: ${r.place}.` : null].filter(Boolean),
    Claimed: [r.kind === 'claim' && 'An extortion group says so. It has a reason to exaggerate.'].filter(Boolean),
    Inferred: [r.locationMethod === 'inferred' && `The country, ${r.place}, was read out of the text.`].filter(Boolean),
    Unknown: ['Whether any account of yours is in it.', r.kind === 'claim' ? 'Whether it happened.' : r.confirmed ? null : 'Whether the source has confirmed the data.', r.kind === 'breach' ? 'Whether passwords or tokens were taken. None are listed.' : null].filter(Boolean),
  };
}

export function next(r, a) {
  if (a.uses === 'no') return { when: 'Nothing now', what: 'Note the source and the date, and move on.', why: 'A report about somebody else is not work for you.' };
  if (a.uses !== 'yes') return { when: 'First', what: 'Find out whether you use it. Ask whoever keeps the supplier list, and look in your single sign-on catalogue.', why: 'Every other answer depends on this one.' };
  const when = { admin: 'Today', data: 'This week', little: 'With the normal work' }[a.reach] ?? 'First, find out what these accounts can reach. Then';
  const why = { admin: 'These accounts can change things or move money.', data: 'People whose data it is may be affected.', little: 'Not much depends on these accounts.' }[a.reach] ?? 'Without that you cannot say how much it matters.';
  if (r.kind === 'claim') return { when, why, what: `Ask the supplier directly, and ask for an answer in writing.${a.reach === 'admin' ? ' Until it comes, check what their accounts and connections may do in your systems, and take away what they do not need.' : ' Do not reset everything because of a claim.'}` };
  if (r.kind === 'breach') return { when, why, what: 'Ask the supplier which data of yours was included, and whether any tokens or keys were. The source does not list any.' };
  const what = { password: 'Treat the passwords used there as known. Change them, also wherever else they were used, and end the open sessions.', strong: 'There is no password to reuse. Check what is left: API keys, open sessions and the way an account is recovered.' }[a.signin] ?? 'Find out how your people sign in there. If it is a password, treat it as known.';
  return { when, what, why };
}

/* Invented, so that the exercise also works when no source answers. */
export const EXAMPLES = [
  { id: 'example-1', kind: 'secrets', title: 'Northwind Payroll', source: 'Invented example', classes: ['Email addresses', 'Passwords', 'Names'], confirmed: true, place: 'Singapore', summary: 'A payroll service used by many companies. The listed data includes password hashes.', date: '2026-11-03' },
  { id: 'example-2', kind: 'claim', title: 'Harbour Freight Systems — extortion claim', source: 'Invented example', classes: [], confirmed: false, place: 'Germany', summary: 'A group lists a logistics supplier on its site and announces that files will follow. The supplier has said nothing yet.', date: '2026-12-11' },
  { id: 'example-3', kind: 'breach', title: 'Lakeside Learning', source: 'Invented example', classes: ['Email addresses', 'Names'], confirmed: true, place: 'Australia', summary: 'A training platform. Names and e-mail addresses are listed, and no passwords.', date: '2026-10-22' },
];

const answers = {};   // for each report, in this tab only
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function mount(box, r) {
  const a = answers[r.id] ??= {};
  const ev = evidence(r);
  const draw = focus => {
    const ask = ['uses', ...(a.uses === 'yes' ? ['reach', ...(r.kind === 'secrets' ? ['signin'] : [])] : [])], ready = ask.every(k => a[k]), n = ready ? next(r, a) : null;
    box.innerHTML = `<dl class="ev">${Object.entries(ev).filter(([, v]) => v.length).map(([k, v]) => `<div class="ev-${k.toLowerCase()}"><dt>${k}</dt><dd>${v.map(esc).join(' ')}</dd></div>`).join('')}</dl><h3>What is it to us?</h3>${ask.map(k => `<fieldset><legend>${QUESTIONS[k].ask}</legend>${Object.entries(QUESTIONS[k].answers).map(([v, t]) => `<button type="button" data-q="${k}" data-v="${v}" aria-pressed="${a[k] === v}">${t}</button>`).join('')}</fieldset>`).join('')}<div class="next" role="status">${n ? `<b>${n.when}</b><p>${n.what}</p><p class="why">${n.why}</p><p class="why">This does not say that you were breached.</p>` : ''}</div><p class="local">Your answers stay in this tab.</p>`;
    if (focus) box.querySelector(focus)?.focus({ preventScroll: true });
  };
  box.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; a[b.dataset.q] = b.dataset.v; draw(`[data-q=${b.dataset.q}][data-v=${b.dataset.v}]`); };
  draw();
}
if (typeof window !== 'undefined') { window.observatory = { mount, EXAMPLES }; dispatchEvent(new Event('observatory-ready')); }

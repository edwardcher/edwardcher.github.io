/* Making security-key enrolment less painful: a preference, a requirement and a proof. */
import { ARRIVALS, START, outcome, settle } from './rules.mjs';
const SETTINGS = [
  ['hint', 'Suggest security keys first', 'A hint. The browser may ignore it.'],
  ['separate', 'Only a separate device', 'A filter in the browser. A phone is separate too.'],
  ['uv', 'Require a PIN or biometric', 'The key does the check. Your server reads the answer.'],
  ['attest', 'Verify the model', 'Attestation, checked on your server against your list.'],
  ['record', 'Compare with the keys you handed out', 'Needs a proof that names the one key, and a record of who got it.'],
];
export default {
  id: 'issued', version: '1.0.0', label: 'MODEL_ / Which of these gets registered?', method: 'simulation',
  question: 'You issued one kind of key. What else can be registered?',
  lead: 'Switch the settings on, one at a time.',
  scenario: { ...START },
  assumptions: ['Your server checks everything it asks for, also the flag that says the user was verified.', 'The phone and the computer bring no attestation. That is usual for passkeys, but not a rule.', 'The older key has no PIN and is asked for none. A newer one may insist on its PIN.'],
  limits: ['It opens no browser dialog and uses no key.', 'It does not show how much easier a hint makes the choice. That needs people and a pilot.', 'Attestation that names one single key is a special arrangement with the manufacturer, and the browser has to allow it.'],
  roles: { act: '#6fe3ad', line: '#28463a', wire: '#3b4642', head: '#f1f5f3 #f4faf7', body2: '#a9beb5 #b5cac1', quiet: '#96a49e', edge: '#3a6d5a', 'good-wash': '#0f2a20', amber: '#ffb45e', warn: '#ffd29c', 'warn-wash': '#2b2010' },
  css: `
:host { --tone: #6fe3ad; }
.set { display: grid; gap: 0; margin: 0 0 18px; padding: 0; border: 0; } .set label { display: grid; grid-template-columns: 19px 1fr; gap: 0 12px; align-items: center; padding: 7px 0; border-top: 1px solid #28463a; cursor: pointer; font-size: 15.5px; line-height: 1.45; } .set input { width: 18px; height: 18px; margin: 0; accent-color: #6fe3ad; grid-row: 1 / 3; } .set b { font-weight: 600; color: #f1f5f3; } .set small { font-size: 14.5px; line-height: 1.4; color: #a9beb5; } .set label.off { opacity: .55; cursor: default; }
ul.who { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 10px; } .who li { margin: 0; padding: 12px 14px; border: 1px solid #3a6d5a; border-left-width: 5px; border-radius: 6px; background: #0f2a20; min-height: 92px; } .who b { display: block; color: #f4faf7; font-weight: 620; line-height: 1.3; } .who span { display: block; margin-top: 4px; font-size: 14.5px; line-height: 1.4; color: #b5cac1; } .who li.out { background: none; border-color: #3b4642; border-style: dashed; } .who li.out b { color: #96a49e; text-decoration: line-through; } .who li.wrong { border-color: #ffb45e; background: #2b2010; } .who li.wrong span { color: #ffd29c; }
.verdict { font-size: clamp(1.15rem, 3.6cqi, 1.4rem); line-height: 1.4; color: #f1f5f3; margin: 20px 0 6px; }`,
  view({ stage, h, scenario, publish, say }) {
    const now = { ...scenario }, inputs = {}, list = h('ul', { class: 'who' }), verdict = h('p', { class: 'verdict' });
    const form = h('div', { class: 'set', role: 'group', 'aria-label': 'Settings' }, SETTINGS.map(([key, title, note]) => { const input = inputs[key] = h('input', { type: 'checkbox', onchange: () => { now[key] = input.checked; draw(true); } }); return h('label', {}, input, h('b', { text: title }), h('small', { text: note })); }));
    stage.append(form, list, verdict);
    function draw(touched) {
      const s = settle(now), rows = outcome(now), strangers = rows.filter(r => r.in && r.stranger), lost = rows.filter(r => !r.in && !r.stranger);
      for (const [key] of SETTINGS) inputs[key].checked = s[key];
      inputs.record.disabled = !s.attest; inputs.record.parentNode.classList.toggle('off', !s.attest);
      list.replaceChildren(...rows.map((r, i) => h('li', { class: !r.in ? 'out' : r.stranger ? 'wrong' : '' }, h('b', { text: r.name }), h('span', { text: r.in ? (r.stranger ? 'Registered, and you did not issue it.' : `Registered. ${ARRIVALS[i].note}.`) : `Refused. ${r.by}` }))));
      const text = strangers.length === 4 ? (s.hint ? 'The hint puts the right choice first, and refuses nothing. Four things you did not issue can still be registered.' : 'Everything is accepted. The person has to know which choice is the right one.')
        : strangers.length === 1 && strangers[0].id === 'same' ? 'Only the same model from a shop is left. No setting in the request can tell it from yours.'
        : strangers.length ? `${['', 'One thing', 'Two things', 'Three things'][strangers.length]} you did not issue can still be registered.`
        : lost.length ? 'Only a key you issued gets in, and it has checked its owner.' : 'Only keys you issued get in. One of them has not checked who is holding it.';
      verdict.textContent = text;
      if (touched) { say(text); publish({ inputs: { ...s }, observations: rows, interpretation: text }); }
    }
    draw(false);
  },
};

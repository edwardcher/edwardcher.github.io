/* Authentication Is Not Identity: the reader runs the recovery desk. */
import { CALLERS, CHECKS, openRegister, review } from './rules.mjs';
import { approveTask, contract, record } from './lab.mjs';
import { handOver } from '../lab.mjs';

/* What each check touches. One that only reads the record never meets the person who is asking. */
const TOUCHES = { questions: 'both', lastUse: 'record', history: 'record', callback: 'both', colleague: 'both' };

const OUTCOME = {
  'restored': ['Right person', 'Back at work with a new credential.'],
  'wrong-person': ['Wrong person', 'Their credential works perfectly.'],
  'locked-out': ['Turned away', 'This was the employee. They still cannot sign in.'],
  'refused': ['Turned away', 'This was not the employee.'],
};

export default {
  id: 'desk', version: '2.2.0', contract, label: 'LAB_ / The recovery desk', method: 'operation',
  question: 'Three people have lost their credential. Who gets a new one?',
  lead: 'Every credential you issue is a real key, and the application will test it.',
  scenario: { callers: CALLERS, next: '/identity/who-authenticates-the-agent/#lab-authenticate-the-agent-constrain-the-action' },
  assumptions: [
    'The keys, signatures and register are real and exist only on this page. The three callers are invented, and so is what each check finds.',
    'The application sees a valid signature and the record behind the key. Like most applications, it sees nothing else.',
    'The time for each check is illustrative.',
  ],
  limits: [
    'Three callers cannot tell you how often a check fails in practice.',
    'It is no measure of document, liveness or video checks. Each has failure modes of its own, and video can be faked.',
    'It is not a formal assurance assessment.',
  ],
  roles: { plan: '#03080b', grid: '#7dd3fc0d', card: '#06131a #050d12 #10202a', frame: '#234354', line: '#26343c #213038', wire: '#55707e #4f8aa6 #3d6a80 #345567', edge: '#3f5866', head: '#e8f4fa #eef7fb #f1f5f3', body: '#cfe6f1 #c4d0d6', quiet: '#8ea3ae #86a9b9', good: '#8fe0b3', bad: '#ff9f8f', warn: '#ffc46b' },
  css: `
:host { --tone: #7dd3fc; }
.queue { display: flex; gap: 8px; list-style: none; margin: 0 0 12px; padding: 0; } .queue li { flex: 1; font-size: 13px; line-height: 1.35; color: #8ea3ae; padding-top: 7px; border-top: 3px solid #26343c; } .queue li[aria-current] { color: #e8f4fa; border-color: var(--tone); } .queue li[data-done] { border-color: #55707e; }
.plan { border: 1px solid #234354; border-radius: 4px; padding: 14px; background-color: #03080b; background-image: linear-gradient(#7dd3fc0d 1px, transparent 1px), linear-gradient(90deg, #7dd3fc0d 1px, transparent 1px); background-size: 22px 22px; }
.ends { display: flex; justify-content: space-between; align-items: stretch; gap: 20px; } .ends > div { flex: 0 1 43%; border: 1.5px solid #4f8aa6; border-radius: 3px; background: #06131a; padding: 9px 12px; } .ends > :last-child { text-align: right; } .ends small { display: block; font: 12.5px/1.4 ui-monospace, Menlo, monospace; color: #86a9b9; } .ends strong { display: block; font-size: 16px; line-height: 1.3; color: #eef7fb; font-weight: 620; } .ends .open { border-style: dashed; }
blockquote { margin: 0 0 16px; font-size: clamp(1.1rem, 3.8cqi, 1.3rem); line-height: 1.42; color: #f1f5f3; } .key { margin: 0; padding: 10px 0 0; font-size: 13.5px; line-height: 1.4; color: #8ea3ae; }
.checks { list-style: none; margin: 0 13px; padding: 14px 0 2px; border: solid #4f8aa6; border-width: 0 1.5px; } .checks li { position: relative; margin: 0 clamp(18px, 6cqi, 46px) 10px; border: 1px solid #234354; border-radius: 3px; background: #050d12; padding: 0 12px; }
.checks li::before, .checks li::after { content: ''; position: absolute; top: calc(var(--tap) / 2); width: clamp(18px, 6cqi, 46px); height: 0; border-top: 1.5px dashed #3d6a80; } .checks li::before { right: 100%; } .checks li::after { left: 100%; } .checks li[data-touches=record]::before { display: none; } .checks li[data-done] { border-color: #4f8aa6; } .checks li[data-done]::before, .checks li[data-done]::after { border-top: 2px solid var(--tone); } .checks li[data-done=against] { border-color: #ff9f8f; } .checks li[data-done=against]::before, .checks li[data-done=against]::after { border-top-color: #ff9f8f; }
.checks button { width: 100%; min-height: var(--tap); display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: center; text-align: left; background: none; border: 0; padding: 4px 0; font-size: 15px; color: #cfe6f1; line-height: 1.35; } .checks button:hover span:first-child { text-decoration: underline; text-underline-offset: .25em; } .checks button span:last-child { color: #8ea3ae; font-size: 14px; white-space: nowrap; } .checks button:disabled { color: #8ea3ae; min-height: 0; padding: 10px 0 0; font-size: 14px; } .checks button:disabled span:first-child { text-decoration: none; } @container (max-width: 300px) { .checks li { margin-inline: 14px; padding: 0 9px; } .checks li::before, .checks li::after { width: 14px; } .checks button { grid-template-columns: 1fr; gap: 0; font-size: 15px; } } .checks p { margin: 0 0 10px; color: #f1f5f3; line-height: 1.4; }
.decide { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0 0; align-items: center; } .decide p { margin: 0; flex: 1 1 12rem; font-size: 14px; color: #8ea3ae; }
.reveal { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 26px 20px; } .case { border-top: 3px solid #55707e; padding-top: 16px; } .case[data-outcome=wrong-person] { border-color: #ff9f8f; } .case[data-outcome=locked-out] { border-color: #ffc46b; } .case[data-outcome=restored] { border-color: #8fe0b3; } .case svg { width: 100%; max-width: 270px; display: block; } .case rect { fill: #06131a; stroke: #4f8aa6; stroke-width: 1.5; } .case rect.none { fill: none; stroke: #345567; stroke-dasharray: 3 4; } .case text { font: 600 13.5px 'Avenir Next', system-ui, sans-serif; fill: #eef7fb; text-anchor: middle; } .case text.says { font-weight: 500; font-size: 12.5px; fill: #8fe0b3; } .case path { fill: none; stroke: #8fe0b3; stroke-width: 3; } .case[data-withdrawn] .to-key { stroke: #ffc46b; stroke-dasharray: 3 4; } .case[data-withdrawn] .key-state { fill: #ffc46b; } .case[data-withdrawn] .sig { color: #ffc46b; } .case path.cut { stroke: #ff9f8f; } .case text.cut { fill: #ff9f8f; }
.case h4 { margin: 12px 0 2px; font-size: 17px; } .case p { font-size: 15px; line-height: 1.45; margin: 0 0 6px; color: #c4d0d6; } .case .sig { color: #8fe0b3; } .case[data-outcome=wrong-person] h4 { color: #ff9f8f; } .case[data-outcome=locked-out] h4 { color: #ffc46b; } .case[data-outcome=restored] h4 { color: #8fe0b3; }
.verdict { font-size: 19px; line-height: 1.45; color: #f1f5f3; margin: 0 0 1.2rem; } .after { margin-top: 1.4rem; } .next { margin-top: 1.6rem; padding-top: 1.1rem; border-top: 1px solid #213038; } .next h4 { margin: 0 0 4px; font-size: 17px; color: #f1f5f3; } .next select { min-height: var(--tap); background: #10202a; border: 1px solid #3f5866; border-radius: 6px; padding: 0 10px; font-size: 16px; } .next a { color: var(--tone); } .next .decide { margin: 6px 0 10px; }`,

  view({ stage, h, s, scenario, prove, made, say, signal }) {
    const callers = scenario.callers, decisions = {}, credentials = {}, afterWithdrawal = {};
    const register = openRegister(); register.catch(() => {});
    let at = 0;

    const ends = c => h('div', { class: 'ends' }, h('div', { class: 'open' }, h('small', { text: 'Caller' }), h('strong', { text: 'Not known' })), h('div', {}, h('small', { text: 'Record they want' }), h('strong', { text: c.record.role })));
    // Two links, and they are independent: is this person the one on the record, and does the key belong to the record?
    const links = (right, issued) => s('svg', { viewBox: '0 0 224 64', role: 'img', 'aria-label': `The caller ${right ? 'is' : 'is not'} the person on the record.${issued ? ' The key belongs to the record.' : ' No key was issued.'}` },
      s('path', { class: right ? '' : 'cut', d: right ? 'M59 21H83' : 'M59 21H65M77 21H83M66 30L70 12M72 30L76 12' }), s('text', { class: `says ${right ? '' : 'cut'}`, x: 71, y: 58, text: right ? 'same person' : 'not the same' }),
      issued ? [s('path', { class: 'to-key', d: 'M141 21H165' }), s('text', { class: 'says key-state', x: 153, y: 58, text: 'valid key' })] : null,
      [['Caller', 1], ['Record', 83], ['Key', 165]].map(([text, x], i) => i < 2 || issued ? [s('rect', { x, y: 3, width: 58, height: 36, rx: 2 }), s('text', { x: x + 29, y: 25.5, text })] : s('rect', { class: 'none', x, y: 3, width: 58, height: 36, rx: 2 })).flat());
    function counter() {
      const c = callers[at], done = [];
      const cost = h('p', { text: 'You can decide now, or check first.' });
      const list = h('ul', { class: 'checks' }, CHECKS.map(k => {
        const li = h('li', { 'data-touches': TOUCHES[k.id] }), button = h('button', { type: 'button', onclick: () => {
          done.push(k.id); button.disabled = true; li.dataset.done = c.finds[k.id].against ? 'against' : 'seen';
          li.append(h('p', { text: c.finds[k.id].text })); say(c.finds[k.id].text);
          const spent = done.reduce((n, id) => n + CHECKS.find(x => x.id === id).minutes, 0);
          cost.textContent = `${spent} ${spent === 1 ? 'minute' : 'minutes'} spent on this caller.`;
          (list.querySelector('button:enabled') ?? issue).focus({ preventScroll: true });
        } }, h('span', { text: k.name }), h('span', { text: `${k.minutes} min` }));
        li.append(button); return li;
      }));
      const settle = async decision => {
        issue.disabled = refuse.disabled = true;
        try { if (decision === 'issue') credentials[c.id] = await (await register).issue(c.record.role); }
        catch { cost.textContent = 'This browser cannot make a credential here, so there is no result. That needs Web Crypto, which works over HTTPS or on this computer.'; if (!signal.aborted) say(cost.textContent); return; }
        decisions[c.id] = { decision, checks: done };
        if (signal.aborted) return;
        at++;
        at < callers.length ? counter() : await reveal();
        stage.querySelector('[tabindex]')?.focus({ preventScroll: true });
        stage.scrollIntoView({ block: 'nearest' });
      };
      const issue = h('button', { class: 'act', type: 'button', text: 'Issue the credential', onclick: () => settle('issue') });
      const refuse = h('button', { class: 'soft', type: 'button', text: 'Turn them away', onclick: () => settle('refuse') });
      stage.replaceChildren(
        h('ol', { class: 'queue' }, callers.map((x, i) => h('li', { 'aria-current': i === at ? 'step' : null, 'data-done': i < at, text: i < at ? (decisions[x.id].decision === 'issue' ? 'Issued' : 'Turned away') : i === at ? 'At the desk' : 'Waiting' }))),
        h('blockquote', { tabIndex: -1, text: `“${c.says}”` }), h('div', { class: 'plan' }, ends(c), list, h('p', { class: 'key', text: 'A line shows what a check touches. Two of them only read the record.' })), h('div', { class: 'decide' }, issue, refuse, cost));
    }

    async function reveal() {
      const desk = await register, summary = review(decisions, callers), signIns = {};
      for (const id of Object.keys(credentials)) signIns[id] = await desk.signIn(credentials[id]);
      if (signal.aborted) return;
      const valid = Object.values(signIns).filter(x => x.valid && x.accepted).length, { issued, wrong, lockedOut, minutes } = summary;
      let line = !issued ? 'You issued nothing, so there was nothing for the application to accept.'
        : `The application checked ${['', 'the credential', 'both credentials', 'all three credentials'][issued]} you issued and accepted ${valid === issued ? ['', 'it', 'both', 'all three'][issued] : `only ${valid}`}. `;
      if (wrong) line += `${wrong === issued ? (issued === 1 ? 'It belongs' : 'Both belong') : wrong === 1 ? 'One belongs' : 'Two belong'} to the wrong person, and no signature check will ever say so.`;
      else if (issued) line += `It belongs to the right person. The signature did not establish that. ${summary.rows.some(r => r.issued && r.settled) ? 'Your check did.' : 'Neither did you: no check you made could have told them from an impostor.'}`;
      if (lockedOut) line += ' The employee who lost a phone was turned away.';
      const verdict = h('p', { class: 'verdict', tabIndex: -1, text: line });
      const cards = h('div', { class: 'reveal' }, callers.map((c, i) => {
        const row = summary.rows[i], [title, note] = OUTCOME[row.outcome];
        const why = row.outcome === 'wrong-person' && row.warned ? 'One of your checks had warned you.' : row.outcome === 'wrong-person' && row.minutes ? 'Nothing you checked could have told you.' : row.outcome === 'restored' && !row.settled ? 'Right, but no check you made could tell them from an impostor.' : row.outcome === 'refused' && !row.warned ? 'A sound result, from a guess.' : '';
        return h('div', { class: 'case', 'data-outcome': row.outcome },
          links(row.right, row.issued),
          h('h4', { text: title }), h('p', { text: `${note} ${why}`.trim() }), h('p', { text: c.truth }), row.issued ? h('p', { class: 'sig', text: `Signature valid. Signed in as “${signIns[c.id].account}”.` }) : null);
      }));
      const after = h('div', { class: 'after' });
      let approval = null; const show = () => prove(record({ decisions, callers, credentials, signIns, afterWithdrawal, approval, made: made() }));
      const wrongOnes = callers.filter(c => credentials[c.id] && c.person !== 'employee');
      if (wrongOnes.length) after.append(h('button', { class: 'act', type: 'button', text: 'Withdraw what went to the wrong person', onclick: async e => {
        e.target.disabled = true;
        const again = [];
        for (const c of wrongOnes) { desk.withdraw(credentials[c.id].id); again.push(afterWithdrawal[c.id] = await desk.signIn(credentials[c.id])); }
        const refused = again.every(x => x.valid && !x.accepted);
        const told = refused ? 'They tried again. The signature is still valid, and the application now refuses it. Only the entry in the register changed. The hours in between are a separate question: what did they sign, and which sessions are still open?' : 'The withdrawal did not take effect as expected.';
        if (refused) for (const c of wrongOnes) { const card = cards.children[callers.indexOf(c)]; card.dataset.withdrawn = ''; card.querySelector('.key-state').textContent = 'withdrawn'; card.querySelector('.sig').textContent = 'Signature valid. Refused: the credential was withdrawn.'; }
        after.replaceChildren(h('p', { class: 'verdict', text: told })); say(told);
        await show();
      } }));
      stage.replaceChildren(verdict, cards, h('p', { class: 'after', text: `You spent ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} checking. All three callers can answer the security questions, so those answers ${callers.some(c => decisions[c.id].checks.includes('questions')) ? 'told you nothing' : 'would have told you nothing'}.` }), after);
      say(line);
      // The next lab asks what a credential may do. It takes this desk's record, and checks it before relying on it.
      const holders = callers.filter(c => credentials[c.id]);
      if (holders.length) {
        const pick = h('select', { 'aria-label': 'Which credential' }, holders.map(c => h('option', { value: c.id, text: c.record.role, selected: c.record.role === 'Payments approver' }))), told = h('p', { role: 'status' });
        after.after(h('div', { class: 'next' }, h('h4', { text: 'What may a credential do?' }), h('p', { text: 'Let one of them approve a task for an agent, and take this record to the next lab.' }), h('div', { class: 'decide' }, pick, h('button', { class: 'soft', type: 'button', text: 'Approve and carry it over', onclick: async e => {
          e.target.disabled = true; const c = callers.find(x => x.id === pick.value);
          approval = { caller: c.id, task: await approveTask(credentials[c.id], c.record.role) }; const kept = await show(); e.target.disabled = false;
          told.replaceChildren(kept && handOver(kept) ? h('a', { href: scenario.next, text: 'Open the agent lab. It will find this record.' }) : 'This browser does not keep it between pages. Save the record, and open it in the agent lab.');
        } })), told));
      }
      await show();
    }
    counter();
  },
};

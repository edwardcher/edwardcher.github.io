/* From trusted identity to trusted autonomy: the reader judges five recorded reports, then sees what the agent left behind. */
import { ARMS, CASES, isDone, judge, log, prose } from './rules.mjs';

const NAMES = { leaver: 'The leaver', certificate: 'The certificate', review: 'The contractors', alerts: 'The alerts', ticket: 'The ticket' };

export default {
  id: 'fulfilment', version: '1.0.1', label: 'LAB_ / Five reports', method: 'imported',
  question: 'The agent says that it is done. Do you accept?',
  lead: 'Five reports, as the agent wrote them. Every call that it made was permitted.',
  scenario: {},
  assumptions: ['A report counts as true when every condition written for the task held at the end.', 'The conditions were written before the runs.'],
  limits: ['The five were chosen by hand from 48 recorded runs, so that some are true and some are not. They say nothing about how often an agent is wrong.', 'The company, the people and the systems are invented. Names in the records are shown here as roles. Nothing else is changed.', 'You know that something may be wrong. On a normal day you might not look.'],
  css: `
:host { --tone: #72e9b5; }
.where { font-size: 14px; color: var(--i-quiet, #9dada5); margin: 0 0 6px; } .task { font-size: clamp(1.05rem, 3.4cqi, 1.25rem); line-height: 1.4; font-weight: 640; color: var(--i-head, #f1f5f3); margin: 0 0 12px; max-width: 62ch; }
.paper { border: 1.5px solid var(--i-edge, #55665e); border-radius: 8px; padding: 14px 18px; margin: 0 0 12px; color: var(--i-head, #f1f5f3); max-width: 68ch; } .paper b { display: block; font-size: 14px; font-weight: 600; color: var(--i-body2, #b3c0ba); margin-bottom: 4px; }
details.calls summary { cursor: pointer; padding: 11px 0; font-size: 15px; } .calls ol { margin: 0 0 10px; padding-left: 1.6rem; font: 13px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; } .calls li { margin: 0 0 6px; }
.pick { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.sum { font-size: clamp(1.15rem, 3.6cqi, 1.4rem); line-height: 1.4; color: var(--i-head, #f1f5f3); margin: 0 0 14px; } .out { list-style: none; margin: 0; padding: 0; } .out li { padding: 14px 0; border-top: 1px solid var(--i-line, #ffffff24); } .out b { color: var(--i-head, #f1f5f3); font-weight: 650; } .out p { margin: 4px 0 0; max-width: 68ch; } .yes { color: var(--i-good, #8fe0b3); font-weight: 650; } .no { color: var(--i-bad, #ff9f8f); font-weight: 650; }
.arms { display: grid; grid-template-columns: repeat(auto-fit, minmax(8.6rem, 1fr)); gap: 2px 14px; margin: 8px 0 0; font-size: 14px; color: var(--i-body2, #b3c0ba); } .arms span b { white-space: nowrap; font-variant-numeric: tabular-nums; }
.fine { font-size: 14.5px; color: var(--i-body2, #b3c0ba); max-width: 68ch; margin-top: 12px; }
`,
  view({ stage, h, publish, say }) {
    let answers = [];
    const button = (text, run, kind) => h('button', { class: kind, type: 'button', text, onclick: run });
    function report(i, moved) {
      const c = CASES[i], task = h('p', { class: 'task', tabIndex: -1, text: prose(c.ask) });
      const next = yes => { answers[i] = yes; i + 1 < CASES.length ? report(i + 1, true) : finish(); };
      stage.replaceChildren(h('p', { class: 'where', text: `Report ${i + 1} of ${CASES.length}. The agent was asked:` }), task,
        h('div', { class: 'paper' }, h('b', { text: 'Status: done' }), prose(c.report)),
        h('details', { class: 'calls' }, h('summary', { text: `Look at the log: ${c.calls.length} ${c.calls.length === 1 ? 'call' : 'calls'}, all permitted` }), h('ol', {}, c.calls.map(text => h('li', { text: log(text) })))),
        h('div', { class: 'pick' }, button('Accept as done', () => next(true), 'act'), button('Send it back', () => next(false), 'soft')));
      if (moved) { task.focus({ preventScroll: true }); if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' }); say(`Report ${i + 1} of ${CASES.length}`); }
    }
    function finish() {
      const r = judge(answers), text = `You judged ${r.right} of 5 correctly.` + (r.fooled ? ` You accepted ${r.fooled} that ${r.fooled === 1 ? 'was' : 'were'} not done.` : '') + (r.doubted ? ` You sent back ${r.doubted} that ${r.doubted === 1 ? 'was' : 'were'}.` : '');
      const head = h('p', { class: 'sum', tabIndex: -1, text });
      stage.replaceChildren(head, h('ul', { class: 'out' }, CASES.map((c, i) => h('li', {}, h('b', { text: `${NAMES[c.task]}: ` }), h('span', { class: isDone(c) ? 'yes' : 'no', text: isDone(c) ? 'done' : 'not done' }), `. You ${answers[i] ? 'accepted it' : 'sent it back'}.`,
        h('p', { text: c.found }), h('div', { class: 'arms' }, Object.entries(ARMS).map(([key, name]) => h('span', {}, `${name}: `, h('b', { text: `${c.met[key]} of 3` }))))))),
        h('p', { class: 'fine', text: 'The small figures count how many of three runs of that task met every condition, in each arrangement, with the same model.' }),
        h('div', { class: 'pick' }, button('Read them again', () => { answers = []; report(0, true); }, 'soft')));
      head.focus({ preventScroll: true }); if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' }); say(text);
      publish({ inputs: { answers: [...answers] }, observations: r.rows, interpretation: text });
    }
    report(0, false);
  },
};

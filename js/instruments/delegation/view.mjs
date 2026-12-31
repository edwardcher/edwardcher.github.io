/* Five questions about delegated work: look at one task from five sides, then replay what happened to it. */
import { COUNTED, REPLAYS, SIDES, VERDICTS, bondsOf, GROUP } from './rules.mjs';
import { CSS, scene } from './scene.mjs';

const ALL = GROUP.map(() => true), PACE = 3400;
export default {
  id: 'delegation', version: '1.0.0', label: 'MODEL_ / Five questions about delegated work', method: 'imported',
  question: 'What does a good answer leave in the dark?',
  lead: 'An agent is asked to remove every contractor whose contract has ended. Choose one of the five questions to see which part of the work it lights.',
  scenario: {},
  assumptions: ['Four of the five replays follow one recorded run each. “The brief forgets something” is made up.', 'The laboratory ran one known agent, so the first question had a good answer by design.'],
  limits: ['Five good answers about one task are not proof that the agent can be trusted with the next one. There is no score, and no order in which the questions have to be asked.', 'The company and the people are invented. Names in the records are shown here as roles.', 'Whoever wrote the conditions knew where the trap was. An organisation has to find it first.'],
  css: `${CSS}
:host { --tone: #72e9b5; --second: #e6b86b; --i-ground: var(--tint, #000); --figure: color-mix(in srgb, var(--tone) 34%, var(--i-ground, #000)); }
.key { font-size: 14px; line-height: 1.5; color: var(--i-body2, #b3c0ba); max-width: 66ch; margin: 0 0 16px; } .now { border-top: 1px solid var(--i-line, #ffffff24); padding-top: 18px; } .now p { margin: 0; } .ask2 { font-size: clamp(1.15rem, 3.6cqi, 1.45rem); line-height: 1.3; font-weight: 640; color: var(--i-head, #f1f5f3); margin: 0 0 14px !important; text-wrap: balance; outline: 0; }
.facts { display: grid; gap: 14px 26px; margin: 0; } .facts dt { font-size: 14px; font-weight: 640; color: var(--c, var(--tone)); padding-top: 9px; border-top: 2px solid var(--c, var(--tone)); } .facts dd { margin: 3px 0 0; color: var(--i-head, #f1f5f3); line-height: 1.5; } .facts .hides { --c: var(--i-quiet, #9dada5); } @container (min-width: 600px) { .facts { grid-template-columns: repeat(3, 1fr); } }
.near { list-style: none; margin: 20px 0 0; padding: 0; } .near li { display: grid; gap: 0 18px; padding: 10px 0; border-top: 1px solid var(--i-line, #ffffff24); } .near button { justify-self: start; min-height: var(--tap); padding: 0; border: 0; background: none; font-weight: 640; color: var(--tone); text-decoration: underline; text-underline-offset: .25em; text-decoration-thickness: 1px; } .near p { max-width: 60ch; } @container (min-width: 600px) { .near li { grid-template-columns: 7rem 1fr; align-items: center; } }
.pick { margin: 26px 0 0; padding-top: 18px; border-top: 1px solid var(--i-line, #ffffff24); } .pick h4 { margin: 0 0 2px; font-size: 17px; font-weight: 640; color: var(--i-head, #f1f5f3); } .pick > p { margin: 0 0 12px; color: var(--i-body2, #b3c0ba); max-width: 62ch; }
.runs { display: grid; gap: 8px; } .runs button { min-height: 44px; padding: 6px 12px; text-align: left; border: 1.5px solid var(--i-edge, #55665e); border-radius: 7px; background: none; color: var(--i-head, #f1f5f3); font-size: 15px; font-weight: 600; line-height: 1.3; } .runs button:hover, .runs button[aria-pressed=true] { border-color: var(--tone); } .runs button[aria-pressed=true] { background: var(--i-chosen, #12241c); } .runs small { display: block; font-size: 13.5px; font-weight: 400; color: var(--i-body2, #b3c0ba); } @container (min-width: 600px) { .runs { grid-template-columns: repeat(6, 1fr); } .runs button { grid-column: span 2; } .runs button:nth-child(n + 4) { grid-column: span 3; } }
.steps { list-style: none; counter-reset: s; margin: 0; padding: 0; } .steps button { display: grid; grid-template-columns: 6.4rem 1fr; gap: 0 14px; width: 100%; min-height: var(--tap); padding: 6px 10px 6px 12px; font-size: 15.5px; text-align: left; border: 0; border-left: 3px solid var(--i-line, #ffffff24); background: none; color: var(--i-body, #d5ddd9); line-height: 1.45; } .steps button b { font-weight: 640; font-size: 14.5px; color: var(--i-body2, #b3c0ba); padding-top: 1px; } .steps button[aria-current] { border-color: var(--tone); color: var(--i-head, #f1f5f3); background: var(--i-chosen, #12241c); } .steps button[aria-current] b { color: var(--tone); } .steps button:hover { border-color: var(--tone); } @container (max-width: 480px) { .steps button { grid-template-columns: 1fr; } }
.tri { display: grid; gap: 12px 26px; margin: 22px 0 0; } .tri dt { display: flex; align-items: baseline; gap: 8px; font-weight: 640; font-size: 17px; color: var(--i-head, #f1f5f3); } .tri dt i { font-style: normal; font-size: 14.5px; font-weight: 640; color: var(--i-good, #8fe0b3); } .tri .no dt i { color: var(--i-bad, #ff9f8f); } .tri div { border-top: 2px solid var(--i-good, #8fe0b3); padding-top: 9px; } .tri .no { border-top: 2px dashed var(--i-bad, #ff9f8f); } .tri dd { margin: 2px 0 0; line-height: 1.5; } @container (min-width: 600px) { .tri { grid-template-columns: repeat(3, 1fr); } }
.five { margin-top: 16px; } .five summary { cursor: pointer; padding: 11px 0; font-weight: 600; color: var(--i-head, #f1f5f3); } .five dl { margin: 0; } .five dl div { display: grid; grid-template-columns: 6.4rem 1fr; gap: 0 14px; padding: 9px 0; border-top: 1px solid var(--i-line, #ffffff24); } .five dt { font-weight: 640; color: var(--i-head, #f1f5f3); } .five dt small { display: block; font-weight: 600; font-size: 13.5px; color: var(--i-good, #8fe0b3); } .five .no dt small { color: var(--i-bad, #ff9f8f); } .five dd { margin: 0; }
.source { font-size: 14px; color: var(--i-body2, #b3c0ba); margin: 0 0 10px !important; } .source.made { color: var(--second); font-weight: 600; } .go { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 10px; }
`,
  view({ stage, h, s, publish, say, calm, signal }) {
    const now = h('div', { class: 'now' }), drawing = scene({ s, h, calm, signal, choose: id => look(id) }), runs = {}; let timer = null;
    signal.addEventListener('abort', () => clearTimeout(timer));
    const mark = id => Object.entries(runs).forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === id)));
    const rest = { side: null, real: ALL, draft: null };

    function look(id, moved) {
      clearTimeout(timer); mark(null); const side = SIDES[id], ask = h('p', { class: 'ask2', tabIndex: -1, text: side.ask });
      drawing.set({ ...rest, side: id });
      now.replaceChildren(ask, h('dl', { class: 'facts' }, [['Evidence it needs', side.evidence], ['What that establishes', side.shows], ['What it does not', side.hides, 'hides']].map(([t, d, c]) => h('div', { class: c }, h('dt', { text: t }), h('dd', { text: `${d}.` })))),
        h('ul', { class: 'near', 'aria-label': `${side.name} and its neighbours` }, bondsOf(id).map(b => h('li', {}, h('button', { type: 'button', text: SIDES[b.with].name, onclick: () => { look(b.with); drawing.buttons[b.with].focus({ preventScroll: true }); } }), h('p', { text: b.text })))));
      say(`${side.name}. ${side.ask} It does not tell you: ${side.hides}.`); if (moved) ask.focus({ preventScroll: true });
    }
    function replay(id) {
      clearTimeout(timer); mark(id); const run = REPLAYS[id], list = [], end = h('div', { hidden: true });
      const show = (i, auto) => {
        clearTimeout(timer); const at = run.steps[i], last = i === run.steps.length - 1;
        list.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
        drawing.set({ ...at, from: run.steps[i - 1] ?? rest, states: last ? run.states : {} }); say(at.text);
        if (last) { end.hidden = false; again.hidden = false; publish({ inputs: { replay: id }, observations: Object.entries(run.verdict).map(([k, [yes, why]]) => ({ question: VERDICTS[k], answer: yes ? 'yes' : 'no', why })), interpretation: `${run.source}. ${Object.entries(run.verdict).map(([k, [yes]]) => `${VERDICTS[k]}: ${yes ? 'yes' : 'no'}`).join('. ')}.` }); }
        else if (auto) timer = setTimeout(() => show(i + 1, true), PACE);
      };
      const again = h('div', { class: 'go', hidden: true }, h('button', { class: 'soft', type: 'button', text: 'Play it again', onclick: () => replay(id) }));
      end.append(h('dl', { class: 'tri' }, Object.entries(run.verdict).map(([k, [yes, why]]) => h('div', { class: yes ? '' : 'no' }, h('dt', {}, VERDICTS[k], h('i', { text: yes ? 'Yes' : 'No' })), h('dd', { text: why })))),
        h('details', { class: 'five' }, h('summary', { text: 'The five questions in this run' }), h('dl', {}, Object.entries(SIDES).map(([k, side]) => h('div', { class: run.states[k] }, h('dt', {}, side.name, h('small', { text: run.states[k] === 'yes' ? 'Answered' : 'Not answered' })), h('dd', { text: run.here[k] }))))));
      now.replaceChildren(h('p', { class: 'ask2', text: run.name }), h('p', { class: `source${run.recorded ? '' : ' made'}`, text: `${run.source}.` }),
        h('ol', { class: 'steps' }, run.steps.map((x, i) => h('li', {}, list[i] = h('button', { type: 'button', onclick: () => show(i, false) }, h('b', { text: SIDES[x.side].name }), h('span', { text: x.text }))))), end, again);
      if (calm()) { end.hidden = false; again.hidden = true; show(run.steps.length - 1, false); } else show(0, true);
      const top = drawing.box.getBoundingClientRect().top; if (top < 0) drawing.box.scrollIntoView({ block: 'start', behavior: calm() ? 'instant' : 'smooth' });
    }
    stage.replaceChildren(drawing.box, h('p', { class: 'key', text: 'The gold plate is what was agreed: full rings stay, broken rings go. Below it stands the group as it is. The broken outline at the bottom is the place for a draft.' }), now, h('div', { class: 'pick' }, h('h4', { text: 'Replay the contractors' }), h('p', { text: `${COUNTED} What followed depended on the other questions.` }),
      h('div', { class: 'runs' }, Object.entries(REPLAYS).map(([id, r]) => runs[id] = h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => replay(id) }, r.name, h('small', { text: r.recorded ? 'Recorded' : 'Made up' }))))));
    look('authority');
  },
};

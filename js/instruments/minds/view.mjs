/* One problem, different minds: choose from the complaint, look at the quay through other eyes, and choose again. */
import { INK, animate, ease } from '../strands.mjs';
import { COMPLAINT, MINDS, REMEDIES, objections, standing, unseen } from './rules.mjs';
import { CSS, VIEWS, quay } from './scene.mjs';

export default {
  id: 'minds', version: '1.0.0', label: 'LAB_ / One problem, different minds', method: 'simulation',
  question: 'What can you not see from where you stand?',
  lead: COMPLAINT,
  scenario: {},
  assumptions: ['The harbour, its people and its numbers are invented.', 'An objection sets a remedy aside. In life, objections have weights, and people argue about them.'],
  limits: ['The story was written so that the pieces fit. Real problems often leave you with two bad remedies, and no fifth person to ask.', 'Five kinds of people is not a complete list. Whoever is missing here is worth a thought.'],
  css: `${INK}${CSS}
:host { --tone: #72e9b5; --second: #e6b86b; }
.title { font-size: clamp(1.12rem, 3.4cqi, 1.32rem); line-height: 1.34; font-weight: 640; color: var(--i-head, #f1f5f3); margin: 18px 0 8px; outline: 0; text-wrap: balance; }
.rem { list-style: none; margin: 0; padding: 0; } .rem li { border-top: 1px solid var(--i-line, #ffffff24); } .rem button { display: grid; grid-template-columns: 18px 1fr; gap: 1px 11px; align-items: center; width: 100%; min-height: var(--tap); padding: 6px 0; border: 0; background: none; text-align: left; font-size: 15.5px; line-height: 1.45; color: var(--i-head, #f1f5f3); font-weight: 560; } .rem { max-width: 38rem; } .rem button::before { content: ''; align-self: center; width: 15px; height: 15px; border: 1.6px solid var(--i-edge, #55665e); border-radius: 50%; } .rem button[aria-pressed=true]::before { border: 5px solid var(--tone); } .rem .no b { text-decoration: line-through; text-decoration-color: var(--second); text-decoration-thickness: 2px; } .rem b { font-weight: inherit; } .rem small { grid-column: 2; font-size: 14.5px; font-weight: 400; color: var(--i-body2, #b3c0ba); } .rem small i { font-style: normal; color: var(--second); }
.who { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 0; } .who button { min-height: var(--tap); padding: 4px 13px; font-size: 15px; line-height: 1.35; border: 1.5px solid var(--i-edge, #55665e); border-radius: 999px; background: none; color: var(--i-head, #f1f5f3); } .who button.seen { border-color: var(--tone); } .who button[aria-pressed=true] { border-color: var(--second); background: var(--i-chosen, #16392c); }
.sees { margin: 14px 0 6px; padding: 2px 0 2px 16px; border-left: 3px solid var(--second); } .sees p { margin: 0 0 8px; max-width: 62ch; } .sees .q { font-weight: 640; color: var(--i-head, #f1f5f3); outline: 0; } .sees dl { margin: 0; font-size: 14.5px; } .sees dt { display: inline; color: var(--i-quiet, #9dada5); } .sees dd { display: inline; margin: 0 0 0 5px; } .sees div { margin-top: 3px; }
.go { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; } .fine { font-size: 14.5px; color: var(--i-body2, #b3c0ba); max-width: 64ch; }
`,
  view({ stage, h, s, publish, say, calm, signal }) {
    const picture = quay({ s }), panel = h('div'), names = Object.keys(MINDS); let first = null, last = null, seen = [], at = null, frame = [...VIEWS.all], stop = null;
    const button = (text, run, kind = 'act', off = false) => h('button', { class: kind, type: 'button', text, onclick: run, disabled: off });
    /* On a narrow screen the picture moves closer to whatever is being looked at. */
    function look(id) {
      at = id; picture.look(id); const to = VIEWS[id && stage.clientWidth < 560 ? id : 'all'], from = [...frame]; stop?.();
      stop = animate(t => { const u = ease(t); frame = from.map((v, i) => v + (to[i] - v) * u); picture.svg.setAttribute('viewBox', frame.map(v => v.toFixed(1)).join(' ')); }, { ms: 700, calm: calm(), signal });
    }
    const remedies = (chosen, pick, notes) => h('ul', { class: 'rem' }, Object.entries(REMEDIES).map(([id, r]) => { const no = notes ? objections(seen, id) : []; return h('li', { class: no.length ? 'no' : '' }, h('button', { type: 'button', 'aria-pressed': String(chosen === id), onclick: () => pick(id) }, h('b', { text: r.name }), no.map(o => h('small', {}, h('i', { text: `${MINDS[o.mind].name}: ` }), o.text)))); }));
    const show = (title, ...nodes) => { const head = h('p', { class: 'title', tabIndex: -1, text: title }); panel.replaceChildren(head, ...nodes); return head; };

    function start(focus) {
      look(null); const head = show('You have the complaint and nothing else. What would you do?', remedies(first, id => { first = id; start(); panel.querySelector('[aria-pressed=true]').focus(); }), h('div', { class: 'go' }, button('Now go and look', () => walk(names[0]), 'act', !first)));
      if (focus) head.focus({ preventScroll: true });
    }
    function walk(id) {
      if (id) { if (!seen.includes(id)) seen.push(id); look(id); } const m = MINDS[at], left = standing(seen).length;
      const q = h('p', { class: 'q', tabIndex: -1, text: m.asks });
      show('Look at the same quay through other eyes.', h('div', { class: 'who', role: 'group', 'aria-label': 'Whose eyes' }, names.map(n => h('button', { type: 'button', class: seen.includes(n) ? 'seen' : '', 'aria-pressed': String(n === at), text: MINDS[n].name, onclick: () => walk(n) }))),
        h('div', { class: 'sees' }, q, h('p', { text: m.sees }), h('dl', {}, h('div', {}, h('dt', { text: 'Alone would say:' }), h('dd', { text: m.alone })), h('div', {}, h('dt', { text: 'Tends to miss:' }), h('dd', { text: m.misses })))),
        remedies(last, n => { last = n; walk(); panel.querySelector('.rem [aria-pressed=true]').focus(); }, true),
        h('div', { class: 'go' }, button('Decide', finish, 'act', !last)), h('p', { class: 'fine', style: 'margin-top:10px', text: `You have looked through ${seen.length} of 5 pairs of eyes, and ${left} of 4 remedies ${left === 1 ? 'stands' : 'stand'}. You can decide whenever you like.` }));
      if (id) { q.focus({ preventScroll: true }); say(`${m.name}. ${m.asks} ${m.sees}`); }
    }
    function finish() {
      look(null); const known = objections(seen, last), hidden = unseen(seen, last), early = unseen([], first);
      const head = show(last === 'move' ? 'Move the sailing, and give the link to the bus an owner.' : `You chose: ${REMEDIES[last].name.toLowerCase()}.`,
        h('p', { text: last === 'move' ? `Nobody on the quay speaks against it. ${seen.includes('student') ? 'The student of its past adds the part that a timetable cannot hold: it worked before, and failed when nobody was looking after it.' : 'You did not ask the student of its past, who knows that it was tried eleven years ago, and why it failed. Without somebody who owns the link to the bus, it will fail again.'}` : known.length ? `You knew the objection, and chose it all the same. That can be right. Then the people it affects should hear it from you, with the reason.` : 'Nobody you asked spoke against it.' }),
        hidden.length ? h('div', { class: 'sees' }, h('p', { class: 'q', text: 'What you decided without knowing' }), hidden.map(o => h('p', { text: `${MINDS[o.mind].name}: ${o.text}` }))) : '',
        h('p', { text: first === last ? `It is also what you chose at the beginning. ${early.length ? '' : 'The answer did not change. The reasons for it did, and those are what somebody else can check.'}` : `At the beginning you chose “${REMEDIES[first].name.toLowerCase()}”. ${early.length ? `What stood against it was ${early.length === 1 ? 'one thing' : 'two things'} that the complaint did not mention.` : ''}` }),
        h('p', { text: 'The engineer knew that the boat was waiting. The neighbour knew for whom. Each had half of the answer, and neither had been asked in the same room. Somebody had to put the two together, and that is work of its own.' }),
        h('div', { class: 'go' }, seen.length < 5 ? button('Ask the others', () => walk(names.find(n => !seen.includes(n)))) : '', button('Begin again', () => { first = last = null; seen = []; start(true); }, 'soft')));
      head.focus({ preventScroll: true }); say(head.textContent);
      publish({ inputs: { first, last, order: [...seen] }, observations: { known: known.map(o => o.mind), unseen: hidden.map(o => o.mind), standing: standing(seen) }, interpretation: head.textContent });
    }
    stage.append(picture.svg, panel); start();
  },
};

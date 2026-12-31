/* The human context navigator: live one day, then question the assumptions it was built on. */
import { INK } from '../strands.mjs';
import { DAY, LIMITS, OTHERS, PLACES, START, STRANDS, clock, fit, home, live } from './rules.mjs';
import { CSS, scene } from './scene.mjs';

const OUTLOOK = { bare: 'Strands that stay when you simply go', noted: 'Strands that stay when you leave a note', lost: 'Minutes to find your place without a note', found: 'Minutes to find it with one' };
const late = m => m ? `${m} min` : 'None';

export default {
  id: 'navigator', version: '1.0.0', label: 'MODEL_ / The human context navigator', method: 'simulation',
  question: 'How much of you arrives?',
  lead: 'One day, five places and twenty-four strands of attention. Decide how to leave each place.',
  scenario: {},
  assumptions: ['Twenty-four strands, and the number that stays behind each time, are choices made for this drawing. You can change them at the end of the day.', 'Coming back collects the strands that stayed. Without a note, it costs time to find your place.'],
  limits: ['Attention does not come in strands, and nobody has measured yours here.', 'It cannot say which day was a good one. That depends on what the people and the work needed.', 'The assumptions favour leaving a note. Set both numbers equal, and the note is only a delay.'],
  css: `${INK}${CSS}
:host { --tone: #72e9b5; --second: #e6b86b; }
.now { display: grid; gap: 4px 22px; margin-top: 6px; padding-top: 16px; border-top: 1px solid var(--i-line, #ffffff24); } .time { font: 600 15px ui-monospace, Menlo, monospace; color: var(--second); margin: 0; } .title { font-size: clamp(1.15rem, 3.6cqi, 1.4rem); line-height: 1.32; font-weight: 640; color: var(--i-head, #f1f5f3); margin: 0; outline: 0; text-wrap: balance; } .now p { max-width: 62ch; }
.ways { display: grid; gap: 10px; margin: 6px 0 0; } .ways button { min-height: 44px; padding: 7px 13px; text-align: left; border: 1.5px solid var(--i-edge, #55665e); border-radius: 7px; background: none; color: var(--i-head, #f1f5f3); font-size: 15px; font-weight: 600; line-height: 1.3; } .ways button:hover { border-color: var(--tone); } .ways small { display: block; font-size: 13.5px; font-weight: 400; color: var(--i-body2, #b3c0ba); } @container (min-width: 560px) { .ways { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); } }
.back { color: var(--i-body, #d5ddd9); border-left: 3px solid var(--second); padding-left: 12px; margin: 4px 0 6px; } .back.good { border-color: var(--tone); }
.wrap { overflow-x: auto; } table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; margin-top: 8px; } :is(th, td) { text-align: left; padding: 10px 12px 10px 0; border-top: 1px solid var(--i-line, #ffffff24); vertical-align: top; } thead th { border: 0; font-size: 14px; color: var(--i-quiet, #9dada5); } tbody th { font-weight: 640; color: var(--i-head, #f1f5f3); } td { color: var(--i-head, #f1f5f3); }
.ask2 { margin: 24px 0 2px; font-weight: 640; font-size: 17px; color: var(--i-head, #f1f5f3); } .set { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); gap: 0 30px; margin-top: 10px; } .set label { display: grid; grid-template-columns: 1fr auto; gap: 0 12px; align-items: baseline; padding: 9px 0 3px; border-top: 1px solid var(--i-line, #ffffff24); font-size: 15px; } .set output { color: var(--i-head, #f1f5f3); font-weight: 650; } .set input { grid-column: 1/-1; width: 100%; height: 44px; margin: 0; accent-color: var(--tone); cursor: pointer; }
.go { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; } .fine { font-size: 14.5px; color: var(--i-body2, #b3c0ba); }
`,
  view({ stage, h, s, scenario, publish, say, calm, signal }) {
    let picks = [], assume = { ...START, ...scenario.assume }; const drawing = scene({ s, h, calm, signal }), panel = h('div', { class: 'now' });
    const day = i => Math.min(1, ((DAY[i]?.clock ?? 1080) - 540) / 540), put = (v, i, o) => drawing.set({ ...v, day: day(i) }, o);
    const cost = c => [c.minutes ? `${c.minutes} min` : 'At once', c.waits ? 'somebody waits' : '', { bare: `${assume.bare} strands stay`, noted: `${assume.noted} stay`, whole: 'nothing stays', peek: `${c.take} ${c.take === 1 ? 'strand goes' : 'strands go'} with it`, open: `${c.take} stay with the doubt`, stay: 'you stay whole', settle: 'one strand at most stays with each', home: 'as you are' }[c.how]].filter(Boolean).join(', ');
    const returned = (b, place) => !b ? '' : h('p', { class: `back${b.how === 'bare' ? '' : ' good'}`, text: b.how === 'bare' ? `You are back with ${place}. You remember the goal and not the reason. Finding your place takes ${b.minutes} minutes.` : b.how === 'noted' ? `You are back with ${place}. Your note says what was settled, and why. You need ${b.minutes} minutes.` : `You are back with ${place}, and it is where you left it.` });
    const button = (text, run, kind = 'soft') => h('button', { class: kind, type: 'button', text, onclick: run });

    function step(focus = true) {
      const i = picks.length, states = live(picks, assume), v = states.at(-1), d = DAY[i]; put(v, i, { still: !focus }); if (!d) return evening(focus);
      const title = h('p', { class: 'title', tabIndex: -1, text: d.title });
      panel.replaceChildren(h('p', { class: 'time', text: `${clock(d.clock + v.minutes)}  ${PLACES[d.at]}` }), returned(v.back, PLACES[d.at].toLowerCase()), title, h('p', { text: d.text }),
        h('div', { class: 'ways' }, d.choices.map(c => h('button', { type: 'button', onclick: () => { picks.push(c.id); step(); } }, c.name, h('small', { text: cost(c) })))),
        i ? h('div', { class: 'go' }, button('One step back', () => { picks.pop(); step(); })) : '');
      if (focus) { title.focus({ preventScroll: true }); say(`${d.title} ${drawing.words(v)}`); }
    }
    function evening(focus) {
      const title = h('p', { class: 'title', tabIndex: -1 }), rest = h('p'), body = h('tbody'), outs = {};
      const set = h('div', { class: 'set' }, Object.keys(START).map(k => { const out = outs[k] = h('output'), [min, max] = LIMITS[k]; return h('label', {}, h('span', { text: OUTLOOK[k] }), out, h('input', { type: 'range', min, max, step: 1, value: assume[k], oninput: e => { assume[k] = fit(k, e.target.value); tell(true); }, onchange: () => { tell(); say(title.textContent); } })); }));
      function tell(still) {
        const mine = live(picks, assume).at(-1), where = Object.entries(mine.left).filter(([, n]) => n).map(([p, n]) => `${n} with ${PLACES[p].toLowerCase()}`), all = { 'Your day': picks, 'Leaving at once, every time': OTHERS.drift, 'Finishing everything first': OTHERS.whole };
        title.textContent = `${mine.here} of your ${STRANDS} strands came home.`;
        rest.textContent = `${where.length ? `The others stayed: ${where.join(', ')}.` : 'Nothing stayed behind.'} ${mine.minutes ? `You are ${mine.minutes} minutes later than you meant to be` : 'You are on time'}${mine.waits ? `, and other people waited ${mine.waits} minutes for you in all.` : ', and nobody waited for you.'}`;
        body.replaceChildren(...Object.entries(all).map(([name, p]) => { const r = home(p, assume); return h('tr', {}, h('th', { scope: 'row', text: name }), h('td', { text: `${r.strands} of ${STRANDS}` }), h('td', { text: late(r.minutes) }), h('td', { text: late(r.waits) })); }));
        for (const [k, out] of Object.entries(outs)) out.textContent = `${assume[k]}${k === 'lost' || k === 'found' ? ' min' : ''}`;
        put(mine, DAY.length, { still }); publish({ inputs: { picks: [...picks], assume: { ...assume } }, observations: home(picks, assume), interpretation: `${title.textContent} ${rest.textContent}` });
      }
      panel.replaceChildren(h('p', { class: 'time', text: 'Evening' }), title, rest, h('div', { class: 'wrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['', 'Came home', 'Later home', 'Others waited'].map(t => h('th', { scope: 'col', text: t })))), body)),
        h('p', { class: 'ask2', text: 'Do you believe the numbers?' }), h('p', { class: 'fine', text: 'They are mine. Put in your own, and all three days are counted again.' }), set, h('div', { class: 'go' }, button('Live the day again', () => { picks = []; step(); }, 'act'), button('Change the last decision', () => { picks.pop(); step(); })));
      tell(!focus); if (focus) { title.focus({ preventScroll: true }); say(`${title.textContent} ${rest.textContent}`); }
    }
    stage.append(drawing.svg, panel); step(false);
  },
};

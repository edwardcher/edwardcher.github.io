/* The human context navigator: one day, twenty-four strands, and a few stated assumptions. It predicts nothing. */
export const STRANDS = 24;
export const PLACES = { design: 'The design', customer: 'The customer', decision: 'The decision', idea: 'The idea', home: 'Home' };
/* What the reader may question. `bare` stays behind when you simply go, `noted` when you leave a note. */
export const START = { bare: 5, noted: 2, lost: 15, found: 3 };
export const LIMITS = { bare: [0, 12], noted: [0, 12], lost: [0, 40], found: [0, 40] };
export const fit = (key, value) => { const v = Math.round(Number(value)), [low, high] = LIMITS[key]; return Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : START[key]; };

/* Each step: where you are, what happens, and the ways to answer it. `to` is where you go next.
   how: 'bare' or 'noted' leaves strands behind, 'whole' leaves none. minutes are yours; waits are minutes that somebody else spends waiting. */
export const DAY = [
  { at: 'design', clock: 540, title: 'The design is nearly clear.', text: 'Two days of thinking have come together, and the last piece is almost in place. A customer expects you now.', to: 'customer', choices: [
    { id: 'go', name: 'Go now', how: 'bare', minutes: 0, waits: 0 }, { id: 'note', name: 'Leave a note, then go', how: 'noted', minutes: 5, waits: 5 }, { id: 'finish', name: 'Finish the thought', how: 'whole', minutes: 40, waits: 40 }] },
  { at: 'customer', clock: 630, title: 'A message arrives while the customer is speaking.', text: 'The numbers for this afternoon’s decision are ready. You could look at them under the table.', choices: [
    { id: 'look', name: 'Look at them', how: 'peek', of: 'decision', take: 3, minutes: 0, waits: 0 }, { id: 'wait', name: 'Let them wait', how: 'stay', minutes: 0, waits: 0 }] },
  { at: 'customer', clock: 660, title: 'The customer has said something important, and not quite finished saying it.', text: 'Your own design is waiting for you.', to: 'design', choices: [
    { id: 'go', name: 'Thank them and go', how: 'bare', minutes: 0, waits: 0 }, { id: 'note', name: 'Write down what is still open', how: 'noted', minutes: 5, waits: 0 }, { id: 'finish', name: 'Stay until it is said', how: 'whole', minutes: 25, waits: 0 }] },
  { at: 'design', clock: 810, title: 'You are back in the design, and are called away again.', text: 'The people who need the decision are in the room.', to: 'decision', choices: [
    { id: 'go', name: 'Go now', how: 'bare', minutes: 0, waits: 0 }, { id: 'note', name: 'Leave a note, then go', how: 'noted', minutes: 5, waits: 5 }, { id: 'finish', name: 'Finish it first', how: 'whole', minutes: 45, waits: 45 }] },
  { at: 'decision', clock: 900, title: 'The numbers support the decision. Something about them bothers you.', text: 'You cannot yet say what it is. Everybody is ready to sign.', choices: [
    { id: 'fast', name: 'Decide, and leave it there', how: 'open', take: 3, minutes: 0, waits: 0 }, { id: 'slow', name: 'Ask what bothers you', how: 'stay', minutes: 20, waits: 20 }] },
  { at: 'decision', clock: 960, title: 'An idea turns up, from a book you were reading last night.', text: 'It has nothing to do with today, and it is a good one.', choices: [
    { id: 'follow', name: 'Follow it for a while', how: 'peek', of: 'idea', take: 4, minutes: 45, waits: 0 }, { id: 'line', name: 'Write one line about it', how: 'peek', of: 'idea', take: 1, minutes: 2, waits: 0 }, { id: 'drop', name: 'Let it pass', how: 'stay', minutes: 0, waits: 0 }] },
  { at: 'decision', clock: 1080, title: 'You are at your own door.', text: 'You can hear them inside.', to: 'home', choices: [
    { id: 'in', name: 'Walk in', how: 'home', minutes: 0, waits: 0 }, { id: 'pause', name: 'Stop for a moment first', how: 'settle', minutes: 5, waits: 5 }] },
];
export const OTHERS = { drift: ['go', 'look', 'go', 'go', 'fast', 'follow', 'in'], whole: ['finish', 'wait', 'finish', 'finish', 'slow', 'drop', 'in'] };

/** Live the day as far as the picks go. Returns every state on the way, so that a picture can move from one to the next. */
export function live(picks, assume = START) {
  const left = { design: 0, customer: 0, decision: 0, idea: 0 }, how = {}; let minutes = 0, waits = 0, at = 'design'; const states = [];
  const total = () => Object.values(left).reduce((a, b) => a + b, 0), room = n => Math.min(n, STRANDS - total() - 1);     // somebody is always at least a little here
  const snap = extra => states.push({ at, left: { ...left }, here: STRANDS - total(), how: { ...how }, minutes, waits, ...extra });
  snap({ back: null });
  for (const [i, id] of picks.entries()) {
    const step = DAY[i], pick = step.choices.find(c => c.id === id); if (!pick) throw new RangeError(`${id} is not a choice at step ${i + 1}`);
    minutes += pick.minutes; waits += pick.waits; let back = null;
    if (pick.how === 'peek') left[pick.of] += room(pick.take);
    if (pick.how === 'open') { left[at] += room(pick.take); how[at] = 'bare'; }
    if (pick.how === 'settle') for (const k of Object.keys(left)) left[k] = Math.min(left[k], 1);
    if (step.to) {
      if (pick.how === 'bare' || pick.how === 'noted') { left[at] += room(assume[pick.how]); how[at] = pick.how; }
      if (pick.how === 'whole') { left[at] = 0; how[at] = 'whole'; }
      at = step.to;
      if (left[at] !== undefined) {                                       // coming back collects what stayed there, and costs time when nothing says where you were
        if (how[at] === 'bare' || how[at] === 'noted') { back = { how: how[at], minutes: how[at] === 'bare' ? assume.lost : assume.found }; minutes += back.minutes; }
        else if (how[at] === 'whole') back = { how: 'whole', minutes: 0 };
        left[at] = 0;
      }
    }
    snap({ back });
  }
  return states;
}
export const home = (picks, assume) => { const last = live(picks, assume).at(-1); return { strands: last.here, minutes: last.minutes, waits: last.waits, left: last.left }; };
export const clock = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

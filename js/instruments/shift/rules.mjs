/* One twelve-hour shift, worked three times: with a key built into the workstation, with a security key and with a
   smart card. Every delay comes from a rule below and a duration in MINUTES. Change either and the result changes. */

export const START = { desks: 'shared', night: false, readers: true, signing: false, spare: true, separate: true, fails: true, lost: false };

/* Illustrative durations. They are the first thing to replace with your own measurements. */
export const MINUTES = { move: 2, enrol: 25, laptop: 90, findReader: 15, signCard: 1, signService: 2, noSignature: 40, spareKey: 3, newKey: 20, newCard: 60, reissue: 60 };
export const SHIFT = 720;

export const CREDENTIALS = [
  { id: 'built-in', name: 'Built-in key', note: 'Lives in the workstation' },
  { id: 'key', name: 'Security key', note: 'Carried, for sign-in' },
  { id: 'card', name: 'Smart card', note: 'Carried, for door, sign-in and signing' },
];

const works = why => ({ state: 'works', lost: 0, why });
const delay = (lost, why) => ({ state: 'delay', lost, why });
const stop = (from, why) => ({ state: 'stop', lost: SHIFT - from, why });

const STOPS = [
  { id: 'enter', at: 0, title: 'Enter the hangar', rule: c => works(c === 'card' ? 'The card opens the door.' : 'A separate badge opens the door.') },
  { id: 'signin', at: 15, title: 'Sign in', rule: c => works({ 'built-in': 'The key enrolled on this workstation answers.', key: 'The key goes into the workstation.', card: 'The card goes into the reader.' }[c]) },
  { id: 'fails', at: 220, title: 'The workstation fails', when: s => s.fails, rule(c, s, m) {
    if (c === 'built-in') return s.desks === 'shared' ? delay(m.enrol, 'The key died with the workstation. Enrol again on the next one.') : delay(m.laptop, 'The key was in the laptop. Prepare a new laptop and enrol again.');
    if (c === 'card' && !s.readers) return delay(m.findReader, 'The next workstation has no reader. Find one that does.');
    return delay(m.move, `Move to the next workstation. The ${c === 'card' ? 'card' : 'key'} comes along.`);
  } },
  { id: 'sign', at: 330, title: 'Approve a record', rule(c, s, m) {
    if (c === 'card') return delay(m.signCard, 'The certificate on the card signs the record.');
    return s.signing ? delay(m.signService, 'A signing service signs in their name.') : delay(m.noSignature, 'Nothing here can sign in their name. Find somebody who can, or use paper.');
  } },
  { id: 'lost', at: 480, title: 'The credential is lost', when: s => s.lost, rule(c, s, m, now) {
    if (c === 'built-in') return s.desks === 'shared' ? works('There was nothing to carry, so nothing to lose.') : delay(m.laptop, 'The laptop is gone, and the key with it.');
    if (c === 'key') return s.spare ? delay(m.spareKey, 'The spare key is already enrolled.') : s.night ? stop(now, 'No spare, and nobody to enrol a new key until morning.') : delay(m.newKey, 'Enrol a new key at the help desk.');
    return s.night ? stop(now, 'Door, sign-in and signing are all gone, and the card desk opens in the morning.') : delay(m.newCard, 'Door, sign-in and signing all wait for a new card.');
  } },
  { id: 'withdrawn', at: 600, title: 'Signing authority is withdrawn', rule(c, s, m, now) {
    if (c !== 'card' || s.separate) return works('Signing stops. The door and sign-in carry on.');
    return s.night ? stop(now, 'Signing cannot be withdrawn alone, so the whole card is, and nobody can issue another tonight.') : delay(m.reissue, 'Signing cannot be withdrawn alone. The whole card is replaced.');
  } },
  { id: 'leave', at: 690, title: 'Hand over and leave', rule: () => works('The shift is over.') },
];

export function workShift(situation, minutes = MINUTES) {
  const m = { ...MINUTES, ...minutes };
  return Object.fromEntries(CREDENTIALS.map(({ id }) => {
    let lost = 0, stopped = false;
    const steps = STOPS.filter(x => !x.when || x.when(situation)).map(x => {
      const at = Math.min(SHIFT, x.at + lost);
      if (stopped) return { id: x.id, title: x.title, at, state: 'never', lost: 0, why: 'Never reached.' };
      const r = x.rule(id, situation, m, at);
      lost += r.lost; stopped = r.state === 'stop';
      return { id: x.id, title: x.title, at, ...r };
    });
    return [id, { steps, lost: Math.min(SHIFT, lost), finished: !stopped }];
  }));
}

/* The same situation on an ordinary shift and on the one where the credential is lost. */
export function compare(situation, minutes) {
  const total = lost => Object.fromEntries(Object.entries(workShift({ ...situation, lost }, minutes)).map(([k, v]) => [k, v.lost]));
  const ordinary = total(false), whenLost = total(true);
  const least = t => { const low = Math.min(...Object.values(t)); return Object.keys(t).filter(k => t[k] === low); };
  const others = ['built-in', 'key'], rival = others.reduce((a, b) => (ordinary[b] < ordinary[a] ? b : a));
  const saves = ordinary[rival] - ordinary.card, costs = whenLost.card - whenLost[rival];
  // Shifts between losses at which the card and its best rival come out level.
  return { ordinary, whenLost, best: least(ordinary), bestWhenLost: least(whenLost), rival, saves, costs, level: saves > 0 && costs > 0 ? (costs + saves) / saves : null };
}

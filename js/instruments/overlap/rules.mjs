/* Moving an organisation from one signature algorithm to another, and choosing when to stop accepting the old one.
   Two dates decide who has moved: when their applications accept the new algorithm, and when they hold a device that has it. */

export const YEARS = [2027, 2042];
export const START = { people: 10000, upgradable: 30, unknown: 20, cycle: 5, buy: 2028, services: 2029, withdraw: 2031, planning: 2035, tidy: false };
const PHASES = 400;

/* When does the owner of a device bought `phase` of a cycle ago move? A device replaced before the organisation
   buys compatible ones is replaced by another old one, and waits a whole further cycle. */
export function movesAt(phase, { cycle, buy, services }) {
  let next = YEARS[0] + phase * cycle;
  while (next < buy) next += cycle;
  return Math.max(next, services);
}

export function groups(s) {
  const unknown = Math.min(s.unknown, 100 - s.upgradable), of = share => Math.round(s.people * share / 100);
  const upgrade = of(s.upgradable), undecided = of(unknown);
  return { upgrade, unknown: undecided, replace: s.people - upgrade - undecided };
}

/* Known movers at time t. People with an unknown device are counted apart and never guessed at. */
export function movedBy(t, s) {
  const g = groups(s), first = Math.max(s.buy, s.services);
  const upgraded = Math.round(g.upgrade * Math.min(1, Math.max(0, t - first)));   // upgrades are spread over a year
  let ready = 0;
  for (let i = 0; i < PHASES; i++) if (movesAt((i + .5) / PHASES, s) <= t) ready++;
  return { upgraded, replaced: Math.round(g.replace * ready / PHASES), unknown: g.unknown };
}

export function assess(s) {
  const at = movedBy(s.withdraw, s), moved = at.upgraded + at.replaced, stranded = s.people - moved - at.unknown;
  // Until the old key is withdrawn it opens the account, whether or not its owner has moved.
  let exposed = 0;
  const step = 1 / 12;
  for (let t = Math.max(s.planning, YEARS[0]); t < s.withdraw - 1e-9; t += step) {
    const m = s.tidy ? movedBy(t, s) : null;
    exposed += (m ? s.people - m.upgraded - m.replaced : s.people) * step;
  }
  let done = YEARS[0];
  while (done < 2060 && movedBy(done, s).upgraded + movedBy(done, s).replaced < s.people - at.unknown) done += .25;
  const accepted = s.tidy ? s.people - moved : s.people;
  return { moved, stranded, unknown: at.unknown, accepted, exposed: Math.round(exposed), lastKnownMove: done, yearsLate: Math.max(0, s.withdraw - s.planning) };
}

/* Four ways to sign in, and the people whose password still works on some of them.

   The estate is written out as groups. Everybody in a group is in the same position: the same routes still take their
   password, and either all or none of them also need a second, independent check. Every figure is a count over these
   groups, so nothing is estimated. The groups themselves are invented.

   The programme's report counts one route at a time, and takes a route that nobody checked as finished. */

export const ROUTES = [
  { id: 'signin', name: 'Main sign-in', short: 'Sign-in' }, { id: 'older', name: 'Older applications', short: 'Older apps' },
  { id: 'recovery', name: 'Account recovery', short: 'Recovery' }, { id: 'admin', name: 'Admin tools', short: 'Admin tools' },
];
export const START = {
  groups: [
    { people: 200, open: ['older', 'recovery', 'admin'], second: true },
    { people: 100, open: ['admin'], second: true },
    { people: 250, open: ['signin', 'older', 'recovery'] },
    { people: 100, open: ['signin', 'recovery'] },
    { people: 150, open: ['signin'], second: true },
    { people: 150, open: ['older', 'recovery'] },
    { people: 600, open: ['older'] },
    { people: 1000, open: [], unchecked: 'older', found: 250 },     // found: how many a check would find still open
    { people: 755, open: ['recovery'] },
    { people: 345, open: ['recovery'], second: true },
    { people: 6350, open: [] },
  ],
};
export const JOBS = [...ROUTES.map(r => r.id), 'check'];

export const stateOf = g => g.open.length ? g.second ? 'second' : 'exposed' : g.unchecked ? 'unchecked' : 'finished';

export function measure(groups) {
  const known = new Set(ROUTES.map(r => r.id));
  for (const g of groups) if (!Number.isInteger(g.people) || g.people < 0 || g.open.some(id => !known.has(id)) || g.unchecked && (g.open.length || !known.has(g.unchecked) || !(g.found >= 0 && g.found <= g.people))) throw RangeError('group');
  const sum = pick => groups.reduce((n, g) => n + (pick(g) ? g.people : 0), 0), people = sum(() => true); if (!people) throw RangeError('nobody');
  const routes = ROUTES.map(r => { const open = sum(g => g.open.includes(r.id)), unchecked = sum(g => g.unchecked === r.id); return { ...r, open, unchecked, reported: 100 * (1 - open / people) }; });
  const counts = Object.fromEntries(['exposed', 'second', 'unchecked', 'finished'].map(k => [k, sum(g => stateOf(g) === k)]));
  // What the same report would allow if nobody knew who the people are: all on one another, or never the same person twice.
  const dark = routes.map(r => r.open + r.unchecked), total = a => Math.min(people, a.reduce((x, y) => x + y, 0));
  return { people, routes, counts, unfinished: people - counts.finished, average: routes.reduce((n, r) => n + r.reported, 0) / routes.length, bounds: [Math.max(...dark), total(dark)] };
}

/* One job. A route's job ends the password there for everybody known to use it. A check changes nothing about anybody:
   it sorts the unchecked people into finished and still open. */
export function apply(groups, job) {
  if (!JOBS.includes(job)) throw RangeError(job);
  if (job !== 'check') return groups.map(g => ({ ...g, open: g.open.filter(id => id !== job) }));
  return groups.flatMap(g => { if (!g.unchecked) return [g]; const { unchecked, found, ...rest } = g; return [{ ...rest, people: found, open: [unchecked] }, { ...rest, people: g.people - found }].filter(x => x.people); });
}

/* What a job would do now, before anybody starts it. */
export function effect(groups, job) {
  const before = measure(groups), after = measure(apply(groups, job)), touched = job === 'check' ? groups.reduce((n, g) => n + (g.unchecked ? g.people : 0), 0) : before.routes.find(r => r.id === job).open;
  return { job, touched, finished: after.counts.finished - before.counts.finished, report: after.average - before.average };
}

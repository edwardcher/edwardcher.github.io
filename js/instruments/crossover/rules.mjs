/* Five ways to answer one modernisation proposal, compared over the same 36 months.
   Money, months of continued exposure and obligations stay separate. Only money is added up. */

export const HORIZON = 36;
export const START = {
  annual: 120000,      // yearly cost that really ends when the old system is retired
  extra: 0,            // what has to be fixed first if the work starts today
  investment: 180000, rollout: 6, wait: 12,
  priceChange: 0,      // % change in the investment for anything started later
  easyShare: 60,       // % of the programme that does not depend on the fix, 0 when it cannot be split
  splitCost: 15,       // % added to the investment by running it in two phases
  prepareCost: 10000, canPrepare: true,
  deadline: null,      // month by which the old route must be closed, whatever it costs
};
export const OPTIONS = [
  { id: 'act', name: 'Act now', doing: 'acting now' }, { id: 'phase', name: 'Phase it', doing: 'phasing the work' },
  { id: 'prepare', name: 'Prepare first', doing: 'preparing first' }, { id: 'defer', name: 'Defer', doing: 'deferring' }, { id: 'retain', name: 'Retain', doing: 'retaining what you have' },
];

export function weigh(s) {
  const earned = start => s.annual / 12 * Math.max(0, HORIZON - start - s.rollout), later = 1 + s.priceChange / 100, early = s.easyShare / 100, soon = s.wait / 2;
  const row = (id, net, closed, possible = true) => ({ id, net: Math.round(net), closed: Math.min(HORIZON, closed), never: closed > HORIZON, possible, allowed: possible && (s.deadline === null || closed <= s.deadline) });
  return [
    row('act', earned(0) - s.investment - s.extra, s.rollout),
    // The easy part starts today without the fix. The rest starts after the wait.
    row('phase', early * (earned(0) - s.investment) + (1 - early) * (earned(s.wait) - s.investment * later) - s.investment * s.splitCost / 100, s.wait + s.rollout, s.easyShare > 0),
    // Work on the dependency itself, and start in half the time.
    row('prepare', earned(soon) - s.investment * later - s.prepareCost, soon + s.rollout, s.canPrepare),
    row('defer', earned(s.wait) - s.investment * later, s.wait + s.rollout),
    row('retain', 0, Infinity),
  ];
}

/* The money month by month, as corners [month, total]. The last corner is the option's result above. */
export function course(s, id) {
  const later = 1 + s.priceChange / 100, early = s.easyShare / 100, soon = s.wait / 2, all = s.investment;
  const plan = {
    act: [[[0, -all - s.extra]], [[s.rollout, 1]]],
    phase: [[[0, -all * (early + s.splitCost / 100)], [s.wait, -all * later * (1 - early)]], [[s.rollout, early], [s.wait + s.rollout, 1 - early]]],
    prepare: [[[0, -s.prepareCost], [soon, -all * later]], [[soon + s.rollout, 1]]],
    defer: [[[s.wait, -all * later]], [[s.wait + s.rollout, 1]]],
    retain: [[], []],
  }[id], [paid, saves] = plan;
  const at = (t, including) => paid.reduce((n, [m, v]) => n + (m < t || including && m === t ? v : 0), 0) + saves.reduce((n, [m, share]) => n + s.annual / 12 * share * Math.max(0, t - m), 0);
  const corners = [...new Set([0, ...paid.map(p => p[0]), ...saves.map(p => p[0]), HORIZON])].filter(t => t <= HORIZON).sort((a, b) => a - b);
  return corners.flatMap(t => [[t, at(t, false)], [t, at(t, true)]]).filter(([t, v], i, a) => !i || t !== a[i - 1][0] || v !== a[i - 1][1]);
}

export function decide(s) {
  const rows = weigh(s), open = rows.filter(r => r.allowed).sort((a, b) => b.net - a.net);
  return { rows, best: open[0] ?? null, next: open[1] ?? null, margin: open[1] ? open[0].net - open[1].net : null };
}

/* How far one assumption can move before the answer changes. */
export function turningPoint(s, key, step, limit) {
  const was = decide(s).best?.id;
  for (let v = s[key] + step; step > 0 ? v <= limit : v >= limit; v += step) {
    const now = decide({ ...s, [key]: v }).best?.id;
    if (now !== was) return { value: v, to: now ?? null };
  }
  return null;
}

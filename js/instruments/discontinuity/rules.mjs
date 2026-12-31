/* The cost of discontinuity: keep three counts in your head through eight changes, in peace, interrupted, and interrupted with a note. */
export const JARS = [{ key: 'leaf', name: 'Leaves' }, { key: 'stone', name: 'Stones' }, { key: 'seed', name: 'Seeds' }];
export const CONDITIONS = { steady: { name: 'In peace' }, sudden: { name: 'Interrupted' }, noted: { name: 'With a note' } };
export const CHANGES = 8, BREAK = 4, SUMS = 6;                             // the interruption comes after the fourth change

export const random = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffled = (list, rng) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const after = (round, n = round.changes.length) => round.changes.slice(0, n).reduce((c, x) => c.map((v, i) => i === x.jar ? v + x.by : v), round.start);

/* Every round is as hard as the next, as far as counting goes: the same eight step sizes, three of them taken away,
   each jar touched at least twice, never the same jar three times running, and every jar between 0 and 9 all the way. */
const STEPS = [1, 1, 2, 2, 3, -1, -1, -2], STARTS = [2, 3, 4];
export function round(seed) {
  const rng = random(seed);
  for (;;) {
    const by = shuffled(STEPS, rng), jars = shuffled([0, 0, 1, 1, 2, 2, Math.floor(rng() * 3), Math.floor(rng() * 3)], rng), changes = by.map((v, i) => ({ jar: jars[i], by: v })), made = { start: shuffled(STARTS, rng), changes };
    const fair = changes.every((_, i) => after(made, i + 1).every(v => v >= 0 && v <= 9)) && jars.every((j, i) => i < 2 || jars[i - 1] !== j || jars[i - 2] !== j) && new Set(jars.slice(0, BREAK)).size === 3 && new Set(jars.slice(BREAK)).size === 3;
    if (fair) return made;
  }
}
/* Six orders, so that practice does not always help the same condition. A repeat takes the next one. */
export const ORDERS = [['steady', 'sudden', 'noted'], ['sudden', 'noted', 'steady'], ['noted', 'steady', 'sudden'], ['steady', 'noted', 'sudden'], ['noted', 'sudden', 'steady'], ['sudden', 'steady', 'noted']];
export function plan(seed, turn = 0) {
  const seen = new Set();                                                 // no two rounds end on the same three counts
  return ORDERS[(Math.floor(random(seed)() * 6) + turn) % 6].map((condition, i) => {
    let r, n = (seed + turn * 1009 + i * 7919) | 0; do r = round(n++); while (seen.has(after(r).join())); seen.add(after(r).join());
    return { condition, ...r, sums: sums((seed ^ 0x3c3c) + turn * 31 + i) };
  });
}
/* The interruption uses numbers on purpose. It asks for the same part of you that is counting. */
export const sums = seed => { const rng = random(seed); return Array.from({ length: SUMS }, () => [2 + Math.floor(rng() * 8), 2 + Math.floor(rng() * 8)]); };

export const median = list => { if (!list.length) return null; const a = [...list].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
/** times: one entry for each change. The fifth follows the interruption; the first is left out because it includes reading the start. */
export function result(round, given, times) {
  const want = after(round), off = want.map((v, i) => Math.abs(v - given[i])), usual = median(times.filter((_, i) => i !== 0 && i !== BREAK));
  return { condition: round.condition, want, given, right: off.filter(v => v === 0).length, off: off.reduce((a, b) => a + b, 0), total: times.reduce((a, b) => a + b, 0), usual, back: times[BREAK], pause: times[BREAK] - usual };
}
/** When a note holds exactly three numbers, it can be compared with what the jars held at that moment. */
export function noteCheck(note, round) { const n = (String(note).match(/\d+/g) ?? []).map(Number); if (n.length !== 3) return null; const held = after(round, BREAK); return { said: n, held, true: n.every((v, i) => v === held[i]) }; }

/* A breadcrumb for real work, as Markdown. A line that starts with # stays the reader's text and does not become a heading. */
export const FIELDS = [
  { key: 'intent', name: 'Intent', ask: 'What was I trying to do?' },
  { key: 'established', name: 'Established', ask: 'What is settled, and why?' },
  { key: 'unresolved', name: 'Unresolved', ask: 'What is still open?' },
  { key: 'boundaries', name: 'Boundaries', ask: 'What must not change by accident?' },
  { key: 'reentry', name: 'Re-entry', ask: 'What is the next real step?' },
];
const plain = text => String(text ?? '').replace(/\r\n?/g, '\n').trim().replace(/^(\s{0,3})(#{1,6}(?=\s|$))/gm, '$1\\$2');
export const markdown = draft => `# Breadcrumb\n${FIELDS.map(f => `## ${f.name}\n${plain(draft[f.key])}\n`).join('')}`;

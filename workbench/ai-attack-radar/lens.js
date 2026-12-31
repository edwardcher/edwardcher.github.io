/* The Signal Lens: where every record is, at any moment of the replay, and why it went where it did.
   No page and no clock. The caller gives the time, so the same time always gives the same picture. */

/** Where the three gates stand, as a part of the width: records are chosen, grouped into signals, and ranked. */
export const GATES = { choose: 0.3, group: 0.6, rank: 0.84 };

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/* A fixed scatter for a record's place in the stream. It is not a measurement. */
const scatter = (i) => {
  const x = Math.sin((i + 1) * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** rows is records.json. Each becomes { id, date, name, source, kind, signal }, oldest first. A computed snapshot adds why, url and state. */
export function readRecords(rows, sources) {
  return rows.map(([id, date, name, source, kind, signal, why, url, state]) => ({ id, date, name, source: sources[source].name, atlas: !why && source === 1, kind, signal, why, url, state }));
}

export function createLens(records, signals) {
  const order = [...signals].sort((a, b) => a.age - b.age).map((s) => s.id),
    n = records.length;
  /** The height of a signal's line. Heights run from 0, at the top, to 1. */
  const row = (id) => 0.07 + (order.indexOf(id) / Math.max(1, order.length - 1)) * 0.5;
  /** The leading signals leave their lines and spread out at the end. */
  const lead = (id, top) => 0.09 + (order.filter((x) => top.includes(x)).indexOf(id) / Math.max(1, top.length - 1)) * 0.46;
  /** turn counts passes through the lens: at 1 the whole snapshot has been replayed once. */
  function at(i, turn, top) {
    const r = records[i],
      x = (((turn - i / n) % 1) + 1) % 1,
      s = scatter(i),
      start = 0.06 + s * 0.88;
    if (!r.signal) return { x, y: start + (0.74 + s * 0.2 - start) * smooth(GATES.choose - 0.1, GATES.choose + 0.08, x), kept: false };
    const line = row(r.signal),
      mid = 0.12 + s * 0.42,
      y1 = start + (mid - start) * smooth(GATES.choose - 0.1, GATES.choose + 0.08, x),
      y2 = y1 + (line - y1) * smooth(GATES.choose + 0.1, GATES.group, x),
      leads = top.includes(r.signal);
    return { x, y: leads ? y2 + (lead(r.signal, top) - y2) * smooth(GATES.group + 0.03, GATES.rank, x) : y2, kept: true, leads };
  }
  /** The record that is entering the replay, for the date beside it. */
  const entering = (turn) => records[Math.floor((((turn % 1) + 1) % 1) * n) % n];
  return { at, row, lead, entering, order };
}

/** Why a record is not one of the signals: what the snapshot can support, and nothing more. */
export function whyNot(record) {
  if (record.why) return record.why + ".";
  return record.atlas
    ? "This case is about AI, and it did not make the final list. That was an editorial choice. No separate reason was recorded for it."
    : "It is not about AI, or it did not make the final list. The snapshot keeps that rule. No separate reason was recorded for this flaw.";
}
export function stillMatters(record) {
  if (record.why) return "That is an answer about AI, and not about safety. If you run the product, follow the advice of its maker.";
  return record.atlas ? "It stays here for reference." : "If you run the product, fix it. CISA lists this flaw because attackers are using it.";
}

/** Records that match a search, by identifier, name or date. */
export function findRecords(records, query) {
  const q = query.trim().toLowerCase();
  return q.length < 2 ? [] : records.filter((r) => `${r.id} ${r.name} ${r.date}`.toLowerCase().includes(q));
}

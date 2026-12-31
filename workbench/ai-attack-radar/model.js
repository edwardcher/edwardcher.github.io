/* The data model. It turns signals.json into what the other modules use.
   No page, no storage and no network, so another client can import it as it is. */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-12" becomes "Dec 2026". */
export const when = (month) => MONTHS[month.slice(5) - 1].slice(0, 3) + " " + month.slice(0, 4);

/** "2026-12-29" becomes "29 December 2026". */
export const longDate = (day) => `${+day.slice(8)} ${MONTHS[day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;

/** How old the snapshot is, for a clock the caller passes in. */
export function freshness(doc, now) {
  const days = Math.max(0, Math.floor((now - Date.parse(doc.as_of + "T00:00:00Z")) / 864e5));
  return { days, stale: now >= Date.parse(doc.recheck_after + "T00:00:00Z") + 864e5, taken: longDate(doc.as_of), recheck: longDate(doc.recheck_after) };
}

/* A computed snapshot gives every record its address. A reviewed one holds only CVE and ATLAS records, whose address follows from the name. */
const addresses = new Map();
export const recordUrl = (id) => addresses.get(id) || (id.startsWith("CVE") ? "https://www.cve.org/CVERecord?id=" : "https://atlas.mitre.org/studies/") + id;

/** Read a snapshot. An unknown version is refused, never guessed at. */
export function readSnapshot(doc) {
  if (doc?.schema_version !== "1.0") throw new Error("This radar reads version 1.0 of signals.json.");
  if (doc.computed) for (const s of doc.signals) for (const r of s.references) addresses.set(r.id, r.url);
  const signals = doc.signals.map((s) => ({
    id: s.id, n: s.name, w: s.weakness, d: s.date, dated: s.date_basis,
    ev: s.evidence, cls: s.evidence_class, kind: s.kind, real: s.evidence_class !== "demonstrated", lim: s.caveat,
    hap: s.executive.what_happened, risk: s.executive.at_stake, fig: s.executive.figure, figl: s.executive.figure_means, ask: s.executive.ask_your_supplier,
    ent: s.technologist.way_in, gain: s.technologist.attacker_gains, ver: s.technologist.fixed, chk: s.technologist.check, fix: s.technologist.fix,
    on: s.agent?.before_you || "", stop: s.agent?.stop_and_ask_if || "",
    way: s.exposure.way_in, can: s.exposure.could_reach, cond: s.exposure.applies_only,
    st: s.display.area, sec: s.display.sector, why: s.display.why, tb: s.display.boardroom_priority, tt: s.display.terminal_priority, age: s.display.age_months,
    ids: s.references.map((r) => r.id),
    products: [...new Set(s.technologist.affected.map((a) => a.product))],
    shown: s.references.filter((r) => r.evidence === "demonstrated").map((r) => r.id),
    l: [...(s.references[0].id.startsWith("CVE") ? [["Flaw record", s.references[0].url]] : []), ...s.reports.map((r) => [r.title, r.url])],
  }));
  const weaknesses = doc.weaknesses.map((w) => ({ id: w.id, n: w.name, b: w.what_it_is, bf: w.executive_fix, t: w.technical_view, tf: w.technical_fix, y: w.what_connects_them }));
  /* The replay and the reports are asked for under the name of their snapshot, so an old copy never meets new signals. */
  const edition = doc.computed ? "?v=" + doc.computed.snapshot : "";
  return { doc, signals, weaknesses, edition, summary: doc.summary, rules: doc.exposure_model };
}

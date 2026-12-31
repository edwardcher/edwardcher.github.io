/* The collected reports, and the window a reader puts on them. No page, no network and no clock: the caller gives today's date.
   A machine sorted these. Nobody has reviewed them, so they never change the signals, the five leads or an assessment. */

export const WINDOWS = [["30", "30 days"], ["60", "60 days"], ["90", "90 days"], ["custom", "Custom dates"], ["all", "Everything collected"]];
export const TIERS = ["Read first", "Watch", "Reference"];
export const LANES = ["Authority", "Reported incident", "Research demonstration", "Unverified claim"];
export const RELATIONS = ["AI used by attackers", "AI system attacked", "AI that went too far"];

const DAY = 864e5, day = (t) => new Date(t).toISOString().slice(0, 10), valid = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && day(Date.parse(d)) === d;

/** Read history.json. An unknown version is refused, never guessed at. */
export function readHistory(raw) {
  if (raw?.schema !== "edwardcher.radar.history.v1") throw new Error("This page reads version 1 of history.json.");
  const events = raw.events.map(([date, latest, collected, title, url, tier, lane, relation, publishers, reports, ids, signal]) =>
    ({ date, latest, collected, title, url, tier, lane, relation, publishers: publishers.map((n) => raw.publishers[n]), reports, ids, signal }));
  return { version: raw.version, collected: raw.collected, counts: raw.counts, sources: raw.sources, events };
}

/** The first and last day of a window, both included. It ends on the day of the collection, not on the reader's day:
    a window that ran on would look as if nothing had happened since. */
export function windowOf(history, choice, from = "", to = "") {
  const end = history.collected.slice(0, 10), start = history.events.reduce((a, e) => (e.date < a ? e.date : a), end);
  if (choice === "all") return { from: start, to: end, problem: "" };
  if (choice !== "custom") return { from: day(Date.parse(end) - (Number(choice) - 1) * DAY), to: end, problem: "" };
  if (!valid(from) || !valid(to)) return { from: start, to: end, problem: "Give both dates." };
  if (from > to) return { from: start, to: end, problem: "The first date is after the last one." };
  return { from, to, problem: to > end ? `Nothing was collected after ${end}.` : "" };
}

/** Events whose first report falls inside the window, newest first. */
export function pick(history, range, { tier = 1, relation = -1, query = "" } = {}) {
  const inside = history.events.filter((e) => e.date >= range.from && e.date <= range.to), q = query.trim().toLowerCase();
  const shown = inside.filter((e) => e.tier <= tier && (relation < 0 || e.relation === relation) && (q.length < 2 || `${e.title} ${e.publishers.join(" ")} ${e.ids.join(" ")}`.toLowerCase().includes(q)));
  return { inside, shown, tiers: TIERS.map((_, t) => inside.filter((e) => e.tier === t).length) };
}

/** Which sources hold a report as old as the start of the window, or were read back to it. The others can only show part of it. */
export function coverage(history, range) {
  const reaches = (s) => s.oldest && s.oldest <= range.from;
  return { full: history.sources.filter(reaches), part: history.sources.filter((s) => !reaches(s)) };
}

/** Whole days between the collection and a moment. */
export const ageInDays = (history, now) => Math.max(0, Math.floor((now - Date.parse(history.collected)) / DAY));

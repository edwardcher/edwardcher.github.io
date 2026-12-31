/* Collected reports: the page around history.js. It loads one file from this site when the reader opens the Signal Stream. */
import { longDate } from "./model.js";
import { readHistory, windowOf, pick, coverage, ageInDays, WINDOWS, TIERS, LANES, RELATIONS } from "./history.js";

export function createReports({ $, esc, link, model, saved, keep }) {
  const box = $("hs"), PAGE = 12;
  let history = null, asked = false, shown = PAGE;
  const old = saved && typeof saved === "object" ? saved : {}, day = (v) => (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) ? v : "");
  const at = { window: WINDOWS.some(([k]) => k === old.window) ? old.window : "30", tier: old.tier === 2 ? 2 : 1, relation: [0, 1, 2].includes(old.relation) ? old.relation : -1, from: day(old.from), to: day(old.to), query: "" };

  async function load() {
    if (history || asked) return;
    asked = true;
    try {
      const answer = await fetch("history.json" + model.edition);
      if (!answer.ok) throw new Error(String(answer.status));
      history = readHistory(await answer.json());
      frame();
      draw();
    } catch (e) {
      asked = false;
      box.innerHTML = '<p class="lead">The collected reports could not load. The signals on this page do not depend on them. <button type="button" class="bk il" data-again>Try again</button></p>';
    }
  }

  /** The controls. They are drawn once, so that typing and tabbing are never interrupted. */
  function frame() {
    const days = ageInDays(history, Date.now()), answered = history.sources.filter((s) => s.state === "answering").length;
    box.innerHTML = `<p class="lead" id="hf">Collected on ${longDate(history.collected.slice(0, 10))}${days ? `, ${days} day${days === 1 ? "" : "s"} ago` : ""}. ${answered} of ${history.sources.length} sources answered. Version <code>${esc(history.version)}</code>.</p>
<div class="hw"><div class="cn" role="group" aria-label="Period">${WINDOWS.map(([k, t]) => `<button type="button" data-window="${k}">${t}</button>`).join("")}</div>
<div class="hd" id="hd"><label>From <input type="date" id="hfrom" value="${at.from}" max="${history.collected.slice(0, 10)}"></label><label>To <input type="date" id="hto" value="${at.to}" max="${history.collected.slice(0, 10)}"></label></div>
<div class="cn" role="group" aria-label="Kind of report"><button type="button" data-relation="-1">All kinds</button>${RELATIONS.map((t, i) => `<button type="button" data-relation="${i}">${t}</button>`).join("")}</div>
<input type="search" id="hq" placeholder="Filter by title, publisher or CVE" aria-label="Filter the collected reports" autocomplete="off"></div>
<div id="hl" aria-live="polite"></div>`;
  }

  function draw() {
    const range = windowOf(history, at.window, at.from, at.to), found = pick(history, range, at), cover = coverage(history, range);
    $("hd").hidden = at.window !== "custom";
    for (const b of box.querySelectorAll("[data-window]")) b.setAttribute("aria-pressed", b.dataset.window === at.window);
    for (const b of box.querySelectorAll("[data-relation]")) b.setAttribute("aria-pressed", +b.dataset.relation === at.relation);
    const rows = found.shown.slice(0, shown), name = (id) => model.signals.find((s) => s.id === id)?.n;
    $("hl").innerHTML = `${range.problem ? `<p class="lead warn" role="status">${esc(range.problem)}</p>` : ""}<p class="hc"><b>${found.inside.length}</b> events first reported from ${longDate(range.from)} to ${longDate(range.to)}: ${found.tiers.map((n, t) => `${n} ${TIERS[t].toLowerCase()}`).join(", ")}.</p>
<p class="lead">A longer period adds reference, not urgency. The signals and the five leads above stay as they are.</p>
<ol class="rows hr">${rows
      .map((e) => `<li data-row tabindex="-1"><p class="hm"><time datetime="${e.date}">${longDate(e.date)}</time><span>${RELATIONS[e.relation]}</span><span>${LANES[e.lane]}</span></p><p class="ht">${link(e.url, e.title)}</p><p class="lead">${esc(e.publishers.slice(0, 4).join(", "))}${e.publishers.length > 4 ? ` and ${e.publishers.length - 4} more` : ""}${e.reports > 1 ? `, ${e.reports} reports` : ""}. ${e.ids.length ? esc(e.ids.slice(0, 3).join(", ")) + ". " : ""}${e.signal && name(e.signal) ? `Matches the signal <button type="button" class="bk il" data-signal="${e.signal}">${esc(name(e.signal))}</button>. ` : ""}Collected ${longDate(e.collected)}.</p></li>`)
      .join("")}</ol>
${found.shown.length ? "" : '<p class="lead">Nothing matches.</p>'}
<p class="go2">${found.shown.length > shown ? `<button type="button" class="outline" data-more-reports>Show ${Math.min(PAGE, found.shown.length - shown)} more of ${found.shown.length}</button>` : ""}<button type="button" class="outline" data-tier aria-pressed="${at.tier === 2}">${at.tier === 2 ? "Hide reference items" : "Include reference items"}</button></p>
<details class="rules"><summary>${cover.full.length} of ${history.sources.length} sources reach back to ${longDate(range.from)}</summary><p>A news feed usually offers only its latest entries, so an early part of the period can look quieter than it was. These sources reach back only to the date shown:</p><p class="lead">${cover.part.map((s) => `${esc(s.name)} (${s.oldest ? longDate(s.oldest) : "no dated report"})`).join(", ") || "None."}</p></details>`;
  }

  const store = () => keep({ window: at.window, tier: at.tier, relation: at.relation, from: at.from, to: at.to });
  box.addEventListener("click", (e) => {
    const x = e.target.closest("[data-window],[data-relation],[data-tier],[data-more-reports],[data-again]");
    if (!x) return;
    const d = x.dataset;
    if ("again" in d) return void load();
    if (d.window) {
      if (d.window === "custom" && !at.from) {
        const now = windowOf(history, at.window === "custom" ? "30" : at.window);
        $("hfrom").value = at.from = now.from;
        $("hto").value = at.to = now.to;
      }
      at.window = d.window;
      shown = PAGE;
    } else if (d.relation) {
      at.relation = +d.relation;
      shown = PAGE;
    } else if ("tier" in d) at.tier = at.tier === 2 ? 1 : 2;
    else {
      const first = shown;
      shown += PAGE;
      draw();
      return $("hl").querySelectorAll("[data-row]")[first]?.focus();
    }
    store();
    draw();
    if ("tier" in d) $("hl").querySelector("[data-tier]").focus({ preventScroll: true });
  });
  box.addEventListener("input", (e) => {
    if (e.target.id === "hq") at.query = e.target.value;
    else if (e.target.id === "hfrom") at.from = e.target.value;
    else if (e.target.id === "hto") at.to = e.target.value;
    else return;
    shown = PAGE;
    if (e.target.id !== "hq") store();
    draw();
  });
  return { load };
}

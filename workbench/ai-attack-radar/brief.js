/* Briefs: one threat, or the whole plan, for leadership or for the security team.
   Every brief carries its evidence, its caveat, its sources and the limits of the snapshot. No page access. */
import { when, longDate, recordUrl } from "./model.js";
import { and, LEVELS } from "./exposure.js";

export const low = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const dot = (t) => (/[.?!]$/.test(t) ? t : t + ".");
const we = (t) =>
  t.replace(/\byours\b/g, "ours").replace(/\byour\b/g, "our").replace(/\bYour\b/g, "Our")
    .replace(/\b(from|call|for|to|on|with|by|at|of) you\b/g, "$1 us").replace(/\byou\b/g, "we").replace(/\bYou\b/g, "We");

export function createBriefs(model, engine) {
  const { doc, signals, weaknesses } = model;
  const taken = longDate(doc.as_of);
  const limits = `This is a snapshot of ${taken}. Check it again after ${longDate(doc.recheck_after)}. No match is not proof of safety. The advice is editorial. Confirm fixed versions with the vendor.`;

  const reach = (o) => (o.h.length ? `From there they could reach ${engine.names(o.h)}.` : o.s.can.length ? `It mainly threatens ${engine.names(o.s.can)}.` : "It can slant decisions, but it does not open our systems.");
  const ours = (o) => engine.path(o)[0].replace(/^You /, "We ").replace(", if ", ". This applies if ") + ".";
  const links = (s) => s.ids.map((i) => [s.shown.includes(i) ? "Shown by researchers" : i, recordUrl(i)]);
  const agentRule = (s) => (s.stop ? [["Rule for AI agents", `Before you ${s.on}, stop and ask your user if ${s.stop}.`, true]] : []);

  function affects(s, answers) {
    if (answers.step !== 3) return `Not confirmed yet. First check: ${low(s.chk)}.`;
    const o = engine.infer(answers).find((x) => x.s.id === s.id);
    if (!o) return `Our self-check did not flag it. To confirm: ${low(s.chk)}.`;
    const priority = o.lv === 3 ? "Possible relevance; research evidence, no known attack yet." :
      o.cond ? (o.lv === 1 ? "Conditional match; check applicability promptly." : "Conditional match; check applicability.") :
      o.lv === 1 ? "Potential exposure; check applicability promptly." : "Possible relevance; check applicability.";
    return `${priority} ${ours(o)} ${s.can.length ? reach(o) + " " : ""}This comes from a self-check of what we use.`;
  }

  function plan(leadership, answers) {
    const a = engine.assess(answers), all = engine.infer(answers), at = (l) => all.filter((o) => o.lv === l), [now, next, watch] = [at(1), at(2), at(3)];
    const full = leadership ? (now.length ? now : next) : all;
    const action = (o) => (engine.runOf(answers, o) === "sup" ? dot(o.s.ask).replace(/^Ask /, "Ask the supplier ") : engine.todo(answers, o).join(" "));
    const sections = [
      ["Are we exposed?", a.answer], ["Principal reason", a.reason], ["Could be affected", a.affected],
      ["Do first", a.first.map((x, i) => `${i + 1}. ${x.do}\n   Why: ${x.why}\n   Owner: ${x.owner}.`).join("\n")],
      ["Still unknown", a.unknown.map((x) => "- " + x).join("\n")],
    ];
    sections.push(...full.map((o) => [
      `${LEVELS[o.lv]}: ${o.s.n}`,
      `${ours(o)} ${dot(leadership ? o.s.way : o.s.ent)} ${reach(o)}\nEvidence: ${o.s.ev}, ${when(o.s.d)}. ${o.s.lim}` +
        (leadership && a.first.some((x) => x.id === o.s.id) ? "" : `\nAction: ${action(o)}`) +
        (leadership ? "" : `\nCheck: ${dot(o.s.chk)}${o.s.ver ? `\nFixed: ${dot(o.s.ver)}` : ""}`),
    ]));
    const name = (list) => list.map((o) => o.s.n).join(", ") + ".";
    if (leadership && now.length && next.length) sections.push(["Check next", name(next)]);
    if (leadership && watch.length) sections.push(["Watch, no known attack yet", name(watch)]);
    return {
      title: "AI exposure plan", kind: all.length ? `${now.length} to do now, ${next.length} to check next, ${watch.length} to watch` : "No match in this snapshot",
      open: leadership ? "Our AI exposure, from a self-check of what we use." : "Please work through these and reply with what you find. They come from a self-check of what we use.",
      sections, links: full.map((o) => [o.s.n, leadership ? o.s.l[0][1] : recordUrl(o.s.ids[0])]),
      ids: all.filter((o) => o.lv < 3).map((o) => o.s.id), file: "AI exposure plan", isPlan: true,
    };
  }

  function threat(id, leadership, answers) {
    const s = signals.find((x) => x.id === id), w = weaknesses.find((x) => x.id === s.w);
    const supplied = answers.step === 3 && engine.infer(answers).some((o) => o.s === s && engine.runOf(answers, o) === "sup");
    return {
      title: s.n, kind: `${s.ev}, ${when(s.d)}`, figure: leadership ? [s.fig, s.figl] : null,
      open: leadership ? "An AI threat worth knowing about." : "Please check whether this affects us and reply with what you find.",
      sections: leadership
        ? [["What happened", s.hap], ["Why it matters", s.risk], ["Does it affect us?", affects(s, answers)], ["Recommended action", w.bf], ["Keep in mind", s.lim]]
        : [
            ["What happened", s.hap], ["How they get in", dot(s.ent)], ["What they gain", dot(s.gain)], ["Check first", dot(s.chk)], ["Fix", dot(s.fix)],
            ...(s.ver ? [["Fixed versions", dot(s.ver)]] : []), ...(supplied ? [["Ask the supplier", dot(s.ask)]] : []), ["Keep in mind", s.lim], ...agentRule(s),
          ],
      links: [...s.l, ...(leadership ? [] : links(s).filter((x) => !s.l.some((y) => y[1] === x[1])))], ids: [s.id], file: "AI threat brief - " + s.n, isPlan: false,
    };
  }

  /** what is a signal id, or "plan". audience is "lead" or "team". */
  function brief(what, audience, answers) {
    const b = what === "plan" ? plan(audience === "lead", answers) : threat(what, audience === "lead", answers);
    // The agent rule keeps its exact words. Everything else is written in the company's voice.
    b.sections = b.sections.map(([h, t, exact]) => [h, exact ? t : we(t)]);
    return { ...b, taken, limits };
  }

  const message = (b, note) =>
    [
      (b.isPlan ? "" : "AI threat brief: ") + b.title + "\n" + b.kind, note || b.open, ...b.sections.map((x) => x[0] + "\n" + x[1]),
      ...(b.links.length ? ["Sources\n" + b.links.map((x) => x[1]).join("\n")] : []), "Limits\n" + b.limits,
    ].join("\n\n");

  return { brief, message };
}

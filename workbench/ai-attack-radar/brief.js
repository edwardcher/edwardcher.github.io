/* Reports: one threat, or the whole assessment, for leadership or for the security team.
   This file words the findings and never makes one: matches, levels and owners come from exposure.js, facts from the snapshot.
   Four things stay apart: what is known of the threat, whether it may concern the organisation, what nobody checked, and no match.
   No page access. */
import { when, longDate, recordUrl } from "./model.js";
import { and } from "./exposure.js";

export const low = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const dot = (t) => (!t || /[.?!…]$/.test(t) ? t : t + ".");
const many = (n, one, more = one + "s") => `${n.toLocaleString("en")} ${n === 1 ? one : more}`;
const we = (t) =>
  t.replace(/\b(if|whether) you were one of those attacked, or work the same way/gi, "$1 we were among the affected parties, or work in the same way")
    .replace(/\byours\b/g, "ours").replace(/\byour\b/g, "our").replace(/\bYour\b/g, "Our")
    .replace(/\b(from|call|for|to|on|with|by|at|of) you\b/g, "$1 us").replace(/\byou\b/g, "we").replace(/\bYou\b/g, "We");

export function createBriefs(model, engine) {
  const { doc, signals, weaknesses } = model, made = doc.computed;
  const taken = longDate(doc.as_of), facts = Object.fromEntries(doc.signals.map((s) => [s.id, s.technologist.affected]));
  const limits = `This assessment reflects the intelligence snapshot of ${taken}. Review again after ${longDate(doc.recheck_after)}. No match is not proof of safety. Confirm affected and fixed versions with the vendor.`;
  /* Certain enough to act on: a declared technology matches, without a condition, and the records say how it is reached. */
  const sure = (o) => o.lv === 1 && !o.cond && !/not published/i.test(o.s.ent);
  const PRIORITY = (o) => (o.lv === 1 ? (!sure(o) ? "Verify now" : "Act now") : o.lv === 2 ? "Check next" : "Monitor");

  /* A name that the radar had to shorten is written out, as its report gives it. */
  const title = (s) => (s.n.endsWith("…") && s.hap.match(/“([^”]+)”/)?.[1]) || s.n;

  /** What is known of the threat itself: a status with a fixed meaning, and the statement it rests on. */
  function known(s) {
    if (s.cls === "demonstrated") return ["Research demonstration", "Shown by researchers. No exploitation is recorded."];
    if (s.cls === "in_circulation") return ["Malicious tool or file in circulation", "The sources name no victim."];
    if (s.cls === "observed_use") return ["Observed in public use", "The sources do not describe a criminal attack."];
    if (s.cls === "observed_incident") return ["Observed incident", "The sources do not describe a criminal attack."];
    const since = s.why.match(/^CISA lists it as exploited since (\d{4}-\d\d-\d\d)$/);
    if (since) return ["Confirmed exploitation", `Listed by CISA as exploited since ${longDate(since[1])}.`];
    if (s.lim.startsWith("Officially confirmed")) return ["Confirmed incident", dot(s.why.replace(" confirms it", " confirms the incident"))];
    if (s.lim.startsWith("Independently corroborated")) return ["Reported incident, corroborated", dot(s.why)];
    if (s.lim.startsWith("One origin")) return ["Reported incident, single origin", dot(s.why)];
    return ["Reported or observed exploitation", "Recorded by CISA or in a published incident report."];
  }
  const evidence = (s) => `${known(s)[0]}. ${known(s)[1]}`;

  /** What the sources leave open about the threat. The review status has its own line in the assessment basis. */
  const open = (s) => (made ? (s.lim.match(/That AI had a part[^.]*\.|Not published:[^.]*\./g) || []).join(" ").replace("That AI had a part is stated by", "The role of AI is stated by").replace("a published severity", "a severity score").replace("how it is reached", "the method of access") : s.lim);

  /* Versions are printed as recorded. A list that the snapshot cut short ends at its last whole entry, and says so. */
  function versions(s) {
    const rows = (facts[s.id] || []).map((a) => {
      const cut = a.note?.length >= 119 && a.note.includes(";"), note = (cut ? a.note.slice(0, a.note.lastIndexOf(";")) : a.note || "").replace(/^Affected: /, "").replace(/\b0 before /g, "before ");
      return `${a.product}${note ? `: ${note}` : ""}${cut ? ". The flaw record has the complete list" : ""}`;
    });
    return rows.length ? [...new Set(rows)].map(dot).join("\n") : s.products.length ? dot(and(s.products)) : "No product or version is named in the records.";
  }
  const fixed = (s) => (s.ver ? dot(s.ver) : "No fixed version is named in the records.");
  const impact = (s) => dot(s.gain.replace(/scored by nvd@nist\.gov/, "scored by NVD").replace(/^The reports name /, "The reports name effects on: ")) + (s.can.length ? ` Within reach: ${engine.names(s.can)}.` : "");
  const conditions = (s) => (/not published/i.test(s.ent) ? "Insufficient evidence: how the attackers got in is not published." : dot(s.ent)) + (s.cond ? ` Applies only ${s.cond}.` : "");

  /** The defensive steps of a match, as exposure.js orders them. A step that only repeats the one before is not printed twice. */
  function steps(answers, o) {
    if (engine.runOf(answers, o) === "sup") return dot(o.s.ask).replace(/^Ask /, "Ask the supplier ");
    const all = engine.todo(answers, o), bare = (t) => t.replace(/^(If it applies|Then): /, "").toLowerCase();
    return all.filter((t, i) => !i || bare(t) !== bare(all[i - 1])).join(" ");
  }

  /* Sources carry a number, so that a claim can name them, and say what they support. */
  function library() {
    const list = [];
    const supports = (u) => (/cve\.org|nvd\.nist|atlas\.mitre/.test(u) ? "flaw, versions and severity" : /cisa\.gov/.test(u) ? "exploitation" : "the reported event");
    const add = ([label, url]) => {
      const had = list.findIndex((x) => x[1] === url);
      if (had >= 0) return had + 1;
      const id = url.match(/CVE-\d+-\d+/)?.[0], cut = label.length - label.indexOf(": ") - 2 >= 90 ? label.slice(0, label.lastIndexOf(" ")) + "…" : label;
      return list.push([label === "Flaw record" || label === id ? `${id}, CVE record` : cut, url, supports(url)]);
    };
    /* 1, 2, 3, 5 is printed as 1–3, 5. */
    const span = (n) => [...new Set(n)].sort((a, b) => a - b).reduce((out, x) => (x === out.at(-1)?.[1] + 1 ? out.at(-1).splice(1, 1, x) : out.push([x, x]), out), []).map(([a, b]) => (a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`)).join(", ");
    /** The numbers for a statement of evidence: first the source of the statement, then the flaw records and the other reports. */
    const cite = (links) => {
      links.forEach(add);
      const of = (kind) => span(links.filter((x) => supports(x[1]) === kind).map(add)), [seen, flaw, news] = [of("exploitation"), of("flaw, versions and severity"), of("the reported event")];
      if (!seen) return flaw && news ? ` Flaw records [${flaw}]. Reports [${news}].` : flaw || news ? ` [${flaw || news}]` : "";
      return ` [${seen}]${flaw ? ` Flaw records [${flaw}].` : ""}${news ? ` Reports [${news}].` : ""}`;
    };
    return { list, cite };
  }
  const records = (s) => s.ids.map((i) => [s.shown.includes(i) ? "Research demonstration" : i, recordUrl(i)]).filter((x) => !s.l.some((y) => y[1] === x[1]));
  /* For leadership, the two that carry the most: the flaw record or first report, and the authority or second report. */
  const main = (s) => [s.l[0], s.l.find((x, i) => i && /cisa\.gov/.test(x[1])) || s.l[1]].filter(Boolean);

  const RUN = { us: "run by our team", sup: "run by a supplier", own: "no owner named" };
  const OWNERS = { us: "Our team", sup: "Supplier", own: "To be assigned", "": "To be assigned" };
  const KEEP = 5;
  const declared = (answers) => {
    const used = model.rules.tools.filter((t) => answers.use.includes(t.id)).map((t) => t.name + (answers.who[t.id] ? ` (${RUN[answers.who[t.id]]})` : ""));
    return used.length ? and(used) : answers.none ? "None of the listed technologies" : "None. No self-assessment was completed";
  };
  const months = () => signals.map((s) => s.d).sort();

  /** What was assessed, with its true size. The records behind a snapshot were not themselves compared. */
  const scope = (answers, day, one) => [
    ...(day ? [["Prepared", `${longDate(day)}, from the intelligence snapshot of ${taken}.`]] : []),
    ["Declared", `${declared(answers)}.${answers.hit.length ? ` Assets put first: ${engine.names(answers.hit)}.` : ""} Nothing was scanned.`],
    ["Assessed", one ? `1 signal, from ${many(one.ids.length, "public record")}.` : `${many(signals.length, "signal")}, dated ${when(months()[0])} to ${when(months().at(-1))}.`],
  ];

  /** Enough to judge the report without the Radar at hand. */
  const basis = (one) => [
    ["Snapshot", made ? `${made.snapshot}, covering ${longDate(made.from)} to ${longDate(made.to)}.` : `${taken}.`],
    ["Coverage", made
      ? `${one ? `This report covers one signal. It is one of ${signals.length}` : `The ${signals.length} assessed signals are those`} that met the threshold for display, of ${many(made.signals, "signal")} that published rules grouped from ${many(made.canonical, "public record")}. ${one ? "No other signal is covered." : `The other ${(made.signals - signals.length).toLocaleString("en")} signals were not assessed.`}`
      : `${one ? `One of ${signals.length} signals` : `${signals.length} signals`} selected by hand from ${many(doc.summary.records_read, "public record")}. The other records were not assessed.`],
    ["Method", "Fixed rules compared self-declared technologies with the signals. Nothing was scanned. No version, configuration, patch or control was verified."],
    ["Review status", made ? "Signals were selected, ranked and described by published rules. No analyst has verified them." : "Signals were selected and described by hand. No independent review is recorded."],
    ["Terms", "Confirmed: listed by CISA, or stated by the affected party. Reported: described by publishers. Potential exposure: a declared technology matches, and applicability is not verified."],
  ];

  /* A section is [heading, text, exact wording, table, tone]. The message prints the text and the PDF prints the table. Both come from the same rows. */
  const table = (head, share, rows, more = {}) => ({ head, share, rows, ...more });
  const listed = (rows) => rows.map(([a, b]) => `${a}: ${b}`).join("\n");

  function conclusion(a, all) {
    const now = all.filter((o) => o.lv === 1), direct = now.filter(sure).length, n = all.length, of = `${n} of ${signals.length} assessed signals ${n === 1 ? "matches" : "match"} the declared technologies`;
    if (a.state === "none") return `No identified match. None of the ${signals.length} assessed signals matches the declared technologies. This is not evidence that the organisation is unaffected.`;
    const urge = (word) => `${now.length === n ? (n === 1 ? "It requires" : n === 2 ? "Both require" : "All require") : now.length === 1 ? "One requires" : `${now.length} of them require`} immediate ${word}.`, not = " No exposure or compromise of the organisation has been confirmed.";
    if (direct) return `Potential organisational exposure. ${of}. ${urge(direct === now.length ? "action" : "action or verification")} ${direct === 1 ? "One matches" : `${direct} match`} a declared technology without a further condition.${not}`;
    if (now.length) return `Potential organisational exposure, applicability not verified. ${of}. ${urge("verification")}${not}`;
    if (a.state === "weak") return `Possible relevance, no urgent exposure identified. ${of}, through an indirect or lower-priority link.${not}`;
    return `No known exploitation relevant to the declared technologies. ${of}, and ${n === 1 ? "it rests" : "they rest"} on research demonstrations only.${not}`;
  }

  function plan(leadership, answers, day) {
    const a = engine.assess(answers), all = engine.infer(answers), find = (id) => all.find((o) => o.s.id === id), lib = library();
    const count = (l) => all.filter((o) => o.lv === l).length;
    const shown = leadership ? all.slice(0, KEEP) : all, rest = all.slice(shown.length), none = a.state === "none";
    const cites = Object.fromEntries(shown.map((o) => [o.s.id, lib.cite(leadership ? main(o.s) : [...o.s.l, ...records(o.s)])]));
    const applies = (o) => (o.lv === 3 ? "Research finding. No exploitation is recorded." : o.cond ? `Not verified. Applies only ${o.cond}.` : sure(o) ? "A declared technology matches. Versions not verified." : o.lv === 1 ? "Related to a declared technology. Not verified: the method of access is not published." : "Indirect or lower-priority link. Not verified.");
    const actions = a.first.map((x, i) => {
      const o = x.id && find(x.id);
      return [`${i + 1}. ${o ? steps(answers, o) : x.do}`, o ? `${title(o.s)}. ${known(o.s)[0]}.` : none ? ["Technologies that were not declared cannot be matched.", "A public system without a recorded owner can be missed."][i] || x.why : x.why, o ? OWNERS[engine.runOf(answers, o)] : x.owner];
    });
    const unowned = model.rules.tools.filter((t) => answers.use.includes(t.id) && !["us", "sup"].includes(answers.who[t.id]));
    const unknown = a.unknown.filter((t) => !/^Who runs|No match is not proof/.test(t)).map((t) => t.replace("You named tools, and nothing was scanned.", "They were not verified."));
    const open_ = [...(unowned.length ? [`Decision: name an owner for ${and(unowned.map((t) => t.name))}.`] : []), ...unknown.map((t) => (/^Whether /.test(t) ? "To verify: " + low(t) : "Unknown: " + low(t))), "Unknown: attacks that the sources did not record."];
    const grid = table(["Signal", "Priority", "Threat evidence", "Relevance to us"], [0.25, 0.13, 0.32, 0.3], shown.map((o) => [title(o.s), PRIORITY(o), evidence(o.s) + cites[o.s.id], applies(o)]));
    const sections = [
      ["Executive assessment", conclusion(a, all), false, null, a.state === "none" ? "calm" : all.some(sure) ? "urgent" : "uncertain"],
      ["Potential business implications", none ? "None identified from the assessed signals." : `${count(1) + count(2) ? "If a match applies, the following could be affected" : "The research concerns"}: ${low(a.affected)} No loss or disruption to the organisation has been established.`],
      ["Immediate actions", actions.map(([x, y, z]) => `${x}\n   Basis: ${y}\n   Owner: ${z}.`).join("\n"), false, table(["Immediate actions", "Basis", "Owner"], [0.53, 0.31, 0.16], actions)],
      ["Outstanding decisions and uncertainty", open_.map((x) => "- " + x).join("\n"), false, null, "uncertain"],
    ];
    if (shown.length) sections.push(["Matched signals", grid.rows.map((r) => `- ${r[0]}. ${r[1]}. ${r[2]} ${r[3]}`).join("\n"), false, grid]);
    if (rest.length) sections.push(["Not detailed here", `${rest.map((o) => title(o.s)).join("; ")}. The security report covers all ${all.length}.`]);
    const appendix = leadership ? [] : all.map((o) => {
      const s = o.s, rows = [["Exploitation evidence", evidence(s) + cites[s.id]], ["Affected versions", versions(s)], ["Fixed versions", fixed(s)], ["Technical impact", impact(s)], ["Exposure conditions", conditions(s)], ["Relevance to us", applies(o)], ["Defensive actions", steps(answers, o)], ...(open(s) ? [["Uncertainty", open(s)]] : [])];
      return [`${PRIORITY(o)}: ${title(s)}`, listed(rows), false, table([title(s), PRIORITY(o)], [0.24, 0.76], rows, { wide: true })];
    });
    return {
      title: "AI Exposure Assessment", kind: none ? "No identified match" : [[count(1), all.some(sure) ? "requiring immediate action or verification" : "requiring immediate verification"], [count(2), "to check next"], [count(3), "to monitor"]].filter((x) => x[0]).map(([n, t], i) => `${i ? n : many(n, "signal")} ${t}`).join(", "),
      open: leadership ? "Our exposure to current AI security threats, from a self-assessment." : "Please verify the items below and report the findings. They come from a self-assessment.",
      scope: scope(answers, day), basis: basis(), sections, appendix, links: lib.list, ids: all.filter((o) => o.lv < 3).map((o) => o.s.id), file: `AI Exposure Assessment - ${leadership ? "Leadership" : "Security"}`, isPlan: true, tone: sections[0][4],
    };
  }

  /** Whether one threat concerns the organisation, in the words that the evidence allows. */
  function relevance(s, answers) {
    if (answers.step !== 3) return `Not assessed. No self-assessment was completed, so there is insufficient evidence to state whether the organisation is exposed.${s.cond ? ` The signal applies only ${s.cond}.` : ""}`;
    const o = engine.infer(answers).find((x) => x.s.id === s.id);
    if (!o) return "No identified match with the declared technologies. This is not evidence that the organisation is unaffected.";
    const status = o.lv === 3 ? "Relevant to a declared technology, as a research finding. No exploitation is recorded." : o.lv === 2 ? "Possible relevance, through an indirect or lower-priority link." : !sure(o) ? "Potential exposure, applicability not verified. Immediate verification is required." : "Potential exposure. A declared technology matches.";
    return `${status}${o.cond ? ` It applies only ${o.cond}.` : ""}${o.lv < 3 && s.can.length ? ` If it applies, it could affect ${engine.names(o.h.length ? o.h : s.can)}.` : ""} No exposure or compromise has been confirmed.`;
  }

  function threat(id, leadership, answers, day) {
    const s = signals.find((x) => x.id === id), w = weaknesses.find((x) => x.id === s.w), lib = library();
    const o = answers.step === 3 ? engine.infer(answers).find((x) => x.s === s) : null, supplied = o && engine.runOf(answers, o) === "sup";
    const cite = lib.cite(leadership ? s.l : [...s.l, ...records(s)]), same = s.chk === s.fix;
    const event = s.hap.replace(/^Reported as: “[^”]+”\. .*$/, (t) => (made && known(s)[0] !== "Reported or observed exploitation" ? "" : t)).replace(/\s*CISA lists it as exploited since [\d-]+\.$/, "").replace(/in this wind\w+/, "in the assessed period");
    const act = [...(supplied ? [dot(s.ask).replace(/^Ask /, "Ask the supplier ")] : []), dot(s.chk), ...(same ? [] : [(s.cond ? "If it applies: " + low(s.fix) : s.fix) + "."])];
    const actions = leadership ? [act[0], ...(supplied || same ? [] : [act.at(-1)]), dot(w.bf)] : act;
    const uncertain = [open(s), "Our versions, configuration and controls were not verified."].filter(Boolean).join(" ");
    const rows = [["Affected versions", versions(s)], ["Fixed versions", fixed(s)], ["Technical impact", impact(s)], ["Exposure conditions", conditions(s)]];
    return {
      title: title(s), kind: `${known(s)[0]}. ${doc.kinds.find((k) => k.id === s.kind).name}, ${when(s.d)}`, figure: leadership && !made ? [s.fig, s.figl] : null,
      open: leadership ? "Briefing on an AI security threat." : "Please verify whether this applies to us and report the findings.",
      scope: scope(answers, day, s), basis: basis(s), appendix: [],
      sections: [
        [leadership ? "Executive assessment" : "Exploitation evidence", `${known(s)[0]}. ${event ? event + " " : ""}${known(s)[1]}${cite}`, false, null, "calm"],
        ["Organisational exposure", relevance(s, answers), false, null, o && sure(o) ? "urgent" : o && o.lv < 3 ? "uncertain" : "calm"],
        ...(leadership
          ? [["Potential business implications", `${s.risk.replace(/^The records name /, "The public records name effects on: ")} No loss or disruption to the organisation has been established.`]]
          : [["Affected technology and technical impact", listed(rows), false, table(["Technical findings", ""], [0.24, 0.76], rows)]]),
        [leadership ? "Immediate actions" : "Defensive actions", actions.map((x, i) => `${i + 1}. ${x}`).join("\n")],
        ["Outstanding decisions and uncertainty", `${leadership && (!o || !["us", "sup"].includes(engine.runOf(answers, o))) ? "Decision: name an owner to verify applicability. " : ""}${uncertain}`, false, null, "uncertain"],
        ...(!leadership && s.stop ? [["Rule for AI agents", `Before you ${s.on}, stop and ask your user if ${s.stop}.`, true]] : []),
      ],
      links: lib.list, ids: [s.id], file: `AI Threat Brief - ${title(s).replace(/[\\/:*?"<>|]/g, "")} - ${leadership ? "Leadership" : "Security"}`, isPlan: false, tone: s.real ? "urgent" : "uncertain",
    };
  }

  /** The report: one object that the preview, the message and the PDF all print. what is a signal id, or "plan". audience is "lead" or "team". day is today, as YYYY-MM-DD. */
  function brief(what, audience, answers, day = "") {
    const lead = audience === "lead", b = what === "plan" ? plan(lead, answers, day) : threat(what, lead, answers, day);
    // The agent rule keeps its exact words. Everything else is written in the organisation's voice.
    const voice = ([h, t, exact, grid, tone]) => [h, exact ? t : we(t), !!exact, grid ? { ...grid, rows: grid.rows.map((r) => r.map(we)) } : null, tone];
    return { ...b, sections: b.sections.map(voice), appendix: b.appendix.map(voice), audience: lead ? "Leadership" : "Security", version: doc.as_of, taken, limits };
  }

  const message = (b, note) =>
    [
      `${b.title}\n${b.kind}`, note || b.open, listed(b.scope),
      ...[...b.sections, ...b.appendix].map((x) => x[0] + "\n" + x[1]),
      ...(b.links.length ? ["Sources\n" + b.links.map((x, i) => `[${i + 1}] ${dot(x[0])} Supports: ${x[2]}. ${x[1]}`).join("\n")] : []), "Assessment basis\n" + listed(b.basis), "Limits\n" + b.limits,
    ].join("\n\n");

  return { brief, message };
}

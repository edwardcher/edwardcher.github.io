/* The exposure engine behind "Am I exposed?". Fixed rules from signals.json, and nothing else.
   It scans nothing and stores nothing. Answers go in, matches come out.

   answers = { use: [tool ids], none: true when nothing on the list is used, hit: [asset ids put first],
               who: { tool id: "us" | "sup" | "own" }, step }

   A tool on the list is mostly a category. Choosing "AI workflow tools" does not say that LiteLLM is installed,
   so a match on a named product stays conditional until the reader confirms the product. */

export const RUNS = ["us", "sup", "own"];
export const LEVELS = { 1: "Do now", 2: "Check next", 3: "Watch" };
export const and = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));

const NUM = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const KIND = {
  observed_attack: ["A real attack", "on the kind of system you use"],
  observed_incident: ["A real incident", "with the kind of system you use"],
  observed_use: ["Seen in real use", "on the kind of system you use"],
  in_circulation: ["A real malicious tool or file", "aimed at the kind of system you use"],
};

export function createExposure(model) {
  const tools = model.rules.tools, assets = Object.fromEntries(model.rules.assets.map((a) => [a.id, a.name]));
  const by = Object.fromEntries(model.signals.map((s) => [s.id, s]));
  const known = { use: tools.map((t) => t.id), hit: Object.keys(assets) };

  /** Keep only answers this engine understands. Saved or shared state is never trusted. */
  function clean(raw) {
    const x = raw && typeof raw === "object" ? raw : {}, out = { use: [], none: false, hit: [], who: {}, step: 0 };
    for (const k of ["use", "hit"]) if (Array.isArray(x[k])) out[k] = known[k].filter((v) => x[k].includes(v));
    out.none = x.none === true && !out.use.length;
    const who = x.who && typeof x.who === "object" ? x.who : {};
    for (const u of out.use) if (Object.hasOwn(who, u) && RUNS.includes(who[u])) out.who[u] = who[u];
    out.step = x.step === 3 && (out.use.length || out.none) ? 3 : 0;
    return out;
  }

  /** What still has to be true for a match to apply, or an empty string when the answer already settles it. */
  function condition(s, tool) {
    if (s.cond) return s.cond;
    const named = s.products.some((p) => p.startsWith(tool.name));
    return s.products.length && !named ? "if you run " + and(s.products) : "";
  }

  /** The matches, most pressing first: confirmed before conditional, and direct before implied. */
  function infer(answers) {
    const found = new Map(), on = tools.filter((t) => answers.use.includes(t.id));
    const add = (id, tool, how) => {
      const had = found.get(id);
      if (!had) found.set(id, { s: by[id], via: tool.phrase, how, src: [tool.id], cond: condition(by[id], tool) });
      else if (had.how === how) had.src.push(tool.id);
    };
    for (const t of on) for (const id of t.signals) add(id, t, "use");
    for (const t of on) for (const id of t.implies) add(id, t, "imp");
    return [...found.values()]
      .map((o) => {
        const h = o.s.can.filter((c) => !answers.hit.length || answers.hit.includes(c));
        return { ...o, h, lv: !o.s.real ? 3 : o.how === "use" && h.length ? 1 : 2 };
      })
      .sort((a, b) => a.lv - b.lv || !!a.cond - !!b.cond || a.s.age - b.s.age);
  }

  const runOf = (answers, o) => answers.who[o.src[0]] || "";
  const names = (ids) => and(ids.map((k) => assets[k]));

  /** Why this level, in one sentence that never says more than the evidence does. */
  function because(o) {
    if (o.lv === 3) return "Shown by researchers. No known attack yet.";
    const [seen, on] = KIND[o.s.cls];
    if (o.cond) return `${seen}. It applies ${o.cond}.`;
    return o.lv === 1 ? `${seen} ${on}.` : `${seen}, with a less certain link to you.`;
  }

  const cap = (t) => t[0].toUpperCase() + t.slice(1), low = (t) => (/^[A-Z][a-z]+\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
  const OWNER = { us: "Your team", sup: "Your supplier. You ask, they answer", own: "Nobody named yet. Name an owner first", "": "Not set" };

  /** One conclusion from the answers. Every line comes from a fixed rule and a field in signals.json. */
  function assess(answers) {
    const found = infer(answers), at = (l) => found.filter((o) => o.lv === l), top = found[0];
    if (!top) return {
      state: "none", answer: "No match in this snapshot.",
      reason: "You use none of the ten kinds of tool that its 15 signals reach.".replace("ten", NUM[tools.length] || tools.length).replace("15", model.signals.length),
      affected: "Nothing that these signals describe.",
      first: [
        { do: "Ask each team which AI tools and accounts it uses.", why: "Tools nobody listed are how a real match gets missed.", owner: "IT or security lead" },
        { do: by.breakin ? by.breakin.chk + "." : "Compare public addresses with your list of owners.", why: "Forgotten public systems are what automated attackers look for.", owner: "Infrastructure lead" },
      ],
      unknown: ["Tools in use that nobody has listed.", `Attacks that ${model.doc.computed ? "the sources did not record" : "neither source recorded"}. No match is not proof of safety.`],
    };
    const now = at(1), direct = now.filter((o) => !o.cond), shown = now.length ? now : found.filter((o) => o.lv === top.lv);
    const reach = Object.keys(assets).filter((k) => shown.some((o) => (o.h.length ? o.h : o.s.can).includes(k)));
    const first = [], used = new Set();
    for (const o of found) {
      const act = todo(answers, o).join(" ");
      if (first.length === 3 || used.has(act)) continue;
      used.add(act);
      first.push({ id: o.s.id, level: LEVELS[o.lv], do: act, why: `${o.s.n}. ${because(o)}`, owner: OWNER[runOf(answers, o)] });
    }
    const open = found.filter((o) => o.cond && o.lv < 3), byProduct = (o) => o.s.products.length && !o.src.some((id) => o.s.products.some((p) => p.startsWith(tools.find((t) => t.id === id).name))),
      products = [...new Set(open.flatMap((o) => (byProduct(o) ? o.s.products.map((p) => p.replace(/ \(.*/, "")) : [])))];
    const unowned = tools.filter((t) => answers.use.includes(t.id) && !answers.who[t.id]);
    return {
      state: direct.length ? "exposed" : now.length ? "possible" : at(2).length ? "weak" : "research",
      answer: direct.length ? "Yes, you are potentially exposed."
        : now.length ? now.length > 1 ? `Possibly. ${cap(NUM[now.length] || String(now.length))} facts decide it.` : "Possibly. One fact decides it."
        : at(2).length ? "Not urgently. The links to what you use are weaker."
        : "Not to a known attack. Researchers have shown a way in.",
      reason: `${path({ ...top, cond: "" })[0]}. ${top.s.way}. ${because(top)}`,
      affected: reach.length ? cap(names(reach)) + "." : "Decisions your people take on the advice they get.",
      first,
      unknown: [
        ...(products.length ? [`Whether you run ${products.length > 1 ? "any of these: " : ""}${products.join(", ")}.`] : []),
        ...open.filter((o) => !byProduct(o)).map((o) => cap(o.cond.replace(/^if /, "whether ")) + "."),
        "Your versions, patches and controls. You named tools, and nothing was scanned.",
        ...(unowned.length ? [`Who runs ${unowned.length === answers.use.length && unowned.length > 1 ? "these tools" : and(unowned.map((t) => low(t.name)))}.`] : []),
        `Attacks that ${model.doc.computed ? "the sources did not record" : "neither source recorded"}. No match is not proof of safety.`,
      ],
      counts: { direct: direct.length, conditional: now.length - direct.length, check: at(2).length, watch: at(3).length },
    };
  }

  function path(o) {
    const s = o.s;
    return [
      o.src[0] === "web" ? "You have systems on the internet" : o.how === "imp" ? `You use ${o.via}, which need AI accounts` : `You use ${o.via}${o.cond ? ", " + o.cond : ""}`,
      s.way,
      o.h.length ? `From there they could reach ${names(o.h)}` : s.can.length ? `It mainly threatens ${names(s.can)}, which is not what you picked` : "It can slant decisions, but it does not open your systems",
    ];
  }

  /** What to do about a match. A conditional one is checked before anything is changed. */
  function todo(answers, o) {
    const r = runOf(answers, o), fix = o.s.fix + ".";
    if (r === "sup") return [o.s.ask + "."];
    if (o.cond) return [o.s.chk + ".", "If it applies: " + low(fix)];
    return r === "own" ? ["Find every team that uses it.", "Then: " + low(fix)] : [fix];
  }

  return { clean, infer, runOf, because, assess, path, todo, names };
}

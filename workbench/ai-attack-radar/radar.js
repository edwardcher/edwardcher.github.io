/* The presentation: the radar, the stream, the exposure map and the sheets.
   What is true comes from signals.json, what matches comes from exposure.js, and what is shared comes from brief.js. */
import { readSnapshot, freshness, recordUrl, when } from "./model.js";
import { createExposure, LEVELS, and } from "./exposure.js";
import { createBriefs, low } from "./brief.js";
import { writePdf, enc } from "./pdf.js";
import { createPreview } from "./pdfview.js";
import { createStream } from "./stream.js";
import { createReports } from "./reports.js";
import { AREAS, SECTORS, RINGS, TURN as T, radius } from "./layout.js";

const $ = (i) => document.getElementById(i),
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const MAP = { b: { k: AREAS.key, s: AREAS.groups }, t: { k: SECTORS.key, s: SECTORS.groups } };
const HUB = {
  exposed: ["Exposed", "tools"],
  obey: ["Obeys", "strangers"],
  updates: ["Unchecked", "downloads"],
  identity: ["Borrowed", "identity"],
  exits: ["Open", "exits"],
  unstated: ["Way in", "unknown"],
};
const doc = JSON.parse($("radar-json").textContent),
  model = readSnapshot(doc),
  NOISE = JSON.parse($("radar-noise").textContent);
const S = model.signals,
  WK = model.weaknesses,
  TOTAL = model.summary.records_read,
  engine = createExposure(model),
  briefs = createBriefs(model, engine);
const quiet = matchMedia("(prefers-reduced-motion:reduce)");
let still = quiet.matches;
let m = "b",
  tab = "radar",
  view = "top",
  ro = false,
  wk = null,
  sel = null,
  open = null,
  W = 0,
  ang = {},
  off = {},
  most = Infinity /* the largest dot that touches no other */,
  raf = 0,
  ex = engine.clean(null);
const load = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch (e) {
      return null;
    }
  },
  save = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
if (load("ai-radar-view") === "t") m = "t";
ex = engine.clean(load("ai-radar-exposure"));
const seen = load("ai-radar-seen"),
  isNew = (s) => Array.isArray(seen) && !seen.includes(s.id),
  fresh = S.filter(isNew).length;
save(
  "ai-radar-seen",
  S.map((s) => s.id),
);
if (fresh) $("nav").querySelector("[data-tab=stream]").textContent = `Signal Stream, ${fresh} new`;
const by = (i) => S.find((s) => s.id === i),
  wo = (i) => WK.find((w) => w.id === i);
const infer = () => engine.infer(ex),
  runOf = (o) => engine.runOf(ex, o);
const pool = () => {
    const st = tab === "stream",
      I = !st && view === "mine" && ex.step === 3 ? infer().map((o) => o.s.id) : null;
    return S.filter((s) => (s.real || !ro) && (!I || I.includes(s.id)) && (st || view !== "top" || (m === "b" ? s.tb : s.tt) === 1));
  },
  full = () => view !== "top";
const rad = radius,
  RR = RINGS;
/* tiny is a phone narrower than about 358 pixels */
const tiny = () => W < 326,
  small = () => W < 520,
  geo = () => {
    const p = small() ? 24 : 32;
    return { p, C: W / 2, Q: W / 2 - p };
  },
  hubR = () => (small() ? Math.min(38, 0.33 * geo().Q - 12) : 56);
function place(mode) {
  const { k, s } = MAP[mode],
    w = T / s.length,
    out = {},
    { Q } = geo(),
    need = small() ? 25 : 31;
  s.forEach(([key], i) => {
    const g = S.filter((x) => x[k] === key).sort((a, b) => a.age - b.age),
      n = g.length,
      a = g.map((_, j) => i * w + w * (n === 4 ? [0.5, 0.92, 0.08, 0.71] : [0.5, 0.76, 0.24, 0.62, 0.38])[j % 5]),
      edge = tiny() ? 0.02 : 0.12,
      lo = i * w + edge,
      hi = (i + 1) * w - edge;
    for (let t = 0; t < 300; t++)
      for (let p = 0; p < n; p++)
        for (let q = 0; q < p; q++) {
          const r1 = rad(g[p].age) * Q,
            r2 = rad(g[q].age) * Q,
            d = Math.hypot(Math.sin(a[p]) * r1 - Math.sin(a[q]) * r2, Math.cos(a[p]) * r1 - Math.cos(a[q]) * r2);
          if (d < need) {
            const z = a[p] >= a[q] ? 0.012 : -0.012;
            a[p] = Math.min(hi, Math.max(lo, a[p] + z));
            a[q] = Math.min(hi, Math.max(lo, a[q] - z));
          }
        }
    g.forEach((x, j) => (out[x.id] = { a: a[j], lo, hi, r: rad(x.age) * Q }));
  });
  /* Many events of the same weeks share one narrow band. If dots touch, each takes the nearest free place inside its own ring and sector. */
  const all = S.map((x) => {
      const o = out[x.id],
        i = x.age <= 3 ? 0 : x.age <= 12 ? 1 : 2;
      o.r0 = o.r;
      o.in = Math.min(o.r, i ? RR[i - 1] * Q + 5 : hubR() + 11);
      o.out = Math.max(o.r, RR[i] * Q - 2);
      return o;
    }),
    at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r],
    gap = (p, others) => Math.min(...others.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))),
    apart = small() ? 22 : 26,
    spots = all.map((o) => at(o.a, o.r));
  most = Infinity;
  if (spots.some((p, i) => gap(p, spots.filter((_, j) => j !== i)) < apart)) {
    let best = null;
    for (let first = 0; first < all.length && !(best?.room >= apart); first++) {
      const put = [];
      let room = Infinity;
      for (const o of [...all.slice(first), ...all.slice(0, first)]) {
        const home = at(o.a, o.r);
        let pick = null;
        for (let i = 0; i <= 40; i++)
          for (let j = 0; j <= 8; j++) {
            const a = o.lo + ((o.hi - o.lo) * i) / 40,
              r = o.in + ((o.out - o.in) * j) / 8,
              p = at(a, r),
              free = put.length ? Math.min(gap(p, put.map((q) => q.p)), apart) : apart,
              way = Math.hypot(p[0] - home[0], p[1] - home[1]);
            if (!pick || free > pick.free || (free === pick.free && way < pick.way)) pick = { o, a, r, p, free, way };
          }
        room = Math.min(room, pick.free);
        put.push(pick);
      }
      if (!best || room > best.room) best = { room, put };
    }
    if (best.room < apart) most = best.room / 2 - 1.8; /* its outline and halo of light need the rest */
    best.put.forEach(({ o, a, r }) => Object.assign(o, { a, r }));
  }
  off = Object.fromEntries(Object.entries(out).map(([id, o]) => [id, (o.r - o.r0) / Q]));
  return Object.fromEntries(Object.entries(out).map(([id, o]) => [id, o.a]));
}
const xy = (a, r) => {
    const { C, Q } = geo();
    return [C + Math.sin(a) * r * Q, C - Math.cos(a) * r * Q];
  },
  pos = (s) => xy(ang[s.id], rad(s.age) + (off[s.id] || 0));
function frame() {
  const { p, C, Q } = geo(),
    o = [],
    sec = MAP[m].s,
    n = sec.length;
  cv.width = cv.height = Math.round(W * Math.min(devicePixelRatio || 1, 2));
  o.push(
    "<defs>" +
      [
        ["gh", m === "t" ? "#ffb52e" : "#f0958c"],
        ["gm", "#72e9b5"],
      ]
        .map(
          ([i, c]) =>
            `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,
        )
        .join("") +
      "</defs>",
  );
  o.push(`<circle class="b0" cx="${C}" cy="${C}" r="${Q}"/>`);
  RR.forEach((r) => o.push(`<circle class="ring" cx="${C}" cy="${C}" r="${Q * r}"/>`));
  o.push('<g class="map">');
  sec.forEach(([, t], i) => {
    const [x, y] = xy((i * T) / n, 1);
    o.push(`<line class="spoke" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/>`);
    const a = ((i + 0.5) * T) / n,
      s = Math.sin(a),
      c = -Math.cos(a);
    if (Math.abs(s) > 0.9)
      o.push(
        `<text class="sl" text-anchor="middle" transform="translate(${s > 0 ? W - p * 0.42 : p * 0.42} ${C}) rotate(${s > 0 ? 90 : -90})">${t}</text>`,
      );
    else o.push(`<text class="sl" text-anchor="${s > 0 ? "end" : "start"}" x="${s > 0 ? W - 2 : 2}" y="${c < 0 ? 18 : W - 8}">${t}</text>`);
  });
  o.push("</g>");
  let sd = 11;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  NP = NOISE.map((a) => {
    const q = rnd() * T,
      r = Math.min(0.98, rad(a) + (rnd() - 0.5) * 0.08);
    return [...xy(q, r), q, r];
  });
  [
    ["3 months", RR[0]],
    ["1 year", RR[1]],
    ["Older", 1],
  ].forEach(([t, r]) => o.push(`<text class="rl" x="${C}" y="${C - Q * r + (r === 1 ? 16 : 4)}">${t}</text>`));
  o.push(`<g id="web"></g><g id="hub" transform="translate(${C} ${C})"></g>`);
  S.forEach((s) =>
    o.push(
      `<g data-b="${s.id}" role="button" tabindex="0" aria-label="${esc(s.n)}, ${esc(s.ev)}, ${when(s.d)}"><circle r="21" fill="transparent"/><circle class="gl" r="22"/><circle class="halo"/><line class="ld"/><circle class="dot"/><text class="nm">${esc(s.n)}</text><text class="no" y="4.2"></text></g>`,
    ),
  );
  const v = $("sv");
  v.setAttribute("viewBox", `0 0 ${W} ${W}`);
  v.setAttribute("height", W);
  v.innerHTML = o.join("");
  marks = Object.fromEntries([...v.querySelectorAll("g[data-b]")].map((e) => [e.dataset.b, e]));
  glow = {};
}
/* the living radar: one canvas under the dots draws the disc, the noise and the motion */
const cv = $("cv"),
  cx = cv.getContext("2d"),
  /* one turn of the sweep, and one ripple, in milliseconds */
  SW = 6000,
  RP = 9000,
  /* the pass over the left-out records when the page opens, and the turn between the two views */
  OPENING = 1500,
  TURNING = 600;
let NP = [],
  marks = {},
  glow = {},
  fx = null,
  base = performance.now(),
  seenRad = true,
  lastDraw = 0;
const TG = Object.assign(
  { links: true, noise: true, sweep: !still, list: false, cycle: false },
  (() => {
    const o = load("ai-radar-layers"),
      r = {};
    if (o && typeof o === "object") for (const k of ["links", "noise", "sweep", "list", "cycle"]) if (typeof o[k] === "boolean") r[k] = o[k];
    return r;
  })(),
);
const wrapA = (a) => ((a % T) + T) % T;
/* the parts of the disc that never move, drawn once for each view and size */
let discs = {};
function disc(t, d) {
  const key = [t, W, d].join();
  if (discs.key === key) return discs.c;
  const c = document.createElement("canvas"),
    { C, Q } = geo();
  c.width = c.height = Math.round(W * d);
  const x = c.getContext("2d");
  x.setTransform(d, 0, 0, d, 0, 0);
  let g = x.createRadialGradient(C, C, 0, C, C, Q);
  if (t) {
    g.addColorStop(0, "#07301f");
    g.addColorStop(0.7, "#031a11");
    g.addColorStop(1, "#020d08");
  } else {
    g.addColorStop(0, "#11291e");
    g.addColorStop(0.55, "#0a1711");
    g.addColorStop(1, "#060d0a");
  }
  x.fillStyle = g;
  x.beginPath();
  x.arc(C, C, Q, 0, T);
  x.fill();
  if (t) {
    x.strokeStyle = "rgba(25,227,154,.55)";
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * T,
        r = Q - (i % 6 ? 4 : 9);
      x.moveTo(C + Math.sin(a) * r, C - Math.cos(a) * r);
      x.lineTo(C + Math.sin(a) * Q, C - Math.cos(a) * Q);
    }
    x.stroke();
  }
  discs = { key, c };
  return c;
}
function draw(now) {
  if (!W) return;
  const { C, Q } = geo(),
    t = m === "t",
    d = Math.min(devicePixelRatio || 1, 2);
  cx.setTransform(d, 0, 0, d, 0, 0);
  cx.clearRect(0, 0, W, W);
  let ang0 = null,
    rip = null,
    intro = false;
  if (fx) {
    const u = (now - fx.t0) / fx.D;
    if (u >= 1) {
      fx = null;
      base = now;
    } else {
      ang0 = u * T;
      intro = fx.intro;
    }
  }
  if (!fx && TG.sweep) {
    if (t) ang0 = wrapA(((now - base) / SW) * T);
    else rip = ((now - base) % RP) / RP;
  }
  let g;
  cx.drawImage(disc(t, d), 0, 0, W, W);
  if (ang0 !== null) {
    const a = ang0 - T / 4,
      c = t ? "38,255,170" : "114,233,181",
      k = t ? 0.5 : 0.3;
    if (cx.createConicGradient) {
      g = cx.createConicGradient(a, C, C);
      g.addColorStop(0, `rgba(${c},0)`);
      g.addColorStop(0.7, `rgba(${c},0)`);
      g.addColorStop(0.93, `rgba(${c},${k * 0.35})`);
      g.addColorStop(1, `rgba(${c},${k})`);
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(C, C, Q, 0, T);
      cx.fill();
    }
    cx.strokeStyle = `rgba(${c},.95)`;
    cx.lineWidth = t ? 2 : 1.5;
    cx.beginPath();
    cx.moveTo(C, C);
    cx.lineTo(C + Math.cos(a) * Q, C + Math.sin(a) * Q);
    cx.stroke();
  }
  if (rip !== null) {
    const r = (0.1 + rip * 0.9) * Q,
      f = 1 - rip;
    g = cx.createRadialGradient(C, C, Math.max(0, r - Q * 0.2), C, C, r);
    g.addColorStop(0, "rgba(114,233,181,0)");
    g.addColorStop(1, `rgba(114,233,181,${0.2 * f})`);
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(C, C, r, 0, T);
    cx.fill();
    cx.strokeStyle = `rgba(114,233,181,${0.6 * f})`;
    cx.lineWidth = 1.2;
    cx.stroke();
  }
  /* how strongly the sweep or the ripple lights a point */
  const lightAt = (a, r) =>
    ang0 !== null && !(fx && a > ang0)
      ? Math.exp((-wrapA(ang0 - a) / T) * 5)
      : rip !== null
        ? Math.exp(-(((0.1 + rip * 0.9 - r) / 0.07) ** 2)) * (1 - rip * 0.6)
        : 0;
  if (TG.noise || intro) {
    const z = small() ? 1.5 : 2;
    /* The dots go in at most 25 fills: dots of the same brightness share one path */
    const steps = [];
    for (const dot of NP) {
      const a = dot[2],
        q = intro && a > ang0 ? 0.95 : TG.noise ? (t ? 0.24 : 0.26) + 0.62 * lightAt(a, dot[3]) : 0.5 * Math.max(0, 1 - (ang0 - a) * 2);
      if (q >= 0.02) (steps[Math.round(q * 25)] ||= []).push(dot);
    }
    steps.forEach((dots, step) => {
      cx.fillStyle = `rgba(${t ? "70,240,165" : "190,206,198"},${step / 25})`;
      cx.beginPath();
      for (const [x, y] of dots) {
        if (t) cx.rect(x - z, y - z, z * 2, z * 2);
        else {
          cx.moveTo(x + z, y);
          cx.arc(x, y, z, 0, T);
        }
      }
      cx.fill();
    });
  }
  for (const s of S) {
    const e = G(s.id);
    if (!e || e.style.display === "none") continue;
    const a = wrapA(angNow(s)),
      l = lightAt(a, rad(s.age));
    const o = (Math.round((TG.sweep || fx ? 0.12 + 0.75 * l : 0.25) * 20) / 20).toFixed(2);
    if (glow[s.id] !== o) {
      glow[s.id] = o;
      e.firstChild.nextSibling.style.opacity = o;
    }
  }
}
const angNow = (s) => ang[s.id] || 0;
let looping = false;
const moving = () => tab === "radar" && seenRad && !document.hidden && !!(fx || TG.sweep);
function loop(now) {
  if (!moving()) {
    looping = false;
    return;
  }
  requestAnimationFrame(loop);
  /* every frame of a 60 hertz screen, and every second one of a 120 hertz screen */
  if (now - lastDraw < 12) return;
  lastDraw = now;
  draw(now);
}
function wake() {
  if (!looping && moving()) {
    looping = true;
    requestAnimationFrame(loop);
  }
}
document.addEventListener("visibilitychange", wake);
const paint = () => {
  draw(performance.now());
  wake();
};
/* how old the snapshot is. The date always shows; a late one says what to do about it. */
{
  const f = freshness(doc, Date.now()),
    e = $("fresh");
  e.classList.toggle("late", f.stale);
  e.textContent = f.stale
    ? `Snapshot of ${f.taken}, now ${f.days} days old. Check the sources before you act on it.`
    : `Snapshot of ${f.taken}. Next check due ${f.recheck}.`;
}
/* opening: one pass dims the records that were left out. The threats, their names and the list are there from the start. */
function begin() {
  if (still || tab !== "radar" || !W) return;
  fx = { t0: performance.now(), D: OPENING, intro: true };
  wake();
}
/* links: the centre names a way in, and lines join the threats that used it */
let li = 0,
  lw = null;
const ways = () => {
  const L = pool();
  return WK.map((w) => [w.id, L.filter((s) => s.w === w.id)])
    .filter((x) => x[1].length)
    .sort((a, b) => b[1].length - a[1].length);
};
const linkW = () => {
  if (wk) return wk;
  if (!TG.links) return null;
  if (sel) return by(sel).w;
  if (lw && webSet().some((s) => s.w === lw)) return lw;
  const g = ways();
  return g.length ? g[li % g.length][0] : null;
};
const linked = () => {
  const w = linkW();
  return w
    ? pool()
        .filter((s) => s.w === w)
        .sort((a, b) => a.age - b.age)
    : [];
};
function web(anim) {
  if (document.body.classList.contains("go")) return;
  const { C } = geo(),
    h = hubR(),
    g = $("web");
  g.setAttribute("class", m === "t" ? "" : "sw");

  if (m !== "t") {
    const L = group(),
      P = pool(),
      q = L.map((s) => [...pos(s), s]);
    if (!q.length) {
      g.innerHTML = "";
      return;
    }
    const mx = q.reduce((n, v) => n + v[0], 0) / q.length,
      my = q.reduce((n, v) => n + v[1], 0) / q.length,
      o = [...q].sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx)),
      f = (v) => v[0].toFixed(1) + " " + v[1].toFixed(1);
    g.innerHTML =
      (o.length > 1 ? `<path class="${anim && !still ? "dr" : ""}" pathLength="1" d="M${o.map(f).join("L")}${o.length > 2 ? "Z" : ""}"/>` : "") +
      q
        .filter((v) => !P.includes(v[2]))
        .map(
          (v) =>
            `<g class="kn ${v[2].real ? "" : "h"}" transform="translate(${f(v)})"><circle r="${small() ? 8.5 : 9.5}"/>${numbered() ? `<text y="4.2">${L.indexOf(v[2]) + 1}</text>` : ""}</g>`,
        )
        .join("");
    return;
  }
  g.innerHTML = linked()
    .map((s) => {
      const [x, y] = pos(s),
        d = Math.hypot(x - C, y - C),
        r = small() ? 11 : 13,
        a = (C + ((x - C) * h) / d).toFixed(1),
        b = (C + ((y - C) * h) / d).toFixed(1),
        e = (x - ((x - C) * r) / d).toFixed(1),
        f = (y - ((y - C) * r) / d).toFixed(1),
        n = Math.hypot(a - e, b - f).toFixed(0);
      return `<line x1="${e}" y1="${f}" x2="${a}" y2="${b}" ${anim && !still ? `class="dr" data-n="${n}"` : ""}/>${anim && !still ? `<circle r="${small() ? 3.5 : 4.5}" data-from="${e}px,${f}px" data-to="${a}px,${b}px"/>` : ""}`;
    })
    .join("");
  /* drawing values go through the DOM: the page's security policy allows no inline styles */
  for (const x of g.children) {
    if (x.dataset.n) x.style.setProperty("--n", x.dataset.n);
    if (x.dataset.from) {
      x.style.setProperty("--a", x.dataset.from);
      x.style.setProperty("--b", x.dataset.to);
    }
  }
}
/* the threats joined right now, newest first: every one that used this way in for Boardroom, the named ones for Terminal */
const webSet = () => (view === "mine" ? pool() : S.filter((s) => s.real || !ro)),
  group = () => {
    const w = linkW();
    return !w
      ? []
      : m === "t"
        ? linked()
        : webSet()
            .filter((s) => s.w === w)
            .sort((a, b) => a.age - b.age);
  },
  numbered = () => m !== "t" && (!full() || !!wk);
function hub() {
  const w = linkW(),
    t2 = w ? HUB[w] : null,
    H = hubR(),
    hb = $("hub"),
    fs = small() ? Math.min(12, H * 0.28) : 14;
  hb.setAttribute("class", w ? "on" : "");
  hb.innerHTML =
    `<circle r="${t2 ? H : small() ? 22 : 28}"/>` + (t2 ? `<text y="-2">${t2[0]}</text><text y="13">${t2[1]}</text>` : '<text y="4.5">You</text>');
  if (t2) for (const x of hb.querySelectorAll("text")) x.style.fontSize = fs + "px";
  const L = group(),
    nu = numbered();
  S.forEach((s) => {
    const e = G(s.id),
      d = e.querySelector(".dot"),
      on = !!w && s.w === w,
      i = nu && on ? L.indexOf(s) + 1 : 0;
    e.classList.toggle("lk", on);
    if (nu || e.classList.contains("nl")) {
      e.classList.toggle("nl", !!i);
      if (!e.classList.contains("num") || i) e.querySelector(".no").textContent = i || "";
      d.setAttribute("r", i ? Math.min(most, Math.max(+d.dataset.r, small() ? 8 : 8.5)) : d.dataset.r);
    }
  });
  list();
}
function cap() {
  const w = linkW(),
    L = group(),
    e = $("cap"),
    t = m === "t",
    n = pool().length;
  const nm = L.slice(0, 2).map((s) => s.n),
    more = L.length - nm.length;
  const [a, b] = w
      ? [
          more ? `${nm[0]} and ${more + 1} more` : nm.join(" + "),
          w === "unstated" ? "Way in not published" : `${L.length > 1 ? "Same way in" : "Way in"}: ${wo(w).n[0] === "A" && wo(w).n[1] === "I" ? wo(w).n : low(wo(w).n)}`,
        ]
      : [`${TOTAL.toLocaleString("en")} records in, ${n} to know`, `${model.summary.noise_removed.toLocaleString("en")} left out`];
  e.innerHTML = `<strong>${t ? "<i>&gt;</i> " : ""}${esc(a)}</strong><span>${esc(b)}</span>`;
  ways_(w);
  e.disabled = !w;
  e.dataset.t = "list";
  e.classList.remove("ty");
  void e.offsetWidth;
  e.classList.add("ty");
}
/* the connections are the reader's to turn. They change by themselves only when asked to, and then slowly. */
function ways_(w) {
  const g = ways(),
    i = g.findIndex((x) => x[0] === w);
  $("cy").hidden = g.length < 2 || !w;
  $("wn").textContent = w ? `Connection ${i + 1} of ${g.length}` : "";
}
function turnTo(n) {
  const g = ways();
  if (g.length < 2) return;
  if (!TG.links) toggle("links");
  const i = (Math.max(0, g.findIndex((x) => x[0] === linkW())) + n + g.length) % g.length;
  if (wk) return show({ w: g[i][0] });
  if (sel) show({ w: "" });
  li = i;
  lo = null;
  if (TG.list) lw = g[i][0];
  web(true);
  hub();
  cap();
}
function layers() {
  document.querySelectorAll("#fb [data-t], #cy [data-t]").forEach((x) => x.setAttribute("aria-pressed", TG[x.dataset.t]));
}
function toggle(k) {
  if (k === "list" && !TG.list) {
    lw = linkW() || ways()[0]?.[0] || null;
    TG.links = true;
  }
  TG[k] = !TG[k];
  if (k === "links" && !TG.links) TG.list = false;
  if (!TG.list) {
    lw = null;
    lo = null;
  }
  save("ai-radar-layers", TG);
  if (k === "sweep") base = performance.now();
  layers();
  if (tab === "radar" && W) {
    web(k === "links");
    hub();
    cap();
    paint();
  }
}
/* the connected threats as a stream, under the radar */
let lo = null;
function list() {
  const e = $("cl"),
    w = linkW();
  e.hidden = !TG.list || !w;
  document.body.classList.toggle("lsn", !e.hidden && !sel && !full());
  if (e.hidden) return;
  const L = group(),
    nu = numbered(),
    A = m === "t" ? ways().map((x) => [x[0], x[1].length]) : WK.map((x) => [x.id, webSet().filter((s) => s.w === x.id).length]).filter((x) => x[1]);
  e.innerHTML = `<div class="cn" role="group" aria-label="Connection">${A.map(([k, n]) => `<button data-l="${k}" aria-pressed="${k === w}">${esc(wo(k).n)} <b>${n}</b></button>`).join("")}</div><ol class="rows">${L.map((s, i) => srow(s, lo, nu ? `<b class="${s.real ? "" : "h"}">${i + 1}</b>` : "")).join("")}</ol>`;
}
const srow = (s, op, no) =>
  `<li><button data-o="${s.id}" aria-expanded="${op === s.id}">${no || `<i class="d ${s.real ? "" : "h"}"></i>`}<strong>${esc(s.n)}</strong><time>${isNew(s) ? "New" : when(s.d)}</time><small>${tab === "stream" ? esc(wo(s.w).n) + ". " : ""}${esc(s.why)}</small></button>${op === s.id ? `<div>${detail(s, true)}${tab === "stream" ? ` <button class="outline" data-r="${s.id}">Show on radar</button>` : ""}</div>` : ""}</li>`;
setInterval(() => {
  if (
    tab !== "radar" ||
    still ||
    !TG.links ||
    !TG.cycle ||
    TG.list ||
    wk ||
    sel ||
    fx ||
    document.hidden ||
    !seenRad ||
    document.body.classList.contains("go") ||
    $("od").open ||
    $("dg").open ||
    ways().length < 2
  )
    return;
  li++;
  web(true);
  hub();
  cap();
}, 12000);
new IntersectionObserver((e) => {
  seenRad = e.at(-1).isIntersecting;
  wake();
}).observe($("rad"));

const mineTop = () => {
  const I = infer(),
    n = I[0]?.lv;
  return I.filter((o) => o.lv === n).map((o) => o.s.id);
};
const G = (i) => marks[i],
  lit = (s) => (wk ? s.w === wk : view === "mine" ? mineTop().includes(s.id) : (m === "b" ? s.tb : s.tt) === 1),
  grp = () =>
    pool()
      .filter(lit)
      .sort((a, b) => a.age - b.age);
function move() {
  S.forEach((s) => {
    const [x, y] = pos(s);
    G(s.id).setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  });
  web(false);
}
function mark() {
  const L = pool(),
    N = small() && full() ? grp().map((s) => s.id) : [],
    box = [],
    { C, Q } = geo(),
    H = hubR(),
    _ = 0;
  RR.forEach((r, i) => box.push([C - 30, C - Q * r + (i > 1 ? 5 : -7), C + 30, C - Q * r + (i > 1 ? 19 : 7)]));
  box.push([C - H, C - H, C + H, C + H]);
  if (m === "t") box.push([0, C - 52, W / 2 - Q + 2, C + 52], [W / 2 + Q - 6, C - 52, W, C + 52]);
  S.forEach((s) => {
    const g = G(s.id),
      vis = L.includes(s),
      nn = N.includes(s.id),
      r = Math.min(most, nn ? (tiny() ? 7.6 : W < 345 ? 8.2 : 9) : (small() ? 6 : 7.5) + Math.min(3, s.ids.length * 0.5));
    g.setAttribute("class", `b ${s.real ? "real" : "demo"} ${lit(s) ? "" : "dim"} ${s.id === sel ? "on" : ""} ${nn ? "num" : ""}`);
    g.querySelector(".dot").setAttribute("r", r);
    g.querySelector(".dot").dataset.r = r;
    g.querySelector(".halo").setAttribute("r", r + 4);
    g.querySelector(".no").textContent = N.indexOf(s.id) + 1 || "";
    g.style.display = vis ? "" : "none";
    if (vis) {
      const [x, y] = pos(s);
      box.push([x - 11, y - 11, x + 11, y + 11]);
    }
  });
  if (m !== "t" && !full())
    webSet()
      .filter((s) => !L.includes(s))
      .forEach((s) => {
        const [x, y] = pos(s);
        box.push([x - 10, y - 10, x + 10, y + 10]);
      });
  const hit = (b) =>
    box.reduce((n, q) => n + Math.max(0, Math.min(b[2], q[2]) - Math.max(b[0], q[0])) * Math.max(0, Math.min(b[3], q[3]) - Math.max(b[1], q[1])), 0);
  const named = [],
    clash = (b) => small() && named.some((q) => b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3]);
  if (N.length) {
    hub();
    cap();
    paint();
    return;
  }
  [...L]
    .sort((a, b) => lit(b) - lit(a) || (b.id === sel) - (a.id === sel) || Math.abs(pos(b)[0] - C) - Math.abs(pos(a)[0] - C))
    .forEach((s) => {
      const [x, y] = pos(s),
        t = G(s.id).querySelector(".nm"),
        w = t.getComputedTextLength() || s.n.length * 7.2;
      let best;
      for (const [dx, dy, an] of [
        [16, 5, "start"],
        [-16, 5, "end"],
        [0, -17, "middle"],
        [0, 28, "middle"],
        [9, -13, "start"],
        [-9, -13, "end"],
        [9, 24, "start"],
        [-9, 24, "end"],
        [16, 16, "start"],
        [16, -7, "start"],
        [-16, 16, "end"],
        [-16, -7, "end"],
        [-40, -17, "start"],
        [40, -17, "end"],
        [-40, 28, "start"],
        [40, 28, "end"],
        [16, -24, "start"],
        [-16, 34, "end"],
        [14, -32, "start"],
        [-14, -32, "end"],
        [14, 40, "start"],
        [-14, 48, "end"],
        [14, 56, "start"],
        [-14, -46, "end"],
        [14, -46, "start"],
      ]) {
        const l = an === "start" ? x + dx : an === "end" ? x + dx - w : x - w / 2,
          b = [l - 2, y + dy - 12, l + w + 2, y + dy + 4],
          near = (X, Y) => Math.hypot(Math.max(b[0] - X, 0, X - b[2]), Math.max(b[1] - Y, 0, Y - b[3])),
          own = near(x, y),
          wrong = L.some((o) => o !== s && near(...pos(o)) < own + 2),
          c = hit(b) + (wrong ? 400 : 0) + (clash(b) ? 5000 : 0) + own * 2 + (b[0] < 1 || b[2] > W - 1 || b[1] < 22 || b[3] > W - 22 ? 1e5 : 0);
        if (!best || c < best.c - 1) best = { c, dx, dy, an, b, far: wrong || own > 13 };
      }
      /* On a phone, a name without a free place is left to the list below. It would cover the centre or another name. */
      const over = small() && (clash(best.b) || L.some((o) => { const [X, Y] = pos(o); return o !== s && X > best.b[0] && X < best.b[2] && Y > best.b[1] - 3 && Y < best.b[3] + 3; }) || (Math.min(best.b[2], C + H) - Math.max(best.b[0], C - H) > 6 && Math.min(best.b[3], C + H) - Math.max(best.b[1], C - H) > 4));
      G(s.id).classList.toggle("mute", over);
      if (over) return;
      if (lit(s)) named.push(best.b);
      t.setAttribute("x", best.dx);
      t.setAttribute("y", best.dy);
      t.setAttribute("text-anchor", best.an);
      const e = G(s.id).querySelector(".ld"),
        q = best.b;
      e.setAttribute("class", "ld" + (best.far ? " y" : ""));
      e.setAttribute("x2", Math.min(q[2], Math.max(q[0], x)) - x);
      e.setAttribute("y2", Math.min(q[3], Math.max(q[1] + 2, y)) - y);
      if (lit(s)) box.push(best.b);
    });
  hub();
  cap();
  paint();
}
const kindOf = (s) => doc.kinds.find((k) => k.id === s.kind);
/* references */
const A_ = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`,
  recs = (L) => L.map((i) => A_(recordUrl(i), i)).join(""),
  refs = (s) => {
    const real = s.ids.filter((i) => !s.shown.includes(i));
    return (real.length ? recs(real) : "") + (s.shown.length ? `<span class="rs">Shown by researchers:</span> ${recs(s.shown)}` : "");
  };
function detail(s, share) {
  const b = m === "b";
  return (
    (b
      ? `<div class="fig ${s.real ? "" : "h"}"><b>${esc(s.fig)}</b><span>${esc(s.figl)}</span></div><p>${esc(s.hap)}</p><h3 class="sub">At stake</h3><p>${esc(s.risk)}</p><div class="src"><p>${esc(s.ev)}, ${when(s.d)}. ${esc(s.lim)}</p><p>${s.l.map((x) => A_(x[1], x[0])).join("")}</p><p>Records: ${refs(s)}</p></div>`
      : `<dl><dt>status</dt><dd>${esc(s.ev)}, ${when(s.d)}</dd><dt>dated</dt><dd>${esc(s.dated)}</dd><dt>entry</dt><dd>${esc(s.ent)}</dd><dt>gain</dt><dd>${esc(s.gain)}</dd>${s.ver ? `<dt>fixed</dt><dd>${esc(s.ver)}</dd>` : ""}<dt>check</dt><dd>${esc(s.chk)}</dd><dt>do</dt><dd>${esc(s.fix)}</dd><dt>refs</dt><dd>${refs(s)}</dd></dl><div class="src"><p>${esc(s.lim)}</p><p>${s.l.map((x) => A_(x[1], x[0])).join("")}</p></div>`) +
    (share ? `<button class="outline" data-sh="${s.id}">Share</button>` : "")
  );
}
const row = (s, i) =>
  `<li><button data-b="${s.id}">${full() ? `<b class="${s.real ? "" : "h"}">${i + 1}</b>` : `<i class="d ${s.real ? "" : "h"}"></i>`}<strong>${esc(s.n)}</strong><time>${when(s.d)}</time><small><em class="kd k-${s.kind}">${esc(kindOf(s).name)}</em> ${esc(m === "t" ? s.ent : s.why)}</small></button></li>`;
function panel() {
  const b = m === "b",
    P = $("pan"),
    L = pool(),
    g = grp();
  if (sel) {
    const s = by(sel),
      w = wo(s.w),
      nw = S.filter((x) => x.w === s.w).length;
    P.innerHTML = `<div class="ph0"><button class="bk" data-w="${wk || ""}">${b ? "← " : "../"}${wk ? esc(w.n) : "Top five"}</button><button class="outline tp" data-sh="${s.id}">Share</button></div>${wk && g.length > 1 ? `<div class="sib" role="group" aria-label="Linked threats">${g.map((x, i) => `<button data-b="${x.id}" class="${x.real ? "" : "h"}" aria-pressed="${x.id === sel}" aria-label="${esc(x.n)}">${i + 1}</button>`).join("")}</div>` : ""}<h2>${esc(s.n)}</h2>${detail(s)}${!wk && nw > 1 && w.id !== "unstated" ? `<button class="bk more" data-more="${w.id}">${nw - 1} more got in the same way</button>` : ""}`;
  } else if (wk) {
    const w = wo(wk);
    P.innerHTML = `<button class="bk" data-w="">${b ? `← All ${WK.length === 5 ? "five" : WK.length} weaknesses` : "../weaknesses"}</button><h2>${esc(w.n)}</h2><p class="lead">${g.length > 1 ? `Why these ${g.length} connect: ` : ""}${esc(w.y)}</p><ol class="rows gap">${g.map(row).join("")}</ol><div class="fx"><h3 class="sub">${b ? "What cuts the lines" : "cut the lines"}</h3><p>${esc(b ? w.bf : w.tf)}</p></div>`;
  } else if (!full())
    P.innerHTML = `<ol class="rows top5">${g.map(row).join("")}</ol><button class="bk more" data-show="all">All ${S.length}, and what connects them</button>`;
  else
    P.innerHTML = `<h2>${
      b
        ? (() => {
            const k = new Set(L.map((s) => s.w)).size,
              N = [
                "",
                "one",
                "two",
                "three",
                "four",
                "five",
                "six",
                "seven",
                "eight",
                "nine",
                "ten",
                "eleven",
                "twelve",
                "thirteen",
                "fourteen",
                "fifteen",
              ];
            return L.length > k ? `Fix ${N[k]} thing${k > 1 ? "s" : ""}, not ${N[L.length] || L.length}` : "Where to start";
          })()
        : "root causes"
    }</h2><p class="lead">Threats connect when they got in the same way. Tap one to see the lines.</p><div class="rows wk gap">${WK.map((w) => {
      const x = L.filter((s) => s.w === w.id);
      return x.length
        ? `<button data-w="${w.id}"><strong>${esc(w.n)}</strong><span role="img" aria-label="${x.length} threats">${x.map((s) => `<i class="d ${s.real ? "" : "h"}"></i>`).join("")}</span><small>${esc(b ? w.b : w.t)}</small></button>`
        : "";
    }).join(
      "",
    )}</div>${g.length ? `<h3 class="sub">${small() ? "Numbered on the radar" : "Named on the radar"}</h3><ol class="rows">${g.map(row).join("")}</ol>` : ""}`;
}
function stream() {
  const q = $("q").value.trim().toLowerCase(),
    L = pool()
      .filter((s) => !q || [s.n, s.hap, s.ent, s.why, wo(s.w).n, ...s.ids].join(" ").toLowerCase().includes(q))
      .sort((a, b) => a.age - b.age);
  $("st").innerHTML =
    [
      ["Last 3 months", 0, 3],
      ["Past year", 4, 12],
      ["Older", 13, 99],
    ]
      .map(([t, a, z]) => {
        const g = L.filter((s) => s.age >= a && s.age <= z);
        return g.length ? `<h3 class="sub">${t}</h3><ol class="rows">${g.map((s) => srow(s, open)).join("")}</ol>` : "";
      })
      .join("") || '<p class="lead gap">Nothing matches.</p>';
}
/* exposure: read left to right. What you use, what they reach, what to do first. */
const svg = (p, c = "") => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const ROBOT = "M5 9h14v10H5zM12 9V5.5M12 4v.01M9 13v2M15 13v2M2.5 12v4M21.5 12v4";
const LB = {
  snow: ["ServiceNow", "Hosted or your own", "M4 6h16v12H4zM8 6v12M12 10h5M12 14h3"],
  asst: ["AI assistants", "Copilot, ChatGPT, Gemini", "M4 5h16v11H11l-4 4v-4H4z"],
  agent: ["AI agents", "Act on your behalf", "M13 3L5 14h6l-1 7 8-11h-6z"],
  code: ["AI coding tools", "Amazon Q and similar", "M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"],
  flow: ["AI workflow tools", "LiteLLM, Langflow, n8n", "M4 5h6v5H4zM14 14h6v5h-6zM10 7.5h4a3 3 0 0 1 3 3V14"],
  host: ["AI models, servers", "Hugging Face, MLflow", "M4 5h16v6H4zM4 13h16v6H4zM7.5 8v.01M7.5 16v.01"],
  bot: ["Customer chatbot", "On your site or app", "M5 13v-1a7 7 0 0 1 14 0v1M5 13h3v5H5zM16 13h3v5h-3zM19 18c0 2-2 3-5 3"],
  idv: ["Selfie ID checks", "For customers or staff", "M4 5h16v14H4zM9 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 17c.5-2 5.5-2 6 0M15 10h3M15 14h3"],
  acct: ["Paid AI accounts", "OpenAI, Bedrock, Azure", "M4 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0zM12 12h9M17 12v4M20.5 12v3"],
  web: ["Public websites", "Anything on the internet", "M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0zM4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"],
};
const AS = [
  ["data", "Data", "M5 6c0-3.5 14-3.5 14 0v12c0 3.5-14 3.5-14 0zM5 6c0 3.5 14 3.5 14 0M5 12c0 3.5 14 3.5 14 0"],
  ["money", "Money", "M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 12.5v.01M18 12.5v.01"],
  ["ops", "Systems", "M4 5h16v11H4zM9 20h6M12 16v4"],
];
let cur = 0;
const wide = () => innerWidth >= 940;
const own = (o) => ({ us: "What your team should do", sup: "What to ask your supplier", own: "Find it first, then fix it" })[runOf(o)] || "What to do";
const TONE = { exposed: "hot", possible: "warn", weak: "", research: "", none: "" };
/* the conclusion: five questions, answered from the rules in exposure.js */
const conclude = (a) => `<section class="answer as-${TONE[a.state] || "calm"}" id="as" aria-live="polite" tabindex="-1"><h3>Am I potentially exposed?</h3><p class="verdict-line">${esc(a.answer)}</p>
  <dl><dt>Main reason</dt><dd>${esc(a.reason)}</dd><dt>Could be affected</dt><dd>${esc(a.affected)}</dd><dt>Do first</dt><dd><ol>${a.first.map((x) => `<li><strong>${esc(x.do)}</strong><small>${esc(x.why)} <span>Owner: ${esc(x.owner)}.</span></small></li>`).join("")}</ol></dd><dt>Still unknown</dt><dd><ul>${a.unknown.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></dd></dl>
  <div class="actions"><button type="button" class="primary" data-sh="plan">Share this assessment</button>${a.state === "none" ? "" : '<button type="button" class="outline" data-mine="1">See it on the radar</button>'}<button type="button" class="bk il" data-clear="1">Start again</button></div></section>`;
function expo(focus) {
  const E = $("v-exposed"),
    big = wide(),
    n = ex.use.length;
  if (big) ex.step = n || ex.none ? 3 : 0;
  const done = ex.step === 3,
    slim = done && !big,
    I = infer();
  cur = Math.min(cur, Math.max(0, I.length - 1));
  const o = I[cur],
    a1 = done ? engine.assess(ex) : null;
  const rows = model.rules.tools
    .filter((u) => !slim || ex.use.includes(u.id))
    .map(({ id: k }) => {
      const on = ex.use.includes(k),
        r = ex.who[k],
        nowOn = done && !!o && o.src.includes(k);
      return `<button class="tl ${nowOn ? "cu" : ""}" data-u="${k}" aria-pressed="${slim ? nowOn : on}">${svg(LB[k][2])}<span><strong>${LB[k][0]}</strong><small>${(done && on && { us: "Run by us", sup: "Run by a supplier", own: "Owner unknown" }[r]) || (slim ? "" : LB[k][1])}</small></span>${slim ? "" : '<i class="ck"></i>'}</button>`;
    })
    .join("") + (slim ? "" : `<button class="tl nn" data-none="1" aria-pressed="${ex.none}"><span><strong>None of these</strong></span><i class="ck"></i></button>`);
  const as = AS.map(([k, t, p]) => {
    const c = I.filter((x) => x.s.can.includes(k)).length,
      now = done && o && (o.h.length ? o.h : o.s.can).includes(k);
    return `<button class="as ${n && c ? "hit" : ""} ${now ? "cu" : ""}" data-as="${k}" aria-pressed="${ex.hit.includes(k)}" ${n ? "" : "disabled"} aria-label="${t}, ${c} threat${c === 1 ? "" : "s"}. Put this first">${svg(p)}<strong>${t}</strong><small>${n ? (c ? c + (c > 1 ? " ways" : " way") : "No path") : ""}</small></button>`;
  }).join("");
  const map = slim && ex.none ? "" : `<div class="mp ${slim ? "dn" : ""}" id="mp"><svg id="ml" aria-hidden="true"></svg><div class="c1"><h3><b>1</b>${slim ? "You use" : "Tap what you use"}</h3>${rows}</div><div class="c2"><h3><b>2</b>They reach</h3><div class="ab">${as}</div></div></div>`;
  let card = "";
  const answer = done ? conclude(a1) : "";
  if (done && o) {
    const s = o.s,
      p = engine.path(o),
      r = runOf(o),
      w = o.src[0];
    card = `<section class="cdw"><h3 class="sub">${I.length > 1 ? `The ${I.length} matches, one at a time` : "The match"}</h3>
  <div class="cd" id="cd" tabindex="-1" aria-live="polite"><div class="ph0"><span class="tg l${o.lv}">${LEVELS[o.lv]}</span><span class="tg cn2">${o.cond ? "Conditional" : o.how === "imp" ? "Indirect" : "Direct"}</span><button class="outline tp" data-sh="${s.id}" aria-label="Share ${esc(s.n)}">Share</button></div><h2>${esc(s.n)}</h2>
  <ol class="tr"><li>${svg(LB[w][2])}${esc(LB[w][0])}</li><li class="x">${esc(p[1])}</li>${s.can.length ? `<li>${(o.h.length ? o.h : s.can).map((k) => svg(AS.find((x) => x[0] === k)[2])).join("")}${esc(and((o.h.length ? o.h : s.can).map((k) => AS.find((x) => x[0] === k)[1])))}</li>` : "<li>Slanted decisions</li>"}</ol>
  <p class="lead">${engine.because(o)}${o.how === "imp" ? ` ${esc(p[0])}.` : ""}${o.lv === 2 && !o.h.length && s.can.length ? " It does not threaten what you put first." : ""}</p>
  <div class="fx"><h3 class="sub">${own(o)}</h3>${engine
    .todo(ex, o)
    .map((x) => `<p>${esc(x)}</p>`)
    .join("")}<div class="who" role="group" aria-label="Who runs it"><span>Run by</span>${[
    ["us", "Us"],
    ["sup", "Supplier"],
    ["own", "Not sure"],
  ]
    .map(([k, t]) => `<button data-who="${k}" aria-pressed="${r === k}">${t}</button>`)
    .join("")}</div></div>
  <details class="tk" ${tkOpen ? "open" : ""}><summary>Technical detail</summary><dl><dt>entry</dt><dd>${esc(s.ent)}</dd>${s.ver ? `<dt>fixed</dt><dd>${esc(s.ver)}</dd>` : ""}<dt>check</dt><dd>${esc(s.chk)}</dd><dt>refs</dt><dd>${refs(s)}</dd></dl></details>
  ${I.length > 1 ? `<div class="nx"><button class="outline" data-go="-1" aria-label="Previous" ${cur ? "" : "disabled"}>←</button><span>${cur + 1} of ${I.length}</span><button class="primary" data-go="1" ${cur < I.length - 1 ? "" : "disabled"}>${cur < I.length - 1 ? "Next: " + esc(I[cur + 1].s.n) : "That is all"}</button></div>` : ""}</div></section>`;
  }
  const eg = '<button class="bk il" data-eg="1">Try an example</button>';
  if (big)
    E.innerHTML = `<div class="xg">${map}<div class="res"><h3 class="st3"><b>3</b>The answer</h3>${done ? answer + card : `<div class="em"><p>Your assessment builds here as you tap.</p>${eg}</div>`}</div></div>`;
  else if (!done)
    E.innerHTML = `${n ? "" : `<p class="lead try">See how an attacker could reach you. ${eg}</p>`}${map}<div class="go2 st"><button class="primary" data-done="1" ${n ? "" : "disabled"}>${n ? "See my assessment" : "Tap at least one"}</button></div>`;
  else
    E.innerHTML = `<p class="lead try"><button class="bk il" data-edit="1">Change what I use</button></p>${answer}${map}${map ? '<p class="lead hn">Tap Data, Money or Systems to put it first.</p>' : ""}${card}`;
  save("ai-radar-exposure", ex);
  lines(I, done ? o : null);
  if (focus) scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
}
let tkOpen = false;
$("v-exposed").addEventListener(
  "toggle",
  (e) => {
    if (e.target.classList.contains("tk")) tkOpen = e.target.open;
  },
  true,
);
/* the lines: coral for a real attack, dashed mint for research; the one in the card is bright and moving */
function lines(I, on) {
  const M = $("mp"),
    g = $("ml");
  if (!M || !M.clientWidth) return;
  const b = M.getBoundingClientRect(),
    seen = new Map();
  g.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
  I.forEach((o) =>
    o.src.forEach((u) =>
      o.s.can.forEach((k) => {
        const id = u + k,
          hot = !on || (o === on && (!o.h.length || o.h.includes(k))),
          q = seen.get(id);
        if (!q) seen.set(id, { u, k, hot, real: o.s.real, main: on === o && hot });
        else {
          q.hot = q.hot || hot;
          if (on === o && hot) {
            q.main = true;
            q.real = o.s.real;
          } else if (!q.main) q.real = q.real || o.s.real;
        }
      }),
    ),
  );
  const cnt = {};
  const L = [...seen.values()]
    .sort((a, c) => a.hot - c.hot)
    .map((q) => {
      const t = M.querySelector(`[data-u=${q.u}]`)?.getBoundingClientRect(),
        a = M.querySelector(`[data-as=${q.k}]`).getBoundingClientRect();
      if (!t) return "";
      const x1 = t.right - b.left,
        y1 = t.top + t.height / 2 - b.top,
        x2 = a.left - b.left,
        i = (cnt[q.k] = (cnt[q.k] ?? -1) + 1),
        y2 = a.top - b.top + a.height / 2 + ((i % 5) - 2) * 7,
        mx = (x1 + x2) / 2,
        d = `M${x1.toFixed(1)} ${y1.toFixed(1)}C${mx.toFixed(1)} ${y1.toFixed(1)} ${mx.toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      return `<path d="${d}" class="${q.real ? "r" : "s"} ${q.hot ? "h" : ""}"/>${on && q.main && !still ? `<circle r="4.5" class="${q.real ? "r" : "s"}"><animateMotion dur="1.3s" repeatCount="3" fill="freeze" path="${d}"/></circle>` : ""}`;
    })
    .join("");
  g.innerHTML = L;
}
function text() {
  const xp = tab === "exposed",
    b = m === "b" || xp,
    L = pool(),
    n = L.length,
    k = new Set(L.map((s) => s.w)).size,
    M = view === "mine" && ex.step === 3;
  document.body.classList.toggle("t", !b);
  $("h").innerHTML = xp
    ? "Am I exposed?"
    : tab === "stream"
      ? b
        ? "What was kept, and why."
        : "<i>&gt;</i> signal stream<i>_</i>"
      : view === "top"
        ? b
          ? `${n} AI threats to know.`
          : `<i>&gt;</i> ${n} AI threats to know<i>_</i>`
        : 0
          ? ""
          : b
            ? `${n} ${M ? "reach you." : "AI threats."} ${k} weakness${k === 1 ? "" : "es"}.`
            : `<i>&gt;</i> ${n} ${M ? "reach you" : "AI signals"}, ${k} cause${k === 1 ? "" : "s"}<i>_</i>`;
  $("ob").hidden = $("mode").hidden = xp;
  $("h").className = tab === "radar" && full() ? "lo" : "";
  $("state").textContent = xp ? "Your answers stay in this browser" : tab === "stream" ? "" : view === "mine" ? "What your answers matched" : ro ? "Real attacks only" : "";
  /* what the threats on show are, by the kind of evidence behind them */
  $("kinds").innerHTML = doc.kinds
    .map((k) => [k, L.filter((s) => s.kind === k.id).length])
    .filter((x) => x[1])
    .map(([k, c]) => `<li><b>${c}</b> <strong class="k-${k.id}">${esc(k.name)}</strong> <span>${esc(k.means)}</span></li>`)
    .join("");
  $("what").hidden = tab !== "radar";
  $("lead5").innerHTML = S.filter((s) => (m === "b" ? s.tb : s.tt) === 1)
    .map((s) => `<li>${esc(s.n)}</li>`)
    .join("");
  $("lg").innerHTML =
    '<span><i class="d"></i>Real attack</span>' +
    (L.some((s) => !s.real) ? '<span><i class="d h"></i>Shown by researchers</span>' : "") +
    (TG.noise ? '<span><i class="d n"></i>Left out</span>' : "");
  document.querySelectorAll("#mode button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.m === m));
  document.querySelectorAll("#od [data-show]").forEach((x) => {
    x.setAttribute("aria-pressed", x.dataset.show === view);
    x.hidden = tab === "stream";
  });
  document.querySelector("[data-ro]").setAttribute("aria-pressed", ro);
  $("ms").textContent = ex.step === 3 ? "What your answers matched" : "Tap what you use first";
  document
    .querySelectorAll("#nav button")
    .forEach((x) => (x.setAttribute("aria-pressed", x.dataset.tab === tab)));
}
/* change what is shown, then drop any selection that is no longer there */
function setView(v, only = ro) {
  view = v;
  ro = only;
  if (sel && !pool().includes(by(sel))) sel = null;
  wk = !full() ? null : sel ? by(sel).w : wk;
  if (wk && !grp().length) wk = null;
  redo();
}
const hash = (h) => {
  try {
    history.replaceState(null, "", "#" + h);
  } catch (e) {}
};
function redo() {
  text();
  if (tab === "radar" && W) {
    move();
    mark();
    panel();
  }
  if (tab === "stream") stream();
  lens.show(tab === "stream");
  if (tab === "stream") reports.load();
  if (tab === "exposed") expo();
}
function go(t, top = true) {
  if (document.body.classList.contains("go")) {
    /* a turn that is still running belongs to the tab being left */
    cancelAnimationFrame(raf);
    document.body.classList.remove("go");
    fx = null;
    ang = place(m);
  }
  tab = t;
  for (const v of ["radar", "stream", "exposed"]) $("v-" + v).hidden = v !== t;
  hash(t === "radar" && sel ? sel : t);
  if (t === "radar") {
    size();
  }
  redo();
  if (top) scrollTo(0, 0);
}
function size() {
  const w = Math.round($("rad").clientWidth);
  if (w && w !== W) {
    W = w;
    cancelAnimationFrame(raf);
    document.body.classList.remove("go");
    ang = place(m);
    frame();
  }
}
function flip(to) {
  if (to === m) return;
  m = to;
  save("ai-radar-view", m);
  li = 0;
  const from = ang,
    near0 = off,
    goal = W ? place(m) : {},
    near1 = off;
  cancelAnimationFrame(raf);
  if (!W) {
    redo();
    return;
  }
  if (still || tab !== "radar") {
    ang = goal;
    frame();
    redo();
    return;
  }
  document.body.classList.remove("go");
  void document.body.offsetWidth;
  document.body.classList.add("go");
  text();
  panel();
  const start = { ...from };
  ang = { ...start };
  off = { ...near0 };
  frame();
  mark();
  const mp = document.querySelector(".map");
  mp.style.opacity = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => (mp.style.opacity = 1)));
  move();
  const D = TURNING,
    t0 = performance.now();
  fx = { t0, D };
  wake();
  (function f(t) {
    const u = Math.max(0, t - t0);
    S.forEach((s) => {
      const a = ((start[s.id] % T) + T) % T,
        q = Math.min(1, Math.max(0, (u - (a / T) * D * 0.6) / (D * 0.4))),
        e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2;
      ang[s.id] = a + ((((goal[s.id] - a) % T) + T) % T) * e;
      off[s.id] = (near0[s.id] || 0) * (1 - e) + near1[s.id] * e;
    });
    move();
    if (u < D) raf = requestAnimationFrame(f);
    else {
      ang = goal;
      off = near1;
      document.body.classList.remove("go");
      move();
      mark();
      web(true);
    }
  })(t0);
}
function show(o) {
  if ("w" in o) {
    wk = o.w || null;
    sel = null;
  }
  if ("s" in o) {
    sel = o.s;
    wk = full() ? by(sel).w : null;
  }
  hash(sel || "radar");
  text();
  move();
  mark();
  panel();
  if (o.up && innerWidth < 940) $("rad").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
}
let wasWide = wide();
function keep(x) {
  const y = scrollY,
    k = ["u", "as", "who"].find((k) => k in x.dataset),
    v = x.dataset[k];
  expo();
  scrollTo(0, y);
  document.querySelector(`#v-exposed [data-${k}=${v}]`)?.focus({ preventScroll: true });
}
function step(n) {
  const L = pool();
  if (!L.length) return;
  show({ s: L[(L.findIndex((s) => s.id === sel) + n + L.length) % L.length].id });
}
document.addEventListener("click", (e) => {
  const x = e.target.closest(
    "[data-b],[data-w],[data-m],[data-show],[data-ro],[data-t],[data-more],[data-l],[data-tab],[data-o],[data-r],[data-u],[data-as],[data-eg],[data-none],[data-who],[data-go],[data-done],[data-edit],[data-sh],[data-au],[data-mine],[data-clear],[data-way]",
  );
  if (!x) return;
  const d = x.dataset;
  if (d.way) turnTo(+d.way);
  else if (d.m) {
    $("od").close();
    flip(d.m);
  } else if (d.tab) go(d.tab);
  else if (d.b) {
    const inP = $("pan").contains(x);
    show({ s: d.b, up: 1 });
    if (inP) $("pan").focus({ preventScroll: true });
  } else if ("w" in d) {
    show({ w: d.w, up: 1 });
    $("pan").focus({ preventScroll: true });
  } else if (d.t) {
    toggle(d.t);
    if (d.t === "list" && TG.list && innerWidth < 940) $("cap").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  } else if (d.show) {
    const f = $("pan").contains(x);
    $("od").close();
    if (d.show === "mine" && ex.step !== 3) return go("exposed");
    setView(d.show);
    if (f) $("pan").focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
  } else if ("ro" in d) setView(view, !ro);
  else if (d.more) {
    sel = null;
    setView("all");
    show({ w: d.more, up: 1 });
    $("pan").focus({ preventScroll: true });
  } else if (d.o) {
    const E = tab === "stream" ? $("st") : $("cl");
    if (tab === "stream") {
      open = open === d.o ? null : d.o;
      stream();
    } else {
      lo = lo === d.o ? null : d.o;
      list();
    }
    E.querySelector(`[data-o=${d.o}]`).focus({ preventScroll: true });
  } else if (d.l) {
    lw = d.l;
    lo = null;
    sel = null;
    wk = full() ? d.l : null;
    hash("radar");
    text();
    mark();
    panel();
    web(true);
    $("cl").querySelector(`[data-l=${d.l}]`)?.focus({ preventScroll: true });
  } else if (d.r) find(d.r);
  else if (d.u) {
    const at = () =>
      Math.max(
        0,
        infer().findIndex((o) => o.src.includes(d.u)),
      );
    if (ex.step === 3 && !wide()) cur = at();
    else {
      const off = ex.use.includes(d.u);
      ex.none = false;
      ex.use = off ? ex.use.filter((v) => v !== d.u) : [...ex.use, d.u];
      cur = off || !wide() ? 0 : at();
    }
    keep(x);
  } else if (d.eg) {
    ex.none = false;
    ex.use = ["asst", "acct", "web"];
    cur = 0;
    expo();
  } else if (d.none) {
    ex = engine.clean({ none: !ex.none, step: 3 });
    cur = 0;
    expo(true);
    text();
  } else if (d.as) {
    ex.hit = ex.hit.includes(d.as) ? ex.hit.filter((v) => v !== d.as) : [...ex.hit, d.as];
    cur = 0;
    keep(x);
  } else if (d.who) {
    const u = infer()[cur].src[0];
    if (ex.who[u] === d.who) delete ex.who[u];
    else ex.who[u] = d.who;
    keep(x);
  } else if (d.go) {
    cur += +d.go;
    expo();
    $("cd").focus({ preventScroll: true });
    const y = $("mp").getBoundingClientRect().top;
    if (innerWidth < 940 && (y < 0 || y > innerHeight * 0.5)) $("mp").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  } else if (d.done) {
    ex.step = 3;
    cur = 0;
    expo(true);
    text();
  } else if (d.edit) {
    ex.step = 0;
    if (view === "mine") view = "top";
    expo(true);
  } else if (d.sh) share(d.sh);
  else if (d.au) {
    au = d.au;
    sheet();
  } else if (d.mine) {
    view = "mine";
    wk = sel = null;
    go("radar");
  } else if (d.clear) {
    ex = engine.clean(null);
    cur = 0;
    if (view === "mine") view = "top";
    expo(true);
  }
});
/* sharing: one brief, written for leadership or for the team, as a message or a PDF */
let au = "lead",
  what = null;
const noted = () => $("note").value.trim(),
  today = () => new Date().toLocaleDateString("en-CA"),
  current = () => briefs.brief(what, au, ex, today());
/* the phone's own share sheet where there is one, a normal download elsewhere. Nothing is sent to a server. */
async function saveFile(filename, data, type) {
  const f = new File([data], filename, { type });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) {
    try {
      await navigator.share({ files: [f], title: filename });
      return true;
    } catch (e) {
      if (e.name === "AbortError") return false;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  return true;
}
/* The file is made once for what the sheet shows. The preview draws it, and Share PDF sends the same bytes. */
let file = null,
  later = 0;
const preview = createPreview({ $ });
function make() {
  clearTimeout(later);
  later = 0;
  const b = current(),
    n = noted();
  file = { name: b.file + ".pdf", bytes: writePdf(b, n || (au === "team" ? b.open : ""), S), odd: [...n].some((c) => c !== "\n" && !enc(c)) };
  $("pv").textContent = briefs.message(b, n);
  preview.show(file.bytes, b.title);
}
function sheet() {
  $("dt").textContent = what === "plan" ? "Share my brief" : by(what).n;
  document.querySelectorAll("[data-au]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.au === au));
  $("ss").textContent = "";
  make();
}
function share(id) {
  what = id;
  au = m === "b" || tab === "exposed" ? "lead" : "team";
  $("note").value = "";
  $("dg").showModal();
  preview.start();
  sheet();
  $("dg").scrollTop = 0;
}
/* the file that agents read, in the site's own JSON viewer. The full reference is the page at data/. */
const inspectJson = () => window.EdwardcherJSONInspector.open(doc, "signals.json", { filename: "signals.json" });
$("note").addEventListener("input", () => {
  $("ss").textContent = "";
  clearTimeout(later);
  later = setTimeout(make, 250);
});
$("dx").addEventListener("click", () => $("dg").close());
$("dg").addEventListener("click", (e) => {
  if (e.target === $("dg")) $("dg").close();
});
$("dc").addEventListener("click", () => {
  if (later) make();
  const no = () => {
    preview.as("text");
    getSelection().selectAllChildren($("pv"));
    $("ss").textContent = "Copying was blocked. The message is selected, so copy it from there.";
  };
  try {
    navigator.clipboard.writeText($("pv").textContent).then(() => ($("ss").textContent = "Copied. Paste it into Teams, email or WhatsApp."), no);
  } catch (e) {
    no();
  }
});
$("dp").addEventListener("click", async () => {
  if (later) make();
  const { name, bytes, odd } = file,
    done = await saveFile(name, bytes, "application/pdf");
  $("ss").textContent = !done
    ? "Not saved."
    : odd
      ? "PDF ready. Some characters in your note cannot print in it. The copied message keeps them."
      : "PDF ready.";
});
$("q").addEventListener("input", () => {
  open = null;
  stream();
  lens.search($("q").value);
});
/* j and k move through whatever list the tab shows. gg and G go to its ends, as elsewhere on this site. */
const lines_ = () => (tab === "exposed" ? $("v-exposed").querySelectorAll(".tl") : document.activeElement.closest?.("#hs") ? $("hs").querySelectorAll("[data-row]") : $("st").querySelectorAll("button[data-o]"));
function walk(to) {
  if (tab === "radar") {
    const L = pool();
    return to === "first" ? L.length && show({ s: L[0].id }) : to === "last" ? L.length && show({ s: L.at(-1).id }) : step(to);
  }
  const L = [...lines_()], i = L.indexOf(document.activeElement.closest?.("[data-row],[data-o],.tl"));
  const at = to === "first" ? 0 : to === "last" ? L.length - 1 : i < 0 ? (to > 0 ? 0 : L.length - 1) : Math.min(L.length - 1, Math.max(0, i + to));
  L[at]?.focus();
}
let g = 0;
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector("dialog[open], .ec-app-menu[open]")) return;
  const k = e.key, twice = k === "g" && e.timeStamp - g < 700;
  g = k === "g" && !twice ? e.timeStamp : 0;
  if (k === "j" || k === "k" || k === "G" || twice) {
    e.preventDefault();
    return void walk(k === "j" ? 1 : k === "k" ? -1 : k === "G" ? "last" : "first");
  }
  if (k === "Enter" && e.target.matches?.("[data-row]")) return void e.target.querySelector("a")?.click();
  if ((k === "Enter" || k === " ") && e.target.closest?.("g[data-b]")) {
    e.preventDefault();
    show({ s: e.target.closest("g").dataset.b });
  } else if (k === "b" || k === "t") {
    if (tab !== "exposed") flip(k);
  } else if (k === "y") inspectJson();
  else if (tab === "stream") {
    if (k === "p") lens.toggle();
    else if (k === "Escape" && open) {
      const was = open;
      open = null;
      stream();
      $("st").querySelector(`[data-o=${was}]`)?.focus();
    }
  } else if (tab === "radar") {
    if (k === "ArrowRight" || k === "ArrowLeft") {
      e.preventDefault();
      turnTo(k === "ArrowRight" ? 1 : -1);
    } else if (k === "n") toggle("noise");
    else if (k === "s") toggle("sweep");
    else if (k === "l") toggle("links");
    else if (k === "c") toggle("list");
    else if (k === "Escape") show({ w: "" });
  }
});
$("ob").addEventListener("click", () => {
  text();
  $("od").showModal();
  $("od").scrollTop = 0;
});
$("ox").addEventListener("click", () => $("od").close());
$("od").addEventListener("click", (e) => {
  if (e.target === $("od")) $("od").close();
});
/* open one threat on the radar, widening the view only if it is not already there */
function find(id) {
  const s = by(id);
  tab = "radar";
  if (!s.real) ro = false;
  if (!pool().includes(s)) view = "all";
  sel = id;
  wk = full() ? s.w : null;
  go("radar");
}
const route = () => {
  const h = location.hash.slice(1),
    s = S.find((x) => x.id === h);
  if (s) find(s.id);
  else go(["radar", "stream", "exposed"].includes(h) ? h : "radar");
};
addEventListener("hashchange", route);
const rz = new ResizeObserver(() => {
  if (tab === "radar") {
    const w = W;
    size();
    if (w !== W) redo();
  }
});
rz.observe($("rad"));
new ResizeObserver(() => {
  if (tab === "exposed") {
    if (wide() !== wasWide) {
      wasWide = wide();
      expo();
    } else {
      const I = infer();
      lines(I, ex.step === 3 ? I[cur] : null);
    }
  }
}).observe($("v-exposed"));
const lens = createStream({
  $,
  esc,
  link: A_,
  model,
  terminal: () => m === "t",
  still: () => still,
  openSignal(id) {
    if (!by(id).real) ro = false;
    open = id;
    stream();
    const e = $("st").querySelector(`[data-o=${id}]`);
    e.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    e.focus({ preventScroll: true });
  },
});
const reports = createReports({ $, esc, link: A_, model, saved: load("ai-radar-reports"), keep: (v) => save("ai-radar-reports", v) });
layers();
route();
begin();
wake();
quiet.addEventListener("change", () => {
  still = quiet.matches;
  if (still) {
    TG.sweep = false;
    fx = null;
    document.body.classList.remove("go");
  }
  layers();
  redo();
  paint();
});

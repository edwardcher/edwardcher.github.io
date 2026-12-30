/* Bonsai page: connects the perspectives to the tree. The page is complete without it. */
import { Tree } from "./tree.js?v=2";

const page = document.querySelector("[data-bonsai]"), data = JSON.parse(document.getElementById("bonsai-data").textContent);
const $ = (s, from = page) => from.querySelector(s), $$ = (s, from = page) => [...from.querySelectorAll(s)];
const stage = $("[data-stage]"), canvas = $("canvas", stage), labels = $("[data-labels]"), caption = $("[data-caption]"), divide = $("[data-divide]");
const links = $$(".bonsai-views a"), sections = $$(".bonsai-panel section"), hold = $("[data-hold]"), compare = $("[data-compare]"), range = $("[data-range]"), slider = $("input", range);
const still = matchMedia("(prefers-reduced-motion: reduce)"), present = data.snapshots.at(-1).id;
const longDate = id => new Date(id + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

let tree = null, view = "landscape", shown = "present", held = false, route = [], frame = 0, last = 0, windUntil = 0, visible = true;
const glow = new Map(), tweens = new Map();   // what is lit, and what is moving

/* ---- Motion: every change is a tween, and drawing stops when nothing moves. ---- */
function tween(key, from, to, ms, set) {
  if (still.matches || !ms) { tweens.delete(key); set(to); wake(); return; }
  tweens.set(key, { from, to, ms, set, start: performance.now() }); wake();
}
function wake() { if (tree && !frame && visible) { last = performance.now(); frame = requestAnimationFrame(draw); } }
function wind(ms = 5000) { if (still.matches) return; windUntil = performance.now() + ms; wake(); }
function draw(now) {
  frame = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; let moving = false;
  for (const [key, w] of tweens) { const t = Math.min(1, Math.max(0, (now - w.start) / w.ms)); w.set(w.from + (w.to - w.from) * ease(t)); if (t >= 1) tweens.delete(key); else moving = true; }
  tree.marks.forEach(m => { const goal = glow.get(m.id) ?? 0, was = tree.glow[m.index]; if (Math.abs(goal - was) > .004) { tree.glow[m.index] = still.matches ? goal : was + (goal - was) * Math.min(1, dt * 7); moving = true; } else tree.glow[m.index] = goal; });
  const gust = now < windUntil ? 1 : 0; if (Math.abs(gust - tree.breeze) > .01) { tree.breeze += (gust - tree.breeze) * Math.min(1, dt * 1.4); moving = true; } else tree.breeze = gust; moving ||= !!gust;
  if (tree.breeze) tree.time += dt;
  if (tree.sapSet.n && !still.matches) { tree.flow = (tree.flow ?? 0) + dt * .22; moving = true; }
  tree.draw(comparing() ? slider.value / 100 : null); place();
  if (moving) frame = requestAnimationFrame(draw);
}
function camera(to, ms = 1100) {
  const c = tree.camera, from = { zoom: c.zoom, at: [...c.at], yaw: c.yaw };
  tween("camera", 0, 1, ms, t => { c.zoom = from.zoom + (to.zoom - from.zoom) * t; c.at = from.at.map((v, i) => v + (to.at[i] - v) * t); c.yaw = from.yaw + (to.yaw - from.yaw) * t; });
}
const HOME = { zoom: 1, at: [0, 0, 0], yaw: 0 };
function become(name, ms = 1500) { if (shown === name) return; shown = name; tree.toward(name); tween("shape", 0, 1, ms, t => { tree.t = t; }); }
function quiet(branch) { const on = branch === null ? 0 : 1; if (on) tree.focus = branch; tween("focus", tree.focusOn, on, 500, t => { tree.focusOn = t; }); }
function light(ids, level = 1) { glow.clear(); for (const id of ids) glow.set(id, level); wake(); }

/* ---- Labels over the tree ---- */
const branches = data.branches.map((b, i) => {
  const button = document.createElement("button"); button.type = "button"; button.textContent = b.title; button.setAttribute("aria-pressed", "false"); button.tabIndex = -1;  // the same control is a summary in the list
  button.addEventListener("click", () => { const d = document.getElementById(b.id); if (view !== "landscape") open("landscape", b.id); else d.open = !d.open; });
  labels.append(button); return button;
});
const hint = Object.assign(document.createElement("span"), { className: "hint" }); hint.dataset.off = ""; labels.append(hint);
let numbers = [], pointed = null;
function put(el, x, y) { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
function place() {
  const width = canvas.clientWidth, spots = [];
  branches.forEach((el, i) => {
    const off = view === "storylines" || comparing(); el.toggleAttribute("data-off", off); if (off) return;
    const [x, y] = tree.project(tree.tip(i)), grown = tree.presence(tree.marks.find(m => m.b === i && m.kind === "leaf")?.index ?? 0);
    el.toggleAttribute("data-off", view === "evolution" && grown < .5 && tree.t > .5);
    const spread = Math.max(...tree.b.tree.limbs[i].pads.filter(p => p.s > .3).map(p => p.at[1] + p.s * .24), tree.b.tree.limbs[i].tip[1] + .1);
    const top = tree.project([tree.tip(i)[0], spread, 0])[1];
    spots.push({ el, w: el.offsetWidth, h: el.offsetHeight, x: Math.min(width - el.offsetWidth - 4, Math.max(4, x - el.offsetWidth / 2)), y: Math.max(0, Math.min(y, top) - el.offsetHeight + 6) });
  });
  // Where two names would touch, the left one gives way to the left.
  spots.sort((a, b) => b.x - a.x).forEach((s, i) => { for (const o of spots.slice(0, i)) if (Math.abs(s.y - o.y) < s.h - 22 && s.x + s.w > o.x - 2) s.x = Math.max(4, o.x - s.w - 2); put(s.el, s.x, s.y); });
  numbers.forEach(({ el, index, at }) => { const [x, y] = tree.project(tree.current(index)); put(el, x, y - 20); el.toggleAttribute("data-off", tree.reveal < at - .001); });
  if (pointed) { const [x, y] = tree.project(tree.current(pointed.index)); put(hint, Math.min(width - hint.offsetWidth - 6, Math.max(6, x - hint.offsetWidth / 2)), Math.max(4, y - hint.offsetHeight - 16)); }
}
function point(mark) { pointed = mark; hint.toggleAttribute("data-off", !mark); if (mark) hint.textContent = mark.title; wake(); }
function say(title = "", text = "", kind = "") { caption.replaceChildren(); caption.dataset.kind = kind; if (title) { const b = document.createElement("b"); b.textContent = title; caption.append(b, text); } }

/* ---- The four perspectives ---- */
function landscape() {
  const d = $("details[data-branch][open]"), i = d ? data.branches.findIndex(b => b.id === d.dataset.branch) : -1;
  branches.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  if (!tree) return;
  become("present"); quiet(i < 0 ? null : i); light(i < 0 ? [] : tree.marks.filter(m => m.b === i && m.kind !== "bud").map(m => m.id), .55);
  if (i < 0) camera(HOME); else { const s = tree.state("present").tree.limbs[i].pads.filter(p => p.s > .1), c = s.reduce((o, p) => o.map((v, k) => v + p.at[k] / s.length), [0, 0, 0]); camera({ zoom: 1.42, at: [c[0] * .52, (c[1] - 1.22) * .5, 0], yaw: -c[0] * .14 }); }
}
function storylines() {
  numbers.forEach(n => n.el.remove()); numbers = [];
  const d = $("details[data-story][open]"), story = data.storylines.find(s => s.id === d?.dataset.story);
  if (!tree) return;
  tween("shape", 0, 0, 0, () => {}); if (shown !== "present") { shown = "present"; tree.show("present"); }
  camera(HOME); if (!story) { tree.clearRoute(); quiet(null); light([]); return; }
  tree.draw(); const ids = story.steps.map(s => s.id), stops = tree.route(ids); quiet(-1); light(ids, .8);
  numbers = ids.map((id, i) => { const el = Object.assign(document.createElement("span"), { className: "number", textContent: i + 1 }); labels.append(el); return { el, id, at: stops[i], index: tree.marks.find(m => m.id === id && m.kind !== "tended").index }; });
  tween("sap", 0, 1, 900 + ids.length * 420, t => { tree.reveal = t; });
}
function horizon() { if (!tree) return; become("present"); camera({ zoom: 1.06, at: [0, .04, 0], yaw: .10 }); quiet(-1); light(tree.marks.filter(m => m.kind === "bud").map(m => m.id).concat("briefcase", "boardroom"), .8); }
const comparing = () => view === "evolution" && compare?.checked;
function evolution() {
  if (!tree) return; quiet(null); light([]); camera(HOME);
  const id = $("input[name=bonsai-time]:checked").value, name = id === present ? "present" : id, s = data.snapshots.find(s => s.id === id);
  range.hidden = divide.hidden = !comparing();
  if (comparing()) {
    const right = name === "present" ? "intended" : "present"; tweens.delete("shape"); tree.pair(tree.state(name), tree.state(right)); tree.t = 0; shown = "compare";
    divide.dataset.left = name === "present" ? "Today" : longDate(id); divide.dataset.right = right === "intended" ? "Intended" : "Today"; divide.dataset.kind = right;
    $("[data-range-label]").textContent = right === "intended" ? "Today on the left. Intended on the right, which is not finished work." : `${longDate(id)} on the left. Today on the right.`;
    say(); slide(); return;
  }
  if (shown === "compare") { shown = name; tree.show(name); }
  if (held) { become("intended", 1700); say("Intended shape", "What I hope to grow. It is not finished work.", "intended"); }
  else { become(name, 1400); say(longDate(id), s.title); }
}
function slide() { divide.style.left = slider.value + "%"; wake(); }
const perspectives = { landscape, storylines, horizon, evolution };

function open(name, item, push = true) {
  if (!perspectives[name]) return; const changed = view !== name; view = name;
  if (changed) { release(false); point(null); numbers.forEach(n => n.el.remove()); numbers = []; tree?.clearRoute(); divide.hidden = true; say(); if (tree && shown === "compare") { shown = "present"; tree.show("present"); } }
  links.forEach(a => a.hash === "#" + name ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); sections.forEach(s => s.classList.toggle("is-open", s.id === name));
  if (item) document.getElementById(item).open = true; else if (name === "storylines" && !$("details[data-story][open]")) $("details[data-story]").open = true;
  perspectives[name](); wind();
  if (push && location.hash !== "#" + (item ?? name)) history.pushState(null, "", "#" + (item ?? name));
}
function fromAddress() { const id = location.hash.slice(1), el = id ? document.getElementById(id) : null, section = el?.closest(".bonsai-panel section"); if (section) open(section.id, el === section ? undefined : id, false); else open("landscape", undefined, false); }

links.forEach(a => a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(a.hash.slice(1)); }));
$(".bonsai-stage-group a[href='#landscape']").addEventListener("click", e => { e.preventDefault(); open("landscape"); });
addEventListener("popstate", fromAddress);
$$("details[data-branch], details[data-story]").forEach(d => d.addEventListener("toggle", () => { if ((view === "landscape") === ("branch" in d.dataset)) { perspectives[view](); if (d.open) history.replaceState(null, "", "#" + d.id); else if (location.hash === "#" + d.id) history.replaceState(null, "", "#" + view); } }));
$$("input[name=bonsai-time]").forEach(i => i.addEventListener("change", evolution)); compare.addEventListener("change", evolution); slider.addEventListener("input", slide);

/* A title in the list lights its leaf, fruit or bud on the tree. */
const alias = { "briefcase-preview": "briefcase", "boardroom-preview": "boardroom" };
$$("[data-mark]").forEach(a => {
  const id = alias[a.dataset.mark] ?? a.dataset.mark; let before = null;
  const on = () => { if (!tree || before) return; before = new Map(glow); glow.set(id, 1.7); numbers.find(n => n.id === id)?.el.setAttribute("data-on", ""); if (view !== "storylines") { const m = tree.marks.find(m => m.id === id && m.kind !== "tended"); if (m && tree.presence(m.index) > .2) point(m); } wake(); };
  const off = () => { if (!before) return; if (before.has(id)) glow.set(id, before.get(id)); else glow.delete(id); before = null; numbers.find(n => n.id === id)?.el.removeAttribute("data-on"); point(null); wake(); };
  a.addEventListener("pointerenter", on); a.addEventListener("focus", on); a.addEventListener("pointerleave", off); a.addEventListener("blur", off);
});

/* ---- Holding the tree in its intended shape ---- */
function grip() { if (held || !tree || view !== "evolution") return; if (compare.checked) { compare.checked = false; evolution(); } held = true; hold.classList.add("is-held"); evolution(); wind(4000); }
function release(update = true) { if (!held) return; held = false; hold.classList.remove("is-held"); if (update) { $$("input[name=bonsai-time]").at(-1).checked = true; evolution(); wind(3000); } }
hold.addEventListener("pointerdown", e => { if (e.button) return; hold.setPointerCapture(e.pointerId); grip(); });
for (const type of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) hold.addEventListener(type, () => release());
hold.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) grip(); } });
hold.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(); } });
hold.addEventListener("contextmenu", e => e.preventDefault());
addEventListener("blur", () => release()); document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });

/* Touching the tree: drag to turn it, point at a mark to name it, choose a mark to find it in the list. */
let press = null;
function nearest(e) { const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top; let best = null, reach = e.pointerType === "touch" ? 26 : 16; for (const m of tree.marks) { if (m.kind === "tended" || tree.presence(m.index) < .3) continue; const [mx, my] = tree.project(tree.current(m.index)), d = Math.hypot(mx - x, my - y); if (d < reach) { reach = d; best = m; } } return best; }
canvas.addEventListener("pointerdown", e => { if (!tree || e.button) return; press = { x: e.clientX, y: e.clientY, yaw: tree.camera.yaw, moved: false, timer: view === "evolution" ? setTimeout(grip, 260) : 0 }; if (e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => {
  if (!tree) return; wind(2500);
  if (press) { const dx = e.clientX - press.x; if (!held && Math.hypot(dx, e.clientY - press.y) > 7) { press.moved = true; clearTimeout(press.timer); } if (press.moved) { tweens.delete("camera"); tree.camera.yaw = Math.max(-.7, Math.min(.7, press.yaw - dx * .004)); wake(); } }
  else if (e.pointerType === "mouse" && view !== "storylines" && !comparing()) { const m = nearest(e); if (m !== pointed) point(m); canvas.style.cursor = m ? "pointer" : ""; }
});
function lift(e) {
  if (!press) return; clearTimeout(press.timer); const { moved } = press; press = null; if (held) { release(); return; }
  if (e.type !== "pointerup" || moved || comparing()) return; const m = nearest(e); if (!m) return; point(m);
  if (m.kind === "bud") { if (view !== "horizon") open("horizon"); } else if (view !== "storylines") open("landscape", m.branch);
  const link = $$(`section.is-open [data-mark="${CSS.escape(m.id)}"]`)[0]; if (link) { $$("[data-lit]").forEach(l => l.removeAttribute("data-lit")); link.dataset.lit = ""; link.focus({ preventScroll: true }); link.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }); }
}
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, lift);
canvas.addEventListener("pointerleave", () => { if (!press) point(null); }); canvas.addEventListener("contextmenu", e => { if (view === "evolution") e.preventDefault(); });

/* ---- Start ---- */
page.classList.add("is-ready"); fromAddress();
function start() {
  try {
    tree = new Tree(canvas, data, { detail: innerWidth < 900 ? .5 : 1 }); tree.draw(); page.classList.add("is-live"); $("[data-live]").hidden = false; wind(6000); perspectives[view]();
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(frame); frame = 0; tree = null; page.classList.remove("is-live"); $("[data-live]").hidden = true; labels.hidden = true; });
    canvas.addEventListener("webglcontextrestored", () => { labels.hidden = false; start(); }, { once: true });
  } catch (error) { console.info("Bonsai: showing the still tree.", error.message); labels.hidden = true; tree = null; }
}
start();
new ResizeObserver(wake).observe(canvas); new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(stage); still.addEventListener("change", wake);

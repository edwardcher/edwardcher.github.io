/* The Signal Stream: a replay of the snapshot through the Signal Lens, and the evidence behind any record.
   lens.js knows where everything is. This file draws it, and answers a pointer, a search or a button. */
import { longDate, recordUrl } from "./model.js";
import { readRecords, createLens, whyNot, stillMatters, findRecords, GATES } from "./lens.js";

const T = Math.PI * 2;
/* A computed snapshot also holds records that were selected and stay below the line. */
const fate = (r) => (r.signal ? "Selected" : r.state === "selected" ? "Selected, not drawn" : r.state === "uncertain" ? "Uncertain" : "Not selected");

export function createStream({ $, esc, link, model, terminal, still, openSignal }) {
  const canvas = $("lc"), g = canvas.getContext("2d"), box = $("rec");
  let records = null, lens = null, loading = false, shown = false, seen = true, playing = true, raf = 0, last = 0, turn = 0.62, W = 0, H = 0;
  let picked = -1, query = "", hits = null, month = "", places = [], nodes = [];
  const top = () => (terminal() ? model.summary.top_five_for_technologists : model.summary.top_five_for_executives), name = (id) => model.signals.find((s) => s.id === id).n;

  async function load() {
    if (records || loading) return;
    loading = true;
    try {
      records = readRecords(await (await fetch("records.json" + model.edition)).json(), model.doc.data_sources);
      lens = createLens(records, model.signals);
      search(query);
      inspect(picked);
      wake();
    } catch (e) {
      $("ls").textContent = "The replay could not load. The list below is complete without it.";
    }
    loading = false;
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    W = w;
    H = h;
    g.setTransform(d, 0, 0, d, 0, 0);
  }

  function draw() {
    size();
    if (!W || !lens) return;
    const t = terminal(), css = getComputedStyle(document.body), tone = (v) => css.getPropertyValue(v).trim(), hot = tone("--red"), jade = tone("--jade"), soft = tone("--soft"), ink = tone("--text"), lead = top(), r = W < 520 ? 1.7 : 2.2;
    g.clearRect(0, 0, W, H);
    /* the lines that lead from a signal to the end */
    nodes = [];
    g.lineWidth = 1;
    for (const id of lens.order) {
      const s = model.signals.find((x) => x.id === id), y = lens.row(id) * H, on = lead.includes(id), x = GATES.group * W, x2 = GATES.rank * W, y2 = on ? lens.lead(id, lead) * H : y;
      g.strokeStyle = on ? jade : soft;
      g.globalAlpha = on ? 0.5 : 0.2;
      g.beginPath();
      g.moveTo(x, y);
      if (on) g.bezierCurveTo(x + (x2 - x) * 0.5, y, x + (x2 - x) * 0.5, y2, x2, y2);
      else g.lineTo(W, y);
      g.stroke();
      nodes.push({ id, x, y, r: 2.5 + Math.sqrt(s.ids.length) * 1.1, s, on: false });
      if (on) nodes.push({ id, x: x2, y: y2, r: W < 520 ? 6 : 7, s, on: true });
    }
    /* the two gates, drawn as a lens */
    g.globalAlpha = 0.55;
    g.strokeStyle = jade;
    g.beginPath();
    const gx = GATES.choose * W, b = Math.min(16, W * 0.03);
    g.moveTo(gx, 6);
    g.quadraticCurveTo(gx + b, H / 2, gx, H - 6);
    g.quadraticCurveTo(gx - b, H / 2, gx, 6);
    g.stroke();
    /* every record, once. Dots that look the same share one path. */
    const sets = new Map(), found = hits && new Set(hits.map((x) => x.id));
    places = records.map((rec, i) => {
      const p = lens.at(i, turn, lead), x = p.x * W, y = p.y * H, past = p.x > GATES.choose, real = rec.signal && model.signals.find((s) => s.id === rec.signal).real;
      let look = !past ? "in" : !p.kept ? "out" : real ? "hot" : "jade";
      if (p.kept && !p.leads && p.x > GATES.rank) look = "out";
      const key = look + (found ? (found.has(rec.id) ? "+" : "-") : "");
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(x, y);
      return [x, y];
    });
    for (const [key, xy] of sets) {
      const look = key.replace(/[+-]$/, ""), hit = key.endsWith("+");
      g.globalAlpha = (look === "in" ? 0.62 : look === "out" ? 0.3 : 1) * (key.endsWith("-") ? 0.3 : 1);
      if (hit) g.globalAlpha = 1;
      g.fillStyle = look === "hot" ? hot : look === "jade" ? jade : hit ? ink : soft;
      const q = (look === "hot" || look === "jade" ? r + 0.9 : r) + (hit ? 1.4 : 0);
      g.beginPath();
      for (let i = 0; i < xy.length; i += 2) {
        if (t) g.rect(xy[i] - q, xy[i + 1] - q, q * 2, q * 2);
        else {
          g.moveTo(xy[i] + q, xy[i + 1]);
          g.arc(xy[i], xy[i + 1], q, 0, T);
        }
      }
      g.fill();
    }
    g.font = `600 13px ${t ? tone("--mono") : tone("--sans")}`;
    g.textBaseline = "middle";
    for (const n of nodes) {
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(n.x, n.y, n.r, 0, T);
      g.fillStyle = n.s.real ? hot : tone("--bg");
      g.fill();
      g.strokeStyle = n.s.real ? tone("--bg") : jade;
      g.lineWidth = n.s.real ? 1 : 2;
      g.stroke();
      if (n.on && W >= 760) {
        g.fillStyle = ink;
        g.fillText(n.s.n, n.x + 14, n.y, W - n.x - 16);
      }
    }
    if (picked >= 0) {
      const [x, y] = places[picked];
      g.globalAlpha = 1;
      g.strokeStyle = ink;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, 8, 0, T);
      g.stroke();
    }
    g.globalAlpha = 1;
    const e = lens.entering(turn), now = longDate(e.date).replace(/^\d+ /, "");
    if (now !== month) $("ld").textContent = month = now;
  }

  const moving = () => shown && seen && playing && !still() && !document.hidden && !!records;
  function tick(now) {
    raf = 0;
    if (!moving()) return;
    raf = requestAnimationFrame(tick);
    if (now - last < 30) return;
    /* a constant, unhurried speed in pixels, whatever the width */
    turn = (turn + (Math.min(80, now - last) / 1000) * ((W > 700 ? 12 : 7) / (W || 700))) % 1;
    last = now;
    draw();
  }
  function wake() {
    if (!shown) return;
    draw();
    if (!raf && moving()) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function play(on) {
    playing = on;
    $("lp").textContent = on ? "Pause" : "Resume";
    wake();
  }

  /* the evidence behind one record */
  function inspect(i) {
    picked = i;
    if (!records) return;
    const step = `<div class="nx"><button type="button" class="outline" data-rec="-1" aria-label="Previous record">←</button><span>${i < 0 ? "" : `${i + 1} of ${records.length}`}</span><button type="button" class="outline" data-rec="1">${i < 0 ? "Step through the records" : "Next record →"}</button></div>`;
    if (i < 0) {
      box.innerHTML = `<h2>Trace a record</h2><p class="lead">Select a dot, or search. You will see its source, where it went and why.</p>${step}`;
      return;
    }
    const r = records[i], s = r.signal && model.signals.find((x) => x.id === r.signal);
    box.innerHTML = `<p class="key ${s ? "in" : "out"}">${fate(r)}</p><h2>${esc(r.name)}</h2><dl><dt>record</dt><dd>${link(r.url || recordUrl(r.id), r.id)}</dd><dt>source</dt><dd>${esc(r.source)}</dd><dt>${r.atlas ? "dated" : "listed"}</dt><dd>${longDate(r.date)}</dd><dt>type</dt><dd>${esc(r.kind)}</dd></dl>${
      s
        ? `<p class="gap">Part of the signal <button type="button" class="bk il" data-signal="${s.id}">${esc(s.n)}</button>. ${esc(s.why)}.</p><p class="lead">${esc(s.lim)}</p>`
        : `<h3 class="sub">Why it is not a signal</h3><p>${esc(whyNot(r))}</p><p class="still">${esc(stillMatters(r))}</p>`
    }${step}`;
  }
  function pick(i, focus) {
    inspect(i);
    play(false);
    if (focus) box.focus({ preventScroll: true });
  }

  function search(q) {
    query = q;
    if (!records) return;
    const found = findRecords(records, q);
    hits = q.trim().length < 2 ? null : found;
    $("lm").innerHTML = !hits
      ? ""
      : `<p class="lead">${found.length ? `${found.length} of ${records.length} records match.` : "No record matches."}</p>${
          found.length
            ? `<ul class="rows recs">${found
                .slice(0, 6)
                .map((r) => `<li><button type="button" data-pick="${records.indexOf(r)}"><i class="d ${r.signal ? "" : "n"}"></i><strong>${esc(r.name)}</strong><time>${esc(r.id)}</time><small>${r.signal ? `Selected, part of ${esc(name(r.signal))}` : fate(r)}</small></button></li>`)
                .join("")}</ul>${found.length > 6 ? `<p class="lead">${found.length - 6} more are lit in the stream.</p>` : ""}`
            : ""
        }`;
    wake();
  }

  function near(e) {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, reach = e.pointerType === "mouse" ? 12 : 22;
    const node = nodes.map((n) => [Math.hypot(n.x - x, n.y - y) - n.r, n]).sort((a, c) => a[0] - c[0])[0];
    if (node && node[0] < 7) return { signal: node[1].id };
    let best = -1, d = reach;
    places.forEach((p, i) => {
      const k = Math.hypot(p[0] - x, p[1] - y);
      if (k < d) [d, best] = [k, i];
    });
    return best < 0 ? null : { record: best };
  }
  canvas.addEventListener("click", (e) => {
    const n = near(e);
    if (n?.signal) openSignal(n.signal);
    else if (n) pick(n.record);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const n = near(e);
    canvas.classList.toggle("hit", !!n);
    canvas.title = !n ? "" : n.signal ? name(n.signal) : records[n.record].name;
  });
  $("v-stream").addEventListener("click", (e) => {
    const x = e.target.closest("[data-rec],[data-pick],[data-signal]");
    if (!x) return;
    if (x.dataset.signal) openSignal(x.dataset.signal);
    else if (x.dataset.pick) pick(+x.dataset.pick, true);
    else {
      const by = +x.dataset.rec, n = records.length;
      pick(picked < 0 ? n - 1 : (picked + by + n) % n);
      box.querySelector(`[data-rec="${by}"]`).focus({ preventScroll: true });
    }
  });
  $("lp").addEventListener("click", () => play(!playing));
  document.addEventListener("visibilitychange", wake);
  new IntersectionObserver((e) => {
    seen = e.at(-1).isIntersecting;
    wake();
  }).observe(canvas);
  new ResizeObserver(wake).observe(canvas);

  return {
    /* shown when its tab is open. Under reduced motion it is a still picture, and the button is not offered. */
    show(on) {
      shown = on;
      $("lp").hidden = still();
      if (on) load();
      wake();
    },
    search,
    toggle: () => !still() && play(!playing),
  };
}

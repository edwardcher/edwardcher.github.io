/* Shows a report from pdf.js inside the page. It reads the finished file, byte for byte what is shared, and draws its pages.
   It knows only what that writer uses: text, rectangles, lines, curves and links. No plug-in, no library, no network. */
import { dec, wid } from "./pdf.js";

const KIDS = /\/Kids\[([^\]]*)\]/, REF = /(\d+) 0 R/g;
const refs = (t) => [...t.matchAll(REF)].map((m) => +m[1]);
const plain = (t) => t.slice(1, -1).replace(/\\([\\()])/g, "$1").replace(/[^]/g, dec);

/** The pages of the file: what to draw, and where its links are. */
export function readPdf(bytes) {
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const at = +raw.match(/startxref\n(\d+)/)[1], places = raw.slice(at).match(/\d{10} 00000 n/g).map((x) => +x.slice(0, 10));
  const object = (n) => raw.slice(places[n - 1], raw.indexOf("\nendobj", places[n - 1]));
  return refs(object(2).match(KIDS)[1]).map((n) => {
    const page = object(n), body = object(+page.match(/\/Contents (\d+)/)[1]);
    return {
      size: page.match(/\/MediaBox\[0 0 (\d+) (\d+)\]/).slice(1).map(Number),
      ops: body.slice(body.indexOf("stream\n") + 7, body.lastIndexOf("\nendstream")),
      links: refs(page.match(/\/Annots\[([^\]]*)\]/)[1]).map((k) => {
        const o = object(k);
        return { box: o.match(/\/Rect\[([^\]]*)\]/)[1].split(" ").map(Number), url: plain(o.match(/\/URI(\((?:\\.|[^\\)])*\))/)[1]) };
      }),
    };
  });
}

/** Draws one page on a canvas context. scale is the number of canvas pixels for one point. */
export function drawPage(g, { size: [w, h], ops }, scale) {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  const colour = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join(" ")})`, up = (a) => a.map((v, i) => (i % 2 ? h - v : v));
  let stack = [], font = 0, z = 10, x = 0, y = 0;
  g.beginPath();
  for (const [t] of ops.matchAll(/\((?:\\.|[^\\)])*\)|\/\w+|-?(?:\d+\.?\d*|\.\d+)|[A-Za-z]+/g)) {
    if (t[0] === "(" || t[0] === "/") stack.push(t);
    else if (!/[A-Za-z]/.test(t)) stack.push(+t);
    else {
      const a = stack;
      stack = [];
      if (t === "Tf") [font, z] = [a[0] === "/F2" ? 1 : 0, a[1]];
      else if (t === "Td") [x, y] = a;
      else if (t === "rg") g.fillStyle = colour(a);
      else if (t === "RG") g.strokeStyle = colour(a);
      else if (t === "w") g.lineWidth = a[0];
      else if (t === "re") g.rect(a[0], h - a[1] - a[3], a[2], a[3]);
      else if (t === "m") g.moveTo(...up(a));
      else if (t === "l") g.lineTo(...up(a));
      else if (t === "c") g.bezierCurveTo(...up(a));
      else if (t === "f") g.fill(), g.beginPath();
      else if (t === "S") g.stroke(), g.beginPath();
      else if (t === "Tj") {
        /* Where Helvetica is missing, the words keep the width that the file gives them. */
        const words = plain(a[0]);
        g.font = `${font ? "bold " : ""}${z}px Helvetica, Arial, "Liberation Sans", sans-serif`;
        const seen = g.measureText(words).width;
        g.save();
        g.translate(x, h - y);
        if (seen) g.scale(wid(words, font, z) / seen, 1);
        g.fillText(words, 0, 0);
        g.restore();
      }
    }
  }
}

/** The preview in the share sheet: one page at a time, as wide as the sheet, or larger. It falls back to the text. */
export function createPreview({ $ }) {
  const frame = $("pf"), stage = $("ps"), buttons = (k) => document.querySelectorAll(`#pd [data-${k}]`), canvas = document.createElement("canvas"), over = document.createElement("div");
  const ZOOMS = [1, 1.25, 1.5, 2, 3];
  let pages = [], at = 0, zoom = 0, mode = "pdf", broken = false, name = "", drawn = "";
  over.className = "pl";
  canvas.setAttribute("role", "img");
  stage.append(canvas, over);

  function draw() {
    if (mode !== "pdf" || broken || !pages.length || !frame.clientWidth) return;
    const p = pages[at], [w, h] = p.size, wide = Math.round((frame.clientWidth - 2 * parseFloat(getComputedStyle(frame).paddingLeft)) * ZOOMS[zoom]), dense = Math.min(3, window.devicePixelRatio || 1);
    /* A phone limits the size of a canvas. A page never asks for more than about 16 million pixels. */
    const scale = Math.min((wide * dense) / w, Math.sqrt(16e6 / (w * h)));
    stage.style.width = wide + "px";
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.setAttribute("aria-label", `${name}, page ${at + 1} of ${pages.length}. The same words are under Text.`);
    drawPage(canvas.getContext("2d"), p, scale);
    over.replaceChildren(...p.links.map(({ box: [l, b, r, t], url }) => {
      const a = document.createElement("a");
      Object.assign(a, { href: url, target: "_blank", rel: "noopener noreferrer" });
      a.setAttribute("aria-label", "Source: " + url);
      Object.assign(a.style, { left: (l / w) * 100 + "%", top: ((h - t) / h) * 100 + "%", width: ((r - l) / w) * 100 + "%", height: ((t - b) / h) * 100 + "%" });
      return a;
    }));
    $("pn").textContent = `${at + 1} of ${pages.length}`;
    for (const x of buttons("page")) x.disabled = !pages[at + +x.dataset.page];
    for (const x of buttons("zoom")) x.disabled = x.dataset.zoom === "0" ? zoom === 0 : !ZOOMS[zoom + +x.dataset.zoom];
    drawn = frame.clientWidth;
  }
  function as(to) {
    mode = broken ? "text" : to;
    frame.hidden = $("pg").hidden = $("pz").hidden = mode === "text";
    $("pv").hidden = mode !== "text";
    for (const x of buttons("pv")) x.setAttribute("aria-pressed", x.dataset.pv === mode), (x.disabled = broken && x.dataset.pv === "pdf");
    draw();
  }
  function turn(by) {
    if (!pages[at + by]) return;
    at += by;
    frame.scrollTop = 0;
    draw();
  }
  function size(by) {
    const to = by ? zoom + by : 0;
    if (!ZOOMS[to]) return;
    const x = (frame.scrollLeft + frame.clientWidth / 2) / frame.scrollWidth, y = frame.scrollTop / frame.scrollHeight;
    zoom = to;
    draw();
    frame.scrollLeft = x * frame.scrollWidth - frame.clientWidth / 2;
    frame.scrollTop = y * frame.scrollHeight;
  }
  /* A button that switches itself off would drop the keyboard. The focus goes to the page. */
  const held = (act) => (e) => {
    act(e.currentTarget);
    if (e.currentTarget.disabled) frame.focus({ preventScroll: true });
  };
  for (const x of buttons("pv")) x.addEventListener("click", () => as(x.dataset.pv));
  for (const x of buttons("page")) x.addEventListener("click", held((b) => turn(+b.dataset.page)));
  for (const x of buttons("zoom")) x.addEventListener("click", held((b) => size(+b.dataset.zoom)));
  frame.addEventListener("keydown", (e) => {
    if (e.target !== frame || e.metaKey || e.ctrlKey || e.altKey) return;
    const act = { PageDown: () => turn(1), PageUp: () => turn(-1), "+": () => size(1), "=": () => size(1), "-": () => size(-1), 0: () => size(0), ...(zoom ? {} : { ArrowRight: () => turn(1), ArrowLeft: () => turn(-1) }) }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  new ResizeObserver(() => frame.clientWidth !== drawn && draw()).observe(frame);
  return {
    as,
    start() { at = zoom = 0; as("pdf"); frame.scrollTop = $("pv").scrollTop = 0; },
    show(bytes, title) {
      name = title;
      try {
        pages = readPdf(bytes);
        if (!canvas.getContext("2d")) throw Error("no canvas");
        at = Math.min(at, pages.length - 1);
        broken = false;
        draw();
      } catch (e) {
        broken = true;
        as("text");
        $("ss").textContent = "This browser cannot show the PDF here, so the text is shown. Share PDF still works.";
      }
    },
  };
}

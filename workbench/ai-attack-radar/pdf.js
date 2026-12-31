/* A small PDF writer: Helvetica, A4, white paper so it prints. No page access and no library.
   The report has one look, that of the Boardroom, whatever the page looks like. pdfview.js draws the finished file as its preview. */
import { AREAS, RINGS, TURN, radius } from "./layout.js";

const FW = [
    [
      278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584,
      584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
      667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556,
      500, 722, 500, 500, 500, 334, 260, 334, 584,
    ],
    [
      278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584,
      584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667,
      611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556,
      778, 556, 556, 500, 389, 280, 389, 584,
    ],
  ],
  HI = { "’": 146, "‘": 145, "“": 147, "”": 148, "–": 150, "—": 151, "•": 149, "…": 133, "€": 128, "™": 153 };
/** The character for a byte, for whoever reads the file again. */
export const dec = (c) => Object.keys(HI).find((k) => HI[k] === c.charCodeAt(0)) || c;
/** The byte for a character, or an empty string when Helvetica cannot print it. */
export const enc = (c) => {
    const n = c.charCodeAt(0);
    return c.length > 1 ? "" : HI[c] ? String.fromCharCode(HI[c]) : (n > 31 && n < 127) || (n > 159 && n < 256) ? c : "";
  },
  wid = (t, f, z) => ([...t].reduce((a, c) => a + (FW[f][c.charCodeAt(0) - 32] ?? (c === "™" ? 1000 : 556)), 0) * z) / 1000;
/** brief from brief.js, a note, and every signal so the small radar can be drawn. Returns the bytes of the file. */
export function writePdf(b, note, S) {
  const by = (i) => S.find((s) => s.id === i);
  const X = 48,
    R = 547,
    pages = [];
  let P, y;
  const col = (c) =>
      c
        .match(/\w\w/g)
        .map((v) => (parseInt(v, 16) / 255).toFixed(3))
        .join(" "),
    str = (t) =>
      "(" +
      [...t]
        .map(enc)
        .join("")
        .replace(/[\\()]/g, "\\$&") +
      ")";
  const tx = (x, yy, t, z, f, c) => P.o.push(`BT /F${f + 1} ${z} Tf ${col(c)} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td ${str(t)} Tj ET`),
    rc = (x, yy, w, h, c) => P.o.push(`${col(c)} rg ${x} ${yy} ${w} ${h} re f`),
    ci = (x, yy, r, c, s) => {
      const k = r * 0.5523,
        p = (...a) => a.map((v) => v.toFixed(2)).join(" ");
      P.o.push(
        `${s ? col(c) + " RG .8 w" : col(c) + " rg"} ${p(x + r, yy)} m ${p(x + r, yy + k, x + k, yy + r, x, yy + r)} c ${p(x - k, yy + r, x - r, yy + k, x - r, yy)} c ${p(x - r, yy - k, x - k, yy - r, x, yy - r)} c ${p(x + k, yy - r, x + r, yy - k, x + r, yy)} c ${s ? "S" : "f"}`,
      );
    };
  /* White paper, a forest-green header, jade surfaces for what to read first. Dark red says urgent and amber says uncertain, and nothing else has a colour. */
  const HEAD = "12392b", INK = "1f2f27", KICK = "2f6b50", SOFT = "52645a", FINE = "d9e2dc", RULE = "a9bdb0", JADE = "ecf5f0", GLOW = "8fdcb8", RED = "8f2418", AMBER = "7d4e00", SAND = "fcf4e2", LINK = "0b5c45", FOOT = 58, PAPER = "ffffff";
  const TONE = { urgent: [RED, "fbefed"], uncertain: [AMBER, SAND], calm: [KICK, JADE] };
  const line = (yy, c, w = 0.7) => P.o.push(`${col(c)} RG ${w} w ${X} ${yy.toFixed(1)} m ${R} ${yy.toFixed(1)} l S`);
  /* The first page has the full header. The others have a slim one. */
  const page = () => {
    P = { o: [], a: [] };
    pages.push(P);
    if (pages.length === 1) return;
    rc(0, 806, 595, 36, HEAD);
    tx(X, 819, "Edwardcher™", 10, 1, PAPER);
    const t = wrap(b.title, 0, 8.5, 330)[0];
    tx(R - wid(t, 0, 8.5), 819.5, t, 8.5, 0, "cfe6da");
    y = 790;
  };
  const wrap = (t, f, z, w) =>
    t.split("\n").flatMap((q) => {
      const out = [];
      let l = "";
      for (let v of q.split(" ")) {
        while (wid(v, f, z) > w) {
          let i = v.length;
          while (wid(v.slice(0, i), f, z) > w) i--;
          if (l) {
            out.push(l);
            l = "";
          }
          out.push(v.slice(0, i));
          v = v.slice(i);
        }
        const n = l ? l + " " + v : v;
        if (wid(n, f, z) > w) {
          out.push(l);
          l = v;
        } else l = n;
      }
      out.push(l);
      return out;
    });
  const para = (t, z, f, c, w = R - X, lead = 1.4, x = X) => {
    const L = wrap(t, f, z, w);
    for (const l of L) {
      if (y - z < FOOT) page();
      y -= z * lead;
      tx(x, y, l, z, f, c);
    }
    return L.length;
  };
  const heading = (t, more = 40) => {
    if (y - more < FOOT) page();
    y -= 9;
    para(t, 11.5, 1, HEAD, R - X, 1.25);
    y -= 4;
  };
  /* What to read first, and what is not certain, stand on a surface of their own. */
  const box = (h, t, [bar, ground], z = 10.2) => {
    const L = wrap(t, 0, z, R - X - 30), H = 14, tall = 25 + L.length * H + 8;
    if (tall > 640) return heading(h), para(t, z, 0, INK, R - X, 1.34);
    if (y - tall - 8 < FOOT) page();
    y -= 8;
    rc(X, y - tall, R - X, tall, ground);
    rc(X, y - tall, 3, tall, bar);
    tx(X + 16, y - 17, h, 11, 1, bar);
    L.forEach((l, i) => tx(X + 16, y - 32 - i * H, l, z, 0, INK));
    y -= tall;
  };
  /* A table that keeps each row on one page. */
  const grid = ({ head, share, rows, wide }) => {
    const Z = 9.2, H = 12.4, at = share.map((_, i) => X + (R - X) * share.slice(0, i).reduce((a, b) => a + b, 0)), w = share.map((v) => (R - X) * v - 16);
    const LEVEL = { "Act now": RED, "Verify now": RED, "Check next": AMBER, Monitor: KICK };
    const top = () => { y -= 22; rc(X, y - 1, R - X, 19, HEAD); head.forEach((t, i) => tx(at[i] + 8, y + 5.5, t, 8.8, 1, PAPER)); y -= 1; };
    /* A finding has its whole name in the band, and its priority at the end of it. */
    const named = () => {
      const L = wrap(head[0], 1, 10, R - X - 100), tall = L.length * 13 + 10, tag = head[1];
      y -= 3;
      rc(X, y - tall, R - X, tall, HEAD);
      L.forEach((l, i) => tx(X + 8, y - 15 - i * 13, l, 10, 1, PAPER));
      if (tag) { const w = wid(tag, 1, 8.4) + 14; rc(R - w - 6, y - 18.5, w, 14, LEVEL[tag] === KICK ? KICK : LEVEL[tag]); tx(R - w + 1, y - 14.5, tag, 8.4, 1, PAPER); }
      y -= tall;
    };
    if (wide) { if (y - 110 < FOOT) page(); named(); } else top();
    for (const r of rows) {
      const cells = r.map((t, i) => wrap(t, i && !LEVEL[t] ? 0 : 1, Z, w[i])), h = Math.max(...cells.map((c) => c.length)) * H + 9;
      if (y - h < FOOT) { page(); if (wide) named(); else top(); }
      cells.forEach((c, i) => c.forEach((l, k) => tx(at[i] + 8, y - 12.5 - k * H, l, Z, i && !LEVEL[r[i]] ? 0 : 1, LEVEL[r[i]] || (i ? INK : HEAD))));
      y -= h;
      line(y, FINE, 0.5);
    }
    y -= 3;
  };
  page();
  /* the header: whose report it is, what it is about, and where the threat sits */
  const small = b.ids.length > 0, W = small ? 372 : R - X, title = wrap(b.title, 1, 24, W), tall = Math.max(small ? 128 : 0, 78 + title.length * 27);
  rc(0, 842 - tall, 595, tall, HEAD);
  rc(0, 842 - tall - 3, 595, 3, KICK);
  tx(X, 812, "Edwardcher™", 12, 1, PAPER);
  tx(X, 787, `AI ATTACK RADAR / ${b.audience.toUpperCase()} BRIEF`, 8, 1, GLOW);
  title.forEach((l, i) => tx(X, 761 - i * 27, l, 24, 1, PAPER));
  const motto = "BOARDROOM TO TERMINAL";
  if (!small) tx(R - wid(motto, 0, 7.5), 812.5, motto, 7.5, 0, "cfe6da");
  if (small) {
    const cx = 499,
      cy = 842 - tall / 2 + 5,
      q = 46,
      at = (i) => {
        const s = by(i),
          j = AREAS.groups.findIndex((v) => v[0] === s.st),
          w = TURN / 4,
          n = S.filter((v) => v.st === s.st).indexOf(s),
          a = j * w + w * [0.5, 0.76, 0.24, 0.62, 0.38][n % 5],
          r = radius(s.age) * q;
        return [cx + Math.sin(a) * r, cy + Math.cos(a) * r];
      };
    ci(cx, cy, q, "0b2a1f");
    RINGS.forEach((r) => ci(cx, cy, q * r, "3f7a60", 1));
    S.forEach((s) => {
      if (!b.ids.includes(s.id)) ci(...at(s.id), 1.8, "6f9c87");
    });
    b.ids.forEach((i) => ci(...at(i), 4, by(i).real ? "f0a095" : GLOW));
    ci(cx, cy, 8, GLOW);
    tx(cx - wid("Us", 1, 6.5) / 2, cy - 2.3, "Us", 6.5, 1, HEAD);
    const t = "Nearer the centre is newer";
    tx(cx - wid(t, 0, 7) / 2, cy - q - 9, t, 7, 0, "cfe6da");
  }
  y = 842 - tall - 14;
  const tone = TONE[b.tone] || TONE.calm;
  para(b.kind, 12, 1, tone[0], R - X, 1.25);
  if (b.figure) {
    y -= 6;
    const z = wid(b.figure[0], 1, 26) > 170 ? 18 : 26;
    y -= z;
    tx(X, y, b.figure[0], z, 1, tone[0]);
    const x = X + wid(b.figure[0], 1, z) + 10,
      L = wrap(b.figure[1], 0, 10.5, Math.max(90, 430 - x));
    L.forEach((l, i) => tx(x, y + (L.length - 1 - i) * 13, l, 10.5, 0, INK));
  }
  y -= 4;
  for (const [h, t] of b.scope) {
    const w = 82, L = wrap(t, 0, 8.8, R - X - w);
    if (y - L.length * 12 < FOOT) page();
    tx(X, y - 11, h, 8.8, 1, KICK);
    L.forEach((l) => tx(X + w, (y -= 12) + 1, l, 8.8, 0, SOFT));
  }
  if (note) {
    const L = wrap([...note].map((c) => (c === "\n" ? c : enc(c) && c)).join(""), 0, 10.5, R - X - 24),
      h = L.length * 14 + 14;
    y -= 6;
    line(y, FINE);
    line(y - h, FINE);
    L.forEach((l, i) => tx(X, y - 16 - i * 14, l, 10.5, 0, INK));
    y -= h;
  }
  const section = ([h, t, , rows, mood]) => {
    if (rows) {
      if (y - 90 < FOOT) page();
      if (rows.wide || rows.head[0] === h) y -= 7;
      else heading(h, 90);
      return grid(rows);
    }
    if (mood) return box(h, t, TONE[mood]);
    heading(h, 24 + Math.min(4, wrap(t, 0, 10.2, R - X).length) * 14);
    para(t, 10.2, 0, INK, R - X, 1.34);
  };
  b.sections.forEach(section);
  if (b.appendix.length) {
    if (y < 330) page();
    else y -= 16;
    para("Findings in detail", 16, 1, HEAD);
    b.appendix.forEach(section);
  }
  heading("Sources");
  /* The name is the link. The address stays readable, for paper. */
  b.links.forEach(([l, u, use], i) => {
    const Z = 9, n = `[${i + 1}]`, name = wrap(l, 1, Z, R - X - 24), last = name.at(-1), x = X + 24, end = x + wid(last, 1, Z) + 8,
      address = wid(u, 0, 7.8) <= R - end ? [] : wrap(u, 0, 7.8, R - x), high = (name.length + address.length) * 12.4 + 2;
    if (y - high < FOOT) page();
    const from = y;
    tx(X, y - 10, n, Z, 0, SOFT);
    name.forEach((t) => { y -= 12.4; tx(x, y + 2.4, t, Z, 1, LINK); P.o.push(`${col(LINK)} RG .5 w ${x} ${(y + 0.8).toFixed(1)} m ${(x + wid(t, 1, Z)).toFixed(1)} ${(y + 0.8).toFixed(1)} l S`); });
    if (address.length) address.forEach((t) => { y -= 12.4; tx(x, y + 2.8, t, 7.8, 0, SOFT); });
    else tx(end, y + 2.6, u, 7.8, 0, SOFT);
    y -= 2;
    P.a.push([X, y, R, from, u]);
  });
  if (!b.links.length) para("No match, so no source is listed. The signals and their sources are on the Radar.", 9, 0, SOFT);
  /* Basis and limits stay together, so that a printed page can be judged by itself. */
  const facts = b.basis.map(([h, t]) => [h, wrap(t, 0, 8.6, R - X - 92)]), deep = 30 + facts.reduce((n, f) => n + f[1].length * 11.6 + 3, 0);
  heading("Assessment basis", deep);
  for (const [h, L] of facts) {
    tx(X, y - 11, h, 8.6, 1, KICK);
    L.forEach((l) => tx(X + 92, (y -= 11.6) + 0.6, l, 8.6, 0, INK));
    y -= 3;
  }
  box("Limits", b.limits, TONE.uncertain, 9.4);
  pages.forEach((p, i) => {
    P = p;
    line(46, FINE);
    tx(X, 34, `Intelligence snapshot of ${b.taken}. ${b.isPlan ? "Self-assessment, not a scan. " : ""} edwardcher.online/workbench/ai-attack-radar`, 7.6, 0, SOFT);
    if (pages.length > 1) {
      const t = `${i + 1} of ${pages.length}`;
      tx(R - wid(t, 0, 7.6), 34, t, 7.6, 0, SOFT);
    }
  });
  const ob = [],
    n = pages.length;
  ob[1] = "<</Type/Catalog/Pages 2 0 R/Lang(en)/ViewerPreferences<</DisplayDocTitle true>>>>";
  ob[3] = "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>";
  ob[4] = ob[3].replace("Helvetica", "Helvetica-Bold");
  ob[5] = `<</Title${str(b.file)}/Creator(AI Attack Radar)>>`;
  let k = 6;
  const kids = [];
  for (const p of pages) {
    const an = p.a.map(([a, c, d, e, u]) => {
      ob[k] = `<</Type/Annot/Subtype/Link/Rect[${[a, c, d, e].map((v) => v.toFixed(1)).join(" ")}]/Border[0 0 0]/A<</S/URI/URI${str(u)}>>>>`;
      return k++;
    });
    const st = p.o.join("\n");
    ob[k] = `<</Length ${st.length}>>\nstream\n${st}\nendstream`;
    const s = k++;
    ob[k] =
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${s} 0 R/Annots[${an.map((v) => v + " 0 R").join(" ")}]>>`;
    kids.push(k++);
  }
  ob[2] = `<</Type/Pages/Count ${n}/Kids[${kids.map((v) => v + " 0 R").join(" ")}]>>`;
  let o = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const xs = [];
  for (let i = 1; i < k; i++) {
    xs[i] = o.length;
    o += `${i} 0 obj\n${ob[i]}\nendobj\n`;
  }
  const x = o.length;
  o +=
    `xref\n0 ${k}\n0000000000 65535 f \n` +
    xs
      .slice(1)
      .map((v) => String(v).padStart(10, "0") + " 00000 n \n")
      .join("") +
    `trailer\n<</Size ${k}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Uint8Array.from(o, (c) => c.charCodeAt(0));
}

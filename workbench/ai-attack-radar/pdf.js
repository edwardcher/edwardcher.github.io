/* A small PDF writer: Helvetica, A4, white paper so it prints. No page access and no library. */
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
  const page = () => {
    P = { o: [], a: [] };
    pages.push(P);
    rc(0, 794, 595, 48, "07100d");
    tx(X, 813, ">", 13, 1, "19e39a");
    tx(X + 13, 813, "Edwardcher™", 13, 1, "edf7f2");
    const t = "AI Attack Radar";
    tx(R - wid(t, 1, 11), 813, t, 11, 1, "86ecbf");
    y = 758;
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
  const para = (t, z, f, c, w = R - X, lead = 1.42) => {
    const L = wrap(t, f, z, w);
    for (const l of L) {
      if (y - z < 64) page();
      y -= z * lead;
      tx(X, y, l, z, f, c);
    }
    return L.length;
  };
  page();
  /* small radar: where this sits */
  {
    const cx = 492,
      cy = 704,
      q = 54,
      at = (i) => {
        const s = by(i),
          j = AREAS.groups.findIndex((v) => v[0] === s.st),
          w = TURN / 4,
          n = S.filter((v) => v.st === s.st).indexOf(s),
          a = j * w + w * [0.5, 0.76, 0.24, 0.62, 0.38][n % 5],
          r = radius(s.age) * q;
        return [cx + Math.sin(a) * r, cy + Math.cos(a) * r];
      };
    ci(cx, cy, q, "eef4f0");
    RINGS.forEach((r) => ci(cx, cy, q * r, "b5c8be", 1));
    S.forEach((s) => {
      if (!b.ids.includes(s.id)) ci(...at(s.id), 2.2, "aebdb5");
    });
    b.ids.forEach((i) => ci(...at(i), 5, by(i).real ? "e0503f" : "0a8a5c"));
    ci(cx, cy, 9, "0b2a20");
    tx(cx - wid("Us", 1, 7) / 2, cy - 2.5, "Us", 7, 1, "ffffff");
    const t = "Nearer the centre is newer";
    tx(cx - wid(t, 0, 7.5) / 2, cy - q - 12, t, 7.5, 0, "56665e");
  }
  y = 744;
  para(b.title, 25, 1, "0c1512", 360, 1.16);
  y -= 4;
  para(b.kind, 12, 1, b.ids.every((i) => !by(i).real) ? "0a7a52" : "b93a2b", 360);
  if (b.figure) {
    y -= 8;
    const z = wid(b.figure[0], 1, 30) > 190 ? 20 : 30;
    y -= z;
    tx(X, y, b.figure[0], z, 1, "b93a2b");
    const x = X + wid(b.figure[0], 1, z) + 10,
      L = wrap(b.figure[1], 0, 11.5, Math.max(90, 424 - x));
    L.forEach((l, i) => tx(x, y + (L.length - 1 - i) * 14, l, 11.5, 0, "3c4a43"));
    y -= 2;
  }
  y = Math.min(y - 6, 628);
  if (note) {
    const L = wrap([...note].map((c) => (c === "\n" ? c : enc(c) && c)).join(""), 0, 11.5, R - X - 24),
      h = L.length * 16 + 18;
    rc(X, y - h, R - X, h, "e6f5ee");
    L.forEach((l, i) => tx(X + 12, y - 20 - i * 16, l, 11.5, 0, "0c1512"));
    y -= h + 6;
  }
  for (const [h, t] of b.sections) {
    if (y < 64 + 16 + wrap(t, 0, 11.5, R - X).length * 16.4 && y < 400) page();
    y -= 12;
    para(h, 12.5, 1, "0a7a52");
    y -= 1;
    para(t, 11.5, 0, "16201b");
  }
  y -= 12;
  if (y < 120) page();
  para("Sources", 12.5, 1, "0a7a52");
  y -= 2;
  for (const [l, u] of b.links) {
    const full = l.startsWith("CVE") || l.startsWith("AML") ? u : l + ": " + u,
      top = y,
      n = para(full, 9.5, 0, "1b5e8c");
    if (top >= y) P.a.push([X, y - 3, R, y + n * 13.5, u]);
  }
  y -= 12;
  if (y < 110) page();
  para("Limits", 12.5, 1, "0a7a52");
  y -= 2;
  para(b.limits, 9.5, 0, "16201b");
  pages.forEach((p, i) => {
    P = p;
    tx(X, 40, `From public records, as of ${b.taken}. General guidance${b.isPlan ? ", based on a self-check, not a scan" : ""}.`, 8.5, 0, "56665e");
    if (pages.length > 1) {
      const t = `${i + 1} of ${pages.length}`;
      tx(R - wid(t, 0, 8.5), 40, t, 8.5, 0, "56665e");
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

/* The Bonsai tree. Pure geometry from landscape.json, drawn with native WebGL2.

   One skeleton serves every state. A state only changes how far each part has grown,
   so any two states can be blended and it is always the same tree.
   No library, no network and no random input: the same data draws the same tree. */

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* A smooth curve through points [x, y, z, radius], sampled at u in 0..1. */
function curve(points) {
  return u => {
    const f = clamp(u) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), t = f - i;
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
    return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  };
}

/* ---- The composition. Everything artistic about the silhouette is here. ---- */
const TRUNK = [[.17, -.20, .02, .275], [.09, .12, .03, .232], [-.13, .42, .07, .196], [-.25, .76, .05, .172], [-.05, 1.10, -.03, .148], [.20, 1.38, -.05, .122], [.21, 1.70, .01, .094], [-.01, 1.98, .05, .068], [-.05, 2.24, .02, .046], [.05, 2.46, 0, .026]];
/* from: height on the trunk. bend, tip: the limb. pads: [x, y, z, size] around the tip, oldest first. */
const LIMBS = [
  { from: .27, r: .080, bend: [-.72, .86, .20], tip: [-1.30, .93, .10], pads: [[-.02, .06, .05, 1], [.36, .10, .22, .82], [-.36, -.01, .12, .74], [.10, .20, -.20, .84], [-.17, .03, .37, .68], [-.55, -.08, -.10, .56], [.48, .02, -.22, .62], [.20, -.04, .47, .50], [.62, .10, .02, .60], [-.12, .27, -.02, .58], [.90, .20, -.30, .62], [.30, .30, -.16, .56]] },
  { from: .56, r: .068, bend: [.62, 1.60, -.10], tip: [1.04, 1.62, -.12], pads: [[-.02, .06, 0, .92], [-.30, .13, .15, .72], [.30, -.01, .06, .74], [.05, .19, -.18, .72], [.13, .01, .29, .60], [.50, -.07, -.08, .50], [-.26, .06, -.24, .54], [-.10, -.03, .38, .44], [-.52, .10, -.02, .56], [.10, .26, .04, .54], [-.74, -.02, -.30, .56], [-.34, .28, -.20, .50]] },
  { from: .69, r: .050, bend: [-.45, 1.90, .10], tip: [-.88, 1.86, .06], pads: [[0, .06, 0, .74], [.24, .11, .13, .60], [-.25, -.01, .04, .60], [.03, .16, -.16, .56], [-.08, -.01, .25, .50], [-.43, -.06, -.06, .42], [.28, .04, -.16, .44], [.13, -.02, .33, .38], [.44, .10, .02, .46], [-.04, .22, .04, .44], [.50, .22, -.26, .46], [.20, .26, -.14, .42]] },
  { from: .37, r: .074, bend: [.60, .84, .26], tip: [1.22, .64, .20], pads: [[-.02, .06, .02, .94], [-.32, .13, .14, .76], [.33, -.03, .08, .74], [.06, .16, -.22, .74], [.14, .00, .30, .64], [.56, -.12, -.03, .52], [-.24, .07, -.27, .56], [-.14, -.02, .40, .46], [-.58, .15, .02, .58], [.04, .27, .02, .56], [-.88, .32, -.30, .60], [-.40, .32, -.16, .54]] },
  { from: .94, r: .040, bend: [.02, 2.44, .02], tip: [.05, 2.60, 0], pads: [[0, .05, .02, .84], [-.27, -.07, .09, .64], [.27, -.06, .06, .66], [.02, .16, -.10, .62], [.05, -.09, .27, .56], [-.42, -.20, -.06, .46], [.43, -.19, -.08, .48], [0, .25, .05, .42], [-.16, .19, .08, .52], [.20, .17, -.02, .50], [-.12, -.20, -.26, .56], [.20, -.18, -.24, .54]] },
  { from: .77, r: .046, bend: [.44, 2.10, .16], tip: [.80, 2.13, .20], pads: [[-.02, .05, 0, .72], [-.24, .09, .10, .54], [.24, -.01, .05, .56], [.03, .15, -.15, .52], [.08, -.01, .24, .46], [.40, -.06, -.06, .38], [-.22, .05, -.18, .40], [-.08, -.03, .31, .34], [-.42, .06, -.02, .44], [.06, .22, .03, .42], [-.52, .08, -.24, .48], [-.18, .24, -.12, .42]] },
];
const PADS = 12;
const SPARE = { from: .5, r: .05, bend: [-.4, 1.3, -.4], tip: [-.7, 1.35, -.7], pads: LIMBS[2].pads };  // a seventh branch still has somewhere to grow
/* How far a pad has opened at a given maturity. Older pads open first. */
const opened = (k, m) => m <= 0 ? 0 : step(-.10 + k * .062, .30 + k * .062, m) * mix(.76, 1.08, m);

/* The whole tree in one state: { shape: {branch: maturity}, present: Set(ids), directions: 0..1 } */
export function skeleton(order, state) {
  const grown = order.map(id => state.shape[id] ?? 0);
  const age = grown.reduce((a, b) => a + b, 0) / order.length;
  const trunkPoints = TRUNK.map(([x, y, z, r], i) => [x, y, z, r * mix(.70, 1.12, age) * (i < 2 ? mix(1.12, 1, age) : 1)]);
  const trunk = curve(trunkPoints);
  const limbs = order.map((id, b) => {
    const L = LIMBS[b] ?? SPARE, m = grown[b], base = trunk(L.from), reach = mix(.42, 1.04, step(0, .95, m));
    const bend = lerp3(base, L.bend, reach), tip = lerp3(base, L.tip, reach), r = L.r * mix(.36, 1.12, m);
    const middle = lerp3(base, bend, .5);
    const inside = lerp3(base, trunk(L.from - .02), .5);
    const w = .05 * reach, kink = lerp3(bend, tip, .55);
    const line = curve([[...inside, r * 1.75], [middle[0], middle[1] + w * 1.1, middle[2] + w * .7, r * 1.06], [bend[0], bend[1] - w * .7, bend[2], r * .80], [kink[0], kink[1] + w * .9, kink[2] - w, r * .50], [...tip, r * .20]]);
    const pads = L.pads.map(([x, y, z, size], k) => {
      const open = opened(k, m), s = open * size, spread = mix(.62, 1.04, m);
      const joint = clamp(.96 - Math.hypot(x, z) * .55 - k * .02, .42, .97);
      return { at: lerp3(line(joint).slice(0, 3), add(tip, [x * spread, y * spread + .04, z * spread]), step(0, .22, s)), s, open, joint };
    });
    return { m, line, pads, tip };
  });
  return { trunk, limbs, age };
}

/* ---- Marks: the leaves, fruit and buds that stand for something. ---- */
export function placeMarks(data) {
  const order = data.branches.map(b => b.id), marks = [], used = {};
  const first = [...data.snapshots, { id: "9999", shape: data.intended }];
  const place = (item, kind, shape) => {
    const b = order.indexOf(item.branch), m = shape[item.branch] ?? 0, key = item.branch + (kind === "fruit");
    const load = used[key] ??= Array(PADS).fill(0);
    let k = 0;
    for (let i = 1; i < PADS; i++) if (opened(i, m) > .46 && (load[i] + 1) / (LIMBS[b] ?? SPARE).pads[i][3] < (load[k] + 1) / (LIMBS[b] ?? SPARE).pads[k][3]) k = i;
    const n = load[k]++;
    marks.push({ ...item, kind, b, k, n, index: marks.length });
  };
  for (const e of [...data.entries].sort((x, y) => x.since < y.since ? -1 : x.since > y.since ? 1 : 0)) {
    const state = first.find(s => s.id >= e.since);
    place(e, e.kind === "publication" ? "leaf" : "fruit", state.shape);
  }
  // A bud grows from wood that is already there today.
  for (const d of data.directions) place(d, d.stage === "cultivating" ? "tended" : "bud", data.snapshots.at(-1).shape);
  return marks;
}
function markPosition(tree, mark) {
  const limb = tree.limbs[mark.b], pad = limb.pads[mark.k], s = Math.max(pad.s, .0001);
  const a = mark.k * 1.9 + mark.n * 2.39996 + mark.b;
  if (mark.kind === "fruit") return add(pad.at, [Math.sin(mark.k * 2.3 + mark.n * 1.7 + mark.b) * .13 * s, -.13 * s - .05 - (mark.k % 3) * .018, .17 * s + (mark.n % 2) * .05 * s]);
  if (mark.kind === "bud" || mark.kind === "tended") return add(pad.at, [Math.cos(a) * .15 * s, .215 * s + .025, Math.sin(a) * .10 * s + .06 * s]);
  const r = .13 + .055 * ((mark.n * 7 + mark.k) % 3);
  return add(pad.at, [Math.cos(a) * r * s * 1.25, .20 * s * Math.sqrt(1 - Math.min(.8, r * r * 7)) + .03, Math.abs(Math.sin(a)) * r * s + .07 * s]);
}

/* ---- Meshes ---- */
const LUMP = random(77), WAVES = Array.from({ length: 8 }, () => [1 + Math.floor(LUMP() * 5), 2 + LUMP() * 9, LUMP() * TAU, LUMP()]);
function lumps(theta, s) { let v = 0; for (const [n, f, p, w] of WAVES) v += Math.sin(theta * n + s * f + p) * w; return v / 4; }

/* A tube along a line, in a fixed topology. Returns positions, bark coordinates and indices. */
function tube(out, line, rings, sides, length, { flare = 0, rough = .10, seed = 0, end = 1, material = 0 } = {}) {
  const start = out.position.length / 3;
  let normal = [0, 0, 1];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings * end, p = line(u), q = line(Math.min(1, u + .004)), o = line(Math.max(0, u - .004));
    const t = unit(sub(q, o)); normal = unit(sub(normal, [t[0] * dot(normal, t), t[1] * dot(normal, t), t[2] * dot(normal, t)])); const side = cross(t, normal);
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * TAU, c = Math.cos(a), n = Math.sin(a), s = u * length;
      const roots = flare ? 1 + Math.exp(-Math.max(0, p[1]) * 7.5) * flare * (.60 + .40 * Math.cos(a * 5 + .7)) : 1;
      const r = Math.max(.0005, p[3]) * roots * (1 + rough * lumps(a, s * 1.4 + seed)) * (i === rings && end === 1 ? .2 : 1);
      out.position.push(p[0] + (normal[0] * c + side[0] * n) * r, p[1] + (normal[1] * c + side[1] * n) * r, p[2] + (normal[2] * c + side[2] * n) * r);
      if (out.bark) { out.bark.push(c, n, s + seed, material); }
    }
  }
  if (out.index) for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = start + i * (sides + 1) + j, b = a + sides + 1; out.index.push(a, a + 1, b, a + 1, b + 1, b); }
}
const ROOTS = [[2.9, .60, .080], [3.75, .46, .062], [.25, .66, .086], [5.5, .52, .070], [1.02, .56, .064], [4.6, .50, .066], [2.15, .50, .056]];

function wood(tree, full) {
  const out = full ? { position: [], bark: [], index: [] } : { position: [] };
  tube(out, tree.trunk, 84, 30, 3.0, { flare: .46, rough: .15 });
  ROOTS.forEach(([a, length, r], i) => {
    const base = tree.trunk(.075), c = Math.cos(a), s = Math.sin(a), k = mix(.92, 1.06, tree.age);
    tube(out, curve([[base[0] + c * .06, .20, base[2] + s * .05, r * .9 * k], [base[0] + c * .22, .10, base[2] + s * .16, r * k], [base[0] + c * length * .62, .035, base[2] + s * length * .46, r * .72 * k], [base[0] + c * length + s * .06, -.02, base[2] + s * length * .72, r * .4 * k], [base[0] + c * (length + .12), -.09, base[2] + s * (length * .72 + .08), r * .2 * k]]), 14, 10, .8, { rough: .16, seed: i * 3 + 1 });
  });
  tree.limbs.forEach((limb, b) => {
    tube(out, limb.line, 30, 14, 1.5, { rough: .12, seed: 20 + b * 5 });
    limb.pads.forEach((pad, k) => {
      const from = limb.line(pad.joint), to = add(pad.at, [0, -.05 * pad.s, 0]), r = pad.s < .01 ? .0005 : mix(.006, .021, clamp(pad.s)) * mix(.8, 1.15, limb.m);
      const middle = add(lerp3(from, to, .55), [0, -.035 * pad.s, 0]);
      tube(out, curve([[from[0], from[1], from[2], r * 1.25], [...middle, r], [...to, r * .55]]), 7, 7, .5, { rough: .10, seed: 60 + b * 9 + k });
      for (let f = 0; f < 3; f++) {  // fine ramification, seen through the gaps from below
        const a = f * 2.1 + k + b, end = add(pad.at, [Math.cos(a) * .22 * pad.s, .02 * pad.s, Math.sin(a) * .19 * pad.s]);
        tube(out, curve([[...middle, r * .7], [...lerp3(middle, end, .55), r * .5], [...end, r * .2]]), 4, 5, .3, { rough: 0, seed: 90 + f });
      }
    });
  });
  return out;
}

/* Rounded shallow tray, moss mound and feet. They never change. */
function vessel() {
  const out = { position: [], bark: [], index: [] }, CX = .13;
  const around = (a, e) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e]; };
  const lathe = (profile, X, Z, material, e = .52, sides = 96, lift = null, flip = false) => {
    const start = out.position.length / 3;
    profile.forEach(([r, y], i) => { for (let j = 0; j <= sides; j++) { const [c, s] = around(j / sides * TAU, mix(1, e, Math.min(1, r * 1.4))); const x = c * r * X, z = s * r * Z; out.position.push(CX + x, lift ? lift(x, z, r) : y, z); out.bark.push(c * r, s * r, i / profile.length, material); } });
    for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < sides; j++) { const a = start + i * (sides + 1) + j, b = a + sides + 1; flip ? out.index.push(a, a + 1, b, a + 1, b + 1, b) : out.index.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  lathe([[0, -.27], [.80, -.27], [.845, -.262], [.868, -.24], [.885, -.19], [.905, -.12], [.925, -.075], [.932, -.066], [.985, -.060], [.998, -.052], [1.002, -.03], [.998, -.008], [.985, 0], [.955, .001], [.944, -.008], [.94, -.07]], 1.06, .60, 1);
  const mound = (x, z, r) => { const d = ((x + .06) / .62) ** 2 + (z / .42) ** 2; return -.045 + .10 * Math.exp(-d * 1.15) * (1 - r ** 6) + .010 * Math.sin(x * 9 + 1) * Math.cos(z * 11) * (1 - r ** 4); };
  lathe(Array.from({ length: 22 }, (_, i) => [i / 21 * .945, 0]), 1.06, .60, 2, .52, 96, mound, true);
  for (const [x, z] of [[-.66, .34], [.66, .34], [-.66, -.34], [.66, -.34]]) {
    const start = out.position.length / 3, sides = 20, rows = [[1, -.262], [1.0, -.285], [.94, -.318], [.82, -.328], [0, -.328]];
    rows.forEach(([r, y]) => { for (let j = 0; j <= sides; j++) { const [c, s] = around(j / sides * TAU, .6); out.position.push(CX + x + c * r * .125, y, z + s * r * .075); out.bark.push(c, s, 0, 1); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sides; j++) { const a = start + i * (sides + 1) + j, b = a + sides + 1; out.index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  out.mound = (x, z) => mound(x - CX, z, clamp(Math.hypot((x - CX) / 1.0, z / .57)));
  return out;
}
export const FLOOR = -.328;

/* Vertex normals for an indexed mesh, welded where a ring closes on itself. */
function normals(position, index) {
  const n = new Float32Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  const seen = new Map();
  for (let i = 0; i < position.length; i += 3) {
    const key = `${Math.round(position[i] * 2e4)},${Math.round(position[i + 1] * 2e4)},${Math.round(position[i + 2] * 2e4)}`, o = seen.get(key);
    if (o === undefined) seen.set(key, i); else if (i - o < 400) { for (let k = 0; k < 3; k++) n[o + k] += n[i + k]; for (let k = 0; k < 3; k++) n[i + k] = n[o + k]; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

/* Foliage: a fixed list of small leaves. Each belongs to a pad and moves with it. */
function foliage(count, detail) {
  const list = [], total = Math.round(1600 * detail), TUFTS = 15;
  for (let b = 0; b < count; b++) for (let k = 0; k < PADS; k++) {
    const next = random(b * 101 + k * 13 + 5), lean = next() * TAU, tufts = Array.from({ length: TUFTS }, (_, i) => { const a = i * 2.39996 + next(), r = Math.sqrt((i + .4) / TUFTS) * (.86 + next() * .26); return [Math.cos(a) * r, Math.sin(a) * r, .78 + next() * .5]; });
    for (let i = 0; i < total; i++) {
      // Leaves gather into tufts, so a pad has its own small hills and shadows.
      const [tx, tz, th] = tufts[Math.floor(next() * TUFTS)], a = next() * TAU, d = Math.sqrt(next()) * .34, under = next() < .30;
      let x = tx * .84 + Math.cos(a) * d, z = tz * .84 + Math.sin(a) * d; const e = Math.hypot(x, z), rim = 1.04 + .10 * Math.sin(3 * Math.atan2(z, x) + lean); if (e > rim) { x *= rim / e; z *= rim / e; }
      const round = Math.min(1, x * x + z * z), dome = Math.sqrt(Math.max(0, 1.13 - round)), local = Math.sqrt(Math.max(0, 1 - (d / .34) ** 2));
      const depth = under ? 0 : 1 - next() ** 2 * .55, belly = .34 * Math.sqrt(1 - round * .92);
      // The underside is rounded and thins out toward the edge. A pad is a cloud, not a shelf.
      const low = next(), y = under ? mix(-.03 - belly, dome * .34 - .06, low) : (dome * .84 * th * .88 + local * .22) * depth - .06 - .10 * round * round;
      const n = unit([x * .85 + (x - tx * .84) * 1.1, under ? -.35 : .42 + dome * .75, z * .85 + (z - tz * .84) * 1.1]);
      const out = unit([n[0] + (next() - .5) * 1.5, n[1] * .55 + (next() - .5) * 1.1, n[2] + (next() - .5) * 1.5]);
      list.push({ b, k, p: [x * .345, y * .30, z * .32], n, out, size: .0235 + next() * .0140, ao: under ? .26 + low * .26 + round * .10 : clamp(.24 + depth * .5 * (.55 + local * .45) + dome * .28), tone: next() });
    }
  }
  return list;
}

/* ---- Shaders ---- */
const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uView, uSun; uniform float uT, uTime, uBreeze;
vec3 sway(vec3 p){ float h=max(0.,p.y-.3); float w=uBreeze*h*h; return p+vec3(sin(uTime*1.1+p.y*1.4)*.006*w+sin(uTime*2.7+p.x*5.+p.z*4.)*.0022*uBreeze*h,0.,cos(uTime*.9+p.x*2.)*.004*w); }
`;
const LIGHT = `
uniform sampler2DShadow uShadow; uniform vec3 uKey, uEye; uniform vec3 uKeyColour, uSky, uEarth, uRim; uniform float uExposure, uGrey, uDim;
float shade(vec4 s, float bias){ vec3 c=s.xyz/s.w*.5+.5; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))) return 1.; float v=0.; float px=1./2048.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) v+=texture(uShadow,vec3(c.xy+vec2(i,j)*px*1.6,c.z-bias)); return v/9.; }
vec3 film(vec3 c){ c*=uExposure; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); return mix(c,vec3(dot(c,vec3(.3,.59,.11))),uGrey)*uDim; }
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.1+3.)*.27+noise(p*4.3+7.)*.15+noise(p*8.7+1.)*.08; }
`;
const SOLID_V = COMMON + `
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec3 nA; layout(location=3) in vec3 nB; layout(location=4) in vec4 aBark;
uniform mat4 uCamera; out vec3 vP, vN; out vec4 vBark, vSun;
void main(){ vec3 p=sway(mix(aA,aB,uT)); vP=p; vN=mix(nA,nB,uT); vBark=aBark; vSun=uSun*vec4(p+normalize(vN)*.022,1.); gl_Position=uCamera*vec4(p,1.); }`;
const SOLID_F = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP, vN; in vec4 vBark, vSun; out vec4 o;` + LIGHT + `
/* Bark relief: x plates, y fine grain. The slope is measured between smooth coordinates, so it does not shimmer. */
vec2 bark(vec3 b){ float warp=fbm(vec3(b.xy*1.7,b.z*5.2)*1.1+4.); return vec2(smoothstep(.37,.53,fbm(vec3(b.xy*3.1+warp*1.1,b.z*6.4+warp*1.6))),fbm(vec3(b.xy*9.,b.z*24.))); }
vec3 relief(vec3 n, vec3 dx, vec3 dy, float hx, float hy, float k){ vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); return normalize(max(abs(det),1e-9)*n-sign(det)*(hx*r1+hy*r2)*k); }
float loam(vec3 p){ return fbm(p*70.)*.014+fbm(p*19.)*.02; }
void main(){ vec3 n=normalize(vN), v=normalize(uEye-vP), base, dx=dFdx(vP), dy=dFdy(vP); float rough=1., gloss=0., cavity=1.; int m=int(vBark.w+.5);
 if(m==0){ vec3 bx=dFdx(vBark.xyz), by=dFdy(vBark.xyz); vec2 k=bark(vBark.xyz); float cracks=k.x, fine=k.y; const vec2 deep=vec2(.016,.009); float h=dot(k,deep);
  float near=1.-smoothstep(.02,.16,max(length(bx),length(by))); n=relief(n,dx,dy,dot(bark(vBark.xyz+bx),deep)-h,dot(bark(vBark.xyz+by),deep)-h,.8*near);
  base=mix(vec3(.020,.014,.011),vec3(.084,.061,.045),cracks); base=mix(base,vec3(.190,.165,.135),smoothstep(.46,.74,fine)*cracks*.60); base*=.62+.62*fine; cavity=.40+.60*cracks;
  base=mix(base,vec3(.034,.066,.028),smoothstep(.30,.02,vP.y)*smoothstep(.40,.60,fbm(vP*8.))*.8);
 } else if(m==1){ float g=fbm(vP*vec3(26.,40.,26.)); base=mix(vec3(.017,.020,.022),vec3(.032,.036,.037),g); gloss=.55; base*=mix(1.,.7,smoothstep(-.05,-.075,vP.y)*smoothstep(-.10,-.075,vP.y)); if(n.y>.5&&vP.y<-.02) base*=.4; }
 else { float g=fbm(vP*vec3(19.,19.,19.)), f=fbm(vP*70.); float h=loam(vP); n=relief(n,dx,dy,loam(vP+dx)-h,loam(vP+dy)-h,.8);
  base=mix(vec3(.010,.024,.011),vec3(.026,.054,.021),f); base=mix(base,vec3(.030,.022,.016),smoothstep(.50,.62,g)); cavity=.55+.45*f; }
 float s=shade(vSun,.0030)*smoothstep(-.02,.16,dot(normalize(vN),uKey)), d=max(0.,dot(n,uKey)); vec3 c=base*(uKeyColour*d*s+mix(uEarth,uSky,n.y*.5+.5)*cavity);
 float occ=m==0?mix(.55,1.,smoothstep(.0,.35,vP.y)):1.; c*=occ;
 vec3 hv=normalize(uKey+v); float nv=max(0.,dot(n,v)); c+=uKeyColour*s*gloss*(pow(max(0.,dot(n,hv)),42.)*.16+pow(max(0.,dot(n,hv)),9.)*.018); c+=uRim*pow(1.-nv,3.)*(m==1?.10:.20)*(.4+.6*max(0.,n.y+.4))*(.35+.65*s);
 o=vec4(film(c),1.); }`;
const LEAF_V = COMMON + `
layout(location=0) in vec3 aShape; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aOut; layout(location=4) in vec4 aUp; layout(location=5) in vec4 aKind;
uniform mat4 uCamera; uniform float uGlow[96]; uniform float uFocus, uFocusOn;
out vec3 vP, vN, vPad; out vec4 vSun; out vec4 vK; out float vGlow, vMid;
void main(){ vec4 q=mix(aA,aB,uT); vec3 d=normalize(aOut.xyz), pad=normalize(aUp.xyz), side=normalize(cross(pad,d)+vec3(1e-4)), up=cross(d,side);
 float s=q.w; int id=int(aKind.w+.5); vGlow=id>0?uGlow[id-1]:0.; s*=1.+vGlow*.35;
 vec3 l=d*aShape.x+side*aShape.y+up*(aShape.z+aShape.x*aShape.x*-.16); vec3 p=sway(q.xyz)+l*s; 
 p+=side*sin(uTime*3.+aOut.w*40.)*.05*s*uBreeze;
 vP=p; vPad=pad; vN=normalize(up*(1.)+side*sign(aShape.y)*.35); vMid=aShape.y; vSun=uSun*vec4(p,1.);
 float fresh=mix(aKind.x,aKind.y,uT); vK=vec4(fresh,aUp.w,aOut.w,mix(1.,abs(aKind.z-uFocus)<.5?1.:.42,uFocusOn));
 gl_Position=s<.0008?vec4(2.,2.,2.,1.):uCamera*vec4(p,1.); }`;
const LEAF_F = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP, vN, vPad; in vec4 vSun, vK; in float vGlow, vMid; out vec4 o;` + LIGHT + `
void main(){ vec3 v=normalize(uEye-vP), n=normalize(vN); if(dot(n,v)<0.) n=-n; vec3 soft=normalize(mix(n,normalize(vPad),.62));
 float s=shade(vSun,.0036), ao=vK.y, tone=vK.z, fresh=vK.x;
 vec3 deep=mix(vec3(.005,.026,.017),vec3(.010,.050,.029),tone), light=mix(vec3(.016,.082,.043),vec3(.052,.142,.062),tone*tone);
 vec3 base=mix(deep,light,smoothstep(.45,1.,ao)*.8); base=mix(base,mix(vec3(.21,.42,.10),vec3(.42,.62,.20),tone),fresh);
 base*=1.-.18*smoothstep(.10,.0,abs(vMid));
 float d=clamp(dot(soft,uKey)*.86+.14,0.,1.), back=pow(max(0.,dot(-v,uKey)),3.)*.45+max(0.,-dot(n,uKey))*.32;
 vec3 c=base*(uKeyColour*(d*mix(.10,1.,s)*mix(.35,1.,ao)+back*s*.55)+mix(uEarth,uSky,soft.y*.5+.5)*ao*ao*1.25);
 c+=uKeyColour*pow(max(0.,dot(soft,normalize(uKey+v))),26.)*.045*s*ao; c+=uRim*pow(1.-max(0.,dot(soft,v)),3.)*.16*ao*(.3+.7*s);
 c=mix(c,c*.5+vec3(.40,.95,.62)*.62,vGlow); c*=mix(vK.w,1.,min(1.,vGlow)); o=vec4(film(c),1.); }`;
const FRUIT_V = COMMON + `
layout(location=0) in vec3 aShape; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aKind;
uniform mat4 uCamera; uniform float uGlow[96]; uniform float uFocus, uFocusOn; out vec3 vP, vN, vL; out vec4 vSun, vK;
void main(){ vec4 q=mix(aA,aB,uT); float g=uGlow[int(aKind.w+.5)-1], s=q.w*(1.+g*.3); vL=aShape; vN=normalize(aShape*vec3(1.,1.08,1.)); vec3 p=sway(q.xyz)+aShape*vec3(1.,.93-.10*smoothstep(.75,1.,aShape.y),1.)*s; vP=p; vSun=uSun*vec4(p,1.); vK=vec4(aKind.x,g,mix(1.,abs(aKind.z-uFocus)<.5?1.:.42,uFocusOn),0.); gl_Position=s<.002?vec4(2.,2.,2.,1.):uCamera*vec4(p,1.); }`;
const FRUIT_F = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP, vN, vL; in vec4 vSun, vK; out vec4 o;` + LIGHT + `
void main(){ vec3 n=normalize(vN), v=normalize(uEye-vP); float s=shade(vSun,.006), speck=noise(vL*24.);
 vec3 ripe=mix(vec3(.42,.125,.016),vec3(.66,.27,.035),smoothstep(-.6,.8,vL.y+speck*.4)), green=mix(vec3(.13,.24,.055),vec3(.33,.33,.075),smoothstep(-.5,.9,vL.y+speck*.3)), base=mix(green,ripe,vK.x);
 base=mix(base,vec3(.05,.045,.02),smoothstep(.93,.985,vL.y)); float d=max(0.,dot(n,uKey)*.88+.12);
 vec3 c=base*(uKeyColour*d*mix(.25,1.,s)+mix(uEarth,uSky,n.y*.5+.5)*1.2+vec3(.05,.022,.006)); vec3 h=normalize(uKey+v);
 c+=uKeyColour*(pow(max(0.,dot(n,h)),70.)*.42+pow(max(0.,dot(n,h)),12.)*.05)*mix(.3,1.,s); c+=uRim*pow(1.-max(0.,dot(n,v)),3.)*.25; c+=base*vK.y*.9; o=vec4(film(c*mix(vK.z,1.,min(1.,vK.y))),1.); }`;
const FLOOR_V = COMMON + `layout(location=0) in vec3 aShape; uniform mat4 uCamera; out vec3 vP; out vec4 vSun; void main(){ vP=aShape; vSun=uSun*vec4(aShape,1.); gl_Position=uCamera*vec4(aShape,1.); }`;
/* The ground only darkens or lightens what is behind the canvas, so the tree can stand on any surface. */
const FLOOR_F = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; in vec3 vP; in vec4 vSun; out vec4 o; uniform float uPool;` + LIGHT + `
void main(){ vec2 q=vP.xz-vec2(.13,0.); vec2 e=max(abs(q)-vec2(.80,.40),0.); float contact=exp(-dot(e,e)*26.)*.80; float s=shade(vSun,.002); float r=length(q*vec2(.42,.80)); float fade=1.-smoothstep(.55,1.35,r);
 float dark=max(contact,(1.-s)*.62)*fade; float pool=uPool*fade*fade*(1.-dark)*.17; vec3 c=vec3(.42,.52,.47)*pool; o=vec4(c,max(dark,pool)); }`;
const SAP_V = COMMON + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aNext; uniform mat4 uCamera; uniform vec2 uSize; uniform float uWide; out float vS, vE;
void main(){ vec4 a=uCamera*vec4(sway(aP.xyz),1.), b=uCamera*vec4(sway(aNext.xyz),1.); vec2 d=(b.xy/b.w-a.xy/a.w)*uSize; d=length(d)<1e-5?vec2(1.,0.):normalize(d); a.xy+=vec2(-d.y,d.x)*aNext.w*uWide/uSize*a.w*2.; vS=aP.w; vE=aNext.w; gl_Position=a; }`;
const SAP_F = `#version 300 es
precision highp float; in float vS, vE; out vec4 o; uniform float uReveal, uFlow, uFaint, uDay; void main(){ if(vS>uReveal) discard; float core=exp(-vE*vE*9.), halo=exp(-vE*vE*2.2)*.30; float p=fract(vS*1.6-uFlow); float pulse=exp(-pow((p-.5)*7.,2.)); float a=(core*.85+halo)*(.62+.55*pulse)*uFaint;
 // By day the route is a bright thread with a dark edge, not a glow, so it reads on the page as well as on the leaves.
 float e=abs(vE), thread=smoothstep(.46,.30,e), edge=smoothstep(.72,.56,e)*uFaint; vec4 day=vec4(mix(vec3(.01,.21,.14),mix(vec3(.72,.95,.83),vec3(1.),pulse*.6),thread)*edge,edge);
 o=mix(vec4(vec3(.62,1.,.80)*a,a*.55),day,uDay); }`;
const DEPTH_F = `#version 300 es
precision highp float; void main(){}`;

/* ---- Small matrix helpers (column-major) ---- */
const multiply = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const look = (eye, at) => { const z = unit(sub(eye, at)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); };
const perspective = (fov, aspect, n, f, shiftX = 0, shiftY = 0) => { const k = 1 / Math.tan(fov / 2); return new Float32Array([k / aspect, 0, 0, 0, 0, k, 0, 0, shiftX, shiftY, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const ortho = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

export const LOOKS = {
  page: { key: [-.46, .80, .50], keyColour: [3.5, 3.25, 2.85], sky: [.40, .50, .47], earth: [.10, .095, .08], rim: [.34, .62, .52], exposure: .92, grey: 0, pool: 1 },
  // The same sun on a light page: its own contact shadow and cast shadow are enough, so there is no pool of light under the pot.
  day: { key: [-.46, .80, .50], keyColour: [3.5, 3.25, 2.85], sky: [.40, .50, .47], earth: [.10, .095, .08], rim: [.20, .30, .26], exposure: .92, grey: 0, pool: 0 },
  // The desk photograph is black and white, lit from above and behind on the right.
  desk: { key: [.34, .86, .22], keyColour: [2.9, 2.9, 2.85], sky: [.20, .23, .23], earth: [.12, .12, .12], rim: [1.0, 1.1, 1.08], exposure: .74, grey: .34, pool: 0 },
};

/* ---- The renderer ---- */
export class Tree {
  constructor(canvas, data, { detail = 1, look = "page", ratio } = {}) {
    const gl = this.gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power", preserveDrawingBuffer: look === "desk" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.canvas = canvas; this.data = data; this.look = LOOKS[look]; this.fixedRatio = ratio;
    this.order = data.branches.map(b => b.id); this.marks = placeMarks(data);
    this.leaves = foliage(this.order.length, detail); this.states = new Map();
    this.t = 0; this.time = 0; this.breeze = 0; this.glow = new Float32Array(96); this.focus = -1; this.focusOn = 0; this.dim = 1;
    this.camera = { yaw: 0, pitch: .10, zoom: 1, at: [0, 0, 0], shift: [0, 0] };
    this.build();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  buffer(data, usage) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage ?? gl.STATIC_DRAW); return b; }
  attribute(location, buffer, size, divisor = 0, stride = 0, offset = 0) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(location, divisor); }

  build() {
    const gl = this.gl;
    this.programs = { solid: this.program(SOLID_V, SOLID_F), leaf: this.program(LEAF_V, LEAF_F), fruit: this.program(FRUIT_V, FRUIT_F), floor: this.program(FLOOR_V, FLOOR_F), sap: this.program(SAP_V, SAP_F), solidDepth: this.program(SOLID_V, DEPTH_F), leafDepth: this.program(LEAF_V, DEPTH_F), fruitDepth: this.program(FRUIT_V, DEPTH_F) };
    // Wood and vessel share one mesh.
    const first = wood(skeleton(this.order, this.source("present")), true); this.pot = vessel();
    const offset = first.position.length / 3; this.woodIndex = first.index; this.potNormals = null;
    this.index = new Uint32Array([...first.index, ...this.pot.index.map(i => i + offset)]);
    this.solid = { vao: gl.createVertexArray(), dyn: ["pa", "pb", "na", "nb"].map(() => gl.createBuffer()) };
    gl.bindVertexArray(this.solid.vao); this.solid.dyn.forEach((b, i) => this.attribute(i, b, 3)); this.attribute(4, this.buffer(new Float32Array([...first.bark, ...this.pot.bark])), 4);
    const elements = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.index, gl.STATIC_DRAW);
    // One leaf: six points folded along the midrib.
    const half = y => { const a = [.22, y * .22, .06], b = [.60, y * .25, .07], m = [.42, 0, 0]; return y > 0 ? [[0, 0, 0], a, m, a, b, m, b, [1, 0, 0], m] : [[0, 0, 0], m, a, a, m, b, b, m, [1, 0, 0]]; }, shape = [...half(1), ...half(-1)].flat();
    this.sprigs = this.sprigList(); this.moss = this.mossList(); this.leafCount = this.leaves.length + this.sprigs.length + this.moss.length;
    const still = new Float32Array(this.leafCount * 8), all = [...this.leaves, ...this.sprigs, ...this.moss];
    all.forEach((l, i) => still.set([...l.out, l.tone, ...l.n, l.ao], i * 8));
    this.leafSet = { vao: gl.createVertexArray(), dyn: [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()] };
    gl.bindVertexArray(this.leafSet.vao); this.attribute(0, this.buffer(new Float32Array(shape)), 3); this.attribute(1, this.leafSet.dyn[0], 4, 1); this.attribute(2, this.leafSet.dyn[1], 4, 1);
    const s = this.buffer(still); this.attribute(3, s, 4, 1, 32, 0); this.attribute(4, s, 4, 1, 32, 16); this.attribute(5, this.leafSet.dyn[2], 4, 1);
    // Fruit: a small sphere.
    const ball = [], R = 12, C = 18, at = (i, j) => { const a = i / R * Math.PI, b = j / C * TAU; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) ball.push(...at(i, j), ...at(i, j + 1), ...at(i + 1, j), ...at(i + 1, j), ...at(i, j + 1), ...at(i + 1, j + 1));
    this.fruit = this.marks.filter(m => m.kind === "fruit"); this.ballCount = ball.length / 3;
    this.fruitSet = { vao: gl.createVertexArray(), dyn: [gl.createBuffer(), gl.createBuffer()] }; gl.bindVertexArray(this.fruitSet.vao);
    this.attribute(0, this.buffer(new Float32Array(ball)), 3); this.attribute(1, this.fruitSet.dyn[0], 4, 1); this.attribute(2, this.fruitSet.dyn[1], 4, 1);
    this.attribute(3, this.buffer(new Float32Array(this.fruit.flatMap(m => [m.status === "released" ? 1 : 0, 0, m.b, m.index + 1]))), 4, 1);
    this.floorSet = gl.createVertexArray(); gl.bindVertexArray(this.floorSet); this.attribute(0, this.buffer(new Float32Array([-4, FLOOR, -2.4, 4, FLOOR, -2.4, -4, FLOOR, 2.6, 4, FLOOR, 2.6])), 3);
    this.sapSet = { vao: gl.createVertexArray(), a: gl.createBuffer(), n: 0 }; gl.bindVertexArray(this.sapSet.vao); this.attribute(0, this.sapSet.a, 4, 0, 32, 0); this.attribute(1, this.sapSet.a, 4, 0, 32, 16);
    gl.bindVertexArray(null);
    // Shadow map
    this.shadow = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shadow); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shadowFrame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFrame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.a = this.b = null; this.show("present");
  }
  /* Published leaves, buds and shoots: a few larger leaves for each mark. */
  sprigList() {
    const list = [];
    for (const mark of this.marks) {
      const next = random(mark.index * 31 + 9), bud = mark.kind === "bud", count = mark.kind === "leaf" ? 6 : bud ? 7 : mark.kind === "tended" ? 0 : 1;
      for (let i = 0; i < count; i++) {
        const a = i / count * TAU + next(), lift = bud ? 1.7 - i * .1 : i % 2 ? .35 : .8;
        const out = mark.kind === "fruit" ? [.1, 1, .1] : unit([Math.cos(a), lift + next() * .3, Math.sin(a) + .25]);
        list.push({ mark, i, out, n: unit([out[0] * .3, 1, .55]), ao: 1, tone: .72 + next() * .28, size: mark.kind === "leaf" ? .050 - i * .002 : bud ? .085 - i * .006 : .05 });
      }
    }
    return list;
  }
  mossList() {
    const next = random(4242), list = [];
    for (let i = 0; i < 5200; i++) { const a = next() * TAU, r = Math.sqrt(next()) * .88, x = .13 + Math.cos(a) * r * 1.0, z = Math.sin(a) * r * .54; const patch = Math.sin(x * 5 + 2) + Math.cos(z * 9 + x * 3); if (patch < -.35) continue; list.push({ moss: true, at: [x, this.pot.mound(x, z) + .004, z], out: unit([next() - .5, .9 + next(), next() - .5]), n: [0, 1, 0], ao: .45 + next() * .3, tone: next() * .35, size: .008 + next() * .010 }); }
    return list;
  }
  source(name) {
    const d = this.data, present = d.snapshots.at(-1);
    if (name === "intended") return { shape: d.intended, date: present.id, open: 1 };
    const s = name === "present" ? present : d.snapshots.find(s => s.id === name);
    if (!s) throw new Error(`Unknown state ${name}`);
    return { shape: s.shape, date: s.id, open: s.present ? .52 : 0 };
  }
  /* Everything that depends on a state, computed once. */
  state(name) {
    if (this.states.has(name)) return this.states.get(name);
    const source = this.source(name), tree = skeleton(this.order, source), now = this.source("present").shape;
    const solid = new Float32Array([...wood(tree).position, ...this.pot.position]), here = m => !m.since || m.since <= source.date;
    const spots = this.marks.map(m => markPosition(tree, m)), size = m => m.kind === "bud" ? source.open * (m.stage === "horizon" ? step(.6, 1, source.open) : 1) : here(m) ? 1 : 0;
    const leaves = new Float32Array(this.leafCount * 4), fresh = new Float32Array(this.leafCount), sizes = this.marks.map(size);
    let i = 0;
    const today = name === "intended" ? this.order.map((id, b) => skeleton(this.order, { shape: now }).limbs[b].pads.map(p => p.s)) : null;
    for (const l of this.leaves) {
      const pad = tree.limbs[l.b].pads[l.k], s = pad.s, keep = step(l.tone * .5, l.tone * .5 + .3, pad.open * 1.15);
      leaves.set([pad.at[0] + l.p[0] * s, pad.at[1] + l.p[1] * s, pad.at[2] + l.p[2] * s, l.size * keep * mix(.8, 1.06, clamp(s))], i * 4);
      if (today) { const before = today[l.b][l.k]; fresh[i] = clamp(((s - before) * 2.6 + (l.ao - .62) * .8) * step(.03, .22, s - before) * 1.5) * (.45 + .55 * l.tone); }
      i++;
    }
    for (const l of this.sprigs) {
      const p = spots[l.mark.index], z = sizes[l.mark.index], bud = l.mark.kind === "bud";
      const at = l.mark.kind === "fruit" ? add(p, [0, .03, 0]) : bud ? add(p, l.out, l.i * .012 * z) : p;
      leaves.set([...at, l.size * z], i * 4); fresh[i] = bud ? 1 : l.mark.kind === "leaf" ? .34 : 0; i++;
    }
    for (const l of this.moss) { leaves.set([...l.at, l.size], i * 4); i++; }
    const radius = m => m.status === "released" ? .040 : .034, fruit = new Float32Array(this.fruit.flatMap(m => [...spots[m.index], here(m) ? radius(m) : 0]));
    const index = this.index, result = { name, tree, solid, normal: normals(solid, index), leaves, fresh, fruit, spots, sizes };
    this.states.set(name, result); return result;
  }
  /* Freeze the current blend as a state of its own, so an interrupted change continues smoothly. */
  blend() {
    const { a, b, t } = this; if (t <= 0 || a === b) return a; if (t >= 1) return b;
    const m = (x, y) => { const o = new Float32Array(x.length); for (let i = 0; i < o.length; i++) o[i] = mix(x[i], y[i], t); return o; };
    return { name: "blend", tree: t < .5 ? a.tree : b.tree, solid: m(a.solid, b.solid), normal: m(a.normal, b.normal), leaves: m(a.leaves, b.leaves), fresh: m(a.fresh, b.fresh), fruit: m(a.fruit, b.fruit), spots: a.spots.map((p, i) => lerp3(p, b.spots[i], t)), sizes: a.sizes.map((s, i) => mix(s, b.sizes[i], t)) };
  }
  pair(a, b) {
    const gl = this.gl, put = (buffer, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); };
    if (a !== this.a) { put(this.solid.dyn[0], a.solid); put(this.solid.dyn[2], a.normal); put(this.leafSet.dyn[0], a.leaves); put(this.fruitSet.dyn[0], a.fruit); }
    if (b !== this.b) { put(this.solid.dyn[1], b.solid); put(this.solid.dyn[3], b.normal); put(this.leafSet.dyn[1], b.leaves); put(this.fruitSet.dyn[1], b.fruit); }
    if (a !== this.a || b !== this.b) { const k = new Float32Array(this.leafCount * 4), n = this.leaves.length, m = n + this.sprigs.length; for (let i = 0; i < this.leafCount; i++) k.set([a.fresh[i], b.fresh[i], i < n ? this.leaves[i].b : i < m ? this.sprigs[i - n].mark.b : -9, i >= n && i < m ? this.sprigs[i - n].mark.index + 1 : 0], i * 4); put(this.leafSet.dyn[2], k); }
    this.a = a; this.b = b;
  }
  show(name) { const s = this.state(name); this.pair(s, s); this.t = 0; }
  toward(name) { const from = this.blend(), to = this.state(name); this.pair(from, to); this.t = 0; }
  current(index) { return lerp3(this.a.spots[index], this.b.spots[index], this.t); }
  presence(index) { return mix(this.a.sizes[index], this.b.sizes[index], this.t); }
  tip(b) { const end = s => { const pads = s.tree.limbs[b].pads.filter(p => p.s > .05); return pads.length ? pads.reduce((o, p) => add(o, p.at, 1 / pads.length), [0, 0, 0]) : s.tree.limbs[b].tip; }; return lerp3(end(this.a), end(this.b), this.t); }

  resize() {
    const c = this.canvas, r = this.fixedRatio ?? Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(c.clientWidth * r)), h = Math.max(1, Math.round(c.clientHeight * r));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.width = w; this.height = h;
  }
  matrices() {
    const { yaw, pitch, zoom, at, shift } = this.camera, aspect = this.width / this.height, fov = .42;
    const fit = Math.max(3.72, 4.1 / aspect) / 2 / Math.tan(fov / 2) / zoom + .5, centre = [.02 + at[0], 1.30 + at[1], at[2]];
    const eye = add(centre, [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], fit); this.eye = eye;
    this.matrix = multiply(perspective(fov, aspect, .5, 40, shift[0], shift[1]), look(eye, centre));
    const key = this.key = unit(this.look.key); this.sun = multiply(ortho(2.35, 2.35, .1, 12), look(add([.1, 1.05, 0], key, 6), [.1, 1.05, 0]));
  }
  project(p) { const m = this.matrix, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * this.canvas.clientWidth, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * this.canvas.clientHeight, w]; }

  /* A line of sap that follows the real wood from one mark to the next. */
  route(ids) {
    const s = this.a, tree = s.tree, points = [], marks = ids.map(id => this.marks.find(m => m.id === id && m.kind !== "tended")).filter(Boolean), stops = [0];
    const walk = (line, from, to, n) => { for (let i = 0; i <= n; i++) points.push(line(mix(from, to, i / n)).slice(0, 3)); };
    marks.forEach((m, i) => {
      if (!i) { points.push(s.spots[m.index]); return; }
      const p = marks[i - 1], A = tree.limbs[p.b], B = tree.limbs[m.b], a = A.pads[p.k], b = B.pads[m.k];
      if (p.b === m.b && p.k === m.k) { const q = s.spots[p.index], r = s.spots[m.index]; walk(u => add(lerp3(q, r, u), [0, .05 * Math.sin(u * Math.PI), .03]), 0, 1, 10); }
      else {
        points.push(add(a.at, [0, -.03, .02]));
        if (p.b === m.b) walk(A.line, a.joint, b.joint, 14);
        else { walk(A.line, a.joint, .06, 26); const F = (LIMBS[p.b] ?? SPARE).from, T = (LIMBS[m.b] ?? SPARE).from; walk(tree.trunk, F, T, Math.max(6, Math.round(Math.abs(F - T) * 60))); walk(B.line, .06, b.joint, 26); }
        points.push(add(b.at, [0, -.03, .02]), s.spots[m.index]);
      }
      stops.push(points.length - 1);
    });
    // Resample smoothly and lift the line slightly toward the viewer, onto the bark.
    const line = curve(points.map(p => [...p, 0])), n = Math.max(2, points.length * 4), out = [], view = unit(sub(this.eye ?? [0, 1, 6], [0, 1.2, 0])), at = i => add(line(i / n), view, .10);
    for (let i = 0; i <= n; i++) { const p = at(i), q = i < n ? at(i + 1) : add(p, sub(p, at(i - 1))); for (const e of [-1, 1]) out.push(...p, i / n, ...q, e); }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.sapSet.a); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); this.sapSet.n = out.length / 8; this.reveal = 0;
    return stops.map(i => i / (points.length - 1));
  }
  clearRoute() { this.sapSet.n = 0; }

  uniforms(program, camera) {
    const gl = this.gl, { p, u } = program, L = this.look; gl.useProgram(p);
    const f = (k, v) => u[k] && gl.uniform1f(u[k], v), v3 = (k, v) => u[k] && gl.uniform3fv(u[k], v);
    u.uCamera && gl.uniformMatrix4fv(u.uCamera, false, camera); u.uSun && gl.uniformMatrix4fv(u.uSun, false, this.sun);
    f("uT", this.t); f("uTime", this.time); f("uBreeze", this.breeze); f("uExposure", L.exposure); f("uGrey", L.grey); f("uDim", this.dim); f("uPool", L.pool); f("uFocus", this.focus); f("uFocusOn", this.focusOn); f("uDay", L === LOOKS.day ? 1 : 0);
    v3("uKey", this.key); v3("uEye", this.eye); v3("uKeyColour", L.keyColour); v3("uSky", L.sky); v3("uEarth", L.earth); v3("uRim", L.rim);
    u.uGlow && gl.uniform1fv(u.uGlow, this.glow); if (u.uShadow) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadow); gl.uniform1i(u.uShadow, 0); }
    return u;
  }
  meshes(solid, leaf, fruit, camera) {
    const gl = this.gl;
    this.uniforms(solid, camera); gl.bindVertexArray(this.solid.vao); gl.drawElements(gl.TRIANGLES, this.index.length, gl.UNSIGNED_INT, 0);
    this.uniforms(leaf, camera); gl.bindVertexArray(this.leafSet.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, this.leafCount);
    this.uniforms(fruit, camera); gl.bindVertexArray(this.fruitSet.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.ballCount, this.fruit.length);
  }
  /* divide: draw state A left of this fraction of the width and state B right of it. */
  draw(divide = null) {
    const gl = this.gl; this.resize(); this.matrices(); const t = this.t;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const views = divide === null ? [[t, 0, this.width]] : [[0, 0, Math.round(this.width * divide)], [1, Math.round(this.width * divide), this.width]];
    for (const [blend, left, right] of views) {
      if (right <= left) continue; this.t = blend;
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFrame); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      this.meshes(this.programs.solidDepth, this.programs.leafDepth, this.programs.fruitDepth, this.sun); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.width, this.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(left, 0, right - left, this.height);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.uniforms(this.programs.floor, this.matrix); gl.bindVertexArray(this.floorSet); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND); gl.depthMask(true); this.meshes(this.programs.solid, this.programs.leaf, this.programs.fruit, this.matrix);
      if (this.sapSet.n && divide === null) {
        const u = this.uniforms(this.programs.sap, this.matrix); gl.uniform2f(u.uSize, this.width, this.height); gl.uniform1f(u.uWide, 7 * this.width / this.canvas.clientWidth); gl.uniform1f(u.uReveal, this.reveal); gl.uniform1f(u.uFlow, this.flow ?? 0);
        gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(this.sapSet.vao);
        gl.disable(gl.DEPTH_TEST); gl.uniform1f(u.uFaint, .30); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.sapSet.n);
        gl.enable(gl.DEPTH_TEST); gl.uniform1f(u.uFaint, .80); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.sapSet.n);
      }
    }
    this.t = t; gl.disable(gl.SCISSOR_TEST); gl.depthMask(true); gl.bindVertexArray(null);
  }
}

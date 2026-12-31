/* The drawing that the labs of Context Switching at Human Speed share with its figures (scripts/build-strands.py).
   A strand is a share of one person's attention. This file draws strands and people, and knows no rules. */
const n = v => Math.round(v * 10) / 10;

/** A smooth line through the points. */
export function curve(p) {
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], e = p[Math.min(i + 2, p.length - 1)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}
/** The points of one line beside a spine. k runs from -1 to 1 across the ribbon, and a slow twist keeps it from looking ruled. */
export const beside = (spine, widths, k) => spine.map(([x, y], i) => {
  const a = spine[Math.max(i - 1, 0)], b = spine[Math.min(i + 1, spine.length - 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / (spine.length - 1);
  const w = widths[i] * (k + .14 * Math.sin(Math.PI * (k * 1.3 + u * 2)) * Math.sin(Math.PI * u));
  return [x - (b[1] - a[1]) / length * w, y + (b[0] - a[0]) / length * w];
});
export const mix = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
export const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** The person of the article's main picture. scripts/build-strands.py --check compares these lines with that drawing. */
const WALKER = [['body', 'M-6.3-29.1C-6.8-19.2-8.9-10.2-13.1-1.9C-15.7 3.4-19.4 7.6-22.5 11.2C-24.1 13.3-24.1 14.9-23.1 16.5C-22 17.5-20.4 17-19.4 15.4L-17.3 12.8C-12.6 8.1-7.3 1.8-3.7-5.5C-1-11.8 1-19.7 2.1-28.1Z'], ['body', 'M-5.2-29.6C-4.7-19.7-1.6-10.2 2.6-4C5.8 1.8 8.9 7.6 11 13.3L11.5 15.4H20.4C21.5 15.4 21.5 13.3 19.9 12.5C17.8 11.8 16.2 10.7 15.7 8.6C14.1 1.8 11.5-5 9.4-11.3C7.9-17.1 7.6-22.3 7.3-29.6Z'], ['body', 'M5.8-51.6C10.5-47.5 13.6-41.7 15.7-37C16.8-34.9 19.4-33.3 21.5-32.8L20.4-29.6C16.8-30.2 13.6-32.3 12.1-34.9C9.4-39.1 7.3-42.2 5.2-44.8Z'], ['body', 'M21-32.8C23.1-33.3 25.2-32.3 25.4-30.9C25.2-29.6 22.5-29.1 20.7-29.6Z'], ['body', 'M-3.7-58.5C-8.9-57.4-11-51.6-11-44.8C-11-37-10-30.2-10.5-22.3C-5.2-20.2 3.7-20.2 9.4-22.3C9.4-29.6 10.5-36.4 10.5-43.8C10.5-51.6 8.4-56.9 3.7-58.7Z'], ['hatch', 'M-3.7-58.5C-1.6-56.4 1.6-56.4 3.7-58.7'], ['body', 'M-2.4-57.4L-2.6-61.6C-5.2-63.2-6.3-66.8-5.2-70.5C-4.2-74.7 1.6-76.3 5.2-73.7C6.8-72.3 7.1-70.5 7.3-68.9L9.2-65.8C9.4-65 8.6-64.5 7.9-64.5C8.1-62.1 7.3-60.6 3.7-61.1L3.9-57.4C2.1-55.3-1-55.3-2.4-57.4Z'], ['body', 'M-2.9-61.3C-6.3-63.2-7.3-68.4-5.2-72.1C-3.1-75.7 2.6-77.3 6-74.4C7.1-73.7 7.3-72.3 6.8-71.6C4.2-72.6 2.1-71.6 1.6-68.9C1.3-67.4 0.3-66.3-0.5-66.8C-1.6-67.4-2.1-65.8-1.3-64.5C-1.6-62.9-1.8-61.9-2.9-61.3Z'], ['body', 'M-7.9-39.1L5.8-41.2L7.3-29.6L-6.3-27.5Z'], ['hatch', 'M-5.8-38.5L-4.5-28.3'], ['body', 'M-4.2-53.7C-7.9-52.7-9.4-47.5-9.7-42.2C-10-37.5-9.4-34.4-6.8-32.8C-3.1-31.7 0.5-32.3 3.7-33.3L3.1-37C0.5-36.4-2.1-36.4-3.7-37.5C-3.7-40.6-2.1-45.4-1-48.5C-0.5-51.6-1.6-53.7-4.2-53.7Z'], ['body', 'M3.1-37C5.2-37.8 7.3-37 7.6-35.4C7.3-33.8 5.2-33 3.4-33.3Z']];
export const person = (s, x, y, size = 1) => s('g', { class: 'person', transform: `translate(${x} ${y}) scale(${size})` }, ...WALKER.map(([name, d]) => s('path', { class: name, d })));
export const ground = (x, y, half) => Array.from({ length: 4 }, (_, i) => `M${n(x - half * (1 - i * .13))} ${n(y + i * 5)}C${n(x - half * .5)} ${n(y - 7 + i * 6)} ${n(x + half * .4)} ${n(y - 6 + i * 7)} ${n(x + half * (1 - i * .17))} ${n(y + 1 + i * 5)}`).join('');

/** Run draw(t) with t from 0 to 1. It always reaches 1, also in a hidden tab or when the reader prefers no motion. */
export function animate(draw, { ms = 1000, calm = false, signal } = {}) {
  let done = false; const end = () => { if (!done) { done = true; clearTimeout(late); draw(1); } };
  const late = setTimeout(end, calm ? 0 : ms + 250); signal?.addEventListener('abort', () => { done = true; clearTimeout(late); });
  if (!calm) { let from; const step = now => { if (done) return; from ??= now; const t = (now - from) / ms; if (t >= 1) return end(); draw(t); requestAnimationFrame(step); }; requestAnimationFrame(step); }
  return end;
}
/** The look of a drawing in both presentations. */
export const INK = `
.art { display: block; width: 100%; height: auto; fill: none; stroke-linecap: round; stroke-linejoin: round; touch-action: manipulation; }
.person { stroke: var(--i-head, #f1f5f3); } .body { fill: var(--i-ground, #000); stroke-width: 1.8; } .hatch { stroke-width: .8; opacity: .55; } .ground { stroke: var(--i-quiet, #9dada5); stroke-width: 1; opacity: .6; }
`;

/* The quay at dusk. Everything is always there; each mind lights the part that it is looking at. */
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const VIEWS = { all: [0, 0, 800, 380], engineer: [70, 130, 380, 220], guardian: [330, 130, 380, 220], trader: [420, 90, 380, 220], neighbour: [420, 130, 380, 220], student: [300, 100, 380, 220] };
export const CSS = `
.quay { stroke: var(--i-head, #f1f5f3); } .quay .face { fill: var(--i-ground, #000); stroke-width: 1.6; } .quay .fine { stroke-width: .8; opacity: .55; } .quay .line { stroke-width: 1.3; } .sea { stroke: var(--tone); stroke-width: 1; opacity: .5; } .far { stroke: var(--i-quiet, #9dada5); stroke-width: 1; opacity: .7; } .lamp { fill: var(--i-sun, var(--second)); stroke: none; } .halo { fill: var(--i-sun, var(--second)); stroke: none; opacity: .1; }
.part { transition: opacity .6s; } .looking .part { opacity: .3; } .looking .part.on { opacity: 1; stroke: var(--second); } .looking .part.on .face { stroke-width: 2.1; }
`;
export function quay({ s }) {
  const part = (id, ...kids) => s('g', { class: 'part', 'data-part': id }, ...kids), p = (cls, d) => s('path', { class: cls, d });
  const body = (x, y, k = 1, lean = 0) => s('g', { transform: `translate(${x} ${y}) rotate(${lean}) scale(${k})` }, p('face', 'M-8 0C-9-14-9-25-5-29A6.5 7 0 1 1 5-29C9-25 9-14 8 0Z'), p('fine', 'M-4-22V-3M0-23V-2M4-22V-3'));
  const parts = {
    engineer: part('engineer', p('face', 'M96 262L112 300C190 312 290 312 372 300L396 254L330 258H132Z'), p('face', 'M168 258V222H318V256ZM196 222V194H268V222Z'), p('line', 'M182 240H194M206 240H218M230 240H242M254 240H266M278 240H290M302 240H310M206 208H258'), p('face', 'M282 222V180H302V222Z'), p('line', 'M282 192H302'), p('fine', `${many(9, i => `M${128 + i * 28} 268C${130 + i * 28} 280 ${131 + i * 28} 290 ${134 + i * 28} 300`)}M292 172C300 160 286 152 296 138C304 128 294 118 302 106M284 170C280 160 274 154 280 142`), p('line', 'M116 262V238M116 238L168 226')),
    guardian: part('guardian', p('face', 'M386 262L470 250V256L388 270Z'), p('line', 'M392 262V244L466 232V250M412 258V241M434 255V237'), body(420, 258, .95), body(444, 254, .95), s('g', {}, body(486, 250, 1.06), p('line', 'M478 226L466 220M463 214H472V226H463Z'))),
    student: part('student', p('line', 'M548 250V176M604 250V176'), p('face', 'M540 128H612V206H540Z'), p('fine', `${many(6, i => `M548 ${146 + i * 9}H${574 + (i % 3) * 4}M588 ${146 + i * 9}H604`)}`), p('line', 'M548 137H586M553 206L560 196H598V206')),
    trader: part('trader', p('face', 'M640 250V160H748V250ZM630 162L650 134H738L758 162Z'), p('line', 'M656 182H706V214H656ZM656 198H706M716 176H738V250M664 214V222H698V214'), p('fine', `${many(9, i => `M${654 + i * 10} 136L${640 + i * 13} 160`)}`)),
    neighbour: part('neighbour', p('face', 'M650 306V268C650 262 654 260 660 260H772C778 260 782 264 782 270V306Z'), p('line', 'M660 270H684V286H660ZM692 270H716V286H692ZM724 270H748V286H724ZM756 268H774V302H756Z'), p('face', 'M672 306A10 10 0 1 1 692 306ZM740 306A10 10 0 1 1 760 306Z'), body(618, 304, 1.05, -9), body(594, 306, 1, -11), body(566, 302, 1, -7)),
  };
  const svg = s('svg', { class: 'art', viewBox: VIEWS.all.join(' '), role: 'img', 'aria-label': 'A small harbour at dusk: a ferry at the quay, people boarding, a notice board, a ticket office, and a bus arriving with three people hurrying towards the boat.' },
    s('circle', { class: 'halo', cx: 130, cy: 118, r: 74 }), s('circle', { class: 'halo', cx: 130, cy: 118, r: 46 }), p('far', 'M0 128C60 122 84 96 126 92S196 112 232 124S330 128 380 128'), p('far', `${many(8, i => `M${70 + i * 17} ${112 - Math.sin(i / 7 * Math.PI) * 14}L${64 + i * 20} 126`)}`), s('circle', { class: 'lamp', cx: 112, cy: 116, r: 2.4 }), s('circle', { class: 'lamp', cx: 150, cy: 112, r: 2.4 }), s('circle', { class: 'lamp', cx: 178, cy: 120, r: 2.4 }),
    s('g', { class: 'quay' }, p('sea', many(15, i => { const y = 150 + i * 15; return `M${i % 2 * 14} ${y}${many(9, k => `c12-${4 + i % 3} 26-${4 + i % 3} 38 0s8 4 12 0`)}`; })),
      p('face', 'M452 262H800V380H500L452 300Z'), p('fine', `${many(9, i => `M${470 + i * 4} ${280 + i * 11}H800`)}${many(8, i => `M${520 + i * 38} 262L${540 + i * 34} 380`)}`), p('line', 'M524 262V120M514 120H534'), s('circle', { class: 'halo', cx: 524, cy: 112, r: 30 }), s('circle', { class: 'lamp', cx: 524, cy: 112, r: 6 }),
      parts.engineer, parts.student, parts.trader, parts.guardian, parts.neighbour));
  function look(id) { svg.classList.toggle('looking', !!id); for (const [k, g] of Object.entries(parts)) g.classList.toggle('on', k === id); }
  return { svg, look };
}

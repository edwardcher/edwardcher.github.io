/* The map behind About me: places travelled to, shown one at a time.
   Personal travels: not customers, business coverage or where anybody is now. A drawing, not an itinerary. The places come from data/global-connections-destinations.txt.
   Without the script, the canvas or the data, the biography reads as before. */
(() => {
  // Land as dots, 144 by 56, four to a digit, from 82 degrees north to 58 south.
  // Derived from Natural Earth 1:10m through QGIS world_map.gpkg.
  const LAND = `
    00000000357bffffc000000ac00600000000 000000015fdffffe000780000000a0000000 000000ed9300ffff00000001c007fc01c000
    00000380af803ff80000000408dfde600000 00e0007c6ff03ffe000030021bffffffff00 83ffffcc3a5c0ff00005ff0ffbffffffffff
    67fffffff81a1f80c007bcffffffffffffff 09fffffff01c0f00001e7fffffffffffffff 01ffffffc0700200003e7ffffffffffffc78
    00403fffe07e000002063fffffffffff0180 01001ffff87f00000614fffffffffffe0380 00000ffffeffc0000f3fffffffffffff8300
    000007ffffff4000037fffffffffffff0200 000001fffffce00003ffffffffffffff0000 000003ffffff000000fff5e7fffffffe0000
    000003fffff000000fade0e7fffffffc4000 000003ffffe000000712aff3ffffff708000 000001ffff8000000f025ff3fffffe200000
    000001ffffc0000000f003ffffffff130000 0000007fff00000007f003ffffffff280000 0000001ffe0000000ffeffffffffff800000
    0000003f810000001fffffe7ffffff800000 0000000f810000003ffffdfbffffff000000 00000007800000003ffffdff1ffffe800000
    00400003884000007ffffefe07e7e0000000 00000001f83c00003ffffe7e07c3c0800000 000000005c0000007fffff780701e0800000
    000000000e0100007fffffc00301f0c00000 00000000023900003ffffff0030160000000 00000000017f00001ffffff0008100600000
    00000000007fc0000f3ffff0000082000000 00000000007ff000000fffe0000126000000 0000000000fff000000fff8000008ec00000
    0000000000fffc00000fff800000ce860000 0000000001ffff800007ff0000004003c000 0000000000ffffc00007ff0000002800e000
    00000000007fffc00007ff00000000001080 00000000007fff800003ff00000000000000 00000000003fff000007ff100000002c0000
    00000000001fff000007ff300000007ec001 00000000000fff000007fc300000007fe000 00000000000fff000003fc60000003fff020
    00000000000ff8000003fc60000007fff800 00000000000ff8000003f800000007fff800 00000000001ff0000001f800000003fff800
    00000000001fe0000001f000000003f7f800 00000000001fe0000000800000000303f000 00000000001f80000000000000000000f000
    00000000001e000000000000000000000002 00000000001c000000000000000000002004 00000000001c000000000000000000000018
    000000000038000000000000000000000000 000000000038000000000000000000000000 000000000010800000000000000000000000
    000000000008000000000000000000000000 000000000000000000000000000000000000`.trim().split(/\s+/);
  const TRAVEL = 2250, ARRIVAL = 1050, HOLD = 2600, SINGAPORE = [103.8198, 1.3521];

  /* A line that cannot be read, and a place already listed, are left out. */
  const read = text => {
    const seen = new Set(), places = [];
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim() || line.startsWith('#')) continue;
      const [name, country, lon, lat, ...rest] = line.split('\t').map(s => s.trim());
      const x = lon ? Number(lon) : NaN, y = lat ? Number(lat) : NaN;
      if (!name || rest.length || !(Math.abs(x) <= 180) || !(Math.abs(y) <= 90) || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase()); places.push({ name, country, at: [x, y] });
    }
    return places;
  };
  if (typeof document === 'undefined') { module.exports = { read, LAND }; return; }  // for the test

  const section = document.getElementById('about'), canvas = section?.querySelector('.journey-map'), ctx = canvas?.getContext('2d');
  if (!ctx || typeof ResizeObserver === 'undefined' || typeof IntersectionObserver === 'undefined') return;
  const target = section.querySelector('.journey-target'), [name, country] = target.children;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const back = document.createElement('canvas'), ground = back.getContext('2d'), veil = document.createElement('canvas'), cover = veil.getContext('2d');
  let places = [], index = 0, elapsed = TRAVEL, playing = false, last = null, frame = 0, rising = true;
  let visible = false, entered = false, paused = false, w = 0, h = 0, map = {};

  /* The Boardroom view uses the same map in ink that reads on paper. */
  const COLOURS = {
    terminal: { land: 'rgba(32,158,108,.29)', place: 'rgba(19,194,126,.4)', route: 'rgba(16,180,121,.24)', signal: 'rgba(57,243,168,.78)', head: '#70efb4', wave: 'rgba(61,225,156,.6)', arrival: '#53e9a4', home: '#50daa0', halo: 'rgba(55,205,141,.38)' },
    boardroom: { land: 'rgba(40,110,82,.24)', place: 'rgba(14,110,76,.5)', route: 'rgba(14,110,76,.3)', signal: 'rgba(11,101,70,.85)', head: '#0b6546', wave: 'rgba(11,101,70,.55)', arrival: '#0b6546', home: '#85560b', halo: 'rgba(133,86,11,.45)' },
  };
  const ink = () => COLOURS[document.documentElement.dataset.view] ?? COLOURS.terminal;
  /* ---- Drawing. The land and the places are drawn once for each size, and only the signal moves. At rest there is only the map. ---- */
  const project = ([lon, lat]) => [map.x + (lon + 180) / 360 * map.w, map.y + (82 - lat) / 140 * map.h];
  const dot = (c, [x, y], r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const ring = ([x, y], r, colour) => { ctx.strokeStyle = colour; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
  const paint = () => {
    const cell = map.w / 144, r = Math.max(.55, Math.min(1.6, cell * .23));
    ground.clearRect(0, 0, w, h);
    LAND.forEach((row, j) => { for (let i = 0; i < 144; i++) if (parseInt(row[i >> 2], 16) & (8 >> (i % 4))) dot(ground, [map.x + (i + .5) * cell, map.y + (j + .5) * map.h / 56], r, ink().land); });
    for (const p of places) dot(ground, project(p.at), Math.max(1.2, r * 1.35), ink().place);
    /* The land steps back from the words. The heading and the space between the columns stay black: the veil takes the land and the signal out of them. */
    const home = section.getBoundingClientRect(), box = e => { const b = e.getBoundingClientRect(); return { x: b.left - home.left, y: b.top - home.top, right: b.right - home.left, bottom: b.bottom - home.top }; };
    const [one, two] = [...section.querySelector('.resume').children].map(box), title = box(section.querySelector('h2'));
    const band = (c, down, from, to, soft, strength) => {  // black from one line to the other, then softly nothing
      const start = from - soft, long = to - from + 2 * soft, shade = down ? c.createLinearGradient(0, start, 0, start + long) : c.createLinearGradient(start, 0, start + long, 0);
      for (const [at, k] of [[0, 0], [.5, .5], [1, 1]].map(([s, k]) => [s * soft / long, k * strength])) { shade.addColorStop(at, `rgba(0,0,0,${k})`); shade.addColorStop(1 - at, `rgba(0,0,0,${k})`); }
      c.fillStyle = shade; if (down) c.fillRect(0, start, w, long); else c.fillRect(start, 0, long, h);
    };
    ground.save(); ground.globalCompositeOperation = 'destination-out'; band(ground, true, one.y + 20, Math.max(one.bottom, two.bottom) - 20, 70, .35); ground.restore();
    cover.clearRect(0, 0, w, h); band(cover, true, -99, title.bottom + (one.y - title.bottom) * .6, 42, 1);
    if (two.x > one.right) band(cover, false, one.right - 20, two.x + 20, 48, 1);
  };
  /* The words live by the same clock as the signal: they rise at launch, brighten with the pulse and dissolve while the map rests. */
  const speak = () => {
    const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, since = elapsed - TRAVEL, rest = since - ARRIVAL;
    const shown = !playing ? 1 : rest > 0 ? 1 - ease((rest - 300) / 1900) : rising ? ease(elapsed / 420) : 1;
    const glow = playing && since > 0 ? ease(since / 140) * (1 - ease((since - 140) / (ARRIVAL - 140))) : 0;
    target.style.setProperty('--shown', shown.toFixed(3)); target.style.setProperty('--glow', (1 + .4 * glow).toFixed(3));
  };
  const draw = () => {
    if (!w || !h || !places.length) return;
    ctx.clearRect(0, 0, w, h); ctx.drawImage(back, 0, 0, w, h);
    const a = project(SINGAPORE), b = project(places[index].at), dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
    const top = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - Math.min(map.h * .3, Math.max(12, dx * .17 + dy * .1))];
    const along = t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * top[k] + t * t * b[k]);
    const progress = Math.min(1, elapsed / TRAVEL), from = Math.min(1, Math.max(0, elapsed / TRAVEL - .3));
    if (playing && elapsed < TRAVEL + ARRIVAL) {
      const landed = Math.max(0, elapsed - TRAVEL) / ARRIVAL, left = 1 - landed;
      ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(...top, ...b);
      ctx.save(); ctx.globalAlpha = left; ctx.strokeStyle = ink().route; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); for (let i = 0; i <= 35; i++) ctx.lineTo(...along(from + (progress - from) * i / 35));
      ctx.strokeStyle = ink().signal; ctx.lineWidth = 1.4; if (from < 1) ctx.stroke();  // the tail runs into the place and is gone
      dot(ctx, along(progress), 2.4, ink().head);
      if (landed) { ring(b, 3 + landed * 13, ink().wave); dot(ctx, b, 2.5, ink().arrival); }
      ctx.restore();
    }
    dot(ctx, a, 3, ink().home); ring(a, 6, ink().halo);
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(veil, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
  };
  const measure = () => {
    w = section.clientWidth; h = section.clientHeight; if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const [c, k] of [[canvas, ctx], [back, ground], [veil, cover]]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); k.setTransform(dpr, 0, 0, dpr, 0, 0); }
    map = { w: w * .98, h: Math.min(h * .91, w * .98 * .47) }; map.x = (w - map.w) / 2; map.y = (h - map.h) / 2;
    paint(); draw();
  };

  /* ---- One place after another, only while the section is seen. The helix's Pause button pauses this too. ---- */
  const may = () => places.length && visible && !document.hidden && !reduced.matches && !paused;
  const show = (i, roll) => {
    index = i % places.length; const p = places[index];
    name.textContent = p.name; country.textContent = p.country === p.name ? '' : p.country;
    if (roll) { target.classList.remove('roll'); void target.offsetWidth; target.classList.add('roll'); }
  };
  const settle = () => { cancelAnimationFrame(frame); playing = false; last = null; elapsed = TRAVEL; draw(); speak(); };
  const tick = now => {
    if (!may()) return settle();
    const resting = elapsed >= TRAVEL + ARRIVAL;
    elapsed += last === null ? 0 : Math.min(80, now - last); last = now;
    if (elapsed >= TRAVEL + ARRIVAL + HOLD) return start(true);
    if (!resting) draw();  // the map at rest is drawn once
    speak(); frame = requestAnimationFrame(tick);
  };
  const start = (next, launch = next) => { settle(); if (!may()) return; if (next) show(index + 1, true); rising = launch; elapsed = 0; playing = true; speak(); frame = requestAnimationFrame(tick); };
  const update = () => { if (may()) start(false); else settle(); };

  fetch(canvas.dataset.places).then(r => { if (!r.ok) throw Error('no places'); return r.text(); }).then(text => {
    places = read(text); if (!places.length) return;
    show(0, false); measure(); new ResizeObserver(measure).observe(section);
    new IntersectionObserver(seen => { visible = seen.at(-1).isIntersecting; if (visible && may()) { start(entered, true); entered = true; } else settle(); }, { threshold: .05 }).observe(section);
    document.addEventListener('visibilitychange', update); reduced.addEventListener?.('change', update);
    addEventListener('edwardcher:view', measure);
    document.addEventListener('edwardcher:motion', e => { paused = Boolean(e.detail?.paused); update(); });
  }).catch(() => {});
})();

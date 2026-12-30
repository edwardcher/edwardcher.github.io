/* The homepage DNA: a word helix that rises from the coffee mug. Dependency-free.
   Words and chapters come from wordcloud.json (data/homepage/dna.toml). The canvas is decorative;
   the chapter's title and description are real text in the page. */
(() => {
  const canvas = document.getElementById('identity-helix'), ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 760px)');
  const note = document.querySelector('[data-dna]'), find = name => note?.querySelector(`[data-dna-${name}]`);
  const title = find('title'), summary = find('summary'), controls = find('controls'), pause = find('pause');
  const segments = [...(note?.querySelectorAll('[data-dna-chapter]') ?? [])];
  const mug = document.querySelector('.hero-mug');

  /* ---- Chapters: one clock decides the words, the note and the progress. ---- */
  const CHAPTER = 20000, DECODE = 700, WAVE = 240;  // a 240 ms cascade, then 460 ms for each row
  let chapters = [], short = {}, chapter = 0, clock = 0, decoding = false, paused = false;
  const moving = () => !paused && !reduced.matches;
  const choose = (index, decode = moving()) => {
    chapter = (index + chapters.length) % chapters.length; clock = 0; decoding = decode;
    title.textContent = chapters[chapter].name; summary.textContent = chapters[chapter].summary;
    segments.forEach((s, i) => { if (i === chapter) s.setAttribute('aria-current', 'true'); else s.removeAttribute('aria-current'); });
  };
  const progress = () => segments.forEach((s, i) => s.style.setProperty('--done', i < chapter ? 1 : i > chapter ? 0 : reduced.matches ? 1 : clock / CHAPTER));

  /* ---- Layout, measured only when something changes size. ---- */
  const TURN = Math.PI * 2, FONT = 'ui-monospace, Menlo, monospace';
  let w = 0, h = 0, dpr = 1, rotation = 0, place = {};
  const measure = () => {
    const box = canvas.getBoundingClientRect(); w = box.width; h = box.height; if (w < 1 || h < 1) return;
    dpr = Math.min(devicePixelRatio || 1, 3);
    const width = Math.round(w * dpr), height = Math.round(h * dpr);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cup = mug?.getBoundingClientRect(), text = note?.getBoundingClientRect(); let radius = Math.min(w * .22, 92);
    // The mug's body is not centred in its picture, because of the handle.
    const mouth = cup?.width ? { x: cup.left - box.left + cup.width * .448, half: cup.width * .20 } : { x: w * .26, half: radius * .3 };
    const mirrored = narrow.matches, axis = mirrored ? mouth.x : w * .26;
    if (mirrored) radius = Math.min(radius, w - axis - 6);
    // The words end where the note begins. Below them the strands narrow into the mug.
    const beside = text && text.top < box.bottom && text.bottom > box.top + h / 2;
    const end = beside ? text.top - box.top - 26 : h - (mirrored ? cup.width * 1.45 : Math.min(96, h * .18));
    const count = Math.max(5, Math.min(17, Math.floor(end / (mirrored ? 30 : 29)) + 1)), pitch = end / (count - 1);
    place = { radius, axis, mouth, mirrored, end, count, pitch, tail: Math.max(2, Math.round((h - 5 - end) / pitch)), edge: mirrored ? axis - radius - 14 : axis + radius + 14 };
    place.room = mirrored ? place.edge - 2 : w - place.edge - 14;
  };

  /* A shorter helix shows fewer rows. The conviction and the strong words stay, in order. */
  const rows = count => {
    const { words, conviction, strong } = chapters[chapter], keep = new Set([words.indexOf(conviction), ...strong.map(s => words.indexOf(s))].slice(0, count));
    for (let step = words.length; keep.size < count && step >= 1; step /= 2) for (let i = 0; i < words.length && keep.size < count; i += step) keep.add(Math.floor(i));
    return [...keep].sort((a, b) => a - b).map(i => words[i]);
  };
  // A quick terminal decode, the same every time: no random source and no flashes.
  const GLYPHS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const scramble = (word, amount, row) => {
    if (amount >= 1) return word;
    const solved = Math.floor(word.length * Math.max(0, amount)), step = Math.floor(clock / 38);
    return Array.from(word, (c, i) => i < solved || c === ' ' ? c : GLYPHS[((step * 13 + row * 7 + i * 19) ^ (i * 31 + row * 17)) % GLYPHS.length]).join('');
  };

  /* ---- Drawing ---- */
  const rung = (y, axis, radius, phase, strength, scale, focus) => {
    const z = Math.cos(phase), dx = Math.sin(phase) * radius, [front, back, depth] = z >= 0 ? [axis + dx, axis - dx, z] : [axis - dx, axis + dx, -z];
    const dot = (x, size, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, size, 0, TURN); ctx.fill(); };
    const size = d => (1.7 + (d + 1) * 1.45) * scale, glow = d => (.28 + (d + 1) * .32) * strength;
    if (Math.abs(front - back) > .5) {
      const line = ctx.createLinearGradient(back, 0, front, 0);
      line.addColorStop(0, `rgba(0,237,138,${(.22 - .06 * depth + focus) * strength})`); line.addColorStop(1, `rgba(0,245,145,${(.32 + .20 * depth + focus) * strength})`);
      ctx.strokeStyle = line; ctx.lineWidth = 1 + .25 * depth; ctx.beginPath(); ctx.moveTo(back, y); ctx.lineTo(front, y); ctx.stroke();
    }
    dot(back, size(-depth), `rgba(0,205,122,${glow(-depth)})`);
    dot(front, size(depth) + 1.1, '#000'); dot(front, size(depth), `rgba(0,245,145,${glow(depth)})`);
    dot(front - size(depth) * .28, size(depth) * .32, `rgba(214,255,234,${.5 * depth * strength})`);
  };
  const label = (word, i, y, phase, amount) => {
    const { conviction, strong } = chapters[chapter], white = word === conviction, bold = white || strong.includes(word);
    const top = Math.min(bold ? 20 : 17.5, place.pitch * .64), set = px => { ctx.font = `${bold ? 'bold ' : ''}${px}px ${FONT}`; };
    // Never squeeze a word. Prefer a shorter form to a small one, and a small one to nothing.
    const tries = [[word, 14.5], [short[word], 12], [word, 11]];
    for (const [text, least] of tries) {
      if (!text) continue;
      set(10); const px = Math.min(top, place.room / ctx.measureText(text).width * 10); if (px < Math.min(least, top)) continue;
      set(px); ctx.textAlign = place.mirrored ? 'right' : 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = white && amount >= 1 ? 'rgba(242,248,245,.98)' : bold ? `rgba(72,240,158,${.94 + .06 * Math.sin(phase) ** 2})` : `rgba(80,235,160,${.72 + .14 * Math.sin(phase) ** 2})`;
      ctx.fillText(scramble(text, amount, i), place.edge, Math.round((y + 1) * dpr) / dpr); return;
    }
  };
  const render = () => {
    if (w < 1 || h < 1 || !chapters.length) return;
    ctx.clearRect(0, 0, w, h);
    const { radius, axis, mouth, end, count, pitch, tail } = place, words = rows(count);
    const sharp = y => (Math.round(y * dpr) + .5) / dpr;
    for (let i = 0; i < count; i++) {
      const y = sharp(i * pitch), phase = i * .37 + rotation;
      const amount = decoding ? Math.min(1, Math.max(0, (clock - i / (count - 1) * WAVE) / (DECODE - WAVE))) : 1;
      rung(y, axis, radius, phase, 1, 1, words[i] === chapters[chapter].conviction && amount >= 1 ? .16 : 0);
      label(words[i], i, y, phase, amount);
    }
    for (let k = 1; k <= tail; k++) {  // the steam: it leaves the mug and opens into the helix
      const t = k / tail, bend = t * t * (3 - 2 * t);
      rung(sharp(end + (h - 5 - end) * t), axis + (mouth.x - axis) * bend, radius + (mouth.half - radius) * bend, (count - 1 + k) * .37 + rotation, 1 - .55 * t, 1 - .45 * t, 0);
    }
    progress();
  };

  /* ---- Motion: only while the helix can be seen. ---- */
  let raf = 0, last = null, seen = true;
  const tick = now => {
    raf = 0;
    const passed = last === null ? 0 : Math.min(100, Math.max(0, now - last)); last = now;
    rotation += passed * .00072; clock += passed;  // .012 a frame at 60 Hz, at the same pace on every display
    if (clock >= CHAPTER) choose(chapter + 1); else if (clock >= DECODE) decoding = false;
    render(); raf = requestAnimationFrame(tick);
  };
  const update = () => {
    cancelAnimationFrame(raf); raf = 0; last = null; if (!moving()) decoding = false;
    measure(); render();
    if (chapters.length && moving() && !document.hidden && seen && w >= 1) raf = requestAnimationFrame(tick);
  };
  const settle = () => { if (pause) { pause.hidden = reduced.matches; pause.textContent = paused ? 'Resume' : 'Pause'; pause.setAttribute('aria-label', `${pause.textContent} the animations`); } update(); };

  find('next')?.addEventListener('click', () => { choose(chapter + 1); update(); });
  segments.forEach((s, i) => s.addEventListener('click', () => { choose(i); update(); }));
  pause?.addEventListener('click', () => { paused = !paused; settle(); document.dispatchEvent(new CustomEvent('edwardcher:motion', { detail: { paused } })); });  // the map behind About me follows
  for (const m of [reduced, narrow]) m.addEventListener?.('change', settle);
  for (const e of ['resize', 'pageshow', 'load']) window.addEventListener(e, update, { passive: true });
  document.addEventListener('visibilitychange', update); document.fonts?.ready.then(update);
  if (typeof ResizeObserver !== 'undefined') { const watch = new ResizeObserver(update); watch.observe(canvas); if (mug) watch.observe(mug); }
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; update(); }).observe(canvas);

  fetch(canvas.dataset.wordsUrl).then(r => { if (!r.ok) throw Error('no vocabulary'); return r.json(); })
    .then(data => { if (!Array.isArray(data.chapters) || !note) return; chapters = data.chapters; short = data.short; choose(0, false); controls.hidden = false; settle(); })
    .catch(() => {});  // The note still shows its first chapter.
})();

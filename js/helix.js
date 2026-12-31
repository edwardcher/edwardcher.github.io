/* The homepage DNA: a word helix that rises from the coffee mug. Dependency-free.
   Words and chapters come from wordcloud.json (data/homepage/dna.toml). The canvas is decorative;
   the chapter's title and description are real text in the page. */
(() => {
  const canvas = document.getElementById('identity-helix'), ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 760px)');
  // Phones held either way, and touch tablets held upright. site.css uses the same conditions.
  const phone = matchMedia('(max-width: 760px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape) and (pointer: coarse)');
  const tablet = matchMedia('(min-width: 761px) and (max-width: 1159px) and (orientation: portrait) and (pointer: coarse)');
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
    const mirrored = narrow.matches, few = phone.matches && cup?.width > 0, slim = cup?.width > 0 && !mirrored && (few || tablet.matches);
    if (slim) radius = Math.min(w * .14, 48);  // A slimmer strand leaves room for every word.
    const axis = mirrored ? mouth.x : slim ? radius + 8 : w * .26;
    if (mirrored) radius = Math.min(radius, w - axis - 6);
    // The words end where the note begins. Below them the strands narrow into the mug.
    const beside = text && text.top < box.bottom && text.bottom > box.top + h / 2;
    // On phones and tablets the last strand rests just above the rim, which is 15% down the mug's picture at every size.
    const floor = few || slim ? Math.min(h - 3, cup.top - box.top + cup.height * .15 - 4) : h - 5;
    const end = few ? floor - cup.width - 14 : slim ? floor - 91 : beside ? text.top - box.top - 26 : h - (mirrored ? cup.width * 1.45 : Math.min(96, h * .18));
    // A phone shows five words close to the mug. A small tablet held upright shows more when they fit.
    const count = few ? innerWidth > innerHeight ? 5 : Math.max(5, Math.min(9, Math.floor((end - 20) / 36) + 1)) : Math.max(5, Math.min(17, Math.floor(end / (mirrored ? 30 : 29)) + 1));
    const start = few ? Math.max(20, end - (count - 1) * (innerWidth > innerHeight ? 34 : 42)) : 0, pitch = (end - start) / (count - 1);
    place = { radius, axis, mouth, mirrored, few, start, end, floor, count, pitch, tail: Math.max(few ? 3 : 2, Math.round((floor - end) / pitch)), edge: mirrored ? axis - radius - 14 : axis + radius + 14 };
    place.room = mirrored ? place.edge - 2 : w - place.edge - (slim ? 2 : 14);
  };

  /* A shorter helix shows fewer rows. The conviction and the strong words stay, in order. */
  const rows = count => {
    const { words, conviction, strong } = chapters[chapter], keep = new Set([words.indexOf(conviction), ...strong.map(s => words.indexOf(s))].slice(0, count));
    for (let step = words.length; keep.size < count && step >= 1; step /= 2) for (let i = 0; i < words.length && keep.size < count; i += step) keep.add(Math.floor(i));
    return [...keep].sort((a, b) => a - b).map(i => words[i]);
  };
  /* A phone shows few words at a time. The conviction stays and the others take turns, so that a chapter still
     shows all seventeen. Returns the words and the time since they changed. Without motion, the words above stay. */
  const turn = count => {
    if (!place.few || reduced.matches) return [rows(count), clock];
    const { words, conviction } = chapters[chapter], others = words.filter(word => word !== conviction), each = count - 1;
    const turns = Math.ceil(others.length / each), span = CHAPTER / turns, now = Math.min(turns - 1, Math.floor(clock / span));
    const shown = new Set([conviction, ...Array.from({ length: each }, (_, i) => others[(now + i * turns) % others.length])]);
    return [words.filter(word => shown.has(word)), clock - now * span, now > 0];
  };
  // A quick terminal decode, the same every time: no random source and no flashes.
  const GLYPHS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const scramble = (word, amount, row) => {
    if (amount >= 1) return word;
    const solved = Math.floor(word.length * Math.max(0, amount)), step = Math.floor(clock / 38);
    return Array.from(word, (c, i) => i < solved || c === ' ' ? c : GLYPHS[((step * 13 + row * 7 + i * 19) ^ (i * 31 + row * 17)) % GLYPHS.length]).join('');
  };

  /* ---- Drawing. The Boardroom view draws the same helix in deep jade ink on paper; only the colours differ. ---- */
  const COLOURS = {
    terminal: { line: '0,237,138', near: '0,245,145', far: '0,205,122', rim: '#000', shine: '214,255,234', conviction: 'rgba(242,248,245,.98)', bold: '72,240,158', word: '80,235,160', soft: .72, gain: 1 },
    boardroom: { line: '8,92,62', near: '5,88,60', far: '52,112,88', rim: '#fafaf7', shine: '226,244,233', conviction: '#866118', active: '184,139,53', bold: '4,74,50', word: '10,84,58', soft: .92, gain: 1.7 },
  };
  const ink = () => COLOURS[document.documentElement.dataset.view] ?? COLOURS.terminal;
  const rung = (y, axis, radius, phase, strength, scale, focus) => {
    const c = ink();
    const z = Math.cos(phase), dx = Math.sin(phase) * radius, [front, back, depth] = z >= 0 ? [axis + dx, axis - dx, z] : [axis - dx, axis + dx, -z];
    const dot = (x, size, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, size, 0, TURN); ctx.fill(); };
    const size = d => (1.7 + (d + 1) * 1.45) * scale, glow = d => (.28 + (d + 1) * .32) * strength;
    if (Math.abs(front - back) > .5) {
      const line = ctx.createLinearGradient(back, 0, front, 0);
      line.addColorStop(0, `rgba(${c.line},${(.22 - .06 * depth + focus) * strength * c.gain})`); line.addColorStop(1, `rgba(${c.near},${(.32 + .20 * depth + focus) * strength * c.gain})`);
      ctx.strokeStyle = line; ctx.lineWidth = 1 + .25 * depth; ctx.beginPath(); ctx.moveTo(back, y); ctx.lineTo(front, y); ctx.stroke();
    }
    const active = focus && c.active ? `rgba(${c.active},${strength})` : null;  // the word that matters most may have nodes of its own colour
    dot(back, size(-depth), active ?? `rgba(${c.far},${glow(-depth)})`);
    dot(front, size(depth) + 1.1, c.rim); dot(front, size(depth), active ?? `rgba(${c.near},${glow(depth)})`);
    dot(front - size(depth) * .28, size(depth) * .32, `rgba(${c.shine},${.5 * depth * strength})`);
  };
  const label = (word, i, y, phase, amount) => {
    const c = ink(), { conviction, strong } = chapters[chapter], white = word === conviction, bold = white || strong.includes(word);
    const top = Math.min(bold ? 20 : 17.5, place.pitch * .64), set = px => { ctx.font = `${bold ? 'bold ' : ''}${px}px ${FONT}`; };
    // Never squeeze a word. Prefer a shorter form to a small one, and a small one to nothing.
    const tries = [[word, 14.5], [short[word], 12], [word, 11]];
    for (const [text, least] of tries) {
      if (!text) continue;
      set(10); const px = Math.min(top, place.room / ctx.measureText(text).width * 10); if (px < Math.min(least, top)) continue;
      set(px); ctx.textAlign = place.mirrored ? 'right' : 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = white && amount >= 1 ? c.conviction : bold ? `rgba(${c.bold},${.94 + .06 * Math.sin(phase) ** 2})` : `rgba(${c.word},${c.soft + .14 * Math.sin(phase) ** 2})`;
      ctx.fillText(scramble(text, amount, i), place.edge, Math.round((y + 1) * dpr) / dpr); return;
    }
  };
  const render = () => {
    if (w < 1 || h < 1 || !chapters.length) return;
    ctx.clearRect(0, 0, w, h);
    const { radius, axis, mouth, start, end, floor, count, pitch, tail } = place, [words, since, later] = turn(count);
    const sharp = y => (Math.round(y * dpr) + .5) / dpr;
    for (let i = 0; i < count; i++) {
      const y = sharp(start + i * pitch), phase = i * .37 + rotation, changed = later ? moving() && words[i] !== chapters[chapter].conviction : decoding;
      const amount = changed ? Math.min(1, Math.max(0, (since - i / (count - 1) * WAVE) / (DECODE - WAVE))) : 1;
      rung(y, axis, radius, phase, 1, 1, words[i] === chapters[chapter].conviction && amount >= 1 ? .16 : 0);
      label(words[i], i, y, phase, amount);
    }
    for (let k = 1; k <= tail; k++) {  // the steam: it leaves the mug and opens into the helix
      const t = k / tail, bend = t * t * (3 - 2 * t);
      rung(sharp(end + (floor - end) * t), axis + (mouth.x - axis) * bend, radius + (mouth.half - radius) * bend, (count - 1 + k) * .37 + rotation, 1 - .55 * t, 1 - .45 * t, 0);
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
  for (const m of [reduced, narrow, phone, tablet]) m.addEventListener?.('change', settle);
  for (const e of ['resize', 'pageshow', 'load', 'edwardcher:view']) window.addEventListener(e, update, { passive: true });
  // Safari reports a rotation before the page has its new shape, so measure again once it has been laid out.
  window.addEventListener('orientationchange', () => { update(); setTimeout(update, 350); }, { passive: true });
  document.addEventListener('visibilitychange', update); document.fonts?.ready.then(update);
  if (typeof ResizeObserver !== 'undefined') { const watch = new ResizeObserver(update); watch.observe(canvas); if (mug) watch.observe(mug); }
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; update(); }).observe(canvas);

  fetch(canvas.dataset.wordsUrl).then(r => { if (!r.ok) throw Error('no vocabulary'); return r.json(); })
    .then(data => { if (!Array.isArray(data.chapters) || !note) return; chapters = data.chapters; short = data.short; choose(0, false); controls.hidden = false; settle(); })
    .catch(() => {});  // The note still shows its first chapter.
})();

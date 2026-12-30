/* Workbench viewer. The stories are already in the page; this only decides which are shown, where and in what order. */
'use strict';
(() => {
const SET = 4;
/* First story of each set. The last set overlaps the one before it, so it is always full. */
const setStarts = n => [...new Set(Array.from({ length: Math.ceil(n / SET) }, (_, i) => Math.min(i * SET, Math.max(0, n - SET))))];
const setOf = (i, starts) => starts.reduce((found, start, p) => start <= i ? p : found, 0);
const setMembers = (start, n) => Array.from({ length: Math.min(SET, n) }, (_, i) => start + i);
const matches = (text, query) => { const t = text.toLowerCase(); return query.trim().toLowerCase().split(/\s+/).every(term => t.includes(term)); };
if (typeof module !== 'undefined' && module.exports) { module.exports = { setStarts, setOf, setMembers, matches }; return; }

const viewer = document.querySelector('[data-workbench-viewer]');
if (!viewer) return;
const find = name => viewer.querySelector(`[data-wb-${name}]`);
const grid = find('stories'), lane = find('lane'), controls = find('controls'), pager = find('pager'), searchRow = find('search'), empty = find('empty');
const input = searchRow.querySelector('input'), [back, forward] = viewer.querySelectorAll('[data-wb-turn]');
const stories = [...grid.querySelectorAll('.wb-story')].map(node => {
  const part = name => node.querySelector('.wb-' + name)?.textContent.trim() ?? '';
  return { node, title: part('title'), text: ['title', 'summary', 'description', 'app-name'].map(part).join(' '), select: node.querySelector('.wb-select'), cover: node.querySelector('.wb-cover') };
});
const total = stories.length;
if (!total) { empty.textContent = 'No stories yet.'; empty.hidden = false; return; }

const starts = setStarts(total), stacked = matchMedia('(max-width: 780px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let view = 'showcase', page = 0, order = setMembers(0, total), roller = null; // order[0] is the featured story
/* A set keeps the arrangement it was left in. */
const arranged = new Map(), setAt = p => arranged.get(p) ?? setMembers(starts[p], total);

function place({ node, select }, as) {
  node.hidden = as === 'none';
  node.classList.toggle('is-row', as === 'row');
  node.classList.toggle('is-tile', as === 'tile');
  select.hidden = as === 'feature' || as === 'none';
}
function render() {
  const showcase = view === 'showcase';
  for (const button of viewer.querySelectorAll('[data-wb-view]')) button.setAttribute('aria-pressed', String(button.dataset.wbView === view));
  grid.classList.toggle('is-landscape', !showcase);
  pager.hidden = !showcase || total < 2; searchRow.hidden = showcase; lane.hidden = !showcase || total < 2 || !stacked.matches;
  empty.hidden = true;
  if (showcase) {
    stories.forEach((story, i) => place(story, i === order[0] ? 'feature' : order.includes(i) ? 'row' : 'none'));
    // The document order is the reading order. The lane itself stays put, so a thumb on the ball is never interrupted.
    lane.before(stories[order[0]].node); lane.after(...order.slice(1).map(i => stories[i].node));
    arranged.set(page, order);
    find('range').textContent = stacked.matches ? `${order[0] + 1} of ${total} stories` : `${starts[page] + 1}–${starts[page] + order.length} of ${total} stories`;
    const at = stacked.matches ? order[0] : page, held = document.activeElement;
    back.disabled = at === 0; forward.disabled = at === (stacked.matches ? total : starts.length) - 1;
    if (held === back && back.disabled) forward.focus(); else if (held === forward && forward.disabled) back.focus();
    roller?.sync();
  } else {
    let shown = 0;
    stories.forEach((story, i) => { const hit = matches(story.text, input.value); shown += hit; place(story, hit ? 'tile' : 'none'); });
    grid.append(...stories.map(story => story.node));
    find('results').textContent = `${shown} of ${total}`; empty.hidden = shown > 0;
  }
  stories.forEach(({ select }, i) => i === order[0] ? select.setAttribute('aria-current', 'true') : select.removeAttribute('aria-current'));
}
/* Bring a story to the feature. Within the set it trades places; otherwise its own set opens around it. */
function show(i) {
  const slot = order.indexOf(i);
  if (slot > 0) { order = [...order]; [order[0], order[slot]] = [i, order[0]]; }
  else if (slot < 0) { page = setOf(i, starts); order = [i, ...setMembers(starts[page], total).filter(other => other !== i)]; }
  render();
}
function change(next) { view = next; render(); }
function choose(i) {
  const fromLandscape = view === 'landscape';
  view = 'showcase'; show(i);
  const { node, cover } = stories[i];
  cover.focus({ preventScroll: true });
  if (fromLandscape || stacked.matches) node.scrollIntoView({ block: 'start', behavior: calm.matches ? 'instant' : 'smooth' });
}
/* The Roller moves one set beside each other, and one story on a phone, where a set does not fit on the screen. */
const go = p => { if (stacked.matches) show(p); else { page = starts.indexOf(p); order = setAt(page); render(); } };
/* The stories travel with the ball. While it turns, a strip of still copies, side by side, stands in for the live stories.
   Only the strip’s transform changes. When it stops the live stories are already in the same place underneath. */
const film = document.createElement('div'), strip = document.createElement('div'), frames = new Map();
film.className = 'wb-film'; strip.className = 'wb-strip'; film.setAttribute('aria-hidden', 'true'); film.inert = true; film.hidden = true; film.append(strip);
let pitch = 0;
function still(k) {
  const set = document.createElement('div'), members = stacked.matches ? [k] : setAt(k);
  set.className = 'wb-stories'; set.style.transform = `translateX(${k * pitch}px)`;
  set.append(...members.map((i, slot) => { const node = stories[i].node.cloneNode(true); place({ node, select: node.querySelector('.wb-select') }, slot ? 'row' : 'feature'); return node; }));
  strip.append(set); frames.set(k, set);
}
function roll(at, moving) {
  if (!moving) { if (!film.hidden) { film.hidden = true; viewer.classList.remove('is-rolling'); strip.replaceChildren(); frames.clear(); } return; }
  if (film.hidden) {
    const live = stacked.matches ? stories[order[0]].node : grid, gap = 20;
    pitch = live.offsetWidth + gap;
    film.style.cssText = `left:${live.offsetLeft}px;top:${live.offsetTop}px;width:${live.offsetWidth}px;height:${live.offsetHeight}px`;
    film.hidden = false; viewer.classList.add('is-rolling');
  }
  const last = (stacked.matches ? total : starts.length) - 1;
  for (let k = Math.max(0, Math.floor(at) - 1); k <= Math.min(last, Math.ceil(at) + 1); k++) if (!frames.has(k)) still(k);
  strip.style.transform = `translate3d(${-at * pitch}px,0,0)`;
}

/* The showcase keeps the height of its tallest story, so nothing below it moves and the Roller stays under the thumb. */
let measured = '';
function steady() {
  const width = view === 'showcase' ? grid.clientWidth : 0, key = width + (stacked.matches ? 'p' : 'd');
  if (key === measured || !width) { if (!width) measured = ''; return; }
  measured = key; (stacked.matches ? lane : controls).append(pager);
  grid.style.removeProperty('--wb-feature-height');
  for (const story of stories) place(story, 'feature');
  grid.classList.add('is-measuring');
  const tallest = Math.max(...stories.map(({ node }) => node.offsetHeight));
  grid.classList.remove('is-measuring');
  grid.style.setProperty('--wb-feature-height', tallest + 'px');
  render();
}

viewer.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.wbView) { change(button.dataset.wbView); steady(); }
  else if (button.dataset.wbTurn) {
    if (roller) roller.by(Number(button.dataset.wbTurn));
  } else if (button.classList.contains('wb-select')) { choose(stories.findIndex(story => story.select === button)); steady(); }
});
input.addEventListener('input', render);
viewer.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || view !== 'landscape' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault(); change('showcase'); steady(); viewer.querySelector('[data-wb-view="showcase"]').focus();
});

viewer.classList.add('is-ready'); controls.hidden = false;
/* A reader who opens a story comes back to the same view, story, search and place. The return link is an ordinary
   address, so this is remembered here, for this tab only, and used once. Nobody else arrives in the middle of a list. */
const KEY = 'edwardcher.workbench.place';
const keep = opened => { try { sessionStorage.setItem(KEY, JSON.stringify({ opened, view, query: input.value, order: order.map(i => stories[i].node.dataset.story), y: scrollY })); } catch { /* Private browsing. */ } };
function resume() {
  let kept = null;
  try { kept = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch { return; }
  const came = performance.getEntriesByType('navigation')[0]?.type;
  if (!kept || !(kept.opened || came === 'reload' || came === 'back_forward') || !Array.isArray(kept.order)) return;
  const back = kept.order.map(id => stories.findIndex(story => story.node.dataset.story === id)), p = starts.findIndex(start => setMembers(start, total).every(i => back.includes(i)));
  if (p >= 0 && back.length === order.length && !back.includes(-1)) { page = p; order = back; }
  view = kept.view === 'landscape' ? 'landscape' : 'showcase'; input.value = String(kept.query ?? '');
  if (came === 'navigate' && kept.y > 0) addEventListener('load', () => scrollTo({ top: kept.y, behavior: 'instant' }), { once: true });
}
let opened = false;
grid.addEventListener('click', event => { if (event.target.closest('a[href]')) opened = true; });
addEventListener('pagehide', () => keep(opened));
addEventListener('pageshow', event => { if (event.persisted) opened = false; });
resume();

viewer.append(film);
if (total > 1) roller = EdwardcherRoller(find('roller'), {
  position: () => stacked.matches ? order[0] : starts[page], total: () => total, step: () => stacked.matches ? 1 : SET,
  navigate: go, roll, label: 'Browse Workbench stories',
  describe: p => stacked.matches ? `${p + 1} of ${total}: ${stories[p].title}` : `Stories ${p + 1} to ${Math.min(p + SET, total)} of ${total}: ${setAt(starts.indexOf(p)).map(i => stories[i].title).join(', ')}`
});
render(); steady();
new ResizeObserver(steady).observe(viewer);
})();

/* Terminal or Boardroom: how a page looks. The address decides, and nothing else: with the flag ?boardroom a page is shown in the Boardroom
   view, and without it in the Terminal view. Nothing is remembered in the browser, and the system's light or dark setting is not consulted.
   This file runs before the first paint, so neither view flashes the other.

   Choosing a view changes the address without loading the page. In the Boardroom view, links to other pages of the site carry the flag; links to
   other sites, downloads and feeds do not. Pages and links keep their plain address in the source, and every page names it as canonical.

   A page offers only the views that its data-views names. An instrument with one look of its own keeps it, and still passes the flag on.
   The switch stands in the masthead beside Signature Search. Shift+T hides it and shows it again, and Help has the same setting. */
(() => {
  const html = document.documentElement, VIEWS = (html.dataset.views ?? '').split(' '), own = VIEWS.includes('boardroom');
  const FLAG = /(^|&)boardroom(?:=[^&]*)?(?=&|$)/;
  const flagged = search => FLAG.test(search.replace(/^\?/, ''));
  const bare = search => search.replace(/^\?/, '').replace(new RegExp(FLAG, 'g'), '').replace(/^&/, '');
  let view = flagged(location.search) ? 'boardroom' : 'terminal';
  try { for (const store of [localStorage, sessionStorage]) store.removeItem('edwardcher-view'); } catch { /* storage is refused: nothing to clear */ }

  /* The same address in the present view, with every other parameter and the fragment as they were. */
  function address(url) {
    const rest = bare(url.search);
    return url.origin + url.pathname + (view === 'boardroom' ? '?' + (rest ? rest + '&' : '') + 'boardroom' : rest ? '?' + rest : '') + url.hash;
  }
  /* A page of this site: not another site, not a download, not a feed, a picture or a file of data. */
  const page = url => /^https?:$/.test(url.protocol) && url.origin === location.origin && !/\.(?!html?$)[a-z0-9]{1,8}$/i.test(url.pathname);
  function carry(href) { try { const url = new URL(href, location.href); return page(url) ? address(url) : href; } catch { return href; } }

  const colour = () => { const m = document.querySelector('meta[name="theme-color"]'); if (m && own) { m.dataset.own ??= m.content; m.content = view === 'boardroom' ? '#103b30' : m.dataset.own; } };
  const apply = () => { if (own) html.dataset.view = view; colour(); };
  apply();
  const show = () => document.querySelectorAll('[data-view-choice]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewChoice === view)));
  const changed = () => { apply(); show(); dispatchEvent(new CustomEvent('edwardcher:view', { detail: view })); };

  /* A short crossfade between the two. The page itself is changed at once and once, inside the callback, and is live from the first frame:
     the picture above it takes no pointer, and a second click ends the fade at once, so nothing can be left behind. Reduced motion, a hidden
     page or a browser without view transitions changes at once. The look of the fade is in static/css/view-control.css. */
  let crossing = null;
  const change = swap => {
    crossing?.skipTransition();
    if (!own || !document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { swap(); return; }
    html.dataset.crossing = '';
    const now = crossing = document.startViewTransition(swap);
    now.ready.catch(() => { /* skipped: the new view is already in place */ });
    now.finished.finally(() => { if (crossing === now) { crossing = null; delete html.dataset.crossing; } });
  };
  function choose(next) {
    if (next !== 'boardroom' && next !== 'terminal' || next === view) return;
    view = next; history.replaceState(history.state, '', address(new URL(location.href)));
    change(() => {
      // The fold keeps its place: what the reader sees at the top stays there, although the letters of the two views differ in width.
      const at = document.elementsFromPoint(innerWidth / 2, Math.min(innerHeight / 3, 240)).find(e => e.closest('main') && !e.closest('[data-view-control]'));
      const before = at?.getBoundingClientRect().top;
      changed();
      if (at?.isConnected && scrollY > 0) { const moved = at.getBoundingClientRect().top - before; if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' }); }
    });
  }

  /* Links. The address is completed when a link is about to be used: by a pointer, a key, or a menu that copies it. */
  function complete(e) {
    const a = e.composedPath?.().find(n => n instanceof Element && n.matches('a[href],area[href]')); if (!a || a.hasAttribute('download') || a instanceof SVGElement) return;
    const href = a.getAttribute('href'); if (!href || href.startsWith('#')) return;
    const url = new URL(a.href); if (page(url) && flagged(url.search) !== (view === 'boardroom')) a.href = address(url);
  }
  for (const kind of ['pointerdown', 'focusin', 'contextmenu', 'dragstart', 'click', 'auxclick']) addEventListener(kind, complete, true);
  window.EdwardcherView = { carry, get current() { return view; } };

  /* A page that writes its own address (a filter, a step, a tab) says nothing about the view, so the view stays in it. */
  for (const name of ['pushState', 'replaceState']) {
    const native = history[name].bind(history);
    history[name] = (state, title, url) => native(state, title, url == null ? url : carry(new URL(url, location.href).href));
  }
  // Back and forward inside a page: an entry from before the switch has the other address. The reader's last choice stands, and the entry takes it.
  addEventListener('popstate', () => { if (flagged(location.search) !== (view === 'boardroom')) history.replaceState(history.state, '', location.href); });

  /* The switch in the masthead, to the left of Signature Search. Only a page that has both looks gets one, and only a browser that can use it.
     It is put in as soon as the masthead has been read, before the first paint. Shift+T takes it away and brings it back; the view stays. */
  const bar = document.createElement('div'); bar.className = 'view-switch'; bar.dataset.viewControl = ''; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Presentation'); bar.title = 'Presentation. Shift+T hides this switch.';
  for (const [id, name] of [['boardroom', 'Boardroom'], ['terminal', 'Terminal']]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.viewChoice = id; b.textContent = name; bar.append(b); }
  const place = () => {
    const search = own && document.querySelector('.ec-shell [data-site-search],.ec-unified-header .ec-unified-search,.ec-unified-header [data-site-search]');
    if (search && !bar.isConnected) { search.before(bar); show(); }
    return !own || bar.isConnected;
  };
  const watch = new MutationObserver(() => { if (place()) watch.disconnect(); }); watch.observe(html, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { place(); watch.disconnect(); document.querySelectorAll('.view-setting').forEach(c => { c.hidden = false; }); colour(); show(); });
  const toggle = () => { bar.hidden = !bar.hidden; if (bar.hidden && bar.contains(document.activeElement)) document.activeElement.blur(); };
  // It can also be slid: a stroke along the track chooses the side that it goes to.
  let from = null;
  bar.addEventListener('pointerdown', e => { from = e.clientX; });
  addEventListener('pointerup', e => { if (from === null) return; const way = e.clientX - from; from = null; if (Math.abs(way) > 18) choose(way > 0 ? 'terminal' : 'boardroom'); });
  addEventListener('pointercancel', () => { from = null; });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-view-choice]'); if (!b) return;
    choose(b.dataset.viewChoice);
  });

  /* Keys. Never while something is being typed, in an exercise or an instrument that reads the keyboard, or behind a dialog. */
  const typing = e => e.composedPath().some(n => n instanceof Element && n.matches('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox],iframe,[data-instrument]'));
  const busy = () => document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]),#exercise:not([hidden])');
  addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'T' && !e.repeat && bar.isConnected && !typing(e) && !busy()) { e.preventDefault(); e.stopImmediatePropagation(); toggle(); }
  }, true);
})();

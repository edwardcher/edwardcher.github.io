/* The two menus of the header. Each is a <details>, so it opens without this file; here are the second menus, the keys and what closes what.
   A name is a link and its chevron is a button: nothing opens because a pointer passed over it, so nothing closes for that reason either. */
(() => {
  const nav = document.querySelector('.site-nav'), menus = [...document.querySelectorAll('.site-menu')];
  if (!nav) return;
  const trigger = menu => menu.querySelector('summary'), panel = menu => menu.querySelector('.menu-panel'), subOf = more => more.nextElementSibling;
  const seen = el => el.getClientRects().length > 0, mores = [...nav.querySelectorAll('.menu-more')];
  const beside = () => nav.dataset.sub === 'beside';
  nav.dataset.ready = '';

  function fold(more, restore = false) {
    more.setAttribute('aria-expanded', 'false');
    if (restore) more.focus({ preventScroll: true });
  }
  function unfold(more) {
    for (const other of mores) if (other !== more) fold(other);
    more.setAttribute('aria-expanded', 'true'); fit(more.closest('.site-menu'));
  }
  function close(menu, restore = false) {
    menu.open = false; menu.querySelectorAll('.menu-more').forEach(m => fold(m));
    if (restore) trigger(menu).focus({ preventScroll: true });
  }
  /* The second menu stands to the right of the first; if the window ends there, to its left; and if there is no room on either side, or the
     window is a phone's, under its own row. The same rule holds at any browser zoom, because a zoomed window is a narrower one. */
  function fit(menu) {
    if (!menu?.open) return;
    const box = panel(menu), more = box.querySelector('.menu-more');
    nav.dataset.sub = 'inside'; delete nav.dataset.side;
    const at = box.getBoundingClientRect(), need = 292 + 12, rows = more ? subOf(more).children.length * 52 + 14 : 0;
    const top = more ? more.getBoundingClientRect().top : at.top, right = innerWidth - at.right >= need, left = at.left >= need;
    if (innerWidth > 760 && (right || left) && top + rows < innerHeight) { nav.dataset.sub = 'beside'; if (!right) nav.dataset.side = 'left'; }
    box.style.setProperty('--menu-room', Math.max(150, innerHeight - at.top - 12) + 'px');
  }
  addEventListener('resize', () => menus.forEach(fit));

  // Where am I: the entry for this page, the product it belongs to, and the menu that holds it.
  nav.querySelectorAll('a').forEach(a => {
    if (a.pathname !== location.pathname) return;
    a.setAttribute('aria-current', 'page');
    const menu = a.closest('.site-menu'); if (menu) menu.dataset.here = '';
    const parent = a.closest('.menu-sub')?.parentNode.querySelector('.menu-item'); if (parent) parent.dataset.here = '';
  });

  // What j and k move through: the second menu when the focus is in it and it stands apart, otherwise the rows that can be seen.
  const entries = menu => {
    const sub = beside() && document.activeElement?.closest?.('.menu-sub');
    return [...(sub || panel(menu)).querySelectorAll('a')].filter(a => seen(a) && (sub || !beside() || !a.closest('.menu-sub')));
  };
  for (const more of mores) more.addEventListener('click', () => { if (more.getAttribute('aria-expanded') === 'true') fold(more); else unfold(more); });
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) { menu.querySelectorAll('.menu-more').forEach(m => fold(m)); return; }
      for (const other of menus) if (other !== menu) close(other);
      fit(menu); panel(menu).scrollTop = 0;
    });
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => close(menu)));
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget) && !event.relatedTarget.closest('[data-view-choice]')) close(menu);
    });
  }
  // Changing the presentation is not leaving the menu.
  document.addEventListener('pointerdown', event => {
    if (event.target.closest?.('[data-view-choice]')) return;
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) close(menu);
  });
  // An old address, /#toolbox, opens the menu that now holds the Toolbox.
  if (location.hash === '#toolbox') { const menu = document.getElementById('toolbox'); if (menu) menu.open = true; }

  let lastG = 0;
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    const key = event.key, on = document.activeElement;
    const focused = menus.find(menu => menu.contains(on)), menu = focused?.open ? focused : menus.find(menu => menu.open);
    const take = () => { event.preventDefault(); event.stopImmediatePropagation(); }, go = a => { a?.focus({ preventScroll: true }); a?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    if (!menu) {
      if (focused && on === trigger(focused) && ['Enter', ' ', 'j', 'k', 'ArrowDown', 'ArrowUp', 'o'].includes(key)) {
        take(); focused.open = true; fit(focused);
        const items = entries(focused); go(['k', 'ArrowUp'].includes(key) ? items.at(-1) : items[0]);
      }
      return;
    }
    if (!['j', 'k', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter', 'o', 'h', 'l', 'g', 'G', 'Escape', 'q', 'm'].includes(key)) return;
    if (event.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (on?.matches?.('[data-view-choice]') && key === 'Enter') return;
    take();
    const row = menu.contains(on) ? on.closest('.menu-parent') : null, more = row?.querySelector('.menu-more'), inside = on?.closest?.('.menu-sub');
    if (key === 'Escape' && row && more.getAttribute('aria-expanded') === 'true') { fold(more, true); return; }
    if (['Escape', 'q', 'm'].includes(key)) { close(menu, true); return; }
    if (key === 'l' || key === 'ArrowRight') { if (row && !inside) { unfold(more); go(subOf(more).querySelector('a')); } return; }
    if (key === 'h' || key === 'ArrowLeft') { if (inside) fold(more, true); else if (more) fold(more); return; }
    const items = entries(menu), i = items.indexOf(on);
    if (key === 'Enter' || key === 'o') {
      if (on.matches?.('.menu-more')) { if (more.getAttribute('aria-expanded') === 'true') fold(more); else { unfold(more); go(subOf(more).querySelector('a')); } }
      else if (on.matches?.('a') && menu.contains(on)) on.click();
      else if (on === trigger(menu)) close(menu, true);
      else go(items[0]);
      return;
    }
    if (key === 'G') { go(items.at(-1)); lastG = 0; return; }
    if (key === 'g') { if (lastG && performance.now() - lastG < 600) { go(items[0]); lastG = 0; } else lastG = performance.now(); return; }
    lastG = 0;
    const step = ['j', 'ArrowDown'].includes(key) ? 1 : -1, from = i < 0 && on === more ? items.indexOf(row.querySelector('a')) : i;
    go(items[from < 0 ? (step > 0 ? 0 : items.length - 1) : (from + step + items.length) % items.length]);
  }, true);
})();

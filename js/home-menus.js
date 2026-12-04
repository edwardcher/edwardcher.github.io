/* Shared disclosure navigation; native links and Tab remain available. */
(() => {
  const menus = [...document.querySelectorAll('.home-toolbox')];
  const entries = menu => [...menu.querySelectorAll('.toolbox-entry')];
  const trigger = menu => menu.querySelector('summary');
  function close(menu, restore = false) {
    menu.open = false;
    if (restore) trigger(menu).focus({preventScroll:true});
  }
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      for (const other of menus) if (other !== menu) close(other);
      if (document.activeElement === trigger(menu) && menu.dataset.keyboardOpen === 'true') {
        entries(menu)[0]?.focus({preventScroll:true});
      }
      delete menu.dataset.keyboardOpen;
    });
    trigger(menu).addEventListener('pointerdown', () => delete menu.dataset.keyboardOpen);
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => close(menu, true)));
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) close(menu);
    });
  }
  document.addEventListener('pointerdown', event => {
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) close(menu);
  });
  let lastG=0;
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    const key = event.key;
    const focused = menus.find(menu => menu.contains(document.activeElement));
    const menu = focused?.open ? focused : menus.find(menu => menu.open);
    if (!menu) {
      if (focused && document.activeElement === trigger(focused) && ['Enter',' ','j','k','ArrowDown','ArrowUp','o'].includes(key)) {
        event.preventDefault(); event.stopImmediatePropagation();
        focused.open = true;
        const items = entries(focused);
        items[['k','ArrowUp'].includes(key) ? items.length-1 : 0]?.focus({preventScroll:true});
      }
      return;
    }
    if (!['j','k','ArrowDown','ArrowUp','Enter','o','h','l','g','G','Escape','q','m'].includes(key)) return;
    if (event.target.closest?.('input,textarea,select,[contenteditable]')) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (key === 'Escape' || key === 'q' || key === 'm') { close(menu,true); return; }
    const items = entries(menu), current = document.activeElement, i = items.indexOf(current);
    if (key === 'Enter' || key === 'o') {
      if (current.matches?.('a') && menu.contains(current)) current.click();
      else items[0]?.focus({preventScroll:true});
      return;
    }
    if (key === 'h' || key === 'l') return;
    if (key === 'G') {items.at(-1)?.focus();lastG=0;return;}
    if (key === 'g') {if(lastG&&performance.now()-lastG<600){items[0]?.focus();lastG=0;}else lastG=performance.now();return;}
    lastG=0;
    const step = ['j','ArrowDown'].includes(key) ? 1 : -1;
    const next = items[i < 0 ? (step > 0 ? 0 : items.length-1) : (i+step+items.length)%items.length];
    next?.focus({preventScroll:true});
    next?.scrollIntoView({block:'nearest',inline:'nearest'});
  }, true);
})();

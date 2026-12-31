/* One day on a hypothetical payment platform. The notice arrives at 09:00 and the fix needs until 21:00.
   Time passes in whole hours, and only when the team works. Nothing here is random. */

export const NOTICE = 9, FIRST_CHOICE = 10;
export const CONDITIONS = { harm: 3, fix: 12, separate: true };   // hours after the notice; fix null means none is coming
export const LOG_DAYS = { kept: 9, wanted: 30 };
export const TASKS = [
  { id: 'try', hours: 1, name: 'Try the closed route from outside' },
  { id: 'credentials', hours: 2, name: 'Replace both credentials the portal could reach' },
  { id: 'supplier', hours: 3, name: 'Test the supplier’s connection' },
  { id: 'logs', hours: 4, name: `Read the portal’s logs for the last ${LOG_DAYS.wanted} days` },
  { id: 'rebuild', hours: 5, name: 'Rebuild the portal from trusted sources' },
];

export function openDay(conditions = {}) {
  const c = { ...CONDITIONS, ...conditions }, fixAt = c.fix === null ? Infinity : NOTICE + c.fix, harmAt = NOTICE + c.harm;
  const day = {
    conditions: c, time: NOTICE, open: { checkout: true, portal: true, supplier: true }, done: [], register: [], breached: null, over: null,
    hours: { dangerous: 0, checkoutLost: 0, byHand: 0, supplierOpen: 0 },
  };
  const checkoutRuns = () => day.open.checkout && (c.separate || day.open.portal);
  function pass(hours) {
    for (let i = 0; i < hours; i++) {
      const fixed = day.time >= fixAt;
      if (day.open.portal && !fixed) { day.hours.dangerous++; if (day.breached === null && day.time >= harmAt) day.breached = day.time; }
      if (!checkoutRuns()) day.hours.checkoutLost++;
      else if (!day.open.portal) day.hours.byHand++;
      if (day.open.supplier && !fixed) day.hours.supplierOpen++;
      day.time++;
    }
  }
  pass(FIRST_CHOICE - NOTICE);

  /* What has to be true before the portal may open again. */
  const locks = () => [
    { id: 'fix', free: day.time >= fixAt, held: c.fix === null ? 'There is no fix yet.' : `The fix is not verified until ${String((NOTICE + c.fix) % 24).padStart(2, '0')}:00${NOTICE + c.fix >= 24 ? ' tomorrow' : ''}.`, freed: 'The fix is verified on every running copy.' },
    { id: 'credentials', free: day.done.includes('credentials'), held: 'The credentials the portal could reach still work.', freed: 'The old credentials are refused.' },
    { id: 'supplier', free: !day.open.supplier, held: day.done.includes('supplier') ? 'The supplier’s connection goes around your restriction, and it is open.' : 'The supplier’s connection is open, and nobody has tested it.', freed: 'The supplier’s connection is closed.' },
    { id: 'past', free: day.done.includes('rebuild'), held: day.done.includes('logs') ? `The logs go back ${LOG_DAYS.kept} days. Nobody can say what happened before that.` : 'Nobody has settled whether somebody was already inside.', freed: `The portal was rebuilt. ${LOG_DAYS.wanted - LOG_DAYS.kept} days of history are still missing, and that is written down.` },
  ];
  const FOUND = {
    try: () => day.open.portal ? 'It was accepted. The route is open.' : 'It was refused, seen from the payment service.',
    credentials: () => 'Both replaced. The old ones are refused.',
    supplier: () => 'It reaches the portal without passing your restriction.',
    logs: () => `Nothing found, and the logs only go back ${LOG_DAYS.kept} days.`,
    rebuild: () => 'Rebuilt. It does not bring back the missing history.',
  };

  return {
    day, locks, checkoutRuns,
    /* Closing always works. The portal opens again only when every lock is free, or when somebody forces it. */
    lever(name, { force = false } = {}) {
      if (day.over) return { moved: false, holding: [] };
      if (name !== 'portal' || day.open.portal) { day.open[name] = !day.open[name]; day.register.push({ at: day.time, text: `${{ checkout: 'Checkout', portal: 'Admin portal', supplier: 'Supplier’s connection' }[name]} ${day.open[name] ? 'opened' : 'closed'}.` }); return { moved: true, holding: [] }; }
      const holding = locks().filter(l => !l.free);
      if (holding.length && !force) return { moved: false, holding };
      day.open.portal = true;
      day.over = { how: holding.length ? 'forced' : 'released', at: day.time, holding };
      day.register.push({ at: day.time, text: holding.length ? 'Admin portal opened against the conditions.' : 'Admin portal opened again.' });
      return { moved: true, holding };
    },
    work(id) {
      const task = TASKS.find(t => t.id === id);
      if (day.over || !task || (day.done.includes(id) && id !== 'try')) return null;
      const from = day.time, was = day.breached;
      pass(task.hours);
      if (!day.done.includes(id)) day.done.push(id);
      if (was === null && day.breached !== null) day.register.push({ at: day.breached, text: 'Somebody came in through the admin portal.', bad: true });
      const found = FOUND[id](); day.register.push({ at: from, until: day.time, text: `${task.name}. ${found}` });
      return found;
    },
    wait() {
      if (day.over || day.time >= fixAt) return;
      const was = day.breached; pass((Number.isFinite(fixAt) ? fixAt : NOTICE + 24) - day.time);
      if (was === null && day.breached !== null) day.register.push({ at: day.breached, text: 'Somebody came in through the admin portal.', bad: true });
    },
    handOver() { if (!day.over) day.over = { how: 'handed-over', at: day.time, holding: locks().filter(l => !l.free) }; },
  };
}

/* Open a record that the earlier lab saved. `left` names what this lab has no place for, because here the reader decides it. */
export function fromResponseWindow(record) {
  const old = record?.inputs, whole = x => Number.isInteger(x) && x >= 0 && x <= 24;
  if (record?.schema !== 'edwardcher.response-window/1' || !old || !whole(old.harm) || old.harm < 1 || typeof old.available !== 'boolean' || (old.available && !whole(old.patch))) throw new TypeError('not a response-window record');
  return { scenario: { conditions: { harm: old.harm, fix: old.available ? old.patch : null, separate: old.continuity !== 'offline' } }, left: ['contain', 'contained', 'prior'] };
}

/* The three choices in the article's table, taken at 10:00 and held until the fix. */
export function hoursFor(choice, conditions) {
  const box = openDay(conditions);
  if (choice !== 'wait') box.lever('portal');
  if (choice === 'offline') box.lever('checkout');
  box.wait();
  return box.day.hours;
}

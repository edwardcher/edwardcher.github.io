/* What an intruder can reach from inside one service. The same rules, and the same model.json, as the published
   authority.py. tests/article-instruments.test.mjs checks that both give expected.json. */

export const NAMES = { 'order-service': 'the service’s own identity', 'deploy-bot': 'the deployment credential', 'payments-key': 'the payments credential', execution: 'the shell' };

/* `arch` is one architecture: what the service may do and which network zones it can reach. */
export function reach(model, arch) {
  const held = new Set([model.entry]), done = new Set();
  for (;;) {
    const found = [];
    for (const who of held) for (const x of who === model.entry ? arch[model.entry] : model.grants[who]) if (arch.zones.includes(model.actions[x].zone) && !done.has(x)) found.push(x);
    if (!found.length) return { done: [...done], held: [...held] };
    for (const x of found) { done.add(x); for (const who of model.actions[x].yields ?? []) held.add(who); }
  }
}

/* Every attempt in order, with the gate that decided it. The same walk as reach(), written down. */
export function attempts(model, arch) {
  const log = [], held = [model.entry], tried = new Set(), done = new Set();
  for (let i = 0; i < held.length; i++) for (const action of Object.keys(model.actions)) {
    const who = held[i], permission = (who === model.entry ? arch[model.entry] : model.grants[who] ?? []).includes(action), network = arch.zones.includes(model.actions[action].zone), key = `${who} ${action}`;
    if (tried.has(key) || (!permission && !network && who !== model.entry)) continue;
    tried.add(key); const allowed = permission && network, finds = allowed && !done.has(action) ? model.actions[action].yields ?? [] : [];
    if (allowed) done.add(action); for (const w of finds) if (!held.includes(w)) held.push(w);
    log.push({ identity: who, action, zone: model.actions[action].zone, permission, network, allowed, ...(finds.length ? { finds } : {}) });
  }
  return log;
}

/* What still works after some responses. `stops` is any of: execution, order-service, deploy-bot, payments-key. */
export function after(model, arch, stops) {
  const before = reach(model, arch), stopped = new Set(stops);
  // While the shell runs and may still open the store, a replaced credential is simply taken again.
  const inside = !stopped.has('execution'), again = inside && !stopped.has(model.entry) ? before.held.filter(w => w !== model.entry) : [];
  const live = [...before.held, 'execution'].filter(w => !stopped.has(w) || again.includes(w));
  const grants = who => who === model.entry ? arch[model.entry] : model.grants[who] ?? [];
  const open = {};
  for (const who of live) for (const x of grants(who)) {
    if (inside && arch.zones.includes(model.actions[x].zone)) open[x] = 'inside';
    else open[x] ??= 'elsewhere';   // A copied identity is assumed to work from another place until it is revoked.
  }
  return { ...before, live, takenAgain: again.filter(w => stopped.has(w)), open };
}

export const business = model => Object.keys(model.actions).filter(x => model.actions[x].severity === 'business');

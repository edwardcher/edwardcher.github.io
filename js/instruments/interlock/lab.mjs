/* The day without a fix, as a unit of its own. */
import { CONDITIONS, TASKS, openDay } from './rules.mjs';
import { makeEvidence } from '../lab.mjs';

export const contract = {
  id: 'interlock', version: '1.0.0', kind: 'simulation',
  question: 'With a flaw known and no fix yet, what has to be true before the route opens again?',
  environment: 'Fixed rules over one hypothetical day on a payment platform. Nothing is random and no system is touched.',
  prerequisites: 'None. The hours of the attack and of the fix are assumptions that you can change.',
  operation: 'Moves the clock only when the team works, records what is open in each hour, and lets the portal open again only when four conditions are met.',
  control: 'With all four conditions met, the portal may open.',
  negatives: ['With any one of the four missing, the portal stays closed.', 'A fix alone does not free the portal.'],
  establishes: ['Which condition held the route closed, and for how long.', 'What the closure cost in hours.'],
  leavesOpen: ['Whether a real closure works. Only a test from outside shows that.', 'When a real attack or fix would come.', 'Whether the hours lost were worth it.'],
  repeat: 'Run the day again. The same choices give the same day. Outside the page: node scripts/lab.mjs run interlock --do portal,supplier,credentials,rebuild,wait,portal',
};

/* `steps` in order: a lever (checkout, portal, supplier), a task by its id, or wait. */
export function play(steps, conditions = {}) {
  const box = openDay(conditions);
  for (const x of steps) {
    if (['checkout', 'portal', 'supplier'].includes(x)) box.lever(x);
    else if (x === 'wait') box.wait();
    else if (x.startsWith('test-')) box.work(x.slice(5));
    else if (box.work(x) === null && !TASKS.some(t => t.id === x)) throw RangeError(`no step “${x}”. Use portal, checkout, supplier, wait, ${TASKS.map(t => t.id).join(', ')}, test-supplier`);
  }
  return box;
}
const FULL = ['portal', 'supplier', 'credentials', 'rebuild', 'wait'];
export function cases() {
  const opens = steps => play([...steps, 'portal'], CONDITIONS).day.open.portal;
  return [{ name: 'All four conditions met', kind: 'control', expected: true, observed: opens(FULL) }, ...[['wait', 'The fix is missing'], ['credentials', 'The old credentials still work'], ['supplier', 'The supplier’s connection is open'], ['rebuild', 'The past is not settled']].map(([x, name]) => ({ name, kind: 'negative', expected: false, observed: opens(FULL.filter(s => s !== x)) })), { name: 'Only the fix', kind: 'negative', expected: false, observed: opens(['portal', 'wait']) }];
}
export const record = ({ box, conditions, made, interpretation }) => makeEvidence(contract, { made, interpretation, inputs: { conditions }, cases: cases(), observations: [{ time: box.day.time, open: box.day.open, hours: box.day.hours, breached: box.day.breached, over: box.day.over && { how: box.day.over.how, at: box.day.over.at } }],
  artefacts: [{ name: 'The register', origin: 'execution', value: box.day.register }, { name: 'What the portal is waiting for', origin: 'execution', value: box.locks().map(l => ({ condition: l.id, met: l.free, because: l.free ? l.freed : l.held })) }] });
export async function run({ steps = ['portal', 'wait', 'portal'], conditions = {} } = {}) {
  const c = { ...CONDITIONS, ...conditions }, box = play(steps, c), held = box.locks().filter(l => !l.free);
  return record({ box, conditions: c, interpretation: `The portal is ${box.day.open.portal ? 'open' : 'closed'}. ${held.length ? `Held by: ${held.map(l => l.id).join(', ')}.` : 'Nothing holds the lever.'}` });
}

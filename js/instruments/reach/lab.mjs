/* What a shell inside one service can reach, as a unit of its own. */
import { after, attempts, business, reach } from './rules.mjs';
import { makeEvidence } from '../lab.mjs';

export const contract = {
  id: 'reach', version: '1.0.0', kind: 'simulation',
  question: 'With code running inside the order service, what else can an intruder do?',
  environment: 'Fixed rules over model.json, a small file of services, permissions and network zones. No exploit runs and no network is touched.',
  prerequisites: 'The published model, or a file of your own in the same form.',
  operation: 'Tries every action with every identity held. An action works when the identity may do it and the network reaches it. A credential found on the way is held from then on, and everything is tried again.',
  control: 'The service can still do its own job.',
  negatives: ['With no permission and no network path, nothing is reached.', 'With a permission and no path, or a path and no permission, the action is refused.'],
  establishes: ['Which gate stopped each action in this design.', 'Which copied credentials still work after a response, in this model.'],
  leavesOpen: ['Whether your permissions and network match the file.', 'How a skilled intruder might get around a gate.', 'How likely any of this is.'],
  repeat: 'The same design always gives the same result. Outside the page: node scripts/lab.mjs run reach --design inherited. The published authority.py applies the same rules.',
};

export async function record({ model, arch, stops = [], expected = null, made, interpretation }) {
  const r = after(model, arch, stops), log = attempts(model, arch), nothing = { [model.entry]: [], zones: [] }, job = arch[model.entry].find(x => model.actions[x].severity !== 'business' && !model.actions[x].yields?.length);
  const one = business(model).find(x => model.actions[x]), zone = model.actions[one].zone;
  return makeEvidence(contract, { made, interpretation, inputs: { design: arch, responses: stops, expected },
    cases: [...(job ? [{ name: `The service does its own work: ${job}`, kind: 'control', expected: arch.zones.includes(model.actions[job].zone), observed: r.done.includes(job) }] : []), { name: 'No permission and no path', kind: 'negative', expected: 0, observed: reach(model, nothing).done.length }, { name: `Permission without a path: ${one}`, kind: 'negative', expected: false, observed: reach(model, { [model.entry]: [one], zones: [] }).done.includes(one) }, { name: `A path without permission: ${one}`, kind: 'negative', expected: false, observed: reach(model, { [model.entry]: [], zones: [zone] }).done.includes(one) }],
    artefacts: [{ name: 'Every attempt and what decided it', origin: 'execution', value: log }, { name: 'The model', origin: 'fixture', value: model }],
    observations: [{ reached: business(model).filter(x => r.done.includes(x)), identitiesTaken: r.held.filter(w => w !== model.entry), stillLive: r.live, openNow: r.open, takenAgain: r.takenAgain }] });
}

export async function run({ model, design = 'inherited', stops = [] }) {
  const a = model.architectures[design]; if (!a) throw RangeError(`no design “${design}”. Use ${Object.keys(model.architectures).join(', ')}`);
  const hit = business(model).filter(x => reach(model, a).done.includes(x));
  return record({ model, arch: a, stops, interpretation: `${hit.length} of ${business(model).length} business actions reached${hit.length ? `: ${hit.join(', ')}` : ''}.` });
}

/* Passkeys in a post-quantum world: this website's own post-quantum signature, checked and attacked by the reader. */
import { ATTEMPTS, FINGERPRINT, LIBRARY, PAGE, SENTENCE, check, findVerifier, noticed } from './rules.mjs';
import { contract, coverage, record } from './lab.mjs';

const STEPS = [
  ['none', 'Leave it alone', 'The page as it was published.'],
  ['page', 'Rewrite the sentence', 'Change the page and nothing else.'],
  ['list', 'And correct the list', 'Put the new page’s fingerprint on the signed list.'],
  ['sign', 'And sign it again', 'Make a key of your own and sign the new list with it.'],
  ['older', 'Bring back an old release', 'Change nothing. Serve an earlier release’s genuine files.'],
];
const GUESS = [['page', 'The page no longer matches the list'], ['signature', 'The signature no longer matches the list'], ['key', 'It is not the key I trust'], ['nothing', 'Nothing here will notice']];

/* The signature itself, one square for each byte. Another signature is another pattern. */
const ACROSS = 110;
function drawBytes(canvas, bytes, broken) {
  const g = canvas.getContext('2d'), rows = Math.ceil(bytes.length / ACROSS); canvas.width = ACROSS; canvas.height = rows;
  const image = g.createImageData(ACROSS, rows), [r, green, b] = broken ? [255, 159, 143] : [240, 200, 180];
  bytes.forEach((v, i) => { const k = .08 + v / 255 * .8; image.data.set([r * k, green * k, b * k, 255], i * 4); }); g.putImageData(image, 0, 0);
}

export default {
  id: 'signature', version: '2.2.0', contract, label: 'LAB_ / Check this website’s signature', method: 'operation',
  question: 'This page is signed with a post-quantum algorithm. Can you get a change past it?',
  lead: 'The files are real and so is the check, which runs here in your browser. Each step below undoes the check that caught the one before.',
  scenario: { samples: new URL('./samples/', import.meta.url).href },
  assumptions: [
    'The trusted fingerprint of the signing key came with this page. Somebody who controls the page controls that too, so a careful reader gets it from another place.',
    `If the browser has no ML-DSA of its own, the check uses ${LIBRARY.name}, and first checks that library’s own fingerprint.`,
    'SHA-384 links each file to the list, and ML-DSA-65 signs the list.',
  ],
  limits: [
    'The signature covers only the files on the signed list. The scope shown with the list belongs to that release, and another release can have a different one.',
    'It says nothing about passkeys on your devices, about the TLS connection, or about whether the article is right.',
    'It cannot tell you whether a newer release exists.',
    'One browser that can check ML-DSA does not make an organisation ready for post-quantum cryptography.',
  ],
  roles: { plan: '#0a0605', grid: '#f0a58f0b', frame: '#56403a', line: '#2a2624', wire: '#7b625a', edge: '#8a7a70', head: '#f6efeb #f1ece8 #f1f5f3', quiet: '#a89c94 #b5a79f', good: '#8fe0b3', bad: '#ff7f6b #ff9f8f', warn: '#e9b949' },
  css: `
:host { --tone: #f0a58f; }
.sheet { border: 1px solid #56403a; border-radius: 4px; padding: 14px 16px 16px; background-color: #0a0605; background-image: linear-gradient(#f0a58f0b 1px, transparent 1px), linear-gradient(90deg, #f0a58f0b 1px, transparent 1px); background-size: 22px 22px; }
.sheet .from { font-size: 13.5px; line-height: 1.45; color: #a89c94; margin: 0 0 14px; }
.sheet textarea { display: block; width: 100%; font: 500 clamp(1.1rem, 4cqi, 1.3rem)/1.4 inherit; font-size: clamp(1.1rem, 4cqi, 1.3rem); background: none; color: #f6efeb; border: 0; text-decoration: underline dashed 1.5px var(--tone); text-underline-offset: .32em; border-radius: 0; padding: 0 0 7px; margin: 2px 0 0; resize: none; field-sizing: content; min-height: 1.7em; } .sheet textarea:read-only { text-decoration: none; }
.chain { list-style: none; margin: 0; padding: 0; } .chain li { position: relative; padding: 0 0 20px 34px; line-height: 1.4; } .chain li:last-child { padding-bottom: 0; } .chain strong { display: block; font-size: 15.5px; color: #f1ece8; font-weight: 620; } .chain small { display: block; font: 12.5px/1.55 ui-monospace, Menlo, monospace; color: #b5a79f; overflow-wrap: anywhere; }
.chain li::before { content: ''; position: absolute; left: 3px; top: 4px; width: 11px; height: 11px; border: 2px solid var(--tone); background: #0a0605; border-radius: 2px; } .chain li:not(:last-child)::after { content: ''; position: absolute; left: 9.5px; top: 21px; bottom: -2px; width: 0; border-left: 2px dashed #7b625a; } .chain li[data-link=yes]::after { border-left: 2.5px solid #8fe0b3; } .chain li[data-link=no]::after { border: 0; width: 2.5px; background: repeating-linear-gradient(#ff7f6b 0 5px, transparent 5px 10px); }
.chain .scope { display: block; font-size: 14px; line-height: 1.45; color: #b5a79f; margin: 2px 0 4px; max-width: 62ch; }
.chain em { display: inline-block; font-style: normal; font-size: 13.5px; color: #a89c94; margin-top: 7px; } .chain li[data-link=yes] em { color: #8fe0b3; } .chain li[data-link=no] em { color: #ff9f8f; } .chain li:last-child::before { border-style: dashed; }
.sheet canvas { width: 100%; max-width: 440px; display: block; image-rendering: pixelated; margin: 7px 0 2px; }
.steps { list-style: none; margin: 22px 0 0; padding: 0; counter-reset: step; } .steps label { display: grid; grid-template-columns: 19px 1fr; gap: 0 12px; padding: 6px 0; min-height: var(--tap); font-size: 15px; border-bottom: 1px solid #2a2624; cursor: pointer; align-items: center; } .steps strong { display: block; color: #f1ece8; font-weight: 620; line-height: 1.35; } .steps small { color: #a89c94; font-size: 14px; line-height: 1.4; display: block; }
input[type=radio] { appearance: none; -webkit-appearance: none; width: 18px; height: 18px; flex: none; margin: 0; border: 1.5px solid #8a7a70; border-radius: 50%; display: grid; place-content: center; } input[type=radio]:checked { border-color: var(--tone); } input[type=radio]:checked::after { content: ''; width: 9px; height: 9px; border-radius: 50%; background: var(--tone); }
fieldset { border: 0; margin: 20px 0 0; padding: 0; } legend { padding: 0; font-size: 17px; font-weight: 640; color: #f1f5f3; margin-bottom: 4px; } .guess { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); gap: 0 24px; } .guess label { display: flex; align-items: center; gap: 12px; min-height: var(--tap); font-size: 15px; cursor: pointer; }
.go { margin-top: 14px; }
.verdict { font-size: 19px; line-height: 1.45; color: #f1f5f3; margin: 24px 0 14px; } .answers { list-style: none; margin: 0; padding: 0; } .answers li { display: grid; grid-template-columns: 5.4rem 1fr; gap: 0 14px; padding: 10px 0; border-top: 1px solid #2a2624; font-size: 15px; line-height: 1.45; } .answers b { font-size: 16px; } .answers li[data-says=yes] b { color: #8fe0b3; } .answers li[data-says=no] b { color: #ff9f8f; } .answers li[data-says=open] b { color: #e9b949; } .answers strong { display: block; color: #f1ece8; font-weight: 620; } .how { font-size: 14px; color: #a89c94; margin-top: 14px; }`,

  view({ stage, h, scenario, prove, clearProof, made, say, signal }) {
    let current, older, live = false, step = 'none', guess = null, busy = true;
    const verifier = findVerifier();
    const from = h('p', { class: 'from', text: 'Fetching the published files…' });
    const words = h('textarea', { value: SENTENCE, readOnly: true, rows: 2, maxLength: 160, spellcheck: false, 'aria-label': 'The sentence on the page', oninput: () => { stale(); } });
    const scope = h('span', { class: 'scope' });
    const seal = h('canvas', { role: 'img', 'aria-label': 'The signature, one square for each byte' });
    // One link for each question: is the page on the list, was the list signed, is it the key I expect, is it the latest?
    const nodes = [['The page', 'Is its fingerprint on the list?', words], ['The list of fingerprints', 'Did this key sign it?', scope], ['The signature and its key', 'Is it the key you expect?', seal], ['The fingerprint you were given', 'Is this the latest release?'], ['A newer release?']]
      .map(([name, link, extra]) => { const value = h('small', {}), mark = link ? h('em', { text: link }) : null; return { link, value, mark, el: h('li', {}, h('strong', { text: name }), extra, value, mark) }; });
    const answers = h('div', {}), go = h('button', { class: 'act', type: 'button', disabled: true, text: 'Check it', onclick: run });
    const radios = (name, items, pick) => items.map(([value, title, note]) => h('label', {}, h('input', { type: 'radio', name, value, onchange: () => pick(value) }), h('span', {}, note ? [h('strong', { text: title }), h('small', { text: note })] : title)));
    const steps = h('div', { class: 'steps', role: 'radiogroup', 'aria-label': 'What the attacker does' }, radios('step', STEPS, v => { step = v; edit(); stale(); }));
    steps.querySelector('input').checked = true;
    const guesses = h('fieldset', {}, h('legend', { text: 'What will notice?' }), h('div', { class: 'guess' }, radios('guess', GUESS, v => { guess = v; })));
    stage.append(h('div', { class: 'sheet' }, from, h('ol', { class: 'chain' }, nodes.map(n => n.el))), steps, guesses, h('div', { class: 'go' }, go), answers);

    const short = x => `${x.slice(0, 12)}…${x.slice(-6)}`;
    function edit() {
      const writes = ['page', 'list', 'sign'].includes(step);
      words.readOnly = !writes;
      if (!writes) words.value = SENTENCE;
      else if (words.value === SENTENCE) words.value = 'Phishing is no longer a problem.';
    }
    function stale() { answers.replaceChildren(); clearProof(); if (current) paint(step === 'older' ? older : current, false); }
    function paint(set, broken, result) {
      const release = /^# release: (.+)$/m.exec(set.list)?.[1];
      from.textContent = step === 'older' ? `Release ${release}, as it was published` : live ? `Release ${release}, from this website a moment ago` : `Release ${release}, as it was published. This copy of the website is not signed, so the check uses that one.`;
      const size = `${set.signature.length.toLocaleString('en-GB')} bytes`, says = result ? [result.page ? 'yes' : 'no', { valid: 'yes', invalid: 'no' }[result.signature], result.key ? 'yes' : 'no'] : [];
      [result ? `SHA-384 ${short(result.pageDigest)}` : 'SHA-384', result ? `${result.listed} files, release ${release}` : `Release ${release}`, result ? `${size}, ${result.algorithm}, key ${short(result.keyPrint)}` : `${size}, ML-DSA-65`, short(FINGERPRINT), 'Nothing here can answer that'].forEach((text, i) => { nodes[i].value.textContent = text; });
      nodes.forEach((n, i) => { if (!n.mark) return; const say = says[i] ?? ''; n.el.dataset.link = say; n.mark.textContent = `${n.link}${say ? say === 'yes' ? ' Yes' : ' No' : ''}`; });
      scope.textContent = coverage(set.list, result).text;
      drawBytes(seal, set.signature, broken);
    }

    async function fetchSet(base, article) {
      const get = async path => { const r = await fetch(path, { cache: 'no-store', signal }); if (!r.ok) throw Error(`${path}: ${r.status}`); return r; };
      const [list, signature, key, page] = await Promise.all([get(base + 'manifest.txt'), get(base + 'manifest.sig'), get(base.includes('2.1.356') ? base.replace('2.1.356', '2.1.358') + 'public-key.pem' : base + 'public-key.pem'), get(article)]);
      if (!(await list.clone().text()).startsWith('# edwardcher-publication-manifest')) throw Error('no signed list here');
      return { list: await list.text(), signature: new Uint8Array(await signature.arrayBuffer()), key: await key.text(), page: await page.text() };
    }
    (async () => {
      try { current = await fetchSet('/signing/', PAGE); if (!current.page.includes(SENTENCE)) throw Error('page has changed'); live = true; }
      catch { if (signal.aborted) return; current = await fetchSet(scenario.samples + '2.1.358/', scenario.samples + '2.1.358/article.txt'); }
      older = await fetchSet(scenario.samples + '2.1.356/', scenario.samples + '2.1.356/article.txt');
      await document.fonts?.ready; paint(current, false); busy = go.disabled = false;
    })().catch(error => { if (!signal.aborted) { from.textContent = 'The published files could not be fetched, so there is nothing to check.'; console.warn(error); } });

    async function run() {
      if (busy) return;
      busy = go.disabled = true;
      try {
        const tool = await verifier, set = await ATTEMPTS[step](current, words.value, older), r = await check(set, tool), what = noticed(r);
        if (signal.aborted) return;
        paint(set, r.signature === 'invalid', r);
        const same = ['page', 'list', 'sign'].includes(step) && words.value === SENTENCE;
        const line = what === 'unsupported' ? 'This browser cannot check an ML-DSA signature, and the library could not be used either. There is no result.'
          : same ? 'You left the sentence as it was, so there is no change to find.'
          : { page: 'The page check noticed. The signature is still perfectly good: it signs the list, and the changed page is not the one on it.', signature: 'The signature noticed. The page and the list agree with each other now, and the list is no longer the one that was signed.', key: 'Only the fingerprint noticed. Page, list and signature all agree, because one stranger made all three. If you had not known which key to expect, this would have looked genuine.', nothing: step === 'older' ? 'Nothing noticed. Every check passes, because every file is genuine. It is just not the latest, and a signature cannot tell you that.' : 'Everything agrees. That is the control: the check has to pass here for a refusal later to mean anything.' }[what];
        const verdict = h('p', { class: 'verdict', text: line });
        const judged = guess && what !== 'unsupported' && !same ? h('p', { text: guess === what ? 'As you expected.' : 'Not what you expected.' }) : null;
        const signatureSays = { valid: ['yes', 'Yes', 'Did this key sign this list?', 'The signature matches, byte for byte.'], invalid: ['no', 'No', 'Did this key sign this list?', 'The list or the signature has been altered.'], unsupported: ['open', 'No result', 'Did this key sign this list?', 'It could not be checked here.'] }[r.signature];
        const items = [
          [r.page ? 'yes' : 'no', r.page ? 'Yes' : 'No', 'Is this the page on the list?', r.page ? 'Its SHA-384 fingerprint is there.' : 'Its SHA-384 fingerprint is different.'], signatureSays,
          [r.key ? 'yes' : 'no', r.key ? 'Yes' : 'No', 'Is it the key you trust?', r.key ? 'It has the fingerprint of Key Alpha.' : 'It is a valid key, and it belongs to somebody else.'],
          ['open', 'Unknown', 'Is it the latest?', step === 'older' ? `It says ${r.release}. You know there is a later one, and only because you had already seen it.` : `It says ${r.release}. Compare that number with one from another place.`],
        ];
        const by = { browser: 'This browser checked the signature with its own ML-DSA.', library: `This browser has no ML-DSA of its own, so ${LIBRARY.name} checked the signature.`, none: 'No ML-DSA was available.' }[r.checkedBy];
        answers.replaceChildren(verdict, ...(judged ? [judged] : []), h('ul', { class: 'answers' }, items.map(([says, b, q, why]) => h('li', { 'data-says': says }, h('b', { text: b }), h('span', {}, h('strong', { text: q }), why)))),
          h('p', { class: 'how', text: `${by}${r.control ? ' It also refused the same signature with one bit changed.' : ''} An ECDSA signature on P-256 takes 64 bytes. This one takes ${set.signature.length.toLocaleString('en-GB')}.` }));
        say(line);
        await prove(record({ step, sentence: words.value, source: step === 'older' ? 'published release 2.1.356' : live ? 'this website' : 'published release 2.1.358', expected: guess, result: r, original: step === 'none' ? r : await check(current, tool), set, made: made(), interpretation: line }));
      } catch (error) { answers.replaceChildren(h('p', { class: 'verdict', text: 'That step could not be carried out here, so there is no result.' })); console.warn(error); }
      finally { busy = go.disabled = false; }
    }
  },
};

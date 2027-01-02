/* /signing/ only: opens the section that a link names, plays the drawing once when it comes into view, and runs the example.
   The example computes real SHA-384 digests of an invented sentence with Web Crypto. It checks no signature
   and reads nothing from the website. The signature lab does that. */
// A link to a heading inside a closed section opens that section.
const reveal = () => { const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), fold = target && target.closest('details'); if (fold) fold.open = true; };
addEventListener('hashchange', reveal);
document.addEventListener('click', e => { if (e.target.closest?.('.aux-shell a[href^="#"]')) setTimeout(reveal); });
reveal();

const flow = document.querySelector('[data-flow]');
if (flow && 'IntersectionObserver' in globalThis) {
  const seen = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    seen.disconnect();
    flow.dataset.play = '';
  }, { threshold: .6 });
  seen.observe(flow.querySelector('svg'));
}

const demo = document.querySelector('[data-digest-demo]');
if (demo && globalThis.crypto?.subtle) {
  const find = name => demo.querySelector(`[data-demo-${name}]`), word = find('word'), button = find('change'), result = find('result');
  const sentence = word.parentElement, original = word.textContent;
  const digest = async text => new Uint8Array(await crypto.subtle.digest('SHA-384', new TextEncoder().encode(text)));
  const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  const listed = hex(await digest(sentence.textContent));
  // One bar for each byte: the manifest's above the middle, the document's below.
  const bars = (name, y) => Array.from({ length: 48 }, (_, i) => {
    const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    for (const [k, v] of Object.entries({ class: name, x: i * 10 + 2, y, width: 6, height: 58 })) bar.setAttribute(k, v);
    find('print').append(bar);
    return bar;
  });
  const draw = (set, text) => set.forEach((bar, i) => { bar.style.transform = `scaleY(${.08 + parseInt(text.slice(i * 2, i * 2 + 2), 16) / 255 * .92})`; });
  const above = bars('listed', 1), below = bars('actual', 61);
  async function show() {
    const actual = hex(await digest(sentence.textContent)), match = actual === listed;
    demo.dataset.state = match ? 'match' : 'differs';
    find('actual').textContent = actual;
    draw(below, actual);
    const title = document.createElement('strong');
    title.textContent = match ? 'The document matches the manifest' : 'The document no longer matches the manifest';
    result.replaceChildren(title, match ? 'Both digests are the same.' : 'One word is different, and so is the digest. Do not rely on this copy.');
    button.textContent = match ? 'Change one word' : 'Restore the original';
  }
  button.addEventListener('click', () => { word.textContent = word.textContent === original ? 'one' : original; show(); });
  find('listed').textContent = listed;
  draw(above, listed);
  await show();
  demo.hidden = false;
}

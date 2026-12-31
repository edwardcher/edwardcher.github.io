import { EXAMPLES, compare } from './compare.mjs?v=1';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const read = () => window.bfRead().map(([k, v]) => [k, v ?? null]);
const before = read(), box = $('bf-again');
const short = v => v === null ? 'not exposed' : String(v).length > 62 ? '…' + String(v).slice(-58) : String(v);
const hash = async rows => { try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(rows))); return [...new Uint8Array(d)].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('') + '…'; } catch { return null; } };

async function show(after, kind) {
  const r = compare(before, after), [a, b] = await Promise.all([hash(before), hash(after)]), ex = EXAMPLES[kind], other = kind === 'colleague';
  const moved = r.rows.filter(x => x.state === 'changed' || x.state === 'one-sided');
  const exact = r.exact ? (other ? 'Says it is you. It is not.' : 'Says it is the same browser.') : 'Says it is a new visitor.';
  const loose = r.loose ? (other ? 'Says it is you. It is not.' : 'Says it is probably the same browser.') : 'Says it is a new visitor.';
  $('bf-again-result').innerHTML = `<p class="bf-tag">${other ? 'Example. Your values, on somebody else’s desk.' : ex ? 'Example. We changed the values, not your browser.' : 'Your browser, looked at again.'}</p>
  <h3>${moved.length ? `${moved.length} of ${r.rows.length} signals ${moved.length === 1 ? 'is' : 'are'} different` : 'Nothing is different'}</h3><p>${ex ? ex.tell : moved.length ? 'You are still you. Look at what each rule makes of it.' : 'Change something first: zoom in, move the window to another screen, or turn the phone.'}</p>
  ${moved.length ? `<ul class="bf-moved">${moved.map(x => `<li><b>${esc(x.key)}</b><span>${esc(short(x.was))}</span><i aria-label="became">→</i><span class="now">${esc(short(x.now))}</span></li>`).join('')}</ul>` : ''}
  <dl class="bf-rules"><div><dt>One hash for everything</dt><dd class="${r.exact && !other ? 'yes' : 'no'}">${exact}</dd><dd><code>${a ?? 'needs a secure page'}</code> ${r.exact ? 'both times' : `became <code>${b ?? '–'}</code>`}</dd></div>
  <div><dt>“Most signals agree”</dt><dd class="${r.loose && !other ? 'yes' : 'no'}">${loose}</dd><dd>${r.same} of the ${r.comparable} that can be compared are the same. The example rule asks for three in four.</dd></div>
  <div><dt>Who is it?</dt><dd class="open">Neither rule can say.</dd><dd>They compare browsers. Nobody has proved anything about a person.</dd></div></dl>
  ${r.unavailable + r.oneSided ? `<p class="muted">${[r.unavailable && `${r.unavailable} not exposed in either look`, r.oneSided && `${r.oneSided} exposed in only one`].filter(Boolean).join(', ')}. A missing signal is not counted as a match or as a difference in the second rule.</p>` : ''}`;
  box.querySelectorAll('[data-try]').forEach(e => e.setAttribute('aria-pressed', e.dataset.try === kind));
}
$('bf-try').innerHTML = `<button type="button" data-try="again" class="bf-look">Look again</button>${Object.entries(EXAMPLES).map(([k, e]) => `<button type="button" data-try="${k}">${e.name}</button>`).join('')}`;
box.addEventListener('click', e => { const k = e.target.closest('[data-try]')?.dataset.try; if (k) show(k === 'again' ? read() : EXAMPLES[k].make(before), k); });
box.hidden = false;
show(EXAMPLES.screen.make(before), 'screen');

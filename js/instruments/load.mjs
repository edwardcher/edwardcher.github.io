/* Loads an article's instruments when the reader comes near them. Until then, and without JavaScript,
   the text inside each host stands in for the instrument. If one cannot load, that text simply stays. */
import { mount } from './instrument.mjs?v=8';

const start = async host => {
  try {
    const { default: instrument } = await import(`./${host.dataset.instrument}/view.mjs${new URL(import.meta.url).search}`);
    const before = host.getBoundingClientRect();
    mount(host, instrument, { label: !host.closest('.panel') });
    host.dataset.ready = '';
    // Somebody who jumped past it keeps their place. Browsers that already see to that leave nothing to correct.
    if (before.bottom < 0) requestAnimationFrame(() => { const moved = host.getBoundingClientRect().bottom - before.bottom; if (moved > 1) scrollBy({ top: moved, behavior: 'instant' }); });
  } catch (error) { console.error(`Instrument ${host.dataset.instrument}:`, error); }
};
const near = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { near.unobserve(e.target); start(e.target); }
}, { rootMargin: '900px 0px' });
for (const host of document.querySelectorAll('[data-instrument]')) near.observe(host);

/* The Boardroom laptop comes to life once, the first time it is seen, and then rests. Without JavaScript or motion it is simply complete. */
(() => {
  const screen = document.querySelector('[data-desk-screen]'), still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!screen || typeof IntersectionObserver === 'undefined') return;
  const rest = () => { screen.classList.remove('is-waiting', 'is-starting'); screen.classList.add('is-ready'); };
  document.addEventListener('edwardcher:motion', e => screen.classList.toggle('is-paused', e.detail.paused));  // the Pause button of the helix
  if (still.matches) return rest();
  screen.classList.add('is-waiting');
  // Hidden in the Terminal view, so it has no size there and is not seen until the Boardroom is.
  const watch = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting && e.intersectionRatio >= .12)) return;
    watch.disconnect(); if (still.matches) return rest();
    screen.classList.replace('is-waiting', 'is-starting'); setTimeout(rest, 3900);  // finished, so that nothing plays again
  }, { threshold: [.12, .3] });
  watch.observe(screen);
})();

// Workbench banners move once, then rest on the approved illustration. Replay runs the same motion again.
const banner = document.querySelector(".publication-cover[data-motion]");
const replay = banner.querySelector(".cover-replay");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let run = 0;
function rest() {
  run++;
  banner.classList.remove("is-moving");
}
function play() {
  rest();
  if (motion.matches) return;
  const mine = run;
  banner.getBoundingClientRect();
  banner.classList.add("is-moving");
  const parts = banner.getAnimations({ subtree: true });
  Promise.allSettled(parts.map(a => a.finished)).then(() => { if (mine === run) rest(); });
}
function preference() {
  replay.hidden = motion.matches;
  if (motion.matches) rest();
}
replay.addEventListener("click", play);
motion.addEventListener("change", preference);
preference();
// The first play waits for the banner's own styles and a drawn frame. Without them there is nothing to animate.
const styles = document.querySelector('link[href*="workbench-cover.css"]');
const first = () => requestAnimationFrame(() => requestAnimationFrame(play));
// A page opened in a background tab waits until it is seen.
function begin() {
  if (document.hidden) document.addEventListener("visibilitychange", first, { once: true });
  else first();
}
if (styles.sheet) begin();
else styles.addEventListener("load", begin, { once: true });

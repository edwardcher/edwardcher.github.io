for (const layout of document.querySelectorAll(".ec-article-layout")) {
  const outline = layout.querySelector(".ec-article-outline__details");
  const wide = () => getComputedStyle(layout).getPropertyValue("--outline-wide").trim() === "1";
  let last;
  const fit = () => {
    if (wide() === last) return;
    last = wide();
    outline.open = last;
  };
  fit();
  new ResizeObserver(fit).observe(layout);

  const links = [...outline.querySelectorAll('a[href^="#"]')]
    .map(a => [a, document.getElementById(decodeURIComponent(a.hash.slice(1)))])
    .filter(([, heading]) => heading);
  // An instrument that is folded away opens when its entry is chosen.
  for (const [a, target] of links) if (target.matches("details")) a.addEventListener("click", () => { target.open = true; });
  let waiting = false, current;
  const mark = () => {
    waiting = false;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const passed = links.filter(([, h]) => h.getClientRects().length && h.getBoundingClientRect().top <= innerHeight * .3);
    const next = (end ? links.at(-1) : passed.at(-1) ?? links[0])?.[0];
    if (next === current) return;
    current?.removeAttribute("aria-current");
    next?.setAttribute("aria-current", "location");
    current = next;
    const box = outline.parentElement;
    if (last && box.scrollHeight > box.clientHeight) box.scrollTop = next.offsetTop - box.clientHeight / 2;
  };
  const later = () => { if (!waiting) { waiting = true; requestAnimationFrame(mark); } };
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);
  mark();
}

/* A link to an entry of the evidence register opens the part it is folded in, and the entry takes the focus. */
const reveal = () => {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target?.matches(".evidence-case")) return;
  const folded = target.closest("details");
  if (folded) folded.open = true;
  target.scrollIntoView({ block: "start", behavior: "instant" });
  target.focus({ preventScroll: true });
};
addEventListener("hashchange", reveal);
document.addEventListener("click", e => { if (e.target.closest?.('a[href^="#evidence-"]')?.hash === location.hash) reveal(); });
reveal();

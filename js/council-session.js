/* The scripted Council meeting on /council/. One seat speaks at a time; the decision is the reader's. Nothing is sent or kept. */
(() => {
  const session = document.querySelector("[data-council]"); if (!session) return;
  // The minutes run down each column; the recommendation comes last, after the dissent it has to live with.
  const turns = [...session.querySelectorAll("[data-turn]")], bar = session.querySelector(".session-controls"), [next, all, reset] = ["next", "all", "reset"].map(k => bar.querySelector(`[data-${k}]`));
  const said = bar.querySelector("[data-said]"), decision = session.querySelector("[data-decision]"), choices = [...decision.querySelectorAll("dl > div")].map(row => [row.querySelector("dt").textContent, row.querySelector("dd").textContent]);
  const words = turn => turn.textContent.replace(/\s+/g, " ").trim();
  let spoken = 0;
  const record = document.createElement("p"); record.className = "session-record"; record.setAttribute("role", "status");
  const vote = document.createElement("div"); vote.className = "session-vote";
  for (const [name, text] of choices) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = name; button.setAttribute("aria-pressed", "false");
    button.onclick = () => { for (const b of vote.children) b.setAttribute("aria-pressed", String(b === button)); record.textContent = text; };
    vote.append(button);
  }
  decision.querySelector("dl").replaceWith(vote, record);
  function show(n, speak) {
    spoken = Math.min(n, turns.length); const done = spoken === turns.length;
    turns.forEach((t, i) => { t.toggleAttribute("data-waiting", i >= spoken); t.toggleAttribute("data-speaking", i === spoken - 1 && !done); });
    decision.toggleAttribute("data-waiting", !done); for (const b of vote.children) { b.disabled = !done; if (!done) b.setAttribute("aria-pressed", "false"); }
    if (!done) record.textContent = "";
    next.disabled = done; next.textContent = done ? "Over to you" : spoken === turns.length - 1 ? "Hear the recommendation" : "Next speaker"; all.hidden = done; reset.hidden = spoken < 2;
    if (speak) said.textContent = done ? "The minutes are complete. The decision is yours." : words(turns[spoken - 1]);
  }
  next.onclick = () => { show(spoken + 1, true); if (spoken === turns.length) { (vote.firstChild).focus({ preventScroll: true }); said.textContent = words(turns[spoken - 1]); } };
  all.onclick = () => { show(turns.length, true); vote.firstChild.focus({ preventScroll: true }); };
  reset.onclick = () => { show(1, true); next.focus({ preventScroll: true }); };
  bar.hidden = false; session.dataset.live = ""; show(1, false);
})();

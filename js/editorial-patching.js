/* Patching in the age of agentic attacks: the response-window lab.
   The engine is pure and deterministic, has no network access, and is tested by tests/response-window.test.cjs. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.PatchWindow=api})(typeof self!=="undefined"?self:this,function(){
  "use strict";
  const presets={
    ready:{harm:6,contain:2,patch:1,contained:true,available:true,prior:"no",continuity:"maintained"},
    delay:{harm:3,contain:1,patch:12,contained:true,available:true,prior:"unknown",continuity:"maintained"},
    zero:{harm:3,contain:2,patch:12,contained:true,available:false,prior:"unknown",continuity:"degraded"},
    compromise:{harm:3,contain:1,patch:2,contained:true,available:true,prior:"yes",continuity:"unknown"}
  };
  function evaluate(p){
    const {harm,contain,patch,contained,available,prior,continuity}=p;
    if(![harm,contain,patch].every(x=>Number.isInteger(x)&&x>=0&&x<=24)||harm<1||!["no","yes","unknown"].includes(prior)||!["maintained","degraded","offline","unknown"].includes(continuity)||typeof contained!=="boolean"||typeof available!=="boolean")throw Error("Invalid scenario");
    const controls=[...(contained?[{name:"restriction",t:contain}]:[]),...(available?[{name:"correction",t:patch}]:[])].sort((a,b)=>a.t-b.t);
    const first=controls[0]||null, margin=first?harm-first.t:null, timely=margin!==null&&margin>0;
    const path=timely?"modelled future path blocked before assumed harm":margin===0?"no positive response margin":"no modelled timely control";
    let state, title, detail;
    const timing=timely?"The modelled "+first.name+" precedes harm by "+margin+" h.":margin===0?"The earliest effective control coincides with harm; no positive margin.":first?"The earliest effective control follows assumed harm by "+(-margin)+" h.":"No effective control is available in this scenario.";
    if(prior==="yes"){state="urgent";title="Contain and investigate compromise";detail=timing+" Existing unauthorised access is suspected or known; stop its reach and begin incident response.";}
    else if(!timely){state="urgent";title="Escalate: no timely path closure";detail=timing+" Escalate for alternate containment or service interruption; investigate exposure.";}
    else if(prior==="unknown"){state="hold";title=first.name==="restriction"?"Contain now; investigate":"Correct now; investigate";detail=timing+" Prior compromise is unknown. Do not treat this as a clean system.";}
    else {state="conditional";title=first.name==="restriction"?"Restrict now; complete correction":"Correct now; verify the boundary";detail=timing+" Conditional prevention applies only to this modelled future access path.";}
    const continuityText=!contained?"Restriction is not established; service impact of alternative controls is unknown.":first?.name==="correction"?"Correction is earliest; verify actual patch impact. Restriction effect, if used: "+continuity+".":({maintained:"Essential service assumed available; verify it.",degraded:"Restriction degrades service; obtain the agreed business decision.",offline:"Restriction interrupts service; escalate or use authorised continuity procedures.",unknown:"Service impact is not established; check before declaring continuity."}[continuity]);
    const gate=(prior==="no"?"": "Investigate prior access and establish compromise state; ")+(available?"verify permanent correction":"maintain and verify compensating controls until a permanent correction is available")+"; verify service and authority boundaries; obtain incident-owner approval. No automatic restoration.";
    return {schema:"edwardcher.response-window/1",synthetic:true,inputs:{...p},first,margin,timely,path,state,title,detail,continuityText,gate};
  }
  return {presets,evaluate};
});

(() => {
  "use strict";
  if (typeof document === "undefined") return;

  // Each illustration traces its paths once. The drawings are complete without it.
  const visuals = document.querySelectorAll("[data-reveal-visual]");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const seen = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) if (isIntersecting) { target.classList.add("ec-revealed"); seen.unobserve(target); }
    }, { threshold: .2 });
    visuals.forEach(v => seen.observe(v));
  }

  const lab = document.getElementById("response-lab");
  if (!lab) return;
  const $ = id => document.getElementById(id), { presets, evaluate } = window.PatchWindow;
  const fields = ["harm", "contain", "patch", "contained", "available", "prior", "continuity"];
  const buttons = [...lab.querySelectorAll("[data-preset]")];
  const press = name => buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.preset === name)));
  const say = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  let last;

  function calculate() {
    const p = {};
    for (const k of fields) { const el = $(k); p[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value; }
    $("contain").disabled = !p.contained;
    $("patch").disabled = !p.available;
    for (const [id, active] of [["harm", true], ["contain", p.contained], ["patch", p.available]]) {
      say(id + "-value", active ? p[id] + " h" : "Unavailable");
      say("time-" + id, active ? p[id] + "h" : "—");
      $("lane-" + id).style.setProperty("--at", p[id] / 24 * 100 + "%");
      $("lane-" + id).parentElement.classList.toggle("unavailable", !active);
    }
    last = evaluate(p);
    $("lab-result").dataset.state = last.state;
    say("verdict", last.title);
    say("result-detail", last.detail);
    say("continuity-result", last.continuityText);
    say("gate-text", last.gate);
  }

  function choose(name) {
    for (const k of fields) { const el = $(k); if (el.type === "checkbox") el.checked = presets[name][k]; else el.value = presets[name][k]; }
    press(name);
    calculate();
  }

  buttons.forEach(b => b.addEventListener("click", () => choose(b.dataset.preset)));
  fields.forEach(k => $(k).addEventListener("input", () => { press(null); calculate(); }));
  $("receipt").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(last, null, 2) + "\n"], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "response-window-decision.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  choose("delay");
})();

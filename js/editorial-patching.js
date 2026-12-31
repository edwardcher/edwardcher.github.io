/* Patching in the age of agentic attacks: the illustrations, and the engine of the earlier response-window lab.
   The article no longer uses that engine. PatchWindow and its record, edwardcher.response-window/1, were published, so they stay as they were.
   New work uses js/instruments/interlock. Tested by tests/response-window.test.cjs. */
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
})();

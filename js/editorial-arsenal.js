/* Teaching lab for the Arsenal article. Not Arsenal code. No network, storage or hardware. */
(function (root) {
  "use strict";
  const source = Object.freeze({id:"LAB-001",label:"Workshop reader",revision:2});
  const cases = Object.freeze({
    genuine:{title:"Genuine projection",expected:"accept"},
    stale:{title:"Older revision",expected:"reject"},
    malformed:{title:"Incomplete JSON",expected:"reject"},
    missing:{title:"Missing required field",expected:"reject"}
  });
  function fixture(id) {
    if (!Object.hasOwn(cases,id)) throw new Error("Unknown fixture");
    const original=JSON.stringify(source,null,2)+"\n";
    if(id==="genuine") return original;
    if(id==="stale") return JSON.stringify({...source,revision:1},null,2)+"\n";
    if(id==="malformed") return original.slice(0,original.lastIndexOf("}"));
    return JSON.stringify({id:source.id,revision:source.revision},null,2)+"\n";
  }
  function evaluate(input, id) {
    if (!Object.hasOwn(cases,id)) throw new Error("Unknown fixture");
    const checks=[];
    let object;
    try {object=JSON.parse(input);checks.push({check:"syntax",status:"pass",detail:"JSON parsed"});}
    catch {checks.push({check:"syntax",status:"gap",detail:"Invalid JSON"});}
    if(checks[0].status==="gap"){
      checks.push({check:"schema",status:"not tested",detail:"Parsing failed"},{check:"fidelity",status:"not tested",detail:"Parsing failed"});
    } else {
      const valid=object!==null && typeof object==="object" && !Array.isArray(object) &&
        Object.keys(object).length===3 && typeof object.id==="string" && typeof object.label==="string" && Number.isInteger(object.revision);
      checks.push({check:"schema",status:valid?"pass":"gap",detail:valid?"Required fields and types present":"Required fields or types differ"});
      if(valid){
        const equal=Object.keys(source).every(k=>object[k]===source[k]);
        checks.push({check:"fidelity",status:equal?"pass":"gap",detail:equal?"All fields match reference":"Reference and candidate differ"});
      }else checks.push({check:"fidelity",status:"not tested",detail:"Schema failed"});
    }
    const observed=checks.every(c=>c.status==="pass")?"accept":"reject";
    return {schema:"workbench-demo/v1",campaign:"projection-fidelity",fixture:id,reference:source,input,checks,expected:cases[id].expected,observed,expectationMet:observed===cases[id].expected};
  }
  const api={source,cases,fixture,evaluate};
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  else root.WorkbenchCampaign=api;
})(typeof globalThis!=="undefined"?globalThis:this);
if(typeof document!=="undefined")(function(){
  "use strict";
  const $=id=>document.getElementById(id), api=globalThis.WorkbenchCampaign;
  // The operator control changes the picture only. It never reaches the lab below.
  const controls=document.querySelector(".operator-controls");
  if(controls){
    const says={human:["Human operator","A person reads the manual, chooses the campaign and supplies the inputs. No model is involved."],
      ai:["AI operator","An agent reads its own manual, chooses the same campaign and supplies approved inputs. The checks do not change."]};
    const choose=mode=>{
      for(const b of controls.children) b.setAttribute("aria-pressed",String(b.dataset.operator===mode));
      $("operator-graphic").dataset.mode=mode;
      [$("operator-value").textContent,$("operator-explain").textContent]=says[mode];
    };
    controls.addEventListener("click",e=>{const b=e.target.closest("[data-operator]");if(b)choose(b.dataset.operator)});
    choose("human");controls.hidden=false;
  }
  const lab=$("mini-campaign");
  if(!lab)return;
  let last=null;
  const rows=[...lab.querySelectorAll("[data-check]")];
  function reset(){
    last=null;$("download").disabled=true;$("verdict").textContent="Not run.";$("verdict").dataset.state="";
    $("expectation").textContent="Decide what you expect, then run the checks.";$("receipt").textContent="No evidence yet.";
    for(const row of rows){row.dataset.state="";row.children[1].textContent="Waiting";row.children[2].textContent=""}
    $("byte-count").textContent=new TextEncoder().encode($("candidate").value).length+" bytes";
  }
  function restore(){const id=$("fixture").value;$("candidate").value=api.fixture(id);$("expected").textContent=api.cases[id].expected;reset()}
  $("fixture").addEventListener("change",restore);$("restore").addEventListener("click",restore);$("candidate").addEventListener("input",reset);
  $("run").addEventListener("click",()=>{
    last=api.evaluate($("candidate").value,$("fixture").value);
    last.checks.forEach((c,i)=>{rows[i].dataset.state=c.status;rows[i].children[1].textContent=c.status;rows[i].children[2].textContent=c.detail});
    $("verdict").textContent=last.observed==="accept"?"Accepted.":"Rejected.";$("verdict").dataset.state=last.observed;
    $("expectation").textContent=last.expectationMet?"This is what the fixture was designed to produce.":"This is not what the fixture was designed to produce. Explain the difference.";
    $("receipt").textContent=JSON.stringify(last,null,2);$("download").disabled=false;
  });
  $("download").addEventListener("click",()=>{
    if(!last)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)+"\n"],{type:"application/json"})),a=document.createElement("a");
    a.href=url;a.download="mini-campaign-evidence.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $("reference").textContent=JSON.stringify(api.source,null,2);restore();lab.hidden=false;
})();

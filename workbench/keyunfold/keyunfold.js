(function(){
"use strict";
const E=window.KUEngine,$=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null));return n};
const slug=t=>t.toLowerCase().replaceAll(" ","-");

/* The credential changes. The workspace does not.
   Each credential keeps its own session, so nothing learned from one can appear under another. */
const domains=["unknown","enterprise","fido","banking","telecom","government","wallets","silent"];
const objectives={
 unknown:"Discover its capabilities before deciding whether to retain it.",
 enterprise:"Make the card prove that the key is its own.",
 fido:"Check whether it is ready for passwordless sign-in.",
 banking:"Find out whether the data you can read is enough to pay.",
 telecom:"Find out what a readable network profile is worth.",
 government:"Decide whether to believe the issuer it names.",
 wallets:"Find out what a complete-looking claim is missing.",
 silent:"Decide when to stop asking a card that recognises nothing."};
const titles={unknown:"Unknown credential"},tabs={fido:"FIDO",wallets:"Wallet"};
/* Drawn on the picture only. It is not part of any simulated card, session or passport. */
const holders={enterprise:"JUAN DE LA CRUZ",banking:"JUAN DE LA CRUZ",government:"JUAN DE LA CRUZ"};
const fresh=ctx=>({ctx,chosen:ctx.session.profile.needs[0],log:[],unfolded:new Map(),kept:null});
const kept=new Map(),visit=id=>{if(!kept.has(id))kept.set(id,fresh(E.context(id)));return kept.get(id)};
let now=visit(domains.includes(params.get("card"))?params.get("card"):"unknown");
let view=params.get("view")==="terminal"?"terminal":"boardroom",past=[],at=0,busy=false,reproduce=null,support=null;

const button=(text,cls,act)=>{const b=el("button",cls,text);b.type="button";b.onclick=act;return b};
const badge=t=>el("span","badge "+slug(t),t);
async function copy(text,b){const label=b.textContent;try{await navigator.clipboard.writeText(text);b.textContent="Copied"}catch{b.textContent="Select it to copy"}setTimeout(()=>{b.textContent=label},1600)}
const copier=(label,text)=>{const b=button("Copy","copy",()=>copy(typeof text==="function"?text():text,b));b.setAttribute("aria-label",label);return b};
function notify(text,bad){const n=$("notice");n.textContent=text;n.hidden=!text;n.classList.toggle("bad",!!bad)}

/* The bytes, limit and reference behind one finding. The Terminal opens the latest, and each is the reader's to change. */
function proofOf(x,latest){const {ctx,unfolded}=now,d=E.evidence(ctx.session,x.finding),box=el("details","evidence"),bytes=[...d.exchange,...(d.decoded.length?[...(d.exchange.length?[""]:[]),...d.decoded]:[])].join("\n"),row=(name,...kids)=>[el("dt",null,name),el("dd",null,...kids)];
 const usual=view==="terminal"&&latest;box.id="evidence-"+x.finding;box.open=unfolded.get(x.finding)??usual;box.ontoggle=()=>{if(box.open!==(unfolded.get(x.finding)??usual))unfolded.set(x.finding,box.open)};
 const source=d.source&&el("a",null,d.source.title);if(source){source.href=d.source.url;source.target="_blank";source.rel="noopener noreferrer"}
 box.append(el("summary",null,"Evidence"),el("div","ran",el("code",null,d.command),copier("Copy command: "+d.command,d.command)),...(bytes?[el("div","bytes",el("pre",null,bytes),copier("Copy bytes for: "+x.ask,bytes))]:[]),
  el("dl",null,...(view==="terminal"&&d.establishes?row("Means",d.establishes):[]),...row("Limit",d.limit),...row("In practice",d.practice),...(source?row("Read more",source):[])));return box}

/* What one answer does to the need on the right. This is what makes the two halves one instrument. */
const chosen=()=>{const all=E.assessments(now.ctx.session);return all.find(x=>x.need===now.chosen)??all[0]};
const effect={Met:"Meets",["Not met"]:"Does not meet",Unknown:"Leaves open"};
function bearing(a,id){const rs=a.requirements.filter(r=>r.finding===id);return rs.length?el("p","bears",...rs.flatMap((r,i)=>[i?" · ":null,el("span",slug(r.result),effect[r.result]),": "+r.label])):null}

/* The Boardroom explains an answer. The Terminal shows what crossed the wire, and keeps the explanation with the evidence. */
const wire=(s,x)=>{const d=E.evidence(s,x.finding),lines=d.exchange.length?d.exchange:d.decoded;return el("pre","wire","$ ku "+x.run+"\n"+lines.join("\n"))};

/* Every documented question is listed from the start. Answers fill in where the question already is. */
function drawInvestigation(){const s=now.ctx.session,p=s.profile,next=E.nextStep(s),done=p.steps.filter(x=>s.findings[x.finding]),latest=done.at(-1),a=chosen();
 $("case").textContent=p.question;$("opening").textContent=p.opening;$("opening").hidden=done.length>0;$("reset").disabled=!s.trace.length;
 $("steps").replaceChildren(...p.steps.map(x=>{const f=s.findings[x.finding];
  if(f)return el("li","done"+(x.turn?" turn":""),el("h3",null,x.ask),el("p","found",badge(f.status),el("span",null,f.label+": "+f.value)),view==="terminal"?wire(s,x):el("p",null,E.meaning(s,x)),bearing(a,x.finding),proofOf(x,x===latest));
  if(x===next){const b=button(x.ask,"primary",()=>run(x.run,true));b.id="ask";b.disabled=busy;return el("li","current",b,view==="terminal"?el("code",null,"ku "+x.run):null)}
  return el("li",null,el("p","later",x.ask))}));
 const box=$("answer");box.hidden=!!next;box.replaceChildren();
 if(!next)box.append(...[el("h3",null,p.question),el("p","verdict-line",E.conclusion(s)),E.conclusion(s)===p.conclusion?el("p","boundary",p.boundary):null,...(p.then?[el("div","actions",button(p.then.label,"outline",()=>choose(p.then.card)))]:[])].filter(Boolean))}

function reveal(id){now.unfolded.set(id,true);draw();const d=$("evidence-"+id);d.querySelector("summary").focus({preventScroll:true});d.closest("li").scrollIntoView({block:"nearest",behavior:motion()})}

/* The credential, part by part. Each part leads to its evidence. */
function drawAnatomy(){const s=now.ctx.session;$("anatomy").replaceChildren(...E.anatomy(s).map(a=>{const known=a.finding&&s.profile.steps.some(x=>x.finding===a.finding),inner=[el("small",null,a.label),el("span","value",a.value),a.finding?badge(a.status):null].filter(Boolean);
 const cell=known?button("",null,()=>reveal(a.finding)):el("div");cell.append(...inner);return el("li",a.finding?"known":a.part==="trust"?"outside":null,cell)}))}

/* The outcome first, then what it rests on. Each line leads to the evidence behind it. */
function drawDecision(){const s=now.ctx.session,a=chosen(),asked=s.trace.length>0,steps=s.profile.steps;
 $("needs").replaceChildren(...E.assessments(s).map(x=>{const b=button("",null,()=>{now.chosen=x.need;draw();document.querySelector('#needs [aria-pressed="true"]').focus({preventScroll:true})});b.append(el("span",null,x.ask));if(asked)b.append(badge(x.verdict));b.setAttribute("aria-pressed",String(x.need===a.need));return b}));
 const more=el("details","support",el("summary",null,"Before you decide"),el("h3",null,"Confirm elsewhere"),el("ul","plain-list",...a.confirm.map(c=>el("li",null,c))),el("h3",null,"Consider instead"),el("p",null,a.alternative));
 more.open=support??(view==="boardroom"&&asked);more.ontoggle=()=>{if(more.open!==(support??(view==="boardroom"&&asked)))support=more.open};
 $("assessment").replaceChildren(el("div","outcome "+(asked?slug(a.verdict):"idle"),el("p","outcome-name",asked?a.verdict:"Nothing asked yet"),el("p",null,asked?a.reason:E.need(a.need).why+" Each answer will count for or against that."),
   ...(asked&&a.limit?[el("p","outcome-limit",el("b",null,"Limit. "),a.limit)]:[]),...(asked?[el("p",null,el("b",null,"Next. "),a.next)]:[])),
  el("ul","requirements",...a.requirements.map(r=>{const linked=s.findings[r.finding]&&steps.some(x=>x.finding===r.finding),li=el("li",slug(r.result)+(asked&&r.id===a.decidedBy?" decisive":""),el("span","mark",asked?r.result:"Open"),el("div",null,el("strong",null,r.label),asked?linked?button(r.basis,"basis",()=>reveal(r.finding)):el("small",null,r.basis):null));return li})),more)}

/* Saving, opening and reproducing evidence. The state is always in view. */
const files=()=>({passport:`keyunfold-${now.ctx.id}.passport.json`,report:`keyunfold-${now.ctx.id}-${chosen().need}.txt`});
function drawEvidence(){const s=now.ctx.session,id=now.ctx.id,p=s.profile,asked=s.trace.length>0,done=p.steps.filter(x=>s.findings[x.finding]).length,k=now.kept,open=reproduce??view==="terminal",need=chosen().need;
 $("progress").replaceChildren(`${done} of ${p.steps.length} answered`,...(asked?[el("span",k?.at===s.trace.length?"safe":"unsafe",k?.at===s.trace.length?k.how:"Not saved")]:[]));
 $("save-evidence").disabled=$("save-assessment").disabled=!asked;
 $("show-reproduce").setAttribute("aria-expanded",String(open));$("reproduce").hidden=!open;
 const line=(text,note)=>el("div","ran",el("code",null,text),el("span",null,note),copier("Copy command: "+text,text));
 $("reproduce").replaceChildren(line("ku shell "+id,"Ask the same questions yourself"),line(`ku assess ${id} ${need}`,done<p.steps.length?"Ask them all, then assess":"The same assessment"),line("ku lab replay "+files().passport,"Run your saved evidence again"))}

function drawConsole(){$("console").hidden=view!=="terminal";const n=E.nextStep(now.ctx.session);$("input").placeholder=n?n.run:"assess "+now.chosen;
 $("log").replaceChildren(...now.log.map(x=>el("div",x.ok?null:"failed",el("b",null,"ku> "+x.command),el("pre",null,x.text))));if(!now.log.length)$("log").append(el("p",null,"Press Run to use the suggestion, or type help."));$("log").scrollTop=$("log").scrollHeight}

function drawCredential(){const {id,session}=now.ctx,p=session.profile;
 $("question").textContent=titles[id]??p.name;$("objective").textContent=objectives[id];$("simulated").textContent="Simulated · "+p.standard;
 $("card").className=`card ${p.kind} ${id}`+(session.connected?" on":"");$("print").textContent=p.print;$("holder").textContent=holders[id]??"";
 $("card").setAttribute("aria-label",p.name+(session.connected?", powered":", not powered")+(holders[id]?". The fictional name Juan de la Cruz is embossed on it.":""));document.title=p.vertical+" · KeyUnfold Reader";
 for(const b of $("domains").children){const s=kept.get(b.dataset.card)?.ctx.session,some=!!s?.trace.length;b.setAttribute("aria-pressed",String(b.dataset.card===id));b.classList.toggle("asked",some);b.querySelector("i").textContent=some?", has evidence":""}
 if($("behind").dataset.card===id)return;$("behind").dataset.card=id;
 $("behind").replaceChildren(el("dl",null,...p.roles.flatMap(([r,m])=>[el("dt",null,r),el("dd",null,m)])),
  el("div","scroll",el("table",null,el("thead",null,el("tr",null,...["Layer","In practice","In this lab"].map(h=>{const t=el("th",null,h);t.scope="col";return t}))),el("tbody",null,...p.layers.map(l=>{const h=el("th",null,l.name);h.scope="row";return el("tr",null,h,el("td",null,l.standardConcept),el("td",null,l.labScope))})))),
  el("h3",null,"Public sources"),el("ul","plain-list",...E.passport(session).references.map(r=>{const a=el("a",null,r.title);a.href=r.url;a.rel="noopener noreferrer";a.target="_blank";return el("li",null,a)})))}

function draw(){document.body.dataset.view=view;for(const b of document.querySelectorAll("button[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));drawCredential();drawAnatomy();drawInvestigation();drawDecision();drawEvidence();drawConsole()}
const motion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
function remember(){try{const q=new URLSearchParams();if(now.ctx.id!=="unknown")q.set("card",now.ctx.id);if(view!=="boardroom")q.set("view",view);history.replaceState(null,"",location.pathname+(q.size?"?"+q:""))}catch{}}
/* A shorter credential must not pull the page up under the reader. */
function choose(id){if(busy)return;const main=document.querySelector("main");main.style.minHeight=Math.max(0,scrollY+innerHeight-main.offsetTop)+"px";now=visit(id);notify("");$("announce").textContent=now.ctx.session.profile.name+" is in the reader.";draw();remember()}

async function run(command,guided){if(busy)return;busy=true;const before=now,{id,session}=now.ctx;
 let r;try{r=await E.execute(now.ctx,command,window.crypto)}finally{busy=false}
 notify("");
 /* "use" puts a card in the reader afresh, as it does in ku. The card it replaces keeps its own session. */
 if(before.ctx.id!==id){const ctx={...before.ctx};before.ctx.id=id;before.ctx.session=session;now=fresh(ctx);kept.set(ctx.id,now);remember()}
 now.log.push({command,text:r.text,ok:r.ok});if(now.log.length>40)now.log.shift();
 const named=command.trim().split(/\s+/).at(-1);if(r.ok&&/^(ku\s+)?assess\b/.test(command.trim())&&now.ctx.session.profile.needs.includes(named))now.chosen=named;
 draw();
 if(!r.ok&&view!=="terminal"){notify(r.text,true);return}
 const s=now.ctx.session,last=s.profile.steps.filter(x=>s.findings[x.finding]).at(-1),f=last&&s.findings[last.finding];$("announce").textContent=guided&&f?`${f.status}. ${f.label}: ${f.value}`:"";
 if(guided){const target=E.nextStep(s)?$("ask"):$("answer");target.focus({preventScroll:true});target.scrollIntoView({block:"nearest",behavior:motion()})}}
function save(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

/* A saved passport is replayed in a session of its own. Only one that reproduces takes its credential's place here. */
async function openEvidence(file){if(!file)return;try{if(file.size>262144)throw Error("The file is over 256 KiB");let data;try{data=JSON.parse(await file.text())}catch{throw Error("This is not a JSON file")}
  const ctx=await E.restore(E.context(),data,window.crypto);now=fresh(ctx);now.kept={at:ctx.session.trace.length,how:"Reproduced from file"};kept.set(ctx.id,now);draw();remember();notify(`${ctx.session.profile.name}: every exchange in ${file.name} was run again and gave the same result. This shows it is consistent, not who made it.`)}
 catch(e){notify("Not opened. "+(e.message||e),true)}}

for(const id of domains){const b=button("",null,()=>choose(id));b.dataset.card=id;b.append(tabs[id]??E.card(id).vertical,el("i"));$("domains").append(b)}
$("domains").onkeydown=e=>{const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!step)return;e.preventDefault();const all=[...$("domains").children];all[(all.indexOf(e.target)+step+all.length)%all.length].focus()};
$("reset").onclick=()=>{const id=now.ctx.id;now=fresh(E.context(id));kept.set(id,now);notify("");$("announce").textContent="Started again. Nothing has been asked.";draw();$("ask").focus({preventScroll:true})};
$("open-evidence").onclick=()=>$("file").click();
$("save-evidence").onclick=()=>{const s=now.ctx.session;save(files().passport,E.stable(E.passport(s))+"\n","application/json");now.kept={at:s.trace.length,how:"Saved"};drawEvidence()};
$("save-assessment").onclick=()=>save(files().report,E.report(now.ctx.session,chosen())+"\n","text/plain");
$("show-reproduce").onclick=()=>{reproduce=$("reproduce").hidden;drawEvidence()};
$("workspace").ondragover=e=>{if([...e.dataTransfer.types].includes("Files"))e.preventDefault()};
$("workspace").ondrop=e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();openEvidence(e.dataTransfer.files[0])};
$("file").onchange=e=>{const f=e.target.files[0];e.target.value="";openEvidence(f)};
$("console-actions").append(copier("Copy the console log",()=>now.log.map(x=>"ku> "+x.command+"\n"+x.text).join("\n\n")));
for(const b of document.querySelectorAll("button[data-view]"))b.onclick=()=>{view=b.dataset.view;draw();remember()};
$("form").onsubmit=async e=>{e.preventDefault();const i=$("input"),c=i.value.trim()||i.placeholder;i.value="";past.push(c);at=past.length;if(c==="clear"){now.log=[];drawConsole()}else await run(c);i.focus({preventScroll:true})};
$("input").onkeydown=e=>{if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;e.preventDefault();at=Math.max(0,Math.min(past.length,at+(e.key==="ArrowUp"?-1:1)));e.target.value=past[at]??""};
/* z is the focus key across Edwardcher Online. Here it leaves the selector and the workspace. */
addEventListener("keydown",e=>{const zoomed=document.body.classList.contains("zoomed");if(e.defaultPrevented||e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.("input,textarea,select,[contenteditable]")||document.querySelector("dialog[open]"))return;
 if(e.key==="z"||(zoomed&&(e.key==="Escape"||e.key==="q"))){e.preventDefault();document.body.classList.toggle("zoomed");scrollTo(0,0)}});
$("release").textContent="KeyUnfold Reader "+E.catalog.release;
draw();
})();

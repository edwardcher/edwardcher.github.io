(function(){
"use strict";
const E=window.KUEngine,$=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null));return n};
const slug=t=>t.toLowerCase().replaceAll(" ","-");

/* The credential changes. The workspace does not.
   Each credential keeps its own session, so nothing learned from one can appear under another. */
const domains=["unknown","proximity","access","enterprise","converged","fido","banking","telecom","government","wallets","silent"];
const objectives={
 unknown:"Discover its capabilities before deciding whether to retain it.",
 proximity:"Find out whether a copy would open the same door.",
 access:"See what a card key adds, and what your readers must do.",
 converged:"Check both jobs. One working says nothing about the other.",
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
let intent=params.get("intent")==="order"?"order":"investigate",wish=blank(),order=null,turn=0,savedOrder=null;
/* A link may bring a starting point, such as ?intent=order&today=number&jobs=doors. Only known choices are taken, and nothing is written back. */
for(const [k,list] of [["today","today"],["jobs","jobs"],["must","must"]])wish[k]=(params.get(k)??"").split(",").filter(id=>E.catalog.order[list].some(x=>x.id===id));
if(wish.today.includes("none"))wish.today=["none"];
let view=params.get("view")==="terminal"?"terminal":"boardroom",past=[],at=0,busy=false,reproduce=null,support=null;

function blank(){return {today:[],jobs:[],must:[],why:[],have:[],lack:[]}}
const button=(text,cls,act)=>{const b=el("button",cls,text);b.type="button";b.onclick=act;return b};
const badge=t=>el("span","badge "+slug(t),t);
async function copy(text,b){const label=b.textContent;try{await navigator.clipboard.writeText(text);b.textContent="Copied"}catch{b.textContent="Select it to copy"}setTimeout(()=>{b.textContent=label},1600)}
const copier=(label,text)=>{const b=button("Copy","copy",()=>copy(typeof text==="function"?text():text,b));b.setAttribute("aria-label",label);return b};
function notify(text,bad){const n=$("notice");n.textContent=text;n.hidden=!text;n.classList.toggle("bad",!!bad)}

/* The bytes, limit and reference behind one finding. The Terminal opens the latest, and each is the reader's to change. */
function proofOf(x,latest){const {ctx,unfolded}=now,d=E.evidence(ctx.session,x.finding),box=el("details","evidence"),bytes=[...d.exchange,...(d.decoded.length?[...(d.exchange.length?[""]:[]),...d.decoded]:[])].join("\n"),row=(name,...kids)=>[el("dt",null,name),el("dd",null,...kids)];
 const usual=latest;box.id="evidence-"+x.finding;box.open=unfolded.get(x.finding)??usual;box.ontoggle=()=>{if(box.open!==(unfolded.get(x.finding)??usual))unfolded.set(x.finding,box.open)};
 const source=d.source&&el("a",null,d.source.title);if(source){source.href=d.source.url;source.target="_blank";source.rel="noopener noreferrer"}
 box.append(el("summary",null,"Evidence"),el("div","ran",el("code",null,d.command),copier("Copy command: "+d.command,d.command)),...(bytes?[el("div","bytes",el("pre",null,bytes),copier("Copy bytes for: "+x.ask,bytes))]:[]),
  el("dl",null,...(d.establishes?row("Means",d.establishes):[]),...row("Limit",d.limit),...row("In practice",d.practice),...(source?row("Read more",source):[])));return box}

/* What one answer does to the need on the right. This is what makes the two halves one instrument. */
const chosen=()=>{const all=E.assessments(now.ctx.session);return all.find(x=>x.need===now.chosen)??all[0]};
const effect={Met:"Meets",["Not met"]:"Does not meet",Unknown:"Leaves open"};
function bearing(a,id){const rs=a.requirements.filter(r=>r.finding===id);return rs.length?el("p","bears",...rs.flatMap((r,i)=>[i?" · ":null,el("span",slug(r.result),effect[r.result]),": "+r.label])):null}

/* The Terminal shows what crossed the wire, and keeps the explanation with the evidence. */
const wire=(s,x)=>{const d=E.evidence(s,x.finding),lines=d.exchange.length?d.exchange:d.decoded;return el("pre","wire","$ ku "+x.run+"\n"+lines.join("\n"))};

/* Every documented question is listed from the start. Answers fill in where the question already is. */
function drawInvestigation(){const s=now.ctx.session,p=s.profile,next=E.nextStep(s),done=p.steps.filter(x=>s.findings[x.finding]),latest=done.at(-1),a=chosen();
 $("case").textContent=p.question;$("opening").textContent=p.opening;$("opening").hidden=done.length>0;$("reset").disabled=!s.trace.length;
 $("steps").replaceChildren(...p.steps.map(x=>{const f=s.findings[x.finding];
  /* The Boardroom explains each answer once. What was established is in the credential above, what it decides is on the right. */
  if(f){const li=view==="boardroom"?el("li","done"+(x.turn?" turn":""),el("h3",null,x.ask),el("p",null,E.meaning(s,x))):el("li","done"+(x.turn?" turn":""),el("h3",null,x.ask),el("p","found",badge(f.status),el("span",null,f.label+": "+f.value)),wire(s,x),bearing(a,x.finding),proofOf(x,x===latest));li.id="step-"+x.finding;return li}
  if(x===next){const b=button(x.ask,"primary",()=>run(x.run,true));b.id="ask";b.disabled=busy;return el("li","current",b,view==="terminal"?el("code",null,"ku "+x.run):null)}
  return el("li",null,el("p","later",x.ask))}));
 const box=$("answer");box.hidden=!!next;box.replaceChildren();
 if(!next)box.append(...[el("p","verdict-line",E.conclusion(s)),E.conclusion(s)===p.conclusion?el("p","boundary",p.boundary):null,...(p.then||kindOf(p.id)?[el("div","actions",p.then?button(p.then.label,"outline",()=>choose(p.then.card)):null,kindOf(p.id)?button("Use this in a plan","outline",()=>planWith(p.id)):null)]:[])].filter(Boolean))}

/* Where a part of the credential was established: its evidence in the Terminal, its answer in the Boardroom. */
function reveal(id){if(view==="boardroom"){const li=$("step-"+id);li.tabIndex=-1;li.focus({preventScroll:true});li.scrollIntoView({block:"nearest",behavior:motion()});return}now.unfolded.set(id,true);draw();const d=$("evidence-"+id);d.querySelector("summary").focus({preventScroll:true});d.closest("li").scrollIntoView({block:"nearest",behavior:motion()})}

/* Where this question continues, for this credential and this need. Links open beside the page, so the evidence here is kept. */
const base=document.querySelector("link[rel=canonical]")?"":E.catalog.related.base;
const onward=l=>{const a=el("a",null,l.label);a.href=base+l.href;a.target="_blank";a.rel="noopener";return el("p","onward",a,el("span",null,l.why))};
let model="";
function lookup(){const {knowledge,match}=E.catalog.related,i=el("input"),go=el("a","outline","Find this model"),say=el("p","quiet"),box=el("div","lookup");i.id="model";i.value=model;i.autocomplete="off";i.spellcheck=false;i.placeholder="AAGUID, or the GetInfo answer in hex";
 const read=()=>{model=i.value.trim();let m=null,why="The simulated key names no model. To look one up, enter the AAGUID of a key you may examine. Security Key Test can read it for you.";if(model)try{m=E.modelOf(model);why=match}catch(e){why=e.message+"."}say.textContent=why;go.hidden=!m;if(m)go.href=base+m.href};
 go.target="_blank";go.rel="noopener";i.oninput=read;read();const test=el("a",null,"Security Key Test");test.href=base+"/toolbox/security-key-test/";test.target="_blank";test.rel="noopener";
 const label=el("label",null,"Model of a real key");label.htmlFor="model";
 box.append(el("dl","ladder",...knowledge.flatMap(([k,v])=>[el("dt",null,k),el("dd",null,v)])),label,el("div","actions",i,go,test),say);return box}
function drawFurther(){const list=E.related(now.ctx.id,chosen().need),box=$("further"),focus=document.activeElement?.id==="model";if(focus)return;box.hidden=!list.length;box.replaceChildren(...(list.length?[el("h3",null,"Take it further"),...list.flatMap(l=>[onward(l),l.lookup&&view==="terminal"?lookup():null])].filter(Boolean):[]))}

/* The credential, part by part. Each part leads to its evidence. */
function drawAnatomy(){const s=now.ctx.session;$("anatomy").replaceChildren(...E.anatomy(s).map(a=>{const known=a.finding&&s.profile.steps.some(x=>x.finding===a.finding),inner=[el("small",null,a.label),el("span","value",a.value),a.finding?badge(a.status):null].filter(Boolean);
 const cell=known?button("",null,()=>reveal(a.finding)):el("div");cell.append(...inner);return el("li",a.finding?"known":a.part==="trust"?"outside":null,cell)}))}

/* The outcome first, then what it rests on. Each line leads to the evidence behind it. */
function drawDecision(){const s=now.ctx.session,a=chosen(),asked=s.trace.length>0,steps=s.profile.steps;
 $("needs").replaceChildren(...E.assessments(s).map(x=>{const b=button("",null,()=>{now.chosen=x.need;draw();document.querySelector('#needs [aria-pressed="true"]').focus({preventScroll:true})});b.append(el("span",null,x.ask));if(asked)b.append(badge(x.verdict));b.setAttribute("aria-pressed",String(x.need===a.need));return b}));
 const fold=(title,...kids)=>el("details","support",el("summary",null,title),...kids),next=view==="terminal"?a.next:a.next.replace(/ \(ku [^)]*\)/,"");
 const more=fold("Before you decide",el("h3",null,"Confirm elsewhere"),el("ul","plain-list",...a.confirm.map(c=>el("li",null,c))),el("h3",null,"Consider instead"),el("p",null,a.alternative));
 more.open=support??false;more.ontoggle=()=>{if(more.open!==(support??false))support=more.open};
 const outcome=el("div","outcome "+(asked?slug(a.verdict):"idle"),el("p","outcome-name",asked?a.verdict:"Nothing asked yet"),el("p",null,!asked?E.need(a.need).why+" Each answer will count for or against that.":view==="terminal"?a.reason:E.brief(a,s)),
   ...(asked&&view==="terminal"&&a.limit?[el("p","outcome-limit",el("b",null,"Limit. "),a.limit)]:[]),...(asked?[el("p","next",el("b",null,"Next. "),next),el("p","scope",E.scope)]:[]));
 if(view==="boardroom"){
  /* Once something rules it out, what comes after it cannot change the answer. */
  const at=a.requirements.findIndex(r=>r.id===a.decidedBy),over=asked&&(/^Not suitable/.test(a.verdict)||at>=0&&a.requirements[at].command&&!E.nextStep(s)),shown=over?a.requirements.filter((r,k)=>r.result==="Met"||k===at):a.requirements,rest=a.requirements.length-shown.length;
  $("assessment").replaceChildren(outcome,el("ul","requirements",...shown.map(r=>{const s=E.standing(r);return el("li",slug(asked?r.setup?"setup":r.result:"open"),el("span","mark",asked?s.mark:"Open"),el("div",null,el("strong",null,r.label),asked&&s.why&&r.id!==a.decidedBy?el("small",null,s.why):null))})),rest?el("p","quiet",rest===1?"One more requirement depends on this.":`${rest} more requirements depend on this.`):"",more);return}
 const json=E.stable(a);
 $("assessment").replaceChildren(outcome,
  el("ul","requirements",...a.requirements.map(r=>{const linked=s.findings[r.finding]&&steps.some(x=>x.finding===r.finding),li=el("li",slug(r.result)+(asked&&r.id===a.decidedBy?" decisive":""),el("span","mark",asked?r.result:"Open"),el("div",null,el("strong",null,r.label),asked?linked?button(r.basis,"basis",()=>reveal(r.finding)):el("small",null,r.basis):null));return li})),more,
  ...(asked?[fold("Rule and data",el("p",null,a.decidedBy?`Decided by the requirement “${a.decidedBy}”, the first that applies under ${E.catalog.order.rules}.`:`Every requirement is met under ${E.catalog.order.rules}.`),el("div","bytes",el("pre",null,json),copier("Copy the assessment as JSON",json)))]:[]))}

/* The next order. The same engine and the same sessions as above: planning finishes the documented questions for each
   example it needs, so its evidence can be opened under Investigate. */
const plan=E.catalog.order,ready=()=>wish.today.length&&wish.jobs.length;
const strict=()=>wish.must.includes("copy")||wish.why.includes("copied")&&wish.jobs.includes("doors");
const relevant=()=>{const needs=plan.jobs.filter(j=>wish.jobs.includes(j.id)).map(j=>j.id==="doors"&&strict()?j.strict:j.need);return plan.site.filter(x=>x.needs.some(n=>needs.includes(n)))};
/* Evidence already gathered here is reused. The plan says where each piece came from. */
const kindOf=card=>plan.today.find(t=>t.card===card);
const planWith=card=>{const k=kindOf(card);if(!wish.today.includes(k.id))wish.today=[...wish.today.filter(x=>x!=="none"),k.id];setIntent("order");decide();scrollTo({top:0,behavior:"instant"})};
const origins=new Map(),originOf=id=>origins.get(id)??"run for this plan";
async function decide(){const mine=++turn;if(!ready()){order=null;return draw()}
 for(const t of plan.today)if(t.card&&wish.today.includes(t.id)&&!origins.has(t.card)){const v=kept.get(t.card);if(v?.ctx.session.trace.length)origins.set(t.card,v.kept?.how==="Reproduced from file"?"from your file":"from your investigation")}
 try{const o=await E.order(wish,window.crypto,id=>visit(id).ctx);for(const e of o.evidence)if(!origins.has(e.card.id))origins.set(e.card.id,"run for this plan");if(mine===turn){order=o;notify("")}}catch(e){if(mine===turn){order=null;notify(e.message||String(e),true)}}
 if(mine===turn)draw()}
function pick(list,id,on){wish[list]=on?[...wish[list],id]:wish[list].filter(x=>x!==id);
 if(list==="today"&&on)wish.today=id==="none"?["none"]:wish.today.filter(x=>x!=="none");
 if(!wish.jobs.includes("doors"))wish.must=wish.must.filter(x=>x!=="copy");if(wish.jobs.length<2)wish.must=wish.must.filter(x=>x!=="one");
 const asked=relevant().map(x=>x.id);for(const k of ["have","lack"])wish[k]=wish[k].filter(x=>asked.includes(x));decide()}
function drawQuestions(){const focus=document.activeElement?.id;
 const box=(list,x,type="checkbox")=>{const i=el("input");i.type=type;i.id=`${list}-${x.id}`;i.checked=wish[list].includes(x.id);i.onchange=()=>pick(list,x.id,i.checked);return el("label","choice",i,el("span",null,x.label,x.hint?el("small",null,x.hint):null))};
 const group=(title,note,...kids)=>el("fieldset",null,el("legend",null,title),note?el("p","quiet",note):null,...kids),grid=(...kids)=>el("div","choices",...kids),parts=[group("What do you use today?","Choose all that apply.",grid(...plan.today.map(x=>box("today",x))))];
 if(wish.today.length){const musts=plan.must.filter(m=>m.id==="copy"?wish.jobs.includes("doors"):wish.jobs.length>1);
  parts.push(group("What must it do next?",null,grid(...plan.jobs.map(x=>box("jobs",x))),...(musts.length?[el("p","quiet sub","No compromise on this"),grid(...musts.map(x=>box("must",x)))]:[])))}
 if(ready()){
  parts.push(group("What is in place?","Not known is a useful answer.",...relevant().map(x=>{const now=wish.have.includes(x.id)?"have":wish.lack.includes(x.id)?"lack":"";
   const row=el("div","site",el("span",null,x.label)),set=el("div","answers");row.setAttribute("role","radiogroup");row.setAttribute("aria-label",x.label);
   for(const [v,t] of [["have","In place"],["lack","Missing"],["","Not known"]]){const i=el("input");i.type="radio";i.name="site-"+x.id;i.id=`site-${x.id}-${v||"unknown"}`;i.checked=now===v;i.onchange=()=>{for(const k of ["have","lack"])wish[k]=wish[k].filter(y=>y!==x.id);if(v)wish[v]=[...wish[v],x.id];decide()};set.append(el("label",null,i,el("span",null,t)))}
   row.append(set);return row})));
  parts.push(group("Why are you looking again?","Optional.",grid(...plan.why.map(x=>box("why",x)))))}
 $("questions").replaceChildren(...parts);if(focus)$(focus)?.focus({preventScroll:true})}
function show(card,need){setIntent("investigate");choose(card);now.chosen=now.ctx.session.profile.needs.includes(need)?need:now.chosen;draw();$("investigation-title").scrollIntoView({block:"nearest"})}
/* What each type can do, for an owner who has not chosen yet. Filled once, from the engine. */
let types=null,details=false;
async function drawTypes(){const c=types??=await E.compare(window.crypto);const box=$("types");if(!box||box.firstChild)return;
 const table=el("table","types"),head=el("tr",null),wide=el("div","types-wide",table),short={door:"Open doors","door-key":"Refuse a copy at the door",workstation:"Sign in to computers",passkey:"Sign in to web services"};
 for(const t of ["Type",...c.jobs.map(j=>short[j.need]??j.label)]){const h=el("th",null,t);h.scope="col";head.append(h)}table.append(el("caption",null,"What each type can do"),el("thead",null,head));
 const body=el("tbody");for(const k of c.kinds){const h=el("th",null,k.label);h.scope="row";const row=el("tr",null,h);for(const r of k.results){const b=button(r.result,{Suitable:"met","Setup required":"setup","Insufficient evidence":"unknown"}[r.result]??"not-met",()=>show(k.credential,r.need));b.title=r.because;b.setAttribute("aria-label",`${k.label}: ${r.result}. See the evidence`);row.append(el("td",null,b))}body.append(row)}table.append(body);
 wide.tabIndex=0;wide.setAttribute("role","region");wide.setAttribute("aria-label","Comparison of credential types");box.append(wide,el("p","quiet limits","Every answer comes from the simulated examples. Choose one to see its evidence."))}
function drawResult(){const o=order;if(!o){queueMicrotask(drawTypes);$("result").replaceChildren(el("div","outcome idle",el("p","outcome-name","Nothing decided yet"),el("p",null,wish.today.length?"Now say what the credentials must do.":"Start with what you use today. If you are not sure, that is an answer.")),typesBox(),technical(null));return}
 const list=(title,items)=>items.length?[title?el("h3",null,title):null,el("ul","plain-list",...items.map(x=>el("li",null,x)))]:[],fold=(title,...kids)=>el("details","support",el("summary",null,title),...kids);
 const two=(name,x)=>el("div",null,el("dt",null,name),el("dd",null,el("strong",null,x.result),el("span",null,x.basis)));
 $("result").replaceChildren(el("div","outcome "+o.outcome.id,el("p","outcome-name",o.outcome.title),el("p","order-line",o.outcome.order),el("p",null,o.outcome.reason),el("p",null,el("b",null,"Next. "),o.outcome.next)),
  ...o.notes.map(n=>el("p","note",n)),
  el("dl","two",two("The credential",o.suitability.credential),two("The deployment",o.suitability.deployment)),
  el("h3","part","From today to what you need"),...o.technical.map(lane),
  el("h3","part","Your options"),el("ul","options",...o.options.map(x=>el("li",slug(x.standing),el("span","mark",x.standing),el("div",null,el("strong",null,x.label),el("small",null,x.reason))))),
  fold("What is not known, and what risk remains",...list("Not known",o.unknowns),...list("Risk that remains",o.residual)),
  fold("Before you order",...list("Verify yourself",o.checklist.verify),...list("Ask the supplier",o.checklist.supplier)),
  fold("Before you deploy",...list("",o.checklist.deployment)),
  compareFold(),fold("Assumptions",...list("",o.assumptions)),technical(o),el("p","quiet limits",o.limitations.join(" ")))}
/* One job: the credential of today, what it shows, what the site adds, and the job. The line is solid as far as the evidence goes. */
const tone={Met:"met","In place":"met","Setup required":"setup",Absent:"not-met",Missing:"not-met"},glyph={met:"✓",setup:"⚙︎","not-met":"✕",unknown:"?"};
function lane(x){let broken=false;const node=(label,state,why)=>{const t=tone[state]??"unknown",n=el("li",t+(broken?" after":""),el("i",null,glyph[t]),el("strong",null,label),el("span","mark",state),why?el("small",null,why):null);n.firstChild.setAttribute("aria-hidden","true");if(t!=="met")broken=true;return n};
 const sites=order.readiness.filter(r=>r.jobs.includes(x.job)),shown=x.requirements.map((r,k)=>node(r.label,r.state,r.state==="Met"||r.basis===x.requirements[k-1]?.basis?null:r.why??r.basis)),site=sites.map(r=>node(r.label,r.answer)),t={Suitable:"met","Setup required":"setup","Insufficient evidence":"unknown"}[x.result]??"not-met",link=x.credential&&E.related(x.credential,x.need)[0];
 return el("section","lane",el("header",null,el("span",null,x.kind),el("b",null,"→"),el("strong",null,x.label),el("span","mark "+t,x.result)),
  el("p","quiet","What the credential shows",x.credential?" · simulated"+(/file/.test(originOf(x.credential))?", "+originOf(x.credential):""):""),el("ol","track",...shown),el("p","quiet","What your site needs · as you said"),el("ol","track",...site),
  el("div","lane-links",x.credential?button("See the evidence","basis",()=>show(x.credential,x.need)):null,link?onward(link):null))}
/* For whoever has to check the decision: the rule that decided it, and the commands that reach it again. */
function technical(o){const act=(id,label,go)=>{const b=button(label,"outline",go);b.id=id;return b},load=act("order-import","Import evidence",()=>$("file").click());
 if(!o)return el("details","support",el("summary",null,"Technical details"),el("p","quiet","Continue from a saved plan, or add a credential you investigated."),el("div","actions",load));
 const d=el("details","support",el("summary",null,"Technical details"),el("p","quiet",`Decided by rule ${o.outcome.rule}, under ${o.rules}.`),...(o.evidence.length?[el("p","quiet","Evidence: "+o.evidence.map(e=>e.card.name+", "+originOf(e.card.id)).join("; ")+".")]:[]),el("div","actions",act("order-export","Export evidence",exportEvidence),load,el("span",savedOrder===E.stable(o)?"safe":"unsafe",savedOrder===E.stable(o)?"Exported":"Not exported")),el("div","reproduce",ran("ku "+E.orderCommand(o.intent),"The same decision in a terminal"),ran("ku lab replay keyunfold-order.json","Run the saved evidence and rules again"),ran("ku order compare","Compare the types of credential")));d.open=details;d.ontoggle=()=>{details=d.open};return d}
function typesBox(){const d=el("div");d.id="types";return d}
function compareFold(){const d=el("details","support",el("summary",null,"Compare the other types"),typesBox());d.ontoggle=()=>d.open&&drawTypes();return d}
function setIntent(name){intent=name;notify("");draw();remember()}

/* Exporting, importing and reproducing evidence. */
const files=()=>({passport:`keyunfold-${now.ctx.id}.passport.json`,report:`keyunfold-${now.ctx.id}-${chosen().need}.txt`});
const ran=(t,note)=>el("div","ran",el("code",null,t),el("span",null,note),copier("Copy command: "+t,t));
function drawOrderBar(){$("progress").replaceChildren(order?order.outcome.title:"No decision yet");$("save-assessment").disabled=!order;$("reproduce").hidden=true}
function drawEvidence(){if(intent==="order")return drawOrderBar();const s=now.ctx.session,id=now.ctx.id,p=s.profile,asked=s.trace.length>0,done=p.steps.filter(x=>s.findings[x.finding]).length,k=now.kept,open=view==="terminal"&&(reproduce??true),need=chosen().need;
 $("progress").replaceChildren(`${done} of ${p.steps.length} answered`,...(asked&&view==="terminal"?[el("span",k?.at===s.trace.length?"safe":"unsafe",k?.at===s.trace.length?k.how:"Evidence not exported")]:[]));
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

/* A plan is one decision, so it has one presentation. Two views belong to an investigation. */
function draw(){document.body.dataset.view=intent==="order"?"boardroom":view;for(const b of document.querySelectorAll("button[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));const planning=intent==="order";
 for(const b of document.querySelectorAll("button[data-intent]"))b.setAttribute("aria-pressed",String(b.dataset.intent===intent));
 for(const [q,on] of [[".domains",!planning],[".overview",!planning],["#lab",!planning],[".behind",!planning],[".view",!planning],["#show-reproduce",!planning&&view==="terminal"],["#open-evidence",!planning&&view==="terminal"],["#save-evidence",!planning&&view==="terminal"],[".order-head",planning],["#order",planning]])document.querySelector(q).hidden=!on;
 document.querySelector(".skip").href=planning?"#choices":"#investigation";
 drawCredential();if(planning){document.title="Plan the next card order · KeyUnfold Reader";drawQuestions();drawResult()}else{drawAnatomy();drawInvestigation();drawDecision();drawFurther();drawConsole()}drawEvidence()}
const motion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
function remember(){try{const q=new URLSearchParams();if(intent==="order")q.set("intent","order");else if(now.ctx.id!=="unknown")q.set("card",now.ctx.id);if(view!=="boardroom"&&intent!=="order")q.set("view",view);history.replaceState(null,"",location.pathname+(q.size?"?"+q:""))}catch{}}
/* A shorter credential must not pull the page up under the reader. */
function choose(id){if(busy)return;const y=scrollY,main=document.querySelector("main");main.style.minHeight=Math.max(0,scrollY+innerHeight-main.offsetTop)+"px";now=visit(id);notify("");$("announce").textContent=now.ctx.session.profile.name+" is in the reader.";draw();scrollTo({top:y,behavior:"instant"});remember()}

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
  if(data?.schema==="keyunfold.order.v2"){const {output,contexts}=await E.rebuildOrder(data,window.crypto);turn++;for(const c of contexts){const v=fresh(c);v.kept={at:c.session.trace.length,how:"Reproduced from file"};kept.set(c.id,v);origins.set(c.id,"from your file")}
   wish=structuredClone(output.intent);order=output;savedOrder=E.stable(output);setIntent("order");notify(`${file.name}: every exchange and rule was run again and gave the same decision. This shows it is consistent, not who made it.`);return}
  const ctx=await E.restore(E.context(),data,window.crypto),mine=kindOf(ctx.id);origins.delete(ctx.id);
  /* While planning, a credential the planner compares joins the plan. Any other opens as an investigation. */
  if(intent==="order"&&mine){const v=fresh(ctx);v.kept={at:ctx.session.trace.length,how:"Reproduced from file"};kept.set(ctx.id,v);origins.set(ctx.id,"from your file");wish.today=[...new Set([...wish.today.filter(x=>x!=="none"),mine.id])];await decide();notify(`${file.name} was run again and gave the same result. “${mine.label}” is now part of this plan.`);return}
  intent="investigate";now=fresh(ctx);now.kept={at:ctx.session.trace.length,how:"Reproduced from file"};kept.set(ctx.id,now);draw();remember();notify(`${ctx.session.profile.name}: every exchange in ${file.name} was run again and gave the same result. This shows it is consistent, not who made it.${data.release===E.catalog.release?"":` It came from release ${data.release}. Its verdicts were reached again under today’s rules.`}`)}
 catch(e){notify("Not imported. "+(e.message||e),true)}}

for(const id of domains){const b=button("",null,()=>choose(id));b.dataset.card=id;b.append(tabs[id]??E.card(id).vertical,el("i"));$("domains").append(b)}
$("domains").onkeydown=e=>{const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!step)return;e.preventDefault();const all=[...$("domains").children];all[(all.indexOf(e.target)+step+all.length)%all.length].focus()};
$("reset").onclick=()=>{const id=now.ctx.id;now=fresh(E.context(id));kept.set(id,now);origins.delete(id);notify("");$("announce").textContent="Started again. Nothing has been asked.";draw();$("ask").focus({preventScroll:true})};
$("open-evidence").onclick=()=>$("file").click();
const exportEvidence=()=>{if(intent==="order"){savedOrder=E.stable(order);save("keyunfold-order.json",savedOrder+"\n","application/json");return draw()}const s=now.ctx.session;save(files().passport,E.stable(E.passport(s))+"\n","application/json");now.kept={at:s.trace.length,how:"Evidence exported"};drawEvidence()};
$("save-evidence").onclick=exportEvidence;
$("save-assessment").onclick=()=>intent==="order"?save("keyunfold-order.txt",E.orderText(order)+"\n","text/plain"):save(files().report,E.report(now.ctx.session,chosen())+"\n","text/plain");
$("show-reproduce").onclick=()=>{reproduce=$("reproduce").hidden;drawEvidence()};
$("workspace").ondragover=e=>{if([...e.dataTransfer.types].includes("Files"))e.preventDefault()};
$("workspace").ondrop=e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();openEvidence(e.dataTransfer.files[0])};
$("file").onchange=e=>{const f=e.target.files[0];e.target.value="";openEvidence(f)};
$("console-actions").append(copier("Copy the console log",()=>now.log.map(x=>"ku> "+x.command+"\n"+x.text).join("\n\n")));
for(const b of document.querySelectorAll("button[data-intent]"))b.onclick=()=>{if(!busy)setIntent(b.dataset.intent)};
$("order-reset").onclick=()=>{wish=blank();decide();$("today-number").focus({preventScroll:true})};
$("questions").onsubmit=e=>e.preventDefault();
for(const b of document.querySelectorAll("button[data-view]"))b.onclick=()=>{view=b.dataset.view;draw();remember()};
$("form").onsubmit=async e=>{e.preventDefault();const i=$("input"),c=i.value.trim()||i.placeholder;i.value="";past.push(c);at=past.length;if(c==="clear"){now.log=[];drawConsole()}else await run(c);i.focus({preventScroll:true})};
$("input").onkeydown=e=>{if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;e.preventDefault();at=Math.max(0,Math.min(past.length,at+(e.key==="ArrowUp"?-1:1)));e.target.value=past[at]??""};
/* z is the focus key across Edwardcher Online. Here it leaves the selector and the workspace. */
addEventListener("keydown",e=>{const zoomed=document.body.classList.contains("zoomed");if(e.defaultPrevented||e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.("input,textarea,select,[contenteditable]")||document.querySelector("dialog[open]"))return;
 if(e.key==="z"||(zoomed&&(e.key==="Escape"||e.key==="q"))){e.preventDefault();document.body.classList.toggle("zoomed");scrollTo(0,0)}});
$("release").textContent="KeyUnfold Reader "+E.catalog.release;
draw();if(intent==="order"&&ready())decide();
})();

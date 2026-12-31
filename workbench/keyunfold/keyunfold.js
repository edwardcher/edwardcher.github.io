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
for(const k of ["today","jobs","must"])wish[k]=(params.get(k)??"").split(",").filter(id=>E.catalog.order[k].some(x=>x.id===id));
if(wish.today.includes("none"))wish.today=["none"];
/* Without one, the page opens on an example, so that the first thing seen is a plan and not a form. */
if(!wish.today.length&&!wish.jobs.length)wish=E.fromExample(E.catalog.order.examples[0].id);
let view=params.get("view")==="terminal"?"terminal":"boardroom",past=[],at=0,busy=false,reproduce=null,support=null;

function blank(){return E.blank()}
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
/* Evidence already gathered here is reused. The plan says where each piece came from. */
const kindOf=card=>plan.today.find(t=>t.card===card);
const planWith=card=>{const k=kindOf(card);if(wish.example.length)wish=blank();if(!wish.today.includes(k.id))wish.today=[...wish.today.filter(x=>x!=="none"),k.id];setIntent("order");decide();scrollTo({top:0,behavior:"instant"})};
const origins=new Map(),originOf=id=>origins.get(id)??"run for this plan";
async function decide(){const mine=++turn;if(!ready()){order=null;return draw()}
 for(const t of plan.today)if(t.card&&wish.today.includes(t.id)&&!origins.has(t.card)){const v=kept.get(t.card);if(v?.ctx.session.trace.length)origins.set(t.card,v.kept?.how==="Reproduced from file"?"from your file":"from your investigation")}
 try{const o=await E.order(wish,window.crypto,id=>visit(id).ctx);for(const e of o.evidence)if(!origins.has(e.card.id))origins.set(e.card.id,"run for this plan");if(mine===turn){order=o;wish=structuredClone(o.intent);notify("")}}catch(e){if(mine===turn){order=null;notify(e.message||String(e),true)}}
 if(mine===turn)draw()}
/* Any answer of your own makes the situation yours. An example says so until then. */
const own=()=>{wish.example=[];wish.route=[]};
const setList=(list,id,on)=>{wish[list]=wish[list].filter(x=>x!==id);if(on)wish[list].push(id)};
function pick(list,id,on){own();setList(list,id,on);if(list==="today"&&on)wish.today=id==="none"?["none"]:wish.today.filter(x=>x!=="none");decide()}
function reply(key,value){own();const [type,...rest]=key.split(":"),id=rest.join(":");
 if(type==="mix")wish.mix=value?[value]:[];
 else for(const k of type==="cred"?["works","fails"]:["have","think","lack"])setList(k,id,k===value);
 decide()}
const REPLIES={site:[["have","Yes, tested"],["think","I think so"],["lack","No"],["","Not known"]],cred:[["works","It worked"],["fails","It did not"],["","Not tried"]],mix:[...plan.mix.answers.map(x=>[x.id,x.label]),["","Not known"]]};
const given=key=>{const [type,...rest]=key.split(":"),id=rest.join(":");return type==="mix"?wish.mix[0]??"":(type==="cred"?["works","fails"]:["have","think","lack"]).find(k=>wish[k].includes(id))??""};
/* One question, wherever it is asked. The same answers in the same order. */
function replies(key,label,where){const set=el("div","answers");set.setAttribute("role","radiogroup");set.setAttribute("aria-label",label);
 for(const [v,t] of REPLIES[key.split(":")[0]]){const i=el("input");i.type="radio";i.name=where+"-"+key;i.id=`${where}-${key.replaceAll(":","-")}-${v||"unknown"}`;i.checked=given(key)===v;i.onchange=()=>reply(key,v);set.append(el("label",null,i,el("span",null,t)))}
 return set}
let more=false;
function drawQuestions(){const focus=document.activeElement?.id,mine=wish.example[0];
 $("examples").replaceChildren(...plan.examples.map(x=>{const b=button("","example",()=>{wish=E.fromExample(x.id);decide()});b.setAttribute("aria-pressed",String(x.id===mine));b.id="example-"+x.id;b.append(el("strong",null,x.label),el("small",null,x.story));return b}));
 $("situation").textContent=mine?"This is an invented example. Change any answer and it becomes yours.":ready()?"Your own answers. They stay on this page.":"Start with what people need to do.";
 const box=(list,x)=>{const i=el("input");i.type="checkbox";i.id=`${list}-${x.id}`;i.checked=wish[list].includes(x.id);i.onchange=()=>pick(list,x.id,i.checked);return el("label","choice",i,el("span",null,x.label,x.hint?el("small",null,x.hint):null))};
 const group=(title,note,...kids)=>el("fieldset",null,el("legend",null,title),note?el("p","quiet",note):null,...kids),grid=(...kids)=>el("div","choices",...kids);
 const musts=plan.must.filter(m=>m.needs==="doors"?wish.jobs.includes("doors"):m.needs==="two"?wish.jobs.length>1:true);
 const parts=[group("What do people need to do?",null,grid(...plan.jobs.map(x=>box("jobs",x)))),group("What do they carry today?","Choose all that apply. Not knowing is an answer.",grid(...plan.today.map(x=>box("today",x))),
  wish.today.length>1?el("div","site",el("span",null,plan.mix.ask,el("small",null,plan.mix.hint)),replies("mix",plan.mix.ask,"ask")):null)];
 if(ready())parts.push(group("What cannot be given up?","Leave these out if they do not matter.",grid(...musts.map(x=>box("must",x)))));
 if(order){const known=order.facts.filter(f=>f.answer!=="Not known").length,d=el("details","around",el("summary",null,"What surrounds the card",el("small",null,`${known} of ${order.facts.length} answered`)),el("p","quiet","Answer only what you know. The plan asks for the one that matters most."),
   ...order.facts.map(f=>el("div","site",el("span",null,f.ask,el("small",null,plan.site.find(x=>x.id===f.id).hint)),replies("site:"+f.id,f.ask,"ask"))));d.open=more;d.ontoggle=()=>{more=d.open};parts.push(d)}
 $("questions").replaceChildren(...parts);if(focus)$(focus)?.focus({preventScroll:true})}
function show(card,need){setIntent("investigate");choose(card);now.chosen=now.ctx.session.profile.needs.includes(need)?need:now.chosen;draw();$("investigation-title").scrollIntoView({block:"nearest"})}

/* What one example of each type shows. Filled once, from the engine. */
let types=null,details=false;
async function drawTypes(){const c=types??=await E.compare(window.crypto);const box=$("types");if(!box||box.firstChild)return;
 const table=el("table","types"),head=el("tr",null),wide=el("div","types-wide",table),short={door:"Open doors","door-key":"Refuse a copy at the door",workstation:"Sign in to computers",passkey:"Sign in to web services"};
 for(const t of ["Type",...c.jobs.map(j=>short[j.need]??j.label)]){const h=el("th",null,t);h.scope="col";head.append(h)}table.append(el("caption",null,"What one example of each type shows"),el("thead",null,head));
 const body=el("tbody");for(const k of c.kinds){const h=el("th",null,k.label);h.scope="row";const row=el("tr",null,h);for(const r of k.results){const b=button(r.result,{"Shown by the example":"met","Needs setup":"setup","Not enough evidence":"unknown"}[r.result]??"not-met",()=>show(k.credential,r.need));b.title=r.because;b.setAttribute("aria-label",`${k.label}: ${r.result}. See the evidence`);row.append(el("td",null,b))}body.append(row)}table.append(body);
 wide.tabIndex=0;wide.setAttribute("role","region");wide.setAttribute("aria-label","Comparison of credential types");box.append(wide,el("p","quiet limits",c.limitations[1]+" Choose an answer to see its evidence."))}
function typesBox(){const d=el("div");d.id="types";return d}
function compareFold(){const d=el("details","support",el("summary",null,"Compare the types of credential"),typesBox());d.ontoggle=()=>d.open&&drawTypes();return d}

/* A line from the credential to the people who run it, today and afterwards. It is whole only as far as something was tested or assumed. */
const ICON={credential:"M3 6h18v12H3zM6 10h5v4H6zM14 14h4",reader:"M7 3h10v18H7zM10 7h4M12 12v.01M9.5 16a4 4 0 0 1 5 0",application:"M3 5h18v13H3zM3 9h18M9 21h6",service:"M4 4h16v6H4zM4 14h16v6H4zM7 7h.01M7 17h.01",operations:"M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.6-3.6 3.4-6 7-6s6.4 2.4 7 6"};
const icon=layer=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS(s.namespaceURI,"path");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");p.setAttribute("d",ICON[layer]);s.append(p);return s};
const NOW={shown:["met","Tested"],assumed:["met","Assumed"],setup:["setup","Not set up"],no:["not-met","Cannot do it"],open:["unknown","Not known"]},THEN={keep:["met","Stays"],verify:["unknown","Check first"],configure:["setup","Set up"],add:["add","New"],gap:["not-met","Not fixed"]};
function lane(l){const side=(name,nodes,word)=>{const list=el("ol","chain",...nodes.map(n=>{const [tone,text]=word(n);return el("li",tone,icon(n.layer),el("span",null,el("strong",null,n.node),el("small","mark",text)))}));list.setAttribute("aria-label",name);return el("div",null,el("h4",null,name),list)};
 const missing=n=>n.layer==="credential"&&n.node==="Nothing yet"?["not-met","Nothing"]:n.layer!=="credential"&&n.state==="no"?["not-met","Missing"]:n.layer!=="credential"&&n.state==="setup"?["setup","Missing"]:NOW[n.state];
 return el("section","lane",el("header",null,el("strong",null,l.label),l.group?el("span",null,l.group):null),el("div","sides",side("Today",l.today,missing),side("After the plan",l.after,n=>THEN[n.change])))}

/* One step: what to do first, and the reasoning one level down. */
const unfoldedSteps=new Set();
function step(a){const d=el("details","step",el("summary",null,el("strong",null,a.title),el("small",null,a.layer)),el("dl",null,...[["Why",a.why],["Confirmed by",a.proof],["Could change it",a.change]].flatMap(([k,v])=>[el("dt",null,k),el("dd",null,v)])));
 if(a.answer)d.append(el("div","reply",el("p","quiet",a.answer.ask),replies(a.answer.key,a.answer.ask,"step")));
 d.id="plan-"+a.id.replaceAll(":","-");d.open=unfoldedSteps.has(a.id);d.ontoggle=()=>{d.open?unfoldedSteps.add(a.id):unfoldedSteps.delete(a.id)};return d}
let allChecks=false;
function bucket(id,title,note){const items=order.plan.filter(a=>a.bucket===id);if(!items.length)return null;const many=id==="verify"&&items.length>4&&!allChecks,shown=many?items.slice(0,3):items;
 return el("section","bucket "+id,el("h3",null,title,el("small",null,note)),...shown.map(step),many?button(`Show ${items.length-3} more checks`,"basis",()=>{allChecks=true;draw()}):null)}
function first(){const f=order.first;if(!f)return null;const line=(k,v)=>el("p",null,el("b",null,k+". "),v+".");
 return el("section","first",el("h3",null,"Settle this first"),el("p","ask",f.ask),el("div","forks",line(f.ifYes,f.yes),line(f.ifNo,f.no)),replies(f.key,f.ask,"first"))}
function routes(){return el("ul","routes",...order.routes.map(r=>{const on=r.id===order.outcome.route,li=el("li",slug(r.standing).replace(",","")+(on?" shown":""),el("header",null,el("strong",null,r.label),el("span","mark",r.standing)),el("p",null,r.buys.length?"Buys "+r.buys.join(", and ")+".":"Buys nothing.",...r.leaves.map(x=>" "+x)),el("p","quiet",el("b",null,"For. "),r.gain),el("p","quiet",el("b",null,"Against. "),r.cost));
  if(order.routes.length>1){const b=button(on?"Shown above":"Show this plan","outline",()=>{wish.route=r.standing==="Recommended"?[]:[r.id];decide().then(()=>$("advice-title").scrollIntoView({block:"start",behavior:motion()}))});b.disabled=on;b.setAttribute("aria-label",`${on?"Shown above":"Show this plan"}: ${r.label}`);li.append(b)}return li}))}
function drawResult(){const o=order;if(!o){$("result").replaceChildren(el("div","outcome idle",el("p","outcome-name","Nothing to plan yet"),el("p",null,wish.jobs.length?"Now say what people carry today. “Nothing yet” and “nobody can identify” both count.":"Say what people need to do, or open one of the examples.")),compareFold(),technical(null));return}
 const list=(title,items)=>items.length?[title?el("h3",null,title):null,el("ul","plain-list",...items.map(x=>el("li",null,x)))]:[],fold=(title,...kids)=>{const d=el("details","support",el("summary",null,title),...kids);return d};
 const said=el("ul","requirements wide",...o.credentials.map(c=>el("li",{shown:"met",assumed:"unknown",setup:"setup",no:"not-met",open:"unknown"}[c.state],el("span","mark",plan.states[c.state]),el("div",null,el("strong",null,`${c.label}: ${plan.jobs.find(j=>j.id===c.job).label.toLowerCase()}`),el("small",null,c.why),c.example?button("See the simulated evidence","basis",()=>show(c.example,c.need)):null))));
 $("result").replaceChildren(...[el("div","outcome "+o.outcome.id,el("p","outcome-name",o.outcome.title),el("p","order-line",o.outcome.order),el("p",null,o.outcome.reason),o.outcome.recommended?null:el("p","quiet","You are looking at another route. It is not the one these answers point to.")),first(),
  el("h3","part","From today to afterwards"),el("div","lanes",...o.lines.map(lane)),
  el("h3","part","The plan"),el("div","plan",bucket("keep","Keep","stays in use"),bucket("verify","Check or pilot","before money is spent"),bucket("configure","Set up","with what you have"),bucket("add","Add or replace",o.plan.some(a=>a.bucket==="add"&&a.after.length)?"after the checks and setup above":"samples first")),
  el("h3","part","Other ways to do it"),routes(),
  fold("What each credential shows",said,el("p","quiet limits","“Assumed” means that a simulated card of this type did it. Nobody has tried yours.")),compareFold(),
  fold("Before you order and deploy",...list("Ask the supplier",o.supplier),...list("Check before you deploy",o.confirm)),fold("Assumptions, and the risk that remains",...list("Assumptions",o.assumptions),...list("Risk that remains",o.residual)),
  technical(o),el("p","quiet limits",o.limitations.join(" "))].filter(Boolean))}
/* For whoever has to check the plan: the rules that made it, and the commands that reach it again. */
function technical(o){const act=(id,label,go)=>{const b=button(label,"outline",go);b.id=id;return b},load=act("order-import","Import evidence",()=>$("file").click());
 if(!o)return el("details","support",el("summary",null,"Technical details"),el("p","quiet","Continue from a saved plan, or add a credential you investigated."),el("div","actions",load));
 const d=el("details","support",el("summary",null,"Technical details"),el("p","quiet",`Made under ${o.rules}.`),...(o.evidence.length?[el("p","quiet","Evidence: "+o.evidence.map(e=>e.card.name+", "+originOf(e.card.id)).join("; ")+".")]:[]),el("div","actions",act("order-export","Export evidence",exportEvidence),load,el("span",savedOrder===E.stable(o)?"safe":"unsafe",savedOrder===E.stable(o)?"Exported":"Not exported")),el("div","reproduce",ran("ku "+E.orderCommand(o.intent),"The same plan in a terminal"),ran("ku lab replay keyunfold-order.json","Run the saved evidence and rules again"),ran("ku order compare","Compare the types of credential")));d.open=details;d.ontoggle=()=>{details=d.open};return d}
function setIntent(name){intent=name;notify("");draw();remember();if(name==="order"&&!order&&ready())decide()}

/* Exporting, importing and reproducing evidence. */
const files=()=>({passport:`keyunfold-${now.ctx.id}.passport.json`,report:`keyunfold-${now.ctx.id}-${chosen().need}.txt`});
const ran=(t,note)=>el("div","ran",el("code",null,t),el("span",null,note),copier("Copy command: "+t,t));
function drawOrderBar(){$("progress").replaceChildren(order?(order.situation.from==="example"?"Example · ":"")+order.outcome.title:"No plan yet");$("save-assessment").disabled=!order;$("reproduce").hidden=true}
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
  if(data?.schema===E.ORDER){const {output,contexts}=await E.rebuildOrder(data,window.crypto);turn++;for(const c of contexts){const v=fresh(c);v.kept={at:c.session.trace.length,how:"Reproduced from file"};kept.set(c.id,v);origins.set(c.id,"from your file")}
   wish=structuredClone(output.intent);order=output;savedOrder=E.stable(output);setIntent("order");notify(`${file.name}: every exchange and rule was run again and gave the same plan. This shows it is consistent, not who made it.`);return}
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
$("order-reset").onclick=()=>{wish=blank();unfoldedSteps.clear();allChecks=more=false;decide();$("jobs-doors").focus({preventScroll:true})};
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

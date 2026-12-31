/* The next card order. From what an organisation says it has and needs, to a short plan that says why.
 *
 * Four things stay apart, because each fails on its own: what a credential can do, how it is set up, whether the reader
 * and the application work with it, and whether anybody runs it. A card type never proves any of them. It is put to a
 * simulated example with the same assess() the Reader uses, and counts as an assumption until the reader has tried a
 * real one. There is no score: a design is preferred when it leaves less undone, then when it throws away nothing
 * that works, then when it buys less. */
(function(root){
"use strict";
const make=({catalog,assess,finish,context,setCard,passport,rebuild,stable,differs,wrap,pad})=>{
const P=catalog.order,ORDER="keyunfold.order.v3",DECISION=P.decision;
const by=(list,id)=>list.find(x=>x.id===id),uniq=a=>[...new Set(a)],lower=t=>t[0].toLowerCase()+t.slice(1),upper=t=>t[0].toUpperCase()+t.slice(1);
const and=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a.at(-1);
const owned=P.today.filter(t=>t.id!=="none"),pairs=owned.flatMap(t=>P.jobs.map(j=>({id:t.id+":"+j.id,label:t.label+": "+lower(j.label)})));
const LISTS={today:P.today,jobs:P.jobs,must:P.must,mix:P.mix.answers,have:P.site,think:P.site,lack:P.site,works:pairs,fails:pairs,route:P.routes,example:P.examples};
const SINGLE=["mix","route","example"],REQUIRED="Say what people use today and what they need to do. Example: order today=number jobs=doors";

/* ---- The choices ---- */
const blank=()=>Object.fromEntries(Object.keys(LISTS).map(k=>[k,[]]));
const fromExample=id=>({...blank(),...structuredClone(by(P.examples,id).intent),example:[id]});
function readIntent(words){let intent=blank();
 for(const w of words){const [name,list,...more]=w.split("=");
  if(!Object.hasOwn(intent,name)||!list||more.length)throw Error("Use: order today=… jobs=… Type order to see the choices");
  for(const id of list.split(",")){if(!by(LISTS[name],id))throw Error("Unknown choice for "+name+": "+id+". Try: "+LISTS[name].map(x=>x.id).join(", "));if(!intent[name].includes(id))intent[name].push(id)}}
 if(intent.example.length===1&&words.length===1)intent=fromExample(intent.example[0]);
 return tidy(intent)}
/* One order for every list, so the same choices always give the same plan and the same command. */
function tidy(raw){const intent={},keys=Object.keys(LISTS);
 if(!raw||typeof raw!=="object"||Object.keys(raw).length!==keys.length)throw Error("Unsupported choices");
 for(const k of keys){if(!Array.isArray(raw[k])||!raw[k].every(id=>by(LISTS[k],id)))throw Error("Unsupported choices");intent[k]=LISTS[k].filter(x=>raw[k].includes(x.id)).map(x=>x.id);
  if(SINGLE.includes(k)&&intent[k].length>1)throw Error("Choose one for "+k)}
 if(!intent.today.length||!intent.jobs.length)throw Error(REQUIRED);
 const twice=(a,b)=>intent[a].find(id=>intent[b].includes(id));
 if(twice("have","lack")||twice("have","think")||twice("think","lack")||twice("works","fails"))throw Error("The same thing cannot have two answers");
 if(intent.today.includes("none")&&intent.today.length>1)throw Error("“Nothing yet” cannot be combined with cards you use");
 /* What cannot apply is dropped, so that an old answer never steers a new question. */
 const drop=(k,keep)=>{intent[k]=intent[k].filter(keep)};
 if(!intent.jobs.includes("doors"))drop("must",m=>m!=="copy"&&m!=="readers");if(intent.jobs.length<2)drop("must",m=>m!=="one");
 if(intent.today.length<2)intent.mix=[];
 for(const k of ["works","fails"])drop(k,p=>{const [t,j]=p.split(":");return intent.today.includes(t)&&intent.jobs.includes(j)});
 for(const k of ["have","think","lack"])drop(k,id=>asks(intent).some(x=>x.id===id));
 if(intent.example.length&&!sameAs(intent,intent.example[0]))intent.example=[];
 return intent}
const sameAs=(i,id)=>{const e=fromExample(id);return Object.keys(LISTS).every(k=>["example","route"].includes(k)||LISTS[k].filter(x=>e[k].includes(x.id)).map(x=>x.id).join()===i[k].join())};
const command=i=>"order "+(i.example.length&&!i.route.length?"example="+i.example[0]:Object.keys(LISTS).filter(k=>i[k].length&&k!=="example").map(k=>k+"="+i[k].join(",")).join(" "));
const strict=i=>i.must.includes("copy");
const jobsOf=i=>P.jobs.filter(j=>i.jobs.includes(j.id)).map(j=>({...j,need:j.id==="doors"&&strict(i)?j.strict:j.need,verb:j.id==="doors"&&strict(i)?j.strictVerb:j.verb,buy:{id:j.buy.id,what:j.id==="doors"&&!strict(i)?j.buy.plain:j.buy.what}}));
/* The questions about the surroundings that this situation can raise, for one job and one kind of route. */
const asks=(i,job,route)=>P.site.filter(x=>x.job.split(",").some(j=>i.jobs.includes(j)&&(!job||j===job))&&(x.strict===undefined||x.strict===strict(i))&&(!route||x.route===undefined||x.route==="any"||x.route===route));

/* ---- What is known about one credential for one job ---- */
const RANK={shown:4,assumed:3,setup:2,open:1,no:0};
function capability(i,kind,job,sessions){const id=kind.id+":"+job.id;
 if(i.works.includes(id))return {state:"shown",source:"tested",why:"You tried one, and it worked.",verdict:null};
 if(i.fails.includes(id))return {state:"no",source:"failed",why:P.sources.failed,verdict:null};
 if(!kind.card)return {state:"open",source:"unanswered",why:P.unknownCard,verdict:null};
 const a=assess(sessions.get(kind.id),job.need),d=a.requirements.find(r=>r.id===a.decidedBy),base={verdict:a.verdict,source:"example"};
 if(!d)return {...base,state:"assumed",why:P.sources.example};
 if(a.verdict==="Setup required")return {...base,state:"setup",why:"The simulated card has the application for it, and nothing is set up on it."};
 if(a.verdict==="Not suitable"&&d.because==="unsupported")return {...base,state:"no",why:P.cannot};
 return {...base,state:"open",why:P.varies}}
const site=(i,x)=>i.have.includes(x.id)?{state:"shown",source:"tested"}:i.think.includes(x.id)?{state:"assumed",source:"believed"}:i.lack.includes(x.id)?{state:x.fix==="configure"?"setup":"no",source:"missing"}:{state:"open",source:"unanswered"};

/* ---- One design: who uses what for which job ---- */
function design(i,sessions,route){
 const jobs=jobsOf(i),kinds=owned.filter(t=>i.today.includes(t.id)),one=i.must.includes("one"),same=i.mix.includes("same");
 const groups=!kinds.length?[[]]:same||kinds.length<2?[kinds]:kinds.map(k=>[k]),rows=[];
 /* When somebody certainly needs something new, what is only doubtful is checked first and not bought as well. */
 const certain=groups.some(g=>g.length&&jobs.some(j=>g.every(k=>capability(i,k,j,sessions).state==="no")));
 for(const [g,group] of groups.entries()){
  const table=jobs.map(job=>group.map(kind=>({kind,...capability(i,kind,job,sessions)}))),rank=c=>RANK[c.state];
  /* One credential for everything is judged on one credential. */
  const worst=n=>Math.min(...table.map(t=>rank(t[n]))),single=one&&group.length?group.map((_,n)=>n).reduce((a,b)=>worst(b)>worst(a)?b:a):null;
  const now=table.map(t=>single!==null?t[single]:t.reduce((a,b)=>a&&rank(a)>=rank(b)?a:b,null)),every=group.length&&group.some((_,n)=>worst(n)>=2);
  jobs.forEach((job,k)=>{const c=now[k];let use;
   if(route==="devices"&&job.id!=="doors"&&!(c&&rank(c)>=2))use="device";
   else if(route==="one")use=every?"keep":"new";
   else if(!c||c.state==="no")use=route==="reuse"?"gap":"new";
   else if(c.state==="open"&&route==="add"&&!certain)use="new";
   else use="keep";
   const kindOfRoute=use==="device"?"device":"card",around=asks(i,job.id,kindOfRoute).map(x=>({...x,...site(i,x)}));
   const blocked=i.must.includes("readers")&&job.id==="doors"&&around.some(x=>x.layer==="reader"&&i.lack.includes(x.id)),shared=use==="device"&&i.lack.includes("devices");
   rows.push({g,group,job,credential:c,use:blocked||shared?"gap":use,wanted:use,blocked,shared,around})})}
 /* What this design buys. The same purchase for two groups is one line. */
 const buys=[],add=(id,what,row,layer)=>{let b=by(buys,id);if(!b)buys.push(b={id,what,layer,jobs:[],groups:[]});b.jobs=uniq([...b.jobs,row.job.id]);b.groups=uniq([...b.groups,...(row.group.length?row.group.map(k=>k.short):["Everybody"])])};
 const merged=route==="one"&&jobs.length>1;
 for(const r of rows){if(r.use==="gap")continue;
  if(r.use==="new")merged?add("combined-cards",P.combined,r,"credential"):add(r.job.buy.id,r.job.buy.what,r,"credential");
  for(const x of r.around)if(x.fix==="buy"&&x.state==="no")add(x.id,x.buy,r,"reader")}
 const uncovered=rows.filter(r=>r.use==="gap"),clash=one&&!merged&&groups.some((_,g)=>new Set(rows.filter(r=>r.g===g&&r.use!=="gap").map(r=>r.use==="keep"?r.credential.kind.id:r.use==="new"?r.job.buy.id:"device")).size>1);
 const open=rows.flatMap(r=>[...(r.use==="keep"&&r.credential.state==="open"?["c"+r.credential.kind.id+r.job.id]:[]),...r.around.filter(x=>x.state==="open").map(x=>x.id)]);
 return {route,rows,buys,uncovered,clash,merged,open:uniq(open).length,groups:groups.length,key:rows.map(r=>r.use+(r.use==="keep"?r.credential.kind.id:"")).join()+merged}}
/* What stays undone counts first, then working credentials thrown away, then what is bought. One card for several jobs
   is as many claims to prove as it has jobs, so it is never cheaper only because it is one line on an order. */
const wasted=d=>d.rows.filter(r=>r.use==="new"&&r.credential&&RANK[r.credential.state]>=2).length;
const cost=d=>[d.uncovered.length+(d.clash?1:0),wasted(d),d.buys.reduce((n,b)=>n+(b.id==="combined-cards"?b.jobs.length:1),0),d.open];
const less=(a,b)=>{const x=cost(a),y=cost(b);for(let n=0;n<x.length;n++)if(x[n]!==y[n])return x[n]<y[n];return false};
function designs(i,sessions){const jobs=i.jobs,list=[];
 for(const r of P.routes){if(r.id==="devices"&&!jobs.some(j=>j!=="doors"))continue;if(i.today.includes("none")&&(r.id==="reuse"||r.id==="one"&&jobs.length<2))continue;
  const d=design(i,sessions,r.id);if(!list.some(x=>x.key===d.key))list.push(d)}
 return list}
const best=list=>list.reduce((a,b)=>less(b,a)?b:a);

/* ---- What it comes to ---- */
const verbs=rows=>and(uniq(rows.map(r=>r.job.verb))),or=rows=>uniq(rows.map(r=>r.job.verb)).join(", or ");
const names=rows=>and(uniq(rows.map(r=>r.group.length?lower(r.credential.kind.label):"")).filter(Boolean));
/* What each kind cannot do, or has not been shown to do, in a sentence of its own. */
const missing=rows=>uniq(rows.map(r=>r.credential.kind.id)).map(id=>{const mine=rows.filter(r=>r.credential.kind.id===id),no=mine.filter(r=>r.credential.state==="no"),open=mine.filter(r=>r.credential.state==="open"),k=lower(mine[0].credential.kind.label);
 return [no.length?`${upper(k)} cannot ${or(no)}.`:"",open.length?`Nothing shows that ${k} can ${or(open)}.`:"",!no.length&&!open.length?`This replaces ${k}, although they can ${verbs(mine)}.`:""].filter(Boolean).join(" ")}).join(" ");
function outcome(d,i){const rows=d.rows.filter(r=>r.use!=="gap"),doubtful=rows.filter(r=>r.use==="keep"&&r.credential.state==="open"),setups=rows.filter(r=>r.use==="keep"&&r.credential.state==="setup"),around=rows.flatMap(r=>r.around),lacking=around.filter(x=>x.state==="setup"||x.state==="no"),unknown=around.filter(x=>x.state==="open"||x.state==="assumed"),cards=d.buys.filter(b=>b.layer==="credential");
 const pick=(id,reason)=>({id,title:P.outcomes[id].title,order:P.outcomes[id].order,reason});
 if(d.uncovered.length||d.clash){const r=d.uncovered[0];return pick("hold",d.clash?"This design gives people more than one credential, and you asked for one.":r.blocked?(i.must.includes("copy")?"The door readers do not check a key, and you said they cannot change this year. A better card would still be read as a number.":"The door readers do not accept these cards, and you said they cannot change this year.")+" Decide which doors matter most, and who accepts the risk at the others.":r.shared?"Some people share a device or have none, so a key kept in the device does not reach everybody.":r.credential?`${upper(names([r]))} cannot ${r.job.verb}. ${r.credential.why}`:`You have nothing yet to ${r.job.verb}.`)}
 if(cards.length){const lead=lacking.filter(x=>x.layer!=="operations"),what=and(cards.map(b=>b.what)),need=rows.filter(r=>r.use==="new"),why=need[0].credential?missing(need):`You have nothing yet that lets people ${verbs(need)}.`;
  const doubt=doubtful.length?` It is not known whether ${names(doubtful)} can ${verbs(doubtful)}, so nothing is ordered for that yet.`:"";
  return lead.length?pick("stage",`${why} You would need ${what}. A new card alone changes nothing, because this is missing first: ${and(uniq(lead.map(x=>lower(x.node))))}.${doubt}`):pick("order",`${why} You would need ${what}. ${rows.some(r=>r.use==="keep")?"The rest can stay as it is.":""}${doubt}`.trim())}
 if(doubtful.length)return pick("investigate",`It is not known whether ${names(doubtful)} can ${verbs(doubtful)}. Some can. Try one before you replace any.`);
 if(d.buys.length)return pick("stage",`The credentials can stay. What is missing is ${and(d.buys.map(b=>b.what))}.`);
 if(setups.length||lacking.length)return pick("provision",setups.length?`${upper(names(setups))} have what is needed to ${verbs(setups)}, but nobody has set them up.${lacking.length?` This is missing too: ${and(uniq(lacking.map(x=>lower(x.node))))}.`:""}`:`The credentials can do this. What is missing is around them: ${and(uniq(lacking.map(x=>lower(x.node))))}.`);
 const device=rows.some(r=>r.use==="device");
 if(unknown.length||rows.some(r=>r.use==="keep"&&r.credential.state==="assumed"))return pick(device?"device":"check",device?"People could sign in with a key kept in the computer or phone they already have. Some of what that depends on has not been tested.":"Nothing you said calls for a new credential. Some of what it depends on has not been tested.");
 return device?pick("device","People can sign in with a key kept in the computer or phone they already have. You tested what that depends on."):pick("retain","You tested what this depends on, and it does every job you named.")}

/* ---- The actions ---- */
function actions(d,i,flips){const list=[],put=a=>{const old=by(list,a.id);if(!old)list.push(a);else old.for=uniq([...old.for,...a.for])},L=P.layers,S=P.sources,rows=d.rows.filter(r=>r.use!=="gap");
 const change=(key,text)=>{const f=flips.get(key);return f?`${f.ifNo}: ${lower(f.no)}. ${f.ifYes}: ${lower(f.yes)}.`:text};
 if(i.today.filter(t=>t!=="none").length>1&&!i.mix.length)put({id:"mix",bucket:"verify",title:"Find out whether the same people carry these, or different people",why:"You named more than one credential. Until you know, this plan treats them as separate groups.",layer:L.people,state:"open",proof:"A list that matches people to what they carry.",change:change("mix","A shared group needs fewer new credentials."),answer:{key:"mix",ask:P.mix.ask},for:[]});
 for(const r of rows){const c=r.credential,who=c?.kind,job=r.job;
  if(r.use==="keep"){const key="cred:"+who.id+":"+job.id;
   if(c.state!=="open"&&c.state!=="setup")put({id:"keep:"+who.id,bucket:"keep",title:`Keep ${lower(who.label)}`,why:c.state==="shown"?"You tried one, and it worked.":`A simulated card of this type can ${job.verb}. Nothing you said rules yours out.`,layer:L.credential,state:c.state,proof:`One of your own cards does the job at ${job.place}.`,change:"A real card that fails the test, or a job you did not name.",answer:null,for:[job.id]});
   if(c.state==="setup")put({id:"enrol:"+who.id+":"+job.id,bucket:"configure",title:P.enrol[job.id],why:`${upper(lower(who.label))} can hold what this needs, going by the simulated example. Nothing is on them yet.`,layer:L.setup,state:"setup",proof:`One card is set up, and does the job at ${job.place}.`,change:change(key,"A card that cannot be set up again, because its maker or issuer locked it."),answer:{key,ask:`Did one of these work once it was set up?`},for:[job.id]});
   if(c.state==="open")put({id:"try:"+who.id+":"+job.id,bucket:"verify",title:`Find out whether ${lower(who.label)} can ${job.verb}`,why:c.why,layer:L.credential,state:"open",proof:who.card?"The maker names the function in writing, and one of your cards shows it.":"Somebody puts one in a reader, or the issuer says what it is.",change:change(key,"The maker’s answer for your exact model."),answer:{key,ask:"What did you find?"},for:[job.id]});
   if(c.state==="assumed")put({id:"try:"+who.id+":"+job.id,bucket:"verify",title:`Try one of your own cards at ${job.place}`,why:c.why,layer:L.credential,state:"assumed",proof:"It works, and it stops working once it is cancelled.",change:change(key,"One batch that behaves differently from the others."),answer:{key,ask:"What did you find?"},for:[job.id]})}
  if(r.use==="device")put({id:"enrol:device:"+job.id,bucket:"configure",title:P.enrolDevice[job.id],why:"The device can hold the key. Each person still has to register it, so there is a day on which some have and some have not.",layer:L.setup,state:"setup",proof:`One person signs in at ${job.place} without a password, and cannot once the device is reported lost.`,change:"People who share a device, or have none, need something they can carry.",answer:null,for:[job.id]});
  for(const x of r.around){const key="site:"+x.id,base={layer:L[x.layer],state:x.state,proof:x.proof,change:change(key,x.change),for:[job.id]};
   if(x.state==="open"||x.state==="assumed")put({...base,id:key,bucket:"verify",title:x.check,why:S[x.source]+" "+x.hint,answer:{key,ask:x.ask}});
   if(x.state==="setup")put({...base,id:key,bucket:"configure",title:x.no,why:S.missing+" The job depends on it.",answer:null});
   if(x.state==="no"&&x.fix==="buy")put({...base,id:"buy:"+x.id,bucket:"add",title:x.no,why:S.missing+" No credential works without it.",answer:null})}}
 for(const b of d.buys.filter(b=>b.layer==="credential")){const need=rows.filter(r=>r.use==="new"&&b.jobs.includes(r.job.id)),c=need[0].credential,one=b.id==="combined-cards",ruled=need.every(r=>!r.credential||r.credential.state==="no");
  put({id:"buy:"+b.id,bucket:"add",title:`Order samples of ${b.what}`,why:c?missing(need):`Nobody has a credential to ${verbs(need)} yet.`,layer:L.credential,state:"add",proof:`The samples do ${one?"every job":"the job"} at ${and(uniq(need.map(r=>r.job.place)))}. A copy, a cancelled one and a lost one are refused.`,change:one?"No single product does every job with your systems. Then two credentials are the honest answer.":ruled?"A sample that fails, or a tested card of your own that can do it after all.":"One of your own cards turns out to do the job.",answer:null,for:b.jobs})}
 if(i.must.includes("agile"))put({id:"agile",bucket:"verify",title:P.agile.title,why:P.agile.why,layer:L.application,state:"open",proof:P.agile.proof,change:P.agile.change,answer:null,for:[]});
 if(d.uncovered.some(r=>r.group.length)){const left=d.uncovered.filter(r=>r.group.length);put({id:"accept",bucket:"keep",title:`Leave ${names(left)} in use for now`,why:left[0].blocked?"You said the readers cannot change this year, so a new card would add cost and no protection.":"This route buys nothing, so what they cannot do stays undone.",layer:L.operations,state:"no",proof:"A named person accepts the risk in writing, with a date to look again.",change:left[0].blocked?"Permission to change the readers at a few important doors.":"Another route below.",answer:null,for:uniq(left.map(r=>r.job.id))})}
 return list}

/* ---- Which answer matters most: each open question is answered both ways, and the plan is made again ---- */
function answered(i,key,yes){const n=structuredClone(i),set=(k,id,on)=>{n[k]=n[k].filter(x=>x!==id);if(on)n[k].push(id)},[type,...rest]=key.split(":"),id=rest.join(":");n.example=[];n.route=[];
 if(type==="mix")n.mix=[yes?"same":"split"];
 else if(type==="cred"){set("works",id,yes);set("fails",id,!yes)}
 else{set("have",id,yes);set("think",id,false);set("lack",id,!yes)}
 return tidy(n)}
const settled=(i,sessions)=>{const d=best(designs(i,sessions)),o=outcome(d,i);return {d,o,bill:d.route+d.buys.map(b=>b.id).join()+(d.uncovered.length?"!":"")}};
const bill=x=>x.o.title+(x.d.buys.length?`: ${and(x.d.buys.map(b=>b.what))}`:"");
const IF={mix:{ifYes:"If they are the same people",ifNo:"If they are different people"},cred:{ifYes:"If they can",ifNo:"If they cannot"},site:{ifYes:"If yes",ifNo:"If no"}};
const LAYER=["credential","people","reader","application","service","operations"];
function sensitivity(i,sessions,d){const keys=[];if(i.today.filter(t=>t!=="none").length>1&&!i.mix.length)keys.push({key:"mix",ask:P.mix.ask,layer:"people",state:"open"});
 const seen=(key,x)=>{if(!keys.some(k=>k.key===key))keys.push({key,...x})};
 for(const r of d.rows){const c=r.credential;if(c&&r.use==="keep"&&c.state!=="shown")seen("cred:"+c.kind.id+":"+r.job.id,{ask:`Can ${lower(c.kind.label)} ${r.job.verb}?`,layer:"credential",state:c.state==="open"?"open":"assumed"});
  for(const x of r.around)if(x.state==="open"||x.state==="assumed")seen("site:"+x.id,{ask:x.ask,layer:x.layer,state:x.state})}
 /* A question another route depends on can decide between routes. */
 for(const x of asks(i).filter(x=>x.route==="device"))if(site(i,x).state==="open"&&x.id==="devices")seen("site:devices",{ask:x.ask,layer:"credential",state:"open"});
 const flips=new Map();
 for(const k of keys){const y=settled(answered(i,k.key,true),sessions),n=settled(answered(i,k.key,false),sessions);if(y.bill!==n.bill&&bill(y)!==bill(n))flips.set(k.key,{...IF[k.key.split(":")[0]],yes:bill(y),no:bill(n)})}
 const order=k=>[k.state==="open"?0:1,LAYER.indexOf(k.layer)];
 const first=keys.filter(k=>flips.has(k.key)).sort((a,b)=>{const x=order(a),y=order(b);return x[0]-y[0]||x[1]-y[1]})[0];
 return {flips,first:first?{key:first.key,ask:first.ask,layer:P.layers[first.layer],...flips.get(first.key)}:null}}

/* ---- Today and afterwards, one line for each group and job ---- */
function lines(d,i){return d.rows.map(r=>{const c=r.credential,make=r.use==="new"||r.use==="device";
 const today=[{node:c?c.kind.short:"Nothing yet",layer:"credential",state:c?.state??"no"},...asks(i,r.job.id,"card").map(x=>({node:x.node,layer:x.layer,state:site(i,x).state}))];
 const what=r.use==="device"?"Key in their own device":r.use==="new"?upper(d.merged?"one new card":r.job.buy.what):c?.kind.short??"Nothing yet";
 const change={shown:"keep",assumed:"verify",open:"verify",setup:"configure"},after=[{node:what,layer:"credential",state:r.use==="device"?(site(i,by(P.site,"devices")).state):make?"add":c?.state??"no",change:r.use==="gap"?"gap":r.use==="new"?"add":r.use==="device"?change[site(i,by(P.site,"devices")).state]??"gap":change[c.state]},
  ...r.around.filter(x=>x.layer!=="credential").map(x=>({node:x.node,layer:x.layer,state:x.state,change:r.use==="gap"&&x.state==="no"?"gap":change[x.state]??"add"}))];
 return {job:r.job.id,label:r.job.label,group:d.groups>1?r.group.map(k=>k.short).join(", "):null,today,after}})}

/* ---- The whole plan ---- */
async function order(raw,api,sessionFor=id=>context(id)){const i=tidy(raw),contexts=[];
 for(const t of P.today)if(i.today.includes(t.id)&&t.card){const ctx=sessionFor(t.card);if(!await finish(ctx,api)){setCard(ctx,t.card);await finish(ctx,api)}contexts.push({kind:t,ctx})}
 return plan(i,contexts)}
const BUCKETS=["keep","configure","verify","add"];
function plan(i,contexts){const sessions=new Map(contexts.map(c=>[c.kind.id,c.ctx.session])),all=designs(i,sessions),top=best(all),d=all.find(x=>x.route===i.route[0])??top,o=outcome(d,i),{flips,first}=sensitivity(i,sessions,d),jobs=jobsOf(i);
 const list=actions(d,i,flips),/* What a card depends on is bought before the card. */
  weight=a=>[BUCKETS.indexOf(a.bucket),a.bucket==="add"&&a.state==="add"?1:0,a.answer&&a.answer.key===first?.key?0:1,a.answer&&flips.has(a.answer.key)?0:1,a.state==="open"?0:1,Object.values(P.layers).indexOf(a.layer)];
 list.sort((a,b)=>{const x=weight(a),y=weight(b),n=x.findIndex((v,k)=>v!==y[k]);return n<0?0:x[n]-y[n]});
 const lead=list.filter(a=>a.bucket==="verify"&&a.answer&&flips.has(a.answer.key)||a.bucket==="configure").map(a=>a.id);for(const a of list)a.after=a.bucket==="add"?lead:[];
 const verdict=x=>x.uncovered.length||x.clash;
 const routes=all.map(x=>{const r=by(P.routes,x.route),one=x.route==="one"&&i.jobs.length<2,left=uniq(x.uncovered.map(r=>r.job.verb));return {id:x.route,label:one?r.single:r.label,standing:x===top?"Recommended":verdict(x)?x.clash?"Breaks your rule":"Leaves a gap":x.open?"Possible, not proven":"Possible",buys:x.buys.map(b=>b.what),leaves:x.clash?["People would carry more than one credential."]:left.map(v=>`Not done: ${v}.`),gain:one?r.singleGain:r.gain,cost:one?r.singleCost:r.cost,open:x.open}});
 const facts=uniq(d.rows.flatMap(r=>asks(i,r.job.id,r.wanted==="device"?"device":"card"))).map(x=>{const s=site(i,x);return {id:x.id,ask:x.ask,layer:P.layers[x.layer],answer:{tested:"Yes, tested",believed:"Yes, not tested",missing:"No",unanswered:"Not known"}[s.source],state:s.state}});
 const credentials=owned.filter(k=>i.today.includes(k.id)).flatMap(k=>jobs.map(j=>{const c=capability(i,k,j,sessions);return {kind:k.id,label:k.label,job:j.id,need:j.need,state:c.state,source:c.source,why:c.why,example:k.card,verdict:c.verdict}}));
 const assumed=[...list.filter(a=>a.state==="assumed").map(a=>a.bucket==="keep"?null:`${a.title}: ${lower(a.why)}`).filter(Boolean)],needs=[...jobs.map(j=>j.need),...(i.must.includes("agile")?["post-quantum"]:[])];
 return {schema:ORDER,release:catalog.release,rules:DECISION,mode:"synthetic-reference-only",
  situation:i.example.length?{from:"example",label:by(P.examples,i.example[0]).label,note:"These answers belong to an invented example. They describe nobody’s site."}:{from:"reader",label:null,note:"These answers were typed in. Nobody checked them."},
  intent:i,outcome:{...o,route:d.route,recommended:d===top},first,plan:list,lines:lines(d,i),routes,credentials,facts,
  gaps:uniq(list.filter(a=>a.bucket==="verify").map(a=>a.title)),assumptions:uniq([...P.assumptions,...assumed]),residual:uniq([...needs.map(n=>P.residual[n]),...(i.must.includes("one")?["One lost card stops every job it does, until it is replaced."]:[])]),
  supplier:d.buys.some(b=>b.layer==="credential")||i.must.includes("agile")?uniq(needs.flatMap(n=>P.supplier[n])):[],confirm:uniq(jobs.flatMap(j=>by(catalog.needs,j.need).confirm)),evidence:contexts.map(c=>passport(c.ctx.session)),
  limitations:["This is a plan to check, made from your answers and from simulated cards. Your own cards, readers and systems were not examined.","It holds no price, supplier or product, and it does not approve a deployment."]}}

/* The same jobs put to every type, before anyone chooses. The verdicts are assess() again, never a table of claims. */
const CELL={shown:"Shown by the example",setup:"Needs setup",no:"Incompatible",open:"Not enough evidence"};
async function compare(api,sessionFor=id=>context(id)){const kinds=P.today.filter(t=>t.card),jobs=P.jobs.flatMap(j=>j.strict?[{label:j.label,need:j.need},{label:upper(j.strictVerb),need:j.strict}]:[{label:j.label,need:j.need}]),sessions=new Map();
 for(const t of kinds){let ctx=sessionFor(t.card);if(!await finish(ctx,api)){setCard(ctx,t.card);await finish(ctx,api)}sessions.set(t.id,ctx.session)}
 const none={works:[],fails:[]};
 return {schema:"keyunfold.comparison.v2",release:catalog.release,rules:DECISION,mode:"synthetic-reference-only",jobs,kinds:kinds.map(t=>({id:t.id,label:t.label,credential:t.card,results:jobs.map(j=>{const c=capability(none,t,{id:"x",need:j.need},sessions);return {need:j.need,result:CELL[c.state==="assumed"?"shown":c.state],because:c.why,verdict:c.verdict}})})),
  limitations:[OUTSIDE,"Each row is one simulated card. It shows what to ask about a type, and does not settle what your cards can do."]}}
const OUTSIDE="Trust is decided outside the card. Someone must issue it, check it and cancel it, and a better card does not bring that with it.";
const compareText=c=>["What one example of each type shows",...c.kinds.flatMap(k=>["",k.label+"  ("+k.credential+")",...k.results.map((r,n)=>"  "+pad(r.result,22)+c.jobs[n].label)]),"",wrap(c.limitations.join(" "))].join("\n");

/* An order file carries its evidence. Each passport is run again, then the same rules must reach the same plan. */
async function rebuildOrder(input,api){if(input?.schema!==ORDER||input.release!==catalog.release||input.rules!==DECISION||!Array.isArray(input.evidence)||input.evidence.length>P.today.length)throw Error("Unsupported order file, or one from another release. Its evidence can still be opened card by card");
 const i=tidy(input.intent),kinds=P.today.filter(t=>i.today.includes(t.id)&&t.card);if(kinds.length!==input.evidence.length)throw differs("The order file does not hold the evidence for its choices");
 const contexts=[];for(const [k,kind] of kinds.entries()){const {session}=await rebuild(input.evidence[k],api);if(session.profile.id!==kind.card)throw differs("The order file does not hold the evidence for its choices");contexts.push({kind,ctx:{id:session.profile.id,session}})}
 const output=plan(i,contexts);if(stable(output)!==stable(input))throw differs("The order file does not match what its evidence produces");return {output,contexts:contexts.map(c=>c.ctx)}}

/* ---- Words for people. The Reader and ku print the same ---- */
const choices=()=>({...Object.fromEntries(["today","jobs","must"].map(k=>[k,P[k].map(({id,label,hint})=>({id,label,hint}))])),mix:P.mix.answers,site:P.site.map(({id,ask,job})=>({id,ask,jobs:job.split(",")})),route:P.routes.map(({id,label})=>({id,label})),example:P.examples.map(({id,label,story})=>({id,label,story}))});
const HEAD=[["today","What people carry today"],["jobs","What they need to do"],["must","What cannot be given up"],["mix","Who carries what"],["have, think or lack","What surrounds the card: tested, believed, or missing"],["route","The plan for one route, whatever is recommended"],["example","A ready-made situation"]];
const orderHelp=()=>HEAD.flatMap(([k,h])=>["",pad(k,21)+h,...LISTS[k.split(/[ ,]/)[0]].map(x=>"  "+pad(x.id,12)+(x.ask??x.label))]).slice(1).join("\n")+"\n\nworks= and fails=     A card you tried, such as works=keyed:doors\n\nExamples: order today=number jobs=doors must=copy lack=readers\n          order example=merger";
const TITLES={keep:"Keep",configure:"Set up",verify:"Check or pilot",add:"Add or replace"};
function orderText(o){const list=(h,a)=>a.length?["",h,...a.map(x=>wrap(x,4,"  - "))]:[],mark={keep:"stays",verify:"check",configure:"set up",add:"new",gap:"gap"};
 const act=a=>[wrap(a.title,4,"  * "),wrap("Why: "+a.why,9,"    "),wrap("Depends on: "+lower(a.layer),9,"    "),wrap("Confirmed by: "+a.proof,9,"    "),wrap("Could change it: "+a.change,9,"    ")];
 return [o.outcome.title,wrap(o.outcome.order),"",wrap(o.outcome.reason),"",wrap(o.situation.note),
  ...(o.first?["","Settle this first",wrap(o.first.ask,2),wrap(o.first.ifYes+": "+lower(o.first.yes)+".",4),wrap(o.first.ifNo+": "+lower(o.first.no)+".",4)]:[]),
  ...BUCKETS.flatMap(b=>{const x=o.plan.filter(a=>a.bucket===b);return x.length?["",TITLES[b],...x.flatMap(act)]:[]}),
  "","From today to afterwards",...o.lines.flatMap(l=>["","  "+l.label+(l.group?"  ("+l.group+")":""),...l.after.map(n=>"    "+pad(mark[n.change],8)+n.node)]),
  "","Other routes",...o.routes.flatMap(r=>["  "+pad(r.standing,22)+r.label,wrap([r.buys.length?"Buys "+and(r.buys)+".":"Buys nothing.",...r.leaves,r.gain,r.cost].join(" "),24)]),
  "","What you said",...o.facts.map(f=>"  "+pad(f.answer,21)+f.ask),...o.credentials.map(c=>"  "+pad(P.states[c.state],21)+wrap(c.label+": "+lower(by(P.jobs,c.job).label),23).trimStart()),
  ...list("Ask the supplier",o.supplier),...list("Check before you deploy",o.confirm),...list("Risk that remains",o.residual),...list("Assumptions",o.assumptions),"",wrap(o.limitations.join(" ")),"","Rules: "+o.rules,"$ ku "+command(o.intent)].join("\n")}
return {order,readIntent,blank,fromExample,answer:answered,asks,orderCommand:command,compare,compareText,rebuildOrder,choices,orderHelp,orderText,trustNote:OUTSIDE,ORDER,TITLES}};
if(typeof module!=="undefined"&&module.exports)module.exports=make;else root.KUPlan=make;
})(globalThis);

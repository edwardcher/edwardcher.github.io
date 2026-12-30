/* The Invisible Signal: the page. The engine draws, decide.js decides, scenes.json says everything. Nothing leaves this page. */
(()=>{
'use strict';
const E=RFEngine,D=RFDecide,data=JSON.parse(document.getElementById('scene-data').textContent),$=id=>document.getElementById(id);
const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null));return n};
const byId=id=>data.scenes.find(s=>s.id===id),params=new URLSearchParams(location.search);
let site=data.sites.some(s=>s.id===params.get('site'))?params.get('site'):'',view=params.get('view')==='terminal'?'terminal':'boardroom',answers={};
let scene=byId(params.get('scene'))??byId('relay');
document.body.classList.add('ready');
const rf=E.mount($('stage'),scene,frame);
const ordered=()=>{const s=data.sites.find(x=>x.id===site);return s?s.rooms.map(r=>r.scene):data.scenes.map(x=>x.id)};
function remember(){const q=new URLSearchParams();if(scene.id!=='relay')q.set('scene',scene.id);if(site)q.set('site',site);if(view!=='boardroom')q.set('view',view);if(rf.state.on)q.set('control','on');try{history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)}catch{}}

/* A scene may have a chain: the parts that must each do their own job. The part that is active on the stage lights up here. */
const ICONS={card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h4v4H6zM14 14h4"/>',reader:'<path d="M4 9h16v12H4zM8 9V3h8v6"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01" stroke-width="2.4" stroke-linecap="round"/>',laptop:'<path d="M4 5h16v11H4zM1 20h22"/>',shield:'<path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'};
function drawChain(){const chain=scene.chain,box=$('chain');box.hidden=!chain;if(!chain)return;
 box.querySelector('ol').replaceChildren(...chain.map(c=>{const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'aria-hidden':'true'}))icon.setAttribute(k,v);icon.innerHTML=ICONS[c.icon];return el('li',null,icon,el('strong',null,c.part),rf.state.on?c.on:c.off)}));
 const [first]=scene.related;box.querySelector('p').replaceChildren('See what a card like this can prove: ',Object.assign(el('a',null,first[0]),{href:first[1]}),'.')}
function lightChain(s,now){if(scene.chain)scene.chain.forEach((c,i)=>$('chain').querySelectorAll('li')[i]?.classList.toggle('lit',c.actor.some(a=>{const l=now.light[a];return l&&s.t>=l[0]&&s.t<=l[1]})))}

let shown='',said='';
const running=()=>E.sequence(scene,rf.state.on);
function frame(s){
 const now=E.sequence(scene,s.on);$('scrub').max=Math.round(now.duration*100);
 $('scrub').value=Math.round(s.t*100);$('scrub').setAttribute('aria-valuetext',s.verdict?s.verdict.word:s.step<0?'Start':now.steps[s.step].text);
 $('play').textContent=s.playing?'Pause':s.t>=now.duration?'Play again':'Play';
 for(const [i,b] of [...$('steps').querySelectorAll('button')].entries())b.setAttribute('aria-current',i===(s.verdict?-1:s.step)?'step':'false');
 lightChain(s,now);
 const key=scene.id+s.on+(s.verdict?'!':s.step);if(key===shown)return;shown=key;
 const box=$('verdict');box.className='verdict '+(s.verdict?.result??'wait');box.replaceChildren(...(s.verdict?[el('strong',null,s.verdict.word),el('span',null,s.verdict.text)]:[el('span',null,s.step<0?'Watch what the signal does.':now.steps[s.step].text)]));
 if(!s.playing||s.verdict){const text=s.verdict?s.verdict.word+' '+s.verdict.text:'';if(text&&text!==said)$('say').textContent=said=text}}

function drawPlan(){const active=ordered();
 for(const b of document.querySelectorAll('[data-room]')){const s=byId(b.dataset.room),o=D.decide(s,answers[s.id]),reason=data.sites.find(x=>x.id===site)?.rooms.find(r=>r.scene===s.id)?.reason;
  b.setAttribute('aria-pressed',String(s===scene));b.classList.toggle('aside',!active.includes(s.id));b.querySelector('small').textContent=reason??s.short;
  const m=b.querySelector('i');m.textContent=o.id==='open'?'':o.title;m.className=o.id}
 for(const i of document.querySelectorAll('[name=site]'))i.checked=i.value===site;
 const list=D.rooms(data,site,answers),done=list.filter(r=>r.outcome.id!=='open').length;$('progress').textContent=`${done} of ${list.length} rooms assessed`;$('copy').disabled=$('save').disabled=!done}

function drawScene(){
 $('scene-title').textContent=scene.title;$('scene-teaser').textContent=scene.teaser;const band=data.bands.find(b=>b.id===scene.band);$('scene-band').textContent=`${scene.place} · ${band.name} · ${scene.frequency}`;document.body.dataset.band=scene.band;
 $('control-label').textContent=scene.control.label;drawSteps()}
/* The explanation belongs to what is playing: the attack, or the attack against the control. */
function drawSteps(){const {steps,verdictAt}=running();drawChain();
 $('stage').setAttribute('aria-label',`Simulation. ${scene.title}. ${rf.state.on?scene.control.label+'. ':''}${steps.map(s=>s.text).join(' ')}`);
 $('steps').replaceChildren(...steps.map((s,i)=>{const b=el('button',null,s.text);b.type='button';b.onclick=()=>rf.seek(i+1<steps.length?steps[i+1].t-.05:verdictAt-.05);return el('li',null,b)}))}

const term=(k,v)=>[el('dt',null,k),el('dd',null,v)];
function drawDecision(){const d=scene.decision,o=D.decide(scene,answers[scene.id]),box=$('decision');document.body.dataset.view=view;for(const b of document.querySelectorAll('button[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
 const focus=document.activeElement?.id;
 if(view==='terminal'){const q=new URLSearchParams({scene:scene.id});if(rf.state.on)q.set('control','on');
  const fold=t=>D.fold(t,2),at=s=>s.toFixed(1).padStart(5)+' s  ';
  const chain=scene.chain?['','THE CHAIN',...scene.chain.flatMap(c=>['  '+c.part,D.fold('Without proof: '+c.off,4),D.fold('With proof: '+c.on,4)])]:[];
  const guarded=E.sequence(scene,true),text=[`${scene.id}  ${scene.frequency}  ${scene.short.toLowerCase()}`,'','WHAT HAPPENS  (simulated)',...scene.steps.map(s=>at(s.t)+s.text),at(scene.verdictAt)+scene.control.off.word,'','WITH THE CONTROL  '+scene.control.label.toLowerCase()+'  (simulated)',...guarded.steps.map(s=>at(s.t)+s.text),at(guarded.verdictAt)+scene.control.on.word,...chain,'','WHAT WOULD COUNT AS EVIDENCE','  Declared',D.fold(scene.evidence.declared,4),'  Observed',D.fold(scene.evidence.observed,4),'  Verified',D.fold(scene.evidence.verified,4),'  Unknown',D.fold('Everything about your own site, until someone with permission has looked.',4),'','ACCEPTANCE TEST',fold(d.proof),'','WHAT REMAINS',fold(d.residual),'','DECISION',fold(o.title+'. '+o.next)].join('\n');
  const json=el('details','data',el('summary',null,'The data behind this scene'),el('pre',null,JSON.stringify(scene,null,1)));
  box.replaceChildren(el('pre','report',text),el('p','quiet','The same scene, time and control always draw the same frame. ',Object.assign(el('a',null,'Open this scene again'),{href:'?'+q})),json)}
 else{const group=(q,i)=>{const row=el('div','ask'),set=el('div','answers');row.setAttribute('role','radiogroup');row.setAttribute('aria-label',q);for(const [v,t] of [['yes','Yes'],['no','No'],['unknown','Not known']]){const r=el('input');r.type='radio';r.name='ask-'+i;r.id=`ask-${i}-${v}`;r.checked=answers[scene.id]?.[i]===v;r.onchange=()=>{(answers[scene.id]??=[])[i]=v;drawDecision();drawPlan()};set.append(el('label',null,r,el('span',null,t)))}row.append(el('span',null,q),set);return row};
  const link=scene.related.map(([t,u])=>Object.assign(el('a',null,t),{href:u}));
  box.replaceChildren(
   el('section','ask-box',el('h3',null,'Is this you?'),...scene.ask.map(group),el('div','outcome '+o.id,el('strong',null,o.title),el('span',null,o.next))),
   el('section','facts',el('h3',null,d.asset),el('dl',null,...term('If it happens',d.consequence),...term('Effort for an attacker',d.effort.level+'. '+d.effort.why),...term('Specify',d.specify),...term('Operate',d.operate),...term('Put in the contract',d.procure),...term('Accept it when',d.proof),...term('What remains',d.residual)),el('p','quiet','Read next: ',...link.flatMap((a,i)=>i?[' · ',a]:[a]))))}
 if(focus)$(focus)?.focus({preventScroll:true})}

function choose(id,play=true){scene=byId(id);shown='x';$('control').checked=false;rf.control(false);drawScene();rf.load(scene,play);drawDecision();drawPlan();remember()}
function move(n){const list=ordered(),i=list.indexOf(scene.id);choose(list[(i+n+list.length)%list.length])}
for(const b of document.querySelectorAll('[data-room]'))b.onclick=()=>{choose(b.dataset.room);if(matchMedia('(max-width:899px)').matches)$('scene-title').scrollIntoView({block:'start',behavior:rf.state.still?'auto':'smooth'})};
for(const i of document.querySelectorAll('[name=site]'))i.onchange=()=>{site=i.value;const list=ordered();if(!list.includes(scene.id))choose(list[0]);else{drawPlan();remember()}};
for(const b of document.querySelectorAll('button[data-view]'))b.onclick=()=>{view=b.dataset.view;drawDecision();remember()};
$('play').onclick=()=>rf.toggle();$('scrub').oninput=e=>rf.seek(e.target.value/100);
/* Switching the control on plays the scene again, to show how the control works. Off returns to the result. */
$('control').onchange=e=>{rf.control(e.target.checked);drawSteps();if(e.target.checked&&!rf.state.still){rf.seek(0);rf.play()}else rf.seek(running().duration);drawDecision();remember()};
$('next').onclick=()=>move(1);$('previous').onclick=()=>move(-1);
const text=()=>D.brief(data,site,answers)+'\n';
$('copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(text())}catch{ok=false}$('copy').textContent=ok?'Copied':'Copy failed';setTimeout(()=>{$('copy').textContent='Copy the brief'},1800)};
$('save').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([text()],{type:'text/plain'}));a.download='radio-exposure-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
const on=params.get('control')==='on',linked=params.has('scene');choose(scene.id,!linked);if(on){$('control').checked=true;rf.control(true);drawSteps();rf.seek(running().duration);drawDecision();remember()}

/* The blueprint. Its rooms and the whole section fold; without JavaScript everything is open.
   The room schedule is the control for keyboards and screen readers. The drawing answers a pointer in the same way. */
const cells=[...document.querySelectorAll('[data-cell]')],axon=$('axon'),plan=RFBlueprint.draw(cells.map((b,i)=>({id:b.dataset.cell,room:b.dataset.roomArea,band:b.dataset.band,number:i+1,place:b.querySelector('strong').textContent})));
axon.setAttribute('viewBox',plan.box.join(' '));axon.innerHTML=plan.svg;
const drawn=[...axon.querySelectorAll('[data-draw]')],notes=cells.map(b=>$(b.dataset.cell));
const fold=(box,open)=>box.classList.toggle('shut',!open);
let openRoom='';
function reveal(id,scroll=true){openRoom=id;
 cells.forEach((b,i)=>{const open=b.dataset.cell===id;b.setAttribute('aria-expanded',String(open));fold(notes[i],open)});axon.classList.toggle('chosen',!!id);for(const g of drawn)g.classList.toggle('on',g.dataset.draw===id);$('sheet-hint').hidden=!!id;
 if(id&&scroll&&matchMedia('(max-width:899px)').matches)setTimeout(()=>$(id).scrollIntoView({block:'nearest',behavior:rf.state.still?'auto':'smooth'}),rf.state.still?0:340)}
for(const b of cells)b.onclick=()=>reveal(b.dataset.cell===openRoom?'':b.dataset.cell);
for(const g of drawn)g.onclick=()=>reveal(g.dataset.draw===openRoom?'':g.dataset.draw);
for(const b of document.querySelectorAll('[data-fold-room]'))b.onclick=()=>{const id=openRoom;reveal('');cells.find(c=>c.dataset.cell===id)?.focus()};
$('sheet-toggle').onclick=()=>{const open=$('sheet-toggle').getAttribute('aria-expanded')!=='true';$('sheet-toggle').setAttribute('aria-expanded',String(open));fold($('sheet'),open)};
const named=()=>{const id=location.hash.slice(1);if(notes.some(n=>n.id===id))reveal(id)};reveal('');named();addEventListener('hashchange',named);
})();

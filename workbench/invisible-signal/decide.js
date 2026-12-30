/* The Invisible Signal: from three answers to a decision. There is no score. The first rule that applies decides. */
(function(root){
'use strict';
const OUTCOMES={
 fix:{title:'Fix first',next:s=>s.decision.specify},
 find:{title:'Find out',next:s=>'Settle what you marked as not known. '+s.decision.proof},
 specify:{title:'Specify at the next change',next:s=>s.decision.procure},
 keep:{title:'Limited today',next:s=>'Keep the evidence, and ask again after any change. '+s.decision.operate},
 out:{title:'Not exposed',next:()=>'Record why, so that the next person does not have to ask.'},
 open:{title:'Not assessed',next:()=>'Answer the three questions.'}};
const ORDER=['fix','find','specify','keep','out','open'],EFFORT=['Trivial','Low','Low to moderate','Moderate'];
/* Answers are "yes", "no" or "unknown". The first question asks whether the exposure exists at all. */
function decide(scene,answers=[]){
 const [use,...rest]=[0,1,2].map(i=>answers[i]??null),id=
  use==='no'?'out':[use,...rest].includes(null)?'open':use==='unknown'?'find':rest.every(a=>a==='yes')?'fix':rest.includes('unknown')?'find':rest.includes('yes')?'specify':'keep';
 return {id,title:OUTCOMES[id].title,next:OUTCOMES[id].next(scene)}}
function rooms(data,site,answers={}){
 const place=data.sites.find(s=>s.id===site),ids=place?place.rooms.map(r=>r.scene):data.scenes.map(s=>s.id);
 return ids.map((id,n)=>{const scene=data.scenes.find(s=>s.id===id);return {scene,n,reason:place?.rooms[n].reason??scene.title,outcome:decide(scene,answers[id])}})
  .sort((a,b)=>ORDER.indexOf(a.outcome.id)-ORDER.indexOf(b.outcome.id)||EFFORT.indexOf(a.scene.decision.effort.level)-EFFORT.indexOf(b.scene.decision.effort.level)||a.n-b.n)}
const fold=(text,n=4)=>{const out=[];let line=' '.repeat(n);for(const w of text.split(' ')){if(line.length+w.length>78&&line.trim()){out.push(line.trimEnd());line=' '.repeat(n)}line+=w+' '}out.push(line.trimEnd());return out.join('\n')};
/* The brief: something to hand to a tester, a supplier or a board. */
function brief(data,site,answers={}){
 const place=data.sites.find(s=>s.id===site),list=rooms(data,site,answers),done=list.filter(r=>r.outcome.id!=='open'),lines=['RADIO EXPOSURE BRIEF'+(place?': '+place.name.toUpperCase():''),'From your own answers. Nothing was tested or transmitted.',''];
 if(place)lines.push('Before anything else',...place.first.map(x=>fold(x).replace('   ',' - ').replace(/^ - ?/,'  - ')),'');
 for(const {scene:s,reason,outcome:o} of list){const d=s.decision;lines.push(`${o.title.toUpperCase()}  ${s.place}: ${reason}`);
  if(o.id==='open'){lines.push('');continue}
  if(o.id==='out'){lines.push(fold(o.next),'');continue}
  lines.push(fold('Why it matters: '+d.consequence),fold('Effort for an attacker: '+d.effort.level+'. '+d.effort.why),fold('Next: '+o.next),fold('Specify: '+d.specify),fold('Contract wording: '+d.procure),fold('Accept it when: '+d.proof),fold('What remains: '+d.residual),...(s.chain?[fold('Check each part: '+s.chain.map(c=>c.part.toLowerCase()).join(', ')+'. One strong part does not make up for a weak one.')]:[]),'')}
 lines.push(`${done.length} of ${list.length} rooms assessed.`,'Test only what you own or have written permission to test.','edwardcher.online/workbench/invisible-signal/');
 return lines.join('\n')}
const RFDecide={OUTCOMES,decide,rooms,brief,fold};
if(typeof module!=='undefined'&&module.exports)module.exports=RFDecide;else root.RFDecide=RFDecide;
})(globalThis);

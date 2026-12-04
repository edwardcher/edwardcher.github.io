import {chainEvidence} from './chain-evidence.mjs?v=178';
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;};
export function renderChain(parent,{certs,links,selected,now,onAdd,onExplore}){
 const box=el('section','','inspect-card chain-journey');parent.append(box);
 const paths=chainEvidence(certs,links,selected,now),best=paths.find(x=>x.complete&&!x.issues.length)||paths.find(x=>x.complete)||paths[0];
 const head=el('div','','chain-heading');head.append(el('h3','Supplied certificate path'),el('small',`${certs.length} supplied · ${best?.path.length||0} on selected path`));box.append(head);
 box.append(el('strong',best?.path.length===1?(best.complete?'Self-signed certificate · trust not established':'Issuer chain not supplied'):best?.complete?'Signature-linked chain supplied':'Issuer evidence incomplete','chain-outcome'));
 const flow=el('ol','','chain-flow');for(const [depth,i] of (best?.path||[]).entries()){
 const c=certs[i],item=el('li'),role=depth===0?'Selected certificate':depth===best.path.length-1&&best.complete?'Self-signed root':'Issuer CA';
 if(depth)item.append(el('div','↑  Issuer signature verified','chain-link'));
 const card=el('div','','chain-node');card.append(el('small',role),el('strong',c.subject.match(/(?:^|,\s*)CN=([^,]+)/)?.[1]||c.subject));
 const details=el('details');details.append(el('summary','Certificate details'));const evidence=el('dl','','chain-record');for(const [k,v] of [['Subject',c.subject],['Issuer',c.issuer],['Valid from',c.notBefore],['Valid until',c.notAfter],['SHA-256',c.fingerprint]]){evidence.append(el('dt',k),el('dd',v,k==='SHA-256'?'chain-fingerprint':''));}details.append(evidence);card.append(details);item.append(card);flow.append(item);
 }box.append(flow);
 if(!best?.complete)box.append(el('p','Next: add the missing issuer certificate to extend this path.','chain-warning'));
 for(const issue of best?.issues||[])box.append(el('p',issue,'chain-warning'));
 box.append(el('p','Platform trust anchor and revocation: unverified.','inspect-muted'));
 const actions=el('div','','chain-actions');for(const [label,fn] of [['Add issuer / chain',onAdd],['Explore chain →',onExplore]]){const b=el('button',label,'secondary');b.type='button';b.onclick=fn;actions.append(b);}box.append(actions);
}

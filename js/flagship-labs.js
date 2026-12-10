(()=>{'use strict';
const enc=new TextEncoder(), alg={name:'ECDSA',hash:'SHA-256'};
async function key(){return crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);}
const sign=(k,m)=>crypto.subtle.sign(alg,k.privateKey,enc.encode(m));
const verify=(k,m,s)=>crypto.subtle.verify(alg,k.publicKey,s,enc.encode(m));
async function run(kind){
 const k=await key(), challenge=crypto.randomUUID(), sig=await sign(k,challenge), valid=await verify(k,challenge,sig), rows=[];
 const add=(name,actual,expected)=>rows.push({name,actual,expected});
 if(kind==='identity'){
 const decide=(proof,binding,active,role)=>proof&&binding&&active&&role;
 add('Fresh signature',valid,true);add('Different challenge',await verify(k,challenge+'x',sig),false);
 add('Correct binding and payment role',decide(valid,true,true,true),true);
 add('Wrong employee binding',decide(valid,false,true,true),false);
 add('Disabled identity; signature still valid',decide(valid,true,false,true),false);
 add('Ordinary role; signature still valid',decide(valid,true,true,false),false);
 }else if(kind==='agent'){
 const issuer=await key(), now=Date.now(), mandate={agent:'invoice-agent',aud:'invoice-api',scope:['read'],resource:'invoice-1',expires:now+60000};
 async function check(m,s,action,resource,revoked=false,time=now,aud='invoice-api',agent='invoice-agent',proof=valid){return proof&&await verify(issuer,JSON.stringify(m),s)&&m.agent===agent&&m.aud===aud&&m.expires>time&&!revoked&&m.resource===resource&&m.scope.includes(action);}
 const ms=await sign(issuer,JSON.stringify(mandate));
 add('Runtime proof',valid,true);add('Read assigned invoice',await check(mandate,ms,'read','invoice-1'),true);
 add('Document requests bank change',await check(mandate,ms,'write','invoice-1'),false);
 add('Tampered scope',await check({...mandate,scope:['write']},ms,'write','invoice-1'),false);
 add('Wrong resource',await check(mandate,ms,'read','invoice-2'),false);
 add('Expired mandate',await check(mandate,ms,'read','invoice-1',false,now+60001),false);
 add('Revoked mandate',await check(mandate,ms,'read','invoice-1',true),false);
 add('Wrong audience',await check(mandate,ms,'read','invoice-1',false,now,'other-api'),false);
 add('Wrong runtime identity',await check(mandate,ms,'read','invoice-1',false,now,'invoice-api','other-agent'),false);
 }else if(kind==='migration'){
 const next=await key(), ns=await sign(next,challenge), registry=new Map([['old',k]]);
 async function accept(id,key,s){return registry.get(id)===key&&await verify(key,challenge,s);}
 add('Old credential initially accepted',await accept('old',k,sig),true);registry.set('new',next);
 add('New credential accepted',await accept('new',next,ns),true);add('Old credential still accepted during coexistence',await accept('old',k,sig),true);registry.delete('old');
 add('Old signature remains cryptographically valid',await verify(k,challenge,sig),true);add('Retired credential denied',await accept('old',k,sig),false);add('Replacement remains accepted',await accept('new',next,ns),true);
 }else if(kind==='fallback'){
 const secret=crypto.randomUUID(), salt=crypto.getRandomValues(new Uint8Array(16));
 async function derive(p){const key=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},key,256));}
 const stored=await derive(secret), disclosed=await derive(secret), passwordOK=stored.every((v,i)=>v===disclosed[i]);
 const attacker=await key(), attackerSig=await sign(attacker,challenge), attackerProof=await verify(k,challenge,attackerSig);
 const access=(proof,fallback,pwd)=>proof||(fallback&&pwd);
 add('Registered key accepted',valid,true);add('Unregistered key rejected',attackerProof,false);add('Disclosed password accepted through fallback',access(attackerProof,true,passwordOK),true);add('Same claimant denied after fallback retirement',access(attackerProof,false,passwordOK),false);
 }else throw Error('Unknown experiment');return rows;
}
for(const el of document.querySelectorAll('[data-flagship-lab]')){const button=el.querySelector('button'),out=el.querySelector('pre');button.addEventListener('click',async()=>{button.disabled=true;for(const c of el.querySelectorAll?.('.executive-status')||[]){c.textContent='Testing…';delete c.dataset.tone;}const v=el.querySelector('.executive-verdict');if(v)v.textContent='Running experiment…';out.textContent='Running local tests…';try{if(!crypto.subtle)throw Error('Secure browser context required');const rows=await run(el.dataset.flagshipLab);for(const card of el.querySelectorAll?.('[data-result-index]')||[]){const r=rows[Number(card.dataset.resultIndex)],s=card.querySelector('.executive-status');s.textContent=r.actual?'Access granted':'Access denied';s.dataset.tone=r.actual!==r.expected?'warning':r.actual?(el.dataset.flagshipLab==='fallback'?'warning':'neutral'):'safe';card.querySelector('.executive-observation').textContent=r.actual!==r.expected?'Unexpected outcome — investigate.':r.name;}const verdict=el.querySelector('.executive-verdict');if(verdict)verdict.textContent=rows.every(r=>r.actual===r.expected)?({identity:'A valid signature does not confer payment authority.',agent:'An authenticated agent cannot exceed its signed delegation in this model.',migration:'Replacing a credential is incomplete until the old one is rejected.',fallback:'Retiring password-only fallback closes this access path.'}[el.dataset.flagshipLab]):'Unexpected outcome — no conclusion drawn.';const panel=el.querySelector('.decision-results');if(panel&&panel!==out){panel.replaceChildren();const passed=rows.every(r=>r.actual===r.expected);const heading=document.createElement('strong');heading.textContent=passed?'Expected controls observed':'Unexpected outcome — investigate';panel.append(heading);for(const r of rows){const row=document.createElement('div');row.className='decision-row';const name=document.createElement('span');name.textContent=r.name;const status=document.createElement('strong');status.className=r.actual!==r.expected?'unexpected':r.actual?'allowed':'denied';status.textContent=r.actual!==r.expected?'Unexpected':r.actual?'Accepted / true':'Denied / false';row.append(name,status);panel.append(row);}}out.textContent=rows.map(r=>['identity','agent'].includes(el.dataset.flagshipLab)?`${r.name} | Expected: ${r.expected?'YES':'NO'} | Observed: ${r.actual?'YES':'NO'} | ${r.actual===r.expected?'MATCH':'MISMATCH'}`:`${r.actual===r.expected?'PASS':'FAIL'} · ${r.name}: ${r.actual?'ACCEPT / TRUE':'DENY / FALSE'}`).join('\n')+`\n\n${rows.filter(r=>r.actual===r.expected).length}/${rows.length} matched expected outcomes`;}catch(e){out.textContent='Experiment unavailable: '+e.message;for(const c of el.querySelectorAll?.('.executive-status')||[])c.textContent='Unavailable';if(v)v.textContent=out.textContent;}finally{button.disabled=false;}});}
for (const el of document.querySelectorAll('[data-deferral-model]')) {
 const names = ['annual','investment','rollout','delay','extra'];
 const field = n => el.querySelector(`[name=${n}]`);
 const fmt = n => (n < 0 ? '−' : '') + 'S$' + Math.round(Math.abs(n)).toLocaleString('en-SG');
 const put = (selector, value) => { const node = el.querySelector(selector); if (node) node.textContent = value; };
 const update = () => {
  const [annual, investment, rollout, delay, extra] = names.map(n => Number(field(n).value));
  const graph = el.querySelector('[data-horizon]'), results = el.querySelector('.strategy-results');
  if (names.some(n => !field(n).checkValidity() || field(n).value === '')) {
   put('[data-consequence]', '—'); put('[data-consequence-note]', 'Check assumptions.'); put('output','Enter valid non-negative whole numbers.');
   if(graph) graph.replaceChildren(); if(results) results.replaceChildren(); return;
  }
  const net = (t, d, e) => t < d ? 0 : annual * Math.max(0,t-d-rollout)/12-investment-e;
  const a=net(36,0,extra), b=net(36,delay,0), diff=a-b;
  put('[data-delay]', `${delay} months`);
  put('[data-consequence-label]', diff>0?'FOREGONE NET BENEFIT FROM WAITING':diff<0?'FINANCIAL ADVANTAGE OF WAITING':'NET DIFFERENCE BETWEEN START DATES');
  put('[data-consequence]',fmt(Math.abs(diff))); put('[data-consequence-note]',`Start now versus waiting ${delay} months · 36-month horizon`);
  const focal=el.querySelector('[data-consequence]'); if(focal) focal.dataset.tone=diff>0?'warning':diff<0?'positive':'neutral';
  if(results) {
   results.replaceChildren(); const scale=Math.max(1,Math.abs(a),Math.abs(b));
   for(const [label,value] of [['Start now',a],[`Wait ${delay} months`,b],['Retain current state',0]]) {
    const row=document.createElement('div'); row.className='strategy-result';
    const text=document.createElement('span');text.textContent=label;
    const amount=document.createElement('strong');amount.textContent=fmt(value);amount.dataset.tone=value>0?'positive':value<0?'negative':'neutral';
    const track=document.createElement('div');track.className='strategy-track';const bar=document.createElement('i');bar.style.width=`${Math.abs(value)/scale*50}%`;bar.style.left=`${value<0?50-Math.abs(value)/scale*50:50}%`;bar.dataset.tone=amount.dataset.tone;track.append(bar);row.append(text,amount,track);results.append(row);
   }
  }
  if(graph) {
   graph.replaceChildren(); const ns='http://www.w3.org/2000/svg';
   const draw=(tag,attrs,txt)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!==undefined)n.textContent=txt;graph.append(n);return n;};
   const lo=Math.min(-investment-extra,-investment,0), hi=Math.max(a,b,0), pad=Math.max(1,(hi-lo)*.12), min=lo-pad,max=hi+pad;
   const X=t=>104+t/36*510,Y=v=>24+(max-v)/(max-min)*230;
   for(const t of [0,6,12,18,24,30,36]){draw('line',{x1:X(t),x2:X(t),y1:24,y2:254,stroke:'#303947'});draw('text',{x:X(t),y:278,'text-anchor':'middle',fill:'#b9c3ce','font-size':12},`${t}m`);}
   for(const v of [lo,0,hi].filter((v,i,arr)=>arr.indexOf(v)===i)){draw('line',{x1:104,x2:614,y1:Y(v),y2:Y(v),stroke:v===0?'#a1adb8':'#303947','stroke-dasharray':v===0?'3 4':'none'});draw('text',{x:96,y:Y(v)+4,'text-anchor':'end',fill:'#b9c3ce','font-size':11},fmt(v));}
   for(const [d,e,color,dash] of [[0,extra,'#72e9b5',''],[delay,0,'#c4b5fd','7 5']]){
    const points=[[0,0],[d,0],[d,net(d,d,e)],[Math.min(36,d+rollout),net(Math.min(36,d+rollout),d,e)],[36,net(36,d,e)]];
    draw('polyline',{points:points.map(([t,v])=>`${X(t)},${Y(v)}`).join(' '),fill:'none',stroke:color,'stroke-width':2.5,'stroke-dasharray':dash,'stroke-linejoin':'round'});
    const breakeven=annual>0?d+rollout+12*(investment+e)/annual:Infinity;if(breakeven<=36)draw('circle',{cx:X(breakeven),cy:Y(0),r:4,fill:color,stroke:'#141923','stroke-width':1});
    draw('circle',{cx:X(36),cy:Y(net(36,d,e)),r:4,fill:color});
   }
   graph.setAttribute('aria-label',`36 month net benefit: start now ${fmt(a)}, defer ${fmt(b)}, retain zero. Circles on baseline indicate break-even.`);
  }
  const best=Math.max(a,b,0);put('output',`${best===0?(a<0&&b<0?'Retaining is financially preferable.':'No investment option exceeds the baseline.'):a===b?'Both timings have equal net benefit.':a>b?'Starting now offers the strongest financial outcome.':'Deferring offers the strongest financial outcome.'} Start now: ${fmt(a)} · Defer: ${fmt(b)}.`);
 };
 const preset = key => {const values=[key==='retain'?40000:120000,180000,6,12,key==='defer'?150000:0];names.forEach((n,i)=>field(n).value=values[i]);for(const button of el.querySelectorAll('[data-preset]'))button.setAttribute('aria-pressed',String(button.dataset.preset===key));update();};
 el.addEventListener('input',()=>{for(const button of el.querySelectorAll('[data-preset]'))button.setAttribute('aria-pressed','false');update();});
 for(const button of el.querySelectorAll('[data-preset]'))button.addEventListener('click',()=>preset(button.dataset.preset));
 el.querySelector('[data-reset]')?.addEventListener('click',()=>preset('base'));update();
}
for(const el of document.querySelectorAll('[data-identity-model]')){const update=()=>{const missing=[...el.querySelectorAll('input')].filter(i=>!i.checked).map(i=>i.parentElement.textContent.trim());el.querySelector('output').textContent=missing.length?'Payment denied — missing: '+missing.join('; '):'Payment permitted by this illustrative policy.';};el.addEventListener('change',update);update();}
for(const el of document.querySelectorAll('[data-agent-model]')){const update=()=>{const missing=[...el.querySelectorAll('input')].filter(i=>!i.checked).map(i=>i.parentElement.textContent.trim());el.querySelector('output').textContent=missing.length?'Denied — missing: '+missing.join('; '):'Permitted by illustrative policy.';};el.addEventListener('change',update);update();}
for (const el of document.querySelectorAll('[data-deferral-checkpoint]')) {
 const rows = [...el.querySelectorAll('[data-condition]')];
 const update = () => {
  const states = rows.map(row => row.dataset.state);
  const counts = Object.fromEntries(['supported','unknown','unmet'].map(state => [state, states.filter(value => value === state).length]));
  const state = counts.unmet ? 'unmet' : counts.unknown ? 'unknown' : 'supported';
  el.querySelector('.readiness-overview').dataset.state = state;
  el.querySelector('[data-count]').textContent = `${counts.supported}/5`;
  el.querySelector('.readiness-ring').setAttribute('aria-label', `${counts.supported} of 5 conditions supported`);
  rows.forEach((row,i) => {
   el.querySelector(`[data-segment="${i}"]`).dataset.state = states[i];
   row.querySelectorAll('[data-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.choice === states[i])));
  });
  for (const key of Object.keys(counts)) el.querySelector(`[data-total="${key}"]`).textContent = `${counts[key]} ${key}`;
  el.querySelector('[data-verdict]').textContent = state === 'unmet' ? 'Deferral not supported' : state === 'unknown' ? 'Decision pending' : 'Basis for deferral established';
  el.querySelector('[data-detail]').textContent = state === 'unmet' ? `${counts.unmet} unmet condition(s) require attention.` : state === 'unknown' ? `${counts.unknown} condition(s) await evidence.` : 'All five conditions are marked supported.';
  const output = el.querySelector('output');
  output.dataset.state = state;
  output.textContent = state === 'unmet' ? 'Reconsider deferral and resolve unmet conditions.' : state === 'unknown' ? 'Establish the evidence before accepting deferral.' : 'Validate the evidence, obtain approval and schedule review.';
 };
 rows.forEach(row => row.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => { row.dataset.state = button.dataset.choice; update(); })));
 el.querySelector('[data-reset]').addEventListener('click', () => { rows.forEach(row => row.dataset.state = 'unknown'); update(); });
 update();
}
})();

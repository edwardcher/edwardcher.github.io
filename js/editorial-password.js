const $ = id => document.getElementById(id);

async function experiment() {
  const crypto = globalThis.crypto;
  if (!crypto?.subtle) throw Error('Web Crypto requires HTTPS or localhost.');
  const s = crypto.subtle, encoder = new TextEncoder();
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = bytes => Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
  const password = hex(random(64)), salt = random(16);
  async function derive(value) {
    const key = await s.importKey('raw', encoder.encode(value), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await s.deriveBits({name:'PBKDF2', salt, iterations:100000, hash:'SHA-256'}, key, 256));
  }
  const stored = await derive(password);
  let passwordEnabled = true;
  async function passwordAccess(value) {
    if (!passwordEnabled) return false;
    const candidate = await derive(value);
    return candidate.every((byte, i) => byte === stored[i]);
  }
  const keys = await s.generateKey({name:'ECDSA', namedCurve:'P-256'}, false, ['sign','verify']);
  const other = await s.generateKey({name:'ECDSA', namedCurve:'P-256'}, false, ['sign','verify']);
  const algorithm = {name:'ECDSA', hash:'SHA-256'};
  const context = (challenge, verifier) => encoder.encode(JSON.stringify({challenge, verifier}));
  const a = hex(random(32)), b = hex(random(32));
  const old = context(a,'service.example'), fresh = context(b,'service.example');
  const signature = await s.sign(algorithm, keys.privateKey, old);
  const verify = (sig, message) => s.verify(algorithm, keys.publicKey, sig, message);
  const results = [];
  const record = (name, actual, expected) => results.push([name, actual, expected]);
  record('Baseline legitimate password', await passwordAccess(password), true);
  record('Disclosed 128-character password', await passwordAccess(password), true);
  record('Incorrect password', await passwordAccess(password+'x'), false);
  passwordEnabled = false;
  record('Fresh legitimate proof after patch', await verify(await s.sign(algorithm,keys.privateKey,fresh),fresh), true);
  record('Retired password after patch', await passwordAccess(password), false);
  record('Captured signature against fresh challenge', await verify(signature,fresh), false);
  record('Captured signature against altered verifier context', await verify(signature,context(a,'other.example')), false);
  record('Unrelated signing key', await verify(await s.sign(algorithm,other.privateKey,fresh),fresh), false);
  record('Original signature positive control', await verify(signature,old), true);
  return results;
}
$('run').onclick = async () => {
  $('run').disabled = true; showView('results'); $('verify-copy').disabled=true; $('verify-copy').textContent='y Copy';
  $('trace').textContent = 'Running…'; $('verify-detail').textContent = ''; $('verify-summary').textContent = 'Running checks…'; verificationResults = []; $('verify-summary').dataset.state=''; $('verify-position').textContent='—/9';
  $('executive-verdict').textContent = 'Running verification…';
  const cards = [...document.querySelectorAll('.executive-experiment [data-result-index]')];
  for (const card of cards) {
    card.querySelector('.executive-status').textContent = 'Testing…';
    delete card.querySelector('.executive-status').dataset.tone;
    card.querySelector('.patch-expected').textContent = '';
    card.querySelector('.executive-observation').textContent = 'Awaiting result.';
  }
  try {
    const results = await experiment();
    const before = results[1][1];
    const after = results.slice(4,8).some(row => row[1]);
    const passed = results.every(row => row[1] === row[2]);
    for (const [i, card] of cards.entries()) {
      const actual = i ? after : before;
      const status = card.querySelector('.executive-status');
      status.textContent = actual ? 'Access granted' : 'Access denied';
      status.dataset.tone = actual ? 'warning' : 'rejected';
      card.querySelector('.executive-observation').textContent = i ? 'Retired password, captured proof and altered verifier context tested.' : 'A disclosed random password is tested against the original verifier.';
      card.querySelector('.patch-expected').textContent = passed ? (i ? 'Expected security behaviour · legitimate access preserved' : 'Vulnerable condition reproduced') : 'Unexpected result — inspect verification';
      card.querySelector('.patch-expected').dataset.tone = passed && i ? 'safe' : 'warning';
    }
    $('executive-verdict').textContent = passed ? 'Remediation demonstrated for this controlled path: legitimate access succeeds; previously sufficient compromised material fails.' : 'Unexpected outcome — remediation not established.';
    renderVerification(results);
  } catch (error) {
    $('trace').textContent = error.message; $('verify-summary').dataset.state='failure'; $('verify-summary').textContent = 'Experiment unavailable.';
    $('executive-verdict').textContent = 'Experiment unavailable: '+error.message;
    for (const card of cards) card.querySelector('.executive-status').textContent = 'Unavailable';
  } finally { $('run').disabled = false; }
};

// Largest-remainder allocation keeps integer counts reconciled.
function allocate(population, percentages) {
  const numerators = percentages.map(p => population*p);
  const counts = numerators.map(x => Math.floor(x/100));
  const order = numerators.map((x,i)=>({i,remainder:x%100})).sort((a,b)=>b.remainder-a.remainder||a.i-b.i);
  const missing = population-counts.reduce((a,b)=>a+b,0);
  for (let i=0;i<missing;i++) counts[order[i].i]++;
  return counts;
}
(() => {
  const n=$('rpe-population'), p=$('rpe-retirement'), m=$('rpe-mitigation'), e=$('rpe-confirmed'), scale=$('population-scale');
  const fmt=x=>x.toLocaleString('en-US');
  let committed=10000; const display=$('population-display'), error=$('population-error');
  function finish(commit){if(commit){if(!/^[0-9]+$/.test(n.value)||Number(n.value)<100||Number(n.value)>1000000){error.textContent='Enter digits between 100 and 1,000,000.';n.setAttribute('aria-invalid','true');return false;}committed=Number(n.value);} n.value=String(committed);n.hidden=true;display.hidden=false;error.textContent='';n.removeAttribute('aria-invalid');update();return true;}
  display.onclick=()=>{display.hidden=true;n.hidden=false;n.value=String(committed);n.focus();n.select();};
  n.addEventListener('input',()=>{n.value=n.value.replace(/[^0-9]/g,'');});
  n.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();if(finish(e.key==='Enter'))display.focus();}});
  n.addEventListener('blur',()=>{if(!n.hidden&&!finish(true))finish(false);});
  function update() {
    const retired=Number(p.value);
    m.max=String(100-retired);
    const mitigated=Number(m.value);
    e.max=String(100-retired-mitigated);
    const exposed=Number(e.value);
    const rates=[retired,mitigated,exposed,100-retired-mitigated-exposed];
    const valid=true;
    const population=committed, counts=valid?allocate(population,rates):[];
    if(valid){const log=Math.log10(population);scale.value=String(log);scale.setAttribute('aria-valuetext',fmt(population)+' identities');$('population-display').textContent=fmt(population);$('population-arc').style.strokeDasharray=`${(log-2)*25} 100`;$('population-needle').style.transform=`rotate(${(log-4)*45}deg)`;}else $('population-display').textContent='—';
    [p,m,e].forEach((input,i)=>$(input.id+'-value').textContent=rates[i]+'%');
    ['retired','mitigated','exposed','unknown'].forEach((key,i)=>{$('patch-bar-'+key).style.width=rates[i]+'%';$('patch-pct-'+key).textContent=rates[i]+'%';$('patch-count-'+key).textContent=valid?fmt(counts[i]):'—';});
    ['retired','mitigated','exposed','unknown'].forEach((k,i)=>{ $('closing-bar-'+k).style.width=rates[i]+'%'; $('closing-pct-'+k).textContent=rates[i]+'%'; });
    $('closing-scenario').textContent=valid?`In this illustrative scenario, ${fmt(counts[0])} of ${fmt(population)} identities meet the remediation criterion. The remaining ${fmt(population-counts[0])} represent distinct management obligations.`:'Enter a valid population in MODEL_ to calculate identity counts.';
    $('rpe-enabled').textContent=valid?fmt(counts[0]):'—';
    $('rpe-exposed').textContent=valid?fmt(population-counts[0]):'—';
    $('rpe-conclusion').textContent=valid?`${fmt(population-counts[0])} identities have not met the remediation criterion.`:'Enter a whole population between 100 and 1,000,000.';
  }
  scale.addEventListener('input',()=>{committed=Math.round(10**Number(scale.value));finish(false);});
  [p,m,e].forEach(input=>input.addEventListener('input',update));
  $('rpe-reset').addEventListener('click',()=>{committed=10000;finish(false);p.value='40';m.max='60';m.value='35';e.max='25';e.value='15';update();});
  update();
  for(const link of document.querySelectorAll('a[href^="#evidence-"]')) link.addEventListener('click',()=>{const target=document.getElementById(link.hash.slice(1));if(target)target.closest('details').open=true;});
})();

let verificationResults=[], selectedCheck=0, pendingG=false;
const checkInfo=[['Legitimate sign-in','Confirm the original password verifier works.'],['Disclosed password','The stolen password still grants access. This reproduces the vulnerability.'],['Incorrect password','Confirm incorrect credentials are rejected.'],['Fresh legitimate proof','Confirm legitimate access remains possible after the change.'],['Retired password','The new policy no longer accepts the disclosed password.'],['Replayed signature','The old signature fails against a fresh challenge.'],['Changed verifier context','Changing signed context invalidates the proof; this is not an origin-binding test.'],['Unregistered signing key','An unrelated key cannot produce a proof valid under the registered public key.'],['Original signature control','Verify the original signature against its original data; this is not a new login.']];
function outcome(i,v){return i===8?(v?'VALID':'INVALID'):(v?'GRANTED':'DENIED');}
function inspectCheck(i){if(!verificationResults.length)return; selectedCheck=i; $('verify-position').textContent=`${i+1}/${verificationResults.length}`; const rows=$('trace').querySelectorAll('button');rows.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));const [,actual,expected]=verificationResults[i];$('verify-detail').textContent='INSPECT / '+checkInfo[i][0]+' — '+checkInfo[i][1]+' '+(actual===expected?'Observed outcome matches expectation.':'Unexpected outcome.');}
function renderVerification(results){verificationResults=results;$('verify-copy').disabled=false;const trace=$('trace');trace.replaceChildren();const columns=document.createElement('div');columns.className='verify-columns';for(const label of ['TEST','EXPECTED','OBSERVED','✓']){const span=document.createElement('span');span.textContent=label;columns.append(span);}trace.append(columns);results.forEach(([,actual,expected],i)=>{if([0,3,8].includes(i)){const h=document.createElement('div');h.className='verify-group';h.textContent=({0:'01 / BEFORE THE PATCH',3:'02 / AFTER THE PATCH',8:'03 / CRYPTOGRAPHIC CONTROL'})[i];trace.append(h);}const b=document.createElement('button');b.type='button';b.className='verify-row';for(const [text,cls] of [[checkInfo[i][0],''],[outcome(i,expected),'expected'],[outcome(i,actual),actual?(i===1?'warning':'safe'):'denied'],[actual===expected?'✓':'✗',actual===expected?'safe':'denied']]){const span=document.createElement('span');span.textContent=text;span.className=cls;b.append(span);}b.onclick=()=>inspectCheck(i);trace.append(b);});const matches=results.filter(r=>r[1]===r[2]).length;$('verify-summary').dataset.state=matches===results.length?'success':'failure';$('verify-summary').textContent=`${matches}/${results.length} checks matched expectations. `+(matches===results.length?'Remediation demonstrated within the tested scope.':'Unexpected outcome; remediation not established.');inspectCheck(1);}
const consoleEl=$('verify-console');
$('verify-copy').disabled=true;
function showView(view){consoleEl.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==view);consoleEl.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));}
consoleEl.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));
$('verify-copy').onclick=async()=>{if(!verificationResults.length)return;try{await navigator.clipboard.writeText(verificationResults.map(([,a,e],i)=>`${checkInfo[i][0]} | expected ${outcome(i,e)} | observed ${outcome(i,a)} | ${a===e?'MATCH':'MISMATCH'}`).join('\n'));$('verify-copy').textContent='Copied';}catch{$('verify-copy').textContent='Copy unavailable';}};
consoleEl.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;if(!['j','k','g','G','1','2','3','y','Escape','?','Enter'].includes(k))return;if(k==='Enter'&&e.target.tagName==='BUTTON')return;e.preventDefault();e.stopPropagation();if(k==='j'||k==='k'){showView('results');inspectCheck((selectedCheck+(k==='j'?1:8))%9);}else if(k==='g'){if(pendingG){inspectCheck(0);pendingG=false;}else pendingG=true;return;}else if(k==='G')inspectCheck(8);else if('123'.includes(k))showView(['results','method','limits'][Number(k)-1]);else if(k==='y')$('verify-copy').click();else if(k==='Escape'){const d=consoleEl.closest('details');d.open=false;d.querySelector('summary').focus();}else if(k==='?')$('verify-detail').textContent='j/k select; gg/G first/last; 1–3 views; y copy; Esc close.';else if(k==='Enter')inspectCheck(selectedCheck);pendingG=false;});

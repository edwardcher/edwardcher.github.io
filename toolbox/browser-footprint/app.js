'use strict';
const $=id=>document.getElementById(id), n=navigator, ua=n.userAgent;
const read=()=>[
['Operating system',n.userAgentData?.platform||n.platform,'navigator.userAgentData?.platform || navigator.platform','Reported platform, not verified OS or exact version.'],
['Device',n.maxTouchPoints>0?'Touch-capable device':'No touch points reported','navigator.maxTouchPoints','Input capability is not a device model.'],
['Browser / application',ua,'navigator.userAgent','May be reduced or spoofed; embedded browsers may be indistinguishable.'],
['Display',`${screen.width} × ${screen.height} / ${screen.colorDepth} bit`,'[screen.width, screen.height, screen.colorDepth]','CSS pixels, not physical dimensions.'],
['Logical processors',n.hardwareConcurrency,'navigator.hardwareConcurrency','May be capped by the browser.'],
['Device memory',n.deviceMemory,'navigator.deviceMemory','Approximate GiB; not available in all browsers.'],
['Language',n.language,'navigator.language','Preference, not nationality.'],
['Time zone',Intl.DateTimeFormat().resolvedOptions().timeZone,'Intl.DateTimeFormat().resolvedOptions().timeZone','Configured time zone, not physical location.'],
['Network',n.connection?.effectiveType,'navigator.connection?.effectiveType','Estimated connection class, not ISP or physical transport.'],
['Pixel ratio',devicePixelRatio,'window.devicePixelRatio','Changes with display or zoom.']];
const rows=read();
// Additional browser-reported rendering capabilities; no permission prompts.
function graphics(){try{const gl=document.createElement('canvas').getContext('webgl');if(!gl)return null;const ext=gl.getExtension('WEBGL_debug_renderer_info');return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),gl.getParameter(gl.MAX_TEXTURE_SIZE)].join(' · ');}catch{return null;}}
const more=()=>[['Graphics renderer / texture limit',graphics(),'WebGL getParameter(RENDERER, MAX_TEXTURE_SIZE)','May be standardized or masked; not a hardware identifier.'],['Colour gamut',matchMedia('(color-gamut: p3)').matches?'P3 or wider':'sRGB or unspecified','matchMedia("(color-gamut: p3)")','Display and browser dependent.'],['Dynamic range',matchMedia('(dynamic-range: high)').matches?'High':'Standard or unspecified','matchMedia("(dynamic-range: high)")','Not proof of physical display capability.']];
rows.push(...more());
// The comparison in experiment.mjs reads the same signals again.
window.bfRead=()=>[...read(),...more()].map(([name,value])=>[name,value]);
const icons=['M3 4h18v13H3z M8 21h8 M12 17v4','M7 3h10v18H7z M10 17h4','M3 4h18v16H3z M3 8h18','M2 4h20v14H2z M8 22h8 M12 18v4','M6 6h12v12H6z M9 9h6v6H9z M9 2v4 M15 2v4 M9 18v4 M15 18v4','M3 7h18v10H3z M7 10v4 M12 10v4 M17 10v4','M3 4h18v13H8l-5 4z','M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7v5l4 2','M3 9q9-8 18 0 M6 13q6-5 12 0 M9 17q3-3 6 0 M12 21h.1','M3 3h18v18H3z M3 12h18 M12 3v18'];
function friendly(label,value){if(value==null)return label==='Network'?'Connection API unavailable':'Not exposed';if(label==='Operating system')return /Mac/i.test(value)?'macOS (reported platform)':/Win/i.test(value)?'Windows (reported platform)':value;if(label==='Browser / application'){const m=ua.match(/(?:Edg|EdgiOS|EdgA)\/([\d.]+)/)||ua.match(/(?:Chrome|CriOS)\/([\d.]+)/)||ua.match(/(?:Firefox|FxiOS)\/([\d.]+)/)||ua.match(/Version\/([\d.]+).*Safari/);return m?(/Edg/.test(m[0])?'Edge':/Chrome|CriOS/.test(m[0])?'Chrome':/Firefox|FxiOS/.test(m[0])?'Firefox':'Safari')+' '+m[1]: 'Browser reported via user agent';}return String(value);}
function add(row,i,parent){const [label,value,code,note]=row,d=document.createElement('details'),s=document.createElement('summary'),wrap=document.createElement('span'),b=document.createElement('strong'),v=document.createElement('b'),p=document.createElement('pre'),q=document.createElement('p'),raw=document.createElement('pre');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('d',icons[i]||icons[4]);svg.append(path);b.textContent=label;v.textContent=friendly(label,value);wrap.append(b,v);s.append(svg,wrap);p.textContent=code;raw.textContent='Raw value: '+(value??'Not exposed');q.textContent=note;d.append(s,p,raw,q);parent.append(d);}
const groups=[['Device & operating system',[0,1,4,5],0],['Browser & application',[2],2],['Network observations',[8],8],['Display & environment',[3,6,7,9],3],['Hardware & rendering',[10,11,12],4]];for(const [label,indices,icon] of groups){const d=document.createElement('details'),s=document.createElement('summary'),wrap=document.createElement('span'),title=document.createElement('strong'),sub=document.createElement('b'),body=document.createElement('div');d.className='signal-group';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('d',icons[icon]);svg.append(path);title.textContent=label;sub.textContent=indices.slice(0,2).map(i=>friendly(rows[i][0],rows[i][1])).join(' · ');if(icon===8)sub.textContent='Browser connection estimate';wrap.append(title,sub);s.append(svg,wrap);d.append(s,body);indices.forEach(i=>add(rows[i],i,body));$('signals').append(d);}const available=rows.filter(r=>r[1]!=null).length;const coverage=available/rows.length;$('coverage').textContent=`${Math.round(coverage*100)}% · ${available}/${rows.length} signals`;$('summarymeter').style.width=`${coverage*100}%`;$('meter').style.width=`${coverage*100}%`;
(async()=>{try{const data=JSON.stringify(rows.map(([k,v])=>[k,v??null]));$('hashinput').textContent=data;const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));const full=Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('');$('hash').textContent=full.slice(0,12)+'…';$('hash').title=full;$('fullhash').textContent=full;if(typeof bfRecord==='function')bfRecord();$('copyhash').disabled=false;$('copyhash').onclick=async()=>{try{await navigator.clipboard.writeText(full);$('hashstatus').textContent='Full SHA-256 copied';}catch{$('hash').textContent=full;$('hashstatus').textContent='Select the full hash to copy';}};}catch{$('hash').textContent='Unavailable: secure context required';}})();
const c=$('portrait'),ctx=c.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),points=[];
// Front-facing parametric relief: symbolic geometry, never biometric data.
for(let i=0;i<4200;i++){const y=2*(i+.5)/4200-1,a=i*2.399963,r=Math.sqrt(1-y*y),x=r*Math.cos(a),z=r*Math.sin(a);if(z<0)continue;const jaw=1-.30*Math.max(0,y);let depth=z*.50;const gauss=(cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));depth+=.37*gauss(0,.02,.14,.24);depth-=.25*(gauss(.34,-.19,.22,.12)+gauss(-.34,-.19,.22,.12));depth+=.10*(gauss(.34,-.19,.10,.055)+gauss(-.34,-.19,.10,.055));depth-=.13*gauss(0,.40,.36,.045);depth+=.09*gauss(0,.50,.28,.12);const shade=Math.max(.12,Math.min(1,.52+depth*.6-.35*(gauss(.34,-.19,.18,.08)+gauss(-.34,-.19,.18,.08))-.35*gauss(0,.40,.32,.035)));points.push([x*jaw,y,depth,(Math.random()-.5)*4,(Math.random()-.5)*4,shade,i%rows.length]);}
// Animate the existing symbolic relief without changing the fingerprint.
let  start=performance.now(), frame=null, lastPaint=-Infinity;
function schedule(){if(frame===null&&!document.hidden&&ctx)frame=requestAnimationFrame(draw);}
function draw(t){
  frame=null;
  if(!ctx||document.hidden)return;
  if(!reduced.matches&&t-lastPaint<30){schedule();return;}
  lastPaint=t;
  const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
  if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  const p=reduced.matches?1:Math.min(1,(t-start)/2400);
  const idle=reduced.matches?0:Math.max(0,t-start-2400)/1000;
  const angle=.24*Math.sin(idle*.65), ca=Math.cos(angle),sa=Math.sin(angle);
  const scale=Math.min(w,h)*.39*(1+.018*Math.sin(idle*1.4));
  for(let i=0;i<points.length;i++){
    const [x,y,z,rx,ry,shade,g]=points[i],missing=rows[g][1]==null;
    const local=Math.max(0,Math.min(1,p*1.6-g/rows.length*.6)),e=1-(1-local)**3;
    const drift=reduced.matches?0:.009*Math.sin(idle*1.8+i*2.399963)*Math.min(1,idle);
    const X=rx*(1-e)+(x*ca+z*sa+drift)*e,Y=ry*(1-e)+(y+drift)*e;
    const depth=z*ca-x*sa,pers=3/(3-depth*e);
    ctx.fillStyle=missing?`rgba(233,139,119,${shade*.38})`:`rgba(113,239,179,${shade})`;
    ctx.fillRect(w/2+X*scale*pers,h/2+Y*scale*pers,missing?1:1.8,missing?1:1.8);
  }
  const status=p<1?'Assembling observed signal groups…':`${available} observed · ${rows.length-available} unavailable`;
  if($('portraitstate').textContent!==status)$('portraitstate').textContent=status;
  if(!reduced.matches)schedule();
}
function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;}
function replay(){stop();start=performance.now();lastPaint=-Infinity;schedule();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else schedule();});
reduced.addEventListener('change',replay);
$('replay').onclick=replay;
window.addEventListener('resize',schedule);
replay();

// Local-only visit record; no network calls or persistence.
function bfRecord(){$('bf-risk-results').textContent=`JavaScript: available · WebDriver: ${n.webdriver===true?'reported':n.webdriver===false?'not reported':'unavailable'}`;const hash=$('fullhash').textContent.trim();const data={schemaVersion:'1.0',event:'visit.preview',observedAt:new Date().toISOString(),source:'unverified_client',browserFingerprint:/^[a-f0-9]{64}$/.test(hash)?hash:null,signals:rows.map(([name,value,api])=>({name,value:value??null,api})),coverage:{observed:rows.filter(r=>r[1]!=null).length,total:rows.length},privacy:{transmitted:false},authentication:null};$('bf-record-json').textContent=JSON.stringify(data,null,2);$('bf-record-status').textContent='Local snapshot generated; no transmission.';return data;}
$('bf-record-refresh').onclick=bfRecord;$('bf-record-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('bf-record-json').textContent);$('bf-record-status').textContent='JSON copied.';}catch{$('bf-record-status').textContent='Clipboard unavailable; use Download JSON.';}};$('bf-record-download').onclick=()=>{const url=URL.createObjectURL(new Blob([$('bf-record-json').textContent],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='visit-preview.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};bfRecord();
// Dashboard tiles reflect the actual fingerprint inputs, not illustrative categories.
$('bf-captured-count').textContent=`${available} of ${rows.length}`;
rows.forEach(([name,value],i)=>{const tile=document.createElement('div');tile.className='bf-signal-tile'+(value==null?' unavailable':'');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[i]||icons[4]);svg.append(path);const label=document.createElement('span');label.textContent=name;const status=document.createElement('i');status.textContent=value==null?'○':'✓';status.setAttribute('aria-label',value==null?'Unavailable':'Observed');tile.append(svg,label,status);$('bf-captured-grid').append(tile);});
function renderVisitTree(){const root=$('bf-json-tree');root.replaceChildren();function branch(obj,parent,depth=0){Object.entries(obj).forEach(([key,value])=>{if(value!==null&&typeof value==='object'){const d=document.createElement('details'),s=document.createElement('summary'),body=document.createElement('div');s.textContent=`${key} · ${Object.keys(value).length} ${Array.isArray(value)?'items':'fields'}`;body.className='bf-json-children';d.open=depth===0&&['coverage','browserFingerprint'].includes(key);branch(value,body,depth+1);d.append(s,body);parent.append(d);}else{const row=document.createElement('div'),k=document.createElement('span'),v=document.createElement('span');row.className='bf-json-row';k.className='bf-json-key';v.className='bf-json-value';k.textContent=key+': ';v.textContent=JSON.stringify(value);row.append(k,v);parent.append(row);}});}branch(JSON.parse($('bf-record-json').textContent),root);}
function visitTab(raw){$('bf-code-example').hidden=true;$('bf-code-tab').classList.remove('active');$('bf-code-tab').setAttribute('aria-pressed','false');$('bf-record-json').hidden=!raw;$('bf-json-tree').hidden=raw;for(const [id,on] of [['bf-tree-tab',!raw],['bf-raw-tab',raw]]){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));}}
$('bf-tree-tab').onclick=()=>visitTab(false);$('bf-raw-tab').onclick=()=>visitTab(true);new MutationObserver(renderVisitTree).observe($('bf-record-json'),{childList:true,characterData:true,subtree:true});renderVisitTree();

$('bf-code-tab').onclick=()=>{visitTab(false);$('bf-json-tree').hidden=true;$('bf-record-json').hidden=true;$('bf-code-example').hidden=false;$('bf-tree-tab').classList.remove('active');$('bf-tree-tab').setAttribute('aria-pressed','false');$('bf-code-tab').classList.add('active');$('bf-code-tab').setAttribute('aria-pressed','true');};

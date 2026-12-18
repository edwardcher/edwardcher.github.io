const trackMds=name=>window.EdwardcherAnalytics?.track('mds.'+name);let searchTimer;
const $=id=>document.getElementById(id);const state={all:[],filtered:[],selected:null,view:'focus',type:'all',algorithms:[],page:0,tab:'Overview',source:'sample',ingestionVerified:false};const pageSize=12;const MAX_SELECTION=24;const selectionGroups=new Map([['Default selection',new Map()]]);let activeSelectionGroup='Default selection';let entraSelection=selectionGroups.get(activeSelectionGroup);
const workspaceKey='edwardcher.mds.workspace.v1';let workspaceReady=false,hoodOpen=false;
function readWorkspace(){try{const x=JSON.parse(localStorage.getItem(workspaceKey));return x?.version===1?x:{}}catch{return {}}}
function saveWorkspace(){if(!workspaceReady)return;try{localStorage.setItem(workspaceKey,JSON.stringify({version:1,selected:state.selected,type:state.type,search:$('search').value,level:$('level').value,fips:$('fips').value,algorithms:state.algorithms,sort:$('sort').value,hoodOpen,tab:state.tab,groups:[...selectionGroups].map(([name,items])=>[name,[...items.keys()]]),activeGroup:activeSelectionGroup}))}catch{}}
function restoreWorkspace(x){state.algorithms=Array.isArray(x.algorithms)?[...new Set(x.algorithms.filter(id=>availableAlgorithms().includes(id)))]:[];for(const id of ['level','fips','sort'])if([...$(id).options].some(o=>o.value===x[id]))$(id).value=x[id];if(typeof x.search==='string')$('search').value=x.search.slice(0,500);if([...document.querySelectorAll('[data-type]')].some(b=>b.dataset.type===x.type))state.type=x.type;hoodOpen=x.hoodOpen===true;if(['Overview','Capabilities','Certification','Metadata'].includes(x.tab))state.tab=x.tab;state.selected=state.all.find(d=>d.id===x.selected)?.id||null; if(Array.isArray(x.groups)){for(const pair of x.groups.slice(0,12)){if(!Array.isArray(pair)||typeof pair[0]!=='string'||!Array.isArray(pair[1]))continue;const name=pair[0].slice(0,64);if(!name)continue;const items=new Map();for(const id of pair[1]){const d=state.all.find(d=>safeAaguid(d)===id);if(d&&items.size<MAX_SELECTION)items.set(id,d)}selectionGroups.set(name,items)}if(selectionGroups.has(x.activeGroup))activeSelectionGroup=x.activeGroup;entraSelection=selectionGroups.get(activeSelectionGroup)}}
function clearFilters(){state.algorithms=[];state.type='all';$('search').value='';$('level').value='all';$('fips').value='all';state.page=0}
// FIDO Registry v2.3 §3.6.1 — exact metadata identifiers.
const algorithmLabels=new Map([
 ['secp256r1_ecdsa_sha256_raw','ECDSA P-256 / SHA-256 (RAW)'],
 ['secp256r1_ecdsa_sha256_der','ECDSA P-256 / SHA-256 (DER)'],
 ['rsassa_pss_sha256_raw','RSA-PSS / SHA-256 (RAW)'],
 ['rsassa_pss_sha256_der','RSA-PSS / SHA-256 (DER)'],
 ['secp256k1_ecdsa_sha256_raw','ECDSA secp256k1 / SHA-256 (RAW)'],
 ['secp256k1_ecdsa_sha256_der','ECDSA secp256k1 / SHA-256 (DER)'],
 ['sm2_sm3_raw','SM2 / SM3 (RAW)'],
 ['rsa_emsa_pkcs1_sha256_raw','RSA EMSA-PKCS1 / SHA-256 (RAW)'],
 ['rsa_emsa_pkcs1_sha256_der','RSA EMSA-PKCS1 / SHA-256 (DER)'],
 ['rsassa_pss_sha384_raw','RSA-PSS / SHA-384 (RAW)'],
 ['rsassa_pss_sha512_raw','RSA-PSS / SHA-512 (RAW)'],
 ['rsassa_pkcsv15_sha256_raw','RSA PKCS1 v1.5 / SHA-256 (RAW)'],
 ['rsassa_pkcsv15_sha384_raw','RSA PKCS1 v1.5 / SHA-384 (RAW)'],
 ['rsassa_pkcsv15_sha512_raw','RSA PKCS1 v1.5 / SHA-512 (RAW)'],
 ['rsassa_pkcsv15_sha1_raw','RSA PKCS1 v1.5 / SHA-1 (legacy, RAW)'],
 ['secp384r1_ecdsa_sha384_raw','ECDSA P-384 / SHA-384 (RAW)'],
 ['secp521r1_ecdsa_sha512_raw','ECDSA P-521 / SHA-512 (RAW)'],
 ['ed25519_eddsa_sha512_raw','Ed25519 (RAW)'],
 ['ed448_eddsa_sha512_raw','Ed448 (RAW)']
]);
const algorithmFamilyIcons={ECDSA:'⌁',RSA:'▤',EdDSA:'⌖'};
const algorithmFamilyById=new Map([
 ['secp256r1_ecdsa_sha256_raw','ECDSA'],['secp256r1_ecdsa_sha256_der','ECDSA'],['secp256k1_ecdsa_sha256_raw','ECDSA'],['secp256k1_ecdsa_sha256_der','ECDSA'],['secp384r1_ecdsa_sha384_raw','ECDSA'],['secp521r1_ecdsa_sha512_raw','ECDSA'],['sm2_sm3_raw','ECDSA'],
 ['rsassa_pss_sha256_raw','RSA'],['rsassa_pss_sha256_der','RSA'],['rsa_emsa_pkcs1_sha256_raw','RSA'],['rsa_emsa_pkcs1_sha256_der','RSA'],['rsassa_pss_sha384_raw','RSA'],['rsassa_pss_sha512_raw','RSA'],['rsassa_pkcsv15_sha256_raw','RSA'],['rsassa_pkcsv15_sha384_raw','RSA'],['rsassa_pkcsv15_sha512_raw','RSA'],['rsassa_pkcsv15_sha1_raw','RSA'],
 ['ed25519_eddsa_sha512_raw','EdDSA'],['ed448_eddsa_sha512_raw','EdDSA']
]);
const algorithmFamily=id=>algorithmFamilyById.get(id)||'RSA';
function reportedAlgorithms(d){
 const values=d.raw?.metadataStatement?.authenticationAlgorithms;
 return Array.isArray(values)?values:[];
}
function availableAlgorithms(){
 const present=new Set(state.all.flatMap(reportedAlgorithms));
 return [...algorithmLabels.keys()].filter(id=>present.has(id));
}
function matchesAlgorithms(d){
 return !state.algorithms.length||reportedAlgorithms(d).some(id=>state.algorithms.includes(id)&&algorithmLabels.has(id));
}
function matchesLevel(d,level){return level==='all'||(level==='unreported'?!d.fidoLevel:d.fidoLevel===level)}
function matchesFips(d,fips){return fips==='all'||(fips==='reported'?!!d.fips:!d.fips)}
function matchesSearch(d,q){return !q||[d.name,d.vendor,d.aaguid,d.description].some(v=>String(v||'').toLowerCase().includes(q))}
function algorithmCounts(pool){
 const counts=new Map(availableAlgorithms().map(id=>[id,0]));
 for(const d of pool)for(const id of new Set(reportedAlgorithms(d)))if(counts.has(id))counts.set(id,counts.get(id)+1);
 return counts;
}
function renderAlgorithmOptions(){
 const groups=['ECDSA','RSA','EdDSA'];
 $('algorithm-options').innerHTML=groups.map(family=>{const ids=availableAlgorithms().filter(id=>algorithmFamily(id)===family);return ids.length?`<section class="algorithm-family" data-family="${family}"><h4><span aria-hidden="true">${algorithmFamilyIcons[family]}</span> ${family}</h4>${ids.map(id=>`<label><input type="checkbox" value="${id}" aria-describedby="algorithm-key-help" aria-keyshortcuts="H L J K Space"><span>${algorithmLabels.get(id)}<small>${id}</small></span><span data-algorithm-count="${id}"></span></label>`).join('')}</section>`:''}).join('');
 renderAlgorithmChips();
}
function renderAlgorithmChips(){const ids=[...state.algorithms];for(const host of document.querySelectorAll('[data-algorithm-chips]'))host.innerHTML=ids.map(id=>`<span class="algorithm-chip">${esc(algorithmLabels.get(id)||id)} <button type="button" data-remove-algorithm="${esc(id)}" aria-label="Remove ${esc(algorithmLabels.get(id)||id)}">×</button></span>`).join('')+(ids.length?'<button type="button" data-clear-algorithms>Clear all</button>':'');}
function algorithmDescription(d){
 const values=reportedAlgorithms(d);
 if(!values.length)return 'Not reported';
 return values.map(id=>algorithmLabels.has(id)?algorithmLabels.get(id)+' · '+id:typeof id==='string'?'Unknown · '+id:'Unknown metadata value').join('; ');
}
function catalogDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(value))return 'Not provided';
 const parsed=new Date(value.slice(0,10)+'T00:00:00Z');
 return Number.isNaN(parsed.getTime())?'Not provided':parsed.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
}
function catalogSource(data,catalogDigestMatches=false){
 const syncDate=data.lastSuccessfulSyncAt?new Date(data.lastSuccessfulSyncAt):null;
 const syncValid=syncDate&&!Number.isNaN(syncDate.getTime());
 const synced=syncValid&&data.cacheOrigin==='resync', imported=syncValid&&data.cacheOrigin==='import';
 const syncLabel=syncValid?syncDate.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):null;
 const proof=data.provenance||{};
 const verificationDate=typeof data.verificationTimestamp==='string'?new Date(data.verificationTimestamp):null;
 const hasVerificationTime=Boolean(verificationDate&&!Number.isNaN(verificationDate.getTime()));
 const verified=data.verified===true&&data.signatureValidation==='verified_at_ingestion'&&/^[a-f0-9]{64}$/.test(proof.blobSha256||'')&&/^[a-f0-9]{64}$/.test(proof.rootSha256||'')&&hasVerificationTime&&catalogDigestMatches&&!synced&&!imported;
 const nextDate=/^\d{4}-\d{2}-\d{2}$/.test(data.nextUpdate||'')?new Date(data.nextUpdate+'T23:59:59Z'):null;
 const freshness=nextDate&&!Number.isNaN(nextDate.getTime())?(nextDate<Date.now()?'stale':'current'):'unavailable';
 const refreshDate=catalogDate(data.cacheBuiltAt||data.fetchedAt||data.catalogRefreshedAt||syncDate?.toISOString());
 const verification=verified?'Signature verified':data.signatureValidation==='not_performed'?'Snapshot · signature not verified':synced||imported?'Snapshot · signature not verified':'Snapshot · verification unavailable';
 const details=[];
 if(data.upstreamPublishedAt&&data.upstreamPublicationEvidence?.authoritative===true&&data.upstreamPublicationEvidence?.source)details.push(['Upstream publication',catalogDate(data.upstreamPublishedAt)]);
 if(synced)details.push(['Last successful sync',syncLabel]);
 if(imported)details.push(['Last imported',syncLabel]);
 if(data.nextUpdate)details.push(['Declared next update',catalogDate(data.nextUpdate)]);
 details.push(['Catalog refreshed',refreshDate],['Freshness',freshness==='current'?'Current':freshness==='stale'?'Stale':'Unavailable'],['Original signed BLOB','Not included in this catalog']);
 if(verified)details.push(['Verification timestamp',verificationDate.toLocaleString()],['Verification scope','Build-time signature, signer chain and supplied revocation evidence; the browser does not reverify the BLOB or validate authenticator attestation chains.']);
 else details.push(['Signature verification',data.signatureValidation==='not_performed'?'Not performed':'Unavailable']);
 if(data.provenance?.blobSha256)details.push(['Source BLOB SHA-256',data.provenance.blobSha256]);
 if(data.provenance?.signatureAlgorithm)details.push(['Signature algorithm',data.provenance.signatureAlgorithm]);
 return {
  verified,freshness,details,refreshDate,verification,
  label:(data.source||'sample')==='sample'?'Illustrative sample data':'Metadata Service',
  title:verified?'Build-time verification evidence matches the exact catalog bytes served.':'A catalog refresh date does not establish freshness; monthly is the intended refresh cadence.'
 };
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=s=>s&&!Number.isNaN(Date.parse(s))?new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Not provided';
// Product image > device-specific pictogram. Classifications are presentation hints,
// not claims that an authenticator has a particular biometric capability.
const deviceKind=d=>{
 const name=String([d.name,d.fullName,d.description].filter(Boolean).join(' ')).toLowerCase();
 const transports=(d.transports||[]).map(x=>String(x).toLowerCase());
 const type=String(d.type||'').toLowerCase();
 if(/\b(face|facial|faceid|face id|face recognition)\b/.test(name))return 'face';
 if(/\b(fingerprint|finger print|touch id|touchid|biometric finger)\b/.test(name))return 'fingerprint';
 if(/\b(phone|mobile|android|iphone|ios|smartphone)\b/.test(name))return 'phone';
 if(/smart.?card|\bcard\b|\bpiv\b|\bpkcs.?11\b/.test(name)||type==='smart card')return 'smartcard';
 if(/\b(usb|yubikey|security key|securitykey|fido key|fido2 key|token|dongle)\b/.test(name)||type==='security key'||transports.includes('usb'))return 'usbkey';
 if(type==='platform'||/windows hello|macos|platform authenticator/.test(name))return 'platform';
 return 'general';
};
const deviceIcons={
 smartcard:'<rect x="5" y="8" width="54" height="40" rx="5"/><rect x="12" y="17" width="16" height="13" rx="2"/><path d="M20 17v13M12 23.5h16M36 20h16M36 27h12M12 39h40"/>',
 face:'<path d="M21 7H12a5 5 0 0 0-5 5v9M43 7h9a5 5 0 0 1 5 5v9M7 43v9a5 5 0 0 0 5 5h9M57 43v9a5 5 0 0 1-5 5h-9"/><path d="M22 25v5M42 25v5M26 42q6 6 12 0M32 12c-13 0-20 10-20 20s7 20 20 20 20-10 20-20S45 12 32 12z"/>',
 fingerprint:'<path d="M14 28c0-11 7-18 18-18s18 7 18 18M9 27c0-15 9-23 23-23s23 8 23 23M21 29c0-7 4-11 11-11s11 4 11 11v9M27 29c0-3 2-5 5-5s5 2 5 5v13M15 36c1 10 4 16 8 21M21 35c1 11 5 19 11 24M32 32v13c0 6 3 11 7 14M48 34c0 10-1 17-5 23"/>',
 phone:'<rect x="18" y="5" width="28" height="54" rx="6"/><path d="M26 12h12M29 52h6"/><circle cx="32" cy="32" r="8"/><path d="m28 32 3 3 6-7"/>',
 usbkey:'<path d="M14 19h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H14a8 8 0 0 1-8-8V27a8 8 0 0 1 8-8zM48 25h10v14H48M52 25v-7M56 25v-7"/><circle cx="18" cy="32" r="5"/>',
 platform:'<rect x="7" y="9" width="50" height="36" rx="4"/><path d="M3 53h58l-5-8H8zM26 25l5 5 9-10"/>',
 general:'<path d="M32 5 54 17v30L32 59 10 47V17zM10 17l22 13 22-13M32 30v29"/><circle cx="32" cy="30" r="5"/>'
};
const art=d=>{const kind=deviceKind(d);return `<span class="device-pictogram" role="img" aria-label="${kind==='smartcard'?'Smart card':kind==='usbkey'?'Security key':kind==='fingerprint'?'Fingerprint':kind==='face'?'Face recognition':kind==='phone'?'Mobile device':kind==='platform'?'Platform authenticator':'Authenticator'} icon"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${deviceIcons[kind]}</svg></span>`};
const logo=d=>d.providerLogo?`<img class="provider-logo" src="${esc(d.providerLogo)}" alt="${esc(d.vendor)} logo">`:d.vendor==='Vendor not identified'||d.vendor==='Unknown vendor'?'':`<span class="vendor-logo ${esc(d.vendor.toLowerCase().replace(/[^a-z]/g,''))}">${esc(d.vendor)}</span>`;
// Curated official product pages supplement MDS; they are not MDS certification evidence.
const productLink=d=>{const n=String(d.name||'').toLowerCase();if(n==='idmelon key'||n==='idmelon fido security key')return 'https://idmelon.com/products/fido-security-key';if(n==='idmelon authenticator')return 'https://idmelon.com/products/idmelonauth';return d.productPage&&/^https:\/\/(www\.)?(hidglobal\.com|support\.hidglobal\.com)\//.test(d.productPage)?d.productPage:null};
const visual=d=>(d.icon?.startsWith('data:image/png;base64,')||d.icon?.startsWith('assets/products/'))?`<img class="product-icon" src="${esc(d.icon.startsWith('assets/')?'/fido-mds-explorer/'+d.icon:d.icon)}" alt="${esc(d.name)} product image" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/><span class="fallback-art fallback-on-error" style="display:none">${art(d)}</span>`:`<span class="fallback-art">${art(d)}</span>`;
// Capability signals are independent of the physical form factor. Only report methods explicitly present in MDS.
const verificationSignals=d=>{
 const v=(d.verification||[]).map(x=>String(x).toLowerCase()).join(' ');
 const out=[];
 if(/fingerprint/.test(v))out.push(['fingerprint','Fingerprint']);
 if(/face|facial/.test(v))out.push(['scan-face','Face']);
 if(/pin|passcode/.test(v))out.push(['lock-keyhole','PIN']);
 if(/presence/.test(v))out.push(['hand','User presence']);
 return out;
};
const signalIcons={fingerprint:'<path d="M14 29c0-11 7-18 18-18s18 7 18 18M21 29c0-7 4-11 11-11s11 4 11 11v9M27 29c0-3 2-5 5-5s5 2 5 5v13M15 36c1 10 4 16 8 21M21 35c1 11 5 19 11 24M32 32v13c0 6 3 11 7 14"/>',
 'scan-face':'<path d="M20 7h-8a5 5 0 0 0-5 5v8M44 7h8a5 5 0 0 1 5 5v8M7 44v8a5 5 0 0 0 5 5h8M57 44v8a5 5 0 0 1-5 5h-8M23 26v5M41 26v5M25 42q7 6 14 0"/>',
 'lock-keyhole':'<rect x="14" y="28" width="36" height="28" rx="5"/><path d="M21 28v-9a11 11 0 0 1 22 0v9M32 39v8"/>',
 hand:'<path d="M18 34V19a4 4 0 0 1 8 0v11-18a4 4 0 0 1 8 0v18-14a4 4 0 0 1 8 0v15-8a4 4 0 0 1 8 0v15c0 12-7 20-18 20-8 0-13-4-18-12l-7-9a4 4 0 0 1 7-5l4 5"/>'};
const signals=d=>{let items=verificationSignals(d);return items.length?`<div class="verification-signals" aria-label="Reported verification methods">${items.map(([k,label])=>`<span class="verification-signal" title="MDS reports: ${label}"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${signalIcons[k]}</svg>${label}</span>`).join('')}</div>`:''};
// Preserve the AND/OR structure of MDS userVerificationDetails: each inner group
// is a conjunction; outer groups are alternatives. Display only reported methods.
const uvInfo={
 faceprint_internal:['face','Face recognition'],faceprint_external:['face','Face recognition'],
 eyeprint_internal:['eye','Iris / eye recognition'],eyeprint_external:['eye','Iris / eye recognition'],
 fingerprint_internal:['fingerprint','Fingerprint'],fingerprint_external:['fingerprint','Fingerprint'],
 passcode_internal:['pin','PIN / passcode'],passcode_external:['pin','PIN / passcode'],
 presence_internal:['presence','User presence'],voiceprint_internal:['voice','Voice recognition'],
 handprint_internal:['handprint','Hand / palm recognition'],pattern_internal:['pattern','Pattern'],
 pattern_external:['pattern','Pattern'],none:['none','No verification'],location_internal:['location','Location']
};
const uvIcons={
 face:signalIcons['scan-face'],fingerprint:signalIcons.fingerprint,pin:signalIcons['lock-keyhole'],presence:'<circle cx="32" cy="32" r="9"/><path d="M32 8v9M32 47v9M8 32h9M47 32h9M15 15l6 6M43 43l6 6M15 49l6-6M43 21l6-6"/>',
 eye:'<path d="M5 32s11-17 27-17 27 17 27 17-11 17-27 17S5 32 5 32Z"/><circle cx="32" cy="32" r="9"/><circle cx="32" cy="32" r="3"/>',
 voice:'<rect x="25" y="8" width="14" height="30" rx="7"/><path d="M18 29a14 14 0 0 0 28 0M32 43v13M23 56h18"/>',
 handprint:signalIcons.hand,pattern:'<circle cx="12" cy="12" r="4"/><circle cx="50" cy="12" r="4"/><circle cx="12" cy="50" r="4"/><circle cx="50" cy="50" r="4"/><path d="M16 12h30L12 46h34"/>',
 none:'<circle cx="32" cy="32" r="23"/><path d="M16 48 48 16"/>',location:'<path d="M32 58s20-20 20-34a20 20 0 0 0-40 0c0 14 20 34 20 34Z"/><circle cx="32" cy="24" r="7"/>'
};
function verificationGroups(d){
 const raw=d.raw?.metadataStatement?.userVerificationDetails;
 if(Array.isArray(raw)&&raw.length){return raw.map(group=>Array.isArray(group)?group.map(item=>String(item?.userVerificationMethod||'').toLowerCase()).filter(Boolean):[]).filter(g=>g.length)}
 return (d.verification||[]).map(x=>[String(x).toLowerCase().replace(/\s+/g,'_').replace(/^pin_/,'passcode_')]);
}
function uvMethod(raw){let v=uvInfo[raw]||[raw.includes('eye')?'eye':raw.includes('face')?'face':raw.includes('finger')?'fingerprint':raw.includes('pin')||raw.includes('passcode')?'pin':'none',raw.replace(/_/g,' ')];return v}
function uvChip(raw){let [kind,label]=uvMethod(raw);return `<span class="uv-chip" title="Reported by FIDO metadata: ${esc(raw)}"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${uvIcons[kind]||uvIcons.none}</svg><span>${esc(label)}</span></span>`}
function verificationPanel(d){let groups=verificationGroups(d);if(!groups.length)return '<p class="uv-empty">No verification methods specified in this metadata record.</p>';return `<section class="uv-panel" aria-label="Supported verification methods"><div class="uv-heading">Reported verification methods</div><p class="uv-help">${groups.length>1?'Alternative methods (OR).':'Reported method combination.'} Methods shown reflect the authenticator metadata, not necessarily what every device configuration enables.</p><div class="uv-options">${groups.map((g,i)=>`<div class="uv-option">${i?'<span class="uv-operator">OR</span>':''}<div class="uv-combination"><div class="uv-group-label">${g.length>1?'All methods in this combination (AND)':'Single reported method'}</div><div class="uv-group">${g.map(m=>uvChip(m)).join('')}</div></div></div>`).join('')}</div></section>`}
const pretty=v=>Array.isArray(v)?v.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(', '):String(v??'');

// Evidence-based, model-scoped manufacturer claims, kept separate from FIDO MDS.
// CC EAL6+ describes the NXP secure-element platform, NOT the whole authenticator.
// Never match other Crescendo generations or derive certification from vendor alone.
function manufacturerAssurance(d){
 // Match only explicitly documented Crescendo model families, not all HID products.
 // Manufacturer naming can differ between cached and resynchronized MDS records.
 const name=String(d.name||d.description||'').trim();
 const vendor=String(d.vendor||'').trim();
 if(!/^(HID(?: Global)?|HIDGlobal)$/i.test(vendor) && !/^HID\s+Crescendo\s+/i.test(name))return null;
 const model=name.replace(/^HID\s+/i,'').replace(/\s+/g,' ');
 const evidence={cc:'EAL6+',scope:'NXP JCOP 4.5 P71D600 secure-element platform (not full authenticator)',level:'platform',sourceType:'manufacturer datasheet'};
 if(/^Crescendo\s+4000(?:\s|$)/i.test(model))return {...evidence,fips:'L2',fipsScope:'Crescendo 4000 dual-interface configuration only (base part 4043)',fipsDetail:'Manufacturer datasheet reports FIPS 140-3 Level 2 validated for the dual-interface card. Not established for contactless-only variants or every AAGUID.',source:'HID Crescendo 4000 datasheet (2026), p. 2',url:'https://www.hidglobal.com/documents/hid-crescendo-cards-datasheet'};
 if(/^Crescendo\s+Key\s+V3(?:\s|$)/i.test(model))return {...evidence,fips:'L2',fipsScope:'Crescendo Key v3 product-level claim; secure element separately reports Level 3',fipsDetail:'HID Applets v4.0 on NXP JCOP 4.5 P71D600: FIPS 140-3 Level 2 (NIST CMVP #5390). Underlying JCOP 4.5 platform: separate Level 3 (#4679). Confirm the deployed module and configuration.',source:'HID Crescendo Key v3 datasheet (2026), p. 2; NIST CMVP #5390',url:'https://www.hidglobal.com/documents/hid-crescendo-key-v3-datasheet',cmvp:'https://csrc.nist.gov/projects/cryptographic-module-validation-program/certificate/5390'};
 return null;
}
function displayedFips(d){const m=manufacturerAssurance(d);return d.fips||(m?.fips ? ('FIPS 140-3 '+m.fips+(m.fipsScope.includes('dual-interface')?' · dual-interface':' · Key v3')):'Not established')}
function assuranceTile(label,value,kind,detail){return `<div class="assurance-tile ${kind}" title="${esc(detail)}"><span class="assurance-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${label==='FIDO'?'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m8 12 3 3 5-6"/>':label==='FIPS 140'?'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 14l2 2 5-5"/>':'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>'}</svg></span><span class="assurance-label">${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></div>`}
function assurancePanel(d){
 const fido=d.fidoLevel||'Not reported',manufacturer=manufacturerAssurance(d),fips=d.fips|| (manufacturer?.fips ? (manufacturer.fips+' · '+(manufacturer.fipsScope.includes('dual-interface')?'dual-interface':'Key v3')) : 'Not established');
 const cc=manufacturer?.cc||d.ccCertification||null;
 const ccDetail=manufacturer?'Secure element only · manufacturer datasheet':cc?'Certificate and evaluated configuration require verification':'Not established by FIDO MDS';
 const evidence=manufacturer?`<div class="assurance-evidence"><strong>Manufacturer assurance evidence</strong> · ${esc(manufacturer.scope)}. Source: ${esc(manufacturer.source)}. <a href="${esc(manufacturer.url)}" target="_blank" rel="noopener noreferrer">Manufacturer datasheet ↗</a><span>CC EAL6+ applies to the secure-element platform, not the complete authenticator.</span>${manufacturer.fips?`<span><strong>FIPS 140-3 ${esc(manufacturer.fips)}</strong> · ${esc(manufacturer.fipsScope)}. ${esc(manufacturer.fipsDetail)} ${manufacturer.cmvp?`<a href="${esc(manufacturer.cmvp)}" target="_blank" rel="noopener noreferrer">NIST CMVP #5390 ↗</a>`:''} Verify the exact authenticator model, certification status and supported configuration.</span>`:''}</div>`:'';
 return `<section class="assurance-panel" aria-label="Certification summary"><div class="assurance-heading"><h3>Certification snapshot</h3></div><div class="assurance-grid">${assuranceTile('FIDO',fido,d.fidoLevel?'fido':'unknown','MDS-reported certification level')}${assuranceTile('FIPS 140',fips,(d.fips||manufacturer?.fips)?'reported':'unknown',manufacturer?.fips?'Manufacturer-reported; see evidence below':(d.fips?'Reported; verify NIST CMVP certificate and module scope':'Not established by FIDO MDS'))}${assuranceTile('Common Criteria',cc||'Not established',cc?'reported':'unknown',ccDetail)}</div>${evidence}<p class="assurance-disclaimer">FIDO, FIPS and Common Criteria have different certification scopes. A secure-element CC rating does not certify the complete authenticator. Check current certificates, exact model and evaluated configuration against current certification records.</p></section>`;
}


function progress(p,msg){$('progress-bar').style.width=p+'%';$('progress-label').textContent=p+'%';$('load-message').textContent=msg}
function sourceDisclosure(source){return source.details.map(([label,value])=>`<span><strong>${esc(label)}:</strong> ${esc(value)}</span>`).join('')}
function sourceMarkup(source){
 const disclosure=sourceDisclosure(source);
 const status=source.verified?`<details class="source-verification"><summary aria-label="Signature verified; show verification details"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2 20 5v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3Z"/><path d="m8 12 2.5 2.5L16 9"/></svg><span>Signature verified</span></summary><div class="source-disclosure">${disclosure}</div></details>`:'';
 return `<span class="source-meta-item"><span>Catalog refreshed</span><strong>${esc(source.refreshDate)}</strong></span>${status}<span class="source-meta-item"><span>Updated monthly</span></span>`;
}
async function bindCatalogVerification(data,bytes,response,path){
 let proof={catalogSha256:response.headers?.get('X-MDS-Catalog-SHA256'),
  validatedAt:response.headers?.get('X-MDS-Verified-At'),
  catalogRefreshedAt:response.headers?.get('X-MDS-Catalog-Refreshed-At')};
 // A static host cannot supply the private preview's custom headers.
 if(!proof.catalogSha256&&data.signatureValidation==='verified_at_ingestion'&&path==='/fido-mds-explorer/data/catalog.json'){
  try{
   const manifest=await fetch('/fido-mds-explorer/data/catalog-verification.json',{cache:'no-store'});
   if(manifest.ok)proof=await manifest.json();
  }catch{/* Missing evidence leaves the catalog unverified. */}
 }
 if(!/^[a-f0-9]{64}$/.test(proof?.catalogSha256||'')||!globalThis.crypto?.subtle)return false;
 const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==proof.catalogSha256)return false;
 if(typeof proof.validatedAt!=='string'||typeof proof.catalogRefreshedAt!=='string'||
    Number.isNaN(Date.parse(proof.validatedAt))||Number.isNaN(Date.parse(proof.catalogRefreshedAt)))return false;
 data.verificationTimestamp=proof.validatedAt;
 data.catalogRefreshedAt=proof.catalogRefreshedAt;
 return true;
}
async function load(path='/fido-mds-explorer/data/catalog.json'){progress(12,'Loading catalog…');let r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Catalog unavailable ('+r.status+')');progress(46,'Parsing authenticator metadata…');const bytes=await r.arrayBuffer();let data=JSON.parse(new TextDecoder().decode(bytes));const catalogDigestMatches=await bindCatalogVerification(data,bytes,r,path);if(!Array.isArray(data.entries))throw Error('Invalid catalog format');state.all=data.entries.map(d=>{const n=String(d.name||'').toLowerCase();if(n==='idmelon key'||n==='idmelon authenticator'){return {...d,vendor:'IDmelon',productPage:n==='idmelon key'?'https://idmelon.com/products/fido-security-key':'https://idmelon.com/products/idmelonauth'}}return d});state.source=data.source||'sample';const source=catalogSource(data,catalogDigestMatches);state.ingestionVerified=source.verified;$('source-label').textContent=source.label;$('source-serial').textContent=data.blobSerial?'BLOB '+data.blobSerial:'';$('source-dot').textContent=source.freshness==='current'&&source.verified?'●':'⚠';$('source-dot').style.color=source.freshness==='current'&&source.verified?'#48ef9a':'#e5b954';const freshnessText=source.freshness==='current'?'Freshness current':source.freshness==='stale'?'Freshness stale':'Freshness unavailable';$('source-dot').title=freshnessText+' · '+source.verification;$('source-dot').setAttribute('aria-label',freshnessText+' · '+source.verification+'; show provenance');$('source-status-details').innerHTML=sourceDisclosure(source);$('source-freshness').textContent=freshnessText;$('source-freshness').setAttribute('aria-label',freshnessText);$('source-freshness').className='source-freshness '+source.freshness;$('sync-time').innerHTML=sourceMarkup(source);$('sync-time').title=source.title;progress(76,'Preparing cards and filters…');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const params=new URLSearchParams(location.search);workspaceReady=false;renderAlgorithmOptions();restoreWorkspace(readWorkspace());
 // Deep-link filters are optional and can always be changed in the UI.
 const requestedType=(params.get('type')||params.get('category')||'').trim().toLowerCase();
 const typeAliases={'security-key':'Security key','security key':'Security key','security-keys':'Security key','smart-card':'Smart card','smart card':'Smart card','smart-cards':'Smart card','platform':'Platform','other':'Other','all':'all'};
 if(Object.prototype.hasOwnProperty.call(typeAliases,requestedType)){
   state.type=typeAliases[requestedType];
   document.querySelectorAll('[data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===state.type));
   if(state.type==='Security key')$('sort').value='featured';
 }
 const requestedVendor=(params.get('vendor')||'').trim();
 if(requestedVendor && requestedVendor.length<=80) $('search').value=requestedVendor;
 const requestedAaguid=(params.get('aaguid')||'').trim().toLowerCase();const matches=state.all.filter(d=>safeAaguid(d)===requestedAaguid);const match=matches.length===1?matches[0]:null;
 if(match){clearFilters();$('search').value=requestedAaguid;state.selected=match.id}else if(params.get('shuffle')==='true'){clearFilters();state.selected=state.all[Math.floor(Math.random()*state.all.length)]?.id||null}else if(requestedAaguid){$('workspace-status').textContent='Requested AAGUID is unavailable or ambiguous in this snapshot.'}
 state.selected=state.selected||state.all.find(d=>/^HID Crescendo 4000$/i.test(d.name))?.id||state.all[0]?.id||null;
 document.querySelectorAll('[data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===state.type));setExplorerView(initialExplorerView(params));workspaceReady=true;progress(96,'Rendering explorer…');apply();renderSelectionUI();setTimeout(()=>{$('loading').hidden=true;$('loading').style.display='none'},240)}
function updateFilterCounts(){
 const q=$('search').value.trim().toLowerCase(),lev=$('level').value,fips=$('fips').value;
 const searchPool=state.all.filter(d=>matchesSearch(d,q));
 const typePool=searchPool.filter(d=>state.type==='all'||d.type===state.type);
 const base=typePool.filter(matchesAlgorithms);
 const levels=base.filter(d=>matchesFips(d,fips));
 const fipsPool=base.filter(d=>matchesLevel(d,lev));
 for(const option of $('level').options){const count=levels.filter(d=>matchesLevel(d,option.value)).length;option.dataset.label||=option.textContent.replace(/ \(\d+\)$/,'');option.textContent=option.dataset.label+' ('+count+')';}
 for(const option of $('fips').options){const count=fipsPool.filter(d=>matchesFips(d,option.value)).length;option.dataset.label||=option.textContent.replace(/ \(\d+\)$/,'');option.textContent=option.dataset.label+' ('+count+')';}
 for(const b of document.querySelectorAll('[data-type]')){
  const count=searchPool.filter(d=>(b.dataset.type==='all'||d.type===b.dataset.type)&&matchesLevel(d,lev)&&matchesFips(d,fips)&&matchesAlgorithms(d)).length;
  let counter=b.querySelector('.filter-count');if(!counter){counter=document.createElement('span');counter.className='filter-count';b.append(counter)}counter.textContent=' ('+count.toLocaleString()+')';
 }
 const counts=algorithmCounts(typePool.filter(d=>matchesLevel(d,lev)&&matchesFips(d,fips)));
 $('algorithm-summary-label').textContent=state.algorithms.length?`Algorithms: ${state.algorithms.length} · Match any`:'Algorithms: Any';
 $('algorithm-selected-count').textContent=state.algorithms.length?`${state.algorithms.length} selected · Match any`:'';
 renderAlgorithmChips();
 for(const input of document.querySelectorAll('#algorithm-options input'))input.checked=state.algorithms.includes(input.value);
 for(const counter of document.querySelectorAll('[data-algorithm-count]'))counter.textContent=' ('+counts.get(counter.dataset.algorithmCount)+')';
}
function apply(){const q=$('search').value.trim().toLowerCase(),lev=$('level').value,fips=$('fips').value;
 let list=state.all.filter(d=>(state.type==='all'||d.type===state.type)&&matchesSearch(d,q)&&matchesLevel(d,lev)&&matchesFips(d,fips)&&matchesAlgorithms(d));
 let sort=$('sort').value;list.sort((a,b)=>sort==='featured'?a.name.localeCompare(b.name):sort==='recent'?(b.updated||'').localeCompare(a.updated||''):sort==='oldest'?(a.updated||'').localeCompare(b.updated||''):sort==='vendor'?a.vendor.localeCompare(b.vendor):sort==='level'?(b.fidoLevel||'').localeCompare(a.fidoLevel||''):a.name.localeCompare(b.name));
 state.filtered=list;state.page=Math.min(state.page,Math.max(0,Math.ceil(list.length/pageSize)-1));if(!list.some(d=>d.id===state.selected))state.selected=list[0]?.id||null;
 updateFilterCounts();$('footer-count').textContent=list.length.toLocaleString()+' matching authenticators';$('result-count').textContent=list.length.toLocaleString()+' results';
 const counter=$('matching-count');if(counter)counter.textContent=list.length.toLocaleString()+' of '+state.all.length.toLocaleString()+' authenticators';
 const notice=$('filter-empty');if(notice){notice.hidden=list.length!==0;if(!list.length){notice.textContent=fips==='reported'?'No FIPS 140 certifications are established by this FIDO MDS catalog. FIPS validation must be checked separately against NIST CMVP.':lev==='L3'?'No exact FIDO L3 entries in this catalog. Try L3+ (a distinct reported level).':'No authenticators match these filters. Change or clear one or more filters.';}}
 renderDeck();renderRows();renderDetail();saveWorkspace();}

function select(id){const region=recordRegion(document.activeElement);if(id!==state.selected)trackMds('authenticator.opened');state.selected=id;renderDeck();renderRows();renderDetail();saveWorkspace();if(region)focusRecord(region)}
// Hybrid list keyboard navigation follows the filtered order and keeps pagination in sync.
function revealInPane(item,pane){if(!item||!pane)return;const a=item.getBoundingClientRect(),b=pane.getBoundingClientRect();if(pane.scrollHeight>pane.clientHeight){if(a.top<b.top)pane.scrollTop+=a.top-b.top;else if(a.bottom>b.bottom)pane.scrollTop+=a.bottom-b.bottom;}}
function hybridJump(index){const items=state.filtered;if(!items.length)return;const i=Math.max(0,Math.min(items.length-1,index));state.page=Math.floor(i/pageSize);select(items[i].id);const row=$('rows').querySelector('tr.active');if(row)revealInPane(row,$('rows').closest('.table-scroll'));}
function hybridStep(delta){const i=state.filtered.findIndex(d=>d.id===state.selected);hybridJump((i<0?0:i)+delta)}
function hybridPage(delta){const total=Math.ceil(state.filtered.length/pageSize);if(!total)return;const target=Math.max(0,Math.min(total-1,state.page+delta));if(target===state.page)return;hybridJump(target*pageSize)}
function move(n){const i=state.filtered.findIndex(d=>d.id===state.selected);if(!state.filtered.length)return;select(state.filtered[(i+n+state.filtered.length)%state.filtered.length].id)}
function renderDeck(){
 let list=state.filtered,idx=list.findIndex(d=>d.id===state.selected),deck=$('deck');
 $('position').textContent=list.length?(idx+1)+' / '+list.length.toLocaleString()+' · '+list[idx].name:'No matching authenticators';
 const visible=new Set();if(idx<0){deck.replaceChildren();return}
 for(let off=-3;off<=3;off++){
  let j=idx+off;if(j<0||j>=list.length)continue;
  let d=list[j],key=d.id;visible.add(key);
  let b=Array.from(deck.children).find(n=>n.dataset.id===key);
  if(!b){b=document.createElement('button');b.className='device-card';b.dataset.id=key;b.setAttribute('aria-label','Select '+d.name);if(productLink(d))b.title='Select authenticator. Official HID product information available in the details panel.';b.innerHTML=`<div class="vendor">${logo(d)||'<span class="vendor-unknown">Vendor not identified</span>'}</div><div class="device-art" aria-hidden="true">${visual(d)}</div><span class="selection-card-mark" aria-hidden="true">✓</span><h3 title="${esc(d.fullName||d.name)}">${esc(d.name)}</h3><div class="type">${esc(d.type)}</div>${signals(d)}<div class="badges"><span class="badge fido">${esc(d.fidoLevel||'FIDO level unknown')}</span></div>`;b.onclick=e=>{if(e.shiftKey){e.preventDefault();if(e.detail<=1)toggleSelection(d);return}if(isCompactMobile()&&state.selected===key)openMobileDetails();else {select(key);focusRecord('card')}};b.ondblclick=e=>{if(!e.shiftKey&&performance.now()>=suppressClickUntil&&!isCompactMobile()){e.preventDefault();openRecordJson(d,'card')}};deck.append(b)}
  b.classList.toggle('in-selection',!!safeAaguid(d)&&entraSelection.has(safeAaguid(d)));b.classList.toggle('center',off===0);b.tabIndex=off===0?0:-1;b.style.zIndex=String(10-Math.abs(off));b.style.opacity=String(Math.max(.3,1-Math.abs(off)*.18));b.style.pointerEvents='auto';
  const target=`translateX(calc(-50% + ${off*77}%)) rotateY(${-off*16}deg) scale(${1-Math.abs(off)*.12})`;if(!b.dataset.positioned){b.style.transform=`translateX(calc(-50% + ${(off+(off<0?-1:1))*77}%)) rotateY(${-off*18}deg) scale(.72)`;b.style.opacity='0';requestAnimationFrame(()=>requestAnimationFrame(()=>{b.style.transform=target;b.style.opacity=String(Math.max(.3,1-Math.abs(off)*.18))}));b.dataset.positioned='1'}else b.style.transform=target;
 }
 // Existing cards animate to their new positions; departing cards fade out before removal.
 Array.from(deck.children).filter(b=>!visible.has(b.dataset.id)).forEach(b=>{b.style.opacity='0';b.style.pointerEvents='none';b.tabIndex=-1;b.style.transform+=' scale(.8)';setTimeout(()=>{if(!visible.has(b.dataset.id))b.remove()},450)});
}
function openRecordJson(d,regionHint=null){if(!d||document.querySelector("dialog[open]"))return;const origin=document.activeElement;const region=regionHint||recordRegion(origin);if(d.id!==state.selected)select(d.id);openJsonExplorer(d.raw||d,region?{region,id:d.id}:null)}
function renderRows(){let list=state.filtered.slice(state.page*pageSize,(state.page+1)*pageSize);$('rows').innerHTML=list.map(d=>`<tr tabindex="${d.id===state.selected?0:-1}" data-id="${esc(d.id)}" class="${d.id===state.selected?'active':''} ${safeAaguid(d)&&entraSelection.has(safeAaguid(d))?'in-selection':''}"><td><strong>${esc(d.name)}</strong>${safeAaguid(d)&&entraSelection.has(safeAaguid(d))?' <span class="row-selection-mark" aria-label="In selection">✓</span>':''}<br><small>${esc(d.vendor)}</small></td><td>${esc(d.type)}</td><td>${esc(d.fidoLevel||'Unknown')}</td><td>${esc(displayedFips(d))}</td><td>${date(d.updated)}</td></tr>`).join('');$('rows').querySelectorAll('tr').forEach(r=>{r.onclick=e=>{const d=state.all.find(x=>x.id===r.dataset.id);if(e.shiftKey){if(e.detail<=1)toggleSelection(d);return}if(d.id!==state.selected)trackMds('authenticator.opened');state.selected=d.id;renderDeck();renderDetail();$('rows').querySelectorAll('tr').forEach(x=>{x.classList.toggle('active',x===r);x.tabIndex=x===r?0:-1});saveWorkspace();focusRecord('row')};r.ondblclick=e=>{if(!e.shiftKey)openRecordJson(state.all.find(x=>x.id===r.dataset.id),'row')}});$('page-label').textContent=`Page ${state.page+1} of ${Math.max(1,Math.ceil(state.filtered.length/pageSize))}`;$('page-prev').disabled=state.page===0;$('page-next').disabled=(state.page+1)*pageSize>=state.filtered.length}
function row(k,v){return `<dl class="kv"><dt>${esc(k)}</dt><dd>${esc(v??'Not provided')}</dd></dl>`}
function algorithmRow(d){return `<section class="algorithm-capability-card"><h3>Reported authentication algorithms</h3><p>${esc(algorithmDescription(d))}</p></section>`}
// Prefer explicit CTAP transports; use MDS attachment hints only when absent.
function reportsCardNfc(d){
 if(d.type!=='Smart card')return false;
 const m=d.raw?.metadataStatement;
 const t=m?.authenticatorGetInfo?.transports;
 const h=m?.attachmentHint;
 return Array.isArray(t)&&t.length?t.includes('nfc'):Array.isArray(h)&&h.includes('nfc');
}
function deploymentNote(d){return reportsCardNfc(d)?`<details class="deployment-note"><summary><svg class="deployment-nfc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 9a4 4 0 0 1 0 6M9 6a8 8 0 0 1 0 12M13 3a12 12 0 0 1 0 18"/><circle cx="2" cy="12" r=".7"/></svg><span>Using contactless cards<small>NFC reader requirements</small></span><svg class="deployment-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><p>If your computer does not have compatible built-in NFC support, an external FIDO2-compatible contactless reader may be required.</p><p>Check reader, card, operating system and browser compatibility before deployment.</p><p>Reader example: <a href="https://www.hidglobal.com/products/omnikey-se-plug" target="_blank" rel="noopener noreferrer">HID OMNIKEY SE Plug ↗</a></p></details>`:''}

function renderDetail(){let d=state.all.find(d=>d.id===state.selected);if(!d){$('detail-content').innerHTML='<p>No authenticator selected.</p>';return}let tabs=['Overview','Capabilities','Certification','Metadata'];let content=state.tab==='Overview'?`<div class="detail-section"><h3>What it is</h3><p>${esc(d.description||'Metadata record for this authenticator. Further product information is not provided.')}</p></div><div class="detail-section"><h3>At a glance</h3>${row('Device type',d.type)}${row('Transports',(d.transports||[]).join(', ')||'Not provided')}${row('FIDO level',d.fidoLevel||'Not established')}${row('FIPS',displayedFips(d))}${row('Status',d.status||'Not reported')}</div>${deploymentNote(d)}${assurancePanel(d)}${verificationPanel(d)}`:state.tab==='Capabilities'?`<div class="detail-section"><h3>Authenticator capabilities</h3>${row('Protocols',(d.protocols||[]).join(', ')||'Not provided')}${row('Transports',(d.transports||[]).join(', ')||'Not provided')}${verificationPanel(d)}${algorithmRow(d)}${row('Key protection',pretty(d.keyProtection||[])||'Not provided')}${row('Attachment',d.type)}</div>`:state.tab==='Certification'?`<div class="detail-section"><h3>Certification and assurance</h3>${row('FIDO level',d.fidoLevel||'Not established')}${row('FIPS',displayedFips(d))}${row('MDS status',d.status||'Not reported')}${assurancePanel(d)}</div>`:`<div class="detail-section"><h3>Metadata identifiers</h3>${row('AAGUID',d.aaguid||'Not provided')}${row('Last status date',date(d.updated))}${row('Source',state.source==='sample'?'Illustrative sample':state.ingestionVerified?'FIDO MDS · signature and signer chain verified at ingestion':'FIDO MDS cached reference (signature validation pending)')}${row('BLOB serial',d.blobSerial||'Not provided')}${d.annotationProvenance?row('Presentation annotations',d.annotationProvenance.source):''}</div>`;
$('detail-content').className='';$('detail-content').innerHTML=`<div class="detail-head"><h2>${esc(d.name)}</h2><div class="detail-identity"><div class="detail-manufacturer">${logo(d)||`<span class="vendor-unknown">${esc(d.vendor)}</span>`}</div><div class="detail-device-type">${esc(d.type)} authenticator</div></div>${productLink(d)?`<a class="product-page-link overview-product-link" href="${esc(productLink(d))}" target="_blank" rel="noopener noreferrer">Official product page ↗</a>`:''}</div><div class="hero-art" aria-hidden="true">${visual(d)}</div><div class="tabs">${tabs.map(t=>`<button data-tab="${t}" class="${state.tab===t?'active':''}">${t}</button>`).join('')}</div>${content}<div class="detail-actions"><button id="selection-toggle" title="Add or remove this authenticator from your current selection">${safeAaguid(d)&&entraSelection.has(safeAaguid(d))?'✓ In your selection':'+ Add to selection'}</button></div><details class="developer-actions" ${hoodOpen?'open':''}><summary>Under the hood</summary><div class="detail-actions"><button class="primary" id="view-raw">JSON Explorer</button><button id="copy-aaguid" ${safeAaguid(d)?'':'disabled'}>Copy AAGUID</button><button id="copy-link" ${safeAaguid(d)&&state.all.filter(x=>safeAaguid(x)===safeAaguid(d)).length===1?'':'disabled'}>↗ Copy authenticator link</button></div></details><p class="note">${state.source==='sample'?'Illustrative entries: no certification claims are verified.':state.ingestionVerified?'BLOB signature, signer chain and revocation checked at ingestion. The browser does not independently verify the BLOB or attestation chains. Do not use this viewer for authentication trust decisions.':'Metadata provided for exploration. Cryptographic signature and certificate-chain validation have not been completed; do not use this viewer for authentication trust decisions.'}</p>`;$('detail-content').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;renderDetail();saveWorkspace()});$('copy-aaguid').onclick=()=>copy(d.aaguid||'');const hood=$('detail-content').querySelector('.developer-actions');hood.addEventListener('toggle',()=>{if(hood.isConnected){hoodOpen=hood.open;saveWorkspace()}});$('copy-link').onclick=()=>{const u=new URL('/fido-mds-explorer/',location.origin);u.searchParams.set('aaguid',safeAaguid(d));copy(u.href)};$('selection-toggle').onclick=()=>toggleSelection(d);$('view-raw').onclick=()=>{openJsonExplorer(d.raw||d)}}
async function copy(s,label='Copied'){const status=$('raw-dialog').open?$('json-copy-status'):$('workspace-status');try{await navigator.clipboard.writeText(s);status.textContent=label}catch{status.textContent='Clipboard unavailable. Select text and copy manually.'}}
async function resync(){if(!confirm('Resync metadata from the FIDO service? Downloading and processing the full catalog may take time. The FIDO service may rate-limit downloads to once per hour. This prototype does not cryptographically verify the BLOB.'))return;$('loading').style.display='grid';progress(5,'Requesting FIDO MDS…');$('detail-content').className='skeleton';$('detail-content').innerHTML='<div class="shimmer sk-title"></div><div class="shimmer sk-image"></div><div class="shimmer sk-line"></div><div class="shimmer sk-line"></div>';try{let r=await fetch('/api/resync',{method:'POST'});let d=await r.json();if(!r.ok)throw Error(d.error||'Resync failed');progress(55,'Preparing new catalog…');await load('/fido-mds-explorer/data/catalog.json')}catch(e){$('loading').style.display='none';alert(e.message);renderDetail()}}
function initialExplorerView(params){const explicit=params.get('view');if(['focus','hybrid'].includes(explicit))return explicit;try{const saved=localStorage.getItem('mds-view-preference');if(['focus','hybrid'].includes(saved))return saved}catch{}return window.matchMedia('(min-width:820px) and (min-height:600px)').matches?'hybrid':'focus'}
function setExplorerView(view){state.view=view;document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});$('stream').hidden=view!=='hybrid';$('stage').dataset.view=view;}
const compactMedia=window.matchMedia('(max-width:700px)');
function isCompactMobile(){return compactMedia.matches}
function openMobileDetails(){if(!isCompactMobile())return;document.body.classList.add('mobile-detail-visible');$('mobile-detail-close').focus({preventScroll:true})}
function closeMobileDetails(){document.body.classList.remove('mobile-detail-visible');$('mobile-detail-open').focus({preventScroll:true})}
$('mobile-detail-open').onclick=openMobileDetails;
$('mobile-detail-close').onclick=closeMobileDetails;
compactMedia.addEventListener('change',()=>{if(!isCompactMobile())document.body.classList.remove('mobile-detail-visible')});
$('algorithm-options').addEventListener('change',e=>{
 const id=e.target.value;
 if(!availableAlgorithms().includes(id))return;
 state.algorithms=e.target.checked?[...new Set([...state.algorithms,id])]:state.algorithms.filter(value=>value!==id);
 state.page=0;apply();
});
$('algorithm-done').onclick=()=>{$('algorithm-filter').open=false;$('algorithm-summary').focus()};
const syncAlgorithmDisclosure=()=>{const open=$('algorithm-filter').open;$('algorithm-summary-state').textContent=open?'Collapse':'Expand';$('algorithm-summary').setAttribute('aria-expanded',String(open))};
$('algorithm-filter').addEventListener('toggle',syncAlgorithmDisclosure);
$('algorithm-summary').addEventListener('click',()=>setTimeout(syncAlgorithmDisclosure,0));
document.addEventListener('click',e=>{const filter=$('algorithm-filter');if(filter.open&&!filter.contains(e.target)){filter.open=false}});
document.addEventListener('click',e=>{const remove=e.target.closest('[data-remove-algorithm]');if(remove){state.algorithms=state.algorithms.filter(id=>id!==remove.dataset.removeAlgorithm);state.page=0;apply();return}if(e.target.closest('[data-clear-algorithms]')){state.algorithms=[];state.page=0;apply()}});
document.addEventListener('keydown',e=>{const filter=$('algorithm-filter');if(e.key==='Escape'&&filter.open&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopPropagation();filter.open=false;$('algorithm-summary').focus()}});
$('algorithm-filter').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('algorithm-filter').open){
  e.preventDefault();e.stopPropagation();$('algorithm-filter').open=false;$('algorithm-summary').focus();
  return;
 }
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 const key=e.key.toLowerCase();
 if(!['h','j','k','l'].includes(key))return;
 const card=e.target.closest('.algorithm-family');
 if(!card)return;
 let target;
 if(key==='h'||key==='l'){
  const cards=[...document.querySelectorAll('.algorithm-family')],index=cards.indexOf(card),next=cards[index+(key==='h'?-1:1)];
  target=next?.querySelector('input[type="checkbox"]');
 }else{
  const options=[...card.querySelectorAll('input[type="checkbox"]')],index=options.indexOf(document.activeElement),nextIndex=Math.max(0,Math.min(options.length-1,(index<0?(key==='j'?-1:options.length):index)+(key==='j'?1:-1)));
  target=options[nextIndex];
 }
 if(target){e.preventDefault();target.focus()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&document.body.classList.contains('mobile-detail-visible')){e.preventDefault();closeMobileDetails()}});
$('search').addEventListener('input' ,()=>{state.page=0;apply();clearTimeout(searchTimer);if($('search').value.trim())searchTimer=setTimeout(()=>trackMds(state.filtered.length?'search.completed':'search.no_results'),700)});$('sort').onchange=apply;$('level').onchange=()=>{apply();trackMds('certification.filtered')};$('fips').onchange=apply;document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{trackMds('platform.filtered');state.type=b.dataset.type;document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active',x===b));state.page=0;apply()});document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{setExplorerView(b.dataset.view);try{localStorage.setItem('mds-view-preference',state.view)}catch{}renderDeck()});$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('shuffle').onclick=()=>{if(state.filtered.length)trackMds('shuffle.used');if(state.filtered.length)select(state.filtered[Math.floor(Math.random()*state.filtered.length)].id)};$('page-prev').onclick=()=>{state.page--;renderRows()};$('page-next').onclick=()=>{state.page++;renderRows()};$('resync').onclick=resync;$('import-blob').onclick=()=>$('blob-file').click();
// Static deployments (including GitHub Pages) have no writable Python API.
// Keep the local server workflows intact, but don't expose broken actions publicly.
const isStaticDeployment = true; // Zola/GitHub Pages distribution has no write API
if(isStaticDeployment){
  for(const id of ['resync','import-blob']){
    const button=$(id);button.disabled=true;
    button.setAttribute('aria-disabled','true');
    button.title='Available in the local Python-server edition. Public static hosting uses the bundled MDS catalog; updates require publishing a refreshed catalog.';
  }
  const syncNote=document.createElement('a');
  syncNote.className='static-cache-note';
  syncNote.href='https://fidoalliance.org/metadata/';
  syncNote.target='_blank';
  syncNote.rel='noopener noreferrer';
  syncNote.textContent='About the data ↗';
  $('sync-time').insertAdjacentElement('afterend',syncNote);
}
$('blob-file').onchange=importBlob;$('close-raw').onclick=()=>$('raw-dialog').close();$('copy-raw').onclick=()=>copy(JSON.stringify(jsonData,null,2));let hybridPendingG=false;
// Commit live search without trapping Vim navigation in the input.
$('search').addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 if(e.key!=='Enter'&&e.key!=='Escape')return;
 e.preventDefault();e.stopPropagation();hybridPendingG=false;
 if(e.key==='Enter'){
  if(!state.filtered.length)return;
  hybridJump(0);
 }
 const card=Array.from($('deck').children).find(b=>b.dataset.id===state.selected);
 (card||$('deck')).focus({preventScroll:true});
});
function explorerKeyboardBlocked(e){return e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.isComposing||e.target.closest?.('#algorithm-filter,input,select,textarea,[contenteditable]:not([contenteditable=false]),dialog')||document.querySelector('dialog[open]')||$('selection-drawer')?.classList.contains('open')}
function recordRegion(el){return el?.closest?.('#deck')?'card':el?.closest?.('#rows tr')?'row':null}
function focusRecord(region){
 if(region==='row'&&state.view==='hybrid'&&!$('rows').querySelector('tr.active')){const i=state.filtered.findIndex(d=>d.id===state.selected);if(i>=0){state.page=Math.floor(i/pageSize);renderRows()}}
 const el=region==='row'?$('rows').querySelector('tr.active'):$('deck').querySelector('.center');
 if(el){el.focus({preventScroll:true});if(region==='row')revealInPane(el,$('rows').closest('.table-scroll'));}
 return !!el&&document.activeElement===el;
}
function focusDetails(){const target=isCompactMobile()?$('mobile-detail-open'):$('detail-content').querySelector('a,button:not([disabled])');if(target&&target.getClientRects().length){target.focus();return true}return false}
document.addEventListener('keydown',e=>{
 if(explorerKeyboardBlocked(e))return;
 const card=e.target.closest('#deck'),row=e.target.closest('#rows tr');
 const region=card?'card':row?'row':null;
 if(region&&((region==='card'&&e.key==='S')||(region==='row'&&e.key===' '&&!e.shiftKey))){e.preventDefault();hybridPendingG=false;if(e.repeat)return;const d=state.filtered.find(d=>d.id===(e.target.closest('[data-id]')?.dataset.id||state.selected));if(!d)return;const changed=toggleSelection(d);if(changed&&region==='row'){const i=state.filtered.findIndex(x=>x.id===d.id);hybridJump(i+1)}if(!document.querySelector('dialog[open]'))focusRecord(region);return}
 if(e.key==='Tab'&&region&&!e.shiftKey){
  if(region==='card'&&state.view==='hybrid'&&!$('stream').hidden&&state.filtered.length){const i=state.filtered.findIndex(d=>d.id===state.selected);if(i>=0){if(! $('rows').querySelector('tr.active'))hybridJump(i);if(focusRecord('row'))e.preventDefault()}return}
  if(focusDetails())e.preventDefault();return;
 }
 if(e.key==='Tab'&&e.shiftKey&&row){if(focusRecord('card'))e.preventDefault();return}
 if(e.key==='Tab'&&e.shiftKey&&(e.target===$('mobile-detail-open')||e.target===$('detail-content').querySelector('a,button:not([disabled])'))){if(state.view==='hybrid'&&state.filtered.length){const i=state.filtered.findIndex(d=>d.id===state.selected);if(i>=0&&!$('rows').querySelector('tr.active'))hybridJump(i);if(focusRecord('row'))e.preventDefault()}else if(focusRecord('card'))e.preventDefault();return}
 if(e.key==='Enter'&&region&&!e.shiftKey){const d=state.filtered.find(d=>d.id===(e.target.closest('[data-id]')?.dataset.id||state.selected));if(d){e.preventDefault();openRecordJson(d,region)}return}
 if(!e.shiftKey&&['b','c'].includes(e.key)&&!document.querySelector('.ec-app-menu[open],.mds-menu[open]')){
  if(!state.filtered.length||(e.key==='b'&&(state.view!=='hybrid'||$('stream').hidden)))return;
  const i=state.filtered.findIndex(d=>d.id===state.selected);if(i<0)return;
  const region=e.key==='b'?'row':'card';
  if(region==='row'&&!$('rows').querySelector('tr.active'))hybridJump(i);
  if(focusRecord(region)){e.preventDefault();hybridPendingG=false;document.activeElement.scrollIntoView({block:'nearest',inline:'nearest'});}return;
 }
 if(e.key==='s'){e.preventDefault();hybridPendingG=false;$('search').focus();return}
 if(region==='card'&&['h','l','j','k','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();hybridPendingG=false;move(['h','k','ArrowLeft'].includes(e.key)?-1:1);focusRecord('card');return}
 if(state.view==='hybrid'&&['j','k','g','G','h','l'].includes(e.key)){
   e.preventDefault();
   if(e.key==='j')hybridStep(1);
   else if(e.key==='k')hybridStep(-1);
   else if(e.key==='G')hybridJump(state.filtered.length-1);
   else if(e.key==='g'&&hybridPendingG)hybridJump(0);
   else if(e.key==='h')hybridPage(-1);
   else if(e.key==='l')hybridPage(1);
   hybridPendingG=e.key==='g'&&!hybridPendingG;
   if(region)focusRecord(region);return;
 }
 hybridPendingG=false;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'||(state.view!=='hybrid'&&['h','l'].includes(e.key))){e.preventDefault();move(['h','ArrowLeft'].includes(e.key)?-1:1);if(region)focusRecord(region)}
});// Pointer gestures work with mouse, pen and touch; vertical scrolling stays native.
const gestureDeck=$('deck');let gesture=null,suppressClickUntil=0;
gestureDeck.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;suppressClickUntil=0;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
window.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClickUntil=performance.now()+400;move(dx<0?1:-1);}});
window.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId)gesture=null;});
window.addEventListener('blur',()=>{gesture=null;});
gestureDeck.addEventListener('dragstart',e=>e.preventDefault());
gestureDeck.addEventListener('click',e=>{if(e.detail&&performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
load().catch(e=>{progress(0,'Unable to load: '+e.message);$('load-message').textContent+=' · Check README for local server instructions.'});

async function importBlob(e){let file=e.target.files?.[0];if(!file)return;
 $('loading').style.display='grid';progress(12,'Importing local MDS BLOB…');
 try{let raw=await file.text();progress(40,'Normalizing metadata…');let r=await fetch('/api/import',{method:'POST',headers:{'Content-Type':'application/jwt'},body:raw});let result=await r.json();if(!r.ok)throw Error(result.error||'Import failed');await load('/fido-mds-explorer/data/catalog.json')}
 catch(err){$('loading').style.display='none';alert(err.message);renderDetail()}finally{e.target.value=''}
}


function safeAaguid(d){return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(d?.aaguid||'')?d.aaguid.toLowerCase():null}
function entraItems(){return [...entraSelection.values()].sort((a,b)=>a.name.localeCompare(b.name))}
function entraPayload(){return {format:'fido-aaguid-inventory',version:1,source:state.ingestionVerified?'FIDO MDS explorer cache (BLOB verified at ingestion)':'FIDO MDS explorer cache (not cryptographically verified)',exportedAt:new Date().toISOString(),authenticators:entraItems().map(d=>({aaguid:safeAaguid(d),product:d.name,manufacturer:d.vendor,deviceType:d.type||null,fidoCertificationLevel:d.fidoLevel||null,mdsStatus:d.status||null,metadataDate:d.updated||null}))}}
function entraGraph(){return {note:'REVIEW ONLY. Example PATCH fragment for an existing passkey profile. Merge with tenant settings; never replace passkeyProfiles or aaGuids blindly.',keyRestrictions:{isEnforced:true,enforcementType:'allow',aaGuids:entraItems().map(safeAaguid).filter(Boolean)}}}
function entraDownload(filename,content,mime){const blob=new Blob([content],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function openEntra(){if(!entraSelection.size)return;closeSelectionDrawer();renderEntra();$('entra-dialog').showModal()}
function exportDestination(){return document.querySelector('input[name="export-destination"]:checked')?.value||'entra'}
function exportFormat(){return exportDestination()==='entra'?'graph':$('entra-format').value}
function renderEntra(){const items=entraItems(),ids=items.map(safeAaguid).filter(Boolean);$('entra-count').textContent=items.length+' selected authenticator'+(items.length===1?'':'s');$('entra-items').innerHTML=items.length?items.map(d=>`<div class="entra-item"><div><strong>${esc(d.name)}</strong><small>${esc(d.vendor)} · ${esc(d.aaguid)}</small></div><button data-remove="${esc(safeAaguid(d))}" aria-label="Remove ${esc(d.name)}">Remove</button></div>`).join(''):'<p>No valid AAGUIDs selected.</p>';$('entra-items').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{entraSelection.delete(b.dataset.remove);renderEntra();refreshSelection()});const generic=exportDestination()==='generic';$('generic-format-wrap').hidden=!generic;$('export-caution').innerHTML=generic?'<strong>Portable inventory only:</strong> This export is a reference template, not a ready-to-import configuration. Your identity provider may require changes to field names, structure, supported restrictions, or additional values. Review and adapt it before use. MDS records do not guarantee registration compatibility.':'<strong>Review before applying:</strong> Graph preview is an illustrative fragment, not a complete request body. Read the existing passkey profile and merge AAGUIDs; never overwrite other profiles or restrictions. MDS presence does not establish Entra registration compatibility. AAGUIDs restrict authenticator models, not individual devices.';const format=exportFormat();$('entra-preview').textContent=format==='graph'?JSON.stringify(entraGraph(),null,2):format==='json'?JSON.stringify(entraPayload(),null,2):ids.join('\n');$('entra-copy').disabled=$('entra-download').disabled=!ids.length}

$('entra-close').onclick=()=>$('entra-dialog').close();$('entra-format').onchange=renderEntra;document.querySelectorAll('input[name="export-destination"]').forEach(el=>el.onchange=renderEntra);$('entra-copy').onclick=()=>copy($('entra-preview').textContent);$('entra-download').onclick=()=>{trackMds('reference.exported');const f=exportFormat();entraDownload((f==='graph'?'entra-passkey-graph-preview':'fido-aaguids-'+f)+(f==='txt'?'.txt':'.json'),$('entra-preview').textContent,f==='txt'?'text/plain':'application/json')};$('entra-clear').onclick=()=>{entraSelection.clear();renderEntra();refreshSelection()};

// Session-only selection workspace: named groups and non-destructive exports.
function renderSelectionUI(){
 const count=entraSelection.size;
 $('selection-badge').textContent=count+'/'+MAX_SELECTION;
 $('selection-drawer-count').textContent=count+'/'+MAX_SELECTION;
 $('selection-export-count').textContent=count?'('+count+')':'';
 $('selection-export').disabled=!count;
 const group=$('selection-group');group.innerHTML=[...selectionGroups.keys()].map(name=>`<option value="${esc(name)}" ${name===activeSelectionGroup?'selected':''}>${esc(name)}</option>`).join('');
 $('selection-items').innerHTML=count?entraItems().map(d=>`<div class="selection-item"><div class="selection-item-icon">${visual(d)}</div><div class="selection-item-body"><strong>${esc(d.name)}</strong><small>${esc(d.vendor)} · ${esc(d.type)}</small><code>${esc(safeAaguid(d))}</code></div><button class="selection-remove" data-selection-remove="${esc(safeAaguid(d))}" title="Remove from selection" aria-label="Remove ${esc(d.name)}">✕</button></div>`).join(''):'<div class="selection-empty"><div class="selection-empty-icon">▤</div><strong>No authenticators selected yet</strong><p>Browse the explorer and choose “Add to selection” on an authenticator to build a reference group.</p></div>';
 $('selection-items').querySelectorAll('[data-selection-remove]').forEach(b=>b.onclick=()=>{entraSelection.delete(b.dataset.selectionRemove);refreshSelection()});
}
function refreshSelection(){const region=recordRegion(document.activeElement);renderSelectionUI();renderDeck();renderRows();renderDetail();saveWorkspace();if(region)focusRecord(region)}
function toggleSelection(d){const id=safeAaguid(d);if(!id){showAaguidNotice(d);return}if(entraSelection.has(id))entraSelection.delete(id);else if(entraSelection.size>=MAX_SELECTION){$('selection-limit').showModal();return}else entraSelection.set(id,d);refreshSelection();return true}
function openSelectionDrawer(){$('selection-backdrop').hidden=false;$('selection-drawer').classList.add('open');$('selection-drawer').setAttribute('aria-hidden','false');renderSelectionUI()}
function closeSelectionDrawer(){$('selection-backdrop').hidden=true;$('selection-drawer').classList.remove('open');$('selection-drawer').setAttribute('aria-hidden','true')}
$('selection-open').onclick=openSelectionDrawer;$('selection-close').onclick=closeSelectionDrawer;$('selection-backdrop').onclick=closeSelectionDrawer;
$('selection-export').onclick=openEntra;
$('selection-group').onchange=e=>{activeSelectionGroup=e.target.value;entraSelection=selectionGroups.get(activeSelectionGroup);refreshSelection()};
$('selection-new-group').onclick=()=>{const input=$('group-name');input.value='';$('group-error').textContent='';$('group-dialog').showModal();input.focus()};
$('group-cancel').onclick=()=>$('group-dialog').close();
$('group-dialog').addEventListener('close',()=>$('selection-new-group').focus());
$('group-form').onsubmit=e=>{e.preventDefault();const clean=$('group-name').value.trim();const error=$('group-error');if(!clean){error.textContent='Enter a group name.';return}if([...selectionGroups.keys()].some(n=>n.toLowerCase()===clean.toLowerCase())){error.textContent='A group with this name already exists.';return}if(selectionGroups.size>=12){error.textContent='Up to 12 selection groups are supported.';return}selectionGroups.set(clean,new Map());activeSelectionGroup=clean;entraSelection=selectionGroups.get(clean);refreshSelection();$('group-dialog').close()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&$('selection-drawer').classList.contains('open'))closeSelectionDrawer()});
renderSelectionUI();

// v1.4: read-only JSON tree explorer. Search is case-insensitive across paths, keys and scalar values.
let jsonData=null,jsonNodes=[],jsonVisible=[],jsonActive=0,jsonMatches=[],jsonMatchIndex=-1,jsonCollapsed=new Set();
function jsonType(v){return v===null?'null':Array.isArray(v)?'array':typeof v}
function jsonPath(parent,key){return typeof key==='number'?parent+'['+key+']':/^[a-zA-Z_$][\w$]*$/.test(key)?parent+'.'+key:parent+'['+JSON.stringify(key)+']'}
function jsonBuild(value,path='$',key='$',depth=0,parent=-1){
 const id=jsonNodes.length,kind=jsonType(value),node={id,path,key,depth,parent,kind,value,children:[]};jsonNodes.push(node);
 if(kind==='object'||kind==='array'){for(const [k,v] of Object.entries(value)){let child=jsonBuild(v,jsonPath(path,kind==='array'?Number(k):k),k,depth+1,id);node.children.push(child)}}return id;
}
function jsonLabel(node){const v=node.value;if(node.kind==='object')return '{'+node.children.length+' fields}';if(node.kind==='array')return '['+node.children.length+' items]';if(node.kind==='string')return JSON.stringify(v);return String(v)}
function jsonText(node){return [node.path,node.key,node.kind==='object'||node.kind==='array'?'':jsonLabel(node)].join(' ').toLowerCase()}
function jsonReveal(id){let p=jsonNodes[id].parent;while(p>=0){jsonCollapsed.delete(p);p=jsonNodes[p].parent}}
function jsonRender(){
 const q=$('json-search').value.trim().toLowerCase();jsonMatches=q?jsonNodes.filter(n=>jsonText(n).includes(q)).map(n=>n.id):[];
 if(q)jsonMatches.forEach(jsonReveal);
 jsonVisible=[];function walk(id){jsonVisible.push(id);if(!jsonCollapsed.has(id))jsonNodes[id].children.forEach(walk)}walk(0);
 if(!jsonVisible.includes(jsonActive))jsonActive=jsonVisible[0];
 $('json-tree').innerHTML=jsonVisible.map(id=>{const n=jsonNodes[id],branch=n.children.length>0,active=id===jsonActive,matched=q&&jsonMatches.includes(id);return `<div class="json-row${active?' json-active':''}${matched?' json-match':''}" role="treeitem" aria-level="${n.depth+1}" aria-selected="${active}" ${branch?`aria-expanded="${!jsonCollapsed.has(id)}"`:''} data-node="${id}" style="--indent:${n.depth}"><span class="json-toggle">${branch?(jsonCollapsed.has(id)?'▸':'▾'):'·'}</span><span class="json-key">${esc(n.key)}</span><span class="json-colon">:</span><span class="json-value json-${n.kind}">${esc(jsonLabel(n))}</span></div>`}).join('');
 $('json-count').textContent=q?`${jsonMatches.length} match${jsonMatches.length===1?'':'es'}`:`${jsonNodes.length} fields/nodes`;
 const current=jsonNodes[jsonActive];$('json-path').textContent=current.path;
 $('json-tree').querySelectorAll('.json-row').forEach(row=>row.onclick=()=>{const id=Number(row.dataset.node);if(jsonActive===id&&jsonNodes[id].children.length)jsonCollapsed.has(id)?jsonCollapsed.delete(id):jsonCollapsed.add(id);jsonActive=id;jsonRender()});
}
function jsonFocus(id){if(id===undefined||id===null)return;jsonReveal(id);jsonActive=id;jsonRender();revealInPane($('json-tree').querySelector('.json-active'),$('json-tree'))}
function jsonStepMatch(step){if(!jsonMatches.length)return;let at=jsonMatches.indexOf(jsonActive);jsonMatchIndex=at>=0?at:jsonMatchIndex;jsonMatchIndex=(jsonMatchIndex+step+jsonMatches.length)%jsonMatches.length;jsonFocus(jsonMatches[jsonMatchIndex])}
function setJsonMode(mode){
 const raw=mode==='raw';
 $('json-tree').hidden=raw;$('json-raw').hidden=!raw;$('json-toolbar').hidden=raw;
 $('json-path').hidden=raw;$('copy-path').hidden=raw;$('copy-value').hidden=raw;
 $('json-help').textContent=raw?'Raw JSON · read-only · select text or copy the complete document · Esc/q closes':'j/k move · h/l collapse/expand · Enter toggle · / or s search · n/N matches · g/G first/last · y value · Y node · p path · Esc back/close · q close';
 $('json-view-tree').classList.toggle('active',!raw);$('json-view-raw').classList.toggle('active',raw);
 $('json-view-tree').setAttribute('aria-pressed',String(!raw));$('json-view-raw').setAttribute('aria-pressed',String(raw));
 (raw?$('json-raw'):$('json-tree')).focus({preventScroll:true});
}
$('json-view-tree').onclick=()=>setJsonMode('tree');
$('json-view-raw').onclick=()=>setJsonMode('raw');
let jsonReturnFocus=null;
$('raw-dialog').addEventListener('close',()=>{const saved=jsonReturnFocus;jsonReturnFocus=null;if(!saved)return;if(saved.region&&state.selected===saved.id&&focusRecord(saved.region==='row'&&state.view!=='hybrid'?'card':saved.region))return;if(saved.element?.isConnected&&saved.element.getClientRects().length)saved.element.focus({preventScroll:true});else focusRecord('card')});
function openJsonExplorer(data,origin=null){jsonReturnFocus=origin||{element:document.activeElement};jsonData=data;jsonNodes=[];jsonCollapsed=new Set();jsonBuild(data);jsonActive=0;jsonMatchIndex=-1;$('json-search').value='';$('json-copy-status').textContent='';$('json-raw').textContent=JSON.stringify(data,null,2);jsonRender();$('raw-dialog').showModal();$('json-tree').scrollTop=0;$('json-raw').scrollTop=0;setJsonMode('tree')}
$('json-search').addEventListener('input',()=>{jsonMatchIndex=-1;jsonRender();if(jsonMatches.length)jsonFocus(jsonMatches[0])});
$('json-next').onclick=()=>jsonStepMatch(1);$('json-prev').onclick=()=>jsonStepMatch(-1);
$('json-expand').onclick=()=>{jsonCollapsed.clear();jsonRender()};
$('json-collapse').onclick=()=>{jsonCollapsed=new Set(jsonNodes.filter(n=>n.children.length&&n.id!==0).map(n=>n.id));jsonActive=0;jsonRender()};
$('copy-path').onclick=()=>copy(jsonNodes[jsonActive]?.path||'$');
$('copy-value').onclick=()=>copy(JSON.stringify(jsonNodes[jsonActive]?.value,null,2));
$('raw-dialog').addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented)return;
 if(e.key==='q'&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();e.stopPropagation();$('raw-dialog').close();return}
 if(!$('json-raw').hidden)return;
 if(e.key==='Escape'&&e.target===$('json-search')){e.preventDefault();e.stopPropagation();$('json-tree').focus({preventScroll:true});return}
 if(e.key==='Escape')return;
 if(e.target===$('json-search')){if(e.key==='Enter'){e.preventDefault();if(jsonMatches.length&&!jsonMatches.includes(jsonActive))jsonFocus(jsonMatches[0]);$('json-tree').focus({preventScroll:true})}return}
 if(e.target.closest('button,input,textarea,select,[contenteditable=true]')||window.getSelection()?.toString())return;
 const at=jsonVisible.indexOf(jsonActive),node=jsonNodes[jsonActive];let handled=true;
 switch(e.key){case 'y':copy(JSON.stringify(node.value,null,2),'Yanked value');break;case 'Y':copy(JSON.stringify(node.parent>=0&&jsonNodes[node.parent].kind==='object'?{[node.key]:node.value}:node.value,null,2),'Yanked node');break;case 'p':copy(node.path,'Copied path');break;case '/':case 's':$('json-search').focus();$('json-search').select();break;
 case 'j':case 'ArrowDown':jsonFocus(jsonVisible[Math.min(at+1,jsonVisible.length-1)]);break;
 case 'k':case 'ArrowUp':jsonFocus(jsonVisible[Math.max(0,at-1)]);break;
 case 'l':case 'ArrowRight':if(node.children.length){if(jsonCollapsed.has(node.id)){jsonCollapsed.delete(node.id);jsonRender()}else jsonFocus(node.children[0])}break;
 case 'h':case 'ArrowLeft':if(node.children.length&&!jsonCollapsed.has(node.id)){jsonCollapsed.add(node.id);jsonRender()}else if(node.parent>=0)jsonFocus(node.parent);break;
 case 'Enter':case ' ':if(node.children.length){jsonCollapsed.has(node.id)?jsonCollapsed.delete(node.id):jsonCollapsed.add(node.id);jsonRender()}break;
 case 'n':jsonStepMatch(1);break;case 'N':jsonStepMatch(-1);break;
 case 'g':jsonFocus(jsonVisible[0]);break;case 'G':jsonFocus(jsonVisible[jsonVisible.length-1]);break;
 default:handled=false;
 }if(handled){e.preventDefault();e.stopPropagation()}
});

// Accessible, non-blocking alternative to browser-native alert for missing AAGUIDs.
function showAaguidNotice(d){
 const dialog=$('aaguid-notice');
 const isPlatform=String(d?.type||'').toLowerCase().includes('platform');
 $('aaguid-notice-body').textContent=isPlatform
 ? 'This platform authenticator has no exportable AAGUID in its metadata. Check its capabilities, or select a device with an AAGUID.'
 : 'This record has no valid exportable AAGUID. Inspect its raw metadata, or select another authenticator.';
 if(!dialog.open)dialog.showModal();
 $('aaguid-notice-ok').focus();
}
$('aaguid-notice-ok').onclick=()=>$('aaguid-notice').close();
$('aaguid-notice-x').onclick=()=>$('aaguid-notice').close();
$('aaguid-notice').addEventListener('click',e=>{if(e.target===$('aaguid-notice'))$('aaguid-notice').close()});

;(()=>{const menu=document.querySelector('.mds-menu');if(!menu)return;menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.open=false;});document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});})();

document.addEventListener('click',e=>{if(e.target.closest('.product-page-link'))trackMds('source.opened')});

function openExplorerGuide(){if(!document.querySelector('dialog[open]'))$('explorer-guide').showModal()}
$('guide-open').onclick=openExplorerGuide;$('guide-close').onclick=()=>$('explorer-guide').close();

$('reset-workspace').onclick=()=>$('reset-dialog').showModal();$('reset-cancel').onclick=()=>$('reset-dialog').close();$('reset-confirm').onclick=()=>{workspaceReady=false;try{localStorage.removeItem(workspaceKey);localStorage.removeItem('mds-view-preference')}catch{}location.replace(location.pathname)};

$('selection-limit-ok').onclick=()=>$('selection-limit').close();
const guide=$('explorer-guide'), guideSearch=$('guide-search');
const guideTopics=()=>[...guide.querySelectorAll('.guide-topic')].filter(t=>!t.hidden);
let guideIndex=0;
function guideFocus(i){const topics=guideTopics();if(!topics.length)return;guideIndex=Math.max(0,Math.min(i,topics.length-1));topics[guideIndex].querySelector('summary').focus();}
guideSearch.oninput=()=>{const q=guideSearch.value.trim().toLowerCase();guide.querySelectorAll('.guide-topic').forEach(t=>{t.hidden=!t.textContent.toLowerCase().includes(q);if(q&&!t.hidden)t.open=true});guideIndex=0;$('guide-count').textContent=guideTopics().length+' topics';};
$('guide-expand').onclick=()=>guideTopics().forEach(t=>t.open=true);
$('guide-collapse').onclick=()=>guideTopics().forEach(t=>t.open=false);
guide.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;const topics=guideTopics();if(e.target===guideSearch){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();guideFocus(0)}return}if(e.target.closest('input,textarea,select'))return;const current=topics.findIndex(t=>t.contains(e.target));if(current>=0)guideIndex=current;let handled=true;switch(e.key){case '/':case 's':guideSearch.focus();break;case 'j':case 'ArrowDown':case 'n':guideFocus(guideIndex+1);break;case 'k':case 'ArrowUp':case 'N':guideFocus(guideIndex-1);break;case 'g':guideFocus(0);break;case 'G':guideFocus(topics.length-1);break;case 'h':if(topics[guideIndex])topics[guideIndex].open=false;break;case 'l':if(topics[guideIndex])topics[guideIndex].open=true;break;default:handled=false}if(handled){e.preventDefault();e.stopPropagation()}});

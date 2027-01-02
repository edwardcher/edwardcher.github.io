const trackMds=name=>window.EdwardcherAnalytics?.track('mds.'+name);let searchTimer;
const $=id=>document.getElementById(id);const state={all:[],filtered:[],selected:null,view:'focus',type:'all',form:null,algorithms:[],page:0,tab:'Overview',source:'sample',ingestionVerified:false,snapshotInfo:null,snapshotData:null,snapshotSource:null};const pageSize=12;const MAX_SELECTION=24;const selectionGroups=new Map([['Default selection',new Map()]]);let activeSelectionGroup='Default selection';let entraSelection=selectionGroups.get(activeSelectionGroup);
const workspaceKey='edwardcher.mds.workspace.v1';let workspaceReady=false,hoodOpen=false;
function readWorkspace(){try{const x=JSON.parse(localStorage.getItem(workspaceKey));return x?.version===1?x:{}}catch{return {}}}
function saveWorkspace(){if(!workspaceReady)return;try{localStorage.setItem(workspaceKey,JSON.stringify({version:1,selected:state.selected,type:state.type,search:$('search').value,level:$('level').value,fips:$('fips').value,algorithms:state.algorithms,sort:$('sort').value,hoodOpen,tab:state.tab,groups:[...selectionGroups].map(([name,items])=>[name,[...items.keys()]]),activeGroup:activeSelectionGroup}))}catch{}}
function restoreWorkspace(x){state.algorithms=Array.isArray(x.algorithms)?[...new Set(x.algorithms.filter(id=>availableAlgorithms().includes(id)))]:[];for(const id of ['level','fips','sort'])if([...$(id).options].some(o=>o.value===x[id]))$(id).value=x[id];if(typeof x.search==='string')$('search').value=x.search.slice(0,500);if([...document.querySelectorAll('[data-type]')].some(b=>b.dataset.type===x.type))state.type=x.type;hoodOpen=x.hoodOpen===true;if(['Overview','Capabilities','Certification','Metadata'].includes(x.tab))state.tab=x.tab;state.selected=state.all.find(d=>d.id===x.selected)?.id||null; if(Array.isArray(x.groups)){for(const pair of x.groups.slice(0,12)){if(!Array.isArray(pair)||typeof pair[0]!=='string'||!Array.isArray(pair[1]))continue;const name=pair[0].slice(0,64);if(!name)continue;const items=new Map();for(const id of pair[1]){const d=state.all.find(d=>safeAaguid(d)===id);if(d&&items.size<MAX_SELECTION)items.set(id,d)}selectionGroups.set(name,items)}if(selectionGroups.has(x.activeGroup))activeSelectionGroup=x.activeGroup;entraSelection=selectionGroups.get(activeSelectionGroup)}}
function hasActiveFilters(){return Boolean($('search').value.trim())||state.type!=='all'||$('level').value!=='all'||$('fips').value!=='all'||state.algorithms.length>0}
function clearFilters(){state.algorithms=[];state.type='all';state.form=null;$('search').value='';$('level').value='all';$('fips').value='all';state.page=0}
// ?form=smart-card and ?form=security-key narrow the catalog by what the registered name, or a reviewed product record, says a device is. FIDO metadata has no field for the
// physical form, and a transport is not one: a phone app, a wristband and a card can all be external and speak NFC.
const forms={
 'smart-card':{type:'Smart card',names:d=>/\b(card|smartcard)\b/i.test((d.fullName||'').replace(/smart card inc\b/i,''))||Boolean(d.annotationProvenance&&d.productPage),example:'0b8b05a4-ebd4-4b0b-8f5f-33d7b6e606ab',
  note:'whose registered name or reviewed product record says card. This catalog lists FIDO authenticators only. Many smart cards are not FIDO authenticators, and those are not here.'},
 'security-key':{type:'Security key',names:d=>/(?<!pass)key(?![a-z])|token|\busb\b/i.test(d.fullName||'')&&!/\b(sdk|passkey|ring|android|ios)\b/i.test(d.fullName||''),example:'e4e55189-a28f-4573-9b6d-638718060e1b',
  note:'that the maker declares external and whose registered name says key, token or USB. The name decides, not the transport, so a key with another kind of name is missing here.'}
};
function matchesForm(d){const form=forms[state.form];return !form||d.type===form.type&&form.names(d)}
function formExample(entries,id){const found=entries.filter(d=>safeAaguid(d)===id);return found.length===1&&matchesForm(found[0])?found[0].id:null}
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
// FIDO MDS v3.1 AuthenticatorStatus policy. `status` is the latest status report by
// effectiveDate (selected upstream) and `updated` is timeOfLastStatusChange. Status,
// certification level and supplementary certification are separate evidence.
const ADVERSE_STATUS=new Map([['REVOKED','Revoked'],['USER_VERIFICATION_BYPASS','User verification bypass'],['ATTESTATION_KEY_COMPROMISE','Attestation key compromise'],['USER_KEY_REMOTE_COMPROMISE','User key remote compromise'],['USER_KEY_PHYSICAL_COMPROMISE','User key physical compromise']]);
const CERTIFIED_STATUS=new Map([['FIDO_CERTIFIED',null],['FIDO_CERTIFIED_L1','L1'],['FIDO_CERTIFIED_L1plus','L1+'],['FIDO_CERTIFIED_L2','L2'],['FIDO_CERTIFIED_L2plus','L2+'],['FIDO_CERTIFIED_L3','L3'],['FIDO_CERTIFIED_L3plus','L3+']]);
function statusInfo(d){
 const code=typeof d?.status==='string'?d.status.trim():'';
 const level=typeof d?.fidoLevel==='string'&&d.fidoLevel.trim()?d.fidoLevel.trim():null;
 const implied=CERTIFIED_STATUS.get(code)??null;
 let info;
 if(ADVERSE_STATUS.has(code))info={kind:'adverse',label:ADVERSE_STATUS.get(code),badge:ADVERSE_STATUS.get(code),allowlist:false,reason:`FIDO MDS reports ${code}. Retained for research and denylist use; excluded from allowlists.`};
 else if(CERTIFIED_STATUS.has(code))info={kind:'certified',label:'FIDO certified',badge:level||implied?'FIDO '+(level||implied):'FIDO certified · level not reported',allowlist:true};
 else if(code==='NOT_FIDO_CERTIFIED')info={kind:'uncertified',label:'Not FIDO certified',badge:'Not FIDO certified',allowlist:true};
 else if(code==='UPDATE_AVAILABLE')info={kind:'advisory',label:'Update available',badge:(level?'FIDO '+level+' · ':'')+'Update available',allowlist:true};
 else if(code==='SELF_ASSERTION_SUBMITTED')info={kind:'self-asserted',label:'Self-assertion submitted',badge:'Self-assertion submitted',allowlist:true};
 else if(!code)info={kind:'unreported',label:'Status not reported',badge:'FIDO status not reported',allowlist:false,reason:'No FIDO MDS status is reported, so an adverse status cannot be ruled out.'};
 else info={kind:'unrecognised',label:'Unrecognised status',badge:'Unrecognised status',allowlist:false,reason:`Unrecognised FIDO MDS status ${code}. Review it before allowing this model.`};
 let conflict=null;
 if(level&&(info.kind==='adverse'||info.kind==='uncertified'))conflict=`An earlier report records FIDO ${level}. The latest status supersedes it.`;
 else if(level&&implied&&level!==implied)conflict=`The latest status implies ${implied}, but the reported level is ${level}.`;
 const levelLabel=level?(conflict&&info.kind!=='certified'?level+' (superseded)':level):implied||(info.kind==='certified'?'Level not reported':info.kind==='uncertified'?'Not certified':'Not reported');
 return {...info,code,level,levelLabel,conflict};
}
const statusBadgeClass=s=>s.kind==='adverse'?'status-adverse':s.kind==='certified'?'fido':s.kind==='advisory'||s.conflict||s.kind==='unrecognised'?'status-advisory':'status-neutral';
function matchesLevel(d,level){return level==='all'||(level==='unreported'?!d.fidoLevel:level==='not-certified'?statusInfo(d).kind==='uncertified':level==='security-notice'?statusInfo(d).kind==='adverse':d.fidoLevel===level)}
function matchesFips(d,fips){return fips==='all'||(fips==='reported'?!!d.fips:!d.fips)}
// Search signed descriptions, names and identifiers plus reviewed presentation fields.
// UAF records keep their AAID as the stable projected record id.
function recordAaid(d){const value=d?.raw?.aaid||d?.raw?.metadataStatement?.aaid||d?.id;return typeof value==='string'&&/^[0-9a-f]{4}#[0-9a-f]{4}$/i.test(value)?value:''}
function searchText(d){
 if(d.searchText)return d.searchText;
 const raw=d.raw||{},statement=raw.metadataStatement||{},names=statement.friendlyNames&&typeof statement.friendlyNames==='object'?Object.values(statement.friendlyNames):[];
 const s=statusInfo(d);
 const values=[d.name,d.vendor,d.aaguid,d.description,d.fullName,d.productName,raw.aaid,statement.aaid,recordAaid(d),...(Array.isArray(raw.attestationCertificateKeyIdentifiers)?raw.attestationCertificateKeyIdentifiers:[]),...names,...(s.kind==='adverse'||s.kind==='advisory'?[s.code,s.label]:[])];
 const text=values.filter(v=>typeof v==='string'&&v).join('\n').toLowerCase();
 if(Object.isExtensible(d))d.searchText=text;
 return text;
}
function matchesSearch(d,q){return !q||searchText(d).includes(q)}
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
 // Outdated from the nextUpdate date itself, which is when mdstool stops accepting the source.
 const nextDate=/^\d{4}-\d{2}-\d{2}$/.test(data.nextUpdate||'')?new Date(data.nextUpdate+'T00:00:00Z'):null;
 const freshness=nextDate&&!Number.isNaN(nextDate.getTime())?(nextDate<=Date.now()?'stale':'current'):'unavailable';
 const refreshDate=catalogDate(data.cacheBuiltAt||data.fetchedAt||data.catalogRefreshedAt||syncDate?.toISOString());
 const verification=verified?'Verified at ingestion':data.signatureValidation==='not_performed'?'Snapshot · signature not verified':synced||imported?'Snapshot · signature not verified':'Snapshot · verification unavailable';
 const details=[];
 if(data.upstreamPublishedAt&&data.upstreamPublicationEvidence?.authoritative===true&&data.upstreamPublicationEvidence?.source)details.push(['Upstream publication',catalogDate(data.upstreamPublishedAt)]);
 if(synced)details.push(['Last successful sync',syncLabel]);
 if(imported)details.push(['Last imported',syncLabel]);
 details.push(['Catalog refreshed',refreshDate],['Source nextUpdate',catalogDate(data.nextUpdate)],['Freshness',freshness==='current'?'Current (before nextUpdate)':freshness==='stale'?'Outdated (nextUpdate reached)':'Unavailable'],['Original signed BLOB','Not included in this catalog']);
 if(verified)details.push(['Verified at ingestion',verificationDate.toLocaleString()],['Verification scope','Offline signature and certificate-chain verification of the source BLOB when this catalog was built. It is historical evidence, not a current check.'],['Browser check','Served catalog bytes match the published digest manifest. This is an integrity check, not a signature verification.']);
 else details.push(['Signature verification',data.signatureValidation==='not_performed'?'Not performed':'Unavailable']);
 return {
  verified,freshness,details,refreshDate,verification,
  label:(data.source||'sample')==='sample'?'Illustrative sample data':'Metadata Service',
  title:verified?'Build-time verification evidence matches the exact catalog bytes served.':'Catalog refresh and source freshness are separate.'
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
const vendorLabel=d=>!d.vendor||['Vendor not identified','Unknown vendor','Vendor not specified'].includes(d.vendor)?'Vendor not specified':d.vendor;
const localAsset=value=>typeof value==='string'&&/^\/?(?:fido-mds-explorer\/)?assets\/[A-Za-z0-9/_-]+\.(?:png|svg|webp)$/.test(value)&&!value.includes('..');
const logo=d=>{const vendor=vendorLabel(d);if(vendor==='Vendor not specified')return '';return localAsset(d.providerLogo)?`<img class="provider-logo" src="${esc(d.providerLogo)}" alt="${esc(vendor)} logo">`:`<span class="vendor-logo ${esc(vendor.toLowerCase().replace(/[^a-z]/g,''))}" title="${esc(vendor)}">${esc(vendor)}</span>`};
// Curated official product pages supplement MDS; they are not MDS certification evidence.
const visual=d=>{
 const product=/^assets\/products\/[A-Za-z0-9_-]+\.png$/.test(d.icon)?d.icon:'';
 const source=/^assets\/source-icons\/[0-9a-f]{64}\.png$/.test(d.sourceIcon)?d.sourceIcon:'';
 const fallback=`<span class="fallback-art${product||source?' fallback-on-error':''}"${product||source?' style="display:none"':''}>${art(d)}</span>`;
 if(!product&&!source)return fallback;
 const sourceLabel=esc(d.name)+' · FIDO MDS source icon';
 const label=product?esc(d.name)+' product image':sourceLabel;
 return `<img class="product-icon" src="/fido-mds-explorer/${product||source}" alt="${label}" title="${label}" loading="lazy"${product&&source?` data-source-icon="/fido-mds-explorer/${source}" data-source-label="${sourceLabel}"`:''}/>${fallback}`;
};
// Image fallback without inline event handlers: product image > source icon > pictogram.
document.addEventListener('error',event=>{
 const image=event.target;
 if(!(image instanceof HTMLImageElement)||!image.classList.contains('product-icon'))return;
 if(image.dataset.sourceIcon){const url=image.dataset.sourceIcon;delete image.dataset.sourceIcon;image.alt=image.title=image.dataset.sourceLabel;image.src=url}
 else{image.style.display='none';if(image.nextElementSibling)image.nextElementSibling.style.display='flex'}
},true);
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

function sourceFriendlyName(raw,locale=typeof navigator!=='undefined'?navigator.language:'en-US'){
 const names=raw?.metadataStatement?.friendlyNames;if(!names||typeof names!=='object'||Array.isArray(names))return '';
 const keys=Object.keys(names).filter(key=>typeof names[key]==='string'&&names[key].trim()).sort();
 const language=String(locale||'en-US').toLowerCase();
 const match=keys.find(key=>key.toLowerCase()===language)||keys.find(key=>key.toLowerCase()===language.split('-')[0])||keys.find(key=>key.toLowerCase()==='en-us')||keys.find(key=>key.toLowerCase()==='en')||keys[0];
 return match?names[match].trim():'';
}
function displayName(d){const reviewed=typeof d.displayName==='string'?d.displayName.trim():'';const name=typeof d.name==='string'?d.name.trim():'';const description=typeof d.description==='string'?d.description.trim():'';return reviewed||(typeof d.productName==='string'&&d.productName.trim())||reviewedAnnotation(d)?.fields?.name?.trim?.()||sourceFriendlyName(d.raw)||name||description||String(d.id||'Authenticator')}
function reviewedAnnotation(d){
 const annotation=d.annotationProvenance;
 const fields=annotation?.fields;
 return fields&&typeof fields==='object'&&!Array.isArray(fields)&&Object.keys(fields).length?annotation:null;
}
function enrichmentSummary(annotation){
 const fields=annotation?.fields||{};
 const labels=[
  [['name','fullName','displayName','productName'],'Product name'],[['description'],'Description'],[['vendor','attribution'],'Attribution'],
  [['type'],'Device type'],[['productPage'],'Product website'],[['icon','providerLogo','images'],'Images'],[['tags'],'Tags']
 ];
 return labels.filter(([keys])=>keys.some(key=>fields[key]?.length)).map(([,label])=>label).join(', ');
}
// The Explorer author reviews and accepts every enrichment overlay.
const EXPLORER_AUTHOR='Edwardcher';
function enrichmentAccountability(d){
 const contributor=d.annotationProvenance?.sourceFile?.contributor;
 if(typeof contributor!=='string'||!contributor.trim())return '';
 const self=contributor.trim()===EXPLORER_AUTHOR;
 return `<p class="enrichment-accountability">Contributor: ${esc(contributor.trim())}. Reviewed and accepted by the Explorer author.${self?' The contributor and reviewer are the same person; this enrichment has not been independently reviewed.':''}</p>`;
}
function enrichmentCoverage(){
 const all=Array.isArray(state.all)?state.all:[];
 const enriched=all.filter(d=>d.annotationProvenance?.sourceFile||reviewedAnnotation(d));
 const byVendor=new Map();for(const d of enriched){const vendor=vendorLabel(d);byVendor.set(vendor,(byVendor.get(vendor)||0)+1)}
 const parts=[...byVendor].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([vendor,count])=>`${vendor} ${count}`);
 return `${enriched.length} of ${all.length} records carry reviewed enrichment${parts.length?` (${parts.join(', ')})`:''}.`;
}
function productLink(d){return safeExternalUrl(d.productPage)?d.productPage:null}
function manufacturerAssurance(d){
 const claims=Array.isArray(d.manufacturerClaims)?d.manufacturerClaims:[];
 return claims.filter(claim=>claim&&claim.identity===d.id&&typeof claim.scope==='string'&&claim.scope.trim()&&typeof claim.source==='string'&&claim.source.trim()&&safeExternalUrl(claim.reference));
}
function externalCertifications(d){
 const claims=Array.isArray(d.externalCertifications)?d.externalCertifications:[];
 return claims.filter(claim=>claim&&(claim.identity===d.id||claim.identity===undefined&&typeof claim.attribution==='string'&&claim.attribution.trim())&&typeof claim.scope==='string'&&claim.scope.trim()&&typeof claim.scheme==='string'&&claim.scheme.trim()&&safeExternalUrl(claim.reference));
}
function fipsEvidence(d){return externalCertifications(d).filter(claim=>/^FIPS 140(?:-[23])?$/i.test(claim.scheme))}
function displayedFips(d){return d.fips||'Not reported'}
function hasSupplementaryEvidence(d){return externalCertifications(d).length>0||manufacturerAssurance(d).length>0}
function certificationReference(claim){
 const attribution=typeof claim.attribution==='string'?claim.attribution:'';
 if(/\(issuing authority\)\s*$/i.test(attribution))return 'Issuing authority record';
 if(/\(manufacturer report\)\s*$/i.test(attribution))return 'Manufacturer reference';
 return 'Supporting reference';
}
function assuranceTile(label,value,kind,detail){return `<div class="assurance-tile ${kind}" title="${esc(detail)}"><span class="assurance-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${label==='FIDO'?'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m8 12 3 3 5-6"/>':label==='FIPS 140'?'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 14l2 2 5-5"/>':'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>'}</svg></span><span class="assurance-label">${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></div>`}
function assurancePanel(d){
 const external=externalCertifications(d),manufacturer=manufacturerAssurance(d);
 const evidence=[
  ...external.map(claim=>`<article class="assurance-evidence"><strong>${esc(claim.scheme)}</strong>${claim.rating?` · ${esc(claim.rating)}`:''}<span>Scope: ${esc(claim.scope)}</span>${claim.certificate?`<span>Certificate: ${esc(claim.certificate)}</span>`:''}${claim.attribution||claim.source?`<span>Source: ${esc(claim.attribution||claim.source)}</span>`:''}<a href="${esc(claim.reference)}" target="_blank" rel="noopener noreferrer">${certificationReference(claim)} ↗</a></article>`),
  ...manufacturer.map(claim=>`<article class="assurance-evidence"><strong>Manufacturer-reported information</strong>${claim.rating?` · ${esc(claim.rating)}`:''}<span>Scope: ${esc(claim.scope)}</span><span>Source: ${esc(claim.source)}</span><a href="${esc(claim.reference)}" target="_blank" rel="noopener noreferrer">Manufacturer reference ↗</a></article>`)
 ].join('');
 const certificationTile=(label,claims,fallback)=>{
  if(!claims.length)return fallback;
  return assuranceTile(label,'See scope','supplementary','Supplementary evidence');
 };
 const fips=fipsEvidence(d);
 const cc=external.filter(claim=>/^Common Criteria$/i.test(claim.scheme));
 const status=statusInfo(d);
 const fidoTile=status.kind==='adverse'?assuranceTile('FIDO',status.label,'adverse','FIDO MDS status '+status.code):status.kind==='certified'&&!status.conflict?assuranceTile('FIDO',status.levelLabel,'fido','FIDO MDS'):assuranceTile('FIDO',status.kind==='certified'||(status.kind==='unreported'||status.kind==='unrecognised')&&status.level?status.levelLabel:status.label,status.kind==='uncertified'||status.kind==='self-asserted'?'unknown':'advisory','FIDO MDS');
 return `<section class="assurance-panel" aria-label="Certification summary"><div class="assurance-heading"><h3>Certification snapshot</h3></div><div class="assurance-grid">${fidoTile}${certificationTile('FIPS 140',fips,assuranceTile('FIPS 140',displayedFips(d),d.fips?'reported':'unknown','Catalog field'))}${certificationTile('Common Criteria',cc,assuranceTile('Common Criteria','Not reported','unknown','Supplementary evidence'))}</div>${evidence?`<details class="assurance-disclosure"><summary>Supplementary certification evidence</summary>${evidence}</details>`:''}<p class="assurance-disclaimer">Component evaluations apply only to the documented scope.</p></section>`;
}
function safeExternalUrl(value){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password}catch{return false}}


function progress(p,msg){$('progress-bar').style.width=p+'%';$('progress-label').textContent=p+'%';$('load-message').textContent=msg}
function sourceDisclosure(source){return source.details.map(([label,value])=>`<span><strong>${esc(label)}:</strong> ${esc(value)}</span>`).join('')}
function sourceMarkup(source){
 const disclosure=sourceDisclosure(source);
 const status=source.verified?`<details class="source-verification"><summary aria-label="Source verified at ingestion; show verification details"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2 20 5v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3Z"/><path d="m8 12 2.5 2.5L16 9"/></svg><span>Verified at ingestion</span></summary><div class="source-disclosure">${disclosure}</div></details>`:'';
 return `<span class="source-meta-item"><span>Catalog refreshed</span><strong>${esc(source.refreshDate)}</strong></span>${status}`;
}
function renderAboutData(data,source){
 const info=state.snapshotInfo||{},compact=info.compact||{},complete=info.complete||{},proof=info.proof||{};
 const manifest=info.kind==='compact'?complete:proof;
 const provenance=data.provenance||{};
 const recorded=info.integrityChecked
  ?{...data.verificationResults,...compact.verificationResults,...manifest.verificationResults}
  :{};
 const icons={
  shield:'<path d="M12 22C6 19 4 16 4 11V6l8-4 8 4v5c0 5-2 8-8 11Z"/><path d="m9 12 2 2 4-5"/>',
  file:'<path d="M5 3h9l5 5v13H5zM14 3v5h5m-10 6 2 2 4-4"/>',
  terminal:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 8 4 4-4 4m6 0h4"/>',
  json:'<path d="M5 3h9l5 5v13H5zM14 3v5h5M10 10H9v3l-1 1 1 1v3h1m4-8h1v3l1 1-1 1v3h-1"/>',
  book:'<path d="M12 5c-3-2-7-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  screen:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4m-3-11 2 2 4-4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.01"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  pass:'<path d="m5 12 4 4L19 6"/>',
  fail:'<path d="m6 6 12 12M18 6 6 18"/>',
  unknown:'<path d="M5 12h14"/>'
 };
 const icon=name=>`<svg class="about-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
 const isPass=value=>value===true||typeof value==='string'&&/^(pass|passed)$/i.test(value);
 const isFail=value=>value===false||typeof value==='string'&&/^(fail|failed)$/i.test(value);
 const signature=recorded.jwsSignature??recorded.signature;
 const checks=[
  ['Source signature',signature],
  ['Signing certificate path',recorded.certificatePath],
  ['Revocation',recorded.revocation],
  ['Revocation list validity',recorded.crlValidity],
  ['Freshness at ingestion',recorded.freshness??recorded.nextUpdate],
  ['Metadata validation',recorded.metadataValidation??recorded.validation]
 ];
 const failed=Object.values(recorded).some(isFail);
 const verified=source.verified&&!failed;
 const assurance=checks.filter(([,value])=>value!=null).map(([label,value])=>{
  const status=isPass(value)?'pass':isFail(value)?'fail':'unknown';
  const result=isPass(value)?'Passed':isFail(value)?'Failed':value;
  return `<div><dt>${icon(status)}${esc(label)}</dt><dd class="about-${status}">${esc(result)}</dd></div>`;
 }).join('');
 const integrity=info.integrityChecked?'Digest matched':info.integrityMismatch?'Digest mismatch':'Not verified';
 const completeIntegrity=info.kind==='compact'
  ?info.completeIntegrityChecked?'Digest matched':info.completeIntegrityError||'Not checked yet'
  :integrity;
 const freshness=source.freshness==='stale'?'Snapshot is outdated.':source.freshness==='current'?'Current':'Unavailable';
 const verificationDate=info.integrityChecked&&data.verificationTimestamp&&Number.isFinite(Date.parse(data.verificationTimestamp))
  ? new Date(data.verificationTimestamp).toLocaleDateString(undefined,{dateStyle:'medium'})
  : 'Unavailable';
 const signatureStatus=isFail(signature)?'Failed':isPass(signature)||signature==null&&source.verified?'Verified at ingestion':data.signatureValidation==='not_performed'?'Not performed':'Unverified';
 const warnings=[
  failed?'The active snapshot records a failed source check.':'',
  source.freshness==='current'?'':source.freshness==='stale'?freshness:'Snapshot freshness is unavailable.',
  info.fallback?'The preferred catalog could not be loaded. Showing the fallback.':'',
  info.integrityChecked?'':'Browser catalog integrity could not be confirmed.',
  info.completeIntegrityChecked?'':info.completeIntegrityError||''
 ].filter(Boolean);
 const digest=(label,value)=>/^[a-f0-9]{64}$/i.test(value||'')
  ?`<div class="about-evidence-row"><span>${esc(label)}</span><code>${esc(value)}</code><button type="button" data-copy-digest="${esc(value)}" aria-label="Copy ${esc(label)}">Copy</button></div>`
  :'';
 const technical=[
  ['mdstool version',manifest.mdstoolVersion||compact.mdstoolVersion],
  ['Engine identity',manifest.engineIdentity||provenance.engineIdentity],
  ['Catalog revision',manifest.catalogRevision],
  ['Enrichment revision',manifest.enrichmentRevision!=null?`${manifest.enrichmentSchema||'Enrichment'} · revision ${manifest.enrichmentRevision}`:null],
  ['Source issuance time',data.sourceIssuedAt||data.issuedAt],
  ['Verification time',verificationDate==='Unavailable'?null:data.verificationTimestamp],
  ['Catalog generation time',data.catalogRefreshedAt||data.cacheBuiltAt||data.fetchedAt],
  ['Recorded source status',data.signatureValidation],
  ['Signature algorithm',provenance.signatureAlgorithm],
  ['Manifest binding',info.kind==='compact'&&compact.catalogSha256&&compact.catalogSha256===complete.catalogSha256?'Compact and inspection evidence reference the same source catalog digest':null],
  ['Serial progression',recorded.serialProgression??recorded.serial],
  ['Transformation consistency',recorded.transformationConsistency]
 ];
 const summary=(name,label)=>`<summary>${icon(name)}<span>${label}</span>${icon('chevron')}</summary>`;
 const sample=(data.source||'sample')==='sample';
 $('about-data-content').innerHTML=`
 <section class="about-overview" aria-label="Active snapshot">
  <p>I built MDS Explorer to make FIDO Alliance metadata easier to browse, compare and understand.</p>
  <ul class="about-columns about-stats">
   <li><strong>${data.entries?.length??0}</strong><span>Authenticators</span></li>
   <li><strong>${esc(data.blobSerial??'Unavailable')}</strong><span>MDS serial</span></li>
   <li><strong class="about-verification-status ${verified?'about-pass':''}">${icon(verified?'shield':'info')}${verified?'Verified':failed?'Check failed':'Unverified'}</strong><span>Source verified at ingestion</span></li>
  </ul>
  ${warnings.length?`<ul class="about-warnings">${warnings.map(message=>`<li>${esc(message)}</li>`).join('')}</ul>`:''}
 </section>
 <section class="about-workflow">
  <h3>Preserve the source. Enrich the experience.</h3>
  <div class="about-flow">
   <div class="about-flow-stage">${icon('file')}<strong>FIDO MDS</strong><span>${sample?'Illustrative sample in use':'Official signed BLOB'}</span><small class="about-lineage-input">+ Reviewed product enrichment</small></div>
   <div class="about-flow-arrow">${icon('arrow')}</div>
   <div class="about-flow-stage about-engine">${icon('terminal')}<strong>mdstool</strong><span>My offline Rust utility.</span><small>Verify · Derive · Enrich</small></div>
   <div class="about-flow-arrow">${icon('arrow')}</div>
   <div class="about-flow-stage">${icon('screen')}<strong>Explorer</strong><span>Derived base metadata and enrichment</span></div>
  </div>
  <p class="about-enrichment-input">Explorer presents a public inspection projection of the signed source with derived presentation fields. It is not the complete signed record. Reviewed enrichment is supplementary and sits outside the FIDO signature coverage.</p>
 </section>
 <p class="about-value">Built for easier authenticator discovery, accurate vendor representation and more accessible FIDO metadata.</p>
 <details class="about-topic">${summary('shield','Verification record')}
  <div class="about-topic-body">
   <p>${verified?'The signed FIDO MDS BLOB and its certificate chain were verified offline when this catalog was built. That is historical evidence for this snapshot.':'No passing source verification is recorded for this snapshot.'} In your browser, Explorer only checks that the served files match their published SHA-256 digests; it does not reverify the signature.</p>
   <dl class="about-checks">
    <div><dt>Offline source signature</dt><dd>${esc(signatureStatus)}</dd></div>
    <div><dt>Verified at ingestion</dt><dd>${esc(verificationDate)}</dd></div>
    <div><dt>${info.kind==='compact'?'Compact catalog · browser digest':'Active catalog · browser digest'}</dt><dd>${esc(integrity)}</dd></div>
    ${info.kind==='compact'?`<div><dt>${complete.inspectionSha256?'Public inspection projection · browser digest':'Complete catalog · browser digest'}</dt><dd>${esc(completeIntegrity)}</dd></div>`:''}
    <div><dt>Catalog refreshed</dt><dd>${esc(source.refreshDate)}</dd></div>
    <div><dt>Source nextUpdate</dt><dd>${esc(catalogDate(data.nextUpdate))}</dd></div>
    <div><dt>Current freshness</dt>${source.freshness==='stale'?`<dd class="about-outdated">${icon('clock')}Snapshot outdated</dd>`:`<dd>${esc(freshness)}</dd>`}</div>
   </dl>
   <details class="about-technical">${summary('terminal','Technical evidence')}
    ${assurance?`<dl class="about-checks">${assurance}</dl>`:''}
    ${checks.some(([,value])=>value==null)?'<p>Individual verification results are only shown where recorded.</p>':''}
    <dl class="about-technical-facts">${technical.filter(([,value])=>value!=null&&value!=='').map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value??'Not recorded')}</dd></div>`).join('')}</dl>
    ${digest('Source BLOB SHA-256',provenance.blobSha256)}
    ${digest('Source trust anchor SHA-256',provenance.rootSha256)}
    ${digest('Signer certificate SHA-256',provenance.signerSha256)}
    ${(provenance.crlSha256||[]).map((value,index)=>digest(`CRL ${index+1} SHA-256`,value)).join('')}
    ${digest(complete.inspectionSha256?'Reference catalog SHA-256':'Complete derived catalog SHA-256',manifest.catalogSha256)}
    ${digest('Public inspection SHA-256',complete.inspectionSha256)}
    ${digest('Compact catalog SHA-256',compact.explorerSha256)}
    ${digest('Enrichment SHA-256',manifest.enrichmentSha256)}
   </details>
   <p class="about-usage">Use the official service for authoritative metadata. Validate authenticator attestation independently for trust decisions.</p>
  </div>
 </details>
 <details class="about-topic">${summary('json','Contributing product information')}
  <div class="about-topic-body about-contribution">
   <p>MDS Explorer is an independent project developed in my spare time. Feedback, corrections and product information from authenticator vendors and the FIDO community are welcome.</p>
   <p>Reviewed contributions supplement the original metadata and remain separately inspectable through Enrichment JSON.</p>
   <p><strong>Accountability.</strong> I am Principal Solutions Architect at HID; see my <a href="/resume/">profile</a>. MDS Explorer is an independent personal project, not an HID or FIDO Alliance service. I review and accept every enrichment contribution myself. Where I am also the contributor, as recorded in Enrichment JSON, there is no independent third-party review.</p>
   <p><strong>Coverage.</strong> ${esc(enrichmentCoverage())} Coverage is uneven while contributions remain open, and an absence of enrichment says nothing about a product.</p>
   <div class="about-contribution-actions">
    <a href="/fido-mds-explorer/contribute/">${icon('book')}Contribution guide</a>
    <a href="mailto:mds@edwardcher.online">${icon('mail')}Send feedback</a>
   </div>
   <p class="about-contribution-note">I review contributions as time permits.</p>
  </div>
 </details>`;
 $('about-data-content').querySelectorAll('[data-copy-digest]').forEach(button=>button.addEventListener('click',()=>copy(button.dataset.copyDigest,'Digest copied','about-data-status')));
}
const snapshotRoot='/fido-mds-explorer/data/';
const snapshotDirectory=name=>typeof name==='string'&&/^snapshot-[a-f0-9]{64}$/.test(name);
let activeSnapshot=null,completeCatalogPromise=null;
async function digestHex(bytes){const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}
async function snapshotJSON(path,pin){
 const response=await fetch(path,{cache:'no-store'});
 if(!response.ok)throw Error('Snapshot file unavailable');
 const bytes=await response.arrayBuffer();
 if(!/^[a-f0-9]{64}$/.test(pin||'')||await digestHex(bytes)!==pin)throw Error('Public snapshot digest mismatch');
 return JSON.parse(new TextDecoder().decode(bytes));
}
async function loadSnapshot(name,inventory){
 const pins=inventory?.snapshots?.[name];
 if(!snapshotDirectory(name)||!pins)throw Error('Snapshot is absent from public inventory');
 const ordered=Object.fromEntries(Object.entries(pins).sort(([a],[b])=>a<b?-1:a>b?1:0));
 const seal=await digestHex(new TextEncoder().encode(JSON.stringify(ordered)+'\n'));
 if(name!=='snapshot-'+seal)throw Error('Public snapshot inventory digest mismatch');
 const root=snapshotRoot+name+'/';
 const [data,manifest,completeEvidence]=await Promise.all(
  ['explorer.json','explorer-verification.json','catalog-verification.json'].map(file=>snapshotJSON(root+file,pins[file]))
 );
 const v2=manifest.explorerSchema==='mds-explorer-v2';
 const inspectionSha256=completeEvidence.inspectionSha256;
 if(completeEvidence.inspectionSchema!=='mds-public-inspection-v1'||
    !/^[a-f0-9]{64}$/.test(inspectionSha256||'')||inspectionSha256!==pins['catalog.json'])throw Error('Public inspection binding is missing');
 if(!v2||!Number.isSafeInteger(manifest.blobSerial)||
    !/^[a-f0-9]{64}$/.test(manifest.catalogSha256||'')||manifest.catalogSha256!==completeEvidence.catalogSha256||
    manifest.explorerSha256!==pins['explorer.json']||manifest.validatedAt!==completeEvidence.validatedAt||
    manifest.catalogRefreshedAt!==completeEvidence.catalogRefreshedAt||
    ![manifest.validatedAt,manifest.catalogRefreshedAt].every(value=>typeof value==='string'&&Number.isFinite(Date.parse(value))))throw Error('Compact snapshot binding failed');
 if(data.explorerSchema!==manifest.explorerSchema||data.blobSerial!==manifest.blobSerial||!Array.isArray(data.entries)||!data.entries.length||
    new Set(data.entries.map(d=>d?.id)).size!==data.entries.length||data.entries.some(d=>typeof d?.id!=='string'||!d.id||!d.raw?.metadataStatement))throw Error('Compact snapshot schema or identifiers failed');
 let enrichment=null;
 const bindings=['enrichmentSchema','enrichmentRevision','enrichmentSha256'];
 if(manifest.entryCount!==data.entries.length||manifest.source!==data.source||manifest.signatureValidation!==data.signatureValidation||
    manifest.nextUpdate!==data.nextUpdate||!['blobSha256','rootSha256'].every(key=>/^[a-f0-9]{64}$/.test(manifest[key]||''))||
    typeof manifest.signatureAlgorithm!=='string'||!manifest.signatureAlgorithm||
    bindings.some(key=>manifest[key]!==completeEvidence[key])||
    (bindings.some(key=>manifest[key]!==undefined)&&(manifest.enrichmentSchema!=='mds-enrichment-v1'||!Number.isSafeInteger(manifest.enrichmentRevision)||manifest.enrichmentRevision<1||
    !/^[a-f0-9]{64}$/.test(manifest.enrichmentSha256||''))))throw Error('Version 2 manifest binding failed');
 data.provenance={...data.provenance,blobSha256:manifest.blobSha256,rootSha256:manifest.rootSha256,signatureAlgorithm:manifest.signatureAlgorithm};
 if(Object.hasOwn(pins,'enrichment.json')){
  if(pins['enrichment.json']!==manifest.enrichmentSha256)throw Error('Public enrichment digest mismatch');
  enrichment=await snapshotJSON(root+'enrichment.json',pins['enrichment.json']);
  if(enrichment.schema!==manifest.enrichmentSchema||enrichment.revision!==manifest.enrichmentRevision||!Array.isArray(enrichment.records))throw Error('Public enrichment schema mismatch');
 }
 data.verificationTimestamp=manifest.validatedAt;data.catalogRefreshedAt=manifest.catalogRefreshedAt;
 data.snapshotEvidence={kind:'compact',compact:manifest,complete:completeEvidence,integrityChecked:true};
 activeSnapshot={root,manifest,completeEvidence,enrichment,inspectionSha256,ids:new Set(data.entries.map(d=>d.id))};completeCatalogPromise=null;
 return {data,verified:true};
}
async function loadCompleteRecord(id){
 const snapshot=activeSnapshot;if(!snapshot)throw Error('Complete snapshot is unavailable');
 if(!completeCatalogPromise)completeCatalogPromise=(async()=>{
  const response=await fetch(snapshot.root+'catalog.json',{cache:'no-store'});if(!response.ok)throw Error('Complete record catalog unavailable');
  const bytes=await response.arrayBuffer();if(await digestHex(bytes)!==snapshot.inspectionSha256)throw Error('Public inspection digest mismatch');
  const data=JSON.parse(new TextDecoder().decode(bytes));if(data.inspectionSchema!=='mds-public-inspection-v1'||data.blobSerial!==snapshot.manifest.blobSerial||!Array.isArray(data.entries)||data.entries.length!==snapshot.ids.size||
    new Set(data.entries.map(d=>d?.id)).size!==data.entries.length||data.entries.some(d=>!snapshot.ids.has(d?.id)||!d.raw?.metadataStatement))throw Error('Complete catalog schema or identifiers failed');
  if(
    ['source','signatureValidation','nextUpdate'].some(key=>data[key]!==snapshot.manifest[key])||
    ['blobSha256','rootSha256','signatureAlgorithm'].some(key=>data.provenance?.[key]!==snapshot.manifest[key])
  )throw Error('Complete catalog provenance mismatch');
  snapshot.completeIntegrityChecked=true;if(state.snapshotInfo)state.snapshotInfo.completeIntegrityChecked=true;return data;
 })();
 const data=await completeCatalogPromise;if(snapshot!==activeSnapshot)throw Error('Snapshot changed during complete record lookup');
 const record=data.entries.find(entry=>entry.id===id);if(!record)throw Error('Complete record is missing from this snapshot');return record;
}
async function loadStartupCatalog(){
 activeSnapshot=null;completeCatalogPromise=null;
 const index=await fetch(snapshotRoot+'inventory.json',{cache:'no-store'});
 if(!index.ok)throw Error('Public snapshot inventory unavailable');
 const inventory=await index.json();
 let selection;
 try{
  const pointer=await fetch(snapshotRoot+'snapshots.json',{cache:'no-store'});
  if(pointer.ok)selection=await pointer.json();
 }catch{/* The independently inventoried fallback remains available. */}
 const candidates=[selection?.active,selection?.previous,inventory.fallback];
 for(const name of new Set(candidates)){
  if(!snapshotDirectory(name))continue;
  try{
   const snapshot=await loadSnapshot(name,inventory);
   return {data:snapshot.data,catalogDigestMatches:snapshot.verified,fallback:name!==selection?.active};
  }catch{/* Try the next public snapshot. */}
 }
 throw Error('No verified public snapshot is available');
}
function sourceIdentity(raw){
 for(const kind of ['aaguid','aaid','attestationCertificateKeyIdentifiers']){
  if(raw?.[kind])return identityKey([kind,raw[kind]]);
 }
 return null;
}
function identityKey(identity){
 if(!Array.isArray(identity)||identity.length!==2)return null;
 const [kind,value]=identity;
 if((kind==='aaguid'||kind==='aaid')&&typeof value==='string'&&value)return kind+':'+value.toLowerCase();
 if(kind==='attestationCertificateKeyIdentifiers'&&Array.isArray(value)&&value.length&&value.every(id=>typeof id==='string'))return kind+':'+[...new Set(value.map(id=>id.toLowerCase()))].sort().join(',');
 return null;
}
async function inspectionRecord(d, mode, snapshot=activeSnapshot){
 if(mode==='base')return snapshot?(await loadCompleteRecord(d.id)).raw:d.raw??null;
 const hasEffective=Boolean(d.annotationProvenance||d.productName||d.tags?.length)||hasSupplementaryEvidence(d);
 if(!snapshot?.enrichment&&!hasEffective)return null;
 const full=snapshot?await loadCompleteRecord(d.id):d;
 const key=sourceIdentity(full.raw);
 const publicRecord=key&&snapshot?.enrichment?.records.find(entry=>identityKey(entry.identity)===key);
 if(publicRecord)return publicRecord;
 const annotation=reviewedAnnotation(full);
 if(annotation?.sourceFile){
  const {fields:{externalCertifications,...presentationFields},...provenance}=annotation;
  return {
   representation:'Effective presentation enrichment',
   ...provenance,
   presentationFields,
   ...(externalCertifications?{externalCertifications}:{}),
   ...(snapshot?.manifest?.enrichmentSha256?{acceptedOverlay:{
    revision:snapshot.manifest.enrichmentRevision,sha256:snapshot.manifest.enrichmentSha256
   }}:{})
  };
 }
 const certifications=externalCertifications(d), claims=manufacturerAssurance(d);
 const presentationFields={};
 if(d.productName)presentationFields.productName=d.productName;
 if(d.tags?.length)presentationFields.tags=d.tags;
 if(!annotation&&!certifications.length&&!claims.length&&!Object.keys(presentationFields).length)return null;
 const manifest=snapshot?.manifest;
 return {
  representation:'Effective presentation enrichment',
  ...annotation,
  ...(Object.keys(presentationFields).length?{presentationFields}:{}),
  ...(certifications.length?{externalCertifications:certifications}:{}),
  ...(claims.length?{manufacturerClaims:claims}:{}),
  ...(manifest?.enrichmentSha256?{acceptedOverlay:{revision:manifest.enrichmentRevision,sha256:manifest.enrichmentSha256}}:{})
 };
}
function defaultAuthenticator(entries){
 const preferred=entries.filter(d=>safeAaguid(d)==='0b8b05a4-ebd4-4b0b-8f5f-33d7b6e606ab');
 return preferred.length===1?preferred[0].id:null;
}
async function load(){
 progress(12,'Loading catalog…');
 const {data,catalogDigestMatches,fallback}=await loadStartupCatalog();
 if(fallback){
  data.snapshotEvidence.fallback=true;
  $('workspace-status').textContent='Active snapshot unavailable; using the fallback snapshot.';
 }
 state.all=data.entries.map(d=>({...d,name:displayName(d),vendor:vendorLabel(d)}));indexDuplicateNames();state.source=data.source||'sample';state.snapshotInfo=data.snapshotEvidence||null;const source=catalogSource(data,catalogDigestMatches);state.snapshotData=data;state.snapshotSource=source;state.ingestionVerified=source.verified;$('source-label').textContent=source.label;$('source-serial').textContent=data.blobSerial?'BLOB '+data.blobSerial:'';$('source-dot').textContent=source.freshness==='current'&&source.verified?'●':'⚠';$('source-dot').style.color=source.freshness==='current'&&source.verified?'#48ef9a':'#e5b954';const freshnessText=source.freshness==='current'?'Freshness current':source.freshness==='stale'?'Snapshot outdated':'Freshness unavailable';$('source-dot').title=freshnessText+' · '+source.verification;$('source-dot').setAttribute('aria-label',freshnessText+' · '+source.verification+'; show provenance');$('source-status-details').innerHTML=sourceDisclosure(source);$('source-freshness').textContent=freshnessText;$('source-freshness').setAttribute('aria-label',freshnessText);$('source-freshness').className='source-freshness '+source.freshness;$('sync-time').innerHTML=sourceMarkup(source);$('sync-time').title=source.title;renderAboutData(data,source);progress(76,'Preparing cards and filters…');const params=new URLSearchParams(location.search);workspaceReady=false;renderAlgorithmOptions();restoreWorkspace(readWorkspace());const restoredFilters=hasActiveFilters();
 // Deep-link filters are optional and can always be changed in the UI.
 const requestedType=(params.get('type')||params.get('category')||'').trim().toLowerCase();
 const typeAliases={'security-key':'Security key','security key':'Security key','security-keys':'Security key','smart-card':'Smart card','smart card':'Smart card','smart-cards':'Smart card','platform':'Platform','other':'Other','all':'all'};
 if(Object.prototype.hasOwnProperty.call(typeAliases,requestedType)){
   state.type=typeAliases[requestedType];
   document.querySelectorAll('[data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===state.type));
   if(state.type==='Security key')$('sort').value='featured';
 }
 const requestedForm=(params.get('form')||'').trim().toLowerCase();
 if(Object.prototype.hasOwnProperty.call(forms,requestedForm)){clearFilters();state.form=requestedForm;state.type=forms[requestedForm].type;state.selected=formExample(state.all,forms[requestedForm].example)}
 const requestedVendor=(params.get('vendor')||'').trim();
 if(requestedVendor && requestedVendor.length<=80) $('search').value=requestedVendor;
 const requestedAaguid=(params.get('aaguid')||'').trim().toLowerCase();const matches=state.all.filter(d=>safeAaguid(d)===requestedAaguid);const match=matches.length===1?matches[0]:null;
 if(match){clearFilters();$('search').value=requestedAaguid;state.selected=match.id}else if(params.get('shuffle')==='true'){clearFilters();state.selected=state.all[Math.floor(Math.random()*state.all.length)]?.id||null}else if(requestedAaguid){$('workspace-status').textContent='Requested AAGUID is unavailable or ambiguous in this snapshot.'}
 state.selected=state.selected||defaultAuthenticator(state.all);
 state.restoredFilters=restoredFilters&&!match&&params.get('shuffle')!=='true'&&!requestedType&&!state.form&&!requestedVendor&&hasActiveFilters();
 document.querySelectorAll('[data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===state.type));setExplorerView(initialExplorerView(params));workspaceReady=true;progress(96,'Rendering explorer…');apply();renderSelectionUI();setTimeout(()=>{$('loading').hidden=true;$('loading').style.display='none'},240)}
function updateFilterCounts(){
 const q=$('search').value.trim().toLowerCase(),lev=$('level').value,fips=$('fips').value;
 const searchPool=state.all.filter(d=>matchesSearch(d,q));
 const typePool=searchPool.filter(d=>(state.type==='all'||d.type===state.type)&&matchesForm(d));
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
 let list=state.all.filter(d=>(state.type==='all'||d.type===state.type)&&matchesForm(d)&&matchesSearch(d,q)&&matchesLevel(d,lev)&&matchesFips(d,fips)&&matchesAlgorithms(d));
 let sort=$('sort').value;list.sort((a,b)=>sort==='featured'?a.name.localeCompare(b.name):sort==='recent'?(b.updated||'').localeCompare(a.updated||''):sort==='oldest'?(a.updated||'').localeCompare(b.updated||''):sort==='vendor'?a.vendor.localeCompare(b.vendor):sort==='level'?(b.fidoLevel||'').localeCompare(a.fidoLevel||''):a.name.localeCompare(b.name));
 state.filtered=list;state.page=Math.min(state.page,Math.max(0,Math.ceil(list.length/pageSize)-1));if(!list.some(d=>d.id===state.selected))state.selected=list[0]?.id||null;syncHybridPage();
 updateFilterCounts();$('footer-count').textContent=list.length.toLocaleString()+' matching authenticators';$('result-count').textContent=list.length.toLocaleString()+' results';
 const counter=$('matching-count');if(counter)counter.textContent=list.length.toLocaleString()+' of '+state.all.length.toLocaleString()+' authenticators';
 const restored=$('restored-notice');if(restored)restored.hidden=!(state.restoredFilters&&hasActiveFilters());
 const formNotice=$('form-notice');if(formNotice){formNotice.hidden=!state.form;if(state.form)$('form-note').textContent=`${state.all.filter(matchesForm).length} authenticators ${forms[state.form].note}`}
 const notice=$('filter-empty');if(notice){notice.hidden=list.length!==0;if(!list.length){notice.textContent=fips==='reported'?'No matching authenticators have a reported catalog FIPS value. Check individual records for supplementary evidence.':lev==='L3'?'No exact FIDO L3 entries in this catalog. Try L3+ (a distinct reported level).':'No authenticators match these filters. Change or clear one or more filters.';}}
 renderDeck();renderRows();renderDetail();saveWorkspace();revealActiveRow();}

// Keep the Hybrid page on the selected record so the carousel, list and details agree.
function syncHybridPage(){const i=state.filtered.findIndex(d=>d.id===state.selected);if(i>=0)state.page=Math.floor(i/pageSize)}
function revealActiveRow(){
 if(state.view!=='hybrid'||$('stream').hidden)return;
 const row=$('rows').querySelector('tr.active');if(!row)return;
 revealInPane(row,row.closest('.table-scroll'));
 const list=$('stream').getBoundingClientRect(),r=row.getBoundingClientRect();
 if(list.top<innerHeight&&list.bottom>0&&(r.top<0||r.bottom>innerHeight))row.scrollIntoView({block:'nearest'});
}
function select(id){const region=recordRegion(document.activeElement);if(id!==state.selected)trackMds('authenticator.opened');state.selected=id;syncHybridPage();renderDeck();renderRows();renderDetail();saveWorkspace();if(region)focusRecord(region);revealActiveRow()}
// Hybrid list keyboard navigation follows the filtered order and keeps pagination in sync.
function revealInPane(item,pane){if(!item||!pane)return;const a=item.getBoundingClientRect(),b=pane.getBoundingClientRect();if(pane.scrollHeight>pane.clientHeight){if(a.top<b.top)pane.scrollTop+=a.top-b.top;else if(a.bottom>b.bottom)pane.scrollTop+=a.bottom-b.bottom;}}
function hybridJump(index){const items=state.filtered;if(!items.length)return;const i=Math.max(0,Math.min(items.length-1,index));state.page=Math.floor(i/pageSize);select(items[i].id);const row=$('rows').querySelector('tr.active');if(row)revealInPane(row,$('rows').closest('.table-scroll'));}
function hybridStep(delta){const i=state.filtered.findIndex(d=>d.id===state.selected);hybridJump((i<0?0:i)+delta)}
function hybridPage(delta){const total=Math.ceil(state.filtered.length/pageSize);if(!total)return;const target=Math.max(0,Math.min(total-1,state.page+delta));if(target===state.page)return;hybridJump(target*pageSize)}
function move(n){const i=state.filtered.findIndex(d=>d.id===state.selected);if(!state.filtered.length)return;select(state.filtered[(i+n+state.filtered.length)%state.filtered.length].id)}
const cardExitTimers=new WeakMap();
function renderDeck(){
 let list=state.filtered,idx=list.findIndex(d=>d.id===state.selected),deck=$('deck');
 $('position').textContent=list.length?(idx+1)+' / '+list.length.toLocaleString()+' · '+list[idx].name:'No matching authenticators';
 const visible=new Set();if(idx<0){deck.replaceChildren();return}
 for(let off=-3;off<=3;off++){
  let j=idx+off;if(j<0||j>=list.length)continue;
  let d=list[j],key=d.id;visible.add(key);
  let b=Array.from(deck.children).find(n=>n.dataset.id===key);
  if(!b){b=document.createElement('button');b.className='device-card';b.dataset.id=key;b.setAttribute('aria-label','Select '+d.name);if(productLink(d))b.title='Select authenticator. The product website is available in the details panel.';const status=statusInfo(d),hint=identityHint(d);b.classList.toggle('status-adverse',status.kind==='adverse');if(status.kind==='adverse')b.setAttribute('aria-label','Select '+d.name+'. Security notice: '+status.label);b.innerHTML=`<div class="vendor">${logo(d)}</div><div class="device-art" aria-hidden="true">${visual(d)}</div><span class="selection-card-mark" aria-hidden="true">✓</span><h3 title="${esc(d.fullName||d.description||d.name)}">${esc(d.name)}</h3><div class="type">${esc(d.type)}${hint?` · <span class="identity-hint">${esc(hint)}</span>`:''}</div>${signals(d)}<div class="badges"><span class="badge ${statusBadgeClass(status)}" title="${esc(status.code||'No status reported')}">${status.kind==='adverse'?'<span aria-hidden="true">⚠ </span>':''}${esc(status.badge)}</span>${hasSupplementaryEvidence(d)?'<span class="badge supplementary">Scoped evidence</span>':''}</div>`;b.onclick=e=>{if(e.shiftKey){e.preventDefault();if(e.detail<=1)toggleSelection(d);return}if(isCompactMobile()&&state.selected===key)openMobileDetails();else {select(key);focusRecord('card')}};b.ondblclick=e=>{if(!e.shiftKey&&performance.now()>=suppressClickUntil&&!isCompactMobile()){e.preventDefault();openRecordJson(d,'card')}};deck.append(b)}
  clearTimeout(cardExitTimers.get(b));
  cardExitTimers.delete(b);
  b.classList.toggle('in-selection',!!safeAaguid(d)&&entraSelection.has(safeAaguid(d)));
  b.classList.toggle('center',off===0);
  b.tabIndex=off===0?0:-1;
  b.style.zIndex=String(10-Math.abs(off));
  b.style.opacity=String(1-Math.abs(off)*.18);
  b.style.pointerEvents='auto';
  b.style.transform=`translateX(calc(-50% + ${off*77}%)) rotateY(${-off*16}deg) scale(${1-Math.abs(off)*.12})`;
 }
 // A card that returns before its fade finishes keeps its DOM node and focus.
 for(const card of deck.children){
  if(visible.has(card.dataset.id)||cardExitTimers.has(card))continue;
  card.classList.remove('center');
  card.style.opacity='0';
  card.style.zIndex='0';
  card.style.pointerEvents='none';
  card.tabIndex=-1;
  cardExitTimers.set(card,setTimeout(()=>card.remove(),550));
 }
}
function openRecordJson(d,regionHint=null){
 if(!d||document.querySelector('dialog[open]'))return;
 const region=regionHint||recordRegion(document.activeElement);
 if(d.id!==state.selected)select(d.id);
 openInspection(d,'base',region?{region,id:d.id}:null);
}
function renderRows(){let list=state.filtered.slice(state.page*pageSize,(state.page+1)*pageSize);$('rows').innerHTML=list.map(d=>`<tr tabindex="${d.id===state.selected?0:-1}" data-id="${esc(d.id)}" class="${d.id===state.selected?'active':''} ${safeAaguid(d)&&entraSelection.has(safeAaguid(d))?'in-selection':''} ${statusInfo(d).kind==='adverse'?'status-adverse':''}"><td><strong>${esc(d.name)}</strong>${safeAaguid(d)&&entraSelection.has(safeAaguid(d))?' <span class="row-selection-mark" aria-label="In selection">✓</span>':''}<br><small>${esc(d.vendor)}${identityHint(d)?` · <span class="identity-hint">${esc(identityHint(d))}</span>`:''}</small>${hasSupplementaryEvidence(d)?'<small class="row-supplementary">Scoped evidence</small>':''}</td><td>${esc(d.type)}</td><td>${(s=>s.kind==='certified'&&!s.conflict&&(s.level||CERTIFIED_STATUS.get(s.code))?esc(s.levelLabel):`<span class="status-cell ${statusBadgeClass(s)}" title="${esc(s.code||'No status reported')}">${s.kind==='adverse'?'<span aria-hidden="true">⚠ </span>':''}${esc(s.kind==='adverse'?s.label:s.badge)}</span>`)(statusInfo(d))}</td><td>${esc(displayedFips(d))}</td><td>${date(d.updated)}</td></tr>`).join('');$('rows').querySelectorAll('tr').forEach(r=>{r.onclick=e=>{const d=state.all.find(x=>x.id===r.dataset.id);if(e.shiftKey){if(e.detail<=1)toggleSelection(d);return}if(d.id!==state.selected)trackMds('authenticator.opened');state.selected=d.id;renderDeck();renderDetail();$('rows').querySelectorAll('tr').forEach(x=>{x.classList.toggle('active',x===r);x.tabIndex=x===r?0:-1});saveWorkspace();focusRecord('row')};r.ondblclick=e=>{if(!e.shiftKey)openRecordJson(state.all.find(x=>x.id===r.dataset.id),'row')}});$('page-label').textContent=`Page ${state.page+1} of ${Math.max(1,Math.ceil(state.filtered.length/pageSize))}`;$('page-prev').disabled=state.page===0;$('page-next').disabled=(state.page+1)*pageSize>=state.filtered.length}
function row(k,v){return `<dl class="kv"><dt>${esc(k)}</dt><dd>${esc(v??'Not provided')}</dd></dl>`}
// Transports come only from the signed authenticatorGetInfo; attachmentHint is a separate field.
const stringList=value=>Array.isArray(value)?value.filter(item=>typeof item==='string'&&item):null;
function signedTransports(d){const values=stringList(d.raw?.metadataStatement?.authenticatorGetInfo?.transports);return values?.length?values.join(', '):'Not reported in authenticatorGetInfo'}
function attachmentHints(d){const values=stringList(d.raw?.metadataStatement?.attachmentHint);return values?.length?values.join(', '):'Not reported'}
// Distinguish records that share a display name by a stable source identifier.
let duplicateNames=new Map();
function indexDuplicateNames(){duplicateNames=new Map();for(const d of state.all){const key=d.name.toLowerCase();duplicateNames.set(key,(duplicateNames.get(key)||0)+1)}}
// One identifier presentation for carousel, Hybrid and details: shortened AAGUID where one
// exists, the AAID for legacy UAF records, and the last status change only to separate
// otherwise indistinguishable records that share a name.
function recordIdentifier(d){
 if(safeAaguid(d))return {kind:'AAGUID',full:safeAaguid(d),short:safeAaguid(d).slice(0,8)};
 if(recordAaid(d))return {kind:'AAID',full:recordAaid(d),short:recordAaid(d)};
 const keys=d.raw?.attestationCertificateKeyIdentifiers;
 if(Array.isArray(keys)&&typeof keys[0]==='string')return {kind:'Key ID',full:keys[0],short:keys[0].slice(0,8)};
 return null;
}
function identityHint(d){
 const id=recordIdentifier(d);
 if(id)return id.kind+' '+id.short;
 return (duplicateNames.get(String(d.name||'').toLowerCase())||0)>1?'Status change '+date(d.updated):'';
}
function statusChip(d,always=false){const s=statusInfo(d);if(!always&&s.allowlist&&!s.conflict&&s.kind!=='advisory')return '';return `<span class="badge ${statusBadgeClass(s)}" title="${esc(s.code||'No status reported')}">${s.kind==='adverse'?'<span aria-hidden="true">⚠ </span>':''}${esc(s.badge)}</span>`}
function statusNotice(d){
 const s=statusInfo(d);
 if(s.kind==='adverse')return `<div class="status-notice status-notice-adverse" role="note"><strong><span aria-hidden="true">⚠</span> Security notice: ${esc(s.label)}</strong><p>The latest FIDO MDS status report is <code>${esc(s.code)}</code> (last status change ${esc(date(d.updated))}). This record stays discoverable for research and denylist use and is excluded from generated allowlists.</p>${s.conflict?`<p>${esc(s.conflict)}</p>`:''}</div>`;
 if(s.kind==='unrecognised'||s.kind==='unreported')return `<div class="status-notice status-notice-advisory" role="note"><strong>${esc(s.label)}</strong><p>${esc(s.reason)}</p></div>`;
 if(s.conflict||s.kind==='advisory')return `<div class="status-notice status-notice-advisory" role="note"><strong>${esc(s.kind==='advisory'?'Update available':'Status and level differ')}</strong><p>${esc(s.conflict||'FIDO MDS reports UPDATE_AVAILABLE. Check the vendor’s update guidance.')}</p></div>`;
 return '';
}
function algorithmRow(d){return `<section class="algorithm-capability-card"><h3>Reported authentication algorithms</h3><p>${esc(algorithmDescription(d))}</p></section>`}
// Prefer explicit CTAP transports; use MDS attachment hints only when absent.
function reportsCardNfc(d){
 if(d.type!=='Smart card')return false;
 const m=d.raw?.metadataStatement;
 const t=m?.authenticatorGetInfo?.transports;
 const h=m?.attachmentHint;
 return Array.isArray(t)&&t.length?t.includes('nfc'):Array.isArray(h)&&h.includes('nfc');
}
// Metadata says what a maker declares. What that means for a sign-in is KeyUnfold Reader's subject, so this only leads there.
function practiceNote(d){return (d.type==='Security key'||d.type==='Smart card')&&(d.protocols||[]).some(p=>/fido2|ctap2|fido_2/i.test(p))?`<p class="kv-note practice-note">These are the maker’s declarations. <a href="/workbench/keyunfold/?card=fido">Question a simulated key in KeyUnfold Reader ↗</a> to see which of them still need proof before you rely on them.</p>`:''}
function deploymentNote(d){return reportsCardNfc(d)?`<details class="deployment-note"><summary><svg class="deployment-nfc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 9a4 4 0 0 1 0 6M9 6a8 8 0 0 1 0 12M13 3a12 12 0 0 1 0 18"/><circle cx="2" cy="12" r=".7"/></svg><span>Using contactless cards<small>NFC reader requirements</small></span><svg class="deployment-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><p>If your computer does not have compatible built-in NFC support, an external FIDO2-compatible contactless reader may be required.</p><p>Check reader, card, operating system and browser compatibility before deployment.</p><p>Reader example: <a href="https://www.hidglobal.com/products/omnikey-se-plug" target="_blank" rel="noopener noreferrer">HID OMNIKEY SE Plug ↗</a></p></details>`:''}

const inspectionIcons={
 base:'<path d="M12 22C6 19 4 16 4 11V6l8-4 8 4v5c0 5-2 8-8 11Z"/><path d="m9 12 2 2 4-5"/>',
 enrichment:'<path d="m2 10 5-6h10l5 6H2Zm2 5h16m-14 5h12"/>',
 json:'<path d="M9 3H7a2 2 0 0 0-2 2v4a3 3 0 0 1-3 3 3 3 0 0 1 3 3v4a2 2 0 0 0 2 2h2m6-18h2a2 2 0 0 1 2 2v4a3 3 0 0 0 3 3 3 3 0 0 0-3 3v4a2 2 0 0 1-2 2h-2"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 link:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 6a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'
};
function inspectionIcon(mode){
 return `<svg class="inspection-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inspectionIcons[mode]}</svg>`;
}
const inspectionTitle=mode=>mode==='base'?'Base metadata JSON':'Enrichment JSON';
let inspectionMode='base';
function inspectionPanel(d){
 const isBase=inspectionMode==='base';
 const snapshot=state.snapshotData, manifest=state.snapshotInfo?.complete||state.snapshotInfo?.proof;
 const annotation=d.annotationProvenance, hasPublic=Boolean(activeSnapshot?.enrichment);
 const hasEffective=Boolean(annotation||d.productName||d.tags?.length)||hasSupplementaryEvidence(d);
 const heading=inspectionTitle(inspectionMode);
 const lineage=isBase
  ?(state.source==='sample'?'Illustrative source record.':activeSnapshot?.inspectionSha256?(state.ingestionVerified?'Public inspection projection of the FIDO MDS entry. The source BLOB was verified at ingestion. Some signed fields are intentionally excluded.':'Public inspection projection. Source signature verification is unavailable. Some signed fields are intentionally excluded.'):state.ingestionVerified?'Derived from the verified FIDO MDS BLOB.':'Derived source metadata. Signature verification is unavailable.')
  :(hasPublic?'Accepted public overlay records and effective presentation information are identified in the inspector.':hasEffective?'Effective presentation enrichment. The accepted overlay is held separately.':'No supplementary information has been contributed for this authenticator.');
 const facts=isBase
  ?[['Source',state.source==='sample'?'Illustrative sample':'FIDO Alliance Metadata Service'],['BLOB serial',snapshot?.blobSerial],['Verification',state.ingestionVerified?'Recorded at ingestion':null]]
  :[['Attribution',hasPublic?'Reviewed public enrichment':annotation?.sourceFile?.filename||annotation?.source||null],['Snapshot enrichment revision',manifest?.enrichmentRevision]];
 return `<div class="inspection-heading"><h3>${inspectionIcon(inspectionMode)}${heading}</h3>
 <button class="inspection-open" id="${isBase?'view-raw':'view-enrichment'}" type="button" aria-label="View ${heading}" title="View ${heading}" aria-haspopup="dialog">${inspectionIcon('json')}</button></div>
 <p>${esc(lineage)}</p>
 <dl>${facts.filter(([,value])=>value!=null).map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}
function metadataInspection(d){
 const title=mode=>mode==='base'?'Base metadata':'Enrichment';
 const selector=(mode,source)=>`<button type="button" data-inspection="${mode}" aria-pressed="${mode===inspectionMode}" aria-controls="inspection-panel">${inspectionIcon(mode)}<strong>${title(mode)}</strong><span>${source}</span></button>`;
 return `<div class="inspection-select" role="group" aria-label="Inspect metadata sources">${selector('base','FIDO MDS')}${selector('enrichment','MDS Explorer')}</div><section id="inspection-panel" class="inspection-panel" data-source="${inspectionMode}">${inspectionPanel(d)}</section>`;
}
function bindMetadataInspection(d){
 const panel=$('inspection-panel');
 const selectors=[...$('detail-content').querySelectorAll('[data-inspection]')];
 const bindView=()=>{
  const control=panel.querySelector('button');
  control.onclick=()=>{
   control.focus({preventScroll:true});
   openInspection(d,inspectionMode,{element:control});
  };
 };
 for(const button of selectors)button.onclick=()=>{
  inspectionMode=button.dataset.inspection;
  for(const option of selectors)option.setAttribute('aria-pressed',String(option===button));
  panel.dataset.source=inspectionMode;
  panel.innerHTML=inspectionPanel(d);
  bindView();
 };
 bindView();
}
function renderDetail(){let d=state.all.find(d=>d.id===state.selected);if(!d){$('detail-content').innerHTML='<p>No authenticator selected.</p>';return}const annotation=reviewedAnnotation(d);let tabs=['Overview','Capabilities','Certification','Metadata'];const status=statusInfo(d),statusText=status.label+(status.code?' ('+status.code+')':'');let content=state.tab==='Overview'?`${statusNotice(d)}<div class="detail-section"><h3>What it is</h3><p>${esc(d.description||'Metadata record for this authenticator. Further product information is not provided.')}</p></div><div class="detail-section"><h3>At a glance</h3>${row('Device category',d.type)}${row('Transports',signedTransports(d))}${row('Attachment hints',attachmentHints(d))}${row('FIDO status',statusText)}${row('FIDO level',status.levelLabel)}${row('Catalog FIPS',displayedFips(d))}${row('Supplementary evidence',hasSupplementaryEvidence(d)?'See scope':'Not reported')}</div>${deploymentNote(d)}${assurancePanel(d)}${verificationPanel(d)}`:state.tab==='Capabilities'?`<div class="detail-section"><h3>Authenticator capabilities</h3>${row('Protocols',(d.protocols||[]).join(', ')||'Not provided')}${row('Transports',signedTransports(d))}${row('Attachment hints',attachmentHints(d))}${verificationPanel(d)}${algorithmRow(d)}${row('Key protection',pretty(d.keyProtection||[])||'Not provided')}${row('Device category',d.type)}<p class="kv-note">Transports come from the signed authenticatorGetInfo. Attachment hints are a separate metadata field. Device category is a derived presentation grouping, not a FIDO metadata field.</p>${practiceNote(d)}</div>`:state.tab==='Certification'?`${statusNotice(d)}<div class="detail-section"><h3>Certification and assurance</h3>${row('FIDO status',statusText)}${row('FIDO level',status.levelLabel)}${row('Last status change',date(d.updated))}${row('Catalog FIPS',displayedFips(d))}${row('Supplementary evidence',hasSupplementaryEvidence(d)?'See scope':'Not reported')}${assurancePanel(d)}`:`<div class="detail-section"><h3>Metadata identifiers</h3>${row('AAGUID',d.aaguid||'Not provided')}${recordAaid(d)?row('AAID',recordAaid(d)):''}${row('Last status change',date(d.updated))}${row('Authoritative metadata source',state.source==='sample'?'Illustrative sample':'FIDO Alliance Metadata Service')}${row('Active source BLOB',state.snapshotData?.blobSerial?`BLOB ${state.snapshotData.blobSerial}`:'Not reported')}${row('External certification evidence',externalCertifications(d).length?'See Certification':'Not reported')}</div><div class="detail-section"><h3>Presentation enrichment</h3><p>${esc(enrichmentSummary(annotation)||(d.annotationProvenance?.sourceFile?.filename ? 'Contribution file '+d.annotationProvenance.sourceFile.filename+'.' : 'No enrichment fields recorded for this authenticator.'))}</p>${enrichmentAccountability(d)}</div>`;
$('detail-content').className='';$('detail-content').innerHTML=`<div class="detail-head"><h2>${esc(d.name)}</h2><div class="detail-identity"><div class="detail-manufacturer">${logo(d)||`<span class="vendor-unknown">${esc(d.vendor)}</span>`}</div><div class="detail-device-type">${esc(d.type)} authenticator</div>${(id=>id?`<div class="detail-identifier">${esc(id.kind)} <code>${esc(id.full)}</code></div>`:'')(recordIdentifier(d))}</div>${productLink(d)?`<a class="product-page-link overview-product-link" href="${esc(productLink(d))}" target="_blank" rel="noopener noreferrer">Product website ↗</a>`:''}</div><div class="hero-art" aria-hidden="true">${visual(d)}</div><div class="tabs">${tabs.map(t=>`<button data-tab="${t}" aria-pressed="${state.tab===t}" class="${state.tab===t?'active':''}">${t}</button>`).join('')}</div>${content}<div class="detail-actions"><button id="selection-toggle" title="Add or remove this authenticator from your current selection">${safeAaguid(d)&&entraSelection.has(safeAaguid(d))?'✓ In your selection':'+ Add to selection'}</button></div><details class="developer-actions" ${hoodOpen?'open':''}><summary>Under the hood</summary>${metadataInspection(d)}<div class="inspection-copy"><button id="copy-aaguid" ${safeAaguid(d)?'':'disabled'}>${inspectionIcon('copy')}Copy AAGUID</button><button id="copy-link" ${safeAaguid(d)&&state.all.filter(x=>safeAaguid(x)===safeAaguid(d)).length===1?'':'disabled'}>${inspectionIcon('link')}Copy authenticator link</button></div><p id="detail-copy-status" class="copy-status" role="status"></p></details><p class="note">${state.source==='sample'?'Illustrative entries: no certification claims are verified.':state.ingestionVerified?'Source signature verification was recorded at ingestion. The browser does not independently verify the BLOB or attestation chains. Do not use this viewer for authentication trust decisions.':'Metadata provided for exploration. Cryptographic signature and certificate-chain validation have not been completed; do not use this viewer for authentication trust decisions.'}</p>`;$('detail-content').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;renderDetail();$('detail-content').querySelector('[data-tab][aria-pressed=true]').focus({preventScroll:true});saveWorkspace()});$('copy-aaguid').onclick=()=>copy(d.aaguid,'AAGUID copied','detail-copy-status');const hood=$('detail-content').querySelector('.developer-actions');hood.addEventListener('toggle',()=>{if(hood.isConnected){hoodOpen=hood.open;saveWorkspace()}});$('copy-link').onclick=()=>{const u=new URL('/fido-mds-explorer/',location.origin);u.searchParams.set('aaguid',safeAaguid(d));copy(u.href,'Authenticator link copied','detail-copy-status')};$('selection-toggle').onclick=()=>toggleSelection(d);bindMetadataInspection(d)}
async function copy(s,label='Copied',statusId=null){const status=statusId?$(statusId):$('raw-dialog').open?$('json-copy-status'):$('workspace-status');try{await navigator.clipboard.writeText(s);status.textContent=label}catch{status.textContent='Could not copy. Clipboard access is unavailable.'}}
function initialExplorerView(params){const explicit=params.get('view');if(['focus','hybrid'].includes(explicit))return explicit;try{const saved=localStorage.getItem('mds-view-preference');if(['focus','hybrid'].includes(saved))return saved}catch{}return window.matchMedia('(min-width:820px) and (min-height:600px)').matches?'hybrid':'focus'}
function setExplorerView(view){state.view=view;document.querySelectorAll('button[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});$('stream').hidden=view!=='hybrid';$('stage').dataset.view=view;if(view==='hybrid'&&state.filtered.length){syncHybridPage();renderRows();revealActiveRow()}}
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
$('search').addEventListener('input' ,()=>{state.page=0;apply();clearTimeout(searchTimer);if($('search').value.trim())searchTimer=setTimeout(()=>trackMds(state.filtered.length?'search.completed':'search.no_results'),700)});$('sort').onchange=apply;$('level').onchange=()=>{apply();trackMds('certification.filtered')};$('fips').onchange=apply;document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{trackMds('platform.filtered');state.form=null;state.type=b.dataset.type;document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active',x===b));state.page=0;apply()});document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>{setExplorerView(b.dataset.view);try{localStorage.setItem('mds-view-preference',state.view)}catch{}renderDeck()});$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('shuffle').onclick=()=>{if(state.filtered.length)trackMds('shuffle.used');if(state.filtered.length)select(state.filtered[Math.floor(Math.random()*state.filtered.length)].id)};$('page-prev').onclick=()=>{state.page--;renderRows()};$('page-next').onclick=()=>{state.page++;renderRows()};
// A restored workspace stays visible until the visitor changes or clears its filters.
for(const type of ['input','change','click'])document.querySelector('.mds-workbench')?.addEventListener(type,e=>{if(e.target.closest?.('#sort,#guide-open,#reset-workspace,button[data-view],#selection-open'))return;if(type!=='click'||e.target.closest?.('[data-type],[data-remove-algorithm],[data-clear-algorithms]'))state.restoredFilters=false},true);
$('form-clear').onclick=()=>{state.form=null;state.page=0;const url=new URL(location.href);url.searchParams.delete('form');history.replaceState(history.state,'',url);apply();document.querySelector('[data-type].active')?.focus()};
$('restored-clear').onclick=()=>{clearFilters();state.restoredFilters=false;apply();$('search').focus()};
// Static deployments (including GitHub Pages) have no writable Python API.
// Snapshot changes are managed through the validated Online importer.
const isStaticDeployment = true; // Zola/GitHub Pages distribution has no write API
if(isStaticDeployment){
  for(const id of ['resync','import-blob']){
    const button=$(id);button.disabled=true;
    button.setAttribute('aria-disabled','true');
    button.title='Public static hosting uses an approved catalog snapshot.';
  }
  const syncNote=document.createElement('button');
  syncNote.className='static-cache-note';
  syncNote.type='button';syncNote.id='about-data-open';syncNote.setAttribute('aria-haspopup','dialog');syncNote.setAttribute('aria-label','About MDS Explorer');syncNote.setAttribute('aria-controls','about-data-dialog');
  syncNote.textContent='About the data';syncNote.onclick=()=>{if(state.snapshotData&&state.snapshotSource)renderAboutData(state.snapshotData,state.snapshotSource);else $('about-data-content').innerHTML='<p role="status">Loading the active snapshot evidence…</p>';$('about-data-status').textContent='';$('about-data-content').scrollTop=0;$('about-data-dialog').showModal()};
  $('sync-time').insertAdjacentElement('afterend',syncNote);
}
$('about-data-close').onclick=()=>$('about-data-dialog').close();$('about-data-dialog').addEventListener('click',event=>{if(event.target===$('about-data-dialog'))$('about-data-dialog').close()});
$('close-raw').onclick=()=>$('raw-dialog').close();$('copy-raw').onclick=()=>copy(JSON.stringify(jsonData,null,2),'Full JSON copied');let hybridPendingG=false;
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

function safeAaguid(d){return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(d?.aaguid||'')?d.aaguid.toLowerCase():null}
function entraItems(){return [...entraSelection].map(([id,cached])=>state.all.find(d=>safeAaguid(d)===id)||cached).sort((a,b)=>a.name.localeCompare(b.name))}
// Export-time revalidation: resolve each saved AAGUID against the loaded catalog and
// apply the status policy here, independently of what the selection UI allowed.
function exportAssessment(){
 const included=[],excluded=[];
 for(const [id,cached] of entraSelection){
  const matches=state.all.filter(d=>safeAaguid(d)===id);
  if(matches.length!==1){excluded.push({id,d:matches[0]||cached||null,status:null,reason:matches.length?'This AAGUID matches more than one record in the active snapshot.':'This AAGUID is absent from the active snapshot.'});continue}
  const d=matches[0],status=statusInfo(d);
  (status.allowlist?included:excluded).push({id,d,status,reason:status.reason||''});
 }
 const byName=(a,b)=>String(a.d?.name||a.id).localeCompare(String(b.d?.name||b.id));
 return {included:included.sort(byName),excluded:excluded.sort(byName)};
}
function entraRestriction(){return $('entra-restriction')?.value==='block'?'block':'allow'}
function entraPayload(assessment=exportAssessment()){
 const entry=({id,d,status,reason},eligible)=>({aaguid:id,product:d?.name||null,manufacturer:d?.vendor||null,deviceType:d?.type||null,fidoCertificationLevel:d?.fidoLevel||null,mdsStatus:d?.status||null,statusCategory:status?.kind||'unresolved',metadataDate:d?.updated||null,allowlistEligible:eligible,...(eligible?{}:{exclusionReason:reason})});
 return {format:'fido-aaguid-inventory',version:1,source:state.ingestionVerified?'FIDO MDS explorer cache (BLOB verified at ingestion)':'FIDO MDS explorer cache (not cryptographically verified)',exportedAt:new Date().toISOString(),statusPolicy:'Records with an adverse, missing, unrecognised or unresolved FIDO MDS status are not allowlist-eligible.',authenticators:[...assessment.included.map(x=>entry(x,true)),...assessment.excluded.map(x=>entry(x,false))]};
}
function entraGraph(assessment=exportAssessment()){
 const block=entraRestriction()==='block';
 const listed=block?[...assessment.included,...assessment.excluded.filter(x=>x.status)]:assessment.included;
 const omitted=assessment.excluded.length-(block?assessment.excluded.filter(x=>x.status).length:0);
 return {note:'REVIEW ONLY. Example PATCH fragment for an existing passkey profile. Merge with tenant settings; never replace passkeyProfiles or aaGuids blindly.'+(omitted?` ${omitted} selected AAGUID${omitted===1?' was':'s were'} excluded; see the export dialog.`:''),keyRestrictions:{isEnforced:true,enforcementType:block?'block':'allow',aaGuids:listed.map(x=>x.id)}};
}
function exportOutput(){
 const assessment=exportAssessment(),format=exportFormat();
 if(format==='graph'){const body=entraGraph(assessment);return {assessment,text:JSON.stringify(body,null,2),count:body.keyRestrictions.aaGuids.length}}
 if(format==='json'){const body=entraPayload(assessment);return {assessment,text:JSON.stringify(body,null,2),count:body.authenticators.length}}
 return {assessment,text:assessment.included.map(x=>x.id).join('\n'),count:assessment.included.length};
}
function entraDownload(filename,content,mime){const blob=new Blob([content],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function openEntra(){if(!entraSelection.size)return;closeSelectionDrawer();renderEntra();$('entra-dialog').showModal()}
function exportDestination(){return document.querySelector('input[name="export-destination"]:checked')?.value||'entra'}
function exportFormat(){return exportDestination()==='entra'?'graph':$('entra-format').value}
function renderEntra(){const items=entraItems(),output=exportOutput(),{excluded}=output.assessment,format=exportFormat(),generic=exportDestination()==='generic',block=!generic&&entraRestriction()==='block';$('entra-count').textContent=items.length+' selected authenticator'+(items.length===1?'':'s');$('entra-items').innerHTML=items.length?items.map(d=>`<div class="entra-item${statusInfo(d).kind==='adverse'?' status-adverse':''}"><div><strong>${esc(d.name)}</strong>${statusChip(d)}<small>${esc(d.vendor)} · ${esc(d.aaguid)}</small></div><button data-remove="${esc(safeAaguid(d))}" aria-label="Remove ${esc(d.name)}">Remove</button></div>`).join(''):'<p>No valid AAGUIDs selected.</p>';$('entra-items').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{entraSelection.delete(b.dataset.remove);renderEntra();refreshSelection()});$('generic-format-wrap').hidden=!generic;$('entra-restriction-wrap').hidden=generic;const notice=$('export-exclusions');const listed=excluded.filter(x=>!(block&&x.status));notice.hidden=!excluded.length;notice.className='export-exclusions'+(format==='json'||block?' export-exclusions-info':'');notice.innerHTML=!excluded.length?'':format==='json'?`<strong>${excluded.length} not allowlist-eligible.</strong> The inventory keeps ${excluded.length===1?'this record':'these records'} with <code>allowlistEligible: false</code> and the reason, for research and denylist use.`:block&&!listed.length?`<strong>Block list:</strong> models with an adverse FIDO MDS status are included.`:`<strong>${listed.length} excluded from this ${block?'block list':'allowlist'}:</strong><ul>${listed.map(x=>`<li><span>${esc(x.d?.name||x.id)}</span> <code>${esc(x.id)}</code> — ${esc(x.reason)}</li>`).join('')}</ul>`;$('export-caution').innerHTML=generic?'<strong>Portable inventory only:</strong> This export is a reference template, not a ready-to-import configuration. Your identity provider may require changes to field names, structure, supported restrictions, or additional values. Review and adapt it before use. The plain-text list contains allowlist-eligible AAGUIDs only. MDS records do not guarantee registration compatibility.':'<strong>Review before applying:</strong> Graph preview is an illustrative fragment, not a complete request body. Read the existing passkey profile and merge AAGUIDs; never overwrite other profiles or restrictions. Allow lists exclude models with an adverse, missing or unrecognised FIDO MDS status. MDS presence does not establish Entra registration compatibility. AAGUIDs restrict authenticator models, not individual devices.';$('entra-preview').textContent=output.text;$('entra-copy').disabled=$('entra-download').disabled=!output.count;return output}

$('entra-close').onclick=()=>$('entra-dialog').close();$('entra-format').onchange=renderEntra;document.querySelectorAll('input[name="export-destination"]').forEach(el=>el.onchange=renderEntra);$('entra-restriction').onchange=renderEntra;$('entra-copy').onclick=()=>{const output=renderEntra();if(output.count)copy(output.text,'Export copied','entra-copy-status')};$('entra-download').onclick=()=>{const output=renderEntra();if(!output.count)return;trackMds('reference.exported');const f=exportFormat();entraDownload((f==='graph'?'entra-passkey-graph-preview':'fido-aaguids-'+f)+(f==='txt'?'.txt':'.json'),output.text,f==='txt'?'text/plain':'application/json')};$('entra-clear').onclick=()=>{entraSelection.clear();renderEntra();refreshSelection()};

// Session-only selection workspace: named groups and non-destructive exports.
function renderSelectionUI(){
 const count=entraSelection.size;
 $('selection-badge').textContent=count+'/'+MAX_SELECTION;
 $('selection-drawer-count').textContent=count+'/'+MAX_SELECTION;
 $('selection-export-count').textContent=count?'('+count+')':'';
 $('selection-export').disabled=!count;
 const group=$('selection-group');group.innerHTML=[...selectionGroups.keys()].map(name=>`<option value="${esc(name)}" ${name===activeSelectionGroup?'selected':''}>${esc(name)}</option>`).join('');
 $('selection-items').innerHTML=count?entraItems().map(d=>`<div class="selection-item${statusInfo(d).kind==='adverse'?' status-adverse':''}"><div class="selection-item-icon">${visual(d)}</div><div class="selection-item-body"><strong>${esc(d.name)}</strong>${statusChip(d)}<small>${esc(d.vendor)} · ${esc(d.type)}</small><code>${esc(safeAaguid(d))}</code></div><button class="selection-remove" data-selection-remove="${esc(safeAaguid(d))}" title="Remove from selection" aria-label="Remove ${esc(d.name)}">✕</button></div>`).join(''):'<div class="selection-empty"><div class="selection-empty-icon">▤</div><strong>No authenticators selected yet</strong><p>Browse the explorer and choose “Add to selection” on an authenticator to build a reference group.</p></div>';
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
function setJsonMode(mode,focus=true){
 const raw=mode==='raw', none=jsonData===null, empty=!raw&&none;
 $('json-empty').hidden=!empty;$('json-null').hidden=!(raw&&none);
 $('json-tree').hidden=raw||empty;$('json-raw').hidden=!raw||none;$('json-toolbar').hidden=raw||empty;
 $('json-path').hidden=raw||empty;$('copy-path').hidden=raw||empty;$('copy-value').hidden=raw||empty;
 $('copy-raw').hidden=none;document.querySelector('.json-footer').hidden=none;
 $('json-help').hidden=none;
 $('json-help').textContent=raw?'Raw JSON · read-only · select text or copy the complete document · Esc/q closes':'j/k move · h/l collapse/expand · Enter toggle · / or s search · n/N matches · g/G first/last · y value · Y node · p path · Esc back/close · q close';
 $('json-view-tree').classList.toggle('active',!raw);$('json-view-raw').classList.toggle('active',raw);
 $('json-view-tree').setAttribute('aria-pressed',String(!raw));$('json-view-raw').setAttribute('aria-pressed',String(raw));
 if(focus)(raw?(none?$('json-null'):$('json-raw')):empty?$('json-empty'):$('json-tree')).focus({preventScroll:true});
}
$('json-view-tree').onclick=()=>setJsonMode('tree');
$('json-view-raw').onclick=()=>setJsonMode('raw');
let jsonReturnFocus=null;
$('raw-dialog').addEventListener('close',()=>{const saved=jsonReturnFocus;jsonReturnFocus=null;jsonInspection=null;if(!saved)return;if(saved.region&&state.selected===saved.id&&focusRecord(saved.region==='row'&&state.view!=='hybrid'?'card':saved.region))return;if(saved.element?.isConnected&&saved.element.getClientRects().length)saved.element.focus({preventScroll:true});else focusRecord('card')});
let jsonInspection=null;
const jsonSourceButtons=[...document.querySelectorAll('[data-json-source]')];
function setJsonDocument(data){
 jsonData=data;
 jsonNodes=[];
 jsonBuild(data);
 jsonCollapsed=new Set(jsonNodes.filter(node=>node.depth===1&&node.children.length).map(node=>node.id));
 jsonActive=0;
 jsonMatchIndex=-1;
 $('json-search').value='';
 $('json-copy-status').textContent='';
 $('json-raw').textContent=JSON.stringify(data,null,2);
 jsonRender();
 $('json-tree').scrollTop=0;
 $('json-raw').scrollTop=0;
}
const PROJECTION_NOTICE='Public inspection projection, not the complete signed record. Intentionally excluded: statusReports and timeOfLastStatusChange (the latest status appears under Certification), attestation root certificates, embedded icons and logos, and other statement fields. Consult the official FIDO MDS for the complete entry.';
async function showInspectionSource(mode){
 const request={record:jsonInspection.record,snapshot:activeSnapshot};
 jsonInspection=request;
 $('json-dialog-title').textContent=inspectionTitle(mode);
 for(const button of jsonSourceButtons)button.setAttribute('aria-pressed',String(button.dataset.jsonSource===mode));
 $('json-document').hidden=true;
 const status=$('json-source-status');
 status.textContent='Loading record…';
 status.hidden=false;
 try{
  const data=await inspectionRecord(request.record,mode,request.snapshot);
  if(jsonInspection!==request||!$('raw-dialog').open)return;
  if(request.snapshot!==activeSnapshot)throw Error('The active catalog changed. Reopen the inspector.');
  if(data==null&&mode==='base'){
   status.textContent='Base metadata is unavailable for this authenticator.';
   return;
  }
  setJsonDocument(data);
  setJsonMode($('json-view-raw').getAttribute('aria-pressed')==='true'?'raw':'tree',false);
  $('json-document').hidden=false;
  status.hidden=data===null||mode==='base'&&!request.snapshot?.inspectionSha256;
  if(mode==='base'&&request.snapshot?.inspectionSha256)status.textContent=PROJECTION_NOTICE;
  if(mode==='enrichment'&&data!==null)status.textContent=data.representation==='Effective presentation enrichment'
   ?'Effective presentation enrichment. The accepted overlay is held separately.'
   :'Record from the accepted public overlay.';
 }catch(error){
  if(jsonInspection!==request||!$('raw-dialog').open)return;
  if(request.snapshot===activeSnapshot&&!request.snapshot?.completeIntegrityChecked&&state.snapshotInfo){
   state.snapshotInfo.completeIntegrityError=request.snapshot?.inspectionSha256?'Public inspection integrity could not be confirmed.':'Complete catalog integrity could not be confirmed.';
  }
  status.textContent='Record unavailable. '+error.message;
 }
}
function openInspection(record,mode,origin=null){
 const dialog=$('raw-dialog');
 if(dialog.open)return;
 jsonReturnFocus=origin||{element:document.activeElement};
 jsonInspection={record};
 $('json-document').hidden=true;
 dialog.showModal();
 setJsonMode('tree');
 showInspectionSource(mode);
 jsonSourceButtons.find(button=>button.dataset.jsonSource===mode).focus({preventScroll:true});
}
for(const button of jsonSourceButtons)button.onclick=()=>showInspectionSource(button.dataset.jsonSource);
$('json-search').addEventListener('input',()=>{jsonMatchIndex=-1;jsonRender();if(jsonMatches.length)jsonFocus(jsonMatches[0])});
$('json-next').onclick=()=>jsonStepMatch(1);$('json-prev').onclick=()=>jsonStepMatch(-1);
$('json-expand').onclick=()=>{jsonCollapsed.clear();jsonRender()};
$('json-collapse').onclick=()=>{jsonCollapsed=new Set(jsonNodes.filter(n=>n.children.length&&n.id!==0).map(n=>n.id));jsonActive=0;jsonRender()};
$('copy-path').onclick=()=>copy(jsonNodes[jsonActive]?.path||'$','Path copied');
$('copy-value').onclick=()=>copy(JSON.stringify(jsonNodes[jsonActive]?.value,null,2),'Value copied');
$('raw-dialog').addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented)return;
 if(e.key==='q'&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();e.stopPropagation();$('raw-dialog').close();return}
 if($('json-document').hidden||$('json-tree').hidden)return;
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

$('reset-workspace').onclick=()=>$('reset-dialog').showModal();$('reset-cancel').onclick=()=>$('reset-dialog').close();$('reset-confirm').onclick=()=>{workspaceReady=false;try{localStorage.removeItem(workspaceKey);localStorage.removeItem('mds-view-preference')}catch{}location.replace(window.EdwardcherView?.carry(location.pathname)??location.pathname)};

$('selection-limit-ok').onclick=()=>$('selection-limit').close();
const guide=$('explorer-guide'), guideSearch=$('guide-search');
const guideTopics=()=>[...guide.querySelectorAll('.guide-topic')].filter(t=>!t.hidden);
let guideIndex=0;
function guideFocus(i){const topics=guideTopics();if(!topics.length)return;guideIndex=Math.max(0,Math.min(i,topics.length-1));topics[guideIndex].querySelector('summary').focus();}
guideSearch.oninput=()=>{const q=guideSearch.value.trim().toLowerCase();guide.querySelectorAll('.guide-topic').forEach(t=>{t.hidden=!t.textContent.toLowerCase().includes(q);if(q&&!t.hidden)t.open=true});guideIndex=0;$('guide-count').textContent=guideTopics().length+' topics';};
$('guide-expand').onclick=()=>guideTopics().forEach(t=>t.open=true);
$('guide-collapse').onclick=()=>guideTopics().forEach(t=>t.open=false);
guide.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;const topics=guideTopics();if(e.target===guideSearch){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();guideFocus(0)}return}if(e.target.closest('input,textarea,select'))return;const current=topics.findIndex(t=>t.contains(e.target));if(current>=0)guideIndex=current;let handled=true;switch(e.key){case '/':case 's':guideSearch.focus();break;case 'j':case 'ArrowDown':case 'n':guideFocus(guideIndex+1);break;case 'k':case 'ArrowUp':case 'N':guideFocus(guideIndex-1);break;case 'g':guideFocus(0);break;case 'G':guideFocus(topics.length-1);break;case 'h':if(topics[guideIndex])topics[guideIndex].open=false;break;case 'l':if(topics[guideIndex])topics[guideIndex].open=true;break;default:handled=false}if(handled){e.preventDefault();e.stopPropagation()}});

load().catch(e=>{progress(0,'Unable to load: '+e.message);$('load-message').textContent+=' · Check README for local server instructions.'});

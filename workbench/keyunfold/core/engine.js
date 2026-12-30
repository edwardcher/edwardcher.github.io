(function(root,factory){if(typeof module!=="undefined"&&module.exports)module.exports=factory(require("./catalog"),require("./codec"),require("./device"));else root.KUEngine=factory(root.KUCatalog,root.KUCodec,root.KUDevice)})(globalThis,function(catalog,C,D){
"use strict";
const LIMIT=128,SCHEMA="keyunfold.passport.v4",OLD="keyunfold.passport.v3",RULES=catalog.order.rules;
const stable=o=>JSON.stringify(o,null,2);
const own=(o,k)=>Object.hasOwn(o,k);
const isCard=id=>catalog.cards.some(c=>c.id===id),isNeed=id=>catalog.needs.some(n=>n.id===id);
const card=id=>{const c=catalog.cards.find(c=>c.id===id);if(!c)throw Error("Unknown card: "+id+". Type list");return c};
const need=id=>{const n=catalog.needs.find(n=>n.id===id);if(!n)throw Error("Unknown need: "+id+". Try: "+catalog.needs.map(n=>n.id).join(", "));return n};
const context=(id="unknown")=>({id:card(id).id,session:D.session(card(id))});
function setCard(ctx,id){const c=card(id);ctx.id=c.id;ctx.session=D.session(c)}

/* Findings. Every status comes from a recorded exchange:
   Observed: this happened in the session.   Declared: the credential says so.
   Verified: a cryptographic check passed.   Not asked: nothing has been established. */
function finding(s,id,label,status,present,value,evidence,limit){return s.findings[id]={id,label,status,present,value,evidence,limit}}
function guard(s){if(s.trace.length>=LIMIT)throw Error("Session exchange limit reached; reconnect to start a new session")}
function connect(s){const d=D.connect(s);s.trace.push({event:"connect",...d});const a=d.atr&&C.atr(d.atr);
 return finding(s,"transport","Communication","Observed",true,d.transport,a?{answerToReset:d.atr,protocols:a.protocols.map(p=>"T="+p),historicalBytes:a.historicalBytes||"none"}:d,"Shows that something answered. Does not identify a maker, model or owner.")}
function getInfo(s){guard(s);if(!s.connected)connect(s);const b=C.bytes(s.profile.getInfoHex),x=b[0]===0?C.cbor(b.slice(1)):null;
 if(!Array.isArray(x?.["1"])||x["3"]?.bytes?.length!==32)throw Error("Malformed GetInfo answer");
 const evidence={command:"04",response:s.profile.getInfoHex,decoded:{versions:x["1"],aaguid:x["3"].bytes,options:x["4"]??{}}},o=evidence.decoded.options;
 s.trace.push({event:"ctap.getinfo",...evidence});
 finding(s,"passkey","Passkey versions","Declared",true,x["1"].join(", "),evidence,"The authenticator says so. No passkey has been created or used.");
 const set=o.uv===true||o.clientPin===true;
 finding(s,"verification","User verification","Declared",set,set?"Set up":own(o,"clientPin")||own(o,"uv")?"Supported, not set up":"Not supported",{options:o},"A setting at this moment. It changes when a PIN or biometric is added.");
 return evidence}
function readClaim(s){guard(s);if(!s.connected)connect(s);const c=s.profile.claim;s.trace.push({event:"wallet.inspect",object:c});
 finding(s,"claim","Claim","Declared",true,c.claim+", from "+c.issuer,c,"Text supplied by the presenter.");
 finding(s,"proof","Issuer's proof","Observed",c.proofPresent,c.proofPresent?"Present, not checked":"None",{proofPresent:c.proofPresent},"Covers only the data presented here.");return c}
/* A card that only sends a number. The second question has no answer it could give, and that is the finding. */
function askDoor(s,prove){guard(s);if(!s.connected)connect(s);const r=D.door(s,prove?"door.challenge":"door.read");
 if(prove)finding(s,"door-proof","Proof of the door key","Observed",false,"Not supported",{sent:"a new random challenge",answer:r.answer},"This kind of card has no key. The result is about the kind of card, not a fault in this one.");
 else finding(s,"door-number","Door number","Declared",true,r.answer,{answer:r.answer},"Anyone who can read this number can present it. It does not prove which card sent it.");return r}
const proofOf=s=>s.selected==="access"?["door-proof","Proof of the door key"]:["possession","Proof of possession"];
const isProof=id=>id==="possession"||id==="door-proof";
function decodeObject(o,r,a){
 if(a.ins===0xB0)return new TextDecoder("utf-8",{fatal:true}).decode(C.bytes(r.data));
 const nodes=C.parseTlv(r.data),field=(a.ins===0xB2?nodes[0]?.children:nodes)?.find(x=>x.tag===o.tag);
 if(!field)throw Error("The answer lacks the expected field");return field.tag==="57"?field.value:field.text}
async function interpret(s,a,r,api){
 const p=s.profile,evidence={command:r.command,response:r.response},ok=r.statusWord==="9000";
 if(D.isChallenge(a.hex)){const [proofId,proofLabel]=proofOf(s),publicKey=s.keys?.[s.selected];
  if(!ok){if(r.statusWord==="6A88")finding(s,proofId,proofLabel,"Observed",null,"No key to sign with",evidence,"Nothing was signed, so no check could pass or fail.");return}
  if(!publicKey)return finding(s,proofId,proofLabel,"Unknown",null,"Signed, but nothing to check it against",evidence,"Read the enrolled credential first.");
  const good=await checkSignature(api,publicKey,a.data,r.data);
  return finding(s,proofId,proofLabel,good?"Verified":"Observed",good,good?"Signature matches the enrolled key":"Signature does not match",{...evidence,publicKey,algorithm:"ECDSA P-256 with SHA-256"},"Checked with a published test key in software. Not evidence about hardware.")}
 const app=Object.keys(catalog.applications).find(n=>D.selectCommand(n)===a.hex);
 if(app){if(ok||r.statusWord==="6A82")finding(s,app,catalog.applications[app].label,"Observed",ok,ok?"Answers":"Not found",evidence,ok?"The application answers to its name. That does not make it genuine or complete.":"Not found on this interface, in this session. It may be absent, disabled or blocked.");return}
 if(p.file&&a.hex===fileCommand(p)){if(ok)finding(s,"file","Profile file","Observed",true,"Open",evidence,"The file exists and can be opened.");return}
 const o=p.objects?.find(o=>o.hex===a.hex);if(!o||(o.app&&o.app!==s.selected))return;
 if(ok){const v=decodeObject(o,r,a);if(typeof v!=="string")throw Error("The answer is not readable text");if(o.tag==="57")s.keys={...s.keys,[s.selected]:v};
  finding(s,o.id,o.label,"Declared",true,o.tag==="57"?"P-256 public key":v,evidence,o.limit)}
 else if(r.statusWord==="6A88")finding(s,o.id,o.label,"Observed",false,"None",evidence,o.limit)}
const fileCommand=p=>"00A4000002"+p.file.fid+"00";

/* Proof of possession: real ECDSA, checked against the credential read in this session. */
const curve={name:"ECDSA",namedCurve:"P-256"},ecdsa={name:"ECDSA",hash:"SHA-256"};
const subtle=api=>{if(!api?.subtle)throw Error("This browser cannot run cryptography here. Use the ku command, or serve the page from localhost");return api.subtle};
async function checkSignature(api,publicKey,challenge,signature){const k=await subtle(api).importKey("spki",C.bytes(publicKey),curve,false,["verify"]),data=C.bytes(challenge),sig=C.bytes(signature),changed=data.slice();changed[0]^=1;
 return await subtle(api).verify(ecdsa,k,sig,data)&&!await subtle(api).verify(ecdsa,k,sig,changed)}
async function send(s,h,api,recorded){const a=C.apdu(h);let r;
 if(D.isChallenge(a.hex)&&s.profile.kind==="apdu"){let signature=null;
  if(s.connected&&s.selected&&D.keyOf(s)){if(recorded)signature=recorded;else{const {kty,crv,x,y,d}=D.keyOf(s).jwk,k=await subtle(api).importKey("jwk",{kty,crv,x,y,d},curve,false,["sign"]);signature=new Uint8Array(await subtle(api).sign(ecdsa,k,C.bytes(a.data)))}}
  r=D.signed(s,a.hex,signature)}
 else r=D.transmit(s,a.hex);
 await interpret(s,a,r,api);return r}

function findings(s){const ids=s.profile.steps.map(x=>x.finding);
 return [...ids.map(id=>s.findings[id]??{id,label:labelOf(s.profile,id),status:"Not asked",present:null,value:null,evidence:null,limit:"Not asked in this session."}),...Object.values(s.findings).filter(f=>!ids.includes(f.id))]}
function labelOf(p,id){return catalog.applications[id]&&p.kind==="apdu"?catalog.applications[id].label:p.objects?.find(o=>o.id===id)?.label??{transport:"Communication",passkey:"Passkey versions",verification:"User verification",claim:"Claim",proof:"Issuer's proof","door-number":"Door number",possession:"Proof of possession","door-proof":"Proof of the door key",file:"Profile file"}[id]??id}

/* The parts of a credential, and what this session established about each. Trust is always decided elsewhere. */
const PARTS=[["connection","Connection"],["application","Application"],["contents","Contents"],["key","Key"]];
const partOf=(p,id)=>p.steps.find(x=>x.finding===id)?.layer??(own(catalog.applications,id)?"application":isProof(id)?"key":null);
function anatomy(s){const p=s.profile,found=Object.values(s.findings);
 return [...PARTS.map(([id,label])=>{const seen=found.filter(f=>partOf(p,f.id)===id),asked=!found.length||p.steps.some(x=>x.layer===id);
  if(!seen.length)return {part:id,label,finding:null,status:asked?"Not asked":"Unknown",value:asked?"Not asked yet":"Not something this lab can ask"};
  const f=(id==="application"&&seen.findLast(f=>f.present))||seen.at(-1),none=id==="application"&&!f.present&&seen.length>1;
  return {part:id,label,finding:f.id,status:f.status,value:none?"None of "+seen.length+" names found":f.label+": "+f.value}}),
  {part:"trust",label:"Trust",finding:null,status:"Unknown",value:"Decided elsewhere, never by the card"}]}

/* One finding, with everything needed to check it: the bytes, what they establish, what they do not, and where to read more. */
function evidence(s,id){const p=s.profile,f=findings(s).find(x=>x.id===id),x=p.steps.find(x=>x.finding===id);
 if(!f)throw Error("Nothing by that name. Try: "+p.steps.map(x=>x.finding).join(", "));
 const e=f.evidence,source=catalog.sources.find(c=>c.id===x?.source);let exchange=[],decoded=[];
 if(e?.command&&e.decoded){exchange=["> "+e.command+"  authenticatorGetInfo","< "+e.response];decoded=[...e.decoded.versions.map(v=>"version  "+v),...Object.entries(e.decoded.options).map(([k,v])=>"option   "+k+" = "+v)]}
 else if(e?.command){const a=C.apdu(e.command),sw=e.response.slice(-4),data=e.response.slice(0,-4);exchange=["> "+e.command+"  "+(D.isChallenge(a.hex)?"SIGN CHALLENGE, a command invented for this lab":C.instruction(a)),"< "+(data?data+" ":"")+sw+"  "+C.status(sw).meaning];
  if(D.isChallenge(a.hex)){if(data)decoded=["challenge   "+a.data,"signature   "+data,...(e.publicKey?["public key  "+e.publicKey,"algorithm   "+e.algorithm]:[])]}
  else if(data)try{decoded=tree(C.parseTlv(data)).split("\n")}catch{decoded=['text  "'+new TextDecoder().decode(C.bytes(data))+'"']}}
 else if(e?.answerToReset){exchange=["< "+e.answerToReset+"  answer to reset"];decoded=["protocols         "+e.protocols.join(", "),"historical bytes  "+e.historicalBytes]}
 else if(e)decoded=Object.entries(e.options??e).filter(([,v])=>v!==null).map(([k,v])=>k+"  "+v);
 return {id,label:f.label,status:f.status,value:f.value,command:x?"ku "+x.run:null,exchange,decoded,establishes:answered(f)&&x?meaning(s,x):null,limit:f.limit,practice:x?.field??null,source:source?{id:source.id,title:source.title,url:source.url}:null}}
function evidenceText(d){const part=(h,lines)=>lines.length?["",h,...lines]:[];
 return [pad(d.status,10)+d.label+(d.value?": "+d.value:""),...part("Exchange",d.exchange.map(x=>"  "+x)),...part("Decoded",d.decoded.map(x=>"  "+x)),...part("Establishes",d.establishes?[wrap(d.establishes,2)]:[]),...part("Limit",[wrap(d.limit,2)]),...part("In practice",d.practice?[wrap(d.practice,2)]:[]),...part("Read more",d.source?["  ["+d.source.id+"] "+d.source.title,"  "+d.source.url]:[]),...(d.status==="Not asked"&&d.command?["","Ask it: "+d.command]:[])].join("\n")}
const anatomyText=s=>[s.profile.name+"  (simulated)","",...anatomy(s).map(a=>"  "+pad(a.label,13)+pad(a.status,11)+a.value),"","Inspect one: ku card evidence "+s.profile.id+" "+s.profile.steps.find(x=>x.turn).finding].join("\n");

/* Suitability. The same requirements apply to every credential, there is no score, and the evidence can say no.
   A declaration is enough to refuse a credential. It is enough to accept one only where the need says so.
   Met: evidence of the required kind.   Not met: the evidence goes against it.
   A refusal says why. A name that did not answer, or a feature not declared, is about this card today: it may be added.
   A failed check, or something the credential says it cannot do, is a rejection.
   Unknown: not asked, not something this lab can ask, or shown by weaker evidence than the need requires. */
/* One vocabulary for every reader of a verdict: the Reader, the planner, the files and ku. Each says what to do, and only about the credential. */
const REJECTED="Not suitable",ABSENT="Not suitable today",REACH="Setup required",OPEN="Insufficient evidence",READY="Suitable";
const stranger=s=>s.profile.kind==="apdu"&&!Object.keys(catalog.applications).some(a=>s.findings[a]?.present);
const settles=(s,id)=>{const p=s.profile,x=p.steps.find(x=>x.finding===id);return x?{command:x.run,ask:x.ask}:p.kind==="apdu"&&own(catalog.applications,id)?{command:"app select "+id,ask:"Does it answer to that name?"}:null};
function assess(s,id){const n=need(id),p=s.profile;
 const requirements=n.requirements.map(r=>{const f=own(s.findings,r.finding)?s.findings[r.finding]:null,ask=f&&answered(f)?null:settles(s,r.finding);let result,basis,because="evidence",setup=false;
  /* A card shown to have no key holds no applications either. That settles what depends on one. */
  if(!f&&p.kind==="tag"&&s.findings["door-proof"]){result="Not met";because="unsupported";basis="This card only sends a number"}
  else if(!f||f.present===null){result="Unknown";basis=f?.value??(ask?"Not asked yet":"Not something this lab can ask");because=f&&f.status!=="Not asked"?"unanswered":ask?"not-asked":"not-askable"}
  else if(!f.present||(r.includes&&!r.includes.some(v=>f.value.split(", ").includes(v)))){result="Not met";basis=f.label+": "+f.value;setup=r.gap==="setup"&&(!r.gapOnly||r.gapOnly.includes(f.value));
   because=setup?"setup":p.kind==="apdu"&&isProof(r.finding)?"check-failed":f.value==="Not supported"?"unsupported":r.includes?"not-declared":p.kind==="apdu"&&own(catalog.applications,r.finding)?"not-found":"absent"}
  else if(r.status&&!r.status.includes(f.status)){result="Unknown";basis=f.label+": "+f.value+" ("+f.status.toLowerCase()+" only)";because="weaker-evidence"}
  else{result="Met";basis=f.label+": "+f.value}
  return {id:r.id,label:r.label,finding:r.finding,result,basis,status:f?.status??"Not asked",setup,because,command:result==="Unknown"&&ask?"ku "+ask.command:null}});
 // The first rule that applies decides. What is still unknown never hides behind a setup gap that came later.
 const at=test=>requirements.findIndex(test),count=result=>requirements.filter(r=>r.result===result).length;
 const mild=r=>r.because==="not-found"||r.because==="not-declared",lacks=at(r=>r.result==="Not met"&&!r.setup&&!mild(r)),today=at(mild),gap=at(r=>r.result==="Not met"),open=at(r=>r.result==="Unknown");
 const verdict=lacks>=0?REJECTED:today>=0?ABSENT:gap>=0&&(open<0||open>gap)?REACH:open>=0?OPEN:READY,decisive={[REJECTED]:lacks,[ABSENT]:today,[REACH]:gap,[OPEN]:open,[READY]:-1}[verdict],d=requirements[decisive],text=n.requirements[decisive]?.next;
 const later=count("Unknown"),still=later===1?"1 requirement is still open.":later+" requirements are still open.";
 let reason,next,limit=d?s.findings[d.finding]?.limit??null:null;
 if(verdict===REJECTED||verdict===ABSENT){reason=(verdict===REJECTED?"No. ":"Not today. ")+"“"+d.label+"” is not met. "+d.basis+"."+(verdict===ABSENT?" This does not show whether it could be added.":"");
  // A card that has answered to no name at all is unidentified. Advice about adding to it would be a guess.
  next=own(catalog.applications,d.finding)&&stranger(s)?text.unknown:d.because==="unsupported"?text.never??"This needs a different kind of credential.":text.no}
 else if(verdict===REACH){reason="Not yet. Nothing counts against it, but setup is missing. "+d.basis+"."+(later?" "+still:"");next=text.no}
 else if(verdict===OPEN){reason=(count("Met")||gap>=0?"Nothing rules it out, but "+still:"There is no evidence for or against it.")+" First open: “"+d.label+"”. "+d.basis+".";
  // The question that settles it, or the first one still in its way. Asking for other applications is not in its way.
  const target=p.steps.findIndex(x=>x.finding===d.finding),step=d.command&&p.steps.find((x,i)=>i<=target&&!answered(s.findings[x.finding])&&(i===target||!own(catalog.applications,x.finding)||x.finding===p.application));next=step?"Ask “"+step.ask+"” (ku "+step.run+")":d.command?"Ask whether it has this application ("+d.command+")":text.unknown}
 else{reason="Yes, as far as the credential itself can show. "+(requirements.length>1?"All "+requirements.length+" requirements are met":"The one requirement is met")+" by evidence from this session.";next=n.supported}
 return {need:n.id,ask:n.ask,verdict,reason,limit,decidedBy:d?.id??null,requirements,next,confirm:n.confirm,alternative:n.alternative}}
const assessments=s=>s.profile.needs.map(id=>assess(s,id));
const ready=a=>a.verdict===READY;
/* The verdict in one sentence, for a reader who will not open the evidence. It says no more than the verdict does. */
const brief=(a,s)=>{const d=a.requirements.find(r=>r.id===a.decidedBy);
 if(!d)return "It showed everything this needs from a credential.";
 if(a.verdict===REACH)return "It is not ready yet. What is missing depends on setup, not on a different card.";
 if(a.verdict===ABSENT)return stranger(s)?"It did not offer this when asked, and nobody knows what it is yet.":"It does not offer this today. Only its supplier or issuer can say whether it could be added.";
 if(a.verdict===REJECTED)return {"check-failed":"The check was made and failed. Do not rely on it.",unsupported:"This kind of credential cannot do it."}[d.because]??"What this depends on is missing.";
 return a.requirements.some(r=>r.result==="Met")?"Nothing rules it out, but a simulation cannot settle it.":d.command?"Nobody has asked it yet.":"A simulation cannot show this."};
/* Each requirement in the terms of its evidence: how it was shown, or what is missing and why. */
const standing=r=>r.result==="Met"?{mark:r.status,why:null}:{mark:r.setup?"To set up":r.result==="Unknown"?"Not shown":"Missing",why:catalog.order.because[r.because]};
const SCOPE="About the simulated credential only. Your readers, issuer and policies are a separate question.";

function passport(s){const p=s.profile,sources=new Set([...p.sources,...p.needs.flatMap(id=>need(id).sources)]);
 return {schema:SCHEMA,release:catalog.release,rules:RULES,mode:"synthetic-reference-only",card:{id:p.id,fixture:p.fixture,name:p.name,standard:p.standard},findings:findings(s),assessments:assessments(s),trace:s.trace.slice(),references:catalog.sources.filter(x=>sources.has(x.id)),
 limitations:["Simulated credential. No real device, identity, trust decision or certification was assessed.","Application names, commands and values are invented unless a note names a public standard.","Replaying a passport shows that it is consistent. It does not show who made it."]}}
// A question whose answer could not be checked is still open. Its story must not be told yet.
const answered=f=>!!f&&f.status!=="Unknown"&&f.status!=="Not asked";
const nextStep=s=>s.profile.steps.find(x=>!own(s.findings,x.finding)||!answered(s.findings[x.finding]))??null;
/* The written story describes a proof that passed. If the check failed, the story and its conclusion give way to the evidence. */
const failed=(s,x)=>s.profile.kind==="apdu"&&isProof(x.finding)&&s.findings[x.finding]?.present===false;
const meaning=(s,x)=>!answered(s.findings[x.finding])?s.findings[x.finding].limit:failed(s,x)?"No. The signature does not match the enrolled key. The card may hold a copied credential, or the record may have been changed.":x.means;
const conclusion=s=>s.profile.steps.some(x=>failed(s,x))?"No. It could not prove the key is its own. Do not rely on it. Return it to its issuer.":s.profile.conclusion;
/* Asks every documented question. Proof of possession signs a new random challenge, so a passport that must be the same each time leaves it out. */
async function inspect(ctx,id=ctx.id,api,prove=false){setCard(ctx,id);await finish(ctx,api,prove);return passport(ctx.session)}
async function finish(ctx,api,prove=true){for(const step of ctx.session.profile.steps){if(answered(ctx.session.findings[step.finding])||(!prove&&step.run==="keys prove"))continue;const r=await execute(ctx,step.run,api);if(!r.ok)throw Error(r.text)}return !nextStep(ctx.session)}

/* Runs the exchanges in a passport again. "differs" marks a passport that was read but does not reproduce. */
const differs=m=>Object.assign(Error(m),{differs:true});
async function rebuild(input,api){
 const same=input?.schema===SCHEMA&&input.release===catalog.release,known=same||(input?.schema===SCHEMA||input?.schema===OLD)&&/^\d+\.\d+\.\d+(-[a-z]+\.\d+)?$/.test(input.release);
 if(!input||!known||input.mode!=="synthetic-reference-only"||!isCard(input.card?.id)||!Array.isArray(input.trace)||input.trace.length>LIMIT)throw Error("Unsupported passport, or too many exchanges");
 const s=context(input.card.id).session;
 for(const e of input.trace){
  if(e?.event==="connect")restart(s);
  else if(e?.event==="ctap.getinfo"&&s.profile.kind==="ctap"&&s.connected)getInfo(s);
  else if(e?.event==="wallet.inspect"&&s.profile.kind==="wallet"&&s.connected)readClaim(s);
  else if((e?.event==="door.read"||e?.event==="door.challenge")&&s.profile.kind==="tag"&&s.connected)askDoor(s,e.event==="door.challenge");
  else if(typeof e?.command==="string"&&s.profile.kind==="apdu"&&s.connected)await send(s,e.command,api,D.isChallenge(e.command)&&e.statusWord==="9000"?C.bytes(e.data):undefined);
  else throw Error("Unexpected exchange in passport")}
 const output=passport(s);
 /* From this release, everything must agree. From another, the exchanges and findings must; its verdicts are set aside and reached again under today's rules. */
 const agrees=same?stable(output)===stable(input):stable(output.trace)===stable(input.trace)&&stable(output.card)===stable(input.card)&&Array.isArray(input.findings)&&output.findings.every(f=>{const g=input.findings.find(g=>g?.id===f.id);return g?stable(g)===stable(f):f.status==="Not asked"})&&input.findings.every(g=>output.findings.some(f=>f.id===g?.id));
 if(!agrees)throw differs("The passport does not match what its exchanges produce");return {session:s,output}}
const replay=async(input,api)=>input?.schema===ORDER?replayOrder(input,api):(await rebuild(input,api)).output;
async function restore(ctx,input,api){const {session}=await rebuild(input,api);ctx.id=session.profile.id;ctx.session=session;return ctx}

/* A proof as a file. It can be checked without this engine: ECDSA P-256, SHA-256, signature as r followed by s. */
const PROOF="keyunfold.proof.v1",ALGORITHM="ECDSA P-256 with SHA-256";
async function proof(api){const ctx=context("enterprise");await inspect(ctx,"enterprise",api,true);const e=ctx.session.trace.at(-1),f=ctx.session.findings.possession;
 return {schema:PROOF,release:catalog.release,mode:"synthetic-reference-only",card:"enterprise",algorithm:ALGORITHM,publicKey:f.evidence.publicKey,challenge:C.apdu(e.command).data,signature:e.data,
 limitations:["Signed in software with a published test key. Anyone can make a proof like this one.","Shows that a signature matches a challenge and a public key. Shows nothing about hardware, a person or an issuer."]}}
async function verifyProof(d,api){const names=["schema","release","mode","card","algorithm","publicKey","challenge","signature","limitations"],hex=(v,n)=>typeof v==="string"&&/^[0-9A-F]+$/.test(v)&&v.length===n;
 if(!d||typeof d!=="object"||Object.keys(d).length!==names.length||!names.every(n=>own(d,n))||d.schema!==PROOF||d.mode!=="synthetic-reference-only"||d.algorithm!==ALGORITHM||!hex(d.publicKey,182)||!hex(d.challenge,64)||!hex(d.signature,128))throw Error("Not a "+PROOF+" file");
 let key;try{key=await subtle(api).importKey("spki",C.bytes(d.publicKey),curve,false,["verify"])}catch{throw Error("The public key cannot be read")}
 const flip=h=>{const b=C.bytes(h);b[0]^=1;return b},verify=(sig,data)=>subtle(api).verify(ecdsa,key,sig,data),sig=C.bytes(d.signature),data=C.bytes(d.challenge);
 const checks=[["The signature matches the challenge and the public key",await verify(sig,data)],["A changed challenge is refused",!await verify(sig,flip(d.challenge))],["A changed signature is refused",!await verify(flip(d.signature),data)]].map(([check,passed])=>({check,passed}));
 const verified=checks.every(c=>c.passed);return result({verified,checks,publishedTestKey:d.publicKey===card("enterprise").objects.find(o=>o.id==="credential").hexValue,limitation:"Not evidence about hardware, a person or an issuer."},[verified?"Verified":"Not verified","",...checks.map(c=>"  "+pad(c.passed?"Pass":"Fail",6)+c.check),"","This does not show hardware custody, a person or an issuer."].join("\n"),verified?0:1)}
function restart(s){if(s.connected)throw Error("Duplicate connection in passport");connect(s)}

/* The next card order. It adds no second judgement about cards: each job is put to a simulated example of what the
   organisation uses, with the same assess() as above. What the site has in place is the buyer's own statement and is
   kept apart from what a credential can do. There is no score. The first rule that applies decides, and the options
   follow from the same facts. */
const ORDER="keyunfold.order.v2",DECISION=catalog.order.decision,P=catalog.order,LISTS={today:P.today,jobs:P.jobs,must:P.must,why:P.why,have:P.site,lack:P.site};
const RANK=[REJECTED,ABSENT,OPEN,REACH,READY];
function readIntent(words){const intent={today:[],jobs:[],must:[],why:[],have:[],lack:[]};
 for(const w of words){const [name,list,...more]=w.split("=");if(!own(intent,name)||!list||more.length)throw Error("Use: order today=… jobs=… Type order to see the choices");
  for(const id of list.split(",")){if(!LISTS[name].some(x=>x.id===id))throw Error("Unknown choice for "+name+": "+id+". Try: "+LISTS[name].map(x=>x.id).join(", "));if(!intent[name].includes(id))intent[name].push(id)}}
 return tidy(intent)}
/* One order for every list, so the same choices always give the same result and the same command. */
function tidy(raw){const intent={};if(!raw||typeof raw!=="object"||Object.keys(raw).length!==6)throw Error("Unsupported choices");
 for(const k of Object.keys(LISTS)){if(!Array.isArray(raw[k])||!raw[k].every(id=>LISTS[k].some(x=>x.id===id)))throw Error("Unsupported choices");intent[k]=LISTS[k].filter(x=>raw[k].includes(x.id)).map(x=>x.id)}
 if(!intent.today.length||!intent.jobs.length)throw Error("Say what you use today and what it must do. Example: order today=number jobs=doors");
 if(intent.have.some(id=>intent.lack.includes(id)))throw Error("The same thing cannot be both in place and missing");
 if(intent.today.includes("none")&&intent.today.length>1)throw Error("“Nothing yet” cannot be combined with cards you use");
 if(intent.jobs.length<2)intent.must=intent.must.filter(m=>m!=="one");if(!intent.jobs.includes("doors"))intent.must=intent.must.filter(m=>m!=="copy");
 return intent}
const orderCommand=i=>"order "+Object.keys(LISTS).filter(k=>i[k].length).map(k=>k+"="+i[k].join(",")).join(" ");
/* What decided it, in one sentence. The evidence itself stays with each requirement. */
const shown=a=>{const d=a.requirements.find(r=>r.id===a.decidedBy);return d?P.because[d.because]:"Every requirement was met by evidence."};
const strict=i=>i.must.includes("copy")||(i.why.includes("copied")&&i.jobs.includes("doors"));
const needsOf=i=>P.jobs.filter(j=>i.jobs.includes(j.id)).map(j=>({job:j.id,label:j.id==="doors"&&strict(i)?"Open doors only for the genuine card":j.label,need:j.id==="doors"&&strict(i)?j.strict:j.need,later:!!j.later}));
const siteOf=i=>P.site.filter(x=>needsOf(i).some(n=>x.needs.includes(n.need)));
async function order(raw,api,sessionFor=id=>context(id)){const i=tidy(raw),jobs=needsOf(i),contexts=[];
 for(const t of P.today)if(i.today.includes(t.id)&&t.card){let ctx=sessionFor(t.card);if(!await finish(ctx,api)){setCard(ctx,t.card);await finish(ctx,api)}contexts.push({kind:t,ctx})}
 return plan(i,jobs,contexts)}
function plan(i,jobs,contexts){
 const judge=(job,c)=>c?{...job,credential:c.ctx.id,kind:c.kind.label,assessment:assess(c.ctx.session,job.need)}:{...job,credential:null,kind:i.today.includes("none")?"Nothing yet":"Not identified",assessment:null};
 const rank=x=>x.assessment?RANK.indexOf(x.assessment.verdict):i.today.includes("none")?1:2,best=list=>list.reduce((a,b)=>rank(b)>rank(a)?b:a),none=i.today.includes("none");
 /* An unidentified card is a candidate too. It never beats one that is known to do the job, and never counts against it. */
 const pool=[...contexts,...(i.today.some(t=>t==="unsure"||t==="none")?[null]:[])];
 const together=i.must.includes("one"),sets=pool.map(c=>jobs.map(j=>judge(j,c))),worst=set=>Math.min(...set.filter((x,k)=>!jobs[k].later||jobs.every(j=>j.later)).map(rank));
 const chosen=together?sets.reduce((a,b)=>worst(b)>worst(a)?b:a):jobs.map((j,k)=>best(sets.map(s=>s[k])));
 /* Each requirement keeps its own state and reason, so the gap can be seen and not only named. */
 const B=P.because,S=P.states,stateOf=r=>r.result==="Met"?S.met:r.setup?S.setup:r.result==="Unknown"?S.unverified:S.absent;
 const gaps=x=>need(x.need).requirements.map((r,k)=>{const a=x.assessment?.requirements[k],why=none?"no-credential":"not-identified";return a?{id:a.id,label:a.label,state:stateOf(a),evidence:a.status,basis:a.basis,why:a.result==="Met"?null:B[a.because]}:{id:r.id,label:r.label,state:none?S.absent:S.unverified,evidence:"Not asked",basis:B[why],why:null}});
 const technical=chosen.map(x=>{const v=x.assessment?.verdict??(none?ABSENT:OPEN);return {job:x.job,label:x.label,need:x.need,credential:x.credential,kind:x.kind,result:v,verdict:x.assessment?.verdict??null,because:x.assessment?shown(x.assessment):none?B["no-credential"]:B["not-identified"],requirements:gaps(x),next:x.assessment?.next??(v===ABSENT?"Ask suppliers for samples that meet this need.":"Put one card in a reader, or ask whoever issued it. Do not assume it is like any example here.")}});
 const readiness=siteOf(i).map(x=>{const answer=i.have.includes(x.id)?"In place":i.lack.includes(x.id)?"Missing":"Not known";return {id:x.id,label:x.label,kind:x.kind,jobs:jobs.filter(j=>x.needs.includes(j.need)).map(j=>j.job),answer,action:answer==="Missing"?x.no:answer==="Not known"?x.unknown:null}});
 /* A change of algorithm is a job for later. Until a credential shows it can do it, it adds a question. It never adds a reason to replace. */
 const laterJobs=new Set(jobs.filter(j=>j.later).map(j=>j.job)),pending=technical.find(x=>laterJobs.has(x.job)&&x.result!==READY),present=technical.filter(x=>x!==pending),around=readiness.filter(x=>!pending||x.jobs.some(j=>j!==pending.job));
 const T=(...r)=>present.find(x=>r.some(y=>x.result===y)),open=T(OPEN),short=T(REJECTED)??T(ABSENT),setup=T(REACH),R=(a,kind)=>around.find(x=>x.answer===a&&(!kind||x.kind===kind)),unknown=R("Not known"),system=R("Missing","system"),service=R("Missing","service"),missing=system??service;
 const group=i.why.includes("group"),few=" Start with the people who have high-risk access.",lower=t=>t[0].toLowerCase()+t.slice(1),one=together&&technical.length>1?" You asked for one credential to do every job, so each job is judged on the same one.":"";
 let outcome,reason,next,rule;
 if(short&&!unknown&&open){rule="gap-with-open-capability";outcome="investigate";reason="What you have does not do this: "+lower(short.label)+". "+short.because+" It is also not established for this: "+lower(open.label)+".";next=open.next}
 else if(open&&!short){rule="capability-open";outcome="investigate";const cannot=sets.map(s=>s[technical.indexOf(open)]).filter(x=>x.assessment?.verdict===REJECTED).map(x=>x.kind);reason=(cannot.length?cannot.join(" and ")+" cannot do this: "+lower(open.label)+". Whether "+lower(open.kind)+" can is not established. ":"It is not established that what you have can do this: "+lower(open.label)+". ")+open.because;next=open.next}
 else if(short&&unknown){rule="gap-with-unknown-site";outcome="investigate";reason="What you have does not do this: "+lower(short.label)+". "+short.because+" You need something different, but one thing it depends on is not known: "+lower(unknown.label)+".";next=unknown.action}
 else if(short&&missing){rule="gap-with-missing-site";outcome="stage";reason="What you have does not do this: "+lower(short.label)+". "+short.because+" New credentials alone would not fix it, because this is missing: "+lower(missing.label)+".";next=missing.action+(group?few:"")}
 else if(short){rule="gap-with-ready-site";outcome=group?"stage":"pilot";reason="What you have does not do this: "+lower(short.label)+". "+short.because+" You say that everything it depends on is in place."+(group?" Only a few people carry the high risk, so not everyone has to move at once.":"");next="Ask suppliers for samples that meet the need, and try them "+(group?"with the people who have high-risk access first.":"with one team or one site.")}
 else if(system){rule="site-missing";outcome="stage";reason="The credentials can do these jobs. The systems around them cannot yet. Missing: "+lower(system.label)+".";next=system.action+(group?few:"")}
 else if(service){rule="service-missing";outcome="provision";reason="The credentials can do these jobs, but nobody can run them yet. Missing: "+lower(service.label)+".";next=service.action}
 else if(unknown){rule="site-unknown";outcome="investigate";reason="Nothing rules out what you have. One thing it depends on is not known: "+lower(unknown.label)+".";next=unknown.action}
 else if(setup){rule="setup";outcome="provision";reason="What you have can do this once it is set up: "+lower(setup.label)+". "+setup.because;next=setup.next}
 else if(pending&&none){rule="agility-open";outcome="investigate";reason="You have no credential to judge yet. Ask this of every supplier before the first order, while the answer can still change your choice.";next=readiness.find(x=>x.id==="inventory")?.action??pending.next}
 else if(pending){const list=readiness.find(x=>x.id==="inventory");rule="agility-open";outcome="investigate";reason=(present.length?"What you have does the other jobs you named. ":"")+"Nothing shows that it can move to post-quantum signatures. "+pending.because+" That is a question to settle, not a reason to replace cards that work.";next=list?.action??pending.next}
 else{rule="all-met";outcome="retain";reason="An example of what you have does every job you named, and you say that what it depends on is in place.";next="Check it with your own cards: take one from each batch, at one reader or computer of each type."}
 /* The five options, always all of them. Each says where it stands and why, from the facts above and nothing else. */
 const say=(list,f=x=>x.label)=>[...new Set(list.map(x=>lower(f(x))))].join("; "),shorts=present.filter(x=>x.result===REJECTED||x.result===ABSENT),opens=present.filter(x=>x.result===OPEN),setups=present.filter(x=>x.result===REACH);
 const lacking=around.filter(x=>x.answer==="Missing"),unclear=[...opens,...around.filter(x=>x.answer==="Not known"),...(pending?[pending]:[])],addable=shorts.length>0&&shorts.every(x=>x.result===ABSENT),swap=!none&&shorts.length>0&&(together&&jobs.length>1||shorts.some(x=>x.job==="doors")),spare=shorts.filter(x=>x.job!=="doors");
 const facts={gap:say(shorts),spare:say(spare),kind:[...new Set(shorts.map(x=>x.kind))].join(" and "),setup:say(setups),missing:say(lacking),unknown:say(unclear)},YES="Recommended",MAY="Possible",DEPENDS="Depends",LEAVES="Leaves a gap",IDLE="Not needed",OUT="Ruled out",STILL="Still needed";
 const direct=outcome==="retain"?"keep":outcome==="investigate"?"investigate":!short?"configure":swap?"replace":"augment";
 const stand={
  keep:none?[IDLE,"none"]:outcome==="retain"?[YES,"met"]:short||setup?[LEAVES,"gap"]:lacking.length?[DEPENDS,"site"]:[MAY,"wait"],
  configure:none?[IDLE,"none"]:setup?[MAY,"setup"]:short?(addable?[DEPENDS,"add"]:[OUT,"never"]):lacking.length?[MAY,"site"]:open?[DEPENDS,"open"]:pending&&!present.length?pending.result===REJECTED?[OUT,"never"]:[DEPENDS,"add"]:[IDLE,"done"],
  augment:none?[shorts.length?MAY:DEPENDS,shorts.length?"none":"open"]:together&&jobs.length>1?[OUT,"one"]:swap?(spare.length?[MAY,"some"]:[IDLE,"same"]):shorts.length?[MAY,"gap"]:open?[DEPENDS,"open"]:[IDLE,"done"],
  replace:none?[IDLE,"none"]:shorts.length?(together&&jobs.length>1?[MAY,"one"]:swap?[MAY,"gap"]:addable?[DEPENDS,"open"]:[MAY,"some"]):open?[DEPENDS,"open"]:pending?[DEPENDS,"later"]:[IDLE,"done"],
  investigate:outcome==="investigate"?[YES,"open"]:[STILL,"own"]};
 const options=P.options.map(x=>{const [standing,why]=stand[x.id],gap=facts.gap||facts.setup;return {id:x.id,label:x.label,standing:x.id===direct?YES:standing,reason:x.reasons[why].replace(/\{(\w+)\}/g,(m,k)=>k==="gap"?gap:facts[k])}});
 /* Two statements, never one. A suitable credential says nothing about the deployment around it. */
 const level=[REJECTED,ABSENT,OPEN,REACH,READY].find(r=>technical.some(x=>x.result===r)),held=technical.filter(x=>x.result===level),sites=a=>readiness.filter(x=>x.answer===a);
 const suitability={credential:{result:level,basis:level===READY?"On simulated evidence, for every job you named.":"For this: "+say(held)+"."},
  deployment:sites("Missing").length?{result:"Not ready",basis:"Missing: "+say(sites("Missing"))+"."+(sites("Not known").length?" Not known: "+say(sites("Not known"))+".":"")}:sites("Not known").length?{result:"Not known",basis:"Nobody has checked: "+say(sites("Not known"))+"."}:{result:"Ready, as you said",basis:"You said that everything on the list is in place. Nobody checked it, and a list is not a test."}};
 const has=(k,id)=>i[k].includes(id),uniq=a=>[...new Set(a)],o=P.outcomes[outcome];
 const unknowns=uniq([...technical.filter(x=>x.result===OPEN).map(x=>x.label+": not established."),...readiness.filter(x=>x.answer==="Not known").map(x=>x.label+": not known."),...(has("today","unsure")&&contexts.length?["Some of your cards are not identified."]:[]),"Whether your own cards behave like the simulated examples.",...(has("why","audit")?["The exact wording of the audit or insurance requirement. Get it in writing."]:[])]);
 const residual=uniq([...jobs.map(j=>P.residual[j.need]),...(together?["One lost card stops every job it does, until it is replaced."]:[])]);
 const supplier=uniq([...jobs.flatMap(j=>P.supplier[j.need]),...(has("why","supply")?["How long will you supply the current type? Is a small bridging order possible?"]:[]),...(has("why","audit")?["Which independent evidence shows that you meet our requirement?"]:[])]);
 /* What no example can settle. Each comes from a requirement that was not met by evidence, in the need's own words. */
 const verify=uniq([...chosen.flatMap((x,k)=>need(x.need).requirements.flatMap((r,n)=>technical[k].requirements[n].state===S.unverified?[r.next.unknown]:[])),...technical.filter(x=>x.result===REACH).map(x=>x.next),none?"Test a sample of each candidate at one reader or computer of each type.":"Take one of your own cards from each batch, and check it at one reader or computer of each type."]);
 const deployment=uniq([...readiness.filter(x=>x.action).map(x=>x.action),...jobs.flatMap(j=>need(j.need).confirm)]);
 const notes=[...(has("why","copied")&&has("jobs","doors")&&!has("must","copy")?["Cards have been copied or shared, so this treats a copy as unacceptable at the door. A key stops copying. It does not stop sharing."]:[]),...(has("why","many")&&jobs.length>1&&!together?["Carrying fewer credentials is a convenience here, not a requirement. Separate credentials for separate jobs are acceptable."]:[]),...(pending&&present.length&&short?["Whatever you order next, put the post-quantum questions to its supplier. It costs nothing to ask before you sign."]:[]),...(jobs.length===1&&jobs[0].job==="doors"?["You asked for doors only. Nothing here needs a card that also signs in to computers."]:[])];
 return {schema:ORDER,release:catalog.release,rules:DECISION,mode:"synthetic-reference-only",intent:i,outcome:{id:outcome,title:o.title,order:o.order,rule,reason:reason+one,next},suitability,technical,readiness,options,unknowns,residual,notes,assumptions:P.assumptions,checklist:{verify,supplier,deployment},evidence:contexts.map(c=>passport(c.ctx.session)),
 limitations:["The credentials are simulated examples. Your own cards were not examined.","What is in place at your site is what you said. Nothing checked it.","No price, supplier or product is recommended."]}}
/* The same jobs put to every type in the list, before anyone chooses. The verdicts are assess() again, never a table of claims. */
async function compare(api,sessionFor=id=>context(id)){const kinds=P.today.filter(t=>t.card),jobs=P.jobs.filter(j=>!j.later).flatMap(j=>j.strict?[{label:j.label,need:j.need},{label:"Open doors only for the genuine card",need:j.strict}]:[{label:j.label,need:j.need}]),contexts=[];
 for(const t of kinds){let ctx=sessionFor(t.card);if(!await finish(ctx,api)){setCard(ctx,t.card);await finish(ctx,api)}contexts.push(ctx)}
 return {schema:"keyunfold.comparison.v1",release:catalog.release,rules:RULES,mode:"synthetic-reference-only",kinds:kinds.map((t,k)=>({id:t.id,label:t.label,credential:t.card,results:jobs.map(j=>{const a=assess(contexts[k].session,j.need);return {need:j.need,result:a.verdict,because:shown(a)}})})),jobs,limitations:[OUTSIDE,"The credentials are simulated examples. Your own cards were not examined."]}}
const OUTSIDE="Trust is decided outside the card. Someone must issue it, check it and cancel it, and a better card does not bring that with it.";
function compareText(c){return ["What each type can do  (simulated examples)",...c.kinds.flatMap(k=>["",k.label+"  ("+k.credential+")",...k.results.map((r,i)=>"  "+pad(r.result,19)+c.jobs[i].label)]),"",wrap(c.limitations.join(" "))].join("\n")}
/* An order file carries its evidence. Each passport is run again, then the same rules must reach the same outcome. */
async function replayOrder(input,api){return (await rebuildOrder(input,api)).output}
async function rebuildOrder(input,api){if(input?.schema!==ORDER||input.release!==catalog.release||input.rules!==DECISION||!Array.isArray(input.evidence)||input.evidence.length>P.today.length)throw Error("Unsupported order file, or one from another release. Its evidence can still be opened card by card");
 const i=tidy(input.intent),kinds=P.today.filter(t=>i.today.includes(t.id)&&t.card);if(kinds.length!==input.evidence.length)throw differs("The order file does not hold the evidence for its choices");
 const contexts=[];for(const [k,kind] of kinds.entries()){const {session}=await rebuild(input.evidence[k],api);if(session.profile.id!==kind.card)throw differs("The order file does not hold the evidence for its choices");contexts.push({kind,ctx:{id:session.profile.id,session}})}
 const output=plan(i,needsOf(i),contexts);if(stable(output)!==stable(input))throw differs("The order file does not match what its evidence produces");return {output,contexts:contexts.map(c=>c.ctx)}}
const choices=()=>({today:P.today.map(({id,label})=>({id,label})),jobs:P.jobs.map(({id,label})=>({id,label})),must:P.must.map(({id,label})=>({id,label})),why:P.why.map(({id,label})=>({id,label})),site:P.site.map(({id,label,needs})=>({id,label,needs}))});
const orderHelp=()=>[["today","What you use now"],["jobs","What it must do"],["must","What you cannot compromise on"],["why","Why you are looking again"],["have or lack","What is in place at your site, or missing"]].flatMap(([k,h])=>["",pad(k,14)+h,...(LISTS[k.split(" ")[0]]).map(x=>"  "+pad(x.id,12)+x.label)]).slice(1).join("\n")+"\n\nExample: order today=number jobs=doors must=copy lack=readers";
function orderText(o){const list=(h,a)=>a.length?["",h,...a.map(x=>wrap(x,4,"  - "))]:[];
 const sites=x=>o.readiness.filter(r=>r.jobs.includes(x.job)),two=(n,label,x)=>"  "+pad(label,17)+wrap(x.result+". "+x.basis,19).trimStart();
 return [o.outcome.title,wrap(o.outcome.order),"",wrap(o.outcome.reason),"","Next",wrap(o.outcome.next,2),"","Two separate questions",two(0,"The credential",o.suitability.credential),two(0,"The deployment",o.suitability.deployment),
  "","From today to what you need  (simulated examples, and your site as you said)",...o.technical.flatMap(x=>["","  "+x.kind+" -> "+x.label,"    "+pad(x.result,17)+(x.credential?"ku assess "+x.credential+" "+x.need:x.because),...x.requirements.map((r,k)=>"      "+pad(r.state,15)+r.label+(r.state===P.states.met||r.basis===x.requirements[k-1]?.basis?"":"\n"+wrap((r.basis+". "+(r.why??"")).replace(/\.\. ?/,". "),21))),...sites(x).map(r=>"      "+pad(r.answer,15)+r.label+"  (site)")]),
  "","Your options",...o.options.map(x=>"  "+pad(x.standing,17)+x.label+"\n"+wrap(x.reason,19)),
  ...list("Notes",o.notes),...list("Not known",o.unknowns),...list("Risk that remains",o.residual),...list("Verify before you order",o.checklist.verify),...list("Ask the supplier",o.checklist.supplier),...list("Check before you deploy",o.checklist.deployment),...list("Assumptions",o.assumptions),"",wrap(o.limitations.join(" ")),"","Rule: "+o.outcome.rule+" ("+o.rules+")","$ ku "+orderCommand(o.intent)].join("\n")}
/* Where a question continues. A link belongs to a credential and a need, so it is offered only where it helps. */
const related=(cardId,needId)=>catalog.related.links.filter(l=>l.cards.includes(cardId)&&(!needId||l.needs.includes(needId)));
/* The model number of an authenticator, from the reader's own bytes or as written. Never from a simulated key, and never guessed. */
function modelOf(text){const t=String(text??"").trim();let h;
 if(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t)||/^[0-9a-f]{32}$/i.test(t))h=t.replaceAll("-","").toLowerCase();
 else{let x;try{const b=C.bytes(t);x=C.cbor(b[0]===0?b.slice(1):b)}catch{throw Error("Give an AAGUID, or the complete GetInfo answer of a key, in hexadecimal")}
  if(!Array.isArray(x?.["1"])||x["3"]?.bytes?.length!==32)throw Error("This is not a GetInfo answer with an AAGUID");h=x["3"].bytes.toLowerCase()}
 if(/^0+$/.test(h))throw Error("This AAGUID is all zeros. It names no model, so there is nothing to look up");
 const aaguid=[h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join("-");return {aaguid,href:"/fido-mds-explorer/?aaguid="+aaguid,limitation:catalog.related.match}}

/* Text for people. The browser and the ku command print the same words. */
const wrap=(t,n=0,first=" ".repeat(n))=>{const lines=[];let line=first;for(const w of t.split(" ")){if(line.length+w.length>78&&line.trim()){lines.push(line.trimEnd());line=" ".repeat(n)}line+=w+" "}lines.push(line.trimEnd());return lines.join("\n")};
const pad=(x,n)=>String(x).padEnd(n);
const cut=h=>h.length>72?h.slice(0,64)+"… ("+h.length/2+" bytes)":h;
function investigation(s){const p=s.profile,out=[p.fixture+"  "+p.name+"  (simulated)",p.question,""];
 for(const x of p.steps){const f=s.findings[x.finding];if(!f)continue;out.push(x.ask,"  $ ku "+x.run,"  "+pad(f.status,10)+f.label+": "+f.value,wrap(meaning(s,x),2),"")}
 const n=nextStep(s);if(!n)out.push(p.question,wrap(conclusion(s),2));if(n)out.push("Next: "+n.ask,"  $ ku "+n.run);return out.join("\n").trimEnd()}
function summary(s){return [s.profile.name+"  (simulated)","",...assessments(s).map(a=>"  "+pad(a.verdict,23)+pad(a.need,14)+a.ask),"","Details: ku assess "+s.profile.id+" "+s.profile.needs[0]].join("\n")}
function report(s,a){return [a.ask+"?",s.profile.name+"  (simulated)","",a.verdict,wrap(a.reason),"",...a.requirements.map(r=>"  "+pad(r.result,9)+r.label+"\n"+" ".repeat(11)+r.basis),...(a.limit&&a.verdict!==READY?["","Limit of that evidence",wrap(a.limit,2)]:[]),"","Next",wrap(a.next,2),"","Confirm elsewhere",...a.confirm.map(x=>wrap(x,4,"  - ")),"","Consider instead",wrap(a.alternative,2),"","Scope",wrap(SCOPE,2)].join("\n")}
function tree(nodes,d=0){return nodes.map(n=>"  ".repeat(d)+n.tag+"  "+n.length+(n.children?"\n"+tree(n.children,d+1):"  "+cut(n.value)+(n.text?'  "'+n.text+'"':""))).join("\n")}
function exchange(r){let t="";try{if(r.data)t="\n"+tree(C.parseTlv(r.data))}catch{}return "> "+cut(r.command)+"\n< "+(r.data?cut(r.data)+" ":"")+r.statusWord+"  "+C.status(r.statusWord).meaning+t}
/* Why a refusal happened, from the session's own state. */
function why(s,r){const p=s.profile,a=C.apdu(r.command),sw=r.statusWord;
 if(sw==="6985")return !s.selected?"No application is selected."+(p.application?" Try: app select "+p.application:" This card has not accepted one."):p.file&&!s.file?"No file is open. Try: app open "+p.file.object:"An earlier step is missing.";
 if(sw==="6A82")return a.p1===4?"This card did not find that name, here and now. Other applications may exist."+(s.selected?" The application selected before stays selected.":""):"The selected application has no file by that name.";
 if(sw==="6A88"&&p.objects.some(o=>o.hex===a.hex&&o.app&&o.app!==s.selected))return "Another application holds this. Try: app select "+p.objects.find(o=>o.hex===a.hex).app;
 if(sw==="6A88")return "The application answers, but it holds nothing under this reference.";
 if(sw.startsWith("6C"))return "The answer has a different length. Ask again with Le = "+sw.slice(2)+".";
 if(sw==="6D00")return "The card does not support this instruction. Do not search a real card for ones it does.";
 if(sw==="6E00")return "The card does not support this command class.";
 return null}
const answer=(s,r)=>{const w=why(s,r);return result(w?{...r,why:w}:r,exchange(r)+(w?"\n"+wrap("Why: "+w):""))};
const manuals={
 card:"A smart card is a small computer with no screen, clock or power of its own. It answers only when asked, and its job is to use keys without giving them away.",
 atr:"The answer to reset is the first thing a contact card says. It agrees timing and protocol. Many different cards send the same one, so it never proves what a card is. Try: atr decode 3B800181",
 apdu:"A command is CLA INS P1 P2, then optional length, data and expected length. An answer is optional data, then two status bytes. Try: apdu decode 00A4040007F04B554C41420100",
 sw:"Status words end every answer. 9000 is success. 6A82 means not found. 6982 means you are not authorised. Try: sw 6985",
 aid:"An application identifier names an application on a card. A failed SELECT leaves the current application selected.",
 tlv:"Data comes as tag, length, value, often nested. Decoding a field shows what it says, not whether it is true. Try: tlv decode 6F038401AA",
 cbor:"FIDO authenticators answer in CBOR, a compact binary form of maps and lists. Try: cbor decode A10102",
 evidence:"Observed: it happened in this session. Declared: the credential says so. Verified: a cryptographic check passed. Unknown is an answer too, and it never counts as a pass.",
 possession:"Anyone can copy a public key or certificate. Only the holder of the private key can sign a challenge nobody has seen before. Try: keys prove enterprise",
 pqc:"ML-DSA (FIPS 204) makes signatures. ML-KEM (FIPS 203) sets up encryption keys. They solve different problems. A card that lists its algorithms without them cannot use them today. A card that lists nothing has told you nothing. Either way, ask the supplier whether it can be updated.",
 replay:"A passport records every exchange. Replaying it runs them again and compares the result. That shows the record is consistent, not who made it."};
const help=`Investigate
  list                       Cards in this lab
  use CARD                   Put another card in the reader
  card connect               Power up the card
  card inspect [CARD]        Ask every documented question
  card evidence [CARD]       What is established about each part
  card evidence CARD FINDING The bytes, meaning and limit of one finding
  app list                   Applications this lab documents
  app select NAME            Ask for one application
  app read OBJECT            Read an object from it
  app open OBJECT            Open a file before reading it
  app explain [CARD]         Who and what surrounds this credential
  keys prove [CARD]          Make the card sign a new challenge
  fido info                  Ask a security key what it supports
  wallet inspect             Read a digital claim
  fido model AAGUID|HEX      Where to look up the model of a real key
  door read                  Read the number a proximity card sends
  door challenge             Ask that card to prove it is not a copy

Decide
  assess [CARD] [NEED]       Compare the evidence with a need
  needs                      Needs you can assess
  order [CHOICES]            Plan the next card order
  order compare              Compare what each type of credential can do
  card passport [CARD]       Everything established, as JSON
  lab replay FILE            Check that a passport reproduces
  keys proof                 The enrolled card's proof, as a JSON file
  keys verify FILE           Check a proof, and that changes break it

Decode your own bytes, offline
  apdu decode HEX            atr decode HEX       sw HEX
  tlv decode HEX             cbor decode HEX
  apdu send HEX              Send to the simulated card only

  help WORD                  Commands that start with a word, such as card
  man TOPIC                  ${Object.keys(manuals).join(", ")}`;
const commands=help.split("\n").filter(l=>/^  \S/.test(l)).flatMap(l=>{const c=l.trim().split(/\s{2,}/);return /decode/.test(l)?c.map(command=>({command,purpose:"Decode your own bytes, offline"})):[{command:l.slice(2,29).trim(),purpose:l.slice(29).trim()}]});
function result(data,text,code=0){return {ok:true,data,text:text??stable(data),code}}
async function execute(ctx,command,api){
 try{
 if(typeof command!=="string"||command.length>8192)throw Error("The command is too long");
 const t=command.trim().split(/\s+/);if(t[0]==="ku")t.shift();const [verb="",noun="",...rest]=t,key=(verb+" "+noun).trim(),arg=rest.join(" "),one=rest.length===1?rest[0]:null;
 const s=ctx.session,apdu=()=>{if(ctx.session.profile.kind!=="apdu")throw Error("This credential does not use card commands. Try: "+({ctap:"fido info",tag:"door read"}[ctx.session.profile.kind]??"wallet inspect"));if(!ctx.session.connected)connect(ctx.session)};
 if(!verb||verb==="help"&&!arg){const lines=noun?commands.filter(c=>c.command.split(" ")[0]===noun):commands;if(!lines.length)throw Error("No command starts with "+noun+". Type help");return result({commands:lines},noun?lines.map(c=>pad(c.command,27)+c.purpose).join("\n"):help)}
 if(key==="list")return result(catalog.cards.map(({id,vertical,name,question})=>({id,vertical,name,question})),catalog.cards.map(c=>pad(c.id,12)+pad(c.name,26)+c.question).join("\n"));
 if(key==="needs")return result(catalog.needs.map(({id,ask,why})=>({id,ask,why})),catalog.needs.map(n=>pad(n.id,14)+n.ask).join("\n"));
 if(verb==="use"&&noun&&!arg){setCard(ctx,noun);return result({card:ctx.id},ctx.session.profile.name+" is in the reader.\n"+ctx.session.profile.question)}
 if(verb==="man"){if(!arg&&own(manuals,noun))return result({topic:noun,text:manuals[noun]},wrap(manuals[noun]));throw Error("Topics: "+Object.keys(manuals).join(", "))}
 if(verb==="sw"&&noun&&!arg){const r=C.status(noun);return result(r,r.statusWord+"  "+r.meaning)}
 if(key==="card connect"&&!arg){setCard(ctx,ctx.id);const f=connect(ctx.session),a=ctx.session.profile.atr;return result(f,f.value+(a?"\nATR  "+a+"  no maker, no name":"\nNo ATR on this interface"))}
 if(key==="card inspect"||key==="card passport"||key==="lab run"){if(rest.length>1)throw Error("Name one card");let r;if(key==="card passport"&&!arg&&s.trace.length)r=passport(s);else r=await inspect(ctx,arg||ctx.id,api,key==="card inspect");return key==="card inspect"?result(r,investigation(ctx.session)+"\n\n"+summary(ctx.session).split("\n").slice(2).join("\n")):result(r)}
 if(key==="card evidence"){const w=rest.slice(),c=isCard(w[0])?w.shift():null,id=w.shift();if(w.length)throw Error("Use: card evidence [CARD] [FINDING]");if(c||!s.trace.length)await inspect(ctx,c??ctx.id,api,true);
  if(!id)return result(anatomy(ctx.session),anatomyText(ctx.session));const d=evidence(ctx.session,id);return result(d,evidenceText(d))}
 if(key==="keys proof"&&!arg)return result(await proof(api));
 if(key==="keys verify"||key==="lab replay")throw Error("This reads a file. In a terminal, outside the shell, use: ku "+key+" FILE. On the page, use Open evidence");
 if(key==="app list"&&!arg)return result(catalog.applications,Object.entries(catalog.applications).map(([n,a])=>pad(n,16)+a.aid+"  "+a.label).join("\n"));
 if(key==="app select"&&one){const h=D.selectCommand(one);apdu();return answer(s,await send(s,h,api))}
 if((key==="app read"||key==="app open")&&one){apdu();const p=s.profile,open=noun==="open",o=p.objects.find(o=>o.id===one&&(!open||p.file?.object===o.id));if(!o)throw Error(open?"No file by that name":"Nothing documented by that name. Try: "+(p.objects.map(o=>o.id).join(", ")||"nothing on this card"));return answer(s,await send(s,open?fileCommand(p):o.hex,api))}
 if(key==="app explain"&&rest.length<2){const p=card(arg||ctx.id);return result({card:p.id,standard:p.standard,roles:p.roles,layers:p.layers,boundary:p.boundary,references:catalog.sources.filter(x=>p.sources.includes(x.id))},[p.name,p.standard,"",...p.roles.map(([r,m])=>pad(r,28)+m),"",...p.layers.map(l=>pad(l.name,28)+l.standardConcept),"",p.boundary].join("\n"))}
 if(key==="keys prove"&&rest.length<2){if(arg)await inspect(ctx,arg,api);apdu();if(!api?.getRandomValues)throw Error("No random source available");const r=await send(ctx.session,D.challengeCommand(api.getRandomValues(new Uint8Array(32))),api),f=ctx.session.findings[proofOf(ctx.session)[0]];return result(f??r,exchange(r)+"\n"+(f?f.status+": "+f.value:"Select the application first"),f?.status==="Verified"?0:1)}
 if((key==="door read"||key==="door challenge")&&!arg){if(s.profile.kind!=="tag")throw Error("This card does not only send a number. Try: use proximity");const r=askDoor(s,noun==="challenge");return result(r,(noun==="challenge"?"> a new random challenge":"> power")+"\n< "+r.answer+(noun==="challenge"?"\nThe same number again. No proof was given.":""))}
 if(verb==="order"){if(!noun)return result(choices(),orderHelp());if(noun==="compare"&&t.length===2){const c=await compare(api);return result(c,compareText(c))}const o=await order(readIntent(t.slice(1)),api);return result(o,orderText(o))}
 if(key==="fido model"&&arg){const m=modelOf(rest.join(""));return result(m,"AAGUID  "+m.aaguid+"\n"+catalog.related.base+m.href+"\n"+wrap(m.limitation))}
 if(key==="fido info"&&!arg){if(s.profile.kind!=="ctap")throw Error("This is not a security key. Try: use fido");const r=getInfo(s);return result(r,"> 04\n< "+cut(r.response)+"\nversions  "+r.decoded.versions.join(", ")+"\noptions   "+Object.entries(r.decoded.options).map(([k,v])=>k+"="+v).join("  "))}
 if(key==="wallet inspect"&&!arg){if(s.profile.kind!=="wallet")throw Error("This is not a digital claim. Try: use wallets");const r=readClaim(s);return result(r,Object.entries(r).map(([k,v])=>pad(k,14)+v).join("\n"))}
 if(verb==="assess"){const words=t.slice(1),c=isCard(words[0])?words.shift():null,n=words.shift();if(words.length||(n&&!isNeed(n)))throw Error("Use: assess [CARD] [NEED]. Needs: "+catalog.needs.map(n=>n.id).join(", "));if(c||!s.trace.length)await inspect(ctx,c??ctx.id,api,true);
  if(!n)return result(assessments(ctx.session),summary(ctx.session));const a=assess(ctx.session,n);return result(a,report(ctx.session,a),ready(a)?0:1)}
 const bytes=rest.join("");
 if(key==="apdu decode"){const a=C.apdu(bytes),n=C.instruction(a),b=x=>x.toString(16).padStart(2,"0").toUpperCase();return result({...a,instruction:n},"CLA  "+b(a.cla)+"\nINS  "+b(a.ins)+"  "+n+"\nP1   "+b(a.p1)+"\nP2   "+b(a.p2)+(a.lc===null?"":"\nLc   "+a.lc+"\nData "+a.data)+(a.le===null?"":"\nLe   "+a.le+(a.le===256?" (as many as there are)":"")))}
 if(key==="atr decode"){const a=C.atr(bytes);return result(a,"Protocols   "+a.protocols.map(p=>"T="+p).join(", ")+"\nInterface   "+(a.interfaceBytes.join(" ")||"defaults")+"\nHistorical  "+(a.historicalBytes||"none")+"\nCheck byte  "+a.checkByte+"\nThis sets up communication. It does not identify the card.")}
 if(key==="tlv decode"){const r=C.parseTlv(bytes);return result(r,tree(r))}
 if(key==="cbor decode")return result(C.cbor(bytes));
 if(key==="apdu send"){C.apdu(bytes);apdu();return answer(ctx.session,await send(s,bytes,api))}
 throw Error("Unknown command. Type help");
 }catch(e){return {ok:false,data:{error:String(e.message||e)},text:String(e.message||e),code:2}}
}
return {brief,standing,scope:SCOPE,wrap,catalog,card,need,context,setCard,connect,send,findings,anatomy,evidence,meaning,assess,assessments,passport,inspect,finish,order,orderText,orderCommand,compare,compareText,related,modelOf,trustNote:OUTSIDE,readIntent,replay,restore,rebuildOrder,proof,verifyProof,execute,nextStep,conclusion,stable,commands,investigation,report,summary,exchange,help,manuals};
});

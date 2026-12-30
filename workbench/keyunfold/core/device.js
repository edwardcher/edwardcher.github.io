(function(root,factory){if(typeof module!=="undefined"&&module.exports)module.exports=factory(require("./codec"),require("./catalog").applications);else root.KUDevice=factory(root.KUCodec,root.KUCatalog.applications)})(globalThis,function(C,apps){
"use strict";
function session(profile){return {profile,connected:false,selected:false,file:false,trace:[],findings:{}}}
function connect(s){s.connected=true;s.selected=false;s.file=false;return {transport:s.profile.transport,atr:s.profile.atr??null}}
function disconnect(s){s.connected=false;s.selected=false;s.file=false}
function record(s,event){s.trace.push(event);return event}
const holds=p=>p.applications??(p.application?[p.application]:[]);
const keyOf=s=>s.profile.testKeys?.[s.selected]??s.profile.testKey;
/* A card that only sends a number. Asked to prove itself, it can only send the number again. */
function door(s,event){if(s.trace.length>=128)throw Error("Session exchange limit reached; reconnect to start a new session");if(!s.connected)throw Error("Connect the card first");return record(s,{event,answer:s.profile.number})}
const obj=(p,id)=>p.objects.find(o=>o.id===id);
const objectBytes=o=>C.tlv(o.tag,o.hexValue?C.bytes(o.hexValue):o.value);
function response(s,a,sw,data=[],meaning=null){const raw=C.hex(data);const r={command:a.hex,statusWord:sw,status:C.status(sw).meaning,data:raw,response:raw+sw,meaning:meaning||C.status(sw).meaning,selected:!!s.selected,fileSelected:s.file};return record(s,r)}
function transmit(s,h){
 if(s.trace.length>=128)throw Error("Session exchange limit reached; reconnect to start a new session");if(!s.connected)throw Error("Connect the card first");if(s.profile.kind!=="apdu")throw Error("This profile does not use APDUs");
 const a=C.apdu(h),p=s.profile,fail=sw=>response(s,a,sw),ok=(data,meaning)=>{if(a.le!==null&&data.length>a.le)return response(s,a,"6C"+data.length.toString(16).padStart(2,"0").toUpperCase(),[],"Response not returned: expected length differs");return response(s,a,"9000",data,meaning)};
 if(a.cla===0&&a.ins===0xA4){
  if(a.p1===4&&a.p2===0){if(a.case!=="4S")return fail("6700");const name=holds(p).find(n=>apps[n].aid===a.data);if(!name)return fail("6A82");/* A failed SELECT leaves the current application selected (SP 800-73-5 Part 2, 3.1.1). */const app=apps[name],fci=C.tlv("6F",[...C.tlv("84",C.bytes(app.aid)),...C.tlv("50",app.label)]);if(fci.length>a.le)return response(s,a,"6C"+fci.length.toString(16).padStart(2,"0").toUpperCase(),[],"Selection not completed: expected length differs");s.selected=name;s.file=false;return ok(fci,"Application selected")}
  if(a.p1===0&&a.p2===0){if(!s.selected)return fail("6985");if(a.case!=="4S"||a.lc!==2)return fail("6700");if(!p.file||a.data!==p.file.fid)return fail("6A82");const fcp=C.tlv("62",[...C.tlv("83",C.bytes(p.file.fid)),...C.tlv("80",Uint8Array.from([C.ascii(obj(p,p.file.object).value).length]))]);if(fcp.length>a.le)return response(s,a,"6C"+fcp.length.toString(16).padStart(2,"0").toUpperCase());s.file=true;return ok(fcp,"File selected")}
  return fail("6A86");
 }
 if(a.cla===0x80&&a.ins===0xCA){
  if(!s.selected)return fail("6985");if(a.case!=="2S"||a.p1!==0)return fail(a.case!=="2S"?"6700":"6A86");
  const o=p.objects.find(o=>o.hex==="80CA00"+a.p2.toString(16).padStart(2,"0").toUpperCase()+"00");if(!o||o.value===null||(o.app&&o.app!==s.selected))return fail("6A88");return ok(objectBytes(o),"Object read");
 }
 if(a.cla===0&&a.ins===0xB0){
  if(!s.selected||!s.file)return fail("6985");if(a.case!=="2S"||a.p1!==0||a.p2!==0)return fail("6A86");if(!p.file)return fail("6A82");return ok(C.ascii(obj(p,p.file.object).value),"File read");
 }
 if(a.cla===0&&a.ins===0xB2){
  if(!s.selected)return fail("6985");if(a.case!=="2S")return fail("6700");if(!p.record||a.p1!==p.record.number||a.p2!==(p.record.sfi<<3|4))return fail("6A83");const data=C.tlv("70",p.record.objects.flatMap(id=>Array.from(objectBytes(obj(p,id)))));return ok(data,"Record read");
 }
 return fail(a.cla===0||a.cla===0x80?"6D00":"6E00");
}
// Prove possession of the enrolled key. The virtual card signs with its published test key.
function challengeCommand(challenge){if(challenge.length!==32)throw Error("A challenge has 32 bytes");return "8088000020"+C.hex(challenge)+"00"}
const isChallenge=h=>/^8088000020[0-9A-F]{64}00$/.test(h);
function signed(s,h,signature){const a=C.apdu(h);if(s.trace.length>=128)throw Error("Session exchange limit reached; reconnect to start a new session");if(!s.connected)throw Error("Connect the card first");if(!s.selected)return response(s,a,"6985");if(!keyOf(s))return response(s,a,"6A88");if(signature?.length!==64)throw Error("Invalid signature length");return response(s,a,"9000",signature,"Challenge signed")}
function selectCommand(name){if(!Object.hasOwn(apps,name))throw Error("Unknown application: "+name+". Try: "+Object.keys(apps).join(", "));const aid=apps[name].aid;return "00A40400"+(aid.length/2).toString(16).padStart(2,"0").toUpperCase()+aid+"00"}
return {keyOf,door,session,connect,disconnect,transmit,selectCommand,challengeCommand,isChallenge,signed};
});

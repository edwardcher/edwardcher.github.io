// Embedded SCT preflight. Count is an upper bound, not a trust decision.
export const CT_OID='1.3.6.1.4.1.11129.2.4.2';
export function ctAssessment(c,{platform='apple',registry=null,excluded=[]}={}){
 const e=c.extensions.find(x=>x.oid===CT_OID),entries=e?.decoded?e.value.entries:[];
 const lifetime=Math.ceil((Date.parse(c.notAfter)-Date.parse(c.notBefore)+1)/86400000);
 const required=lifetime>0&&lifetime<=398?(lifetime<=180?2:3):null;
 const logs=new Map((registry?.operators||[]).flatMap(op=>[...(op.tiled_logs||[]),...(op.logs||[])].map(l=>[l.log_id,{name:l.description,operator:op.name,key:l.key,state:l.state}])));
 const rows=entries.map(s=>{const key=btoa(String.fromCharCode(...s.logID.split(':').map(x=>parseInt(x,16))));return {...s,...logs.get(key),excluded:excluded.includes(s.logID)};});
 const distinct=[...new Map(rows.filter(x=>!x.excluded).map(x=>[x.logID,x])).values()];
 const operators=new Map();for(const x of distinct)if(x.operator)operators.set(x.operator,(operators.get(x.operator)||0)+1);
 const resolved=distinct.every(x=>x.operator),cap=required===2?1:2;
 const upper=resolved?Array.from(operators.values()).reduce((n,x)=>n+Math.min(x,cap),0):distinct.length;
 return {platform,lifetime,required,rows,distinct:distinct.length,upper,operators:operators.size,resolved,malformed:!!e&&!e.decoded,margin:required===null?null:upper-required,registryPresent:!!registry};
}

export function ctHealth(c,options={}){
 const a=ctAssessment(c,options), impact='Customers or applications may be unable to connect securely.',action='Verify log eligibility, signatures and the affected client policy.';
 if(a.malformed)return {tone:'warn',label:'Review required',message:'Transparency records could not be decoded.',impact,action};
 if(a.margin===null)return {tone:'unknown',label:'Unverified',message:'Certificate lifetime is outside the modelled policy.',impact,action};
 if(a.margin<0)return {tone:'warn',label:'Potential shortfall',message:'Not enough embedded transparency records under the modelled policy.',impact,action};
 if(a.margin===0)return {tone:'warn',label:'At risk · no spare records',message:`${a.distinct} distinct transparency records detected. Losing one qualifying record could cause a connection failure.`,impact,action};
 return {tone:'unknown',label:'Unverified · potential redundancy',message:'Numerical spare capacity is present, but compliance is not established.',impact,action};
}

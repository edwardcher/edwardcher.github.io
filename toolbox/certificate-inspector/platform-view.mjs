// Evidence-first CT digest. Registry state is not a platform policy verdict.
export function platformDigest(a,results=[]){
 const active=a.rows.map((r,i)=>({...r,result:results[i]||'Pending'})).filter(r=>!r.excluded);
 const verified=new Set(active.filter(r=>r.result==='Signature verified').map(r=>r.logID)).size;
 return {verified,active,shortfall:a.required!==null&&a.distinct<a.required,platforms:[{name:'Apple',detail:a.required===null?'Threshold not established':`${a.distinct} distinct embedded logs / ${a.required} modelled minimum`,status:a.required!==null&&a.distinct<a.required?'Potential shortfall':'Unverified'},{name:'Chrome',detail:'Registry state is not policy eligibility',status:'Unverified'},{name:'Android',detail:'App and platform policy required',status:'Unverified'}]};
}

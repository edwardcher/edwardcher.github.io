import {contextRef,opening,initiatives} from './context/knowledge.mjs';
import {validate,projection,effectiveFinance,roles} from './model.mjs?v=2.1.244';
export function evaluate(project){
 const p=validate(structuredClone(project)),d=initiatives[p.initiative],f=projection(p),finance=effectiveFinance(p),findings=[];
 const add=(id,severity,message)=>findings.push({id,severity,message});
 if(p.controls.some(c=>c.status==='Gap'))add('control-gap','block','Remediate recorded control gaps before scale.');
 if(p.risk.disposition==='Return for remediation')add('risk-remediation','block','Resolve the recorded risk remediation requirement.');
 if(f.net<=0||f.npv<=0)add('economics','review','Reassess scope and investment; projected net benefit or NPV is not positive.');
 if(finance.investment>finance.budget)add('budget','review','Reconcile the investment with the recorded budget.');
 if(p.controls.some(c=>c.status!=='Validated'||!c.evidence.trim()))add('assurance','condition','Validate '+d.controls.filter((_,i)=>p.controls[i].status!=='Validated'||!p.controls[i].evidence.trim()).join(', ')+'.');
 if(p.systems.some(c=>!['Compatible','Remediated'].includes(c.status)))add('delivery','condition','Resolve readiness for '+d.systems.filter((_,i)=>!['Compatible','Remediated'].includes(p.systems[i].status)).join(', ')+'.');
 if(p.risk.applicability==='Unassessed'||p.risk.disposition!=='Recommend acceptance')add('risk','condition','Confirm applicability and obtain an authorised residual-risk decision.');
 if(roles.some(r=>p.reviews[r]!=='Reviewed'))add('review','incomplete','Complete outstanding executive reviews.');
 if(p.decision.choice==='Pending'||!p.decision.rationale.trim())add('decision','incomplete','Record the executive recommendation and rationale.');
 const has=s=>findings.some(x=>x.severity===s);let direction,tone;
 if(has('block')){direction='Resolve material risks before proceeding.';tone='adverse';}
 else if(['Decline','Defer','Return for revision'].includes(p.decision.choice)){direction={Decline:'Do not proceed with the current proposal.',Defer:'Defer the proposed investment.', 'Return for revision':'Revise the proposal.'}[p.decision.choice];tone='conditional';}
 else if(has('review')){direction='Reconsider the investment.';tone='conditional';}
 else if(has('incomplete')){direction='Complete the assessment.';tone='neutral';}
 else {direction='Proceed with conditions.';tone='conditional';}
 const outcome=opening(p.initiative,p.current,p.solution);
 return {schema:'edwardcher.decision.v1',context:{...contextRef},project:{id:p.id,revision:p.revision,initiative:p.initiative},outcome,direction,tone,recordedRecommendation:p.decision.choice,findings,conditions:findings.length?findings.slice(0,2).map(x=>x.message).join(' '):'Confirm accountable owners and the recorded decision conditions.',formalApproval:false};
}

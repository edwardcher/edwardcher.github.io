// Deterministic editorial propositions; goals, not verified outcomes.
export function opening(initiative,current,target){
 const s=target.toLowerCase(), c=current.toLowerCase();
 switch(initiative){
 case 'passwordless': return s.includes('smart card')&&s.includes('mobile')?'Reduce reliance on passwords while supporting both desk-based and mobile work.':s.includes('smart card')?'Bring phishing-resistant sign-in to the workforce through governed card issuance.':s.includes('security key')?'Replace reusable secrets with phishing-resistant credentials for eligible sign-ins.':'Make everyday sign-in simpler with passkeys and a governed recovery journey.';
 case 'converged':return 'Unify credential operations across physical and digital access while preserving distinct trust policies.';
 case 'mfa':return s.includes('security key')||s.includes('smart card')?'Strengthen authentication with hardware-backed factors and controlled fallback.':s.includes('push')?'Improve approval experiences while governing enrolment and push abuse.':c.includes('sms')?'Reduce dependence on SMS delivery through managed app-based authentication.':'Modernise factor management and strengthen enrolment and recovery.';
 case 'psd2':return s.includes('smart card')||s.includes('security key')?'Combine stronger customer authentication with payment-specific authorisation and validated transaction binding.':'Make payment approvals transaction-specific while preserving a usable customer journey.';
 case 'psd3':return 'Bring device, behavioural and financial signals together to inform payment risk decisions and authentication.';
 default:return 'Evaluate the proposed transformation against business objectives, assurance and delivery readiness.';
 }
}

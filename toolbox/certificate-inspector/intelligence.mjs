import {ctAssessment,CT_OID} from './ct.mjs?v=182';
// Local, deterministic operational inference. No network or trust verdict.
export function intelligence(c,{links=[],selected=0,now=Date.now(),hostname='',profile='',days=30}={}){
 const ext=o=>c.extensions.find(e=>e.oid===o), val=o=>ext(o)?.decoded?ext(o).value:null;
 const ku=val('2.5.29.15'),eku=val('2.5.29.37'),san=val('2.5.29.17'),bc=val('2.5.29.19'),aia=val('1.3.6.1.5.5.7.1.1'),crl=val('2.5.29.31');
 const out=[],add=(id,level,title,evidence,impact,action)=>out.push({id,level,title,evidence,impact,action});
 const remaining=(Date.parse(c.notAfter)-now)/86400000;
 if(now<Date.parse(c.notBefore)||remaining<0)add('validity','issue','Certificate outside validity window',c.notBefore+' — '+c.notAfter,'Time-validating clients may reject it.','Check clock, issuance and deployment dates.');
 else if(remaining<=days)add('renewal','review','Renewal window approaching',Math.ceil(remaining)+' days remaining','A failed renewal or rollout can interrupt service.','Test replacement and chain deployment before expiry.');
 if(eku?.includes('TLS server')&&eku.includes('TLS client'))add('dual','review','Renewal may change client authentication capability','Both serverAuth and clientAuth EKUs are present.','If reused for outbound mTLS, a server-only replacement may be rejected. Public CA issuance policies are moving toward separate purposes; this is not an existing certificate failure.','Confirm actual usage and CA renewal profile; separate server and client credentials if needed.');
 if(eku?.includes('TLS server')&&ku&&!ku.includes('digitalSignature'))add('tls-sign','review','Modern TLS handshake compatibility','Server EKU without digitalSignature in Key Usage.','TLS 1.3 certificate authentication requires signing capability.','Check intended TLS versions and certificate profile.');
 if(bc?.ca===true&&ku&&!ku.includes('keyCertSign'))add('ca-ku','issue','CA signing constraint conflict','CA=true but keyCertSign absent in present Key Usage.','Certificate path validation can reject this issuer.','Review CA issuance profile.');
 if(bc?.ca!==true&&ku?.includes('keyCertSign'))add('leaf-ku','review','Signing role inconsistency','keyCertSign present without decoded CA=true.','The key usage does not establish a valid CA role.','Review basic constraints and issuance profile.');
 if(c.key==='RSA'&&c.keyBits<2048)add('rsa','review','Legacy RSA compatibility',`${c.keyBits}-bit RSA`,'Modern relying-party policies may reject this key size.','Check platform policy and plan replacement.');
 if(/SHA-?1|MD5|1\.2\.840\.113549\.1\.1\.[45]$/.test(c.signature))add('sig','review','Legacy signature policy',c.signature,'Modern trust policies may reject legacy signatures.','Check chain algorithms and reissue where necessary.');
 for(const e of c.extensions.filter(e=>e.critical&&!e.decoded))add('critical-'+e.oid,'review','Uninterpreted critical extension',e.oid,'A relying party that cannot process this critical extension must reject the certificate.','Inspect ASN.1 evidence and relying-party support.');
 const own=links.filter(l=>l.child===selected&&l.parent!==selected);if(own.some(l=>l.status==='Issuer not supplied'))add('issuer','unknown','Issuer evidence missing',c.issuer,'Path validation cannot be established from this collection; this does not prove a server chain fault.','Add issuer certificates and verify the deployed chain separately.');
 else if(own.length&&!own.some(l=>l.status==='Signature verified'))add('issuer-link','unknown','No verified issuer link',own.map(l=>l.status).join(', '),'The supplied candidates do not establish an issuer signature link.','Check issuer selection and supported algorithms.');
 if(aia?.some(x=>x.method==='OCSP'||x.method==='CA Issuers')||crl?.some(x=>x.uris?.length))add('network','conditional','Restricted-network validation dependency','Issuer or revocation service locations are advertised.','Clients relying on retrieval or online status may fail or stall when those services are unreachable. HTTP alone is not a defect.','Check intermediate delivery and relying-party revocation behavior.');
 const dns=san?.filter(x=>x.type==='DNS').map(x=>x.value.toLowerCase())||[];
 if(profile==='TLS Server Authentication'&&hostname&&san!==null){const h=hostname.toLowerCase().replace(/\.$/,'');if(!dns.some(d=>d===h||(d.startsWith('*.')&&h.split('.').length===d.split('.').length&&h.endsWith(d.slice(1)))))add('name','review','DNS hostname mismatch',hostname+' vs '+dns.join(', '),'DNS-name validation may reject this endpoint (IP SAN matching not evaluated).','Use a covered DNS name or reissue.');}
 if(eku?.includes('TLS server')||ext(CT_OID)){
 const ct=ctAssessment(c);
 if(ct.malformed)add('ct-malformed','review','SCT extension cannot be decoded','Embedded SCT parsing failed.','Malformed or unsupported SCT encoding may prevent CT validation.','Inspect original bytes and obtain the client error.');
 else if(ct.margin!==null&&ct.margin<0)add('ct-count','review','Embedded SCT count insufficient for Apple policy',`${ct.distinct} distinct embedded logs; ${ct.required} required for ${ct.lifetime} days.`,'Publicly trusted Apple TLS clients may reject the certificate unless qualifying handshake SCTs satisfy the alternative policy.','Check actual TLS handshake and platform CT policy.');
 else if(ct.margin===0)add('ct-margin','review','No embedded SCT redundancy',`${ct.distinct} distinct embedded logs; ${ct.required} required for ${ct.lifetime} days.`,'If one embedded SCT is ineligible, the embedded count alone cannot satisfy Apple policy.','Check log eligibility, signatures, operator diversity and handshake SCT delivery.');
 }
 return out.sort((a,b)=>['issue','review','conditional','unknown'].indexOf(a.level)-['issue','review','conditional','unknown'].indexOf(b.level));
}

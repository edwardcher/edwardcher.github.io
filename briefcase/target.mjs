// Canonical passkey form factors; omitted selection is the legacy PC default.
export const factors=Object.freeze({'security-key':'Security key','smart-card':'FIDO smart card',mobile:'Mobile',pc:'PC'});
export function validateFactors(v){if(!Array.isArray(v)||v.length<1||v.length>2||new Set(v).size!==v.length||v.some(k=>!Object.hasOwn(factors,k)))throw Error('Select one or two valid passkey form factors');return v;}
export const selectedFactors=s=>validateFactors(s.passkeyFactors??['pc']);
export const targetLabel=(s,fallback)=>s.t===0?'Passkeys · '+selectedFactors(s).map(k=>factors[k]).join(' + '):s.t===2?s.method:fallback;

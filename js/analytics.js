/* First-party, deliberately limited Umami transport. Never pass application data. */
(()=>{
  'use strict';
  if(location.protocol!=='https:'||location.hostname!=='edwardcher.online'||window.top!==window.self)return;
  if(window.EdwardcherAnalytics)return;
  const path=location.pathname;
  const allowed=new Set(['boardroom.initiative.selected','boardroom.company.opened','certificate.decoded','certificate.inspect.opened','mds.search.completed','mds.search.no_results','mds.authenticator.opened','mds.platform.filtered','mds.certification.filtered','mds.shuffle.used','mds.reference.exported','mds.source.opened','briefcase.document.opened','briefcase.brief.opened']);
  const enabled=()=>{try{return !localStorage.getItem('umami.disabled')&&navigator.globalPrivacyControl!==true&&navigator.doNotTrack!=='1'&&window.doNotTrack!=='1';}catch{return false;}};
  let referrer='';try{const r=new URL(document.referrer);if(r.origin!==location.origin&&['https:','http:'].includes(r.protocol))referrer=r.origin;}catch{}
  const send=(name)=>{if(!enabled()||(name&&!allowed.has(name)))return;const payload={website:'7a6e629a-f4d7-4b43-bc59-5e1de4c8b888',hostname:'edwardcher.online',url:path,referrer,language:navigator.language,screen:`${screen.width}x${screen.height}`};if(name)payload.name=name;try{fetch('https://gateway.umami.is/api/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'event',payload}),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',keepalive:true}).catch(()=>{});}catch{}};
  window.EdwardcherAnalytics=Object.freeze({track:name=>{if(typeof name==='string'&&allowed.has(name))send(name);}});
  send();
})();

const app=document.getElementById('app'),loading=document.getElementById('app-loading'),bar=loading.querySelector('progress'),label=loading.querySelector('[data-loading-label]');
function progress(value,message){bar.value=value;label.textContent=message;}
const onProgress=e=>progress(e.detail.value,e.detail.label);
document.addEventListener('briefcase-progress',onProgress);
try{progress(25,'Loading initiative framework and decision engine…');await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await import('./app.mjs?v=2.1.244');if(!app.hasChildNodes())throw Error('Empty workspace');progress(100,'Workspace ready');app.hidden=false;}catch(error){console.error('Briefcase initialisation failed',error);document.getElementById('app-fallback').hidden=false;}finally{loading.hidden=true;document.removeEventListener('briefcase-progress',onProgress);}

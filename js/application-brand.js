// Presentation only; never use embedding as access control.
if(window.self!==window.top||new URLSearchParams(location.search).get('embed')==='1')document.documentElement.classList.add('ec-app-embedded');
(()=>{
// Embedded experiments must never navigate their own frame to another document.
if(window.self!==window.top){
 const isolate=()=>{for(const a of document.querySelectorAll('a[href]')){const href=a.getAttribute('href');if(!href||href.startsWith('#')||a.hasAttribute('download'))continue;const url=new URL(href,location.href);if(!['http:','https:'].includes(url.protocol))continue;a.target='_blank';a.rel='noopener noreferrer';}};
 document.addEventListener('DOMContentLoaded',()=>{isolate();new MutationObserver(isolate).observe(document.body,{childList:true,subtree:true});});
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||a.hasAttribute('download')||a.getAttribute('href').startsWith('#'))return;const url=new URL(a.href,location.href);if(['http:','https:'].includes(url.protocol)){a.target='_blank';a.rel='noopener noreferrer';}},true);
 return; // No global application navigation shortcuts in an experiment frame.
}
const editing=e=>e.target.closest?.('input,textarea,select,[contenteditable],[role="textbox"]');
const menus=()=>[...document.querySelectorAll('.ec-app-menu')].filter(m=>m.getClientRects().length);
let lastG=0;
function close(m){m.open=false;m.querySelector('summary').focus();lastG=0;}
function open(m){m.open=true;m.querySelector('nav a,nav button')?.focus();lastG=0;}
document.addEventListener('pointerdown',e=>{for(const m of document.querySelectorAll('.ec-app-menu[open]'))if(!m.contains(e.target))m.open=false;},true);
document.addEventListener('click',e=>{for(const m of document.querySelectorAll('.ec-app-menu[open]'))if(!m.contains(e.target)||e.target.closest?.('.ec-app-menu a,.ec-app-menu button'))m.open=false;},true);
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.metaKey||e.altKey||editing(e)||document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])'))return;
 const all=menus(),m=all.find(x=>x.open);if(!all.length)return;
 const key=e.key;let handled=true;if(e.ctrlKey){if(m&&['d','u'].includes(key)){e.preventDefault();e.stopImmediatePropagation();}return;}
 if(key==='m'&&!e.repeat){m?close(m):open(all[0]);}
 else if(m){const links=[...m.querySelectorAll('nav a,nav button')],i=links.indexOf(document.activeElement);if(key!=='g')lastG=0;
 if(key==='Escape')close(m);
 else if(['h','l'].includes(key)){} // Flat menu: navigation never activates a link.
 else if(['j','k','ArrowDown','ArrowUp'].includes(key)){const step=['j','ArrowDown'].includes(key)?1:-1;links[i<0?(step>0?0:links.length-1):(i+step+links.length)%links.length]?.focus();}
 else if(key==='G')links.at(-1)?.focus();
 else if(key==='g'){if(!e.repeat&&lastG&&performance.now()-lastG<600){links[0]?.focus();lastG=0;}else if(!e.repeat)lastG=performance.now();}
 else if(key==='o'||key==='Enter'){if(i>=0&&!e.repeat)links[i].click();else if(i<0)links[0]?.focus();}
 else if(key==='Tab'){m.open=false;handled=false;}
 else if(key==='/'){m.open=false;handled=false;}
 else if(key==='?'){const help=m.querySelector('.ec-menu-help,#shortcuts,#keyboard-help-open');if(help){close(m);help.click();}else{close(m);handled=false;}}
 else handled=true; // prevent application shortcuts leaking through an open menu
 }else handled=false;
 if(handled){e.preventDefault();e.stopImmediatePropagation();}
},true);
// Reading shortcuts only on tools without a page-level Vim navigation model.
if(/^\/(toolbox\/browser-footprint|toolbox\/security-key-test|toolbox\/certificate-inspector|labs\/behavioral-stroke|workbench\/keyunfold|workbench\/invisible-signal)\/?$/.test(location.pathname)){
 let g=0;document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.isComposing||e.metaKey||e.altKey||editing(e)||e.target.closest?.('#exercise,dialog,.asn-explorer')|| (e.ctrlKey&&!['d','u'].includes(e.key))||document.querySelector('dialog[open],.ec-app-menu[open],.verdict-popover[open],.companion-menu[open],.sample-menu[open],.certificate-picker[open]'))return;
 if(e.key!=='g')g=0;switch(e.key){case 'd':if(!e.ctrlKey)return;window.scrollBy(0,innerHeight/2);break;case 'u':if(!e.ctrlKey)return;window.scrollBy(0,-innerHeight/2);break;case 'j':window.scrollBy(0,100);break;case 'k':window.scrollBy(0,-100);break;case 'G':window.scrollTo(0,document.documentElement.scrollHeight);break;case 'g':if(!e.repeat&&g&&performance.now()-g<600){window.scrollTo(0,0);g=0;}else if(!e.repeat)g=performance.now();break;default:return;}e.preventDefault();});
}
})();

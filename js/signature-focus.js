/* Same DOM, no content cloning or fullscreen API. */
(()=>{
 const root=document.documentElement, manual=document.querySelector('[data-focus-manual]'), reader=['/blog/','/identity/','/experiments/','/beyond/','/workbench/','/toolbox/'].some(prefix=>location.pathname.startsWith(prefix))?document.querySelector('[data-focus-reader]'):null, target=manual||reader;
 if(!target)return;
 let active=false, savedY=0, previous=null; target.tabIndex=-1;
 function restoreFocus(){const candidate=previous; if(candidate instanceof HTMLElement && candidate!==target && candidate!==document.body && candidate.isConnected && candidate.getClientRects().length && !candidate.closest('dialog:not([open]),[hidden],[inert]')){candidate.focus({preventScroll:true});}else{document.activeElement?.blur?.();}}
 const bar=document.createElement('div');bar.className='focus-status';bar.hidden=true;
 bar.innerHTML='<span class="focus-mode"></span><progress max="100" value="0" aria-label="Reading progress"></progress><span class="focus-percent"></span><span class="focus-section"></span><button type="button" data-navigation-help aria-label="Navigation help">?</button><button type="button" class="focus-exit">Exit <kbd>z</kbd></button>';
 document.body.append(bar);
 const exit=bar.querySelector('.focus-exit');exit.innerHTML='Quit <kbd>q</kbd>';exit.setAttribute('aria-label','Quit Focus mode'); bar.querySelector('[data-navigation-help]').addEventListener('click',()=>document.querySelector('#reading-dialog')?.showModal());
 function headings(){return [...target.querySelectorAll('h2,h3')].filter(h=>h.getClientRects().length&&!h.closest('details,.reading-end,.instrument-block'));}
 function progress(){if(!active)return;const max=Math.max(0,root.scrollHeight-innerHeight),p=max?Math.round(Math.max(0,Math.min(100,scrollY/max*100))):100;bar.querySelector('progress').value=p;bar.querySelector('.focus-percent').textContent=p+'%';if(reader){const hs=headings();const i=hs.findLastIndex(h=>h.getBoundingClientRect().top<=80);bar.querySelector('.focus-section').textContent=hs.length?(i<0?'Introduction':`Section ${i+1}/${hs.length}`):'';}}
 function anchor(){if(scrollY<20)return null;const nodes=[...target.querySelectorAll('.post-body p,.post-body h2,.post-body h3,.post-body details,.post-body figure,.post-body li')].filter(e=>e.getClientRects().length);const el=nodes.find(e=>{const r=e.getBoundingClientRect();return r.bottom>90&&r.top<innerHeight;});return el?{el,offset:el.getBoundingClientRect().top}:null;}
 function set(on){if(active===on)return;const mark=reader?anchor():null;active=on;if(on){savedY=scrollY;previous=document.activeElement;root.classList.add('signature-focus',manual?'focus-manual':'focus-reader');bar.hidden=false;bar.querySelector('.focus-mode').textContent=manual?'MANUAL / EDWARDCHER(7)':'FOCUS_ / less';}else{root.classList.remove('signature-focus','focus-manual','focus-reader');bar.hidden=true;}requestAnimationFrame(()=>{if(on)target.focus({preventScroll:true});if(mark&&mark.el.getClientRects().length)scrollTo({top:Math.max(0,scrollY+mark.el.getBoundingClientRect().top-mark.offset),behavior:'instant'});else scrollTo({top:manual&&!on?savedY:0,behavior:'instant'});if(!on)restoreFocus();progress();});document.querySelectorAll('[data-focus-toggle]').forEach(b=>{b.setAttribute('aria-pressed',String(active));b.textContent=active?'Exit Focus (z)':'Enter Focus (z)';});}
 document.querySelectorAll('[data-focus-toggle]').forEach(b=>{b.hidden=false;b.textContent='Enter Focus (z)';b.addEventListener('click',()=>{b.closest('dialog')?.close();set(!active);});});
 exit.addEventListener('click',()=>set(false));addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);
 addEventListener('keydown',e=>{if(e.defaultPrevented||e.isComposing||e.repeat||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable],iframe,[role="textbox"]')||document.querySelector('dialog[open],.site-menu[open]')||root.classList.contains('vim-link-mode'))return;
 if(e.ctrlKey){if(active&&manual&&e.key.toLowerCase()==='c'&&!window.getSelection()?.toString()){e.preventDefault();e.stopImmediatePropagation();set(false);}return;}
 if(e.key==='z'||(active&&e.key==='Escape')){e.preventDefault();e.stopImmediatePropagation();set(!active);return;}
 if(active&&e.key==='q'){e.preventDefault();e.stopImmediatePropagation();set(false);return;}
 if(active&&e.key===' '&&!e.target.closest?.('button,a,summary,[role=button]')){e.preventDefault();e.stopImmediatePropagation();scrollBy(0,(e.shiftKey?-1:1)*innerHeight*.85);return;}
 if(active&&(e.key==='n'||e.key==='N')){const sections=headings(),next=e.key==='n'?sections.find(h=>h.getBoundingClientRect().top>25):sections.reverse().find(h=>h.getBoundingClientRect().top< -5);if(next){e.preventDefault();next.scrollIntoView({block:'start'});}}
 },true);

})();

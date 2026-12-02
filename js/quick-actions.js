/* One registry drives quick actions and their documentation. Existing scoped Vim handlers retain priority. */
(()=>{
const path=location.pathname.replace(/\/$/,'');
const configs={
'/toolbox/jwt-workbench':['JWT++ Debugger',[['i','Focus input','#inspect.active #tokenInput,#diagnose.active #diagnoseInput','focus'],['a','Analyze','#inspect.active #analyzeToken,#diagnose.active #diagnoseBtn'],...Array.from({length:5},(_,i)=>[String(i+1),['Inspect','Diagnose','Journeys','Provider','Reference'][i],`.navbtn[data-page="${['inspect','diagnose','journeys','provider','reference'][i]}"]`])]],
'/fido-mds-explorer':['FIDO MDS Explorer',[['i','Search authenticators','#search','focus'],['n','Next authenticator','#next'],['N','Previous authenticator','#prev']]],
'/toolbox/security-key-test':['FIDO Security Key Test',[['i','Focus test identity','#username','focus'],['r','Focus Register','#enroll','focus'],['a','Focus Authenticate','#auth','focus'],['v','API Inspector','#open-inspector']]],
'/toolbox/browser-footprint':['Browser Footprint',[['r','Replay portrait','#replay'],['v','Explore fingerprint inputs','[data-json-inspect="hashinput"]'],['y','Copy fingerprint hash','#copyhash']]],
'/toolbox/identity-globe':['Identity Globe',[['r','Reset view','#reset'],['p','Toggle hotspot animation','#motion']]],
'/labs/certificate-inspector':['Certificate Trust Inspector',[['i','Focus certificate input','#pem','focus'],['o','Open certificate file','#file'],['a','Inspect certificate','#inspect'],['c','Compare certificates','#compare-tab'],...['overview','usage','chain','compare','assess','details'].map((v,i)=>[String(i+1),v[0].toUpperCase()+v.slice(1),`#${v}-tab`])]],
'/labs/behavioral-stroke':['Behavioral Stroke',[['1','Discover','#discover','jump'],['2','Establish','#baseline','jump'],['3','Challenge','#challenge','jump']]]};
const config=configs[path];if(!config)return;
const [name,actions]=config;const menu=document.querySelector('.ec-app-menu');if(!menu)return;
const nav=menu.querySelector('nav');const legacy=nav.querySelector('#shortcuts,#keyboard-help-open');
const button=document.createElement('button');button.type='button';button.className='ec-menu-help';button.textContent='Keyboard shortcuts  ?';if(legacy){legacy.hidden=true;legacy.style.display='none';}nav.append(button);
const dialog=document.createElement('dialog');dialog.className='ec-quick-help';dialog.setAttribute('aria-labelledby','ec-quick-title');
const title=document.createElement('h2');title.id='ec-quick-title';title.textContent='Keyboard shortcuts_';const label=document.createElement('p');label.className='ec-quick-label';label.textContent=name;const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close keyboard shortcuts');close.className='ec-quick-close';close.onclick=()=>dialog.close();dialog.append(label,title,close);
function section(label,rows){const h=document.createElement('h3');h.textContent=label;const dl=document.createElement('dl');for(const [key,desc] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=desc;dl.append(dt,dd);}dialog.append(h,dl);}
section('Quick actions',actions);section('Site navigation',[['m','Application menu'],['/','Site search'],['?','Keyboard help'],['Tab / Shift+Tab','Move between controls'],['Enter','Activate focused action'],['Esc','Close overlay']]);if(legacy){const more=document.createElement('button');more.type='button';more.textContent='Detailed application shortcuts';more.onclick=()=>{dialog.close();legacy.click();};dialog.append(more);}const note=document.createElement('p');note.textContent='Quick actions pause while typing or using a modal. Existing contextual navigation takes precedence.';dialog.append(note);document.body.append(dialog);
let restore;function show(){if(dialog.open)return;restore=menu.open?menu.querySelector('summary'):document.activeElement;menu.open=false;dialog.showModal();close.focus();}button.onclick=show;dialog.addEventListener('close',()=>restore?.focus?.());
function blocked(e){return e.defaultPrevented||e.isComposing||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable],[role="textbox"],dialog')||document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]),.ec-app-menu[open],#selection-drawer.open')||(path.includes('behavioral-stroke')&&document.querySelector('#exercise:not([hidden])'));}
// Capture only our help key; leave existing specialized modal and tree bindings alone.
document.addEventListener('keydown',e=>{if(e.key==='?'&&!blocked(e)){e.preventDefault();e.stopImmediatePropagation();show();}},true);
// Bubble after existing app handlers; never steal their handled keys.
window.addEventListener('keydown',e=>{if(blocked(e))return;const action=actions.find(a=>a[0]===e.key);if(!action)return;const el=document.querySelector(action[2]);if(!el||el.disabled||(!el.getClientRects().length&&el.type!=='file'))return;e.preventDefault();if(action[3]==='focus')el.focus();else if(action[3]==='jump')el.scrollIntoView({block:'start'});else el.click();});
})();

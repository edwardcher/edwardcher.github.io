(()=>{let serial=0;for(const lab of document.querySelectorAll('.editorial-pilot [data-kind="lab"]')){
const prefix='lab-'+(++serial)+'-';const panels=[...lab.querySelectorAll('.lab-view')];if(panels.length!==3)continue;
const nav=document.createElement('div');nav.className='lab-nav';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Laboratory views');
const labels=['Experiment & results','Methodology','Verification'];
const tabs=panels.map((panel,i)=>{const b=document.createElement('button');b.type='button';b.textContent=labels[i];b.id=prefix+'tab-'+i;panel.id=prefix+'panel-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);panel.tabIndex=0;nav.append(b);return b;});
function select(i,focus=false){tabs.forEach((b,j)=>{b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1;panels[j].hidden=i!==j;});if(focus)tabs[i].focus();}
tabs.forEach((b,i)=>{b.addEventListener('click',()=>select(i));b.addEventListener('keydown',e=>{const next={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];if(next!==undefined){e.preventDefault();select(next,true);}});});
panels[0].before(nav);select(0);
}})();

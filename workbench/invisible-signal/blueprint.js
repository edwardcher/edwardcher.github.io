/* The Invisible Signal: the architectural drawing. One floor, cut away at desk height and drawn to an axonometric projection.
   It knows rooms by their place on the plan, and nothing about any scene. The same plan always gives the same drawing.
   Units are metres on an invented floor: x runs right and down the sheet, y runs left and down, z runs up. */
(function(root){
'use strict';
const C=Math.cos(Math.PI/6),W=[5.4,4.6,5.4],D=[4.2,4.4,4.4,4.6],X=[0,W[0],W[0]+W[1],W[0]+W[1]+W[2]],Y=[0,4.2,8.6,13,17.6],TALL=1.15;
const at=(x,y,z=0)=>[(x-y)*C,(x+y)/2-z],n=v=>+v.toFixed(2),pt=(x,y,z)=>at(x,y,z).map(n).join(' ');
const face=(cls,...p)=>`<path class="${cls}" d="M${p.map(q=>pt(...q)).join('L')}Z"/>`,line=(cls,...p)=>`<path class="${cls}" d="M${p.map(q=>pt(...q)).join('L')}"/>`;
/* A circle on the floor, or at a height, is an ellipse on the sheet. */
const ring=(cls,x,y,z,r)=>{const [a,b]=at(x,y,z);return `<ellipse class="${cls}" cx="${n(a)}" cy="${n(b)}" rx="${n(r*1.2247)}" ry="${n(r*.7071)}"/>`};
const box=(x,y,z,w,d,h,cls='')=>face('s l '+cls,[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h])+face('s r '+cls,[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h])+face('s t '+cls,[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]);
const tube=(x,y,z,r,h)=>{const [a,b]=at(x,y,z),rx=n(r*1.2247),ry=n(r*.7071),t=n(b-h);return `<path class="s l" d="M${n(a-rx)} ${t}V${n(b)}A${rx} ${ry} 0 0 0 ${n(a+rx)} ${n(b)}V${t}Z"/><ellipse class="s t" cx="${n(a)}" cy="${t}" rx="${rx}" ry="${ry}"/>`};

/* Furniture and equipment. Each is given its corner in the room, so it can be moved without redrawing it. */
const table=(x,y,w,d,h=.75)=>[[.06,.06],[w-.14,.06],[.06,d-.14],[w-.14,d-.14]].map(([a,b])=>box(x+a,y+b,0,.08,.08,h-.06)).join('')+box(x,y,h-.06,w,d,.06);
const chair=(x,y,back)=>{const s=box(x,y,.38,.42,.42,.06)+line('w',[x+.04,y+.38,0],[x+.04,y+.38,.38])+line('w',[x+.38,y+.38,0],[x+.38,y+.38,.38])+line('w',[x+.38,y+.04,0],[x+.38,y+.04,.38]),b={n:[x,y,.42,.04],s:[x,y+.38,.42,.04],w:[x,y,.04,.42],e:[x+.38,y,.04,.42]}[back],k=box(b[0],b[1],.44,b[2],b[3],.42);return back==='n'||back==='w'?k+s:s+k};
const laptop=(x,y,z)=>box(x,y,z,.5,.34,.03,'k')+face('s glass',[x,y,z+.03],[x+.5,y,z+.03],[x+.5,y-.1,z+.38],[x,y-.1,z+.38]);
const screen=(x,y,z,w=.6)=>box(x+w/2-.05,y+.05,z,.1,.06,.12)+face('s glass',[x,y+.08,z+.12],[x+w,y+.08,z+.12],[x+w,y+.08,z+.5],[x,y+.08,z+.5]);
const person=(x,y)=>tube(x,y,0,.17,1.1)+(()=>{const [a,b]=at(x,y,1.42);return `<circle class="s t" cx="${n(a)}" cy="${n(b)}" r=".19"/>`})();
const shelf=(x,y,w,d,h,rows)=>{let s=[[0,0],[w,0],[0,d],[w,d]].map(([a,b])=>line('w',[x+a,y+b,0],[x+a,y+b,h])).join('');for(let i=0;i<rows;i++){const z=.12+i*(h-.2)/(rows-1||1);s+=box(x,y,z,w,d,.05);if(i<rows-1)for(let k=0;k+.5<w;k+=.62)s+=box(x+k+.08,y+.1,z+.05,.44,d-.2,.26+.08*((k*10+i)%3))}return s};
const pallet=(x,y,h)=>box(x,y,0,1,.9,.12)+box(x+.05,y+.05,.12,.43,.8,h)+box(x+.52,y+.05,.12,.43,.8,h*.8);
const rack=(x,y)=>box(x,y,0,.7,.8,1.7,'k')+[.25,.5,.75,1,1.25,1.5].map(z=>line('w',[x+.08,y+.8,z],[x+.62,y+.8,z])).join('')+[.37,.87,1.12,1.37].map(z=>{const [a,b]=at(x+.55,y+.8,z);return `<circle class="led" cx="${n(a)}" cy="${n(b)}" r=".045"/>`}).join('');
const post=(x,y,h=1)=>box(x,y,0,.12,.3,h,'k'),reader=(x,y,z=.8)=>box(x,y,z,.1,.18,.3,'k'),plant=(x,y)=>tube(x,y,0,.16,.3)+[[-.2,0],[.2,0],[0,-.2],[0,.2],[0,0]].map(([a,b])=>line('w',[x,y,.3],[x+a,y+b,.85])).join('');
const car=(x,y)=>box(x,y,.22,3.5,1.55,.45)+box(x+.85,y+.14,.67,1.75,1.27,.42,'glass')+[.45,2.55].map(k=>{const [a,b]=at(x+k+.25,y+1.55,.24);return `<ellipse class="s k" cx="${n(a)}" cy="${n(b)}" rx=".2" ry=".27" transform="rotate(-14 ${n(a)} ${n(b)})"/>`}).join('');

/* The rooms. walls names the two far sides that are drawn, door says where one opens, and source is what transmits. */
const ROOMS={
 'loading-dock':{x:0,y:0,w:2,h:1,source:[5.9,1.5,1.2],doors:[['n',1.2,2.6,'roller']],items:()=>[pallet(1,1.2,.8),pallet(2.5,1,.95),pallet(1.3,2.7,.6),box(5.2,.5,0,.14,.3,1.5,'k'),box(5.2,2.5,0,.14,.3,1.5,'k'),line('w',[5.27,.65,1.5],[5.27,2.65,1.5]),pallet(6.7,1.3,.7),person(8.5,2.7)]},
 'server-room':{x:2,y:0,w:1,h:1,source:[.35,3,.95],doors:[['w',3.2,.85]],items:()=>[rack(1.4,.35),rack(2.2,.35),rack(3,.35),rack(3.8,.35),reader(.06,2.75),table(3,2.4,1.5,.7),screen(3.4,2.45,.75)]},
 'stock-shelf':{x:0,y:1,w:1,h:1,source:[3,2.4,.8],doors:[['n',3.6,.9]],items:()=>[shelf(.5,.4,2.6,.6,1.6,4),shelf(.5,1.9,2.6,.6,1.6,4),shelf(.5,3.3,2.6,.6,1.6,4),person(4.2,2.5),box(3.6,3.2,0,.5,.4,.45)]},
 corridor:{x:1,y:1,w:1,h:2,source:[2.3,4.2,.05],doors:[['n',1.8,1]],items:()=>[plant(.6,.7),box(.4,2.2,0,.5,1.8,.42),person(2.3,4.2),person(3.2,6.4),plant(4,8.1),post(.35,5.4,1.1)]},
 'staff-entrance':{x:2,y:1,w:1,h:1,source:[2,2,.95],doors:[['n',3.6,1],['w',.7,.9]],items:()=>[post(1.9,1,.95),post(1.9,2.1,.95),line('w',[1.96,1.3,.7],[1.96,2.1,.7]),post(1.9,3.2,.95),line('w',[1.96,2.4,.7],[1.96,3.2,.7]),person(1.1,1.8),box(3.5,2.7,0,1.4,.6,.95),screen(3.8,2.8,.95,.5)]},
 'shop-floor':{x:0,y:2,w:1,h:1,source:[4.6,3.2,.7],doors:[['n',3.7,1]],items:()=>[table(.6,.6,1.7,.8,.7),box(.8,.75,.7,.35,.3,.22),box(1.5,.8,.7,.45,.35,.16),table(.6,2.4,1.7,.8,.7),box(.9,2.6,.7,.4,.35,.25),tube(3.1,1.5,0,.45,.95),person(3.4,2.9),box(4.5,2.1,0,.12,.5,1.3,'k'),box(4.5,3.5,0,.12,.5,1.3,'k')]},
 canteen:{x:2,y:2,w:1,h:1,source:[1.4,.8,1.05],doors:[['w',2.6,.9]],items:()=>[box(.9,.4,0,3.6,.7,.9),box(1.2,.55,.9,.3,.3,.18,'k'),box(2.4,.5,.9,1.5,.5,.2,'glass'),chair(1.5,2.2,'n'),table(1.3,2.7,.9,.8),chair(1.5,3.6,'s'),chair(3.5,2.2,'n'),table(3.3,2.7,.9,.8),chair(3.5,3.6,'s')]},
 'front-counter':{x:0,y:3,w:1,h:1,source:[2.6,1.8,.95],doors:[['w',3,1.1]],items:()=>[chair(1.5,.5,'n'),box(.9,1.3,0,2.8,.65,.95),screen(1.4,1.4,.95,.55),box(2.5,1.5,.95,.26,.22,.05,'k'),person(2.7,2.9),chair(4.3,2.4,'e'),chair(4.3,3.1,'e'),plant(4.6,.6)]},
 office:{x:1,y:3,w:1,h:1,source:[1.78,1.95,.8],doors:[['n',3.3,.9]],items:()=>[box(.9,.06,.7,1.7,.05,.8,'glass'),chair(1.2,.95,'n'),chair(2.3,.95,'n'),table(.9,1.5,2.6,1.1),laptop(1.1,1.9,.75),box(1.72,1.9,.75,.2,.26,.05,'k'),box(2.6,2,.75,.12,.22,.02,'glass'),chair(1.2,2.75,'s'),chair(2.3,2.75,'s'),box(3.8,3,0,.5,1.1,.8)]},
 'car-park':{x:2,y:3,w:1,h:1,open:true,source:[1.6,2.2,.75],doors:[],items:()=>[line('w',[.5,.4,0],[4.9,.4,0]),line('w',[.5,2.5,0],[4.9,2.5,0]),line('w',[.5,4.4,0],[4.9,4.4,0]),car(.9,.65),post(4.6,3.2,1.2)]}};

const wall=(ax,ay,bx,by)=>face('wall',[ax,ay,0],[bx,by,0],[bx,by,TALL],[ax,ay,TALL]);
/* A door is a gap in the wall, a leaf that stands open and the arc it swings through. */
function side(r,x,y,len,isTop){const doors=r.doors.filter(d=>d[0]===(isTop?'n':'w')).sort((a,b)=>a[1]-b[1]),P=(k,z=0)=>isTop?[x+k,y,z]:[x,y+k,z];let from=0,out='';
 for(const [,k,w,kind] of [...doors,[0,len,0]]){if(k>from)out+=wall(...P(from).slice(0,2),...P(k).slice(0,2));
  if(w&&kind==='roller'){for(let z=.75;z<TALL;z+=.1)out+=line('w',P(k,z),P(k+w,z));out+=line('w',P(k),P(k,TALL),P(k+w,TALL),P(k+w))}
  else if(w){const e=isTop?[x+k,y+w]:[x+w,y+k],arc=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI/2,s=w*Math.sin(a),c=w*Math.cos(a);arc.push(isTop?[x+k+c,y+s,0]:[x+s,y+k+c,0])}out+=line('arc',...arc)+face('s glass',[...P(k).slice(0,2),0],[...e,0],[...e,TALL-.1],[...P(k).slice(0,2),TALL-.1])}
  from=k+w}
 return out}

/* rooms: [{id, room, band, number}]. id is the assessment that the room opens. */
function draw(rooms){
 const order=Object.entries(ROOMS).sort(([,a],[,b])=>(a.x+a.y+(a.h-1)*.4)-(b.x+b.y+(b.h-1)*.4)),[l]=at(0,Y[4]),[r]=at(X[3],0),top=-2.3,low=at(X[3],Y[4])[1];
 const bubble=(x,y,t)=>{const [a,b]=at(x,y);return `<g class="axis"><circle cx="${n(a)}" cy="${n(b)}" r=".42"/><text x="${n(a)}" y="${n(b+.16)}">${t}</text></g>`};
 let out='<g class="grid" aria-hidden="true">'+X.map(x=>line('axis',[x,-.9,0],[x,Y[4]+.6,0])).join('')+Y.map(y=>line('axis',[-.9,y,0],[X[3]+.6,y,0])).join('')+X.map((x,i)=>bubble(x,-1.4,'ABCD'[i])).join('')+Y.map((y,i)=>bubble(-1.4,y,i+1)).join('')+'</g>';
 for(const [key,q] of order){const s=rooms.find(z=>z.room===key);if(!s)continue;const x=X[q.x],y=Y[q.y],w=X[q.x+q.w]-x,d=Y[q.y+q.h]-y,[sx,sy,sz]=q.source,[a,b]=at(x+sx,y+sy,sz),[lx,ly]=at(x+w-.35,y+d-.35),
   floor=face('floor',[x,y],[x+w,y],[x+w,y+d],[x,y+d]);
  /* Things are drawn from the far corner to the near one. Moving the origin puts each room in its place. */
  const [ox,oy]=at(x,y);
  out+=`<g class="room${q.open?' open':''}" data-draw="${s.id}" data-band="${s.band}">${floor}<path class="trace" pathLength="1" d="M${pt(x,y)}L${pt(x+w,y)}L${pt(x+w,y+d)}L${pt(x,y+d)}Z"/>`+
   (q.open?'':side(q,x,y,w,true)+side(q,x,y,d,false))+`<g class="fit" transform="translate(${n(ox)} ${n(oy)})">${q.items().join('')}</g>`+
   `<g class="radio">${[.45,.85,1.25].map((k,i)=>ring('wave w'+i,x+sx,y+sy,sz,k)).join('')}<circle class="source" cx="${n(a)}" cy="${n(b)}" r=".12"/></g>`+
   `<g class="mark"><circle cx="${n(lx)}" cy="${n(ly-.55)}" r=".5"/><text x="${n(lx)}" y="${n(ly-.35)}">${s.number}</text></g>`+
   (()=>{const [tx,ty]=at(x+.3,y+d-.25);return `<text class="name" transform="matrix(${n(C)} .5 ${n(-C)} .5 ${n(tx)} ${n(ty)})">${s.place}</text>`})()+'</g>'}
 return {box:[n(l-1.6),n(top),n(r-l+3.2),n(low-top+.6)],svg:out}}
const RFBlueprint={ROOMS,draw};
if(typeof module!=='undefined'&&module.exports)module.exports=RFBlueprint;else root.RFBlueprint=RFBlueprint;
})(globalThis);

/* The Invisible Signal: the engine. It knows nothing about any scene. It draws the data it is given.
   The same scene, time and control always give the same frame: there is no randomness and no clock in draw().
   To extend it, add a function to ACTORS (how something looks) or TRACKS (something that happens), and name it in
   the data. The data contract is in docs/invisible-signal-scenes.md. */
(function(root){
'use strict';
const TONES={lf:[242,180,92],hf:[114,233,181],uhf:[125,190,255],key:[190,165,255],good:[114,233,181],bad:[240,149,140],plain:[208,217,212]};
const FONT='ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
const noise=s=>{const x=Math.sin(s*127.1)*43758.5453;return (x-Math.floor(x))*2-1};
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const rounded=(g,x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const lamp=(g,c,lit)=>{g.fillStyle=rgba(c,lit?1:.32);g.shadowBlur=lit?16:0;g.shadowColor=rgba(c,.9)};

/* How things look. Each is given the drawing context, its place on the floor, its scale, its colour and whether it is active. */
const ACTORS={
 kiosk(g,p,s,c,lit){g.fillStyle='#17251f';rounded(g,p.x-.3*s,p.y-1.9*s,.6*s,1.9*s,3);g.fill();g.strokeStyle='#35503f';g.lineWidth=1;g.stroke();lamp(g,c,lit);rounded(g,p.x-.18*s,p.y-1.55*s,.36*s,.5*s,2);g.fill()},
 person(g,p,s,c,lit,a){g.fillStyle='#2b3f36';rounded(g,p.x-.24*s,p.y-1.42*s,.48*s,1.42*s,.2*s);g.fill();g.beginPath();g.arc(p.x,p.y-1.68*s,.2*s,0,7);g.fill();
  if(a.mark==='bag'){g.fillStyle='#1c2d25';rounded(g,p.x+.16*s,p.y-.86*s,.4*s,.46*s,3);g.fill();g.strokeStyle='#46624f';g.lineWidth=1.5;g.stroke()}
  lamp(g,c,lit);rounded(g,p.x+(a.mark==='bag'?.27:.04)*s,p.y-(a.mark==='bag'?.7:.98)*s,.18*s,.14*s,2);g.fill()},
 device(g,p,s,c,lit){g.strokeStyle=lit?rgba(c,.9):'#4b6355';g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y-.4*s);g.lineTo(p.x,p.y-.8*s);g.stroke();g.fillStyle='#1c2d25';rounded(g,p.x-.22*s,p.y-.42*s,.44*s,.42*s,2);g.fill();g.strokeStyle='#46624f';g.lineWidth=1;g.stroke();lamp(g,c,lit);g.beginPath();g.arc(p.x,p.y-.8*s,.07*s,0,7);g.fill()},
 card(g,p,s,c,lit,a){g.strokeStyle=a.dashed?rgba(c,.75):'#46624f';g.setLineDash(a.dashed?[5,4]:[]);g.lineWidth=1.5;g.fillStyle=lit?rgba(c,.28):'#13211b';rounded(g,p.x-.32*s,p.y-.48*s,.64*s,.42*s,3);g.fill();g.stroke();g.setLineDash([])},
 /* The parts of a desk: a reader with its own keys, a laptop, a phone, and the system that decides. */
 pinpad(g,p,s,c,lit){g.fillStyle='#1c2d25';rounded(g,p.x-.3*s,p.y-.62*s,.6*s,.62*s,3);g.fill();g.strokeStyle='#5b7a69';g.lineWidth=1;g.stroke();lamp(g,c,lit);rounded(g,p.x-.21*s,p.y-.54*s,.42*s,.13*s,1);g.fill();g.shadowBlur=0;g.fillStyle='#6f8f7f';for(let i=0;i<9;i++)g.fillRect(p.x+(-.18+.14*(i%3))*s,p.y+(-.35+.1*Math.floor(i/3))*s,.08*s,.05*s)},
 laptop(g,p,s,c,lit){g.fillStyle='#13211b';rounded(g,p.x-.55*s,p.y-.84*s,1.1*s,.7*s,3);g.fill();g.strokeStyle='#5b7a69';g.lineWidth=1.2;g.stroke();lamp(g,c,lit);rounded(g,p.x-.47*s,p.y-.77*s,.94*s,.55*s,1);g.globalAlpha=.55;g.fill();g.globalAlpha=1;g.shadowBlur=0;g.fillStyle='#2b3f36';g.beginPath();g.moveTo(p.x-.55*s,p.y-.13*s);g.lineTo(p.x+.55*s,p.y-.13*s);g.lineTo(p.x+.72*s,p.y);g.lineTo(p.x-.72*s,p.y);g.closePath();g.fill();g.stroke()},
 phone(g,p,s,c,lit){g.fillStyle='#13211b';rounded(g,p.x-.17*s,p.y-.66*s,.34*s,.66*s,.06*s);g.fill();g.strokeStyle='#5b7a69';g.lineWidth=1.2;g.stroke();lamp(g,c,lit);rounded(g,p.x-.12*s,p.y-.57*s,.24*s,.46*s,1);g.globalAlpha=.55;g.fill()},
 server(g,p,s,c,lit){g.fillStyle='#17251f';rounded(g,p.x-.48*s,p.y-1.7*s,.96*s,1.7*s,3);g.fill();g.strokeStyle='#46624f';g.lineWidth=1.2;g.stroke();for(let i=0;i<4;i++){g.strokeStyle='#35503f';g.shadowBlur=0;g.strokeRect(p.x-.38*s,p.y+(-1.56+.38*i)*s,.76*s,.26*s);lamp(g,c,lit);g.fillRect(p.x+.22*s,p.y+(-1.46+.38*i)*s,.09*s,.06*s)}},
 vehicle(g,p,s,c,lit){g.fillStyle='#21352b';rounded(g,p.x-1*s,p.y-.62*s,2*s,.5*s,.14*s);g.fill();rounded(g,p.x-.56*s,p.y-1.02*s,1.1*s,.5*s,.16*s);g.fill();g.fillStyle='#070d0a';for(const k of [-.58,.58]){g.beginPath();g.arc(p.x+k*s,p.y-.1*s,.19*s,0,7);g.fill()}lamp(g,c,lit);rounded(g,p.x+.86*s,p.y-.52*s,.12*s,.2*s,2);g.fill()}
};

/* What can happen. Each is given the view, the track, its colour and the time. A track is only drawn between t0 and t1. */
const TRACKS={
 wave(v,k,c,t){for(let n=0;;n++){const b=k.t0+n*k.period;if(b>Math.min(t,k.t1))break;const r=(t-b)*k.speed;if(r>0&&r<=k.maxR)v.ring(v.at(k.from),r,c,(1-r/k.maxR)*.85)}},
 cone(v,k,c,t){const a=v.at(k.from),b=v.at(k.to),d=Math.atan2(b.z-a.z,b.x-a.x),g=v.g,o=v.floor(a.x,0,a.z);g.beginPath();g.moveTo(o.x,o.y);for(let i=0;i<=20;i++){const h=d-.42+.84*i/20,p=v.floor(a.x+k.maxR*Math.cos(h),0,a.z+k.maxR*Math.sin(h));g.lineTo(p.x,p.y)}g.closePath();g.fillStyle=rgba(c,.09+.04*Math.sin(t*6));g.fill();g.strokeStyle=rgba(c,.3);g.lineWidth=1;g.stroke()},
 /* With stop, the message gets that far along its way and no further. */
 beam(v,k,c,t){const a=v.at(k.from),b=v.at(k.to),p=v.floor(a.x,.8,a.z),q=v.floor(b.x,.8,b.z),mx=(p.x+q.x)/2,my=Math.min(p.y,q.y)-v.h*.12,g=v.g,u=Math.min((t-k.t0)/(k.t1-k.t0),k.stop??1),on=(a,b,c)=>(1-u)**2*a+2*(1-u)*u*b+u*u*c,x=on(p.x,mx,q.x),y=on(p.y,my,q.y);
  g.strokeStyle=rgba(c,.5);g.lineWidth=2;g.setLineDash([8,8]);g.lineDashOffset=-t*40;g.beginPath();g.moveTo(p.x,p.y);
  if(k.stop)g.quadraticCurveTo(p.x+(mx-p.x)*u,p.y+(my-p.y)*u,x,y);else g.quadraticCurveTo(mx,my,q.x,q.y);g.stroke();g.setLineDash([]);
  if(k.stop&&u===k.stop){g.strokeStyle=rgba(TONES.plain,1);g.lineWidth=2.5;g.beginPath();g.moveTo(x-6,y-6);g.lineTo(x+6,y+6);g.moveTo(x+6,y-6);g.lineTo(x-6,y+6);g.stroke();return}
  g.fillStyle=rgba(c,1);g.shadowBlur=12;g.shadowColor=rgba(c,1);g.beginPath();g.arc(x,y,4.5,0,7);g.fill();g.shadowBlur=0},
 /* Something closes around an actor: a tag that is silenced, a chip that is locked, a key that sleeps. */
 shield(v,k,c,t){const a=v.at(k.from),p=v.floor(a.x,0,a.z),g=v.g,u=Math.min(1,(t-k.t0)/.6),hi=(tall(a)+.35)*p.s,wide=(a.type==='person'?.62:.5)*p.s;g.beginPath();g.ellipse(p.x,p.y-hi*.46,wide,hi*.56,0,-Math.PI/2-Math.PI*u,-Math.PI/2+Math.PI*u);g.fillStyle=rgba(c,.07*u);g.fill();g.strokeStyle=rgba(c,.8);g.lineWidth=1.5;g.stroke()},
 /* A measurement against a limit, above the actor that measures. path is [[time, value], …]. */
 gauge(v,k,c,t){const g=v.g,a=v.at(k.from),wide=Math.min(v.w*.62,v.size*21),x=Math.max(8,Math.min(v.w-wide-8,v.floor(a.x,0,a.z).x-wide/2)),y=8,value=along(k.path,t),bad=k.bad==='over'?value>k.limit:value<k.limit,tone=bad?TONES.bad:TONES.good,num=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,','),edge=x+wide*k.limit/k.max;
  g.fillStyle='rgba(3,8,5,.86)';rounded(g,x-6,y-4,wide+12,v.size+22,4);g.fill();g.font=`${v.size}px ${FONT}`;g.fillStyle=rgba(tone,1);g.fillText(`${k.label} ${num(value)}${k.unit==='%'?'':' '}${k.unit}`,x,y+v.size-1);const limit='limit '+num(k.limit);g.fillStyle=rgba(TONES.plain,.75);g.fillText(limit,x+wide-g.measureText(limit).width,y+v.size-1);
  g.fillStyle='rgba(120,175,148,.18)';g.fillRect(x,y+v.size+6,wide,5);g.fillStyle=rgba(tone,.95);g.fillRect(x,y+v.size+6,wide*Math.min(1,value/k.max),5);g.fillStyle=rgba(TONES.plain,1);g.fillRect(edge-1,y+v.size+3,2,11);v.boxes.push({x:x-6,y:y-4,w:wide+12,h:v.size+22})},
 stream(v,k,c,t){const a=v.at(k.from),p=v.floor(a.x+.8,1.55,a.z),g=v.g,line=v.size+7;g.font=`${v.size}px ${FONT}`;const wide=Math.max(...k.items.map(x=>g.measureText(x).width)),x=Math.min(p.x,v.w-wide-8);k.items.forEach((s,i)=>{const age=t-k.t0-i*.45;if(age<=0)return;g.fillStyle=rgba(c,Math.min(1,age*2));g.fillText(s,x,p.y+i*line)})},
 noise(v,k,c,t){const a=v.at(k.from),p=v.floor(a.x,.6,a.z),g=v.g;for(let i=0;i<30;i++){const r=(.5+.5*Math.abs(noise(k.seed+i*3.7)))*3.6,h=i/30*Math.PI*2+t*.6,q=v.floor(a.x+r*Math.cos(h),0,a.z+r*Math.sin(h));g.strokeStyle=rgba(TONES.bad,.14+.2*Math.abs(noise(k.seed+Math.floor(t*4)+i)));g.lineWidth=1+Math.abs(noise(k.seed+i));g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()}},
 note(v,k){v.notes.push(k)}
};

/* A value that moves in straight lines between the points of a path. */
const along=(path,t)=>{let i=path.findIndex(p=>p[0]>t);if(i<0)return path.at(-1)[1];if(!i)return path[0][1];const [a,x]=path[i-1],[b,y]=path[i];return x+(y-x)*(t-a)/(b-a)};
const applied=(track,on)=>on&&track.control?{...track,...track.control}:track;
/* What runs: the scene as it is, or the scene with its countermeasure, which may take longer and involve more. */
const sequence=(scene,on)=>{const q=on&&scene.control.sequence;return q?{...scene,...q,actors:{...scene.actors,...q.actors},light:{...scene.light,...q.light},tracks:[...scene.tracks.map(k=>applied(k,true)),...q.tracks]}:on?{...scene,tracks:scene.tracks.map(k=>applied(k,true))}:scene};
const ratio=w=>w<560?.76:.5;

/* One frame. Everything it needs is in its arguments. */
function draw(g,w,h,scene,t,on){
 scene=sequence(scene,on);
 const F=w*.98,H=w<560?h*.32:h*.25,size=w<560?11:w>900?14:12.5,tone=TONES[scene.band],v={g,w,h,size,notes:[],boxes:[],
  floor:(x,y,z)=>{const d=z+3.6;return {x:w/2+x*F/d,y:H+(2.45-y)*F/d,s:F/d}},at:id=>scene.actors[id],
  ring(a,r,c,al){g.beginPath();for(let i=0;i<=46;i++){const q=i/46*Math.PI*2,p=v.floor(a.x+r*Math.cos(q),0,a.z+r*Math.sin(q));i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)}g.closePath();g.strokeStyle=rgba(c,al);g.lineWidth=2;g.stroke()}};
 g.fillStyle='#030705';g.fillRect(0,0,w,h);g.lineWidth=1;g.strokeStyle='rgba(120,175,148,.13)';
 for(let z=0;z<=16;z+=2){const a=v.floor(-9,0,z),b=v.floor(9,0,z);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
 for(let x=-9;x<=9;x+=2){const a=v.floor(x,0,0),b=v.floor(x,0,16);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
 const live=scene.tracks.filter(k=>!k.hidden&&t>=(k.t0??0)&&(k.type==='wave'||t<=(k.t1??Infinity)));
 const colour=k=>TONES[k.tone]??tone,over=k=>k.type==='shield'||k.type==='gauge';
 for(const k of live)if(k.type!=='stream'&&!over(k))TRACKS[k.type](v,k,colour(k),t);
 const order=Object.keys(scene.actors).filter(id=>!(scene.actors[id].t0>t)).sort((a,b)=>scene.actors[b].z-scene.actors[a].z);
 for(const id of order){const a=scene.actors[id],p=v.floor(a.x,0,a.z),l=scene.light[id];g.save();ACTORS[a.type](g,p,p.s,tone,!!l&&t>=l[0]&&t<=l[1],a);g.restore()}
 for(const k of live)if(k.type==='stream'||over(k))TRACKS[k.type](v,k,colour(k),t);
 /* Words last, and never on top of each other. */
 const boxes=v.boxes,place=(text,x,y,up,color,border)=>{g.font=`${size}px ${FONT}`;const bw=g.measureText(text).width+12,bh=size+8;x=Math.max(4,Math.min(w-bw-4,x-bw/2));for(let n=0;n<12&&boxes.some(b=>x<b.x+b.w&&x+bw>b.x&&y<b.y+b.h&&y+bh>b.y);n++)y+=up?-(bh+2)/2:(bh+2)/2;y=Math.max(4,Math.min(h-bh-4,y));boxes.push({x,y,w:bw,h:bh});g.fillStyle='rgba(3,8,5,.86)';rounded(g,x,y,bw,bh,3);g.fill();if(border){g.strokeStyle=border;g.lineWidth=1;g.stroke()}g.fillStyle=color;g.textBaseline='middle';g.fillText(text,x+6,y+bh/2+.5);g.textBaseline='alphabetic'};
 for(const id of [...order].reverse()){const a=scene.actors[id],p=v.floor(a.x,0,a.z);tall(a)>1?place(a.label,p.x,v.floor(a.x,tall(a),a.z).y-size-8,true,'#b6c6bd'):place(a.label,p.x,p.y+5,false,'#b6c6bd')}
 for(const k of v.notes){const a=v.at(k.from),p=v.floor(a.x,tall(a),a.z),c=TONES[k.tone]??TONES.plain;place(k.text,p.x,p.y-size-10,true,rgba(c,1),rgba(c,.55))}
}

const tall=a=>a.type==='kiosk'?1.95:a.type==='server'?1.75:a.type==='person'?2:a.type==='vehicle'?1.1:.9;

const step=(scene,t,on)=>sequence(scene,on).steps.reduce((n,s,i)=>s.t<=t?i:n,-1);
const verdict=(scene,t,on)=>t>=sequence(scene,on).verdictAt?scene.control[on?'on':'off']:null;

/* A player around draw(). It plays once and rests on the result. */
function mount(canvas,scene,onFrame=()=>{}){
 const g=canvas.getContext('2d'),still=root.matchMedia('(prefers-reduced-motion:reduce)').matches,state={t:0,playing:false,on:false,still},end=()=>sequence(scene,state.on).duration;let last=0,frame=0;
 const paint=()=>{const w=canvas.clientWidth||640,h=Math.round(w*ratio(w)),d=Math.min(root.devicePixelRatio||1,2);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);canvas.style.height=h+'px'}g.setTransform(d,0,0,d,0,0);draw(g,w,h,scene,state.t,state.on);onFrame({...state,step:step(scene,state.t,state.on),verdict:verdict(scene,state.t,state.on)})};
 const tick=now=>{frame=0;if(!state.playing)return;state.t=Math.min(end(),state.t+Math.min((now-last)/1000,.05));last=now;if(state.t>=end())state.playing=false;paint();if(state.playing)frame=root.requestAnimationFrame(tick)};
 const api={state,paint,get scene(){return scene},
  play(){if(state.t>=end())state.t=0;state.playing=true;last=root.performance.now();if(!frame)frame=root.requestAnimationFrame(tick);paint()},
  pause(){state.playing=false;paint()},toggle(){state.playing?api.pause():api.play()},
  seek(t){state.playing=false;state.t=Math.max(0,Math.min(end(),t));paint()},control(on){state.on=!!on;state.t=Math.min(state.t,end());paint()},
  load(next,play=true){scene=next;state.on=false;state.t=0;if(play&&!still)api.play();else api.seek(end())}};
 new root.ResizeObserver(paint).observe(canvas);return api}

const RFEngine={ACTORS,TRACKS,TONES,draw,step,verdict,applied,sequence,ratio,mount};
if(typeof module!=='undefined'&&module.exports)module.exports=RFEngine;else root.RFEngine=RFEngine;
})(globalThis);

/* Which signals an input device really offers. A keyboard with keys reports when each one goes down and up. An on-screen keyboard reports
   text that was inserted, so its timings have names of their own and are never stored as key timings. The same holds for a finger: it has no
   click. Measurements of different kinds are never compared. No text is kept here, only times and counts. */
import {features,median} from './model.mjs';

/* Characters as they arrive in the field, whatever produced them. One `input` event is one change; key and composition events are not counted. */
export function insertions(){
 let last=null,length=0;const intervals=[],count={inserted:0,suggested:0,corrections:0};
 return {intervals,count,change(size,time){
  const delta=size-length;length=size;
  if(delta===1){count.inserted++;if(last!==null&&time>last)intervals.push(time-last);last=time}
  else{if(delta<0)count.corrections++;else count.suggested++;last=null} // a whole word, a replacement or a deletion is not a typed character
 }};
}
/* A real key names its place on the keyboard and stays down for a while. On-screen keyboards leave the place empty, or send both events at once. */
export const isKey=e=>Boolean(e.code)&&e.code!=='Unidentified'&&e.keyCode!==229;
export const keyboardOf=({keys,dwell,inserted})=>!inserted?'physical':keys<inserted*.6?'on-screen':keys<4||(dwell.length>=keys*.5&&median(dwell)>=15)?'physical':'on-screen';

const ONSCREEN={flight:['insertion','Text insertion interval','ms',25],rhythm:['insertionVariability','Insertion variability','ms',15]};
const TOUCH={speed:['speed','Touch speed','px/s',30],path:['path','Touch path efficiency','%',5],acquisition:['acquisition','Target reach time','ms',50],acceleration:['acceleration','Touch speed change','px/s²',100]};
export function featuresFor({keyboard='physical',pointer='mouse'}={}){
 return features.flatMap(f=>{const [k]=f;
  if(keyboard==='on-screen'){if(k==='dwell')return [];if(ONSCREEN[k])return [ONSCREEN[k]]}
  if(pointer==='touch'){if(k==='click')return [];if(TOUCH[k])return [TOUCH[k]]}
  return [f]});
}
/* What is missing, in words. */
export const unavailable=({keyboard,pointer})=>[keyboard==='on-screen'&&'Key dwell is not available from an on-screen keyboard.',pointer==='touch'&&'Click duration is not available when a finger slides.'].filter(Boolean);
/* The eight places of the drawing: the measurement that fills each, its scale and its short name. */
export const AXES=[['dwell',200,'Dwell'],['flight',300,'Interval','insertion','Insertion',500],['rhythm',150,'Rhythm','insertionVariability','Rhythm',250],['click',250,'Click'],['speed',1500,'Speed'],['path',100,'Path'],['acquisition',2500,'Target'],['acceleration',15000,'Accel']]
 .map(([key,scale,name,other,otherName,otherScale])=>({read(at){const v=at(key);if(Number.isFinite(v))return {value:v,scale,name};const w=other?at(other):NaN;return Number.isFinite(w)?{value:w,scale:otherScale,name:otherName}:{value:null,scale,name}}}));
/* Compatible means the same kind of keyboard and the same kind of pointer. Otherwise the half that differs is left out. */
const TYPING=['dwell','flight','rhythm','insertion','insertionVariability'],MOVING=['click','speed','path','acquisition','acceleration'];
export function comparable(sample,modality,baseline){const s={...sample};if(modality.keyboard!==baseline.keyboard)for(const k of TYPING)s[k]=null;if(modality.pointer!==baseline.pointer)for(const k of MOVING)s[k]=null;return s}

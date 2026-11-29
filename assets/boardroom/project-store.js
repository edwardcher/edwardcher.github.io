'use strict';
(function(root){
  const key='edwardcher.boardroom.workspace.v1', limit=1048576;
  const views=['map','directory','compare','cooperate','reports'];
  const pick=(v,values,fallback)=>values.includes(v)?v:fallback;
  function workspace(raw,project){
    const w=raw&&typeof raw==='object'?raw:{};
    const eligible=new Set(project.vendors.filter(v=>v.initiatives[project.initiative]).map(v=>v.id));
    const ids=(a,n)=>Array.isArray(a)?[...new Set(a.filter(x=>eligible.has(x)))].slice(0,n):[];
    return {version:1,shortlist:ids(w.shortlist,3),composition:w.composition===null||w.composition===undefined?null:ids(w.composition,6),lens:pick(w.lens,['Collaboration','Architecture','Coverage'],'Collaboration'),view:pick(w.view,views,'map'),perspective:pick(w.perspective,['orbit','quadrant'],'orbit'),constellation:w.constellation===true||w.perspective==='constellation',differences:w.differences===true};
  }
  function create(storage){
    return {load(){try{const s=storage().getItem(key);if(!s)return null;if(new TextEncoder().encode(s).length>limit)throw Error('Size');const p=JSON.parse(s);if(p.version!==1||!p.project)throw Error('Version');return p.project;}catch{return null;}},save(project){try{const s=JSON.stringify({version:1,project});if(new TextEncoder().encode(s).length>limit)return false;storage().setItem(key,s);return true;}catch{return false;}},clear(){try{storage().removeItem(key);return true;}catch{return false;}}};
  }
  const api={create,workspace};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BoardroomProjectStore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

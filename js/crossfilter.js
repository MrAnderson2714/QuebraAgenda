// 2.2.0: cumulative, per-module table selection; no modal navigation.
(function(){const selected=new Map();const page=document.body.dataset.page;const source=page==='conversao'?'fn':'fq';
const baseApply=apply;const baseTable=table;const baseRenderQ=renderQ,baseRenderA=renderA,baseRenderC=renderC;
let rendering=false;
function emit(){window.parent.postMessage({type:'CROSS_STATE',page,filters:[...selected].map(([key,value])=>({key:aliases[key]||key,rawKey:key,value}))},location.origin);}
function filtered(rows){return rows.filter(row=>[...selected].every(([k,v])=>String(row[k]??'Não informado')===v));}
function scoped(fn){if(rendering)return fn();rendering=true;const old=state[source];state[source]=filtered(old);try{return fn();}finally{state[source]=old;rendering=false;}}
renderQ=function(){return page==='quebra'?scoped(()=>baseRenderQ()):baseRenderQ();};
renderA=function(){return page==='antiquebra'?scoped(()=>baseRenderA()):baseRenderA();};
renderC=function(){return page==='conversao'?scoped(()=>baseRenderC()):baseRenderC();};
apply=function(){baseApply();emit();};
function redraw(){if(page==='quebra')renderQ();else if(page==='antiquebra')renderA();else if(page==='conversao')renderC();emit();}
table=function(el,headers,rows){baseTable(el,headers,rows);const expected={quebra:'tableQ',antiquebra:'tableA',conversao:'tableC'}[page];if(el.id!==expected)return;
for(const tr of el.querySelectorAll('tbody tr')){tr.onclick=e=>{e.stopPropagation();const key=state[page==='quebra'?'hierQ':page==='antiquebra'?'hierA':'hierC'];const value=tr.cells[0]?.textContent.trim();if(!value)return;selected.set(key,value);redraw();};}}
window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='CROSS_REMOVE')return;for(const key of [...selected.keys()])if(key===e.data.key||aliases[key]===e.data.key)selected.delete(key);redraw();});
})();

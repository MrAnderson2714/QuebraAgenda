
(function(){
const page=document.body.dataset.page;
const target=location.origin;
const globalIds=['fMonth','fStart','fEnd','rStart','rEnd','lineBusinessSide'];
function snapshot(){
 const ids=['fMonth',...filters.map(([k])=>'f_'+k),'lineBusinessSide'];
 return {type:'MODULE_READY',page,selects:ids.map(id=>{const el=document.getElementById(id);return el?{id,options:[...el.options].map(o=>({value:o.value,text:o.text,selected:o.selected}))}:null}).filter(Boolean),dates:{start:$('fStart').value,end:$('fEnd').value},status:$('loadStatus').textContent};
}
const oldLoad=load;
load=async function(){await oldLoad();window.parent.postMessage(snapshot(),target)};
window.addEventListener('message',e=>{
 if(e.source!==window.parent||e.origin!==target||!e.data||e.data.type!=='FILTER_CHANGED')return;
 const d=e.data;
 for(const [id,values] of Object.entries(d.selects||{})){
  const el=document.getElementById(id);if(!el)continue;
  const set=new Set(values);[...el.options].forEach(o=>o.selected=set.has(o.value));
 }
 if(d.dates){$('fStart').value=d.dates.start||'';$('fEnd').value=d.dates.end||'';}
 if(d.theme!==undefined)document.body.classList.toggle('dark',!!d.theme);
 if(d.reload){load();return;}
 if(d.action==='png'){document.getElementById('png').click();return;}
 if(d.action==='save'){document.getElementById('save').click();return;}
 apply();
 if(page==='conversao')renderC();
 window.parent.postMessage({type:'MODULE_STATUS',page,status:$('loadStatus').textContent},target);
});
window.addEventListener('load',()=>{
 document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===page));
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.page===page));
});

window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==target||e.data?.type!=='FACET_REQUEST')return;
const d=e.data;const data=(page==='conversao'?state.n:state.q)||[];if(!data.length)return;
const ids=['fMonth',...filters.map(([k])=>'f_'+k)];const available={};const selected=d.selects||{};
for(const id of ids){const key=id==='fMonth'?'ANOMES':id.slice(2);const vals=new Set();for(const row of data){let ok=true;for(const [other,choices] of Object.entries(selected)){if(other===id||!choices?.length)continue;if(other==='lineBusinessSide'){if(page==='conversao'&&!choices.includes(String(row.NM_LINHA_NEGOCIO||''))){ok=false;break;}continue;}const col=other==='fMonth'?'ANOMES':other.startsWith('f_')?other.slice(2):null;if(col&&!choices.includes(String(row[col]??''))){ok=false;break;}}if(!ok)continue;const dt=page==='conversao'?row.DT:row.DT_AGENDA;if(d.dates?.start&&dt<d.dates.start)continue;if(d.dates?.end&&dt>d.dates.end)continue;vals.add(String(row[key]??''));}available[id]=[...vals];}
window.parent.postMessage({type:'FACET_RESPONSE',page,available},target);
});

const observer=new ResizeObserver(()=>window.parent.postMessage({type:'MODULE_HEIGHT',page,height:document.documentElement.scrollHeight},target));observer.observe(document.body);
window.addEventListener('error',e=>{window.parent.postMessage({type:'MODULE_ERROR',page,error:e.message},target);});
load();
})();

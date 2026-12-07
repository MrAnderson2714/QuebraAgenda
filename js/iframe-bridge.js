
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
window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='MODULE_RESIZE')return;setTimeout(()=>Object.values(state.charts).forEach(c=>c?.resize?.()),100);});
window.addEventListener('load',()=>{
 document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===page));
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.page===page));
});
const observer=new ResizeObserver(()=>window.parent.postMessage({type:'MODULE_HEIGHT',page,height:document.documentElement.scrollHeight},target));observer.observe(document.body);
load();
})();

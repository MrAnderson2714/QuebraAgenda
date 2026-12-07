// Application shell.

'use strict';
const frame=document.getElementById('moduleFrame');
const tabs=[...document.querySelectorAll('.tab')];
let active='quebra',ready=false,initialized=false,dark=false;
const selects={};const dates={start:'',end:''};let bounds={start:'',end:''};
function readState(){
 document.querySelectorAll('aside select[multiple]').forEach(s=>{selects[s.id]=[...s.selectedOptions].map(o=>o.value)});
 dates.start=document.getElementById('fStart').value;dates.end=document.getElementById('fEnd').value;
 return {type:'FILTER_CHANGED',selects:{...selects},dates:{...dates},theme:dark};
}
function send(extra={}){if(ready&&frame.contentWindow)frame.contentWindow.postMessage({...readState(),...extra},location.origin)}
function selectPage(page){
 if(!['quebra','antiquebra','conversao','glossario'].includes(page))return;
 active=page;ready=false;
 tabs.forEach(t=>t.classList.toggle('active',t.dataset.page===page));
 document.getElementById('sidebarLineBusinessStatic').style.display=page==='conversao'?'':'none';
 document.getElementById('loadStatus').textContent='Carregando '+page+'...';
 frame.style.height='900px';frame.src='./pages/'+page+'.html';
}
function setupRanges(){
 const a=document.getElementById('rStart'),b=document.getElementById('rEnd');
 const start=document.getElementById('fStart'),end=document.getElementById('fEnd');
 const fill=document.getElementById('dateRangeFill'),label=document.getElementById('rangeLabel');
 const months=[...document.getElementById('fMonth').options].map(x=>x.value);
 const min=bounds.start,max=bounds.end;
 a.max=b.max=100;a.value=0;b.value=100;
 function change(ev){let x=+a.value,y=+b.value;if(x>y){if(ev.target===a)a.value=y;else b.value=x;x=+a.value;y=+b.value}
  if(min&&max){const l=new Date(min+'T12:00:00').getTime(),r=new Date(max+'T12:00:00').getTime();start.value=new Date(l+(r-l)*x/100).toISOString().slice(0,10);end.value=new Date(l+(r-l)*y/100).toISOString().slice(0,10)}
  fill.style.left=x+'%';fill.style.width=(y-x)+'%';label.textContent=start.value+' a '+end.value;send();}
 a.oninput=change;b.oninput=change;label.textContent=min+' a '+max;
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow||!e.data)return;
 const d=e.data;if(d.page!==active)return;
 if(d.type==='MODULE_READY'){
  ready=true;
  if(!initialized){
   for(const item of d.selects||[]){
    let el=document.getElementById(item.id);
    if(!el&&item.id.startsWith('f_')){
     const box=document.createElement('div');box.className='filter';
     const label=document.createElement('label');label.textContent=item.id.slice(2).replaceAll('_',' ');
     el=document.createElement('select');el.id=item.id;el.multiple=true;el.size=4;
     box.append(label,el);document.getElementById('filters').append(box);
    }
    if(!el)continue;
    el.replaceChildren(...item.options.map(o=>{const x=document.createElement('option');x.value=o.value;x.textContent=o.text;x.selected=o.selected;return x}));
    el.addEventListener('change',()=>send());
   }
   dates.start=d.dates.start;dates.end=d.dates.end;bounds={...dates};
   document.getElementById('fStart').value=dates.start;document.getElementById('fEnd').value=dates.end;
   setupRanges();initialized=true;
  }
  document.getElementById('loadStatus').textContent=d.status||'Dados carregados';
  send();
 }else if(d.type==='MODULE_STATUS'){document.getElementById('loadStatus').textContent=d.status||'';}else if(d.type==='MODULE_HEIGHT'){frame.style.height=Math.max(600,Math.min(30000,Number(d.height)||600))+'px';}
});
tabs.forEach(t=>t.addEventListener('click',()=>selectPage(t.dataset.page)));
document.getElementById('clear').onclick=()=>{
 document.querySelectorAll('aside select[multiple]').forEach(s=>[...s.options].forEach(o=>o.selected=false));
 document.getElementById('fStart').value=bounds.start;document.getElementById('fEnd').value=bounds.end;document.getElementById('rStart').value=0;document.getElementById('rEnd').value=100;document.getElementById('rangeLabel').textContent=bounds.start+' a '+bounds.end;send();
};
document.getElementById('theme').onclick=()=>{dark=!dark;document.body.classList.toggle('dark',dark);send()};
document.getElementById('reload').onclick=()=>{DataManager.clear();send({reload:true});};
document.getElementById('closeStatus').onclick=()=>document.getElementById('loadStatus').style.display='none';
document.getElementById('png').onclick=()=>send({action:'png'});
document.getElementById('save').onclick=()=>send({action:'save'});
selectPage('quebra');

window.addEventListener('message',async event=>{if(event.origin!==location.origin||event.source!==frame.contentWindow)return;const d=event.data;if(d?.type!=='DATA_REQUEST')return;try{const buffer=await DataManager.get(d.name,d.path);event.source.postMessage({type:'DATA_RESPONSE',id:d.id,buffer},event.origin);}catch(error){event.source.postMessage({type:'DATA_RESPONSE',id:d.id,error:String(error.message||error)},event.origin);}});

document.getElementById("dismissStatus").onclick=()=>{document.getElementById("loadStatus").style.display="none";document.getElementById("dismissStatus").style.display="none";};

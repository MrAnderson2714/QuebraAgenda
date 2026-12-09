"use strict";
const pages=['quebra','antiquebra','conversao','glossario'];const frames=Object.fromEntries(pages.map(p=>[p,document.getElementById('frame-'+p)]));
let active='quebra',dark=false,initialized=false;const ready=new Set();const heights={};const zooming=new Set();const filters={};let bounds={start:'',end:''};
const $=id=>document.getElementById(id);
function snapshot(){const selects={};document.querySelectorAll('aside select[multiple]').forEach(s=>selects[s.id]=[...s.selectedOptions].map(o=>o.value));return {type:'FILTER_CHANGED',selects,dates:{start:$('fStart').value,end:$('fEnd').value},theme:dark};}
// Ano/Mes governa o intervalo, sem depender de selecoes dimensionais.
let lastMonthSignature=null;
function syncMonthDates(force=false){
 const month=$('fMonth');if(!month||!month.options.length)return;
 const values=[...month.selectedOptions].map(o=>String(o.value)).sort();
 const signature=values.join('|');
 if(!force&&signature===lastMonthSignature)return;
 lastMonthSignature=signature;
 if(!values.length){
  if(bounds.start&&bounds.end){$('fStart').value=bounds.start;$('fEnd').value=bounds.end;}
 }else{
  const first=values[0],last=values.at(-1);
  if(!/^\d{6}$/.test(first)||!/^\d{6}$/.test(last))return;
  const y=Number(last.slice(0,4)),m=Number(last.slice(4));
  $('fStart').value=first.slice(0,4)+'-'+first.slice(4)+'-01';
  $('fEnd').value=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
 }
 $('fStart').min=bounds.start||'';$('fEnd').max=bounds.end||'';
 $('rStart').value=0;$('rEnd').value=100;
 $('rangeLabel').textContent=$('fStart').value+' a '+$('fEnd').value;
}
function broadcast(extra={}){syncMonthDates();renderCrossfilter();for(const p of ready)frames[p].contentWindow.postMessage({...snapshot(),...extra},location.origin);if(initialized)requestFacets();}
let facetTimer;function requestFacets(){clearTimeout(facetTimer);facetTimer=setTimeout(()=>{const page=ready.has(active)?active:[...ready][0];if(page)frames[page].contentWindow.postMessage({...snapshot(),type:'FACET_REQUEST'},location.origin);},150);}
function show(page){if(!pages.includes(page))return;if(frames[page]?.dataset.pendingSrc)startBackgroundFrames();active=page;for(const p of pages){frames[p].classList.toggle('active',p===page);document.querySelector('.tab[data-page="'+p+'"]').classList.toggle('active',p===page);}const side=$('sidebarLineBusinessStatic');if(side)side.style.display=page==='conversao'?'':'none';renderCrossfilter();}
function initFilters(d){if(initialized)return;for(const item of d.selects||[]){let sel=$(item.id);if(!sel&&item.id.startsWith('f_')){const box=document.createElement('div');box.className='filter';const label=document.createElement('label');label.textContent=item.id.slice(2).replaceAll('_',' ');sel=document.createElement('select');sel.id=item.id;sel.multiple=true;box.append(label,sel);$('filters').append(box);}if(!sel)continue;sel.replaceChildren(...item.options.map(o=>{const el=document.createElement('option');el.value=o.value;el.textContent=o.text;el.selected=o.selected;return el}));sel.addEventListener('change',()=>broadcast());}
bounds={...d.dates};$('fStart').value=bounds.start;$('fEnd').value=bounds.end;for(const id of ['rStart','rEnd'])$(id).max=100;$('rStart').value=0;$('rEnd').value=100;$('rangeLabel').textContent=bounds.start+' a '+bounds.end;
const sync=()=>{const a=+$('rStart').value,b=+$('rEnd').value;if(a>b)return;const min=Date.parse(bounds.start+'T12:00:00'),max=Date.parse(bounds.end+'T12:00:00');if(Number.isFinite(min)&&Number.isFinite(max)){$('fStart').value=new Date(min+(max-min)*a/100).toISOString().slice(0,10);$('fEnd').value=new Date(min+(max-min)*b/100).toISOString().slice(0,10);$('rangeLabel').textContent=$('fStart').value+' a '+$('fEnd').value;broadcast();}};$('rStart').oninput=sync;$('rEnd').oninput=sync;initialized=true;syncMonthDates(true);renderCrossfilter();broadcast();}
const loadingPages=new Set();function progress(){const pct=Math.min(100,Math.round(ready.size/pages.length*100));const fill=$('loadProgressFill');if(fill)fill.style.width=pct+'%';const bar=$('loadProgress');if(bar)bar.setAttribute('aria-valuenow',String(pct));if(pct===100)setTimeout(()=>{if(bar)bar.style.display='none';},1000);}
let backgroundStarted=false;function startBackgroundFrames(){if(backgroundStarted)return;backgroundStarted=true;const sequence=['antiquebra','conversao','glossario'];sequence.forEach((page,i)=>setTimeout(()=>{const frame=frames[page];if(frame?.dataset.pendingSrc){frame.src=frame.dataset.pendingSrc;delete frame.dataset.pendingSrc;}},i*450));}
// O estado de selecao pertence a index, nunca a um iframe isolado.
const crossfilters=Object.fromEntries(pages.map(p=>[p,[]]));
function renderCrossfilter(){
 const bar=$('activeCrossfilters');bar.replaceChildren();
 const items=[];
 document.querySelectorAll('aside select[multiple]:not(#fMonth)').forEach(sel=>{
  const opts=[...sel.options],chosen=opts.filter(o=>o.selected);
  if(!chosen.length||chosen.length===opts.length)return;
  const label=sel.closest('.filter')?.querySelector('label')?.textContent.trim()||sel.id.replace(/^f_/, '').replaceAll('_',' ');
  chosen.forEach(o=>items.push({id:sel.id,key:label,value:o.value}));
 });
 if(!items.length)return;
 const label=document.createElement('span');label.textContent='FILTROS';bar.append(label);
 items.forEach(({id,key,value})=>{
  const b=document.createElement('button');b.className='cross-chip';b.textContent=key+': '+value+' ×';b.title='Remover filtro';
  b.onclick=()=>{const sel=$(id);const opt=[...sel.options].find(o=>o.value===value);if(opt){opt.selected=false;sel.dispatchEvent(new Event('change',{bubbles:true}));}};
  bar.append(b);
 });
}
function applyHierarchyFilter(d){
 const id='f_'+d.key,sel=$(id);if(!sel||d.value===undefined)return;
 const option=[...sel.options].find(o=>o.value===String(d.value));if(!option)return;
 // Acumula dimensoes; na mesma dimensao, permite selecao multipla.
 option.selected=true;
 sel.dispatchEvent(new Event('change',{bubbles:true}));
}
window.addEventListener('message',async event=>{if(event.origin!==location.origin)return;const page=pages.find(p=>frames[p].contentWindow===event.source);if(!page)return;const d=event.data;if(!d||typeof d.type!=='string')return;
if(d.type==='DATA_REQUEST'){try{const buffer=await DataManager.get(d.name,d.path);event.source.postMessage({type:'DATA_RESPONSE',id:d.id,buffer},event.origin);}catch(e){event.source.postMessage({type:'DATA_RESPONSE',id:d.id,error:String(e.message||e)},event.origin);}return;}
if(d.type==='MODULE_READY'){ready.add(page);progress();if(page==='quebra')startBackgroundFrames();if(!initialized && d.selects?.some(x=>x.id==='fMonth'&&x.options?.length))initFilters(d);if(page===active)$('loadStatusText').textContent=d.status||'Dados carregados';event.source.postMessage(snapshot(),event.origin);return;}
if(d.type==='MODULE_HEIGHT'){if(zooming.has(page))return;heights[page]=Math.max(600,Math.min(30000,Number(d.height)||600));frames[page].style.height=heights[page]+'px';return;}
if(d.type==='ZOOM_STATE'){
 const frame=frames[page];if(!frame)return;
 if(d.active){
  zooming.add(page);
  // Preserva cabeçalho e abas: nunca rolar automaticamente até o iframe.
  window.scrollTo({top:0,behavior:'instant'});
  const top=Math.max(0,frame.getBoundingClientRect().top);
  const reservedFooter=38;
  frame.style.height=Math.max(208,Math.floor(Math.max(260,window.innerHeight-top-reservedFooter-12)*0.8))+'px';
  frame.classList.add('zoom-frame');
 }else{
  zooming.delete(page);frame.classList.remove('zoom-frame');
  frame.style.height=(heights[page]||720)+'px';
 }
 return;
}
if(d.type==='MODULE_ERROR'){if(page===active)$('loadStatusText').textContent='Falha no módulo '+page+': '+(d.error||'erro desconhecido');return;}
if(d.type==='MODULE_STATUS'&&page===active){$('loadStatusText').textContent=d.status||'';return;}
if(d.type==='FACET_RESPONSE'){if(page!==active)return;for(const [id,values] of Object.entries(d.available||{})){const sel=$(id);if(!sel)continue;if(id==='fMonth'){[...sel.options].forEach(o=>{o.disabled=false;o.dataset.available='1';});sel.dispatchEvent(new Event('facets-updated'));continue;}const allowed=new Set(values.map(String));for(const option of sel.options){option.disabled=!allowed.has(String(option.value))&&!option.selected;option.dataset.available=option.disabled?'0':'1';}sel.dispatchEvent(new Event('facets-updated'));}return;}
if(d.type==='HIERARCHY_FILTER'){applyHierarchyFilter(d);return;}
});
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>show(t.dataset.page));
$('clear').onclick=()=>{
 document.querySelectorAll('aside select[multiple]:not(#fMonth)').forEach(sel=>{
  [...sel.options].forEach(option=>option.selected=false);
  sel.dispatchEvent(new Event('facets-updated'));
 });
 syncMonthDates(true);broadcast();
};
$('theme').onclick=()=>{dark=!dark;document.body.classList.toggle('dark',dark);broadcast();};
$('reload').onclick=()=>location.reload();
$('png').onclick=()=>frames[active].contentWindow.postMessage({...snapshot(),action:'png'},location.origin);

$('dismissStatus').onclick=()=>{$('loadStatus').style.display='none';$('dismissStatus').style.display='none';};
show('quebra');
window.addEventListener('error',e=>{const status=$('loadStatusText');if(status)status.textContent='Falha na interface: '+e.message;});

// Toggle exclusivamente visual: preserva estado, instancias e filtros de todos os iframes.
(function(){
 const layout=document.getElementById('dashboard'),toggle=document.getElementById('sidebarToggle');
 if(!layout||!toggle)return;
 function notifyResize(){
  window.dispatchEvent(new Event('resize'));
  for(const iframe of layout.querySelectorAll('iframe')){
   try{iframe.contentWindow.dispatchEvent(new Event('resize'));}catch(_){}
  }
 }
 toggle.addEventListener('click',()=>{
  const collapsed=layout.classList.toggle('sidebar-collapsed');
  toggle.textContent=collapsed?'›':'‹';
  toggle.setAttribute('aria-expanded',String(!collapsed));
  toggle.setAttribute('aria-label',collapsed?'Expandir menu de filtros':'Contrair menu de filtros');
  notifyResize();setTimeout(notifyResize,260);
 });
})();

// Crossfilter per iframe: local to active page; global filter state untouched.
(function(){const selected={key:null,value:null};const oldApply=apply;
apply=function(){oldApply();if(selected.key)activate();};
function activate(){const source=pageName()==='conversao'?'fn':'fq';const original=state[source];state[source]=original.filter(row=>String(row[selected.key]??'Não informado')===selected.value);
try{if(source==='fn')renderC();else if(pageName()==='quebra')renderQ();else renderA();}finally{state[source]=original;}drawChip();}
function pageName(){return document.body.dataset.page;}
function drawChip(){let chip=document.getElementById('crossfilterChip');if(!chip){chip=document.createElement('button');chip.id='crossfilterChip';chip.type='button';chip.style.cssText='margin:8px;padding:7px 12px;border:1px solid #A7A8AA;border-radius:6px;background:var(--card);color:var(--text);cursor:pointer';document.querySelector('.content')?.prepend(chip);chip.onclick=()=>{selected.key=null;selected.value=null;chip.remove();oldApply();};}chip.textContent=(aliases[selected.key]||selected.key)+': '+selected.value+'  ×';}
const oldTable=table;
table=function(el,headers,rows){oldTable(el,headers,rows);const page=pageName();const expected={quebra:'tableQ',antiquebra:'tableA',conversao:'tableC'}[page];if(el.id!==expected)return;el.querySelectorAll('tbody tr').forEach(tr=>{tr.onclick=event=>{event.stopPropagation();const key=state[page==='quebra'?'hierQ':page==='antiquebra'?'hierA':'hierC'];const value=tr.cells[0]?.textContent.trim();if(!value)return;selected.key=key;selected.value=value;activate();};});};
})();

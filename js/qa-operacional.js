// P&R operacional agregado, calculado exclusivamente a partir do recorte filtrado.
(function(){
if(document.body.dataset.page!=='quebra')return;
const target=document.getElementById('qaOperational');if(!target)return;
const nf=new Intl.NumberFormat('pt-BR');
const pc=v=>Number.isFinite(v)?(v*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'n/d';
const pp=v=>(v>=0?'+':'')+(v*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' p.p.';
const card=(title,body)=>{const el=document.createElement('article');el.className='qa-op-card';const h=document.createElement('h3');h.textContent=title;el.append(h,body);return el;};
const para=text=>{const p=document.createElement('p');p.textContent=text;return p;};
function groups(rows,key){const m=new Map();for(const row of rows){const k=String(row[key]??'').trim();if(!k||k==='Não informado'||k==='NI')continue;if(!m.has(k))m.set(k,[]);m.get(k).push(row);}return [...m].map(([name,items])=>({name,items,metrics:aggQ(items)}));}
function list(title,arr,empty){const body=document.createElement('div');if(!arr.length){body.append(para(empty));return card(title,body);}const ol=document.createElement('ol');for(const g of arr){const li=document.createElement('li');li.textContent=`${g.name}: ${pc(g.metrics.iq)} de quebra, ${nf.format(g.metrics.qb)} quebras / ${nf.format(g.metrics.rt)} rotas`;ol.append(li);}body.append(ol);return card(title,body);}
// Comparacao mensal comum ao P&R e aos KPIs de Quebra.
function monthlyComparison(){
 const selectedMonths=[...document.getElementById('fMonth')?.selectedOptions||[]].map(o=>String(o.value)).filter(v=>/^\d{6}$/.test(v));
 const observed=state.fq.map(r=>String(r.ANOMES||'')).filter(v=>/^\d{6}$/.test(v));
 const maxMonth=(selectedMonths.length?selectedMonths:observed).sort().at(-1);
 if(!maxMonth)return null;
 const year=Number(maxMonth.slice(0,4)),month=Number(maxMonth.slice(4));
 const previousDate=new Date(year,month-2,1);
 const prevMonth=String(previousDate.getFullYear())+String(previousDate.getMonth()+1).padStart(2,'0');
 const dimensions=filters.map(([key])=>({key,values:[...document.getElementById('f_'+key)?.selectedOptions||[]].map(o=>String(o.value))})).filter(x=>x.values.length);
 const relevant=state.q.filter(r=>dimensions.every(d=>d.values.includes(String(r[d.key]??''))));
 const current=relevant.filter(r=>String(r.ANOMES)===maxMonth);
 const prior=relevant.filter(r=>String(r.ANOMES)===prevMonth);
 return {maxMonth,prevMonth,current:current.length?aggQ(current):null,prior:prior.length?aggQ(prior):null};
}
function renderMonthKpis(){
 const comparison=monthlyComparison();
 for(const card of document.querySelectorAll('#kpiQ .kpi')){
  const title=card.querySelector('.name')?.textContent||'';
  const metric=title.includes('% Quebra')?'iq':title.includes('ADE Checklist')?'iad':null;
  if(!metric)continue;
  const detail=card.querySelector('.kpi-detail');if(!detail)continue;
  const value=comparison?.current&&comparison?.prior?pp(comparison.current[metric]-comparison.prior[metric]):'indisponível';
  const html=detail.innerHTML;
  detail.innerHTML=html.replace(/(<b>M-1:<\/b>\s*)[^<]*/i,(_,label)=>label+value);
 }
}
function render(){
 const rows=state.fq||[];target.replaceChildren();if(!rows.length){target.append(card('Sem dados no recorte',para('Altere os filtros ou o período para visualizar os indicadores.')));return;}
 const total=aggQ(rows),threshold=Number(metas.qb),needed=Math.max(0,Math.ceil(total.qb-threshold*total.rt));
 const summary=card('Resumo executivo',para(`${nf.format(total.rt)} rotas, ${nf.format(total.qb)} quebras e ${pc(total.iq)} de quebra. Meta: ${pc(threshold)}. ${needed?`Redução estimada necessária: ${nf.format(needed)} quebras para alcançar a meta no mesmo volume de rotas.`:'Meta de quebra atendida.'}`));target.append(summary);
 // Taxas só são comparáveis com exposição mínima, evitando extremos de 1 ou 2 rotas.
 const minRoutes=Math.max(10,Math.ceil(total.rt*0.01));
 const geo=groups(rows,'DSC_MUNICIPIO_BI').filter(g=>g.metrics.rt>=minRoutes);
 const channels=groups(rows,'NM_CANAL_VENDA_GRUPO').filter(g=>g.metrics.rt>=minRoutes);
 const ordered=(items,desc)=>items.slice().sort((a,b)=>desc?b.metrics.iq-a.metrics.iq:a.metrics.iq-b.metrics.iq).slice(0,5);
 const grid=document.createElement('div');grid.className='qa-op-grid';
 grid.append(list('Maiores taxas por cidade',ordered(geo,true),`Sem cidades com ao menos ${nf.format(minRoutes)} rotas no recorte.`));
 grid.append(list('Menores taxas por cidade',ordered(geo,false),`Sem cidades com ao menos ${nf.format(minRoutes)} rotas no recorte.`));
 grid.append(list('Maiores taxas por canal',ordered(channels,true),`Sem canais com ao menos ${nf.format(minRoutes)} rotas no recorte.`));
 grid.append(list('Menores taxas por canal',ordered(channels,false),`Sem canais com ao menos ${nf.format(minRoutes)} rotas no recorte.`));
 const causes=new Map();for(const r of rows){const n=String(r.NM_MOTIVO_REAGENDA||'').trim();if(!n)continue;const qb=Number(r.QB)||0;causes.set(n,(causes.get(n)||0)+qb);}
 const top=[...causes].sort((a,b)=>b[1]-a[1]).slice(0,5);const causeBody=document.createElement('div');if(top.length){const ol=document.createElement('ol');for(const [name,volume] of top){const li=document.createElement('li');li.textContent=`${name}: ${nf.format(volume)} quebras (${pc(total.qb?volume/total.qb:0)} do total)`;ol.append(li);}causeBody.append(ol);}else causeBody.append(para('Sem motivo de reagendamento classificado neste recorte.'));
 grid.append(card('Principais motivos',causeBody));
 const comparison=monthlyComparison();
 const evolution=comparison?.current&&comparison?.prior
 ?`De ${comparison.prevMonth} para ${comparison.maxMonth}: ${pc(comparison.prior.iq)} → ${pc(comparison.current.iq)} (${pp(comparison.current.iq-comparison.prior.iq)}). Volumes: ${nf.format(comparison.prior.qb)} e ${nf.format(comparison.current.qb)} quebras.`
 :comparison?`Comparação ${comparison.maxMonth} × ${comparison.prevMonth} indisponível: faltam registros em um dos meses no recorte dimensional selecionado.`:'Selecione um Ano/Mês com registros para comparar com o mês anterior.';
 grid.append(card('Evolução mensal',para(evolution)));
 target.append(grid);const note=document.createElement('p');note.className='qa-op-note';note.textContent=`Comparações de taxa incluem somente grupos com pelo menos ${nf.format(minRoutes)} rotas. Valores calculados no recorte ativo; diferenças de taxa não demonstram causalidade.`;target.append(note);
}
const baseRender=renderQ;renderQ=function(){const result=baseRender.apply(this,arguments);try{render();renderMonthKpis();}catch(error){console.warn('Análise operacional de Quebra:',error);target.replaceChildren(para('Não foi possível calcular o painel para este recorte.'));}return result;};
try{render();}catch(error){console.warn('Análise operacional inicial:',error);}
})();

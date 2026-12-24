
'use strict';
const $=id=>document.getElementById(id), nf=new Intl.NumberFormat('pt-BR'), pf=new Intl.NumberFormat('pt-BR',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
const state={q:[],n:[],geo:new Map(),fq:[],fn:[],charts:{},gran:{q:'day',a:'day',c:'day'},hierQ:'DSC_MUNICIPIO_BI',hierA:'DSC_MUNICIPIO_BI',hierC:'DSC_MUNICIPIO_BI'};
const metas={qb:.20,ade:.80,aat:.80,arev:.20,aader:.95,gross:.80,net:.98,des:.17,ins3:.50};
const aliases={DSC_GRUPO_REGIONAL_BI:'Regional',DSC_SEGM_MUNICIPIO_ORI:'Segmento Município',DSC_SEGM_MUNICIPIO:'Tecnologia',DSC_SGL_ESTADO:'UF',CAPITAIS_BI:'Capital',DSC_CLUSTER_BI:'Cluster',DSC_SUBCLUSTER_BI:'Subcluster',DSC_MUNICIPIO_BI:'Município',DS_PERIODO_AGENDA:'Janela',NM_CANAL_VENDA:'Canal de venda',NM_CANAL_VENDA_GRUPO:'Grupo Canal',NM_CANAL_VENDA_SUBGRUPO:'Subgrupo Canal',NM_EQUIPE_VENDA:'Parceira',CD_LOGIN_VENDEDOR:'Login Vendedor',HR_REAG:'Hora reagendamento'};
const hier=Object.keys(aliases), filters=[['DSC_GRUPO_REGIONAL_BI','Grupo Regional'],['DSC_SGL_ESTADO','UF'],['DSC_CLUSTER_BI','Cluster'],['DSC_SUBCLUSTER_BI','Subcluster'],['DSC_MUNICIPIO_BI','Cidade'],['DSC_SEGM_MUNICIPIO_ORI','Segmento Município'],['DSC_SEGM_MUNICIPIO','Tecnologia'],['CAPITAIS_BI','Capital'],['NM_CANAL_VENDA_GRUPO','Canal Grupo'],['NM_CANAL_VENDA_SUBGRUPO','Canal Subgrupo'],['NM_CANAL_VENDA','Canal Venda'],['NM_EQUIPE_VENDA','Equipe Venda']];
function esc(s){return String(s??'Não informado').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}function div(a,b){return b?a/b:0}function sum(r,k){return r.reduce((a,x)=>a+(+x[k]||0),0)}function pct(v){return pf.format(isFinite(v)?v:0)}function num(v){return nf.format(Math.round(v||0))}
// Optional off-main-thread JSON decoding. The application still works if Worker is unavailable.
let jsonParserWorker=null,parserSeq=0;const parserPending=new Map();
async function parseJSONInWorker(text){
 if(typeof Worker==='undefined')return JSON.parse(text);
 try{
  if(!jsonParserWorker){
   jsonParserWorker=new Worker('../js/workers/json-parser.worker.js');
   jsonParserWorker.onmessage=e=>{const p=parserPending.get(e.data.id);if(!p)return;parserPending.delete(e.data.id);e.data.ok?p.resolve(e.data.value):p.reject(Error(e.data.error));};
   jsonParserWorker.onerror=()=>{for(const p of parserPending.values())p.reject(Error('Worker indisponível'));parserPending.clear();jsonParserWorker.terminate();jsonParserWorker=null;};
  }
  const id=++parserSeq;
  return await new Promise((resolve,reject)=>{parserPending.set(id,{resolve,reject});jsonParserWorker.postMessage({id,text});});
 }catch(error){return JSON.parse(text);}
}

async function decodeGzip(buffer){if(typeof DecompressionStream!=='undefined'){const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(stream).text();}if(window.pako)return new TextDecoder().decode(pako.ungzip(new Uint8Array(buffer)));throw Error('Este navegador não oferece descompactação GZIP e a biblioteca Pako não carregou.');}
async function loadOne(name){for(const f of [`../${name}.json.gz`,`../${name}.json`]){try{const b=await window.dashboardData.request(name,f);const txt=f.endsWith('.gz')?await decodeGzip(b):new TextDecoder().decode(b);const parsed=await parseJSONInWorker(txt);const rows=Array.isArray(parsed)?parsed:(Array.isArray(parsed?.data)?parsed.data:(Array.isArray(parsed?.rows)?parsed.rows:(Array.isArray(parsed?.records)?parsed.records:null)));if(!rows)throw Error(`${f} não contém uma lista de registros`);return rows}catch(e){console.error("Falha ao carregar",name,f,e);}}throw Error(`Não foi possível carregar ${name}.json.gz ou ${name}.json`)}
function geoJoin(rows,key){return rows.map(x=>Object.assign({},state.geo.get(String(x[key]))||{DSC_GRUPO_REGIONAL_BI:'Não mapeado',DSC_SGL_ESTADO:'NI',DSC_CLUSTER_BI:'Não mapeado',DSC_SUBCLUSTER_BI:'Não mapeado',DSC_MUNICIPIO_BI:'Não mapeado',DSC_SEGM_MUNICIPIO_ORI:'Não mapeado',DSC_SEGM_MUNICIPIO:'Não mapeado',CAPITAIS_BI:'Não mapeado'},x))}
async function load(){try{$('loadStatus').textContent='Carregando cadastro geográfico e bases operacionais...';const [g,q,n]=await Promise.all([loadOne('ibge'),(document.body.dataset.page==='conversao'||document.body.dataset.page==='glossario'?Promise.resolve([]):loadOne('quebra')),(document.body.dataset.page==='conversao'?loadOne('nd'):Promise.resolve([]))]);state.geo=new Map(g.map(x=>[String(x.COD_IBGE),x]));state.q=geoJoin(q,'CD_IBGE');state.n=geoJoin(n,'COD_IBGE');setup();apply();$('loadStatus').textContent=`✓ ${num(q.length)} registros de quebra e ${num(n.length)} registros de conversão. Atualizado até ${latestDate()}.`; }catch(e){$('loadStatus').innerHTML=`<b>Falha no carregamento:</b> ${esc(e.message)}${e.stack?`<br><small>${esc(e.stack.split('\n').slice(0,2).join(' | '))}</small>`:''}. Publique este HTML junto de quebra.json.gz, nd.json.gz e ibge.json.gz em um servidor HTTP/GitHub Pages.`}}
function latestDate(){const ds=[...state.q.map(x=>x.DT_AGENDA),...state.n.map(x=>x.DT)].filter(Boolean).sort();return ds.length?new Date(ds.at(-1)+'T12:00:00').toLocaleDateString('pt-BR'):'Sem dados'}
function setup(){const months=[...new Set([...state.q.map(x=>x.ANOMES),...state.n.map(x=>x.ANOMES)])].sort();$('fMonth').innerHTML=months.map(x=>`<option value="${x}">${String(x).slice(4)}/${String(x).slice(0,4)}</option>`).join('');const dates=[...state.q.map(x=>x.DT_AGENDA),...state.n.map(x=>x.DT)].filter(Boolean).sort();$('fStart').value=dates[0]||'';$('fEnd').value=dates.at(-1)||'';$('filters').innerHTML=filters.map(([k,l])=>`<div class="filter"><label>${l}<span title="Filtro global por ${l}">ⓘ</span></label><select id="f_${k}" multiple data-key="${k}"></select></div>`).join('');populateFilters();const hierConversion=hier.filter(k=>!['DS_PERIODO_AGENDA','HR_REAG'].includes(k));$('hierQ').innerHTML=hier.map(k=>`<option value="${k}">${aliases[k]}</option>`).join('');$('hierA').innerHTML=hier.map(k=>`<option value="${k}">${aliases[k]}</option>`).join('');$('hierC').innerHTML=hierConversion.map(k=>`<option value="${k}">${aliases[k]}</option>`).join('');$('hierQ').value=state.hierQ;$('hierA').value=state.hierA;$('hierC').value=state.hierC;const lbs=[...new Set(state.n.map(x=>x.NM_LINHA_NEGOCIO).filter(Boolean))].sort();$('lineBusiness').innerHTML+=$$('noop');$('lineBusiness').innerHTML='<option value="">Todas as linhas</option>'+lbs.map(x=>`<option>${esc(x)}</option>`).join('');document.querySelectorAll('select[multiple],input[type=date]').forEach(x=>x.onchange=apply);filters.forEach(([k])=>$(`f_${k}`).onchange=apply);}
function $$(x){return ''}
function selected(el){return [...el.selectedOptions].map(x=>x.value)}function populateFilters(){filters.forEach(([k])=>{const vals=[...new Set([...state.q.map(x=>x[k]),...state.n.map(x=>x[k])].filter(x=>x!==null&&x!==undefined&&x!==''))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR'));$(`f_${k}`).innerHTML=vals.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')})}
function match(r,dateKey){const ms=selected($('fMonth'));if(ms.length&&!ms.includes(String(r.ANOMES)))return false;const d=r[dateKey];if($('fStart').value&&d<$('fStart').value)return false;if($('fEnd').value&&d>$('fEnd').value)return false;for(const [k] of filters){const vs=selected($(`f_${k}`));if(vs.length&&!vs.includes(String(r[k]??'')))return false}return true}
function apply(){state.fq=state.q.filter(x=>match(x,'DT_AGENDA'));state.fn=state.n.filter(x=>match(x,'DT'));renderAll();renderFilterStatus()}
function renderFilterStatus(){let a=[];if(selected($('fMonth')).length)a.push(`Mês: ${selected($('fMonth')).length}`);for(const [k,l] of filters)if(selected($(`f_${k}`)).length)a.push(`${l}: ${selected($(`f_${k}`)).length}`);$('filterStatus').innerHTML=a.length?a.map(x=>`<span class="active-filter">${x}</span>`).join(''):'<small style="color:var(--muted)">Sem filtros adicionais</small>'}
function kpiCard(name,value,indicator,meta,lower=false,extra=''){const ok=indicator==null?null:(lower?indicator<=meta:indicator>=meta);return `<div class="kpi ${ok==null?'':ok?'good':'bad'}"><div class="name">${name}</div><div class="value">${value}</div>${indicator!=null?`<div class="meta">Indicador: <b>${pct(indicator)}</b> • Meta ${lower?'≤':'≥'} ${pct(meta)}</div>`:''}<div class="comp">${extra}</div></div>`}


function renderAll(){const page=document.body.dataset.page;if(page==='quebra')renderQ();else if(page==='antiquebra')renderA();else if(page==='conversao')renderC();}
function renderQ(){const a=aggQ(state.fq), recovery=Math.max(0,Math.ceil(a.qb-metas.qb*a.rt));$('kpiQ').innerHTML=kpiCard('Atualização',latestDate(),null,0,false,`${num(state.fq.length)} linhas filtradas`)+kpiCard('Rota',num(a.rt),null,0,false,'Volume total de rotas')+kpiCard('Quebra',num(a.qb),a.iq,metas.qb,true,`Recuperação necessária: ${num(recovery)}`)+kpiCard('% Quebra',pct(a.iq),a.iq,metas.qb,true,`Gap: ${pct(a.iq-metas.qb)}`)+kpiCard('ADE Checklist',pct(a.iad),a.iad,metas.ade,false,`Volume aderente: ${num(a.d1)}`);renderQChart();renderTableQ();renderPareto();renderInsightsQ(a)}
function period(d,g){const x=new Date(d+'T12:00:00');if(g==='month')return d.slice(0,7);if(g==='week'){const t=new Date(x);t.setDate(t.getDate()-((t.getDay()+6)%7));return 'S '+t.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}return d.slice(5)}
function group(rows,dateKey,g,agg){const m=new Map();rows.forEach(r=>{const raw=r[dateKey];if(!raw)return;const k=period(raw,g);if(!m.has(k))m.set(k,{rows:[],minDate:String(raw)});const bucket=m.get(k);bucket.rows.push(r);if(String(raw)<bucket.minDate)bucket.minDate=String(raw)});return [...m].map(([k,v])=>[k,agg(v.rows),v.minDate]).sort((a,b)=>a[2].localeCompare(b[2])).map(([k,a])=>[k,a])}
function chart(id,config){if(state.charts[id])state.charts[id].destroy();state.charts[id]=new Chart($(id),config)}
const baseOpts={responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{labels:{color:()=>getComputedStyle(document.body).getPropertyValue('--text')}},datalabels:{display:false}},scales:{x:{ticks:{color:()=>getComputedStyle(document.body).getPropertyValue('--muted')},grid:{display:false}},y:{ticks:{color:()=>getComputedStyle(document.body).getPropertyValue('--muted')},grid:{color:'#9992'}}}};
function renderQChart(){const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad);chart('chartQ',{type:'bar',data:{labels,datasets:[{label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',label:'ADE Checklist',data:ad,borderColor:'#0097A9',pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointRadius:4,tension:.25},{type:'line',label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0}]},options:{...baseOpts,scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:v=>pct(v)},suggestedMax:Math.max(.3,...q,...ad)*1.15}}},plugins:[ChartDataLabels]})}
function grouped(rows,key,agg){const m=new Map();rows.forEach(r=>{const k=r[key]||'Não informado';if(!m.has(k))m.set(k,[]);m.get(k).push(r)});return [...m].map(([k,v])=>({k,a:agg(v)}))}
function table(el,headers,rows){el.innerHTML='<thead><tr>'+headers.map(x=>`<th>${x}</th>`).join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody>'}
function renderTableQ(){let data=grouped(state.fq,state.hierQ,aggQ);const s=$('searchQ').value.toLowerCase();if(s)data=data.filter(x=>String(x.k).toLowerCase().includes(s));data.sort((x,y)=>y.a.iq-x.a.iq);table($('tableQ'),['Hierarquia','Rota','Quebras','Recuperação','IND Quebra','DIST Quebra','ADE Checklist'],data.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.rt)}</td><td>${num(x.a.qb)}</td><td>${num(Math.max(0,Math.ceil(x.a.qb-metas.qb*x.a.rt)))}</td><td><span class="pill ${x.a.iq<=metas.qb?'good':'bad'}">${pct(x.a.iq)}</span></td><td>${pct(div(x.a.qb,aggQ(state.fq).rt))}</td><td><span class="pill ${x.a.iad>=metas.ade?'good':'bad'}">${pct(x.a.iad)}</span></td></tr>`))}
function renderPareto(){const key=$('paretoType').value, m=new Map();state.fq.filter(x=>+x.QB>0).forEach(r=>{const code=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3),cat=r[key]||'Não informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0});m.get(k).v+=+r.QB||0});let d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12),tot=d.reduce((a,x)=>a+x.v,0);const colors={'Quebra Comercial':'#DA291C','Quebra Técnica':'#0097A9','Outros Motivos':'#F5842B','Quebra Cliente':'#7b61a8','Quebra por Endereço':'#6f8f3d','OS Atrasada':'#7d858c'};chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'Participação',data:d.map(x=>div(x.v,tot)),backgroundColor:d.map(x=>colors[x.cat]||'#A7A8AA'),borderRadius:5,datalabels:{display:true,formatter:pct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',scales:{...baseOpts.scales,x:{ticks:{callback:v=>pct(v)}}}},plugins:[ChartDataLabels]});const cats=grouped(state.fq.filter(x=>+x.QB>0),key,aggQ).sort((x,y)=>y.a.qb-x.a.qb);table($('paretoTable'),['Item','Volume','Indicador'],cats.map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.qb)}</td><td>${pct(x.a.iq)}</td></tr>`))}
function insight(text,type=''){return `<div class="insight ${type}">${text}</div>`}function worst(rows,key,metric){return grouped(rows,key,aggQ).filter(x=>x.a.rt).sort((a,b)=>metric(b.a)-metric(a.a))[0]}
function renderInsightsQ(a){const city=worst(state.fq,'DSC_MUNICIPIO_BI',x=>x.iq),team=worst(state.fq,'NM_EQUIPE_VENDA',x=>x.iq),login=worst(state.fq,'CD_LOGIN_VENDEDOR',x=>x.iq);$('insightsQ').innerHTML=insight(`<b>Quebra geral</b><br>${pct(a.iq)} sobre ${num(a.rt)} rotas. ${a.iq<=metas.qb?'Indicador dentro da meta.':'Priorizar recuperação de '+num(Math.max(0,Math.ceil(a.qb-metas.qb*a.rt)))+' quebras.'}`,a.iq<=metas.qb?'':'danger')+insight(`<b>Cidade crítica</b><br>${esc(city?.k||'Sem dados')} com ${pct(city?.a.iq||0)} de quebra.`,'warn')+insight(`<b>Parceira e login ofensores</b><br>${esc(team?.k||'Sem dados')} • ${esc(login?.k||'Sem dados')}. Validar causas e aderência ao checklist.`,'warn')}
function renderA(){const a=aggQ(state.fq);$('kpiA').innerHTML=kpiCard('Atualização',latestDate(),null,0,false,`${num(state.fq.length)} linhas`)+kpiCard('Registradas',num(a.reg),a.ia,metas.aader,false,`Elegíveis: ${num(a.ade)}`)+kpiCard('Tratadas',num(a.trat),a.it,metas.aat,false,`Gap: ${pct(a.it-metas.aat)}`)+kpiCard('Revertidas',num(a.rev),a.ir,metas.arev,false,`Gap: ${pct(a.ir-metas.arev)}`)+kpiCard('% Cadastro',pct(a.ia),a.ia,metas.aader,false,`Não cadastradas: ${num(a.ntrat)}`);renderACharts();renderTableA();$('insightsA').innerHTML=insight(`<b>Tratamento</b><br>${pct(a.it)} das ${num(a.reg)} registradas foram tratadas.`,a.it>=metas.aat?'':'danger')+insight(`<b>Reversão</b><br>${num(a.rev)} reversões, equivalentes a ${pct(a.ir)} das registradas.`,a.ir>=metas.arev?'':'warn')+insight(`<b>Backlog</b><br>${num(a.ntrat)} registros não cadastrados. Priorize equipes com maior volume e menor taxa de tratamento.`,'warn')}
function lineChart(id,title,g,key,meta){
 const vals=g.map(x=>x[1][key]);
 chart(id,{type:'line',data:{labels:g.map(x=>x[0]),datasets:[
  {label:title,data:vals,borderColor:'#0097A9',backgroundColor:'#0097A922',fill:true,tension:.25,pointRadius:4,pointBackgroundColor:vals.map(v=>v>=meta?'#159957':'#d7352a'),datalabels:{display:false}},
  {label:'Meta',data:g.map(()=>meta),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,datalabels:{display:false}}
 ]},options:{...baseOpts,plugins:{...baseOpts.plugins,
  datalabels:{display:false},
  title:{display:true,text:title,color:'#67727e'},
  legend:{...baseOpts.plugins.legend,position:'bottom',align:'center'},
  tooltip:{displayColors:false,filter:item=>item.datasetIndex===0,callbacks:{
   title:items=>`Dia: ${items[0]?.label||''}`,
   label:ctx=>`Indicador: ${pct(ctx.parsed.y)}`,
   afterLabel:ctx=>{
    const a=g[ctx.dataIndex]?.[1]||{};
    const realizado=key==='it'?Number(a.trat)||0:key==='ir'?Number(a.rev)||0:Number(a.reg)||0;
    const total=key==='it'||key==='ir'?Number(a.reg)||0:Number(a.ade)||0;
    return [`Meta: ${pct(meta)}`,`Volume total: ${num(total)}`,`Ofensor: ${num(Math.max(0,total-realizado))}`];
   }
  }}
 },scales:{...baseOpts.scales,y:{ticks:{callback:v=>pct(v)},suggestedMin:0}}},plugins:[ChartDataLabels]});
}
function renderACharts(){const g=group(state.fq,'DT_AGENDA',state.gran.a,aggQ);lineChart('a1','Registradas / Elegíveis',g,'ia',metas.aader);lineChart('a2','Tratadas',g,'it',metas.aat);lineChart('a3','Revertidas',g,'ir',metas.arev);lineChart('a4','% Cadastro',g,'ia',metas.aader)}
function renderTableA(){let d=grouped(state.fq,state.hierA,aggQ),s=$('searchA').value.toLowerCase();if(s)d=d.filter(x=>String(x.k).toLowerCase().includes(s));d.sort((x,y)=>y.a.ntrat-x.a.ntrat);table($('tableA'),['Hierarquia','Rota','% Quebra','Quebra','AQ Registrada','% Tratada','AQ Tratada','% Revertida','AQ Revertida','% Cadastro','Não Cadastrada'],d.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.rt)}</td><td>${pct(x.a.iq)}</td><td>${num(x.a.qb)}</td><td>${num(x.a.reg)}</td><td><span class="pill ${x.a.it>=metas.aat?'good':'bad'}">${pct(x.a.it)}</span></td><td>${num(x.a.trat)}</td><td><span class="pill ${x.a.ir>=metas.arev?'good':'bad'}">${pct(x.a.ir)}</span></td><td>${num(x.a.rev)}</td><td><span class="pill ${x.a.ia>=metas.aader?'good':'bad'}">${pct(x.a.ia)}</span></td><td>${num(x.a.ntrat)}</td></tr>`))}
function nRows(){const el=$('lineBusiness'),lb=el?el.value:'';return lb?state.fn.filter(x=>x.NM_LINHA_NEGOCIO===lb):state.fn}
function renderC(){const r=nRows(),a=aggN(r);$('kpiC').innerHTML=kpiCard('Atualização',latestDate(),null,0,false,`${num(r.length)} linhas`)+kpiCard('Venda Bruta',num(a.vb),a.gross,metas.gross,false,`Instalações: ${num(a.ins)}`)+kpiCard('Venda Líquida',num(a.vl),a.net,metas.net,false,`VB - desistências`)+kpiCard('Desistência',num(a.des),a.ides,metas.des,true,`Meta ≤ ${pct(metas.des)}`)+kpiCard('Instalações',num(a.ins),null,0,false,`INS 3D: ${num(a.ins3)}`)+kpiCard('Instalações 3 Dias',pct(a.i3),a.i3,metas.ins3,false,`Volume: ${num(a.ins3)}`);renderCChart();renderTableC();const bad=grouped(r,'NM_EQUIPE_VENDA',aggN).filter(x=>x.a.vb).sort((x,y)=>x.a.gross-y.a.gross)[0];$('insightsC').innerHTML=insight(`<b>Conversão bruta</b><br>${pct(a.gross)} com ${num(a.ins)} instalações para ${num(a.vb)} vendas.`,a.gross>=metas.gross?'':'danger')+insight(`<b>Desistência</b><br>${pct(a.ides)} ou ${num(a.des)} vendas.`,a.ides<=metas.des?'':'warn')+insight(`<b>Parceira com menor conversão</b><br>${esc(bad?.k||'Sem dados')} em ${pct(bad?.a.gross||0)}. Avaliar qualidade da venda e capacidade de instalação.`,'warn')}
function metricC(a,m){if(m==='gross')return[a.vb,a.gross,metas.gross,'Venda Bruta'];if(m==='net')return[a.vl,a.net,metas.net,'Venda Líquida'];if(m==='des')return[a.des,a.ides,metas.des,'Desistência'];return[a.ins3,a.i3,metas.ins3,'Instalação 3D']}
function renderCChart(){const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des';chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[{type:'bar',label:'Volume',data:vals.map(x=>x[0]),backgroundColor:'#A7A8AA',borderRadius:5,yAxisID:'yr',datalabels:{display:true,anchor:'end',align:'end',formatter:num,color:'#67727e'}},{type:'line',label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',pointRadius:4,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y'},{type:'line',label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y'}]},options:{...baseOpts,scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:v=>pct(v)}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[ChartDataLabels]})}
function renderTableC(){let d=grouped(nRows(),state.hierC,aggN),s=$('searchC').value.toLowerCase();if(s)d=d.filter(x=>String(x.k).toLowerCase().includes(s));d.sort((x,y)=>y.a.vb-x.a.vb);table($('tableC'),['Hierarquia','INS','VB','VL','DES','%INS3D','%VB','%VL','%DES'],d.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.ins)}</td><td>${num(x.a.vb)}</td><td>${num(x.a.vl)}</td><td>${num(x.a.des)}</td><td><span class="pill ${x.a.i3>=metas.ins3?'good':'bad'}">${pct(x.a.i3)}</span></td><td><span class="pill ${x.a.gross>=metas.gross?'good':'bad'}">${pct(x.a.gross)}</span></td><td><span class="pill ${x.a.net>=metas.net?'good':'bad'}">${pct(x.a.net)}</span></td><td><span class="pill ${x.a.ides<=metas.des?'good':'bad'}">${pct(x.a.ides)}</span></td></tr>`))}
function csv(id,name){const rows=[...$(id).querySelectorAll('tr')].map(tr=>[...tr.children].map(td=>'"'+td.innerText.replaceAll('"','""')+'"').join(';')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows],{type:'text/csv'}));a.download=name+'.csv';a.click()}
function makeGloss(){const items=[['Quebra','SUM(QB) / SUM(RT)','Meta ≤ 20%. Para reverter, atuar nas causas de baixa e recuperar o volume excedente à meta.'],['ADE Checklist','SUM(D1) / SUM(RT)','Meta ≥ 80%. Mede aderência ao checklist no universo de rotas.'],['Antiquebra registrada','SUM(AQ_REG)','Quantidade de ocorrências registradas no fluxo de Antiquebra.'],['Antiquebra tratada','SUM(AT_TRAT) / SUM(AQ_REG)','Meta ≥ 80%. A base física utiliza o campo AT_TRAT.'],['Antiquebra revertida','SUM(AQ_REV) / SUM(AQ_REG)','Meta ≥ 20%. Indica a parcela de registros recuperados.'],['Antiquebra aderente','SUM(AQ_REG) / SUM(AQ_ADE)','Meta ≥ 95%, considerando o universo elegível AQ_ADE.'],['Conversão bruta','SUM(INS) / SUM(VB)','Meta ≥ 80%. Mede instalações sobre vendas brutas.'],['Conversão líquida','SUM(INS) / (SUM(VB) - SUM(DES))','Meta ≥ 98%, conforme briefing aprovado.'],['Desistência','SUM(DES) / SUM(VB)','Meta ≤ 17%. Reduzir por qualidade da venda, confirmação e gestão de agenda.'],['Instalação 3 dias','SUM(INS_3D) / SUM(INS)','Meta ≥ 50%. Mede velocidade da instalação.'],['Códigos de baixa','3 primeiros caracteres de NM_MOTIVO_REAGENDA','O Pareto agrupa o prefixo do motivo e segmenta por responsável ou cenário.'],['Cores','Verde = meta atingida | Vermelho = fora da meta','A leitura condicional é aplicada aos KPIs, linhas, marcadores e tabelas.']];$('gloss').innerHTML=items.map(x=>`<div class="card"><div class="card-head"><h2>📘 ${x[0]}</h2><span class="info">ⓘ</span></div><div class="formula">${x[1]}</div><p>${x[2]}</p></div>`).join('')}
makeGloss();document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.page').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.page).classList.add('active');setTimeout(()=>Object.values(state.charts).forEach(c=>c.resize()),50)});document.querySelectorAll('.seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.onclick=()=>{s.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.gran[s.dataset.gran]=b.dataset.v;renderAll()}));document.querySelectorAll('.zoom').forEach(b=>{if(b.id==='clear')return;b.onclick=()=>{const c=b.closest('.card');const expanded=c.classList.toggle('fullscreen-card');
 window.parent.postMessage({type:'ZOOM_STATE',page:document.body.dataset.page,active:expanded},location.origin);
 b.setAttribute('aria-pressed',String(expanded));
 setTimeout(()=>Object.values(state.charts).forEach(x=>x.resize()),160)}});
$('hierQ').onchange=e=>{state.hierQ=e.target.value;renderTableQ()};$('hierA').onchange=e=>{state.hierA=e.target.value;renderTableA()};$('hierC').onchange=e=>{state.hierC=e.target.value;renderTableC()};$('searchQ').oninput=renderTableQ;$('searchA').oninput=renderTableA;$('searchC').oninput=renderTableC;$('paretoType').onchange=renderPareto;$('metricC').onchange=renderC;$('lineBusiness').onchange=renderC;$('csvQ').onclick=()=>csv('tableQ','analitico_quebra');$('csvA').onclick=()=>csv('tableA','analitico_antiquebra');$('csvC').onclick=()=>csv('tableC','analitico_conversao');$('clear').onclick=()=>{document.querySelectorAll('select[multiple]').forEach(s=>[...s.options].forEach(o=>o.selected=false));const d=[...state.q.map(x=>x.DT_AGENDA),...state.n.map(x=>x.DT)].filter(Boolean).sort();$('fStart').value=d[0]||'';$('fEnd').value=d.at(-1)||'';apply()};$('theme').onclick=()=>{document.body.classList.toggle('dark');renderAll()};$('reload').onclick=load;$('png').onclick=async()=>{const c=await html2canvas($('dashboard'),{scale:1.5,backgroundColor:getComputedStyle(document.body).getPropertyValue('--bg')});const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='Dashboard_Novos_Domicilios_Claro.png';a.click()};$('save').onclick=()=>{const h='<!doctype html>\n'+document.documentElement.outerHTML,a=document.createElement('a');a.href=URL.createObjectURL(new Blob([h],{type:'text/html'}));a.download='Dashboard_Analytics.html';a.click()};

// ===== Melhorias solicitadas na critica =====
function formatPP(v){if(v==null||!isFinite(v))return 'indisponível';const a=Math.abs(v*100).toFixed(1).replace('.',',');return `${v>0?'▲':'▼'} ${a} p.p.`}
function comparisonFor(rows,dateKey,agg,metric){const ds=[...new Set(rows.map(x=>x[dateKey]).filter(Boolean))].sort();if(!ds.length)return{d:null,s:null,m:null};const last=ds.at(-1),ld=new Date(last+'T12:00:00'),cur=agg(rows.filter(x=>x[dateKey]===last))[metric];const get=(days)=>{const d=new Date(ld);d.setDate(d.getDate()-days);const k=d.toISOString().slice(0,10),rr=rows.filter(x=>x[dateKey]===k);return rr.length?cur-agg(rr)[metric]:null};const pm=`${ld.getFullYear()}-${String(ld.getMonth()).padStart(2,'0')}`,pr=rows.filter(x=>String(x[dateKey]).startsWith(pm));return{d:get(1),s:get(7),m:pr.length?cur-agg(pr)[metric]:null}}
function detailedKpi(name,value,ind,meta,lower,rows,dateKey,agg,metric,footer=''){const ok=lower?ind<=meta:ind>=meta,c=comparisonFor(rows,dateKey,agg,metric),gap=ind-meta;return `<div class="kpi ${ok?'good':'bad'}"><div class="name">${name}<span style="float:right">Meta ${lower?'≤':'≥'} ${pct(meta)}</span></div><div class="value ${ok?'good':'bad'}">${value}</div><div class="kpi-detail"><b>Gap:</b> ${formatPP(gap)}<br><b>D-1:</b> ${formatPP(c.d)}<br><b>S-1:</b> ${formatPP(c.s)}<br><b>M-1:</b> ${formatPP(c.m)}${footer?'<br>'+footer:''}</div></div>`}
const _setup=setup;setup=function(){_setup();setupRanges();makeMultiSelectors()}
function setupRanges(){
 const ds=[...new Set([...state.q.map(x=>x.DT_AGENDA),...state.n.map(x=>x.DT)].filter(Boolean))].sort();state.allDates=ds;
 const a=$('rStart'),b=$('rEnd'),fs=$('fStart'),fe=$('fEnd'),fill=$('dateRangeFill'),label=$('rangeLabel');
 if(!a||!b||!fs||!fe)return;
 a.max=b.max=Math.max(0,ds.length-1);a.value=0;b.value=Math.max(0,ds.length-1);
 const sync=e=>{let x=+a.value,y=+b.value;if(x>y){if(e?.target===a)a.value=y;else b.value=x}x=+a.value;y=+b.value;fs.value=ds[x]||'';fe.value=ds[y]||'';const mx=Math.max(1,ds.length-1);if(fill){fill.style.left=(x/mx*100)+'%';fill.style.width=((y-x)/mx*100)+'%'}if(label)label.textContent=`${(ds[x]||'').split('-').reverse().join('/')} — ${(ds[y]||'').split('-').reverse().join('/')}`;apply()};
 a.oninput=sync;b.oninput=sync;sync();
}
function makeMultiSelectors(){document.querySelectorAll('select[multiple]').forEach(sel=>{if(sel.dataset.enhanced)return;sel.dataset.enhanced='1';sel.classList.add('native-multi');const box=document.createElement('div');box.className='multi-box';box.innerHTML='<button type="button" class="multi-button">Todos</button><div class="multi-menu"><input placeholder="Pesquisar..."><div class="multi-actions"><button data-a="all">Selecionar todos</button><button data-a="clear">Limpar seleção</button></div><div class="multi-list"></div></div>';sel.after(box);const btn=box.querySelector('.multi-button'),menu=box.querySelector('.multi-menu'),search=box.querySelector('input'),list=box.querySelector('.multi-list');const draw=()=>{const q=search.value.toLowerCase();list.innerHTML=[...sel.options].filter(o=>o.text.toLowerCase().includes(q)).map(o=>`<label><input type="checkbox" value="${esc(o.value)}" ${o.selected?'checked':''}>${esc(o.text)}</label>`).join('');list.querySelectorAll('input').forEach(c=>c.onchange=()=>{[...sel.options].find(o=>o.value===c.value).selected=c.checked;summary();apply()})};const summary=()=>{const a=selected(sel);btn.textContent=!a.length?'Todos':a.length===1?a[0]:`${a.length} selecionados`};btn.onclick=e=>{e.stopPropagation();document.querySelectorAll('.multi-menu.open').forEach(x=>x!==menu&&x.classList.remove('open'));menu.classList.toggle('open');draw()};search.oninput=draw;box.querySelector('[data-a=all]').onclick=()=>{[...sel.options].forEach(o=>o.selected=true);summary();draw();apply()};box.querySelector('[data-a=clear]').onclick=()=>{[...sel.options].forEach(o=>o.selected=false);summary();draw();apply()};summary()});document.addEventListener('click',e=>{if(!e.target.closest('.multi-box'))document.querySelectorAll('.multi-menu.open').forEach(x=>x.classList.remove('open'))})}
const _renderQ=renderQ;renderQ=function(){const a=aggQ(state.fq),recovery=Math.max(0,Math.ceil(a.qb-metas.qb*a.rt));$('kpiQ').innerHTML=kpiCard('Atualização',latestDate(),null,0,false,`${num(state.fq.length)} linhas filtradas`)+kpiCard('Rota',num(a.rt),null,0,false,'Volume total de rotas')+kpiCard('Quebra',num(a.qb),null,0,false,'Quantidade de agendas classificadas como quebra')+detailedKpi('% Quebra',pct(a.iq),a.iq,metas.qb,true,state.fq,'DT_AGENDA',aggQ,'iq',`<b>Recuperação:</b> ${num(recovery)}`)+detailedKpi('ADE Checklist',pct(a.iad),a.iad,metas.ade,false,state.fq,'DT_AGENDA',aggQ,'iad',`<b>Para meta:</b> ${num(Math.max(0,Math.ceil(metas.ade*a.rt-a.d1)))}`);renderQChart();renderTableQ();renderPareto();renderInsightsQ(a)}
function antiMonthDelta(metric){
 const current=state.fq.filter(r=>/^\d{4}-\d{2}/.test(String(r.DT_AGENDA||'')));
 if(!current.length)return null;
 const month=current.map(r=>String(r.DT_AGENDA).slice(0,7)).sort().at(-1);
 const [year,number]=month.split('-').map(Number);
 const previousDate=new Date(year,number-2,1);
 const previous=previousDate.getFullYear()+'-'+String(previousDate.getMonth()+1).padStart(2,'0');
 // Dimensoes selecionadas no iframe, ignorando o filtro temporal para obter M-1.
 const dimensionKeys=Array.isArray(window.filters)?window.filters:[];
 const dimensions=dimensionKeys.map(entry=>{
  const key=Array.isArray(entry)?entry[0]:null;
  const el=key?document.getElementById('f_'+key):null;
  return el?{key,values:[...el.selectedOptions].map(o=>String(o.value))}:null;
 }).filter(x=>x&&x.values.length);
 const prior=state.q.filter(r=>String(r.DT_AGENDA||'').startsWith(previous)&&dimensions.every(d=>d.values.includes(String(r[d.key]??''))));
 const now=current.filter(r=>String(r.DT_AGENDA).startsWith(month));
 if(!now.length||!prior.length)return null;
 const a=aggQ(now)[metric],b=aggQ(prior)[metric];
 return Number.isFinite(a)&&Number.isFinite(b)?a-b:null;
}
const _renderA=renderA;renderA=function(){const a=aggQ(state.fq);$('kpiA').innerHTML=kpiCard('Atualização',latestDate(),null,0,false,`${num(state.fq.length)} linhas`)+kpiCard('Registradas',num(a.reg),null,0,false,`Elegíveis: ${num(a.ade)}`)+detailedKpi('Tratadas',pct(a.it),a.it,metas.aat,false,state.fq,'DT_AGENDA',aggQ,'it',`Volume: ${num(a.trat)}`)+detailedKpi('Revertidas',pct(a.ir),a.ir,metas.arev,false,state.fq,'DT_AGENDA',aggQ,'ir',`Volume: ${num(a.rev)}`)+detailedKpi('% Cadastro',pct(a.ia),a.ia,metas.aader,false,state.fq,'DT_AGENDA',aggQ,'ia',`Não cadastradas: ${num(a.ntrat)}`);document.querySelectorAll('#kpiA .kpi').forEach(card=>{
 const name=card.querySelector('.name')?.textContent||'';
 const metric=name.includes('Tratadas')?'it':name.includes('Revertidas')?'ir':name.includes('Cadastro')?'ia':null;
 const detail=card.querySelector('.kpi-detail');
 if(!detail||!metric)return;
 const delta=antiMonthDelta(metric);
 const html=detail.innerHTML;
 // Mantem Gap, D-1 e Volume; remove somente a linha S-1.
 detail.innerHTML=html.replace(/<br>\s*<b>S-1:<\/b>[^<]*/i,'').replace(/(<b>M-1:<\/b>\s*)[^<]*/i,(_,prefix)=>prefix+formatPP(delta));
});renderACharts();renderTableA();$('insightsA').innerHTML=insight(`<b>Tratamento</b><br>${pct(a.it)} das ${num(a.reg)} registradas foram tratadas.`,a.it>=metas.aat?'':'danger')+insight(`<b>Reversão</b><br>${num(a.rev)} reversões, equivalentes a ${pct(a.ir)} das registradas.`,a.ir>=metas.arev?'':'warn')+insight(`<b>% Cadastro filtrado</b><br>${pct(a.ia)} calculada somente nas linhas em que AQ_ADE > 0. Backlog: ${num(a.ntrat)}.`,'warn')}
const _renderC=renderC;renderC=function(){const r=nRows(),a=aggN(r);$('kpiC').innerHTML=kpiCard('Atualização',latestDate(),null,0,false,`${num(r.length)} linhas`)+detailedKpi('Venda Bruta',pct(a.gross),a.gross,metas.gross,false,r,'DT',aggN,'gross',`Volume VB: ${num(a.vb)}`)+detailedKpi('Venda Líquida',pct(a.net),a.net,metas.net,false,r,'DT',aggN,'net',`Volume VL: ${num(a.vl)}`)+detailedKpi('Desistência',pct(a.ides),a.ides,metas.des,true,r,'DT',aggN,'ides',`Volume: ${num(a.des)}`)+detailedKpi('Instalação 3 Dias',pct(a.i3),a.i3,metas.ins3,false,r,'DT',aggN,'i3',`Instalações: ${num(a.ins)} • 3D: ${num(a.ins3)}`);renderCChart();renderTableC();const bad=grouped(r,'NM_EQUIPE_VENDA',aggN).filter(x=>x.a.vb).sort((x,y)=>x.a.gross-y.a.gross)[0];$('insightsC').innerHTML=insight(`<b>Conversão bruta</b><br>${pct(a.gross)} com ${num(a.ins)} instalações para ${num(a.vb)} vendas.`,a.gross>=metas.gross?'':'danger')+insight(`<b>Desistência</b><br>${pct(a.ides)} ou ${num(a.des)} vendas.`,a.ides<=metas.des?'':'warn')+insight(`<b>Parceira com menor conversão</b><br>${esc(bad?.k||'Sem dados')} em ${pct(bad?.a.gross||0)}.`,'warn')}
function channelOffenders(rows){return grouped(rows,'NM_CANAL_VENDA_GRUPO',aggQ).sort((a,b)=>b.a.qb-a.a.qb).slice(0,5)}
const _renderQChart=renderQChart;renderQChart=function(){const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad),groups=new Map();state.fq.forEach(r=>{const k=period(r.DT_AGENDA,state.gran.q);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});chart('chartQ',{type:'bar',data:{labels,datasets:[{label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',label:'ADE Checklist',data:ad,borderColor:'#0097A9',pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointRadius:4,tension:.25},{type:'line',label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0}]},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:{backgroundColor:document.body.classList.contains('dark')?'#f8fafc':'#202124',titleColor:document.body.classList.contains('dark')?'#111':'#fff',bodyColor:document.body.classList.contains('dark')?'#111':'#fff',callbacks:{title:i=>`Período: ${i[0].label}`,label:i=>i.dataset.label.includes('Meta')?`Meta: ${pct(i.raw)}`:`${i.dataset.label}: ${pct(i.raw)}`,afterBody:i=>{const k=i[0].label,ix=labels.indexOf(k),prev=ix>0?g[ix-1][1]:null,a=g[ix][1],lines=[`Comparação anterior Quebra: ${formatPP(prev?a.iq-prev.iq:null)}`,`Comparação anterior ADE: ${formatPP(prev?a.iad-prev.iad:null)}`,`Quebras: ${num(a.qb)}`,`Rota: ${num(a.rt)}`,'','Grupos canais ofensores:'];channelOffenders(groups.get(k)||[]).forEach(x=>lines.push(`${x.k}: Quebra ${pct(x.a.iq)} • ADE ${pct(x.a.iad)}`));return lines}}}},scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:v=>pct(v)},suggestedMax:Math.max(.3,...q,...ad)*1.15}}},plugins:[ChartDataLabels]})}
const _renderPareto=renderPareto;renderPareto=function(){const key=$('paretoType').value,m=new Map(),totalRT=aggQ(state.fq).rt;state.fq.filter(x=>+x.QB>0).forEach(r=>{const code=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3),cat=r[key]||'Não informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0});m.get(k).v+=+r.QB||0});let d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12),tot=d.reduce((a,x)=>a+x.v,0);const colors={'Quebra Comercial':'#DA291C','Quebra Técnica':'#0097A9','Outros Motivos':'#F5842B','Quebra Cliente':'#7b61a8','Quebra por Endereço':'#6f8f3d','OS Atrasada':'#7d858c','Não informado':'#A7A8AA'};chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'Participação',data:d.map(x=>div(x.v,tot)),backgroundColor:d.map(x=>colors[x.cat]||'#A7A8AA'),borderRadius:5,datalabels:{display:true,formatter:pct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',scales:{...baseOpts.scales,x:{ticks:{callback:v=>pct(v)}}}},plugins:[ChartDataLabels]});const cats=[...new Set(d.map(x=>x.cat))].map(cat=>({cat,v:d.filter(x=>x.cat===cat).reduce((a,x)=>a+x.v,0)})).sort((a,b)=>b.v-a.v);table($('paretoTable'),['Item','Volume','Indicador'],cats.map(x=>`<tr><td><span class="code-dot" style="background:${colors[x.cat]||'#A7A8AA'}"></span>${esc(x.cat)}</td><td>${num(x.v)}</td><td>${pct(div(x.v,totalRT))}</td></tr>`))}
function showDetail(rows,key,item,type){const rr=rows.filter(x=>(x[key]||'Não informado')===item),isN=type==='n',a=isN?aggN(rr):aggQ(rr);$('modalTitle').textContent=`${aliases[key]||key}: ${item}`;$('modalKpis').innerHTML=isN?kpiCard('VB',num(a.vb),null,0)+kpiCard('INS',num(a.ins),null,0)+kpiCard('Conversão',pct(a.gross),a.gross,metas.gross)+kpiCard('Desistência',pct(a.ides),a.ides,metas.des,true)+kpiCard('INS 3D',pct(a.i3),a.i3,metas.ins3):kpiCard('Rota',num(a.rt),null,0)+kpiCard('Quebra',num(a.qb),a.iq,metas.qb,true)+kpiCard('Recuperação',num(Math.max(0,Math.ceil(a.qb-metas.qb*a.rt))),null,0)+kpiCard('ADE',pct(a.iad),a.iad,metas.ade)+kpiCard('AQ Revertida',pct(a.ir),a.ir,metas.arev);const dateKey=isN?'DT':'DT_AGENDA',ag=isN?aggN:aggQ,g=group(rr,dateKey,'day',ag);if(state.charts.modalChart)state.charts.modalChart.destroy();state.charts.modalChart=new Chart($('modalChart'),{type:'bar',data:{labels:g.map(x=>x[0]),datasets:isN?[{label:'VB',data:g.map(x=>x[1].vb),backgroundColor:'#A7A8AA'},{type:'line',label:'Conversão',data:g.map(x=>x[1].gross),borderColor:'#0097A9',yAxisID:'y1'}]:[{label:'% Quebra',data:g.map(x=>x[1].iq),backgroundColor:g.map(x=>x[1].iq<=metas.qb?'#159957':'#d7352a')},{type:'line',label:'ADE Checklist',data:g.map(x=>x[1].iad),borderColor:'#0097A9'}]},options:{...baseOpts,scales:isN?{x:baseOpts.scales.x,y:baseOpts.scales.y,y1:{position:'right',ticks:{callback:pct},grid:{drawOnChartArea:false}}}:{...baseOpts.scales,y:{ticks:{callback:pct}}}}});$('detailModal').classList.add('open')}
const _table=table;table=function(el,headers,rows){_table(el,headers,rows);el.querySelectorAll('tbody tr').forEach(tr=>{tr.style.cursor='pointer';tr.onclick=()=>{const item=tr.cells[0]?.innerText.trim();if(el.id==='tableQ')showDetail(state.fq,state.hierQ,item,'q');if(el.id==='tableA')showDetail(state.fq,state.hierA,item,'a');if(el.id==='tableC')showDetail(nRows(),state.hierC,item,'n')}})}
$('modalClose').onclick=()=>$('detailModal').classList.remove('open');$('detailModal').onclick=e=>{if(e.target===$('detailModal'))$('detailModal').classList.remove('open')}
const _renderInsightsQ=renderInsightsQ;renderInsightsQ=function(a){const logins=grouped(state.fq,'CD_LOGIN_VENDEDOR',aggQ).filter(x=>x.k!=='Não informado').sort((x,y)=>y.a.qb-x.a.qb).slice(0,5),city=worst(state.fq,'DSC_MUNICIPIO_BI',x=>x.iq),team=worst(state.fq,'NM_EQUIPE_VENDA',x=>x.iq),channels=channelOffenders(state.fq);$('insightsQ').innerHTML=insight(`<b>Resumo executivo</b><br>${num(a.rt)} rotas, ${num(a.qb)} quebras e indicador de ${pct(a.iq)}. ${a.iq<=metas.qb?'Meta atingida.':`São necessárias ${num(Math.ceil(a.qb-metas.qb*a.rt))} recuperações para atingir 20%.`}`,a.iq<=metas.qb?'':'danger')+insight(`<b>Geografia prioritária</b><br>${esc(city?.k||'Sem dados')} apresenta ${pct(city?.a.iq||0)} de quebra e ADE de ${pct(city?.a.iad||0)}.`,'warn')+insight(`<b>Parceira crítica</b><br>${esc(team?.k||'Sem dados')} com ${pct(team?.a.iq||0)} de quebra. Canais líderes: ${channels.slice(0,3).map(x=>esc(x.k)).join(', ')}.`,'warn')+`<div style="grid-column:1/-1"><b>Top 5 logins ofensores</b><div class="seller-cards">${logins.map((x,i)=>`<div class="seller-card"><b>#${i+1} ${esc(x.k)}</b><br>Rota: ${num(x.a.rt)}<br>Quebra: ${num(x.a.qb)} • ${pct(x.a.iq)}<br>ADE: ${pct(x.a.iad)}<br>Recuperação: ${num(Math.max(0,Math.ceil(x.a.qb-metas.qb*x.a.rt)))}</div>`).join('')}</div></div>`}


// ===== Refinos aprovados - segunda revisao =====
function fmtDecimalPct(v){return `${(Number(v||0)*100).toFixed(1).replace('.',',')}%`}
function rowsForPeriod(rows,dateKey,label,g){return rows.filter(r=>period(r[dateKey],g)===label)}
function paretoDetails(rows,code,key){const rr=rows.filter(r=>(+r.QB||0)>0&&String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3)===code),qb=sum(rr,'QB'),rt=sum(rr,'RT'),desc=[...new Set(rr.map(x=>x.NM_MOTIVO_REAGENDA).filter(Boolean))].slice(0,3).join(' | '),groups=grouped(rr,'NM_CANAL_VENDA_GRUPO',aggQ).sort((a,b)=>b.a.qb-a.a.qb);return{qb,rt,desc,ind:div(qb,rt),groups,cat:key}}
renderPareto=function(){const key=$('paretoType').value,m=new Map(),totalRT=aggQ(state.fq).rt,totalQB=aggQ(state.fq).qb;state.fq.filter(x=>+x.QB>0).forEach(r=>{const code=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3),cat=r[key]||'Não informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0,rt:0});const o=m.get(k);o.v+=+r.QB||0;o.rt+=+r.RT||0});let d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12);const colors={'Quebra Comercial':'#DA291C','Quebra Técnica':'#0097A9','Outros Motivos':'#F5842B','Quebra Cliente':'#7b61a8','Quebra por Endereço':'#6f8f3d','OS Atrasada':'#7d858c','Não informado':'#A7A8AA'};chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'Participação',data:d.map(x=>div(x.v,totalQB)),backgroundColor:d.map(x=>colors[x.cat]||'#A7A8AA'),borderRadius:5,datalabels:{display:true,formatter:fmtDecimalPct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',layout:{padding:{right:36}},plugins:{...baseOpts.plugins,tooltip:{callbacks:{title:i=>`Código: ${i[0].label}`,label:i=>{const x=d[i.dataIndex];return [`Descrição/classificação: ${x.cat}`,`Quebras: ${num(x.v)}`,`Participação nas quebras: ${fmtDecimalPct(div(x.v,totalQB))}`,`Rota relacionada: ${num(x.rt)}`,`Indicador QB/RT: ${fmtDecimalPct(div(x.v,x.rt))}`]},afterBody:i=>{const x=d[i[0].dataIndex],z=paretoDetails(state.fq,x.code,key);return ['','Descrição completa:',z.desc||'Não informada','','Participação por Grupo de Canais:',...z.groups.slice(0,7).map(g=>`${g.k}: ${num(g.a.qb)} quebra(s) • ${fmtDecimalPct(div(g.a.qb,z.qb))}`)]}}}},scales:{...baseOpts.scales,x:{ticks:{callback:v=>fmtDecimalPct(v)},suggestedMax:Math.max(.3,...d.map(x=>div(x.v,totalQB)))*1.15}}},plugins:[ChartDataLabels]});const cats=[...new Set(d.map(x=>x.cat))].map(cat=>({cat,v:d.filter(x=>x.cat===cat).reduce((a,x)=>a+x.v,0)})).sort((a,b)=>b.v-a.v);table($('paretoTable'),['Item','Volume','Indicador'],cats.map(x=>`<tr><td><span class="code-dot" style="background:${colors[x.cat]||'#A7A8AA'}"></span>${esc(x.cat)}</td><td>${num(x.v)}</td><td>${fmtDecimalPct(div(x.v,totalRT))}</td></tr>`))}
function rowHoverHtml(item,a,type){if(type==='n')return `<div class="tip-title">${esc(item)}</div><div class="tip-grid"><div class="tip-k">VB<br><b>${num(a.vb)}</b></div><div class="tip-k">INS<br><b>${num(a.ins)}</b></div><div class="tip-k">DES<br><b>${num(a.des)}</b></div><div class="tip-k">Conversão<br><b>${pct(a.gross)}</b></div><div class="tip-k">Desistência<br><b>${pct(a.ides)}</b></div><div class="tip-k">INS 3D<br><b>${pct(a.i3)}</b></div></div><small>Clique para abrir o detalhamento diário.</small>`;return `<div class="tip-title">${esc(item)}</div><div class="tip-grid"><div class="tip-k">Rota<br><b>${num(a.rt)}</b></div><div class="tip-k">Quebra<br><b>${num(a.qb)}</b></div><div class="tip-k">Recuperação<br><b>${num(Math.max(0,Math.ceil(a.qb-metas.qb*a.rt)))}</b></div><div class="tip-k">% Quebra<br><b>${pct(a.iq)}</b></div><div class="tip-k">ADE<br><b>${pct(a.iad)}</b></div><div class="tip-k">AQ Revertida<br><b>${pct(a.ir)}</b></div></div><small>Clique para abrir KPIs e o gráfico diário.</small>`}
function bindRowTips(el,rows,key,type){const tip=$('hoverTip');el.querySelectorAll('tbody tr').forEach(tr=>{const item=tr.cells[0]?.innerText.trim(),rr=rows.filter(x=>(x[key]||'Não informado')===item),a=type==='n'?aggN(rr):aggQ(rr);tr.onmouseenter=e=>{if(!tip)return;tip.innerHTML=rowHoverHtml(item,a,type);tip.style.display='block'};tr.onmousemove=e=>{if(!tip)return;let l=e.clientX+12,t=e.clientY+12;if(l+tip.offsetWidth>innerWidth)l=e.clientX-tip.offsetWidth-12;if(t+tip.offsetHeight>innerHeight)t=innerHeight-tip.offsetHeight-8;tip.style.left=l+'px';tip.style.top=t+'px'};tr.onmouseleave=()=>{if(tip)tip.style.display='none'}})}
const __table=table;table=function(el,headers,rows){__table(el,headers,rows);if(el.id==='tableQ'){bindRowTips(el,state.fq,state.hierQ,'q');el.querySelectorAll('tbody tr').forEach(tr=>tr.onclick=()=>showDetail(state.fq,state.hierQ,tr.cells[0].innerText.trim(),'q'))}if(el.id==='tableA'){bindRowTips(el,state.fq,state.hierA,'a');el.querySelectorAll('tbody tr').forEach(tr=>tr.onclick=()=>showDetail(state.fq,state.hierA,tr.cells[0].innerText.trim(),'a'))}if(el.id==='tableC'){bindRowTips(el,nRows(),state.hierC,'n');el.querySelectorAll('tbody tr').forEach(tr=>tr.onclick=()=>showDetail(nRows(),state.hierC,tr.cells[0].innerText.trim(),'n'))}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('detailModal').classList.remove('open')});const oldShowDetail=showDetail;showDetail=function(...a){oldShowDetail(...a);document.body.style.overflow='hidden'};const modalCloseEl=$('modalClose'),detailModalEl=$('detailModal');if(modalCloseEl&&detailModalEl)modalCloseEl.onclick=()=>{detailModalEl.classList.remove('open');document.body.style.overflow=''};$('detailModal').onclick=e=>{if(e.target===$('detailModal')){$('detailModal').classList.remove('open');document.body.style.overflow=''}};const closeStatusEl=$('closeStatus'),loadStatusEl=$('loadStatus');if(closeStatusEl&&loadStatusEl)closeStatusEl.onclick=()=>loadStatusEl.style.display='none';
function setupComparisons(){const h=$('cmpHier'),m=$('cmpMonths');if(!h||h.options.length)return;h.innerHTML=hier.map(k=>`<option value="${k}">${aliases[k]}</option>`).join('');h.value='DSC_MUNICIPIO_BI';const months=[...new Set(state.q.map(x=>String(x.ANOMES)))].sort();m.innerHTML=months.map((x,i)=>`<option value="${x}" ${i>=months.length-3?'selected':''}>${x.slice(4)}/${x.slice(0,4)}</option>`).join('');[h,m,$('cmpTop')].forEach(x=>x.onchange=renderComparisons);makeMultiSelectors();renderComparisons()}
function renderComparisons(){if(!$('cmpHier')||!state.q.length)return;const key=$('cmpHier').value,months=selected($('cmpMonths')),top=+$('cmpTop').value||10,base=state.q.filter(r=>months.includes(String(r.ANOMES))&&match(r,'DT_AGENDA')),items=grouped(base,key,aggQ).sort((a,b)=>b.a.qb-a.a.qb).slice(0,top).map(x=>x.k);const datasets=months.map((mo,i)=>({label:mo,data:items.map(it=>aggQ(base.filter(r=>String(r.ANOMES)===mo&&(r[key]||'Não informado')===it)).iq),backgroundColor:['#DA291C','#0097A9','#F5842B','#7b61a8','#6f8f3d'][i%5],borderRadius:4}));chart('cmpMonthChart',{type:'bar',data:{labels:items,datasets},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:{callbacks:{label:c=>{const a=aggQ(base.filter(r=>String(r.ANOMES)===c.dataset.label&&(r[key]||'Não informado')===c.label));return [`${c.dataset.label}: ${pct(a.iq)}`,`Rota: ${num(a.rt)}`,`Quebras: ${num(a.qb)}`]}}}},scales:{...baseOpts.scales,y:{ticks:{callback:pct}}}},plugins:[ChartDataLabels]});const reasons=new Map();base.filter(r=>items.includes(r[key]||'Não informado')&&+r.QB>0).forEach(r=>{const it=r[key]||'Não informado',reason=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3),k=it+'|'+reason;if(!reasons.has(k))reasons.set(k,{it,reason,qb:0,rt:0});const o=reasons.get(k);o.qb+=+r.QB||0;o.rt+=+r.RT||0});const topReasons=[...new Set([...reasons.values()].sort((a,b)=>b.qb-a.qb).map(x=>x.reason))].slice(0,5);chart('cmpReasonChart',{type:'bar',data:{labels:items,datasets:topReasons.map((re,i)=>({label:re,data:items.map(it=>{const x=reasons.get(it+'|'+re);return x?div(x.qb,aggQ(base.filter(r=>(r[key]||'Não informado')===it)).rt):0}),backgroundColor:['#DA291C','#0097A9','#F5842B','#7b61a8','#6f8f3d'][i],borderRadius:3}))},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:{callbacks:{label:c=>{const it=c.label,re=c.dataset.label,x=reasons.get(it+'|'+re)||{qb:0},tot=aggQ(base.filter(r=>(r[key]||'Não informado')===it));return [`Motivo ${re}: ${pct(c.raw)}`,`Participação na quebra: ${pct(div(x.qb,tot.qb))}`,`Rota: ${num(tot.rt)}`,`Quebra do motivo: ${num(x.qb)}`,`Quebra total: ${num(tot.qb)}`,`% Quebra total: ${pct(tot.iq)}`]}}}},scales:{...baseOpts.scales,x:{stacked:false},y:{ticks:{callback:pct}}}},plugins:[ChartDataLabels]})}
const ___setup=setup;setup=function(){___setup();setupComparisons()}
lineChart=function(id,title,g,key,meta){const vals=g.map(x=>x[1][key]);chart(id,{type:'line',data:{labels:g.map(x=>x[0]),datasets:[{label:title,data:vals,borderColor:'#0097A9',backgroundColor:'#0097A922',fill:true,tension:.25,pointRadius:4,pointBackgroundColor:vals.map(v=>v>=meta?'#159957':'#d7352a'),datalabels:{display:true,formatter:pct,align:'top',color:'#67727e'}},{label:'Meta',data:g.map(()=>meta),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0}]},options:{...baseOpts,plugins:{...baseOpts.plugins,title:{display:true,text:title,color:'#67727e'},tooltip:{callbacks:{label:c=>{const a=g[c.dataIndex][1],volume=key==='it'?`${num(a.trat)} / ${num(a.reg)}`:key==='ir'?`${num(a.rev)} / ${num(a.reg)}`:`${num(a.regAde)} / ${num(a.ade)}`;return [`Indicador: ${pct(c.raw)}`,`Volumes: ${volume}`,`Meta: ${pct(meta)}`,`Gap: ${formatPP(c.raw-meta)}`]}}}},scales:{...baseOpts.scales,y:{ticks:{callback:v=>pct(v)},suggestedMin:0}}},plugins:[ChartDataLabels]})}
function renderTrendC(){if(!$('trendC'))return;const r=nRows(),metric=$('metricC').value,dateMax=[...new Set(r.map(x=>x.DT))].sort().at(-1);if(!dateMax)return;const d=new Date(dateMax+'T12:00:00'),ym=dateMax.slice(0,7),prev=new Date(d.getFullYear(),d.getMonth()-1,1),pym=`${prev.getFullYear()}-${String(prev.getMonth()+1).padStart(2,'0')}`,day=d.getDate(),daysMonth=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),curr=aggN(r.filter(x=>x.DT.startsWith(ym))),pr=aggN(state.fn.filter(x=>x.DT.startsWith(pym)&&new Date(x.DT+'T12:00:00').getDate()<=day)),val=a=>metricC(a,metric)[0],real=val(curr),mom=val(pr),trend=day?real/day*daysMonth:0;chart('trendC',{type:'bar',data:{labels:['Real acumulado','Mesmo período M-1','Tendência projetada'],datasets:[{label:'Volume',data:[real,mom,trend],backgroundColor:['#DA291C','#A7A8AA','#0097A9'],borderRadius:7,datalabels:{display:true,formatter:num,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:{callbacks:{afterBody:()=>[`Dias realizados: ${day}`,`Dias no mês: ${daysMonth}`,`Média diária: ${num(real/day)}`,`Diferença MoM: ${num(real-mom)}`]}}}},plugins:[ChartDataLabels]})}
const __renderC=renderC;renderC=function(){__renderC();renderTrendC();const band=$('kpiC');let card=$('kpiLineBusiness');if(!card){card=document.createElement('div');card.className='kpi kpi-filter';card.id='kpiLineBusiness';card.innerHTML='<div class="name">Linha de negócio</div>';band.appendChild(card)}const sel=$('lineBusiness');if(sel&&sel.parentElement!==card){sel.style.display='block';card.appendChild(sel);sel.onchange=renderC}}
renderCChart=function(){const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des',best=vals.length?(lower?Math.min(...vals.map(x=>x[1])):Math.max(...vals.map(x=>x[1]))):0;chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[{type:'bar',label:'Volume',data:vals.map(x=>x[0]),backgroundColor:vals.map(x=>x[1]===best?'#159957':'#A7A8AA'),borderRadius:5,yAxisID:'yr',datalabels:{display:true,anchor:'end',align:'end',formatter:num,color:'#67727e'}},{type:'line',label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',pointRadius:4,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y',datalabels:{display:true,formatter:pct,align:'top'}},{type:'line',label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y'}]},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:{callbacks:{label:c=>c.dataset.yAxisID==='yr'?`Volume: ${num(c.raw)}`:`${c.dataset.label}: ${pct(c.raw)}`,afterBody:i=>{const ix=i[0].dataIndex,a=g[ix][1],prev=ix?g[ix-1][1]:null,z=metricC(a,m),zp=prev?metricC(prev,m):null;return [`Meta: ${pct(z[2])}`,`Gap: ${formatPP(z[1]-z[2])}`,`Comparação anterior: ${formatPP(zp?z[1]-zp[1]:null)}`,`VB: ${num(a.vb)} • INS: ${num(a.ins)} • DES: ${num(a.des)}`,`INS 3D: ${num(a.ins3)}`]}}}},scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:v=>pct(v)}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[ChartDataLabels]})}
function richPR(type,rows){if(type==='a'){const a=aggQ(rows),bad=grouped(rows,'NM_EQUIPE_VENDA',aggQ).sort((x,y)=>x.a.it-y.a.it).slice(0,5);return `<div class="pr-report"><div class="pr-summary"><b>Resumo executivo:</b> ${num(a.reg)} registros, ${pct(a.it)} tratados, ${pct(a.ir)} revertidos, aderência elegível de ${pct(a.ia)} e backlog de ${num(a.ntrat)}.</div><ul class="pr-list"><li>Tratamento está ${a.it>=metas.aat?'dentro':'fora'} da meta de ${pct(metas.aat)}.</li><li>Reversão está ${a.ir>=metas.arev?'dentro':'fora'} da meta de ${pct(metas.arev)}.</li><li>Priorizar equipes: ${bad.map(x=>`<b>${esc(x.k)}</b> (${pct(x.a.it)})`).join(', ')}.</li><li>Atacar primeiro o backlog nas equipes de maior volume para elevar a aderência e a reversão.</li></ul></div>`}const a=aggN(rows),bad=grouped(rows,'NM_EQUIPE_VENDA',aggN).filter(x=>x.a.vb).sort((x,y)=>x.a.gross-y.a.gross).slice(0,5);return `<div class="pr-report"><div class="pr-summary"><b>Resumo executivo:</b> ${num(a.vb)} vendas, ${num(a.ins)} instalações, conversão bruta ${pct(a.gross)}, líquida ${pct(a.net)}, desistência ${pct(a.ides)} e INS 3D ${pct(a.i3)}.</div><ul class="pr-list"><li>Conversão bruta está ${a.gross>=metas.gross?'dentro':'fora'} da meta.</li><li>Desistência está ${a.ides<=metas.des?'controlada':'acima da meta'}.</li><li>Parceiras prioritárias: ${bad.map(x=>`<b>${esc(x.k)}</b> (${pct(x.a.gross)})`).join(', ')}.</li><li>Recomenda-se atuar em qualidade da venda, confirmação de agenda e capacidade de instalação nos grupos de menor conversão.</li></ul></div>`}
const __renderA=renderA;renderA=function(){__renderA();$('insightsA').innerHTML+=richPR('a',state.fq)};const ___renderC=renderC;renderC=function(){___renderC();$('insightsC').innerHTML+=richPR('c',nRows())}



// ===== Implementacao final das solicitacoes do Word =====
const META_FALLBACK={qb:.20,ade:.80,aat:.80,arev:.20,aader:.95,gross:.80,net:.98,des:.17,ins3:.50};
let metaSource='padrao interno';
async function loadMetas(){
  try{
    const r=await fetch('../metas.json?v='+Date.now(),{cache:'no-store'});
    if(!r.ok)throw Error('HTTP '+r.status);
    const m=await r.json();
    const pick=(...paths)=>{for(const path of paths){let v=m;for(const k of path.split('.'))v=v?.[k];if(Number.isFinite(+v))return +v}return undefined};
    Object.assign(metas,{
      qb:pick('quebra.percentualQuebra','quebra.meta','qb')??META_FALLBACK.qb,
      ade:pick('quebra.adeChecklist','adeChecklist','ade')??META_FALLBACK.ade,
      aat:pick('antiquebra.tratamento','tratamento','aat')??META_FALLBACK.aat,
      arev:pick('antiquebra.reversao','reversao','arev')??META_FALLBACK.arev,
      aader:pick('antiquebra.aderenciaElegivel','aderenciaElegivel','aader')??META_FALLBACK.aader,
      gross:pick('conversao.conversaoBruta','conversaoBruta','gross')??META_FALLBACK.gross,
      net:pick('conversao.conversaoLiquida','conversaoLiquida','net')??META_FALLBACK.net,
      des:pick('conversao.desistenciaMaxima','desistenciaMaxima','des')??META_FALLBACK.des,
      ins3:pick('conversao.instalacao3Dias','instalacao3Dias','ins3')??META_FALLBACK.ins3
    }); metaSource='metas.json';
  }catch(e){Object.assign(metas,META_FALLBACK);metaSource='padrao interno (metas.json indisponivel)'}
}
async function load(){try{$('loadStatus').textContent='Carregando metas, cadastro geografico e bases operacionais...';const [_,g,q,n]=await Promise.all([loadMetas(),loadOne('ibge'),(document.body.dataset.page==='conversao'||document.body.dataset.page==='glossario'?Promise.resolve([]):loadOne('quebra')),(document.body.dataset.page==='conversao'?loadOne('nd'):Promise.resolve([]))]);state.geo=new Map(g.map(x=>[String(x.COD_IBGE),x]));state.q=geoJoin(q,'CD_IBGE');state.n=geoJoin(n,'COD_IBGE');setup();apply();installFinalUI();$('loadStatus').innerHTML=`✓ ${num(q.length)} registros de quebra e ${num(n.length)} registros de conversao. Atualizado ate ${latestDate()}. <span class="meta-source">Metas: ${esc(metaSource)}</span>`}catch(e){$('loadStatus').innerHTML=`<b>Falha no carregamento:</b> ${esc(e.message)}${e.stack?`<br><small>${esc(e.stack.split('\n').slice(0,2).join(' | '))}</small>`:''}. Publique este HTML junto de quebra.json(.gz), nd.json(.gz), ibge.json(.gz) e metas.json em um servidor HTTP/GitHub Pages.`}}

const tableBase=table;
table=function(el,headers,rows){
  tableBase(el,headers,rows);
  el.querySelectorAll('th').forEach((th,i)=>{th.dataset.col=i;th.insertAdjacentHTML('beforeend',`<span class="sort-btns"><button class="sort-btn" data-dir="asc" title="Classificar crescente">▲</button><button class="sort-btn" data-dir="desc" title="Classificar decrescente">▼</button></span>`)});
  el.querySelectorAll('.sort-btn').forEach(btn=>btn.onclick=e=>{e.stopPropagation();const col=+btn.closest('th').dataset.col,dir=btn.dataset.dir,body=el.tBodies[0],rs=[...body.rows];const val=tr=>{const t=tr.cells[col]?.innerText.trim().replace(/\./g,'').replace(',','.').replace('%','')||'';const n=Number(t.replace(/[^0-9.-]/g,''));return t&&Number.isFinite(n)?n:t.toLocaleLowerCase('pt-BR')};rs.sort((a,b)=>{const x=val(a),y=val(b),c=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'pt-BR',{numeric:true});return dir==='asc'?c:-c});rs.forEach(r=>body.appendChild(r));el.querySelectorAll('.sort-btn').forEach(x=>x.classList.remove('active'));btn.classList.add('active')});
  el.querySelectorAll('tbody tr').forEach(tr=>{tr.style.cursor='pointer';tr.onclick=()=>{const item=tr.cells[0]?.innerText.trim();if(el.id==='tableQ')showDetail(state.fq,state.hierQ,item,'q');if(el.id==='tableA')showDetail(state.fq,state.hierA,item,'a');if(el.id==='tableC')showDetail(nRows(),state.hierC,item,'n')}});

}

function renderTableQ(){let data=grouped(state.fq,state.hierQ,aggQ);const s=$('searchQ').value.toLowerCase();if(s)data=data.filter(x=>String(x.k).toLowerCase().includes(s));data.sort((x,y)=>y.a.iq-x.a.iq);const totalRT=aggQ(state.fq).rt;table($('tableQ'),['Hierarquia','Rota','Quebras','Hora Reagendamento','Recuperacao','IND Quebra','DIST Quebra','ADE Checklist'],data.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.rt)}</td><td>${num(x.a.qb)}</td><td>${pct(div(x.a.qb,totalRT))}</td><td>${num(Math.max(0,Math.ceil(x.a.qb-metas.qb*x.a.rt)))}</td><td><span class="pill ${x.a.iq<=metas.qb?'good':'bad'}">${pct(x.a.iq)}</span></td><td>${pct(div(x.a.qb,aggQ(state.fq).qb))}</td><td><span class="pill ${x.a.iad>=metas.ade?'good':'bad'}">${pct(x.a.iad)}</span></td></tr>`))}

function renderC(){const r=nRows(),a=aggN(r);$('kpiC').innerHTML=kpiCard('Atualizacao',latestDate(),null,0,false,`${num(r.length)} linhas`)+kpiCard('Conversao Bruta',pct(a.gross),a.gross,metas.gross,false,`<span class="kpi-volume">${num(a.vb)}</span><span class="kpi-rate">vendas brutas</span>`)+kpiCard('Conversao Liquida',pct(a.net),a.net,metas.net,false,`<span class="kpi-volume">${num(a.vl)}</span><span class="kpi-rate">vendas liquidas</span>`)+kpiCard('Desistencia',pct(a.ides),a.ides,metas.des,true,`<span class="kpi-volume">${num(a.des)}</span><span class="kpi-rate">desistencias</span>`)+kpiCard('Instalacao',pct(div(a.ins,a.vb)),div(a.ins,a.vb),metas.gross,false,`<span class="kpi-volume">${num(a.ins)}</span><span class="kpi-rate">instalacoes</span>`)+kpiCard('Instalacoes 3 Dias',pct(a.i3),a.i3,metas.ins3,false,`<span class="kpi-volume">${num(a.ins3)}</span><span class="kpi-rate">instalacoes em ate 3 dias</span>`);renderCChart();renderTableC();const bad=grouped(r,'NM_EQUIPE_VENDA',aggN).filter(x=>x.a.vb).sort((x,y)=>x.a.gross-y.a.gross)[0];$('insightsC').innerHTML=insight(`<b>Resumo executivo</b><br>${num(a.vb)} vendas brutas, ${num(a.vl)} liquidas, ${num(a.des)} desistencias e ${num(a.ins)} instalacoes. Conversao bruta em ${pct(a.gross)} versus meta de ${pct(metas.gross)}.`,a.gross>=metas.gross?'':'danger')+insight(`<b>Desistencia</b><br>${pct(a.ides)} ou ${num(a.des)} vendas. ${a.ides<=metas.des?'Indicador controlado.':'Atuar na qualidade da venda e confirmacao de agenda.'}`,a.ides<=metas.des?'':'warn')+insight(`<b>Prioridade operacional</b><br>${esc(bad?.k||'Sem dados')} possui a menor conversao do recorte, com ${pct(bad?.a.gross||0)}.`,`warn`)+richPR('c',r)}

function renderCChart(){const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des',maxV=Math.max(0,...vals.map(x=>x[0]));chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[{type:'bar',order:3,label:'Volume',data:vals.map(x=>x[0]),backgroundColor:vals.map(x=>x[0]===maxV&&maxV>0?'#159957':'#A7A8AA'),borderRadius:5,yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',offset:-2,formatter:num,color:'#fff',font:{weight:'700'}}},{type:'line',order:1,label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',borderWidth:3,pointRadius:4,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y',datalabels:{display:true,anchor:'end',align:'top',formatter:pct,color:'#0097A9',font:{weight:'700'}}},{type:'line',order:2,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}]},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:{callbacks:{label:c=>c.dataset.yAxisID==='yr'?`Volume: ${num(c.raw)}`:`${c.dataset.label}: ${pct(c.raw)}`}}},scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[ChartDataLabels]})}

function heatColor(v){const ratio=metas.qb?Math.min(2,v/metas.qb):0;if(ratio<=.75)return '#dff3e8';if(ratio<=1)return '#fff0b8';if(ratio<=1.3)return '#f8b58f';return '#e66a61'}
function renderComparisons(){
 const card=document.querySelector('.compare-area');if(!card)return;const key=$('cmpHier')?.value||state.hierQ;const rows=Array.isArray(state.fq)?state.fq:[], groups=grouped(rows,key,aggQ).filter(x=>x.a.rt).sort((a,b)=>b.a.qb-a.a.qb).slice(0,+($('cmpTop')?.value||10));const reasons=[...new Set(rows.filter(r=>+r.QB>0).sort((a,b)=>(+b.QB||0)-(+a.QB||0)).map(r=>String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3)))].slice(0,12);let cells=[],best=null;for(const g of groups)for(const re of reasons){const rr=rows.filter(r=>(r[key]||'Nao informado')===g.k&&String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3)===re),a=aggQ(rr),v=div(a.qb,g.a.rt),score=(v-metas.qb)*a.qb;const c={g:g.k,re,v,qb:a.qb,rt:g.a.rt,score};cells.push(c);if(!best||c.score>best.score)best=c}const map=new Map(cells.map(c=>[c.g+'|'+c.re,c]));const html=`<div class="heatmap-wrap"><table class="heatmap"><thead><tr><th class="row-head">${esc(aliases[key]||key)}</th>${reasons.map(r=>`<th>${esc(r)}</th>`).join('')}</tr></thead><tbody>${groups.map(g=>`<tr><td class="row-head">${esc(g.k)}</td>${reasons.map(re=>{const c=map.get(g.k+'|'+re);return `<td class="${c===best?'relevant':''}" style="background:${heatColor(c?.v||0)}" title="${esc(g.k)} | Motivo ${esc(re)} | Quebras: ${num(c?.qb||0)} | Rotas do recorte: ${num(c?.rt||0)} | % Quebra: ${pct(c?.v||0)}">${pct(c?.v||0)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;let host=$('heatmapHost');if(!host){host=document.createElement('div');host.id='heatmapHost';card.appendChild(host)}host.innerHTML=html;const old=[...card.querySelectorAll('.chart')];old.forEach(x=>x.style.display='none');const h=card.querySelector('h2');if(h)h.textContent='🔥 Heatmap • % Quebra por Motivo de Reagendamento';
}

function installFinalUI(){
 const modal=$('detailModal'),box=modal?.querySelector('.modal-box');if(box&&!$('modalX')){const x=document.createElement('button');x.id='modalX';x.className='modal-close';x.type='button';x.setAttribute('aria-label','Fechar dialogo');x.textContent='×';x.onclick=()=>modal.classList.remove('open');box.prepend(x)}
 document.addEventListener('keydown',e=>{if(e.key==='Escape')modal?.classList.remove('open')});
 const card=document.querySelector('.compare-area'),grid=$('quebra')?.querySelector('.grid');if(card&&grid){card.classList.add('full-width');grid.insertAdjacentElement('afterend',card)}
 const selects=['cmpHier','cmpTop'];selects.forEach(id=>{const e=$(id);if(e)e.onchange=renderComparisons});
 const oldMonths=$('cmpMonths');if(oldMonths)oldMonths.closest('.tools')?.querySelectorAll('#cmpMonths').forEach(e=>e.style.display='none');
 const h=$('hierC');if(h){const allowed=['DSC_GRUPO_REGIONAL_BI','DSC_SGL_ESTADO','DSC_CLUSTER_BI','DSC_SUBCLUSTER_BI','DSC_MUNICIPIO_BI','NM_CANAL_VENDA_GRUPO','NM_CANAL_VENDA_SUBGRUPO','NM_CANAL_VENDA','NM_EQUIPE_VENDA','CD_LOGIN_VENDEDOR'];[...h.options].forEach(o=>{if(!allowed.includes(o.value))o.remove()});if(!allowed.includes(state.hierC)){state.hierC='NM_EQUIPE_VENDA';h.value=state.hierC}}
 renderComparisons();
}

const oldRowHoverHtml=rowHoverHtml;
rowHoverHtml=function(item,a,type){if(type==='n')return oldRowHoverHtml(item,a,type);return `<div class="tip-title">${esc(item)}</div><div class="tip-grid"><div class="tip-k">Rota<br><b>${num(a.rt)}</b></div><div class="tip-k">Quebra<br><b>${num(a.qb)}</b></div><div class="tip-k">Recuperacao<br><b>${num(Math.max(0,Math.ceil(a.qb-metas.qb*a.rt)))}</b></div><div class="tip-k">% Quebra<br><b>${pct(a.iq)}</b></div><div class="tip-k">% ADE Checklist<br><b>${pct(a.iad)}</b></div><div class="tip-k">Hora Reagendamento<br><b>${pct(div(a.qb,aggQ(state.fq).rt))}</b></div></div><small>Clique para abrir KPIs e o grafico do recorte.</small>`}


// ===== Revisao final solicitada =====
function period(d,g){
 const x=new Date(d+'T12:00:00'),dd=String(x.getDate()).padStart(2,'0');
 if(g==='month')return d.slice(0,4)+d.slice(5,7);
 if(g==='week'){const a=new Date(x);a.setDate(a.getDate()-((a.getDay()+6)%7));const b=new Date(a);b.setDate(b.getDate()+6);return String(a.getDate()).padStart(2,'0')+' a '+String(b.getDate()).padStart(2,'0')}
 return dd;
}

function renderPareto(){
 const key=$('paretoType').value,m=new Map(),rows=Array.isArray(state.fq)?state.fq:[];
 rows.filter(x=>+x.QB>0).forEach(r=>{const code=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3),cat=r[key]||'Nao informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0,rt:0});const o=m.get(k);o.v+=+r.QB||0;o.rt+=+r.RT||0});
 const d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12),tot=d.reduce((a,x)=>a+x.v,0),colors={'Quebra Comercial':'#DA291C','Quebra Técnica':'#0097A9','Outros Motivos':'#F5842B','Quebra Cliente':'#7b61a8','Quebra por Endereço':'#6f8f3d','OS Atrasada':'#7d858c'};
 chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'Participacao',data:d.map(x=>div(x.v,tot)),backgroundColor:d.map(x=>colors[x.cat]||'#A7A8AA'),borderRadius:5,datalabels:{display:true,formatter:pct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',plugins:{...baseOpts.plugins,tooltip:{callbacks:{title:c=>`Codigo ${c[0]?.label||''}`,label:c=>{const x=d[c.dataIndex]||{v:0,rt:0,cat:''};return [`Participacao: ${pct(div(x.v,tot))}`,`Quebras: ${num(x.v)}`,`Rotas do item: ${num(x.rt)}`,`% Quebra do item: ${pct(div(x.v,x.rt))}`,`${aliases[key]||key}: ${x.cat}`]}}}},scales:{...baseOpts.scales,x:{ticks:{callback:v=>pct(v)}}}},plugins:[ChartDataLabels]});
 const cats=grouped(rows.filter(x=>+x.QB>0),key,aggQ).sort((x,y)=>y.a.qb-x.a.qb);table($('paretoTable'),['Item','Volume','Indicador'],cats.map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.qb)}</td><td>${pct(x.a.iq)}</td></tr>`));
}

function showDetail(rows,key,item,type){
 const source=Array.isArray(rows)?rows:[],rr=source.filter(x=>(x[key]||'Nao informado')===item),isN=type==='n',isA=type==='a',a=isN?aggN(rr):aggQ(rr);
 $('modalTitle').textContent=`${aliases[key]||key}: ${item}`;
 if(isN)$('modalKpis').innerHTML=kpiCard('Venda Bruta',num(a.vb),a.gross,metas.gross,false,`Conversao: ${pct(a.gross)}`)+kpiCard('Venda Liquida',num(a.vl),a.net,metas.net,false,`Conversao liquida: ${pct(a.net)}`)+kpiCard('Desistencia',num(a.des),a.ides,metas.des,true,`Indice: ${pct(a.ides)}`)+kpiCard('Instalacoes',num(a.ins),null,0,false,`INS 3D: ${num(a.ins3)} • ${pct(a.i3)}`);
 else if(isA)$('modalKpis').innerHTML=kpiCard('Registros',num(a.reg),null,0)+kpiCard('Tratados',num(a.trat),a.it,metas.aat,false,`Indicador: ${pct(a.it)}`)+kpiCard('Revertidos',num(a.rev),a.ir,metas.arev,false,`Indicador: ${pct(a.ir)}`)+kpiCard('Aderencia elegivel',pct(a.ia),a.ia,metas.aader)+kpiCard('Backlog',num(a.ntrat),null,0);
 else $('modalKpis').innerHTML=kpiCard('Rota',num(a.rt),null,0)+kpiCard('Quebra',num(a.qb),a.iq,metas.qb,true)+kpiCard('% Quebra',pct(a.iq),a.iq,metas.qb,true)+kpiCard('ADE Checklist',pct(a.iad),a.iad,metas.ade);
 const dateKey=isN?'DT':'DT_AGENDA',ag=isN?aggN:aggQ,g=group(rr,dateKey,'day',ag);if(state.charts.modalChart)state.charts.modalChart.destroy();
 let datasets,scales;
 if(isN){const max=Math.max(0,...g.map(x=>x[1].vb));datasets=[{type:'bar',order:3,label:'VB',data:g.map(x=>x[1].vb),backgroundColor:g.map(x=>x[1].vb===max&&max>0?'#159957':'#A7A8AA'),yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',formatter:num,color:'#fff',font:{weight:'700'}}},{type:'line',order:1,label:'Conversao',data:g.map(x=>x[1].gross),borderColor:'#0097A9',borderWidth:3,pointRadius:4,yAxisID:'y',datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9'}},{type:'line',order:2,label:'Meta',data:g.map(()=>metas.gross),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}];scales={x:baseOpts.scales.x,y:{ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}}
 else if(isA){datasets=[{type:'bar',order:3,label:'Registros',data:g.map(x=>x[1].reg),backgroundColor:'#A7A8AA',yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',formatter:num,color:'#fff'}},{type:'line',order:1,label:'Tratamento',data:g.map(x=>x[1].it),borderColor:'#0097A9',borderWidth:3,pointRadius:4,yAxisID:'y',datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9'}},{type:'line',order:1,label:'Reversao',data:g.map(x=>x[1].ir),borderColor:'#DA291C',borderWidth:3,pointRadius:4,yAxisID:'y',datalabels:{display:true,align:'bottom',formatter:pct,color:'#DA291C'}}];scales={x:baseOpts.scales.x,y:{ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}}
 else{datasets=[{type:'bar',order:3,label:'% Quebra',data:g.map(x=>x[1].iq),backgroundColor:g.map(x=>x[1].iq<=metas.qb?'#159957':'#d7352a'),datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',order:1,label:'ADE Checklist',data:g.map(x=>x[1].iad),borderColor:'#0097A9',borderWidth:3,pointRadius:4,datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9'}}];scales={...baseOpts.scales,y:{ticks:{callback:pct}}}}
 state.charts.modalChart=new Chart($('modalChart'),{data:{labels:g.map(x=>x[0]),datasets},options:{...baseOpts,scales},plugins:[ChartDataLabels]});$('detailModal').classList.add('open');document.body.style.overflow='hidden';
}

function renderQChart(){const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad);chart('chartQ',{data:{labels,datasets:[{type:'bar',order:3,label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',order:1,label:'ADE Checklist',data:ad,borderColor:'#0097A9',borderWidth:3,pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointRadius:4,tension:.25,datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9'}},{type:'line',order:2,label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,datalabels:{display:false}}]},options:{...baseOpts,scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:v=>pct(v)},suggestedMax:Math.max(.3,...q,...ad)*1.15}}},plugins:[ChartDataLabels]})}

function renderTableQ(){let data=grouped(state.fq,state.hierQ,aggQ);const s=$('searchQ').value.toLowerCase(),rtRecorte=aggQ(state.fq).rt;if(s)data=data.filter(x=>String(x.k).toLowerCase().includes(s));data.sort((x,y)=>y.a.iq-x.a.iq);table($('tableQ'),['Hierarquia','Rota','Quebras','Hora Reagendamento','Recuperacao','IND Quebra','DIST Quebra','ADE Checklist'],data.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.rt)}</td><td>${num(x.a.qb)}</td><td>${pct(div(x.a.qb,rtRecorte))}</td><td>${num(Math.max(0,Math.ceil(x.a.qb-metas.qb*x.a.rt)))}</td><td><span class="pill ${x.a.iq<=metas.qb?'good':'bad'}">${pct(x.a.iq)}</span></td><td>${pct(div(x.a.qb,aggQ(state.fq).qb))}</td><td><span class="pill ${x.a.iad>=metas.ade?'good':'bad'}">${pct(x.a.iad)}</span></td></tr>`))}

const setupFinalBase=setup;setup=function(){
 setupFinalBase();
 const month=$('fMonth');
 if(month){
   const months=[...month.options].map(o=>String(o.value)).filter(Boolean).sort();
   const latest=months.at(-1)||'';
   [...month.options].forEach(o=>o.selected=String(o.value)===latest);
 }
 const c=$('conversao'),lb=$('lineBusiness'),anchor=$('kpiC');
 if(c&&lb&&anchor&&!$('conversionFilter')){
   const wrap=document.createElement('div');wrap.id='conversionFilter';wrap.className='conversion-filter';
   const label=document.createElement('label');label.htmlFor='lineBusiness';label.textContent='Linha de negocio';
   wrap.append(label,lb);lb.style.display='';c.insertBefore(wrap,anchor);
 }
 const tools=document.querySelector('.compare-area .tools');
 if(tools)[...tools.children].forEach(el=>{if(!['cmpHier','cmpTop'].includes(el.id))el.style.display='none'});
}

const renderCFinalBase=renderC;renderC=function(){renderCFinalBase();const cards=[...$('kpiC').children];if(cards.length>5)cards.slice(5).forEach(x=>x.remove())}


// ===== Ajustes consolidados solicitados =====
function comparisonFor(rows,dateKey,agg,metric){
 const valid=rows.filter(r=>r[dateKey]);if(!valid.length)return{d:null,s:null,m:null};
 const maxDate=[...new Set(valid.map(r=>r[dateKey]))].sort().at(-1),end=new Date(maxDate+'T12:00:00');
 const current=agg(valid.filter(r=>r[dateKey]===maxDate))[metric];
 const delta=days=>{const d=new Date(end);d.setDate(d.getDate()-days);const k=d.toISOString().slice(0,10),rr=valid.filter(r=>r[dateKey]===k);return rr.length?current-agg(rr)[metric]:null};
 const cy=end.getFullYear(),cm=end.getMonth(),py=cm===0?cy-1:cy,pm=cm===0?11:cm-1,day=end.getDate();
 const curRows=valid.filter(r=>{const d=new Date(r[dateKey]+'T12:00:00');return d.getFullYear()===cy&&d.getMonth()===cm&&d.getDate()<=day});
 const prevRows=valid.filter(r=>{const d=new Date(r[dateKey]+'T12:00:00');return d.getFullYear()===py&&d.getMonth()===pm&&d.getDate()<=day});
 const m=curRows.length&&prevRows.length?agg(curRows)[metric]-agg(prevRows)[metric]:null;
 return{d:delta(1),s:delta(7),m};
}

function renderPareto(){
 const key=$('paretoType')?.value||'NM_QUEBRA_RESPONSAVEL',rows=Array.isArray(state.fq)?state.fq:[],totalQB=aggQ(rows).qb,totalRT=aggQ(rows).rt,m=new Map();
 rows.filter(r=>+r.QB>0).forEach(r=>{const full=String(r.NM_MOTIVO_REAGENDA||'Não informada'),code=full.slice(0,3),cat=r[key]||'Não informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0,rt:0,descs:new Map()});const o=m.get(k);o.v+=+r.QB||0;o.rt+=+r.RT||0;o.descs.set(full,(o.descs.get(full)||0)+(+r.QB||0))});
 const d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12),colors={'Quebra Comercial':'#DA291C','Quebra Técnica':'#0097A9','Outros Motivos':'#F5842B','Quebra Cliente':'#7b61a8','Quebra por Endereço':'#6f8f3d','OS Atrasada':'#7d858c','Não informado':'#A7A8AA'};
 chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'Participação',data:d.map(x=>div(x.v,totalQB)),backgroundColor:d.map(x=>colors[x.cat]||'#A7A8AA'),borderRadius:5,datalabels:{display:true,formatter:fmtDecimalPct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',layout:{padding:{right:40}},plugins:{...baseOpts.plugins,tooltip:{callbacks:{title:i=>`Código: ${i[0]?.label||''}`,label:i=>{const x=d[i.dataIndex];return [`Classificação: ${x.cat}`,`Quebras: ${num(x.v)}`,`Participação nas quebras: ${fmtDecimalPct(div(x.v,totalQB))}`,`Rotas relacionadas: ${num(x.rt)}`,`Indicador QB/RT: ${fmtDecimalPct(div(x.v,x.rt))}`]},afterBody:i=>{const x=d[i[0].dataIndex],descs=[...x.descs].sort((a,b)=>b[1]-a[1]);return['','DESCRIÇÃO COMPLETA:',...descs.slice(0,8).map(([t,v])=>`${t}: ${num(v)} quebra(s)`)]}}}},scales:{...baseOpts.scales,x:{ticks:{callback:fmtDecimalPct},suggestedMax:Math.max(.3,...d.map(x=>div(x.v,totalQB)))*1.15}}},plugins:[ChartDataLabels]});
 const cats=[...new Set(d.map(x=>x.cat))].map(cat=>({cat,v:d.filter(x=>x.cat===cat).reduce((a,x)=>a+x.v,0)})).sort((a,b)=>b.v-a.v);table($('paretoTable'),['Item','Volume','Indicador'],cats.map(x=>`<tr><td><span class="code-dot" style="background:${colors[x.cat]||'#A7A8AA'}"></span>${esc(x.cat)}</td><td>${num(x.v)}</td><td>${fmtDecimalPct(div(x.v,totalRT))}</td></tr>`));
}

function renderQChart(){const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad);chart('chartQ',{data:{labels,datasets:[{type:'bar',order:3,label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',order:1,label:'ADE Checklist',data:ad,borderColor:'#0097A9',borderWidth:3,pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointRadius:4,tension:.25,datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9',font:{weight:'700'}}},{type:'line',order:2,label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,datalabels:{display:false}}]},options:{...baseOpts,scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:pct},suggestedMax:Math.max(.3,...q,...ad)*1.15}}},plugins:[ChartDataLabels]})}

function heatScale(v,max){if(!max)return'#eef2f3';const r=v/max;if(r<=.33)return'#CCEBD9';if(r<=.66)return'#FFE29A';return'#EF8B82'}
function renderComparisons(){
 const card=document.querySelector('.compare-area'),key=$('cmpHier')?.value||state.hierQ,rows=Array.isArray(state.fq)?state.fq:[],top=+($('cmpTop')?.value||10);if(!card)return;
 const groups=grouped(rows,key,aggQ).filter(x=>x.a.rt).sort((a,b)=>b.a.qb-a.a.qb).slice(0,top);
 const reasonTotals=new Map();rows.filter(r=>+r.QB>0).forEach(r=>{const re=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3);reasonTotals.set(re,(reasonTotals.get(re)||0)+(+r.QB||0))});
 const reasons=[...reasonTotals].sort((a,b)=>b[1]-a[1]).slice(0,top).map(x=>x[0]),cells=[];
 for(const g of groups)for(const re of reasons){const rr=rows.filter(r=>(r[key]||'Não informado')===g.k&&String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3)===re),a=aggQ(rr);cells.push({g:g.k,re,v:div(a.qb,g.a.rt),qb:a.qb,rt:g.a.rt})}
 const maxInd=Math.max(0,...cells.map(c=>c.v)),maxVol=Math.max(0,...cells.map(c=>c.qb)),map=new Map(cells.map(c=>[c.g+'|'+c.re,c]));
 const html=`<div class="heatmap-wrap"><table class="heatmap"><thead><tr><th class="row-head">${esc(aliases[key]||key)}</th>${reasons.map(r=>`<th>${esc(r)}</th>`).join('')}</tr></thead><tbody>${groups.map(g=>`<tr><td class="row-head">${esc(g.k)}</td>${reasons.map(re=>{const c=map.get(g.k+'|'+re)||{v:0,qb:0,rt:g.a.rt};return `<td class="${c.qb===maxVol&&maxVol>0?'max-volume':''}" style="background:${heatScale(c.v,maxInd)}" title="${esc(g.k)} | Motivo ${esc(re)} | Quebras: ${num(c.qb)} | RT do item: ${num(c.rt)} | Indicador: ${pct(c.v)}">${pct(c.v)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;
 let host=$('heatmapHost');if(!host){host=document.createElement('div');host.id='heatmapHost';card.appendChild(host)}host.innerHTML=html;card.querySelectorAll('.chart-grid,.chart').forEach(x=>x.style.display='none');card.querySelector('h2').textContent='🔥 Heatmap • % Quebra por Código de Reagendamento';
 const tools=card.querySelector('.compare-filters');if(tools){const monthLabel=$('cmpMonths')?.closest('label');if(monthLabel)monthLabel.remove()}
}

function modalKpi(name,rate,volume,meta,lower=false){return kpiCard(name,pct(rate),rate,meta,lower,`<span class="kpi-volume">${num(volume)}</span><span class="kpi-rate">volume</span>`)}
function showDetail(rows,key,item,type){
 const source=Array.isArray(rows)?rows:[],rr=source.filter(x=>(x[key]||'Não informado')===item),isN=type==='n',isA=type==='a',a=isN?aggN(rr):aggQ(rr);$('modalTitle').textContent=`${aliases[key]||key}: ${item}`;
 if(isA)$('modalKpis').innerHTML=kpiCard('Registradas',num(a.reg),null,0,false,'Volume registrado')+modalKpi('Tratadas',a.it,a.trat,metas.aat)+modalKpi('Revertidas',a.ir,a.rev,metas.arev)+modalKpi('% Cadastro',a.ia,a.regAde,metas.aader)+kpiCard('Volume não tratadas',num(a.ntrat),null,0,false,'Backlog');
 else if(isN)$('modalKpis').innerHTML=modalKpi('% Venda Bruta',a.gross,a.vb,metas.gross)+modalKpi('% Venda Líquida',a.net,a.vl,metas.net)+modalKpi('% Desistência',a.ides,a.des,metas.des,true)+modalKpi('% Instalações 3D',a.i3,a.ins3,metas.ins3)+kpiCard('Instalações',num(a.ins),null,0,false,'Volume total');
 else $('modalKpis').innerHTML=kpiCard('Rota',num(a.rt),null,0)+kpiCard('Quebra',num(a.qb),a.iq,metas.qb,true)+kpiCard('% Quebra',pct(a.iq),a.iq,metas.qb,true)+kpiCard('ADE Checklist',pct(a.iad),a.iad,metas.ade);
 const dateKey=isN?'DT':'DT_AGENDA',ag=isN?aggN:aggQ,g=group(rr,dateKey,'day',ag);if(state.charts.modalChart)state.charts.modalChart.destroy();let datasets,scales;
 if(isN){const vals=g.map(x=>metricC(x[1],$('metricC')?.value||'gross')),maxV=Math.max(0,...vals.map(x=>x[0]));datasets=[{type:'bar',order:3,label:'Volume',data:vals.map(x=>x[0]),backgroundColor:vals.map(x=>x[0]===maxV&&maxV>0?'#159957':'#A7A8AA'),yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',formatter:num,color:'#fff',font:{weight:'700'}}},{type:'line',order:1,label:'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',borderWidth:3,pointRadius:4,yAxisID:'y',datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9',font:{weight:'700'}}},{type:'line',order:2,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}];scales={x:baseOpts.scales.x,y:{ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}}
 else if(isA){datasets=[{type:'bar',order:3,label:'Registradas',data:g.map(x=>x[1].reg),backgroundColor:'#A7A8AA',yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',formatter:num,color:'#fff'}},{type:'line',order:1,label:'Tratadas',data:g.map(x=>x[1].it),borderColor:'#0097A9',borderWidth:3,pointRadius:4,yAxisID:'y',datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9'}},{type:'line',order:1,label:'Revertidas',data:g.map(x=>x[1].ir),borderColor:'#DA291C',borderWidth:3,pointRadius:4,yAxisID:'y',datalabels:{display:true,align:'bottom',formatter:pct,color:'#DA291C'}}];scales={x:baseOpts.scales.x,y:{ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}}
 else{datasets=[{type:'bar',order:3,label:'% Quebra',data:g.map(x=>x[1].iq),backgroundColor:g.map(x=>x[1].iq<=metas.qb?'#159957':'#d7352a'),datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',order:1,label:'ADE Checklist',data:g.map(x=>x[1].iad),borderColor:'#0097A9',borderWidth:3,pointRadius:4,datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9'}}];scales={...baseOpts.scales,y:{ticks:{callback:pct}}}}
 state.charts.modalChart=new Chart($('modalChart'),{data:{labels:g.map(x=>x[0]),datasets},options:{...baseOpts,scales},plugins:[ChartDataLabels]});$('detailModal').classList.add('open');document.body.style.overflow='hidden';
}

function renderC(){const r=nRows(),a=aggN(r);$('kpiC').innerHTML=modalKpi('% Venda Bruta',a.gross,a.vb,metas.gross)+modalKpi('% Venda Líquida',a.net,a.vl,metas.net)+modalKpi('% Desistência',a.ides,a.des,metas.des,true)+modalKpi('% Instalações 3D',a.i3,a.ins3,metas.ins3)+kpiCard('Instalações',num(a.ins),null,0,false,'Volume total');renderCChart();renderTableC();const bad=grouped(r,'NM_EQUIPE_VENDA',aggN).filter(x=>x.a.vb).sort((x,y)=>x.a.gross-y.a.gross)[0];$('insightsC').innerHTML=insight(`<b>Conversão bruta</b><br>${pct(a.gross)} com ${num(a.ins)} instalações para ${num(a.vb)} vendas.`,a.gross>=metas.gross?'':'danger')+insight(`<b>Desistência</b><br>${pct(a.ides)} ou ${num(a.des)} vendas.`,a.ides<=metas.des?'':'warn')+insight(`<b>Parceira com menor conversão</b><br>${esc(bad?.k||'Sem dados')} em ${pct(bad?.a.gross||0)}.`,'warn')}
function renderCChart(){const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des',maxV=Math.max(0,...vals.map(x=>x[0]));chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[{type:'bar',order:3,label:'Volume',data:vals.map(x=>x[0]),backgroundColor:vals.map(x=>x[0]===maxV&&maxV>0?'#159957':'#A7A8AA'),borderRadius:5,yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',formatter:num,color:'#fff',font:{weight:'700'}}},{type:'line',order:1,label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',borderWidth:3,pointRadius:4,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y',datalabels:{display:true,anchor:'end',align:'top',formatter:pct,color:'#0097A9',font:{weight:'700'}}},{type:'line',order:2,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}]},options:{...baseOpts,scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[ChartDataLabels]})}

const setupConsolidatedBase=setup;setup=function(){setupConsolidatedBase();const c=$('conversao'),lb=$('lineBusiness'),anchor=$('kpiC');if(c&&lb&&anchor&&!$('conversionFilter')){const wrap=document.createElement('div');wrap.id='conversionFilter';wrap.className='conversion-filter';const label=document.createElement('label');label.htmlFor='lineBusiness';label.textContent='Linha de negócio';wrap.append(label,lb);lb.style.display='';c.insertBefore(wrap,anchor)}const month=$('cmpMonths')?.closest('label');if(month)month.remove();const close=$('closeStatus'),status=$('loadStatus');if(close&&status)close.onclick=()=>status.style.display='none'}


// ===== Correções persistentes finais =====
function setLoadStatus(html,isHtml=true){
 const el=$('loadStatus');if(!el)return;
 if(isHtml)el.innerHTML=html;else el.textContent=html;
 let close=el.querySelector('.status-close');if(!close){close=document.createElement('button');close.type='button';close.className='status-close';close.title='Fechar status';close.setAttribute('aria-label','Fechar status');close.textContent='×';el.appendChild(close)}
 close.onclick=()=>{el.style.display='none'};el.style.display='block';
}
async function load(){try{setLoadStatus('Carregando metas, cadastro geográfico e bases operacionais...',false);const [_,g,q,n]=await Promise.all([loadMetas(),loadOne('ibge'),(document.body.dataset.page==='conversao'||document.body.dataset.page==='glossario'?Promise.resolve([]):loadOne('quebra')),(document.body.dataset.page==='conversao'?loadOne('nd'):Promise.resolve([]))]);state.geo=new Map(g.map(x=>[String(x.COD_IBGE),x]));q.sort((a,b)=>String(a.DT_AGENDA||'').localeCompare(String(b.DT_AGENDA||'')));n.sort((a,b)=>String(a.DT||'').localeCompare(String(b.DT||'')));state.q=geoJoin(q,'CD_IBGE');state.n=geoJoin(n,'COD_IBGE');setup();apply();installFinalUI();setLoadStatus(`✓ ${num(q.length)} registros de quebra e ${num(n.length)} registros de conversão. Atualizado até ${latestDate()}. <span class="meta-source">Metas: ${esc(metaSource)}</span>`)}catch(e){setLoadStatus(`<b>Falha no carregamento:</b> ${esc(e.message)}${e.stack?`<br><small>${esc(e.stack.split('\\n').slice(0,2).join(' | '))}</small>`:''}. Publique este HTML junto de quebra.json(.gz), nd.json(.gz), ibge.json(.gz) e metas.json em um servidor HTTP/GitHub Pages.`)}}

function renderPareto(){
 const key=$('paretoType')?.value||'NM_QUEBRA_RESPONSAVEL',rows=Array.isArray(state.fq)?state.fq:[],totalQB=aggQ(rows).qb,totalRT=aggQ(rows).rt,m=new Map();
 rows.filter(r=>+r.QB>0).forEach(r=>{const full=String(r.NM_MOTIVO_REAGENDA||'Não informada'),code=full.slice(0,3),cat=r[key]||'Não informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0,rt:0,descs:new Map(),raw:[]});const o=m.get(k);o.v+=+r.QB||0;o.rt+=+r.RT||0;o.descs.set(full,(o.descs.get(full)||0)+(+r.QB||0));o.raw.push(r)});
 const d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12),colors={'Quebra Comercial':'#DA291C','Quebra Técnica':'#0097A9','Outros Motivos':'#F5842B','Quebra Cliente':'#7b61a8','Quebra por Endereço':'#6f8f3d','OS Atrasada':'#7d858c','Não informado':'#A7A8AA'};
 chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'Participação',data:d.map(x=>div(x.v,totalQB)),backgroundColor:d.map(x=>colors[x.cat]||'#A7A8AA'),borderRadius:5,datalabels:{display:true,formatter:fmtDecimalPct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',layout:{padding:{right:45}},plugins:{...baseOpts.plugins,tooltip:{callbacks:{title:i=>`Código: ${i[0]?.label||''}`,label:i=>{const x=d[i.dataIndex];return [`Classificação: ${x.cat}`,`Quebras: ${num(x.v)}`,`Participação nas quebras: ${fmtDecimalPct(div(x.v,totalQB))}`,`Rotas relacionadas: ${num(x.rt)}`,`Indicador QB/RT: ${fmtDecimalPct(div(x.v,x.rt))}`]},afterBody:i=>{const x=d[i[0].dataIndex],descs=[...x.descs].sort((a,b)=>b[1]-a[1]),channels=grouped(x.raw,'NM_CANAL_VENDA_GRUPO',aggQ).sort((a,b)=>b.a.qb-a.a.qb);return['','DESCRIÇÃO COMPLETA:',...descs.slice(0,8).map(([t,v])=>`${t}: ${num(v)} quebra(s)`),'','CANAIS OFENSORES:',...channels.slice(0,7).map(c=>`${c.k}: ${num(c.a.qb)} quebra(s) • ${fmtDecimalPct(div(c.a.qb,x.v))}`)]}}}},scales:{...baseOpts.scales,x:{ticks:{callback:fmtDecimalPct},suggestedMax:Math.max(.3,...d.map(x=>div(x.v,totalQB)))*1.15}}},plugins:[ChartDataLabels]});
 const cats=[...new Set(d.map(x=>x.cat))].map(cat=>({cat,v:d.filter(x=>x.cat===cat).reduce((a,x)=>a+x.v,0)})).sort((a,b)=>b.v-a.v);table($('paretoTable'),['Item','Volume','Indicador'],cats.map(x=>`<tr><td><span class="code-dot" style="background:${colors[x.cat]||'#A7A8AA'}"></span>${esc(x.cat)}</td><td>${num(x.v)}</td><td>${fmtDecimalPct(div(x.v,totalRT))}</td></tr>`));
}

function renderQChart(){const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad);chart('chartQ',{data:{labels,datasets:[{type:'bar',order:99,label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e'}},{type:'line',order:0,label:'ADE Checklist',data:ad,borderColor:'#0097A9',borderWidth:4,pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointRadius:5,tension:.25,datalabels:{display:true,align:'top',formatter:pct,color:'#0097A9',font:{weight:'700'}}},{type:'line',order:1,label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderWidth:2,borderDash:[5,5],pointRadius:0,datalabels:{display:false}}]},options:{...baseOpts,scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:pct},suggestedMax:Math.max(.3,...q,...ad)*1.15}}},plugins:[ChartDataLabels]})}

function renderComparisons(){
 const card=document.querySelector('.compare-area'),key=$('cmpHier')?.value||state.hierQ,rows=Array.isArray(state.fq)?state.fq:[],top=+($('cmpTop')?.value||10);if(!card)return;
 const groups=grouped(rows,key,aggQ).filter(x=>x.a.rt).sort((a,b)=>b.a.qb-a.a.qb).slice(0,top),reasonTotals=new Map();rows.filter(r=>+r.QB>0).forEach(r=>{const re=String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3);reasonTotals.set(re,(reasonTotals.get(re)||0)+(+r.QB||0))});const reasons=[...reasonTotals].sort((a,b)=>b[1]-a[1]).slice(0,top).map(x=>x[0]),cells=[];
 for(const g of groups)for(const re of reasons){const rr=rows.filter(r=>(r[key]||'Não informado')===g.k&&String(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3)===re),a=aggQ(rr);cells.push({g:g.k,re,v:div(a.qb,g.a.rt),qb:a.qb,rt:g.a.rt})}
 const maxInd=Math.max(0,...cells.map(c=>c.v)),map=new Map(cells.map(c=>[c.g+'|'+c.re,c])),rowMax=new Map(groups.map(g=>[g.k,Math.max(0,...cells.filter(c=>c.g===g.k).map(c=>c.qb))]));
 const html=`<div class="heatmap-wrap"><table class="heatmap"><thead><tr><th class="row-head">${esc(aliases[key]||key)}</th>${reasons.map(r=>`<th>${esc(r)}</th>`).join('')}</tr></thead><tbody>${groups.map(g=>`<tr><td class="row-head">${esc(g.k)}</td>${reasons.map(re=>{const c=map.get(g.k+'|'+re)||{v:0,qb:0,rt:g.a.rt},isMax=c.qb>0&&c.qb===rowMax.get(g.k);return `<td class="${isMax?'row-max-volume':''}" style="background:${heatScale(c.v,maxInd)}" title="${esc(g.k)} | Motivo ${esc(re)} | Quebras: ${num(c.qb)} | RT do item: ${num(c.rt)} | Indicador: ${pct(c.v)}">${pct(c.v)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;
 let host=$('heatmapHost');if(!host){host=document.createElement('div');host.id='heatmapHost';card.appendChild(host)}host.innerHTML=html;card.querySelectorAll('.chart-grid,.chart').forEach(x=>x.style.display='none');const title=card.querySelector('h2');if(title)title.textContent='🔥 Heatmap • % Quebra por Código de Reagendamento';const monthLabel=$('cmpMonths')?.closest('label');if(monthLabel)monthLabel.remove();
}

function selectedLineBusinesses(){const el=$('lineBusiness');if(!el)return[];return el.multiple?[...el.selectedOptions].map(o=>o.value).filter(Boolean):(el.value?[el.value]:[])}
function nRows(){const lbs=selectedLineBusinesses();return lbs.length?state.fn.filter(x=>lbs.includes(String(x.NM_LINHA_NEGOCIO))):state.fn}

function renderCChart(){const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des',maxV=Math.max(0,...vals.map(x=>x[0]));chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[{type:'bar',order:99,label:'Volume',data:vals.map(x=>x[0]),backgroundColor:vals.map(x=>x[0]===maxV&&maxV>0?'#159957':'#A7A8AA'),borderRadius:5,yAxisID:'yr',datalabels:{display:true,anchor:'start',align:'end',formatter:num,color:'#fff',font:{weight:'700'}}},{type:'line',order:0,label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',borderWidth:4,pointRadius:5,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y',datalabels:{display:true,anchor:'end',align:'top',formatter:pct,color:'#0097A9',font:{weight:'700'}}},{type:'line',order:1,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderWidth:2,borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}]},options:{...baseOpts,scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[ChartDataLabels]})}

const setupPersistentBase=setup;setup=function(){
 setupPersistentBase();
 const aside=document.querySelector('#dashboard>aside'),lb=$('lineBusiness');
 if(aside&&lb&&!$('sidebarLineBusiness')){
   const box=document.createElement('div');box.className='filter';box.id='sidebarLineBusiness';box.innerHTML='<label>LINHA NEGÓCIO <span title="Filtro exclusivo da aba Conversão">ⓘ</span></label>';
   lb.multiple=true;lb.size=5;lb.style.display='';box.appendChild(lb);aside.appendChild(box);
   [...lb.options].forEach(o=>{o.selected=o.value&&String(o.value).toUpperCase()!=='BSOD'});
   lb.onchange=()=>renderC();
   makeMultiSelectors();
 }
 const oldWrap=$('conversionFilter');if(oldWrap)oldWrap.remove();
 setLoadStatus($('loadStatus')?.innerHTML||'Dashboard carregado');
}


// ===== Patch executivo definitivo: camadas Chart.js e filtro Linha Negócio =====
const foregroundLinePlugin={
 id:'foregroundLinePlugin',
 afterDatasetsDraw(chart){
  const {ctx,chartArea}=chart;
  chart.data.datasets.forEach((ds,i)=>{
   if(ds.type!=='line')return;
   const meta=chart.getDatasetMeta(i);if(meta.hidden||!meta.dataset)return;
   ctx.save();meta.dataset.draw(ctx,chartArea);meta.data.forEach(pt=>pt.draw(ctx,chartArea));ctx.restore();
  });
 }
};

renderQChart=function(){
 const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad);
 chart('chartQ',{data:{labels,datasets:[
  {type:'bar',order:10,label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e',font:{weight:'700'}}},
  {type:'line',order:0,label:'ADE Checklist',data:ad,borderColor:'#0097A9',borderWidth:4,pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointBorderColor:'#fff',pointBorderWidth:2,pointRadius:5,tension:.25,datalabels:{display:true,anchor:'end',align:'top',offset:6,formatter:pct,color:'#0097A9',font:{weight:'800'}}},
  {type:'line',order:1,label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderWidth:2,borderDash:[5,5],pointRadius:0,datalabels:{display:false}}
 ]},options:{...baseOpts,scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:pct},suggestedMax:Math.max(.3,...q,...ad)*1.20}}},plugins:[foregroundLinePlugin,ChartDataLabels]});
};

renderCChart=function(){
 const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des',volumes=vals.map(x=>Number(x[0])||0),maxV=Math.max(0,...volumes);
 chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[
  {type:'bar',order:10,label:'Volume',data:volumes,backgroundColor:volumes.map(v=>v===maxV&&maxV>0?'#159957':'#A7A8AA'),borderColor:volumes.map(v=>v===maxV&&maxV>0?'#0d6f3f':'#8d8f91'),borderWidth:1,borderRadius:5,yAxisID:'yr',datalabels:{display:c=>Number(c.dataset.data[c.dataIndex])>0,anchor:'start',align:'top',offset:4,clamp:true,formatter:num,color:'#fff',font:{weight:'800'}}},
  {type:'line',order:0,label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#0097A9',borderWidth:4,pointRadius:5,pointBorderColor:'#fff',pointBorderWidth:2,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y',datalabels:{display:true,anchor:'end',align:'top',offset:7,formatter:pct,color:'#0097A9',font:{weight:'800'}}},
  {type:'line',order:1,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderWidth:2,borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}
 ]},options:{...baseOpts,scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:pct},suggestedMax:Math.max(.1,...vals.map(x=>x[1]))*1.18},yr:{position:'right',beginAtZero:true,grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[foregroundLinePlugin,ChartDataLabels]});
};

function forceSidebarLineBusiness(resetSelection=false){
 const aside=document.querySelector('#dashboard > aside'),lb=$('lineBusiness');if(!aside||!lb)return;
 let box=$('sidebarLineBusiness');
 if(!box){box=document.createElement('div');box.className='filter';box.id='sidebarLineBusiness';box.innerHTML='<label>LINHA NEGÓCIO <span title="Filtro exclusivo da aba Conversão">ⓘ</span></label>';aside.appendChild(box)}
 const oldMulti=lb.nextElementSibling?.classList?.contains('multi-box')?lb.nextElementSibling:null;if(oldMulti)oldMulti.remove();
 if(lb.parentElement!==box)box.appendChild(lb);
 lb.dataset.enhanced='';lb.classList.remove('native-multi');lb.multiple=true;lb.size=5;lb.style.display='';
 if(resetSelection){[...lb.options].forEach(o=>{o.selected=Boolean(o.value)&&String(o.value).trim().toUpperCase()!=='BSOD'})}
 lb.onchange=()=>renderC();makeMultiSelectors();
 const btn=lb.nextElementSibling?.querySelector?.('.multi-button');if(btn)btn.textContent=`${[...lb.selectedOptions].length} selecionados`;
 const oldKpi=$('kpiLineBusiness');if(oldKpi)oldKpi.remove();const oldWrap=$('conversionFilter');if(oldWrap)oldWrap.remove();
}
const definitiveSetupBase=setup;
setup=function(){definitiveSetupBase();forceSidebarLineBusiness(true)};
const definitiveRenderCBase=renderC;
renderC=function(){definitiveRenderCBase();forceSidebarLineBusiness(false)};


// ===== Tooltip temporal definitivo e linha preta =====
function granularityName(g){return g==='week'?'SEMANA':g==='month'?'MÊS':'DIA'}
function periodRows(rows,dateKey,label,gran){return rows.filter(r=>r[dateKey]&&period(r[dateKey],gran)===label)}
function qTooltipConfig(g,labels){return{backgroundColor:'#202124',titleColor:'#fff',bodyColor:'#fff',padding:11,displayColors:false,callbacks:{title:i=>`${granularityName(state.gran.q)}: ${i[0]?.label||''}`,label:()=>null,afterBody:i=>{const ix=i[0]?.dataIndex??0,a=g[ix]?.[1]||aggQ([]),prev=ix>0?g[ix-1][1]:null,rr=periodRows(state.fq,'DT_AGENDA',labels[ix],state.gran.q),channels=grouped(rr,'NM_CANAL_VENDA_GRUPO',aggQ).filter(x=>x.a.qb>0).sort((x,y)=>y.a.qb-x.a.qb),lines=[`Rota: ${num(a.rt)}`,`Quebra: ${num(a.qb)}`,`% Quebra: ${pct(a.iq)}`,`% ADE Checklist: ${pct(a.iad)}`,`Comparação % Quebra: ${formatPP(prev?a.iq-prev.iq:null)}`,`Comparação % ADE: ${formatPP(prev?a.iad-prev.iad:null)}`,'','Canais ofensores:'];channels.slice(0,8).forEach(x=>lines.push(`${x.k}: ${num(x.a.qb)} quebras • ${pct(x.a.iq)} quebra • ${pct(x.a.iad)} ADE`));return lines}}}}
renderQChart=function(){const g=group(state.fq,'DT_AGENDA',state.gran.q,aggQ),labels=g.map(x=>x[0]),q=g.map(x=>x[1].iq),ad=g.map(x=>x[1].iad);chart('chartQ',{data:{labels,datasets:[{type:'bar',order:10,label:'% Quebra',data:q,backgroundColor:q.map(v=>v<=metas.qb?'#159957':'#d7352a'),borderRadius:5,datalabels:{display:true,anchor:'end',align:'end',formatter:pct,color:'#67727e',font:{weight:'700'}}},{type:'line',order:0,label:'ADE Checklist',data:ad,borderColor:'#111111',borderWidth:2,pointBackgroundColor:ad.map(v=>v>=metas.ade?'#159957':'#d7352a'),pointBorderColor:'#fff',pointBorderWidth:2,pointRadius:4,tension:.25,datalabels:{display:false,anchor:'end',align:'top',offset:5,formatter:pct,color:'#111111',font:{weight:'800'}}},{type:'line',order:1,label:'Meta Quebra',data:labels.map(()=>metas.qb),borderColor:'#F5842B',borderWidth:2,borderDash:[5,5],pointRadius:0,datalabels:{display:false}}]},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:qTooltipConfig(g,labels)},scales:{...baseOpts.scales,y:{...baseOpts.scales.y,ticks:{callback:pct},suggestedMax:Math.max(.3,...q,...ad)*1.2}}},plugins:[foregroundLinePlugin,ChartDataLabels]})}

function cTooltipConfig(g,vals,m){return{backgroundColor:'#202124',titleColor:'#fff',bodyColor:'#fff',padding:11,displayColors:false,callbacks:{title:i=>`${granularityName(state.gran.c)}: ${i[0]?.label||''}`,label:()=>null,afterBody:i=>{const ix=i[0]?.dataIndex??0,a=g[ix]?.[1]||aggN([]),z=vals[ix]||metricC(a,m),prev=ix>0?vals[ix-1]:null;const names={gross:'Venda Bruta',net:'Venda Líquida',des:'Desistência',ins3:'Instalação 3 Dias'};return [`Indicador selecionado: ${names[m]||z[3]}`,`Indicador: ${pct(z[1])}`,`Meta: ${pct(z[2])}`,`Volume da série: ${num(z[0])}`,`Comparação anterior: ${formatPP(prev?z[1]-prev[1]:null)}`,`Venda Bruta: ${num(a.vb)}`,`Venda Líquida: ${num(a.vl)}`,`Desistência: ${num(a.des)}`,`Instalações: ${num(a.ins)}`,`Instalações 3D: ${num(a.ins3)}`]}}}}
renderCChart=function(){const m=$('metricC').value,g=group(nRows(),'DT',state.gran.c,aggN),vals=g.map(x=>metricC(x[1],m)),lower=m==='des',volumes=vals.map(x=>Number(x[0])||0),maxV=Math.max(0,...volumes);chart('chartC',{data:{labels:g.map(x=>x[0]),datasets:[{type:'bar',order:10,label:'Volume',data:volumes,backgroundColor:volumes.map(v=>v===maxV&&maxV>0?'#159957':'#A7A8AA'),borderRadius:5,yAxisID:'yr',datalabels:{display:c=>+c.dataset.data[c.dataIndex]>0,anchor:'start',align:'top',offset:4,clamp:true,formatter:num,color:'#fff',font:{weight:'800'}}},{type:'line',order:0,label:vals[0]?.[3]||'Indicador',data:vals.map(x=>x[1]),borderColor:'#111111',borderWidth:2,pointRadius:4,pointBorderColor:'#fff',pointBorderWidth:2,pointBackgroundColor:vals.map(x=>(lower?x[1]<=x[2]:x[1]>=x[2])?'#159957':'#d7352a'),yAxisID:'y',datalabels:{display:true,anchor:'end',align:'top',offset:7,formatter:pct,color:'#111111',font:{weight:'800'}}},{type:'line',order:1,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderWidth:2,borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}]},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip:cTooltipConfig(g,vals,m)},scales:{x:baseOpts.scales.x,y:{position:'left',ticks:{callback:pct},suggestedMax:Math.max(.1,...vals.map(x=>x[1]))*1.18},yr:{position:'right',beginAtZero:true,grid:{drawOnChartArea:false},ticks:{callback:num}}}},plugins:[foregroundLinePlugin,ChartDataLabels]})}


// ===== Filtro lateral definitivo de Linha Negócio =====
function selectedSidebarLines(){
 const el=document.getElementById('lineBusinessSide');
 return el?[...el.selectedOptions].map(o=>String(o.value)):[];
}
function nRows(){
 const values=selectedSidebarLines();
 return values.length?state.fn.filter(r=>values.includes(String(r.NM_LINHA_NEGOCIO))):state.fn;
}
function initializeSidebarLineBusiness(){
 const side=document.getElementById('lineBusinessSide');
 if(!side)return;
 // Rebuild options from nd.json while preserving the requested initial state.
 const values=[...new Set(state.n.map(r=>r.NM_LINHA_NEGOCIO).filter(v=>v!==null&&v!==undefined&&String(v).trim()!==''))]
   .map(String).sort((a,b)=>a.localeCompare(b,'pt-BR'));
 side.innerHTML=values.map(v=>`<option value="${esc(v)}" ${v.trim().toUpperCase()==='BSOD'?'':'selected'}>${esc(v)}</option>`).join('');
 side.multiple=true;
 side.onchange=()=>renderC();
 // Remove obsolete copies so only the lateral filter remains visible.
 const original=document.getElementById('lineBusiness');
 if(original)original.style.display='none';
 document.querySelectorAll('#conversionFilter,#kpiLineBusiness,#sidebarLineBusiness').forEach(el=>el.remove());
 // Enhance the newly populated select once.
 side.dataset.enhanced='';
 side.classList.remove('native-multi');
 const adjacent=side.nextElementSibling;
 if(adjacent?.classList?.contains('multi-box'))adjacent.remove();
 makeMultiSelectors();
}
const setupLineBusinessBase=setup;
setup=function(){setupLineBusinessBase();initializeSidebarLineBusiness()};


// ===== Implementação estável solicitada em 09/11/2026 =====
// Aplicada sobre o index anterior para preservar gráficos e drill-downs.
const DEFAULT_CHANNEL_HIERARCHY='NM_CANAL_VENDA_GRUPO';

function setDefaultChannelHierarchies(){
  state.hierQ=DEFAULT_CHANNEL_HIERARCHY;
  state.hierA=DEFAULT_CHANNEL_HIERARCHY;
  state.hierC=DEFAULT_CHANNEL_HIERARCHY;
  ['hierQ','hierA','hierC'].forEach(id=>{
    const el=$(id);
    if(el && [...el.options].some(o=>o.value===DEFAULT_CHANNEL_HIERARCHY)) el.value=DEFAULT_CHANNEL_HIERARCHY;
  });
  const cmp=$('cmpHier');
  if(cmp && [...cmp.options].some(o=>o.value===DEFAULT_CHANNEL_HIERARCHY)) cmp.value=DEFAULT_CHANNEL_HIERARCHY;
}

// DIST Quebra = SUM(QB) do item / SUM(RT) do recorte.
renderTableQ=function(){
  let data=grouped(state.fq,state.hierQ,aggQ);
  const search=$('searchQ').value.toLowerCase();
  const rtRecorte=aggQ(state.fq).rt;
  if(search)data=data.filter(x=>String(x.k).toLowerCase().includes(search));
  data.sort((x,y)=>y.a.iq-x.a.iq);
  table($('tableQ'),['Hierarquia','Rota','Quebras','Hora Reagendamento','Recuperação','IND Quebra','DIST Quebra','ADE Checklist'],data.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.rt)}</td><td>${num(x.a.qb)}</td><td>${pct(div(x.a.qb,rtRecorte))}</td><td>${num(Math.max(0,Math.ceil(x.a.qb-metas.qb*x.a.rt)))}</td><td><span class="pill ${x.a.iq<=metas.qb?'good':'bad'}">${pct(x.a.iq)}</span></td><td>${pct(div(x.a.qb,rtRecorte))}</td><td><span class="pill ${x.a.iad>=metas.ade?'good':'bad'}">${pct(x.a.iad)}</span></td></tr>`));
};

function selectedMonthDates(){
  const months=selected($('fMonth'));
  const dates=state.allDates||[...new Set([...state.q.map(x=>x.DT_AGENDA),...state.n.map(x=>x.DT)].filter(Boolean))].sort();
  return months.length?dates.filter(d=>months.includes(d.replaceAll('-','').slice(0,6))):dates;
}
function limitDateFiltersToMonths(reset=true){
  const dates=selectedMonthDates();
  if(!dates.length)return;
  const start=$('fStart'),end=$('fEnd'),rStart=$('rStart'),rEnd=$('rEnd'),fill=$('dateRangeFill'),label=$('rangeLabel');
  start.min=end.min=dates[0];start.max=end.max=dates.at(-1);
  if(reset || start.value<dates[0] || start.value>dates.at(-1))start.value=dates[0];
  if(reset || end.value<dates[0] || end.value>dates.at(-1))end.value=dates.at(-1);
  if(rStart&&rEnd){
    rStart.min=rEnd.min=0;rStart.max=rEnd.max=Math.max(0,dates.length-1);
    if(reset){rStart.value=0;rEnd.value=Math.max(0,dates.length-1)}
    const syncRange=e=>{
      let a=+rStart.value,b=+rEnd.value;
      if(a>b){if(e?.target===rStart)rStart.value=b;else rEnd.value=a}
      a=+rStart.value;b=+rEnd.value;
      start.value=dates[a]||dates[0];end.value=dates[b]||dates.at(-1);
      const max=Math.max(1,dates.length-1);
      if(fill){fill.style.left=(a/max*100)+'%';fill.style.width=((b-a)/max*100)+'%'}
      if(label)label.textContent=`${start.value.split('-').reverse().join('/')} — ${end.value.split('-').reverse().join('/')}`;
      apply();
    };
    rStart.oninput=syncRange;rEnd.oninput=syncRange;
    const max=Math.max(1,dates.length-1),a=+rStart.value,b=+rEnd.value;
    if(fill){fill.style.left=(a/max*100)+'%';fill.style.width=((b-a)/max*100)+'%'}
  }
  if(label)label.textContent=`${start.value.split('-').reverse().join('/')} — ${end.value.split('-').reverse().join('/')}`;
}

function detailQTooltip(groups,labels,rows){return{backgroundColor:'#202124',titleColor:'#fff',bodyColor:'#fff',padding:11,displayColors:false,callbacks:{title:i=>`${granularityName(state.gran.q)}: ${i[0]?.label||''}`,label:()=>null,afterBody:i=>{const ix=i[0]?.dataIndex??0,a=groups[ix]?.[1]||aggQ([]),prev=ix?groups[ix-1][1]:null,periodData=periodRows(rows,'DT_AGENDA',labels[ix],state.gran.q),channels=grouped(periodData,'NM_CANAL_VENDA_GRUPO',aggQ).filter(x=>x.a.qb>0).sort((x,y)=>y.a.qb-x.a.qb),out=[`Rota: ${num(a.rt)}`,`Quebra: ${num(a.qb)}`,`% Quebra: ${pct(a.iq)}`,`% ADE Checklist: ${pct(a.iad)}`,`Comparação % Quebra: ${formatPP(prev?a.iq-prev.iq:null)}`,`Comparação % ADE: ${formatPP(prev?a.iad-prev.iad:null)}`,'','Canais ofensores:'];channels.slice(0,8).forEach(x=>out.push(`${x.k}: ${num(x.a.qb)} quebras • ${pct(x.a.iq)} quebra • ${pct(x.a.iad)} ADE`));return out}}}};

// Mantém o subHTML funcional nas três tabelas e padroniza tooltips dos gráficos internos.
const stableShowDetailBase=showDetail;
showDetail=function(rows,key,item,type){
  stableShowDetailBase(rows,key,item,type);
  const modalChart=state.charts.modalChart;
  if(!modalChart)return;
  const source=Array.isArray(rows)?rows:[];
  const detailRows=source.filter(x=>(x[key]||'Não informado')===item);
  modalChart.options.plugins=modalChart.options.plugins||{};
  if(type==='q'){
    const groups=group(detailRows,'DT_AGENDA',state.gran.q,aggQ),labels=groups.map(x=>x[0]);
    modalChart.options.plugins.tooltip=detailQTooltip(groups,labels,detailRows);
  }else if(type==='n'){
    const metric=$('metricC').value,groups=group(detailRows,'DT',state.gran.c,aggN),values=groups.map(x=>metricC(x[1],metric));
    modalChart.options.plugins.tooltip=cTooltipConfig(groups,values,metric);
  }
  modalChart.update('none');
};

function bindStableHierarchyDrilldowns(){
  const configs=[
    ['tableQ',()=>state.fq,()=>state.hierQ,'q'],
    ['tableA',()=>state.fq,()=>state.hierA,'a'],
    ['tableC',()=>nRows(),()=>state.hierC,'n']
  ];
  configs.forEach(([id,rows,key,type])=>{
    const el=$(id);if(!el||el.dataset.stableDrilldown)return;
    el.dataset.stableDrilldown='1';
    el.addEventListener('click',e=>{
      if(e.target.closest('button'))return;
      const tr=e.target.closest('tbody tr');if(!tr)return;
      const item=tr.cells[0]?.innerText.trim();if(item)showDetail(rows(),key(),item,type);
    });
  });
}

const stableSetupBase=setup;
setup=function(){
  stableSetupBase();
  setDefaultChannelHierarchies();
  limitDateFiltersToMonths(true);
  bindStableHierarchyDrilldowns();
  const month=$('fMonth');
  if(month)month.addEventListener('change',()=>{limitDateFiltersToMonths(true);apply()});
};


// ===== Correção de execução offline e interações =====
if(typeof Chart!=='undefined' && typeof ChartDataLabels!=='undefined'){
  try{Chart.register(ChartDataLabels)}catch(e){}
}
function openHierarchyDetail(tableId){
  const table=document.getElementById(tableId);if(!table)return;
  table.addEventListener('click',function(e){
    if(e.target.closest('button'))return;
    const row=e.target.closest('tbody tr');if(!row)return;
    const item=row.cells[0]?.innerText.trim();if(!item)return;
    if(tableId==='tableQ')showDetail(state.fq,state.hierQ,item,'q');
    else if(tableId==='tableA')showDetail(state.fq,state.hierA,item,'a');
    else if(tableId==='tableC')showDetail(nRows(),state.hierC,item,'n');
  });
}
['tableQ','tableA','tableC'].forEach(openHierarchyDetail);


// ===== Ajustes exclusivos: cores do Pareto e linhas do heatmap =====
const PARETO_ITEM_COLORS=['#DA291C','#0097A9','#F5842B','#7b61a8','#6f8f3d','#AF272F','#2D291C','#4f81bd','#9b59b6','#16a085','#d35400','#7f8c8d'];
function paretoHierarchyColorMap(items){
  const unique=[...new Set(items.map(x=>String(x.cat||'Não informado')))];
  return new Map(unique.map((name,index)=>[name,PARETO_ITEM_COLORS[index%PARETO_ITEM_COLORS.length]]));
}
renderPareto=function(){
  const key=$('paretoType')?.value||'NM_QUEBRA_RESPONSAVEL',rows=Array.isArray(state.fq)?state.fq:[],totalQB=aggQ(rows).qb,totalRT=aggQ(rows).rt,m=new Map();
  rows.filter(r=>+r.QB>0).forEach(r=>{const full=String(r.NM_MOTIVO_REAGENDA||'Não informada'),code=full.slice(0,3),cat=r[key]||'Não informado',k=code+'|'+cat;if(!m.has(k))m.set(k,{code,cat,v:0,rt:0,descs:new Map(),raw:[]});const o=m.get(k);o.v+=+r.QB||0;o.rt+=+r.RT||0;o.descs.set(full,(o.descs.get(full)||0)+(+r.QB||0));o.raw.push(r)});
  const d=[...m.values()].sort((a,b)=>b.v-a.v).slice(0,12),colorMap=paretoHierarchyColorMap(d);
  chart('pareto',{type:'bar',data:{labels:d.map(x=>x.code),datasets:[{label:'',data:d.map(x=>div(x.v,totalQB)),backgroundColor:d.map(x=>colorMap.get(String(x.cat))),borderRadius:5,datalabels:{display:true,formatter:fmtDecimalPct,anchor:'end',align:'end',color:'#67727e'}}]},options:{...baseOpts,indexAxis:'y',layout:{padding:{right:45}},plugins:{...baseOpts.plugins,legend:{display:false},tooltip:{callbacks:{title:i=>`Código: ${i[0]?.label||''}`,label:i=>{const x=d[i.dataIndex];return [`${aliases[key]||key}: ${x.cat}`,`Quebras: ${num(x.v)}`,`Participação nas quebras: ${fmtDecimalPct(div(x.v,totalQB))}`,`Rotas relacionadas: ${num(x.rt)}`,`Indicador QB/RT: ${fmtDecimalPct(div(x.v,x.rt))}`]},afterBody:i=>{const x=d[i[0].dataIndex],descs=[...x.descs].sort((a,b)=>b[1]-a[1]),channels=grouped(x.raw,'NM_CANAL_VENDA_GRUPO',aggQ).sort((a,b)=>b.a.qb-a.a.qb);return['','DESCRIÇÃO COMPLETA:',...descs.slice(0,8).map(([t,v])=>`${t}: ${num(v)} quebra(s)`),'','CANAIS OFENSORES:',...channels.slice(0,7).map(c=>`${c.k}: ${num(c.a.qb)} quebra(s) • ${fmtDecimalPct(div(c.a.qb,x.v))}`)]}}}},scales:{...baseOpts.scales,x:{ticks:{callback:fmtDecimalPct},suggestedMax:Math.max(.3,...d.map(x=>div(x.v,totalQB)))*1.15}}},plugins:[ChartDataLabels]});
  const cats=[...new Set(d.map(x=>String(x.cat)))].map(cat=>({cat,v:d.filter(x=>String(x.cat)===cat).reduce((a,x)=>a+x.v,0),color:colorMap.get(cat)})).sort((a,b)=>b.v-a.v);
  table($('paretoTable'),['Legenda / Item da hierarquia','Volume','Indicador'],cats.map(x=>`<tr><td><span class="code-dot" style="background:${x.color}"></span>${esc(x.cat)}</td><td>${num(x.v)}</td><td>${fmtDecimalPct(div(x.v,totalRT))}</td></tr>`));
};

// O heatmap usa somente state.fq, portanto respeita todos os filtros laterais globais
// e ignora o filtro exclusivo de Linha Negócio da aba Conversão.
const filteredApplyBase=apply;
apply=function(){filteredApplyBase();renderComparisons()};


// ===== Correcoes pontuais de inicializacao, Ano/Mes e Heatmap =====
// Esta versao substitui a rotina antiga que falhava quando cmpMonths nao existia.
setupComparisons=function(){
  const hierarchy=$('cmpHier'),top=$('cmpTop');
  if(!hierarchy||!top)return;
  const current=hierarchy.value||DEFAULT_CHANNEL_HIERARCHY;
  hierarchy.innerHTML=hier.map(k=>`<option value="${k}">${aliases[k]}</option>`).join('');
  hierarchy.value=[...hierarchy.options].some(o=>o.value===current)?current:DEFAULT_CHANNEL_HIERARCHY;
  hierarchy.onchange=renderComparisons;
  top.onchange=renderComparisons;
  renderComparisons();
};
function selectLatestYearMonth(){
  const el=$('fMonth');if(!el)return;
  const values=[...el.options].map(o=>String(o.value)).filter(Boolean).sort();
  const latest=values.at(-1);if(!latest)return;
  [...el.options].forEach(o=>o.selected=String(o.value)===latest);
  const box=el.nextElementSibling;
  if(box?.classList?.contains('multi-box')){
    const button=box.querySelector('.multi-button');
    if(button)button.textContent=el.options[el.selectedIndex]?.text||latest;
  }
  limitDateFiltersToMonths(true);
}
const failureFixSetupBase=setup;
setup=function(){
  failureFixSetupBase();
  selectLatestYearMonth();
  const hierarchy=$('cmpHier'),top=$('cmpTop');
  if(hierarchy)hierarchy.onchange=renderComparisons;
  if(top)top.onchange=renderComparisons;
  requestAnimationFrame(()=>renderComparisons());
};


// ===== Ajuste exclusivo solicitado: Ano/Mes mais recente e ranges dependentes =====
let requestedMonthSignature='';
function requestedSelectedMonths(){
  const el=$('fMonth');
  return el?[...el.selectedOptions].map(o=>String(o.value)).filter(Boolean).sort():[];
}
function requestedDatesForSelectedMonths(){
  const months=requestedSelectedMonths();
  const rows=[
    ...state.q.map(r=>({month:String(r.ANOMES??''),date:r.DT_AGENDA})),
    ...state.n.map(r=>({month:String(r.ANOMES??''),date:r.DT}))
  ];
  return [...new Set(rows.filter(x=>x.date&&(!months.length||months.includes(x.month))).map(x=>x.date))].sort();
}
function requestedSyncDependentDateRanges(reset=true){
  const dates=requestedDatesForSelectedMonths();
  if(!dates.length)return;
  const start=$('fStart'),end=$('fEnd'),rStart=$('rStart'),rEnd=$('rEnd'),fill=$('dateRangeFill'),label=$('rangeLabel');
  if(!start||!end||!rStart||!rEnd)return;
  const first=dates[0],last=dates.at(-1);
  start.min=end.min=first;
  start.max=end.max=last;
  if(reset||!dates.includes(start.value))start.value=first;
  if(reset||!dates.includes(end.value))end.value=last;
  let startIndex=Math.max(0,dates.indexOf(start.value));
  let endIndex=Math.max(startIndex,dates.indexOf(end.value));
  rStart.min=rEnd.min=0;
  rStart.max=rEnd.max=Math.max(0,dates.length-1);
  rStart.value=startIndex;
  rEnd.value=endIndex;
  const paint=()=>{
    const max=Math.max(1,dates.length-1),a=+rStart.value,b=+rEnd.value;
    if(fill){fill.style.left=(a/max*100)+'%';fill.style.width=((b-a)/max*100)+'%'}
    if(label)label.textContent=`${(dates[a]||first).split('-').reverse().join('/')} — ${(dates[b]||last).split('-').reverse().join('/')}`;
  };
  const sync=e=>{
    let a=+rStart.value,b=+rEnd.value;
    if(a>b){if(e?.target===rStart)rStart.value=b;else rEnd.value=a}
    a=+rStart.value;b=+rEnd.value;
    start.value=dates[a]||first;
    end.value=dates[b]||last;
    paint();
    apply();
  };
  rStart.oninput=sync;
  rEnd.oninput=sync;
  paint();
}
function requestedSelectLatestMonth(){
  const el=$('fMonth');if(!el)return;
  const values=[...el.options].map(o=>String(o.value)).filter(Boolean).sort();
  const latest=values.at(-1);if(!latest)return;
  [...el.options].forEach(o=>o.selected=String(o.value)===latest);
  requestedMonthSignature=latest;
  const box=el.nextElementSibling;
  if(box?.classList?.contains('multi-box')){
    const button=box.querySelector('.multi-button');
    const option=[...el.options].find(o=>o.selected);
    if(button)button.textContent=option?.text||latest;
  }
  requestedSyncDependentDateRanges(true);
}
const requestedSetupBase=setup;
setup=function(){
  requestedSetupBase();
  requestedSelectLatestMonth();
};
const requestedApplyBase=apply;
apply=function(){
  const signature=requestedSelectedMonths().join('|');
  if(signature!==requestedMonthSignature){
    requestedMonthSignature=signature;
    // Index envia datas coerentes com Ano/Mes; nao alterar novamente no iframe.
  }
  requestedApplyBase();
};


// ===== Ajuste exclusivo solicitado: Pareto sem configuracao antiga persistente =====
function resetParetoPersistentConfiguration(){
  const selector=$('paretoType');
  if(!selector)return;
  // Substitui a referencia antiga capturada antes das revisoes do Pareto.
  selector.onchange=()=>{
    const current=state.charts.pareto;
    if(current){
      current.destroy();
      delete state.charts.pareto;
    }
    renderPareto();
  };
}
const paretoSetupBase=setup;
setup=function(){
  paretoSetupBase();
  resetParetoPersistentConfiguration();
};


// ===== Ajuste exclusivo solicitado: Linha Negocio tambem filtra a aba Quebra =====
const lineBusinessBreakMatchBase=match;
match=function(r,dateKey){
  if(!lineBusinessBreakMatchBase(r,dateKey))return false;
  const lines=selectedSidebarLines();
  if(lines.length&&!lines.includes(String(r.NM_LINHA_NEGOCIO??'')))return false;
  return true;
};
const lineBusinessBreakSetupBase=setup;
setup=function(){
  lineBusinessBreakSetupBase();
  const side=$('lineBusinessSide');
  if(side)side.onchange=apply;
};


// ===== Ajustes solicitados para homologacao GitHub =====
// 1) Remove a coluna Hora Reagendamento da tabela de Quebra.
renderTableQ=function(){
  let data=grouped(state.fq,state.hierQ,aggQ);
  const search=$('searchQ').value.toLowerCase();
  const rtRecorte=aggQ(state.fq).rt;
  if(search)data=data.filter(x=>String(x.k).toLowerCase().includes(search));
  data.sort((x,y)=>y.a.iq-x.a.iq);
  table($('tableQ'),['Hierarquia','Rota','Quebras','Recuperacao','IND Quebra','DIST Quebra','ADE Checklist'],data.slice(0,500).map(x=>`<tr><td>${esc(x.k)}</td><td>${num(x.a.rt)}</td><td>${num(x.a.qb)}</td><td>${num(Math.max(0,Math.ceil(x.a.qb-metas.qb*x.a.rt)))}</td><td><span class="pill ${x.a.iq<=metas.qb?'good':'bad'}">${pct(x.a.iq)}</span></td><td>${pct(div(x.a.qb,rtRecorte))}</td><td><span class="pill ${x.a.iad>=metas.ade?'good':'bad'}">${pct(x.a.iad)}</span></td></tr>`));
};

// Padrao de tooltip: indicadores sempre em percentual, volumes em numero inteiro.
function isPercentDataset(dataset){
  const label=String(dataset?.label||'').toLowerCase();
  return dataset?.yAxisID!=='yr' && /%|ade|meta|indicador|tratad|revertid|ader.ncia|convers|desist|instala..o 3|participa/.test(label);
}
const tooltipPercentDefault={
  callbacks:{
    label(context){
      const label=context.dataset?.label?context.dataset.label+': ':'';
      const raw=Number(context.raw);
      if(!Number.isFinite(raw))return label+String(context.formattedValue??'');
      return label+(isPercentDataset(context.dataset)?pct(raw):num(raw));
    }
  }
};
baseOpts.plugins.tooltip=tooltipPercentDefault;

// 2 e 3) Modal Antiquebra com tres linhas, sem rotulos, tooltips em % e volume;
// titulo da Conversao recebe o indicador selecionado, por exemplo " | Venda Bruta".
showDetail=function(rows,key,item,type){
  const source=Array.isArray(rows)?rows:[],rr=source.filter(x=>(x[key]||'Nao informado')===item),isN=type==='n',isA=type==='a',a=isN?aggN(rr):aggQ(rr);
  const selectedMetric=$('metricC');
  const metricName=selectedMetric?.options?.[selectedMetric.selectedIndex]?.text||'Venda Bruta';
  $('modalTitle').textContent=`${aliases[key]||key}: ${item}${isN?' | '+metricName:''}`;

  if(isA)$('modalKpis').innerHTML=kpiCard('Registradas',num(a.reg),null,0,false,'Volume registrado')+modalKpi('Tratadas',a.it,a.trat,metas.aat)+modalKpi('Revertidas',a.ir,a.rev,metas.arev)+modalKpi('% Cadastro',a.ia,a.regAde,metas.aader)+kpiCard('Volume não cadastradas',num(a.ntrat),null,0,false,'Backlog');
  else if(isN)$('modalKpis').innerHTML=modalKpi('% Venda Bruta',a.gross,a.vb,metas.gross)+modalKpi('% Venda Liquida',a.net,a.vl,metas.net)+modalKpi('% Desistencia',a.ides,a.des,metas.des,true)+modalKpi('% Instalacoes 3D',a.i3,a.ins3,metas.ins3)+kpiCard('Instalacoes',num(a.ins),null,0,false,'Volume total');
  else $('modalKpis').innerHTML=kpiCard('Rota',num(a.rt),null,0)+kpiCard('Quebra',num(a.qb),a.iq,metas.qb,true)+kpiCard('% Quebra',pct(a.iq),a.iq,metas.qb,true)+kpiCard('ADE Checklist',pct(a.iad),a.iad,metas.ade);

  const dateKey=isN?'DT':'DT_AGENDA',ag=isN?aggN:aggQ,g=group(rr,dateKey,'day',ag);
  if(state.charts.modalChart)state.charts.modalChart.destroy();
  let datasets,scales,tooltip;

  if(isA){
    datasets=[
      {type:'line',label:'% Tratadas',data:g.map(x=>x[1].it),borderColor:'#0097A9',backgroundColor:'#0097A9',borderWidth:3,pointRadius:4,pointBackgroundColor:'#0097A9',tension:.25,datalabels:{display:false}},
      {type:'line',label:'% Revertidas',data:g.map(x=>x[1].ir),borderColor:'#DA291C',backgroundColor:'#DA291C',borderWidth:3,pointRadius:4,pointBackgroundColor:'#DA291C',tension:.25,datalabels:{display:false}},
      {type:'line',label:'% Aderencia',data:g.map(x=>x[1].ia),borderColor:'#F5842B',backgroundColor:'#F5842B',borderWidth:3,pointRadius:4,pointBackgroundColor:'#F5842B',tension:.25,datalabels:{display:false}}
    ];
    scales={x:baseOpts.scales.x,y:{beginAtZero:true,ticks:{callback:pct}}};
    tooltip={backgroundColor:'#202124',titleColor:'#fff',bodyColor:'#fff',padding:11,callbacks:{
      label(c){
        const z=g[c.dataIndex]?.[1]||aggQ([]);
        const info=c.datasetIndex===0?[z.it,z.trat,z.reg]:c.datasetIndex===1?[z.ir,z.rev,z.reg]:[z.ia,z.regAde,z.ade];
        return `${c.dataset.label}: ${pct(info[0])} | Volume: ${num(info[1])} de ${num(info[2])}`;
      }
    }};
  }else if(isN){
    const metric=$('metricC').value,vals=g.map(x=>metricC(x[1],metric)),maxV=Math.max(0,...vals.map(x=>Number(x[0])||0));
    datasets=[
      {type:'bar',order:3,label:'Volume',data:vals.map(x=>x[0]),backgroundColor:vals.map(x=>x[0]===maxV&&maxV>0?'#159957':'#A7A8AA'),yAxisID:'yr',datalabels:{display:true,formatter:num,color:'#fff'}},
      {type:'line',order:1,label:metricName,data:vals.map(x=>x[1]),borderColor:'#111111',borderWidth:2,pointRadius:4,yAxisID:'y',datalabels:{display:false}},
      {type:'line',order:2,label:'Meta',data:vals.map(x=>x[2]),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0,yAxisID:'y',datalabels:{display:false}}
    ];
    scales={x:baseOpts.scales.x,y:{ticks:{callback:pct}},yr:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:num}}};
    tooltip=cTooltipConfig(g,vals,metric);
  }else{
    datasets=[
      {type:'bar',label:'% Quebra',data:g.map(x=>x[1].iq),backgroundColor:g.map(x=>x[1].iq<=metas.qb?'#159957':'#d7352a'),datalabels:{display:false}},
      {type:'line',label:'ADE Checklist',data:g.map(x=>x[1].iad),borderColor:'#0097A9',borderWidth:3,pointRadius:4,datalabels:{display:false}}
    ];
    scales={...baseOpts.scales,y:{ticks:{callback:pct}}};
    tooltip=detailQTooltip(g,g.map(x=>x[0]),rr);
  }

  state.charts.modalChart=new Chart($('modalChart'),{data:{labels:g.map(x=>x[0]),datasets},options:{...baseOpts,plugins:{...baseOpts.plugins,tooltip},scales},plugins:[ChartDataLabels]});
  $('detailModal').classList.add('open');document.body.style.overflow='hidden';
};

/* load initialized by iframe bridge */

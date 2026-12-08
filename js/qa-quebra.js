// P&R de Quebra: respostas calculadas sobre o recorte real, sem valores simulados.
(function(){
if(document.body.dataset.page!=='quebra')return;
const questions=[...document.querySelectorAll('.qa-analitico details')];
const formatN=n=>Number(n||0).toLocaleString('pt-BR');
const formatPct=n=>(Number(n||0)*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const safe=s=>String(s??'Não informado');
function groups(rows,key){
 const m=new Map();for(const r of rows){const k=safe(r[key]||'Não informado');if(!m.has(k))m.set(k,[]);m.get(k).push(r);}
 return [...m].map(([name,items])=>({name,...aggQ(items)}));
}
function best(groups,metric='qb'){return groups.filter(x=>x.name!=='Não informado').sort((a,b)=>b[metric]-a[metric])[0];}
function render(){
 const rows=state.fq||[],answers=[];
 if(!rows.length){questions.forEach(d=>d.querySelector('p').textContent='Sem registros para os filtros atuais. Ajuste o período ou os filtros globais.');return;}
 const a=aggQ(rows),city=best(groups(rows,'DSC_MUNICIPIO_BI'));
 const uf=best(groups(rows,'DSC_SGL_ESTADO'));
 answers.push(city?`No recorte atual, ${city.name} concentra ${formatN(city.qb)} quebras (${formatPct(a.qb?city.qb/a.qb:0)} do total). A taxa de quebra local é ${formatPct(city.iq)}. ${uf?'A UF com maior volume é '+uf.name+'.':''} Volume não equivale necessariamente à maior taxa.`:'Não há cidade identificada neste recorte. Use a hierarquia e os filtros para localizar a concentração.');
 const cause=new Map();for(const r of rows){const code=safe(r.NM_MOTIVO_REAGENDA||'NI').slice(0,3);cause.set(code,(cause.get(code)||0)+(Number(r.QB)||0));}
 const sorted=[...cause].sort((x,y)=>y[1]-x[1]).slice(0,3);
 answers.push(sorted.length?`Priorize a investigação dos códigos ${sorted.map(([k,v])=>k+' ('+formatN(v)+' quebras)').join(', ')}. Eles somam ${formatPct(a.qb?sorted.reduce((v,x)=>v+x[1],0)/a.qb:0)} das quebras. Confirme a descrição e o motivo operacional no Pareto antes de definir ações.`:'Sem códigos de reagendamento disponíveis para identificar causas.');
 const months=new Map();for(const r of rows){const m=safe(r.DT_AGENDA).slice(0,7);if(!/^\d{4}-\d{2}$/.test(m))continue;if(!months.has(m))months.set(m,[]);months.get(m).push(r);}
 const timeline=[...months].sort((x,y)=>x[0].localeCompare(y[0])).map(([m,r])=>({m,...aggQ(r)}));
 const last=timeline.at(-1),prev=timeline.at(-2);
 answers.push(prev?`Entre ${prev.m} e ${last.m}, a taxa de quebra passou de ${formatPct(prev.iq)} para ${formatPct(last.iq)}, variação de ${((last.iq-prev.iq)*100).toLocaleString('pt-BR',{maximumFractionDigits:1,minimumFractionDigits:1})} p.p. Os volumes foram ${formatN(prev.qb)} e ${formatN(last.qb)}. Compare também o número de rotas para não confundir sazonalidade com piora operacional.`:'Há somente um mês com registros neste recorte. Selecione pelo menos dois meses para comparar taxas, volumes e rotas.');
 const teams=best(groups(rows,'NM_EQUIPE_VENDA'));const technicians=best(groups(rows,'CD_LOGIN_VENDEDOR'));
 answers.push(teams?`A equipe ${teams.name} apresenta o maior volume identificado: ${formatN(teams.qb)} quebras e taxa de ${formatPct(teams.iq)}. ${technicians?'O login '+technicians.name+' concentra '+formatN(technicians.qb)+' quebras.':''} Compare taxas e exposição (rotas) antes de atribuir causas; os números não avaliam desempenho individual.`:'Não há equipe identificada para comparação neste recorte.');
 const cities=groups(rows,'DSC_MUNICIPIO_BI').filter(x=>x.name!=='Não informado').sort((x,y)=>y.rt-x.rt);
 answers.push(cities.length>1?`Foram identificadas ${formatN(cities.length)} cidades. Entre as de maior volume de rotas, ${cities.slice(0,3).map(x=>x.name+': '+formatPct(x.iq)+' ('+formatN(x.rt)+' rotas)').join('; ')}. Compare cidades no mesmo período e com volume suficiente.`:'O recorte contém apenas uma cidade identificada. Amplie os filtros para comparar localidades.');
 answers.push(`Há ${formatN(a.rt)} rotas e ${formatN(a.qb)} quebras, resultando em ${formatPct(a.iq)} de quebra. Uma alteração no volume de rotas pode modificar o total absoluto mesmo sem mudar a taxa. Acompanhe ambos os indicadores.`);
 answers.push(`Parta do indicador geral (${formatPct(a.iq)}), restrinja período e UF/cidade, depois hierarquia e códigos de reagendamento. Compare a taxa e o volume em cada etapa; retire um filtro por vez para verificar qual dimensão explica a diferença. Isso aponta associações, não prova causalidade.`);
 answers.push(`Confira o período e os filtros ativos, o total de rotas (${formatN(a.rt)}), as quebras (${formatN(a.qb)}) e a taxa (${formatPct(a.iq)}). Verifique registros sem classificação, denominador e meta no Glossário. A taxa deve ser calculada a partir dos totais, não da média simples das taxas por grupo.`);
 questions.forEach((d,i)=>{const text=d.querySelector('p');if(text)text.textContent=answers[i];});
}
// Encapsula apenas a renderização da guia Quebra; não altera fórmulas nem filtros.
const original=renderQ;
renderQ=function(){const result=original.apply(this,arguments);try{render();}catch(error){console.warn('P&R Quebra:',error);}return result;};
try{render();}catch(_){}
})();

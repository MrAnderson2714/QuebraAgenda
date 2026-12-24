// 2.2.22: explicit chart configuration for the four Antiquebra canvases.
// Loaded after dashboard-runtime.js and before iframe-bridge.js.
(function(){
 if(document.body.dataset.page!=='antiquebra')return;
 function antiChart(id,title,g,key,meta){
  const values=g.map(x=>x[1][key]);
  const format=typeof pct==='function'?pct:v=>(v*100).toFixed(1)+'%';
  const count=typeof num==='function'?num:v=>String(v);
  const config={type:'line',data:{labels:g.map(x=>x[0]),datasets:[
   {label:title,data:values,borderColor:'#0097A9',backgroundColor:'#0097A922',fill:true,tension:.25,pointRadius:4,pointBackgroundColor:values.map(v=>v>=meta?'#159957':'#d7352a')},
   {label:'Meta',data:g.map(()=>meta),borderColor:'#F5842B',borderDash:[5,5],pointRadius:0}
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'nearest',intersect:false},layout:{padding:{top:6,bottom:4}},
   plugins:{datalabels:{display:false},legend:{display:true,position:'bottom',align:'center',labels:{color:()=>getComputedStyle(document.body).getPropertyValue('--text')}},
    tooltip:{enabled:true,displayColors:false,mode:'nearest',intersect:false,filter:item=>item.datasetIndex===0,callbacks:{
     title:items=>'Dia: '+(items[0]?.label||''),
     label:ctx=>'Indicador: '+format(ctx.parsed.y),
     afterLabel:ctx=>{
      const a=g[ctx.dataIndex]?.[1]||{};
      const total=key==='it'||key==='ir'?Number(a.reg)||0:Number(a.ade)||0;
      const done=key==='it'?Number(a.trat)||0:key==='ir'?Number(a.rev)||0:Number(a.reg)||0;
      return ['Meta: '+format(meta),'Volume total: '+count(total),'Ofensor: '+count(total-done)];
     },footer:()=>''
    }}},scales:{x:{ticks:{color:'#67727e'}},y:{ticks:{callback:v=>format(v),color:'#67727e'},suggestedMin:0}}
  },plugins:[]};
  if(state.charts[id])state.charts[id].destroy();
  state.charts[id]=new Chart(document.getElementById(id),config);
 }
 renderACharts=function(){
  const g=group(state.fq,'DT_AGENDA',state.gran.a,aggQ);
  antiChart('a1','Registradas / Elegíveis',g,'ia',metas.aader);
  antiChart('a2','Tratadas',g,'it',metas.aat);
  antiChart('a3','Revertidas',g,'ir',metas.arev);
  antiChart('a4','% Cadastro',g,'ia',metas.aader);
 };
})();

// Hierarquia -> index -> todos os modulos. Sem estado de filtro duplicado.
(function(){
 const page=document.body.dataset.page;
 const baseTable=table;
 table=function(el,headers,rows){
  baseTable(el,headers,rows);
  const expected={quebra:'tableQ',antiquebra:'tableA',conversao:'tableC'}[page];
  if(el.id!==expected)return;
  const key=state[page==='quebra'?'hierQ':page==='antiquebra'?'hierA':'hierC'];
  for(const tr of el.querySelectorAll('tbody tr')){
   tr.style.cursor='pointer';tr.title='Clique para filtrar';
   tr.addEventListener('click',function(event){event.stopImmediatePropagation();
    if(event.target.closest('button,a,input,select'))return;
    const value=tr.cells[0]?.textContent.trim();
    if(value)window.parent.postMessage({type:'HIERARCHY_FILTER',page,key,value},location.origin);
   },true);
  }
 };
})();

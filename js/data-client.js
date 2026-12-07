// Parent owns the cache; iframe requests a transferable-independent ArrayBuffer copy.
window.dashboardData=(()=>{let next=0;const pending=new Map();
window.addEventListener('message',event=>{if(event.source!==window.parent||event.origin!==location.origin)return;const d=event.data;if(d?.type!=='DATA_RESPONSE')return;const p=pending.get(d.id);if(!p)return;pending.delete(d.id);d.error?p.reject(Error(d.error)):p.resolve(d.buffer);});
return {request(name,path){return new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});window.parent.postMessage({type:'DATA_REQUEST',id,name,path},location.origin);setTimeout(()=>{if(pending.has(id)){pending.delete(id);reject(Error('Tempo esgotado ao solicitar base '+name));}},120000);});}};
})();

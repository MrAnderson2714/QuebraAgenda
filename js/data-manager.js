// Cache per page opening. Concurrent requests share the same Promise.
window.DataManager=(()=>{const cache=new Map();const allowed=new Set(['ibge','quebra','nd','metas']);
function get(name,path){if(!allowed.has(name))return Promise.reject(Error('Base não permitida'));if(!cache.has(name)){cache.set(name,(async()=>{let last;for(const ext of ['.json.gz','.json']){try{const res=await fetch('./'+name+ext,{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const buffer=await res.arrayBuffer();if(!buffer.byteLength)throw Error('Arquivo vazio: '+name+ext);return buffer;}catch(e){last=e;}}throw last;})().catch(e=>{cache.delete(name);throw e;}));}return cache.get(name);}
function clear(){cache.clear();}
return {get,clear,size:()=>cache.size};})();

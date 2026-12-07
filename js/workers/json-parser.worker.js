// Dedicated worker for large JSON payloads; parsing only, no business calculations.
self.onmessage=function(event){const {id,text}=event.data||{};if(typeof id!=='number'||typeof text!=='string')return;try{self.postMessage({id,ok:true,value:JSON.parse(text)});}catch(error){self.postMessage({id,ok:false,error:String(error.message||error)});}};

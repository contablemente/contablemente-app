/* Contablemente App · Tarea 186: avisa al indicador de estado (js/estado.js) si cada escritura en la base salió bien o falló.
   La escritura en sí no cambia: misma ruta, mismos datos. "Reintentar" repite exactamente la escritura que falló.
   La marca de sesión empresas/{nit}/estado/editor no cuenta como guardado. */
const PBFAIL=new Map();
function pbAviso(ok,err){try{window.dispatchEvent(new CustomEvent('pbguardado',{detail:{ok,err:err?String(err.message||err):''}}))}catch(e){}}
function pbTrk(key,run){if(key.includes('/estado/editor'))return run();let r;try{r=run()}catch(e){PBFAIL.set(key,run);pbAviso(false,e);throw e}
  if(r&&typeof r.then==='function')return r.then(v=>{PBFAIL.delete(key);pbAviso(true);return v},e=>{PBFAIL.set(key,run);pbAviso(false,e);throw e});PBFAIL.delete(key);pbAviso(true);return r}
function pbReintentar(){const L=[...PBFAIL.entries()];return Promise.all(L.map(([k,run])=>pbTrk(k,run).catch(()=>null)))}
function pbDocW(path,d){return new Proxy(d,{get(t,k){const v=t[k];if(typeof v!=='function')return v;
  if(k==='set'||k==='update'||k==='delete')return(...a)=>pbTrk(k+':'+path,()=>v.apply(t,a));return v.bind(t)}})}
function pbColW(path,c){return new Proxy(c,{get(t,k){const v=t[k];if(typeof v!=='function')return v;
  if(k==='doc')return(...a)=>pbDocW(path+'/'+a[0],v.apply(t,a));if(k==='add')return(...a)=>pbTrk('add:'+path+':'+Date.now()+Math.random(),()=>v.apply(t,a));return v.bind(t)}})}
function trkDb(raw){if(!raw)return raw;return{doc:p=>pbDocW(String(p),raw.doc(p)),collection:p=>pbColW(String(p),raw.collection(p))}}

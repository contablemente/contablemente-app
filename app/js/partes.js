/* Contablemente App · Tarea 197: documentos grandes en partes.
   La base en línea acepta documentos de hasta 256 KB. Un mes con muchas facturas (listado DIAN, libro, XML) o un periodo grande
   pasa ese tope y la escritura falla. Esta capa, entre la app y la base:
   - Al guardar (set o update): si el documento pasa de ~230 KB, toma su campo de texto más grande (json o comps) y lo parte.
     La primera parte queda en el documento de siempre (misma clave) con __partes = N y __campo; las demás van a documentos
     nuevos en la misma colección: <clave>-p2, <clave>-p3… Primero se escriben las partes y al final el documento principal.
   - Al leer (get o listado de la colección): si el documento tiene __partes > 1, lee las partes y devuelve el campo completo,
     sin __partes ni __campo, igual que antes. En los listados no aparecen las partes sueltas.
   - Si un documento vuelve a caber en uno solo, se guarda normal (sin __partes) y las partes viejas quedan sin uso; no se borran.
   No cambia ninguna clave existente ni el contenido de los datos. */
const PT_LIM=200000,PT_TROZO=170000;
const ptBytes=s=>new TextEncoder().encode(s).length;
function ptTrozos(s){const out=[];let ini=0,b=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i),n=c<0x80?1:c<0x800?2:(c>=0xD800&&c<=0xDBFF)?2:3;
    if(b+n>PT_TROZO){out.push(s.slice(ini,i));ini=i;b=0}b+=n}out.push(s.slice(ini));return out}
function ptCampo(d){let k=null,l=-1;for(const [x,v] of Object.entries(d||{}))if(typeof v==='string'&&v.length>l){k=x;l=v.length}return k}
function ptPartir(p,d){if(!d||typeof d!=='object')return null;if(ptBytes(JSON.stringify(d))<=PT_LIM)return null;const f=ptCampo(d);if(!f)return null;
  const T=ptTrozos(d[f]);if(T.length<2)return null;const main=Object.assign({},d,{[f]:T[0],__partes:T.length,__campo:f});
  const id=String(p).split('/').pop(),extra=T.slice(1).map((t,i)=>({path:p+'-p'+(i+2),data:{[f]:t,__parteDe:id,__i:i+2,at:Date.now()}}));return{main,extra}}
async function ptUnir(raw,p,d){if(!d||!(+d.__partes>1)||!d.__campo)return d;const f=d.__campo,n=+d.__partes;let s=d[f]||'';
  for(let i=2;i<=n;i++){const q=await raw.doc(p+'-p'+i).get();const x=q&&(typeof q.data==='function'?q.data():q);if(!x||typeof x[f]!=='string')throw new Error('Falta la parte '+i+' de '+p);s+=x[f]}
  const o=Object.assign({},d,{[f]:s});delete o.__partes;delete o.__campo;return o}
const ptSnap=(id,d)=>d?{id,exists:true,data:()=>d}:null;
function partesDb(raw){if(!raw)return raw;
  const doc=p=>{p=String(p);const d=raw.doc(p),id=p.split('/').pop();return new Proxy(d,{get(t,k){const v=t[k];if(typeof v!=='function')return v;
    if(k==='get')return async(...a)=>{const q=await v.apply(t,a);const x=q&&(typeof q.data==='function'?q.data():q);if(!x||!(+x.__partes>1))return q;return ptSnap(id,await ptUnir(raw,p,x))};
    if(k==='set')return async(data,...a)=>{const P=ptPartir(p,data);if(!P)return v.call(t,data,...a);for(const e of P.extra)await raw.doc(e.path).set(e.data);return v.call(t,P.main,...a)};
    if(k==='update')return async(data,...a)=>{const P=ptPartir(p,data);
      if(P){for(const e of P.extra)await raw.doc(e.path).set(e.data);return v.call(t,P.main,...a)}
      /* si el documento estaba en partes y el campo partido vuelve a caber, se marca como entero */
      try{const q=await t.get();const x=q&&(typeof q.data==='function'?q.data():q);if(x&&+x.__partes>1&&x.__campo&&data&&Object.prototype.hasOwnProperty.call(data,x.__campo))data=Object.assign({},data,{__partes:1})}catch(e){}
      return v.call(t,data,...a)};
    return v.bind(t)}})};
  const col=p=>{p=String(p);const c=raw.collection(p);return new Proxy(c,{get(t,k){const v=t[k];if(typeof v!=='function')return v;
    if(k==='doc')return(id)=>doc(p+'/'+id);
    if(k==='get')return async(...a)=>{const q=await v.apply(t,a);const arr=[...((q&&(q.docs||q))||[])].map(x=>({id:x.id,d:typeof x.data==='function'?x.data():x}));
      if(!arr.some(x=>x.d&&(+x.d.__partes>1||x.d.__parteDe)))return q;const out=[];
      for(const x of arr){if(x.d&&x.d.__parteDe)continue;let d=x.d;if(d&&+d.__partes>1){try{d=await ptUnir(raw,p+'/'+x.id,d)}catch(e){continue}}out.push({id:x.id,data:()=>d})}
      return{docs:out,size:out.length,empty:!out.length,forEach:fn=>out.forEach(fn)}};
    return v.bind(t)}})};
  return{doc,collection:col}}
/* Recuperación: si en línea el listado DIAN del año está vacío pero este navegador guarda una copia con documentos
   (por ejemplo, porque antes no se pudo guardar por el tamaño), se pregunta si se recupera y se sube. Nada se usa sin el sí. */
function dsRecuperar(n,a,s){let loc=null;try{loc=lsGet(LS(n,a))}catch(e){}const D=loc&&loc.dian&&loc.dian.docs||[];if(!D.length)return;
  setTimeout(async()=>{if(!S||S.cfg.nit!==n||+S.anio!==+a)return;if((S.dian&&S.dian.docs||[]).length)return;
    if(typeof RO!=='undefined'&&RO){st(`Este navegador tiene ${D.length} documentos del listado DIAN que no están en línea. Para subirlos, tome la edición de esta empresa y vuelva a abrirla.`);return}
    const ok=await ask(`Este navegador tiene ${D.length} documentos del listado DIAN de ${a} que no están guardados en línea (no se pudieron subir antes). ¿Recuperarlos y guardarlos en línea?`);
    if(!ok)return;S.dian=loc.dian;try{if(typeof rebuildDian==='function')rebuildDian()}catch(e){}persist();try{render()}catch(e){}st(`Se recuperaron ${D.length} documentos del listado DIAN; guardando en línea…`)},1200)}

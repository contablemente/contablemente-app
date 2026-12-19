/* Sprint 36 (14-dic-2026), tarea 102: el paquete lleva los próximos vencimientos del calendario tributario del cliente. */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);
  try{if(typeof loadCal==='function'&&typeof proxVenc==='function'){await loadCal();P.venc=proxVenc().filter(i=>faltan(i.f)<=75).slice(0,10).map(i=>({f:i.f,n:i.n,per:i.per||''}))}}catch(e){}return P}},0);
/* RST: resumen por bimestre de lo que se paga en el recibo 2593 (SIMPLE, ICA consolidado, INC e IVA). Usa lo presentado; si no, el borrador. */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);
  try{if(typeof calcAll==='function'&&((FICHA&&FICHA.regimen)||'simple')==='simple'&&S.bims){const R=calcAll(),bm=Math.ceil(P.mes/2),g=(c,a2,b2)=>{const x=+((c||{})[a2]);return isFinite(x)&&x?x:+((c||{})[b2])||0};
    P.rst=[];const n=(c,k)=>Math.round(+((c||{})[k])||0);for(let b=1;b<=bm;b++){const pr=R.pres[b],c=pr||R.borr[b];if(!c)continue;
      const simple=n(c,44),ica=n(c,43),inc=n(c,59),iva=Math.max(0,n(c,66)-n(c,67)),caus=simple+ica+inc+iva,pag=n(c,77)+n(c,76)+n(c,78)+n(c,79);
      P.rst.push({b,est:pr?'presentado':'borrador',simple,ica,inc,iva,caus,pag,tot:pag})}}}catch(e){}return P}},0);
/* RST (art. 911 E.T.): no practica retención en la fuente ni reteICA, salvo la de pagos laborales; el reteIVA se mantiene (num. 9 art. 437-2).
   El 350 aparece solo si hubo reteIVA en compras o retención laboral en la nómina del mes. */
async function rstRetLab(m){if(typeof nomLoad!=='function'||typeof nomRes!=='function')return 0;const mv=MESV;let s=0;try{MESV=+m;await nomLoad();for(const x of nomRes())s+=+x.ret||0}catch(e){}finally{MESV=mv}return Math.round(s)}
function rstRivMes(m){let s=0;try{if(typeof rcDocsV!=='function'||typeof rcVals!=='function')return 0;for(const d of rcDocsV()){if(d.dir!=='c'||+d.m!==+m)continue;const v=rcVals(d);if(v&&v.o&&v.o.riv)s+=(d.neg?-1:1)*(+v.o.riv||0)}}catch(e){}return Math.round(s)}
setTimeout(()=>{const o=window.impResumen;if(typeof o!=='function')return;window.impResumen=async function(m,...a){const R=await o.call(this,m,...a);
  try{if(((FICHA&&FICHA.regimen)||'')==='simple'){R.items=R.items.filter(x=>!/^Retención en la fuente|^ReteICA/.test(x.n));const riv=rstRivMes(m),lab=await rstRetLab(m);if(riv||lab)R.items.unshift({n:'Retención en la fuente (350): '+[riv?'reteIVA practicada':'',lab?'retención laboral':''].filter(Boolean).join(' y '),per:typeof ML==='function'?ML(m):String(m),v:riv+lab})}}catch(e){}return R}},0);
/* periodo de impuestos para Mi Contablemente: RST bimestral; ordinario según el IVA (bimestral o cuatrimestral), o mensual si no es responsable de IVA */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);
  try{const simple=((FICHA&&FICHA.regimen)||'simple')==='simple';let iva=false;try{iva=calC().resp.includes('48')}catch(e){}P.perImp=simple?'b':iva&&typeof ivaPer==='function'?ivaPer():'m'}catch(e){}return P}},0);
/* calendario completo para el botón "Agregar a mi calendario" de Mi Contablemente: todo lo pendiente que tenga el calendario cargado */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);
  try{if(typeof loadCal==='function'&&typeof calItems==='function'){await loadCal();P.vencAll=calItems().filter(i=>faltan(i.f)>=0&&!i.duda).map(i=>({f:i.f,n:i.n,per:i.per||'',al:i.al||''}));P.vencHasta=(CALD&&CALD.nac&&CALD.nac.hasta)||''}}catch(e){}return P}},0);

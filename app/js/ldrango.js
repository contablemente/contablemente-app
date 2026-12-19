/* Contablemente App · Tarea 198: pasar facturas XML al libro para un rango de meses.
   Recorre los meses Desde..Hasta y en cada uno hace lo mismo que "Pasar facturas XML del mes":
   carga el libro del mes, agrega las facturas codificadas que faltan (FC/FV, sin duplicar por CUFE)
   y actualiza las que cambiaron de codificación. Al final vuelve a cargar el mes que está en pantalla. */
let LDR_CORRIENDO=false;
function ldrUI(){const b=$('#ldxml');if(!b||$('#ldrango'))return;
  const op=(sel)=>MESL.map((t,i)=>i?`<option value="${i}"${i===sel?' selected':''}>${esc(t[0].toUpperCase()+t.slice(1))}</option>`:'').join('');
  const w=document.createElement('span');w.id='ldrango';w.style.cssText='display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap';
  w.innerHTML=`<label class="legend" style="display:inline-flex;gap:4px;align-items:center">Desde<select id="ldrde">${op(1)}</select></label>
    <label class="legend" style="display:inline-flex;gap:4px;align-items:center">Hasta<select id="ldrha">${op(MESV||12)}</select></label>
    <button id="ldrgo">Pasar facturas XML de varios meses</button>`;
  b.after(w)}
async function ldrMes(n,a,m){await loadLibro(n,a,m);const k=n+'|'+a+'|'+m;const B=LIB;if(B.k!==k||!B.ok)return{m,err:'no cargó'};
  const ya=new Map(B.comps.filter(x=>x.k).map(x=>[String(x.k).slice(0,20),x]));
  const D=XD.docs.filter(d=>d.y===a&&d.m===m),nuevos={c:[],v:[]};let sin=0,dif=0,act=0,igual=0;
  for(const d of D){const C=ctas(d);if(C.falta){sin++;continue}const L=ldLinXml(d);if(L.some(l=>!l[0])){dif++;continue}
    const x=ya.get(String(d.k).slice(0,20));if(x){if(x.anu){igual++;continue}if(JSON.stringify(x.l)!==JSON.stringify(L)||x.f!==d.f){x.l=L;x.f=d.f;x.ed=(x.ed||[]).concat({at:Date.now(),por:ME.id||'',xml:1});act++}else igual++;continue}
    nuevos[d.dir==='v'?'v':'c'].push({d,L})}
  const tot=nuevos.c.length+nuevos.v.length;if(!tot&&!act)return{m,tot:0,act:0,igual,sin,dif,ok:true};
  try{for(const [dir,t] of [['c','FC'],['v','FV']]){const A=nuevos[dir].sort((p,q)=>p.d.f.localeCompare(q.d.f));if(!A.length)continue;let n0=await nextNum(t,A.length);
      for(const {d,L} of A){const nn=n0++;B.comps.push({id:t+'-'+nn+'-'+Date.now().toString(36),t,n:nn,f:d.f,ter:idN(d.nit),det:`${d.t} ${d.pf} ${dir==='v'?'a':'de'} ${d.nom}`.slice(0,200),l:L,k:d.k,src:'xml',por:ME.id||'',at:Date.now()})}}}
  catch(e){return{m,err:'numeración'}}
  if(LIB!==B)return{m,err:'cambió la vista'};const ok=await saveLibro();return{m,tot,act,igual,sin,dif,ok,err:ok?'':'no se guardó'}}
async function ldrCorrer(){if(LDR_CORRIENDO)return;const msg=$('#ldmsg'),de=+$('#ldrde').value,ha=+$('#ldrha').value;
  if(de>ha){msg.textContent='El mes "Desde" debe ser anterior o igual a "Hasta".';return}
  const n=S.cfg.nit,a=S.anio;if(!n){msg.textContent='Elija la empresa.';return}
  if(!(await ask(`¿Pasar al libro las facturas XML codificadas de ${MESL[de]} a ${MESL[ha]} de ${a}? Las que ya están no se duplican.`)))return;
  LDR_CORRIENDO=true;const b=$('#ldrgo');if(b)b.disabled=true;if(!BASEP)await loadBase();const R=[];
  try{for(let m=de;m<=ha;m++){msg.textContent=`Pasando facturas de ${MESL[m]}… (${m-de+1} de ${ha-de+1})`;
      let r;try{r=await ldrMes(n,a,m)}catch(e){r={m,err:'error'}}R.push(r);if(S.cfg.nit!==n||S.anio!==a)break}}
  finally{LDR_CORRIENDO=false;if(b)b.disabled=false;LIB.k='';renderLibro()}
  const T=R.reduce((s,r)=>({tot:s.tot+(r.tot||0),act:s.act+(r.act||0),sin:s.sin+(r.sin||0),dif:s.dif+(r.dif||0),ig:s.ig+(r.igual||0)}),{tot:0,act:0,sin:0,dif:0,ig:0});
  const mal=R.filter(r=>r.err);
  msg.innerHTML=`Listo: ${T.tot} ${T.tot===1?'factura pasó':'facturas pasaron'} al libro`+(T.act?` y ${T.act} se actualizaron`:'')+` entre ${esc(MESL[de])} y ${esc(MESL[ha])}.`+(T.ig?` ${T.ig} ya ${T.ig===1?'estaba':'estaban'} en el libro.`:'')+ldResto(T.sin,T.dif)
    +(mal.length?` <span class="dif">No se pudo en: ${mal.map(r=>esc(MESL[r.m])).join(', ')}. Vuelva a intentar esos meses; no se duplica nada.</span>`:'')
    +`<br><small>`+R.map(r=>`${esc(MESL[r.m])}: ${r.err?'sin guardar':(r.tot||0)+' nuevas'+(r.act?', '+r.act+' actualizadas':'')}`).join(' · ')+`</small>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&b.id==='ldrgo')ldrCorrer()});
setTimeout(()=>{const f=renderLibro;renderLibro=function(){if(LDR_CORRIENDO)return;const r=f.apply(this,arguments);try{ldrUI()}catch(e){}return r}},0);

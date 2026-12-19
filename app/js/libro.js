/* Contablemente App · Tarea 17: libro diario.
   Cada mes guarda sus comprobantes en empresas/{nit}/meses/{año}-{mm}, campo comps (JSON):
   {id, t: tipo, n: número, f: fecha AAAA-MM-DD, ter: tercero, det: detalle, l: [[cuenta, tercero, débito, crédito, detalle]], por, at}
   La numeración es consecutiva por tipo y por año, en empresas/{nit}/consecutivos/{año}.
   Tarea 18: editar (conserva tipo y número) y anular (el número queda usado y no suma). Campos ed: [{at, por}], anu: {at, por}.
   Tarea 19: las facturas XML codificadas del mes pasan al libro como FC (compras) o FV (ventas), con k = CUFE y src = 'xml'; nunca se duplican. */
const TCOMP={CC:'Comprobante de contabilidad',FC:'Factura de compra',FV:'Factura de venta',RC:'Recibo de caja',CE:'Comprobante de egreso',NM:'Nómina',DP:'Depreciación'};
const LDP=(n,a,m)=>'empresas/'+n+'/meses/'+a+'-'+mm(m),LCP=(n,a)=>'empresas/'+n+'/consecutivos/'+a,LLS=(n,a,m)=>'rst-lib-'+n+'-'+a+'-'+mm(m);
let LIB={k:'',comps:[],raw:{},ok:false},LDF={t:'',q:'',op:null},LDN=null;
const ldK=()=>S.cfg.nit+'|'+S.anio+'|'+MESV;
async function loadLibro(n,a,m){const k=n+'|'+a+'|'+m;LIB={k,comps:[],raw:{},ok:false};let d=null;
  if(db){try{d=await dget(LDP(n,a,m))}catch(e){}}else d=lsGet(LLS(n,a,m));
  if(LIB.k!==k)return;LIB.raw=d||{};try{LIB.comps=d&&d.comps?JSON.parse(d.comps):[]}catch(e){LIB.comps=[]}LIB.ok=true}
async function saveLibro(){const[n,a,m]=LIB.k.split('|');const doc=Object.assign({},LIB.raw,{anio:+a,mes:+m,comps:JSON.stringify(LIB.comps),at:Date.now()});
  if(!db){lsSet(LLS(n,a,+m),doc);return true}
  try{await db.doc(LDP(n,a,+m)).set(doc);LIB.raw=doc;st('Libro guardado · '+new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}));return true}catch(e){st('No se pudo guardar el comprobante en línea');return false}}
/* siguiente número del tipo en el año; se lee de la base justo antes de usarlo */
async function nextNum(t,cnt){cnt=cnt||1;const n=S.cfg.nit,a=S.anio;let c={};
  if(db){try{const d=await dget(LCP(n,a));if(d&&d.json)c=JSON.parse(d.json)}catch(e){throw new Error('No se pudo leer la numeración')}}else c=lsGet('rst-cons-'+n+'-'+a)||{};
  const v=(+c[t]||0)+1;c[t]=v+cnt-1;if(db)await db.doc(LCP(n,a)).set({json:JSON.stringify(c),at:Date.now()});else lsSet('rst-cons-'+n+'-'+a,c);return v}
const ldTot=x=>{let d=0,c=0;for(const l of x.l){d+=+l[2]||0;c+=+l[3]||0}return{d:rr2(d),c:rr2(c)}};
const terNom=id=>(TER&&TER[id]&&TER[id].nom)||'';
function ldNuevo(){const dd=Math.min(new Date().getDate(),new Date(S.anio,MESV,0).getDate());
  LDN={t:'CC',f:S.anio+'-'+mm(MESV)+'-'+String(dd).padStart(2,'0'),ter:'',det:'',l:[['','','','',''],['','','','','']],msg:''};renderLibro()}
function ldLeerForm(){const F=$('#ldform');if(!F||!LDN)return;const g=s=>(F.querySelector(s)||{}).value||'';
  LDN.t=g('[data-ldh=t]');LDN.f=g('[data-ldh=f]');LDN.ter=idN(g('[data-ldh=ter]'));LDN.det=g('[data-ldh=det]').trim();
  LDN.l=[...F.querySelectorAll('tr[data-ldl]')].map(r=>[...r.querySelectorAll('[data-ldc]')].map(i=>i.value.trim()))}
function ldVal(){const N=LDN,e=[];const m0=S.anio+'-'+mm(MESV);
  if(!TCOMP[N.t])e.push('Elija el tipo.');if(!N.f||N.f.slice(0,7)!==m0)e.push(`La fecha debe estar en ${MESL[MESV]} de ${S.anio}.`);if(!N.det)e.push('Escriba el detalle.');
  const L=[];N.l.forEach((l,i)=>{const[c,t,d,cr,dt]=l;if(!c&&!d&&!cr)return;const D=parseN(d)||0,C=parseN(cr)||0;
    if(!c)e.push(`Línea ${i+1}: falta la cuenta.`);else if(!findC(c))e.push(`Línea ${i+1}: la cuenta ${c} no está en el plan.`);
    if(D<0||C<0)e.push(`Línea ${i+1}: los valores van en positivo.`);if(D&&C)e.push(`Línea ${i+1}: lleva débito o crédito, no los dos.`);if(!D&&!C)e.push(`Línea ${i+1}: falta el valor.`);
    L.push([c,idN(t)||N.ter,rr2(D),rr2(C),dt])});
  if(L.length<2)e.push('El comprobante necesita al menos dos líneas.');const T=ldTot({l:L});if(Math.abs(T.d-T.c)>=0.01)e.push(`No cuadra: débitos ${fm(T.d)} y créditos ${fm(T.c)}.`);
  return{e,L,T}}
async function ldGuardar(){ldLeerForm();const V=ldVal();if(V.e.length){LDN.msg=V.e.join(' ');renderLibro();return}
  if(LIB.k!==ldK()||!LIB.ok){LDN.msg='El mes no ha cargado; intente de nuevo.';renderLibro();return}
  if(LDN.id){const x=LIB.comps.find(c=>c.id===LDN.id);if(!x){LDN.msg='No encontré el comprobante.';renderLibro();return}const bk=JSON.stringify(x);
    Object.assign(x,{f:LDN.f,ter:LDN.ter,det:LDN.det,l:V.L,ed:(x.ed||[]).concat({at:Date.now(),por:ME.id||''})});
    if(await saveLibro()){$('#ldmsg').textContent=`Se guardaron los cambios de ${x.t}-${x.n}.`;LDF.op=x.id;LDN=null}else{Object.assign(x,JSON.parse(bk));LDN.msg='No se pudo guardar el cambio.'}renderLibro();return}
  let num;try{num=await nextNum(LDN.t)}catch(e){LDN.msg='No se pudo obtener el número consecutivo. Revise la conexión.';renderLibro();return}
  const C={id:LDN.t+'-'+num+'-'+Date.now().toString(36),t:LDN.t,n:num,f:LDN.f,ter:LDN.ter,det:LDN.det,l:V.L,por:ME.id||'',at:Date.now()};
  LIB.comps.push(C);if(await saveLibro()){LDN=null;LDF.op=C.id;$('#ldmsg').textContent=`Se guardó ${C.t}-${C.n}.`}else{LIB.comps.pop();LDN.msg='No se pudo guardar. El número '+num+' quedó usado; el siguiente intento toma el que sigue.'}renderLibro()}
function renderLibro(){if(VIEW!=='libro'||!$('#v-libro'))return;
  if(!BASEP){loadBase().then(x=>{if(x)renderLibro()});return}
  const k=ldK();if(LIB.k!==k){$('#ldinfo').textContent='Cargando '+MESL[MESV]+'…';$('#ldtab').innerHTML='';const[n,a,m]=k.split('|');loadLibro(n,+a,+m).then(renderLibro);return}
  if(!LIB.ok)return;
  $('#ldmes').textContent=MESL[MESV]+' de '+S.anio;
  /* formulario de nuevo comprobante */
  const F=$('#ldform');
  if(LDN){const N=LDN,T=ldTot({l:N.l.map(l=>[l[0],l[1],parseN(l[2])||0,parseN(l[3])||0])}),dif=rr2(T.d-T.c);F.hidden=false;
    F.innerHTML=`<h3 style="margin-top:0">${N.id?`Editar ${esc(N.t)}-${N.n}`:'Nuevo comprobante'}</h3>
    <div class="form" style="max-width:1100px"><label>Tipo<select data-ldh="t"${N.id?' disabled':''}>${Object.entries(TCOMP).map(([c,t])=>`<option value="${c}"${c===N.t?' selected':''}>${c} · ${esc(t)}</option>`).join('')}</select></label>
    <label>Fecha<input type="date" data-ldh="f" value="${esc(N.f)}" min="${S.anio}-${mm(MESV)}-01" max="${S.anio}-${mm(MESV)}-${new Date(S.anio,MESV,0).getDate()}"></label>
    <label>Tercero (identificación) ${N.ter&&terNom(N.ter)?'· '+esc(terNom(N.ter)):''}<input data-ldh="ter" value="${esc(N.ter)}" inputmode="numeric"></label>
    <label>Detalle<input data-ldh="det" value="${esc(N.det)}" maxlength="200"></label></div>
    <div class="scroll"><table><tr><th>#</th><th>Cuenta</th><th>Tercero (si es otro)</th><th class="n">Débito</th><th class="n">Crédito</th><th>Detalle de la línea</th><th></th></tr>
    ${N.l.map((l,i)=>`<tr data-ldl="${i}"><td>${i+1}</td><td><input class="v" style="text-align:left;min-width:120px" data-pl="1" data-ldc="c" value="${esc(l[0])}" placeholder="Código o nombre" autocomplete="off"><small>${esc((findC(l[0])||{}).n||'')}</small></td>
      <td><input class="v" style="min-width:110px" data-ldc="t" value="${esc(l[1])}" inputmode="numeric"><small>${esc(terNom(idN(l[1])))}</small></td>
      <td class="n"><input class="v" data-ldc="d" value="${esc(l[2])}" inputmode="decimal"></td><td class="n"><input class="v" data-ldc="cr" value="${esc(l[3])}" inputmode="decimal"></td>
      <td><input class="v" style="text-align:left;min-width:160px" data-ldc="dt" value="${esc(l[4])}"></td><td><button class="sm" data-ldrm="${i}">Quitar</button></td></tr>`).join('')}
    <tr><td></td><td colspan="2"><b>Totales</b></td><td class="n"><b>${fm(T.d)}</b></td><td class="n"><b>${fm(T.c)}</b></td><td${Math.abs(dif)<0.01?'':' class="dif"'}>${Math.abs(dif)<0.01?(T.d?'Cuadra':''):'Diferencia '+fm(dif)}</td><td></td></tr></table></div>
    <div class="row"><button class="sm" id="ldadd">Agregar línea</button><button class="pri" id="ldok">Guardar comprobante</button><button id="ldno">Cancelar</button></div>
    ${N.msg?`<p class="note dif">${esc(N.msg)}</p>`:''}<p class="legend">${N.id?'Al editar se conservan el tipo y el número; la fecha debe seguir en el mismo mes.':''} El número se asigna al guardar, consecutivo por tipo en ${S.anio}. Cuentas: escriba código o nombre y elija de la lista.</p>`}
  else{F.hidden=true;F.innerHTML=''}
  /* libro del mes */
  const q=norm(LDF.q),L=LIB.comps.filter(x=>(!LDF.t||x.t===LDF.t)&&(!q||norm(`${x.t}-${x.n} ${x.det} ${x.ter} ${terNom(x.ter)}`).includes(q))).sort((p,r)=>p.f.localeCompare(r.f)||p.t.localeCompare(r.t)||p.n-r.n);
  let td=0,tc=0,na=0;for(const x of LIB.comps){if(x.anu){na++;continue}const T=ldTot(x);td+=T.d;tc+=T.c}
  $('#ldinfo').innerHTML=LIB.comps.length?`${LIB.comps.length.toLocaleString('es-CO')} comprobantes${na?` (${na} anulados, no suman)`:''} · Débitos ${fm(td)} · Créditos ${fm(tc)} · ${Math.abs(td-tc)<1?'Cuadra':'<span class="dif">No cuadra</span>'}`:`Todavía no hay comprobantes en ${MESL[MESV]} de ${S.anio}.`;
  $('#ldtipo').innerHTML=`<option value="">Todos</option>`+Object.entries(TCOMP).map(([c,t])=>`<option value="${c}"${c===LDF.t?' selected':''}>${c} · ${esc(t)}</option>`).join('');
  let h=L.length?`<tr><th>Comprobante</th><th>Fecha</th><th>Tercero</th><th>Detalle</th><th class="n">Débitos</th><th class="n">Créditos</th><th></th></tr>`:'';
  for(const x of L.slice(0,500)){const T=ldTot(x),op=LDF.op===x.id;
    const st=x.anu?' style="text-decoration:line-through;color:var(--mut)"':'',acc=x.anu?`<span class="legend">Anulado ${esc(new Date(x.anu.at).toLocaleDateString('es-CO'))}</span>`:(x.src==='xml'?'':`<button class="sm" data-lded="${esc(x.id)}">Editar</button>`)+` <button class="sm" data-ldan="${esc(x.id)}">Anular</button>`;
    h+=`<tr><td class="cas"${st}>${esc(x.t)}-${x.n}</td><td${st}>${esc(x.f)}</td><td${st}>${esc(x.ter)}${terNom(x.ter)?' · '+esc(terNom(x.ter)):''}</td><td${st}>${esc(x.det)}${x.src==='xml'?' <span class="legend">(XML)</span>':''}${x.ed&&x.ed.length?' <span class="legend">(editado)</span>':''}</td><td class="n"${st}>${fm(T.d)}</td><td class="n"${st}>${fm(T.c)}</td><td style="white-space:nowrap"><button class="sm" data-ldop="${esc(x.id)}">${x.l.length} líneas ${op?'▲':'▼'}</button> ${acc}</td></tr>`;
    if(op)h+=x.l.map(l=>`<tr style="background:var(--skybg)"><td></td><td class="cas">${esc(l[0])}</td><td>${esc(l[1])}${terNom(l[1])?' · '+esc(terNom(l[1])):''}</td><td>${esc((findC(l[0])||{}).n||'')}${l[4]?' · '+esc(l[4]):''}</td><td class="n">${l[2]?fm(l[2]):''}</td><td class="n">${l[3]?fm(l[3]):''}</td><td></td></tr>`).join('')}
  if(L.length>500)h+=`<tr><td colspan="7" class="legend">Se muestran 500 de ${L.length}. Use el filtro.</td></tr>`;
  $('#ldtab').innerHTML=h}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='ldnew'){ldNuevo();return}
  if(b.id==='ldadd'){ldLeerForm();LDN.l.push(['','','','','']);LDN.msg='';renderLibro();return}
  if(b.dataset.ldrm!==undefined){ldLeerForm();LDN.l.splice(+b.dataset.ldrm,1);if(LDN.l.length<2)LDN.l.push(['','','','','']);renderLibro();return}
  if(b.id==='ldok'){ldGuardar();return}
  if(b.id==='ldno'){LDN=null;renderLibro();return}
  if(b.dataset.lded){const x=LIB.comps.find(c=>c.id===b.dataset.lded);if(!x)return;const sv=v=>v?String(v).replace('.',','):'';
    LDN={id:x.id,t:x.t,n:x.n,f:x.f,ter:x.ter,det:x.det,l:x.l.map(l=>[l[0],l[1]===x.ter?'':l[1],sv(l[2]),sv(l[3]),l[4]||'']),msg:''};renderLibro();try{$('#ldform').scrollIntoView()}catch(e){}return}
  if(b.dataset.ldan){ldAnular(b.dataset.ldan);return}
  if(b.id==='ldxml'){ldXml();return}
  if(b.dataset.ldop){LDF.op=LDF.op===b.dataset.ldop?null:b.dataset.ldop;renderLibro()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ldtipo'){LDF.t=t.value;renderLibro();return}
  if(t.closest&&t.closest('#ldform')&&LDN){ldLeerForm();LDN.msg='';const a=document.activeElement,sel=a&&a.dataset&&(a.dataset.ldc||a.dataset.ldh)?[a.closest('tr')?a.closest('tr').dataset.ldl:'',a.dataset.ldc||'',a.dataset.ldh||'']:null;
    renderLibro();if(sel){const x=$('#ldform').querySelector(sel[1]?`tr[data-ldl="${sel[0]}"] [data-ldc="${sel[1]}"]`:`[data-ldh="${sel[2]}"]`);if(x)x.focus()}}});
document.addEventListener('input',e=>{if(e.target.id==='ldq'){LDF.q=e.target.value;renderLibro()}});
async function ldAnular(id){const x=LIB.comps.find(c=>c.id===id);if(!x||x.anu)return;
  if(!(await ask(`¿Anular ${x.t}-${x.n} (${x.det})? El número queda usado y el comprobante deja de sumar en los saldos. No se puede deshacer.`)))return;
  x.anu={at:Date.now(),por:ME.id||''};if(await saveLibro())$('#ldmsg').textContent=`${x.t}-${x.n} quedó anulado.`;else{delete x.anu;$('#ldmsg').textContent='No se pudo anular. Intente de nuevo.'}renderLibro()}
/* tarea 19: facturas XML codificadas del mes al libro */
const ldResto=(sin,dif)=>(sin?` ${sin} ${sin===1?'sigue':'siguen'} sin codificar (vea Mes › 2. Codificar).`:'')+(dif?` ${dif} ${dif===1?'tiene':'tienen'} diferencia por revisar en la codificación.`:'');
const ldLinXml=d=>asiento(d).map(r=>[r.cta,idN(d.nit),rr2(r.deb),rr2(r.cre),r.det]);
async function ldXml(){const msg=$('#ldmsg');msg.textContent='Revisando las facturas del mes…';
  if(LIB.k!==ldK()||!LIB.ok){const[n0,a0,m0]=ldK().split('|');try{await loadLibro(n0,+a0,+m0)}catch(e){}if(LIB.k!==ldK()||!LIB.ok){msg.textContent='No se pudo leer el libro del mes. Revise la conexión e intente de nuevo.';return}}
  if(!BASEP)await loadBase();const ya=new Map(LIB.comps.filter(x=>x.k).map(x=>[String(x.k).slice(0,20),x]));
  const D=XD.docs.filter(d=>d.y===S.anio&&d.m===MESV),nuevos={c:[],v:[]};let sin=0,dif=0,act=0,igual=0;
  for(const d of D){const C=ctas(d);if(C.falta){sin++;continue}const L=ldLinXml(d);if(L.some(l=>!l[0])){dif++;continue}
    const x=ya.get(String(d.k).slice(0,20));if(x){if(x.anu){igual++;continue}if(JSON.stringify(x.l)!==JSON.stringify(L)||x.f!==d.f){x.l=L;x.f=d.f;x.ed=(x.ed||[]).concat({at:Date.now(),por:ME.id||'',xml:1});act++}else igual++;continue}
    nuevos[d.dir==='v'?'v':'c'].push({d,L})}
  const tot=nuevos.c.length+nuevos.v.length;
  if(!tot&&!act){msg.textContent=`No hay facturas nuevas para pasar en ${MESL[MESV]}.`+(igual?` ${igual} ya ${igual===1?'estaba':'estaban'} en el libro.`:'')+ldResto(sin,dif);return}
  msg.textContent='Pasando facturas al libro…';const rango=[];
  try{for(const [dir,t] of [['c','FC'],['v','FV']]){const A=nuevos[dir].sort((p,q)=>p.d.f.localeCompare(q.d.f));if(!A.length)continue;let n0=await nextNum(t,A.length);rango.push(A.length===1?`${t}-${n0}`:`${t}-${n0} a ${t}-${n0+A.length-1}`);
      for(const {d,L} of A){const n=n0++;LIB.comps.push({id:t+'-'+n+'-'+Date.now().toString(36),t,n,f:d.f,ter:idN(d.nit),det:`${d.t} ${d.pf} ${dir==='v'?'a':'de'} ${d.nom}`.slice(0,200),l:L,k:d.k,src:'xml',por:ME.id||'',at:Date.now()})}}}
  catch(e){msg.textContent='No se pudo obtener la numeración. Revise la conexión e intente de nuevo.';return}
  const ok=await saveLibro();
  msg.textContent=ok?`Listo:${tot?` ${tot} ${tot===1?'factura pasó':'facturas pasaron'} al libro (${rango.join(', ')})${act?' y':''}`:''}${act?` ${act} ${act===1?'factura se actualizó':'facturas se actualizaron'} porque cambió su codificación`:''}.`+(igual?` ${igual} ya ${igual===1?'estaba':'estaban'}.`:'')+ldResto(sin,dif):'No se pudo guardar el libro en línea. Vuelva a intentar: no se duplicará nada.';
  if(!ok)await loadLibro(...ldK().split('|').map((v,i)=>i?+v:v));renderLibro()}

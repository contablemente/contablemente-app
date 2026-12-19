/* Contablemente App · Tareas 140 a 143: modo de conciliación, Tesorería (cobros y pagos), otras transacciones del banco y conciliación detallada.
   140 · Modo por empresa (se guarda con las reglas de bancos, '#gb'.modo): 'rapido' = caja como cuenta de paso (facturas contra 110505, conciliación rápida a caja);
         'detallado' = facturas contra 130505 / 220505, cobros y pagos en Tesorería con el banco, el extracto se compara con el libro y solo se codifican los gastos bancarios.
   141 · Tesorería: en cada tercero, "Registrar cobro" (RC) o "Registrar pago" (CE) con banco, fecha, valor y retenciones que le practicaron (cobros).
   142 · Bancos (detallado): por movimiento, "Traslado entre cuentas" u "Otra transacción" (préstamo, aporte, etc.) con comprobante CC; el traslado concilia también la otra cuenta.
   143 · Conciliación: emparejamiento automático (mismo valor y fecha ±5 días) entre el extracto y el libro, posibles diferencias de valor e informe en Excel. */
const tsModo=()=>{try{return(bgCfg().modo)||'rapido'}catch(e){return'rapido'}};
const tsDet=()=>tsModo()==='detallado';
async function tsSetModo(m){await banReg();const G=bgCfg();G.modo=m;G.rapida=m!=='detallado';banRegSave();
  PUC.def=PUC.def||{};PUC.def.c=PUC.def.c||{};PUC.def.v=PUC.def.v||{};if(m==='detallado'&&G.cpd!=='caja'){PUC.def.c.t='220505';PUC.def.v.t='130505'}else{PUC.def.c.t='110505';PUC.def.v.t='110505'}
  savePuc();document.body.classList.toggle('modet',m==='detallado')}
function tsModoHtml(){const m=tsModo();return`<div class="box" id="tsmodo" style="max-width:1100px;margin:8px 0"><b>Modo de conciliación de la empresa</b>
  <div class="row"><label class="chkl"><input type="radio" name="tsm" value="rapido"${m!=='detallado'?' checked':''}> <b>Rápido (caja):</b> facturas contra 110505 caja; cada mes se ajustan clientes y proveedores; el extracto se concilia en un comprobante y la diferencia va a caja</label></div>
  <div class="row"><label class="chkl"><input type="radio" name="tsm" value="detallado"${m==='detallado'?' checked':''}> <b>Detallado:</b> facturas contra 130505 clientes y 220505 proveedores; cobros y pagos en Tesorería con el banco; el extracto se compara con el libro y solo se codifican los gastos bancarios</label></div>
  ${m==='detallado'?`<div class="row" style="margin-left:28px"><span>Contrapartida de las facturas:</span> <label class="chkl"><input type="radio" name="tscp" value="cxc"${(bgCfg().cpd||'cxc')!=='caja'?' checked':''}> 130505 clientes y 220505 proveedores</label> <label class="chkl"><input type="radio" name="tscp" value="caja"${bgCfg().cpd==='caja'?' checked':''}> 110505 caja</label></div>`:''}
  <p class="legend">El cambio aplica a las facturas que se codifiquen desde ahora; las que ya están en el libro no se tocan. Las cuentas se pueden cambiar en Codificar (cuentas por defecto) y en Tesorería › Contrapartida de las facturas.</p></div>`}
document.addEventListener('change',async e=>{const t=e.target;if(t&&t.name==='tscp'){await banReg();bgCfg().cpd=t.value;await tsSetModo('detallado');await tsFicha();const m=$('#tsmodo');if(m)m.insertAdjacentHTML('beforeend',`<p class="note">Contrapartida de las facturas: ${t.value==='caja'?'110505 caja':'130505 clientes y 220505 proveedores'}. Aplica a las facturas que se codifiquen desde ahora.</p>`);return}if(t&&t.name==='tsm'){await tsSetModo(t.value);if(VIEW==='banco')renderBanco();if(VIEW==='empresa')await tsFicha();const m=$('#tsmodo');if(m)m.insertAdjacentHTML('beforeend',`<p class="note" id="tsmmsg">Modo ${t.value==='detallado'?'detallado':'rápido'} guardado.</p>`)}});
async function tsFicha(){if(VIEW!=='empresa')return;try{await banReg()}catch(e){}const v=$('#v-empresa');if(!v)return;const o=$('#tsmodo');if(o)o.remove();v.insertAdjacentHTML('beforeend',tsModoHtml())}
(function(){const st=document.createElement('style');st.textContent=`body.modet #bnlib{display:none}body.modet #bgrap{display:none}body.modet label:has(#bgrap){display:none}`;document.head.appendChild(st)})();
setTimeout(()=>{const o=window.renderNav;if(typeof o==='function')window.renderNav=function(...a){const r=o.apply(this,a);try{if(VIEW==='empresa')setTimeout(tsFicha,50);document.body.classList.toggle('modet',tsDet())}catch(e){}return r}},0);

/* ---------- comprobante en un mes cualquiera ---------- */
async function tsComp(f,t,det,L,k,ter,src){const m=+f.slice(5,7),a=S.anio,n=S.cfg.nit,mv=MESV;if(+f.slice(0,4)!==a)return{err:'La fecha debe ser del año '+a};
  if(typeof mesCerrado==='function'&&mesCerrado(m))return{err:MESL[m]+' está cerrado'};for(const l of L)if(!findC(l[0]))return{err:`La cuenta ${l[0]} no está en el plan de cuentas`};
  const d=rr2(L.reduce((s,l)=>s+(+l[2]||0)-(+l[3]||0),0));if(Math.abs(d)>=0.01)return{err:'El comprobante no cuadra'};let x;
  try{MESV=m;await loadLibro(n,a,m);const num=await nextNum(t);x={id:t+'-'+num+'-'+Date.now().toString(36),t,n:num,f,ter:idN(ter||''),det,l:L.map(l=>[l[0],idN(l[1]||''),rr2(+l[2]||0),rr2(+l[3]||0),l[4]||det]),k,src:src||'tesoreria',por:ME.id||'',at:Date.now()};LIB.comps.push(x);
    if(!(await saveLibro()))return{err:'No se pudo guardar el libro'}}finally{MESV=mv;try{await loadLibro(n,a,MESV)}catch(e){}}
  return{ok:1,x,nom:x.t+'-'+x.n,m}}
function tsBancos(){const cs=banCtas(),L=(typeof bcLista==='function'?bcLista():[]);return cs.map(([c,n])=>{const b=L.find(x=>x.cta===c);return`<option value="${esc(c)}"${b?' selected':''}>${esc(c)} · ${esc(n)}${b?` (${esc(b.b||'')} ${esc(String(b.num||'').slice(-4))})`:''}</option>`}).join('')}

/* ---------- 141 · Tesorería: cobros y pagos ---------- */
let TSO='';
function tsForm(o){const cxc=CAF.dir==='v',hoy=new Date().toISOString().slice(0,10),f=hoy.slice(0,4)===String(S.anio)?hoy:`${S.anio}-${mm(MESV)}-${String(new Date(S.anio,MESV,0).getDate()).padStart(2,'0')}`;
  return`<tr class="tsform"><td colspan="9"><div class="box" style="margin:4px 0;background:#f4f7fd"><b>${cxc?'Registrar cobro de':'Registrar pago a'} ${esc(o.nom)}</b> <small>saldo ${fm(o.sal)}</small>
    <div class="row"><label>${cxc?'Entra a':'Sale de'} la cuenta <select id="tsbco">${tsBancos()}</select></label><label>Fecha <input type="date" id="tsfec" value="${f}"></label>
    <label>Valor ${cxc?'recibido en el banco':'pagado'} <input id="tsval" inputmode="decimal" value="${rr2(Math.max(0,o.sal))}" style="width:130px"></label>
    ${cxc?`<label>Retención en la fuente que le practicaron <input id="tsrf" inputmode="decimal" value="0" style="width:110px"></label><label>ReteIVA <input id="tsri" inputmode="decimal" value="0" style="width:100px"></label><label>ReteICA <input id="tsrc" inputmode="decimal" value="0" style="width:100px"></label>`:''}
    <button class="pri" id="tsok" data-keep="1" data-t="${esc(o.t)}">${cxc?'Crear recibo de caja (RC)':'Crear comprobante de egreso (CE)'}</button><button class="sm" id="tsno" data-keep="1">Cancelar</button></div>
    <p class="legend">Se abona a las facturas más antiguas del tercero. ${cxc?'Las retenciones van a 135515, 135517 y 135518 (anticipos de impuestos) y también disminuyen la cuenta por cobrar.':''}</p><p class="note" id="tsmsg"></p></div></td></tr>`}
async function tsRegistrar(t){const cxc=CAF.dir==='v',msg=$('#tsmsg'),c=$('#tsbco').value,f=$('#tsfec').value,v=rr2(banNum($('#tsval').value)),rf=cxc?rr2(banNum($('#tsrf').value)):0,ri=cxc?rr2(banNum($('#tsri').value)):0,rc=cxc?rr2(banNum($('#tsrc').value)):0;
  if(!c||!f||!(v>0)){msg.textContent='Escriba la cuenta, la fecha y el valor.';return}
  const cta=(caPre()[0]||(cxc?'1305':'2205')),C=planAll().filter(x=>x.c.startsWith(cta)&&x.c.length>=6&&!x.ina).map(x=>x.c),cc=C.includes(cxc?'130505':'220505')?(cxc?'130505':'220505'):(C[0]||(cxc?'130505':'220505'));
  const tot=rr2(v+rf+ri+rc),nom=terNom(t)||t,det=(cxc?'Cobro a ':'Pago a ')+nom;let L;
  if(cxc)L=[[c,t,v,0,det],...(rf?[['135515',t,rf,0,'Retención en la fuente que nos practicaron']]:[]),...(ri?[['135517',t,ri,0,'ReteIVA que nos practicaron']]:[]),...(rc?[['135518',t,rc,0,'ReteICA que nos practicaron']]:[]),[cc,t,0,tot,det]];
  else L=[[cc,t,v,0,det],[c,t,0,v,det]];
  const r=await tsComp(f,cxc?'RC':'CE',det,L,'TES|'+t+'|'+Date.now(),t,'tesoreria');
  if(r.err){msg.textContent='No se hizo: '+r.err;return}TSO='';await renderCartera();const m=$('#cainfo');if(m)m.textContent=`Se creó ${r.nom} en ${MESL[r.m]}: ${fm(tot)} ${cxc?'cobrados a':'pagados a'} ${nom} por ${c}.`+(r.m>MESV?' Para verlo reflejado en el saldo, ponga el mes del encabezado en '+MESL[r.m]+'.':'')}
setTimeout(()=>{const o=window.renderCartera;if(typeof o!=='function')return;window.renderCartera=async function(...a){const r=await o.apply(this,a);try{await tsDecor()}catch(e){console.log('tesoreria',e)}return r}},0);
async function tsDecor(){if(VIEW!=='cartera')return;const T=$('#catab');if(!T)return;const cxc=CAF.dir==='v';const {R}=await caCalc();
  T.querySelectorAll('[data-caopen]').forEach(b=>{if(b.parentElement.querySelector('[data-tsreg]'))return;const t=b.dataset.caopen;b.insertAdjacentHTML('beforebegin',`<button class="sm" data-keep="1" data-tsreg="${esc(t)}">${cxc?'Registrar cobro':'Registrar pago'}</button> `)});
  if(TSO){const o=R.find(x=>x.t===TSO),b=[...T.querySelectorAll('[data-tsreg]')].find(z=>z.dataset.tsreg===TSO);if(o&&b){const tr=b.closest('tr');tr.insertAdjacentHTML('afterend',tsForm(o))}}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tsreg],#tsok,#tsno');if(!b)return;
  if(b.dataset.tsreg!==undefined){TSO=TSO===b.dataset.tsreg?'':b.dataset.tsreg;renderCartera();return}
  if(b.id==='tsno'){TSO='';renderCartera();return}
  if(b.id==='tsok'){b.disabled=true;tsRegistrar(b.dataset.t).finally(()=>{const z=$('#tsok');if(z)z.disabled=false})}});

/* ---------- 142 · Bancos: traslados y otras transacciones (modo detallado) ---------- */
let TSX='';
function tsMovForm(x){const cs=banCtas().filter(([c])=>c!==BF.cta);return`<tr class="tsmf"><td colspan="12"><div class="box" style="margin:4px 0;background:#f4f7fd"><b>${x.v>0?'Entrada':'Salida'} de ${fm(Math.abs(x.v))} · ${esc(x.f)} · ${esc(x.d)}</b>
  <div class="row"><label><input type="radio" name="tsxt" value="tr" checked> Traslado ${x.v>0?'desde':'hacia'} otra cuenta propia</label><select id="tsxb">${cs.map(([c,n])=>`<option value="${esc(c)}">${esc(c)} · ${esc(n)}</option>`).join('')}</select></div>
  <div class="row"><label><input type="radio" name="tsxt" value="ot"> Otra transacción (préstamo, aporte de socios, devolución…): cuenta</label><input id="tsxc" list="puclist" placeholder="Ej. 210505" style="width:120px"><label>Tercero (NIT) <input id="tsxt3" inputmode="numeric" style="width:120px"></label></div>
  <div class="row"><button class="pri" id="tsxok" data-keep="1" data-id="${esc(x.id)}">Crear comprobante contable (CC)</button><button class="sm" id="tsxno" data-keep="1">Cancelar</button></div><p class="note" id="tsxmsg"></p></div></td></tr>`}
async function tsMovCrear(id){const msg=$('#tsxmsg'),D=BANM.m[MESV]||{},c=BF.cta,E=D[c],x=E&&E.mov.find(y=>y.id===id);if(!x)return;const tipo=(document.querySelector('input[name=tsxt]:checked')||{}).value,v=rr2(Math.abs(x.v));
  let otra,ter='',det;if(tipo==='tr'){otra=$('#tsxb').value;det=`Traslado ${x.v>0?'desde '+otra+' a '+c:'de '+c+' a '+otra}`}else{otra=String($('#tsxc').value||'').replace(/\D/g,'');ter=idN($('#tsxt3').value);det=(x.d||'Transacción bancaria').slice(0,120)}
  if(!otra||!findC(otra)){msg.textContent='Elija una cuenta que exista en el plan de cuentas.';return}
  const L=x.v>0?[[c,ter,v,0,det],[otra,ter,0,v,det]]:[[otra,ter,v,0,det],[c,ter,0,v,det]];
  const r=await tsComp(x.f,'CC',det,L,'BCC|'+c+'|'+x.id,ter,'banco-cc');if(r.err){msg.textContent='No se hizo: '+r.err;return}
  x.cx=r.x.id+'#'+r.x.l.findIndex(l=>l[0]===c);let extra='';
  if(tipo==='tr'){const E2=D[otra];const y=E2&&(E2.mov||[]).find(z=>!z.cx&&Math.abs(z.v+x.v)<0.01&&Math.abs((new Date(z.f)-new Date(x.f))/864e5)<=3);if(y){y.cx=r.x.id+'#'+r.x.l.findIndex(l=>l[0]===otra);extra=' El movimiento de la otra cuenta también quedó conciliado.'}}
  await banSave(MESV);TSX='';await renderBanco();const z=$('#bnmsg');if(z)z.textContent=`Se creó ${r.nom}.${extra}`}
function tsBancoDecor(){if(VIEW!=='banco'||!tsDet())return;const D=BANM.m[MESV]||{},E=D[BF.cta];if(!E)return;
  for(const x of E.mov||[]){const i=[...document.querySelectorAll('#bntab [data-bnc][data-f="cta"]')].find(z=>z.dataset.bnc===x.id);if(!i)continue;const tr=i.closest('tr');
    if(!x.cx&&bgClase(x.d,x.v)===''&&!tr.querySelector('[data-tsx]'))i.closest('td').insertAdjacentHTML('beforeend',` <button class="sm" data-keep="1" data-tsx="${esc(x.id)}" title="Traslado u otra transacción con comprobante contable">CC</button>`);
    if(TSX===x.id&&!tr.nextElementSibling?.classList.contains('tsmf'))tr.insertAdjacentHTML('afterend',tsMovForm(x))}}
setTimeout(()=>{const o=window.renderBanco;if(typeof o!=='function')return;window.renderBanco=function(...a){const r=o.apply(this,a);const go=()=>{try{tsBancoDecor()}catch(x){console.log('tesoreria',x)}};if(r&&r.then)r.then(go,go);else go();return r}},0);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tsx],#tsxok,#tsxno');if(!b)return;
  if(b.dataset.tsx){TSX=TSX===b.dataset.tsx?'':b.dataset.tsx;renderBanco();return}if(b.id==='tsxno'){TSX='';renderBanco();return}
  if(b.id==='tsxok'){b.disabled=true;tsMovCrear(b.dataset.id)}});

/* ---------- 143 · Conciliación detallada: emparejamiento automático, diferencias e informe ---------- */
async function tsEmparejar(){const R=CONCD||await concCalc(),usados=new Set(),cambios={};let n=0;
  const A=R.A.filter(y=>!y.x.cx&&!(y.x.split)),B=R.B.slice();
  for(const y of A){let best=null,bd=99;for(const z of B){if(usados.has(z.o.id+'#'+z.i))continue;if(Math.abs(z.v-y.x.v)>=1)continue;const dd=Math.abs((new Date(z.o.f)-new Date(y.x.f))/864e5);if(dd<=5&&dd<bd){bd=dd;best=z}}
    if(best){usados.add(best.o.id+'#'+best.i);y.x.cx=best.o.id+'#'+best.i;cambios[y.m]=1;n++}}
  for(const m in cambios)await banSave(+m);return n}
function tsDifs(R){const out=[],nit=s=>(String(s||'').match(/\d{6,10}/g)||[]);for(const y of R.A){const ns=nit(y.x.d);for(const z of R.B){if(Math.sign(z.v)!==Math.sign(y.x.v)||Math.abs(z.v-y.x.v)<1)continue;const dd=Math.abs((new Date(z.o.f)-new Date(y.x.f))/864e5);if(dd>7)continue;
    const t=String(z.o.l[z.i][1]||z.o.ter||'');if(t&&ns.some(n=>t.startsWith(n)||n.startsWith(t)))out.push({y,z})}}return out}
async function tsConcDecor(){if(VIEW!=='conc'||!CONCD)return;const v=$('#v-conc');let b=$('#tscbox');if(!b){const ref=$('#cores');if(!ref)return;ref.closest('.scroll').insertAdjacentHTML('afterend','<div class="box" id="tscbox" style="max-width:1240px;margin:10px 0"></div>');b=$('#tscbox')}
  const R=CONCD,D=tsDifs(R);
  b.innerHTML=`<div class="row"><button class="pri" id="tscemp" data-keep="1">Emparejar automáticamente</button><button class="sm" id="tscxls" data-keep="1">Descargar informe de conciliación (Excel)</button></div>
    <p class="legend">Empareja cada movimiento del extracto con un registro del libro en esta cuenta (recibos, egresos, comprobantes, nómina) del mismo valor y fecha cercana (±5 días). Lo que quede son las partidas conciliatorias.${tsDet()?' En el modo detallado, lo que esté en el banco y no en el libro se registra en Tesorería (cobros y pagos) o con "CC" en Bancos (traslados, préstamos y otras transacciones).':''}</p>
    ${D.length?`<h3>Posibles diferencias de valor (${D.length})</h3><div class="scroll"><table><tr><th>Movimiento del banco</th><th class="n">Valor banco</th><th>Registro del libro</th><th class="n">Valor libro</th><th class="n">Diferencia</th></tr>${D.map(({y,z})=>`<tr><td>${esc(y.x.f)} · ${esc(y.x.d)}</td><td class="n">${fm(y.x.v)}</td><td>${esc(z.o.t)}-${z.o.n} · ${esc(z.o.f)}</td><td class="n">${fm(z.v)}</td><td class="n dif">${fm(y.x.v-z.v)}</td></tr>`).join('')}</table></div>`:''}
    <p class="note" id="tscmsg"></p>`}
async function tsInforme(){const R=CONCD;if(!R||!(await needX()))return;const dl=await claude.use('downloads').catch(()=>null);const m=$('#tscmsg');if(!dl){if(m)m.textContent='La descarga no está disponible en esta vista.';return}
  const c=CONC.cta,n=(findC(c)||{}).n||'',A=[[`Conciliación bancaria · ${S.cfg.razon||''} · NIT ${S.cfg.nit}`],[`Cuenta ${c} ${n} · corte ${MESL[MESV]} de ${S.anio}`],[],
    ['Saldo según extracto',R.ext===null?'':R.ext],['(+) Registros del libro que no aparecen en el banco (consignaciones y cobros en tránsito)',rr2(R.B.filter(z=>z.v>0).reduce((s,z)=>s+z.v,0))],['(−) Registros del libro que no aparecen en el banco (pagos en tránsito)',rr2(R.B.filter(z=>z.v<0).reduce((s,z)=>s+z.v,0))],
    ['(−/+) Movimientos del banco que no están en el libro',rr2(-R.sA)],['Saldo en libros',R.lib],['Diferencia sin explicar',R.dif===null?'':R.dif],[],['MOVIMIENTOS DEL BANCO QUE NO ESTÁN EN EL LIBRO'],['Mes','Fecha','Descripción','Valor'],
    ...R.A.map(y=>[MES[y.m],y.x.f,y.x.d,y.x.v]),[],['REGISTROS DEL LIBRO QUE NO APARECEN EN EL BANCO'],['Comprobante','Fecha','Detalle','Valor'],...R.B.map(z=>[`${z.o.t}-${z.o.n}`,z.o.f,z.o.det,z.v]),[],['CONCILIADOS EN EL MES'],['Fecha','Movimiento','Valor','Cruzado con'],...R.cruz.map(y=>[y.x.f,y.x.d,y.x.v,String(y.x.cx).replace(/^BGB:/,'').split('#')[0].split('-').slice(0,2).join('-')])];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'Conciliación');const buf=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  await dl.save({filename:`Conciliacion ${c} ${S.anio}-${mm(MESV)}.xlsx`,data:new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})});if(m)m.textContent='Informe entregado.'}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#tscemp,#tscxls');if(!b)return;
  if(b.id==='tscemp'){b.disabled=true;const n=await tsEmparejar();await renderConc();const m=$('#tscmsg');if(m)m.textContent=n?`Se emparejaron ${n} movimiento${n===1?'':'s'} con el libro.`:'No se encontraron más parejas del mismo valor y fecha cercana.';return}
  if(b.id==='tscxls')tsInforme()});
setTimeout(()=>{const o=window.renderConc;if(typeof o!=='function')return;window.renderConc=async function(...a){const r=await o.apply(this,a);try{await tsConcDecor();
    if(tsDet())document.querySelectorAll('#coa td').forEach(td=>{if(/Codificarlo en Extractos|Pasarlo al libro en Extractos/.test(td.textContent))td.textContent='Registrarlo en Tesorería (cobro o pago) o con "CC" en Bancos'})}catch(x){console.log('tesoreria',x)}return r}},0);

/* Tarea 144: nombre del tercero (de los XML o del listado DIAN si no está en Terceros) y vista de facturas pagadas (contra caja)
   para cambiarlas a por cobrar (130505) o por pagar (220505); usa el mismo cambio de contrapartida de "Contrapartida de las facturas". */
let TSNOM=null;
function tsNomAlt(t){t=idN(t);if(!t)return'';if(!TSNOM){TSNOM={};try{for(const d of XD.docs)if(d.nit&&d.nom&&!TSNOM[idN(d.nit)])TSNOM[idN(d.nit)]=d.nom}catch(e){}try{for(const d of (S.dian&&S.dian.docs)||[])if(d.nit&&d.nom&&!TSNOM[idN(d.nit)])TSNOM[idN(d.nit)]=d.nom}catch(e){}setTimeout(()=>{TSNOM=null},60000)}return TSNOM[t]||''}
let TSPAG=false;const TSSEL=new Set();
function tsPagadas(){const dir=CAF.dir,q=norm(CAF.q||''),cxc=dir==='v';return XD.docs.filter(d=>d.dir===dir&&d.y===S.anio&&d.m<=MESV&&!d.neg).filter(d=>{let t='';try{t=ctas(d).t||''}catch(e){}return/^1105/.test(t)})
  .filter(d=>{const nm=d.nom||terNom(idN(d.nit))||'';return!q||norm(nm).includes(q)||String(d.nit).includes(q)||norm(d.pf).includes(q)}).sort((a,b)=>b.f.localeCompare(a.f))}
async function tsPagRender(){if(VIEW!=='cartera')return;const T=$('#catab');if(!T)return;let bt=$('#tspagbtn');const cxc=CAF.dir==='v';
  if(!bt){const r=$('#caq');if(r)r.closest('label').insertAdjacentHTML('afterend',' <button class="sm" data-keep="1" id="tspagbtn"></button>');bt=$('#tspagbtn')}
  if(bt)bt.textContent=TSPAG?'Volver a los saldos':`Ver facturas pagadas (contra caja)`;if(!TSPAG)return;
  const L=tsPagadas(),cta=cxc?'130505':'220505';
  T.innerHTML=`<tr><th><input type="checkbox" id="tspall"></th><th>Documento</th><th>Fecha</th><th>${cxc?'Cliente':'Proveedor'}</th><th class="n">Valor</th><th>Contrapartida</th></tr>`+
    (L.length?L.map(d=>`<tr><td><input type="checkbox" data-tspk="${esc(d.k)}"${TSSEL.has(d.k)?' checked':''}></td><td>${esc(d.pf)}</td><td>${esc(d.f)}</td><td><b>${esc(d.nom||terNom(idN(d.nit))||'')}</b><small style="display:block">NIT ${esc(d.nit)}</small></td><td class="n">${fm(d.tot)}</td><td>${esc((()=>{try{return ctas(d).t}catch(e){return''}})())} caja</td></tr>`).join(''):`<tr><td colspan="6">No hay facturas ${cxc?'emitidas':'recibidas'} contra caja hasta ${esc(MESL[MESV])}${CAF.q?' con esa búsqueda':''}.</td></tr>`);
  $('#cainfo').innerHTML=`Facturas ${cxc?'de venta':'de compra'} registradas contra caja (se toman como ${cxc?'cobradas':'pagadas'}) hasta ${esc(MESL[MESV])}: ${L.length}. Marque las que todavía ${cxc?'no le han pagado':'no ha pagado'} y pulse <button class="pri" data-keep="1" id="tspcam">Cambiar a ${cxc?'por cobrar':'por pagar'} (${cta})</button> <span id="tspmsg"></span>`}
setTimeout(()=>{const o=window.renderCartera;if(typeof o!=='function')return;window.renderCartera=async function(...a){if(TSPAG){await tsPagRender();return}const r=await o.apply(this,a);try{await tsPagRender()}catch(e){console.log('tesoreria',e)}return r}},0);
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#tspagbtn,#tspcam');if(!b)return;
  if(b.id==='tspagbtn'){TSPAG=!TSPAG;TSSEL.clear();TSO='';renderCartera();return}
  if(b.id==='tspcam'){const L=tsPagadas().filter(d=>TSSEL.has(d.k)),cxc=CAF.dir==='v';if(!L.length){$('#tspmsg').textContent='Marque al menos una factura.';return}b.disabled=true;
    await cxAplicar(L,cxc?'130505':'220505',`Cambiadas a ${cxc?'por cobrar':'por pagar'}`);const t=($('#cxmsg')||{}).textContent||'';TSSEL.clear();await renderCartera();const m=$('#tspmsg');if(m)m.textContent=t}});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;if(t.dataset&&t.dataset.tspk!==undefined){if(t.checked)TSSEL.add(t.dataset.tspk);else TSSEL.delete(t.dataset.tspk);return}
  if(t.id==='tspall'){document.querySelectorAll('[data-tspk]').forEach(x=>{x.checked=t.checked;if(t.checked)TSSEL.add(x.dataset.tspk);else TSSEL.delete(x.dataset.tspk)})}});

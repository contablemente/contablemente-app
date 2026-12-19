/* Tareas 70 a 72 (Administración, solo administrador):
   70. Honorarios y cobros por cliente: tarifas separadas (asesoría contable mensual, bimestral o anual en SIMPLE; presentación de IVA; declaración anual 260 o 110; exógena),
       servicios adicionales, pagos, saldo y meses en mora. Resumen de todos los clientes.
   71. Pendientes del cliente (documentos o información que debe entregar): los ve el equipo y salen en Mi Contablemente.
   72. Contrato de prestación de servicios con el formato de Contablemente (Drive), con las actividades y honorarios del cliente.
   Datos: empresas/{nit}/admin/cobros y app/admin (datos del contratista y lista de servicios adicionales). */
const ADMIN=()=>ME.rol==='admin'||!db;
const CATDEF=[{c:'Creación de empresa',d:'RUT y gestión de resolución de facturación',v:300000},{c:'Afiliación a seguridad social',d:'Por empresa o empleado: EPS, ARL y caja de compensación',v:100000},
  {c:'Certificado de ingresos',d:'Para personas naturales',v:150000},{c:'Inventario',d:'Diagnóstico de productos, sistema de costeo e inventario físico',v:0,cot:1},{c:'Asesoría adicional',d:'Por hora, temas diferentes al contrato',v:200000}];
const CACTS=[['param','Parametrización del software del cliente: resolución de facturación electrónica, documento soporte y nómina electrónica; actualización del RUT (correo y contador); correo para efectos tributarios; carpeta en Drive y calendario tributario; grupo de WhatsApp con atención de lunes a viernes de 8:00 a. m. a 5:00 p. m.'],
  ['reun','Reuniones con EL CONTRATANTE una vez cada bimestre ({reun} reuniones al año), programadas según la disponibilidad de las partes.'],
  ['fv','Elaboración de facturas de venta y verificación de eventos.'],
  ['digit','Digitalización de facturas de compra y envío de eventos. Nota: depende del software del cliente; al finalizar el mes EL CONTRATANTE enviará un correo con las facturas que se deben aceptar, mínimo tres días hábiles antes del cierre; si no lo envía, se entiende que todas las facturas a crédito serán aceptadas.'],
  ['ds','Digitalización de documentos soporte en el software de EL CONTRATANTE, con los soportes que este comparta en la carpeta destinada, en los periodos y horarios establecidos.'],
  ['rc','Elaboración de recibos de caja y comprobantes de egreso con los soportes de pagos emitidos y recibidos que EL CONTRATANTE comparta en la carpeta destinada.'],
  ['nom','Nómina: liquidación del pago mensual, prestaciones sociales, cesantías, intereses de cesantías, prima y vacaciones para un máximo de {emp} empleados. Las afiliaciones a seguridad social y los empleados adicionales tienen cargo adicional.'],
  ['banc','Conciliación bancaria con los soportes suministrados, para un máximo de {ctas} cuentas entre ahorros, corrientes, créditos y otras formas de pago. Las cuentas adicionales tienen recargo.'],
  ['imp','Elaboración y presentación de {imps}, de acuerdo con el régimen de EL CONTRATANTE y en las fechas que fijan las normas tributarias.'],
  ['eeff','Estados financieros: estado de resultados, estado de situación financiera, estado de cambios en el patrimonio y estado de flujos de efectivo, según el grupo NIIF de EL CONTRATANTE.'],
  ['cert','Certificados de participación accionaria, de pagos parafiscales y certificación de estados financieros, entregados dos días hábiles después de su solicitud.'],
  ['renta','Información exógena y declaración de renta del año.']];
let ADM={k:'',d:null,app:null,todos:null};
const admK=()=>S.cfg.nit;
async function admLoad(){const k=admK();if(ADM.k===k&&ADM.d)return;ADM.k=k;ADM.d={tarifa:{tipo:'smmlv',n:1,valor:0,desde:S.anio+'-01',mesAdic:true,mesAdicMes:4},adic:[],pagos:[],contrato:{}};
  try{const x=db?await dget('empresas/'+k+'/admin/cobros'):lsGet('rst-cob-'+k);const j=x&&(x.json?JSON.parse(x.json):x);if(j)Object.assign(ADM.d,j)}catch(e){}
  if(!ADM.app){ADM.app={contratista:{},catalogo:CATDEF.slice()};try{const x=db?await dget('app/admin'):lsGet('rst-appadm');const j=x&&(x.json?JSON.parse(x.json):x);if(j)Object.assign(ADM.app,j)}catch(e){}}}
async function admSave(){const k=admK();if(!db){lsSet('rst-cob-'+k,ADM.d);return true}try{await db.doc('empresas/'+k+'/admin/cobros').set({json:JSON.stringify(ADM.d),at:Date.now()});ADM.todos=null;return true}catch(e){st('No se pudo guardar en línea');return false}}
async function admSaveApp(){if(!db){lsSet('rst-appadm',ADM.app);return true}try{await db.doc('app/admin').set({json:JSON.stringify(ADM.app),at:Date.now()});return true}catch(e){st('Solo el administrador puede cambiar estos datos');return false}}
const smm=a=>((typeof NOMP!=='undefined'&&(NOMP[a]||NOMP[2026]))||{smmlv:0}).smmlv;
const tarMes=(T,a)=>T.tipo==='smmlv'?Math.round((+T.n||0)*smm(a)):(+T.valor||0);
/* tarifas separadas: asesoría contable, presentación de IVA, declaración anual (260 en SIMPLE, 110 en ordinario) y exógena */
const TPER={m:'Mensual',b:'Bimestral',a:'Anual'};
function tarNorm(D){if(D.tar)return D.tar;const o=D.tarifa||{tipo:'smmlv',n:1,valor:0,desde:'',mesAdic:true,mesAdicMes:4};
  D.tar={desde:o.desde||'',ase:{tipo:o.tipo||'smmlv',n:o.n??1,valor:o.valor||0,per:'m',mes:1,on:true},iva:{tipo:'valor',n:0,valor:0,on:false,mes:2},
    anual:{tipo:o.tipo||'smmlv',n:o.n??1,valor:o.valor||0,mes:+o.mesAdicMes||4,on:!!o.mesAdic},exo:{tipo:'valor',n:0,valor:0,mes:4,on:false}};return D.tar}
function tarCtx(T){if(!S||!S.cfg||ADM.k!==S.cfg.nit)return;const R=(S.cfg.cal&&S.cfg.cal.resp)||[];T.reg=(FICHA.regimen||'simple')==='simple'?'simple':'ordinario';
  T.ivaPer=T.reg==='simple'?'b':((S.cfg.cal&&S.cfg.cal.ivaPer)==='c'?'c':'b');T.ivaOk=!R.length||R.includes('48');if(T.reg!=='simple')T.ase.per='m'}
const tAnualN=T=>T.reg==='ordinario'?'Declaración de renta (110)':'Declaración anual SIMPLE (260)'+(T.anual&&T.anual.conExo?' + exógena':'');
const tAseN=T=>T.reg==='simple'&&(T.ase.per||'m')==='b'?'Anticipo SIMPLE (por bimestre presentado)':'Asesoría contable';
const ivaAnual=T=>T.reg==='simple';
function tarCargos(T,a,m){const out=[],v=C=>tarMes(C,a);
  if(T.ase.on!==false){const p=T.ase.per||'m';if(p==='m')out.push({c:'Asesoría contable '+MESL[m],v:v(T.ase)});else if(p==='b'){const fin=m===1?12:m-1;if(fin%2===0)out.push({c:`${T.reg==='simple'?'Anticipo SIMPLE':'Asesoría contable'} bimestre ${fin/2} de ${m===1?a-1:a}`,v:v(T.ase)})}else if(p==='a'&&+T.ase.mes===m)out.push({c:'Asesoría contable anual',v:v(T.ase)})}
  if(T.iva.on&&T.ivaOk!==false&&ivaAnual(T)){if(+(T.iva.mes||2)===m)out.push({c:`Declaración anual de IVA ${a-1} (300)`,v:v(T.iva)})}
  else if(T.iva.on&&T.ivaOk!==false){const fin=m===1?12:m-1,n=T.ivaPer==='c'?4:2;if(fin%n===0){const k=fin/n,ay=m===1?a-1:a;out.push({c:`Presentación IVA ${n===4?'cuatrimestre':'bimestre'} ${k} de ${ay}`,v:v(T.iva)})}}
  if(T.anual.on&&+T.anual.mes===m)out.push({c:tAnualN(T),v:v(T.anual)});
  if(T.exo.on&&!(T.reg==='simple'&&T.anual.conExo)&&+T.exo.mes===m)out.push({c:'Información exógena',v:v(T.exo)});return out}
const tarResumen=T=>{const a=S.anio,p=[];if(T.ase.on!==false)p.push(`${T.reg==='simple'&&(T.ase.per||'m')==='b'?'Anticipo':'Asesoría'} ${fm(tarMes(T.ase,a))} ${(TPER[T.ase.per||'m']||'').toLowerCase()}`);if(T.iva.on)p.push(`IVA ${fm(tarMes(T.iva,a))} ${ivaAnual(T)?'anual':'por declaración'}`);if(T.anual.on)p.push(`${T.reg==='ordinario'?'Renta':'Anual 260'+(T.anual.conExo?' + exógena':'')} ${fm(tarMes(T.anual,a))}`);if(T.exo.on&&!(T.reg==='simple'&&T.anual.conExo))p.push(`Exógena ${fm(tarMes(T.exo,a))}`);return p.join(' · ')||'Sin tarifas'};
/* estado de cuenta del año: cargos por mes, pagos aplicados del más antiguo al más reciente */
function admCuenta(D,a){const T=tarNorm(D),[dy,dm]=String(T.desde||a+'-01').split('-').map(Number),hoy=new Date(),hasta=a<hoy.getFullYear()?12:a>hoy.getFullYear()?0:hoy.getMonth()+1,R=[];
  for(let m=1;m<=12;m++){const k=a+'-'+mm(m),car=[];if(D.fuenteCobro==='fact'){for(const x of ((D.auto&&D.auto.fact)||[]))if(String(x.f).slice(0,7)===k)car.push({c:`${x.t} ${x.doc}`,v:x.v,auto:1})}else if((a>dy||(a===dy&&m>=dm))&&m<=hasta)car.push(...tarCargos(T,a,m));
    for(const x of D.adic||[])if(x.f===k)car.push({c:x.c,v:+x.v||0,id:x.id});R.push({m,k,car,cargo:car.reduce((s,x)=>s+x.v,0)})}
  const pag=(D.pagos||[]).concat(((D.auto&&D.auto.pag)||[]).map(x=>Object.assign({auto:1},x))).sort((x,y)=>String(x.f).localeCompare(String(y.f))).filter(p=>String(p.f).startsWith(String(a))),tp=pag.reduce((s,p)=>s+(+p.v||0),0),tc=R.reduce((s,r)=>s+r.cargo,0);let resto=tp,mora=0;
  for(const r of R){const cub=Math.min(resto,r.cargo);resto-=cub;r.debe=r.cargo-cub;const vence=new Date(a,r.m,0,23,59);if(r.debe>0&&vence<hoy)mora++}
  return{R,pag,tp,tc,saldo:tc-tp,mora}}
/* ---------- 70: vista de cobros ---------- */
async function renderCobros(){if(VIEW!=='cobros'||!$('#v-cobros')||!S||!S.cfg)return;if(!ADMIN()){$('#v-cobros').innerHTML='<p class="note">Solo el administrador ve los honorarios.</p>';return}
  await admLoad();if(VIEW!=='cobros')return;const D=ADM.d,a=S.anio;tarCtx(tarNorm(D));const C=admCuenta(D,a);
  const TT=tarNorm(D);tarCtx(TT);const fila=(k,nom,extra)=>{const C=TT[k];return`<tr><td>${k==='ase'?'':`<input type="checkbox" data-cbt="${k}|on"${C.on?' checked':''}>`} <b>${esc(nom)}</b></td>
      <td><select data-cbt="${k}|tipo"><option value="valor"${C.tipo!=='smmlv'?' selected':''}>Pesos</option><option value="smmlv"${C.tipo==='smmlv'?' selected':''}>Salarios mínimos</option></select></td>
      <td>${C.tipo==='smmlv'?`<input class="v" data-cbt="${k}|n" value="${esc(String(C.n??1)).replace('.',',')}" style="width:70px"> × ${fm(smm(a))}`:`<input class="v" data-cbt="${k}|valor" inputmode="numeric" value="${esc(String(C.valor||''))}" style="width:130px">`}</td><td class="n">${fm(tarMes(C,a))}</td><td>${extra}</td></tr>`};
  const mesSel=k=>`<select data-cbt="${k}|mes">${MESL.slice(1).map((x,i)=>`<option value="${i+1}"${+TT[k].mes===i+1?' selected':''}>Se cobra en ${x}</option>`).join('')}</select>`;
  const perSel=TT.reg==='simple'?`<select data-cbt="ase|per">${Object.entries(TPER).map(([v,t])=>`<option value="${v}"${(TT.ase.per||'m')===v?' selected':''}>${t}</option>`).join('')}</select>${TT.ase.per==='a'?' '+mesSel('ase'):''}`:'Mensual';
  $('#cbtar').innerHTML=`<p class="note" style="grid-column:1/-1">${TT.reg==='simple'?'Régimen SIMPLE (RST): cobre por anticipo presentado (bimestral), o una asesoría mensual o anual. El IVA se declara una vez al año (formulario 300).':'Régimen ordinario: la asesoría es mensual.'} El régimen sale de la Ficha.</p>
    <div class="scroll" style="grid-column:1/-1"><table style="max-width:1000px"><tr><th>Concepto</th><th>Forma</th><th>Valor</th><th class="n">Valor ${a}</th><th>Cuándo se cobra</th></tr>
    ${fila('ase',tAseN(TT),perSel+(TT.reg==='simple'&&(TT.ase.per||'m')==='b'?' · se cobra en el mes en que se presenta (mar, may, jul, sep, nov y ene)':''))}${fila('iva',ivaAnual(TT)?'Declaración anual de IVA (300)':'Presentación de IVA',!TT.ivaOk?'La empresa no es responsable de IVA (casilla 53)':ivaAnual(TT)?mesSel('iva')+' · en el SIMPLE el IVA se declara una vez al año':`Por cada declaración ${TT.ivaPer==='c'?'cuatrimestral':'bimestral'}, en el mes siguiente al periodo`)}
    ${fila('anual',tAnualN(TT),mesSel('anual')+(TT.reg==='simple'?` <label class="chkl"><input type="checkbox" data-cbt="anual|conExo"${TT.anual.conExo?' checked':''}> Incluye la exógena</label>`:''))}${TT.reg==='simple'&&TT.anual.conExo?'':fila('exo','Información exógena',mesSel('exo'))}</table></div>
    <label>Cobra desde<input type="month" data-cbt="desde" value="${esc(TT.desde||'')}"></label>`;
  $('#cbinfo').textContent=`${S.cfg.razon} · ${a} · ${TT.reg==='simple'?'Régimen SIMPLE':'Régimen ordinario'}. ${D.fuenteCobro==='fact'?'Cobros según las facturas emitidas por Contablemente':tarResumen(TT)}. Facturado ${fm(C.tc)} · pagado ${fm(C.tp)} · saldo ${fm(C.saldo)}.`;
  $('#cbwarn').textContent=C.mora>=2?`${C.mora} meses vencidos sin pagar: según el contrato, el atraso de dos meses permite suspender el servicio.`:C.mora?'Hay 1 mes vencido sin pagar.':'';
  const cat=ADM.app.catalogo||[];
  $('#cbadd').innerHTML=`<label>Mes<input type="month" id="cbaf" value="${a}-${mm(MESV)}"></label><label>Servicio adicional<input class="v" id="cbac" list="cbcat" style="min-width:240px" placeholder="Certificado de ingresos"></label><datalist id="cbcat">${cat.map(x=>`<option value="${esc(x.c)}">${x.cot?'Según cotización':fm(x.v)}</option>`).join('')}</datalist>
    <label>Valor<input class="v" id="cbav" inputmode="numeric" style="width:140px"></label><button class="sm" id="cbaok">Agregar cobro</button>`;
  $('#cbpay').innerHTML=`<label>Fecha del pago<input type="date" id="cbpf" value="${new Date().toISOString().slice(0,10)}"></label><label>Valor<input class="v" id="cbpv" inputmode="numeric" style="width:150px"></label><label>Nota<input class="v" id="cbpn" placeholder="Transferencia" style="min-width:180px"></label><button class="sm" id="cbpok">Registrar pago</button>`;
  $('#cbtab').innerHTML=`<tr><th>Mes</th><th>Concepto</th><th class="n">Cobro</th><th class="n">Pendiente</th><th></th></tr>`+C.R.filter(r=>r.car.length).map(r=>r.car.map((x,i)=>`<tr><td>${i?'':esc(MES[r.m])}</td><td>${esc(x.c)}</td><td class="n">${fm(x.v)}</td><td class="n${i===0&&r.debe>0?' dif':''}">${i===0&&r.debe>0?fm(r.debe):''}</td><td>${x.id?`<button class="sm" data-cbdel="${x.id}">Quitar</button>`:''}</td></tr>`).join('')).join('')
    +`<tr class="tot"><td colspan="2">Total del año</td><td class="n">${fm(C.tc)}</td><td class="n">${fm(C.saldo>0?C.saldo:0)}</td><td></td></tr>`;
  $('#cbpag').innerHTML=C.pag.length?`<tr><th>Fecha</th><th>Nota</th><th class="n">Valor</th><th></th></tr>`+C.pag.map(p=>`<tr><td>${esc(p.f)}</td><td>${esc(p.n||'')}</td><td class="n">${fm(p.v)}</td><td>${p.auto?'<span class="legend">Libro de Contablemente</span>':`<button class="sm" data-cbpdel="${p.id}">Quitar</button>`}</td></tr>`).join('')+`<tr class="tot"><td colspan="2">Total pagado</td><td class="n">${fm(C.tp)}</td><td></td></tr>`:'<tr><td>Sin pagos registrados en el año.</td></tr>';
  renderCobTodos()}
async function renderCobTodos(){const box=$('#cbtodos');if(!box)return;if(!ADM.todos){box.innerHTML='<tr><td>Cargando clientes…</td></tr>';const a=S.anio,out=[];
    for(const e of EMP){let D=null;try{const x=db?await dget('empresas/'+e.nit+'/admin/cobros'):lsGet('rst-cob-'+e.nit);D=x&&(x.json?JSON.parse(x.json):x)}catch(er){}
      if(!D||!(D.tar||D.tarifa)){out.push({e,sin:1});continue}const DD=Object.assign({adic:[],pagos:[]},D),C=admCuenta(DD,a);out.push({e,tar:tarResumen(tarNorm(DD)),C})}ADM.todos=out}
  if(VIEW!=='cobros')return;const L=ADM.todos;let tt=0,ts=0;
  box.innerHTML=`<tr><th>Cliente</th><th>Tarifas</th><th class="n">Facturado</th><th class="n">Pagado</th><th class="n">Saldo</th><th>Mora</th></tr>`+L.map(x=>{if(x.sin)return`<tr><td><a href="#n${esc(x.e.nit)}-cobros">${esc(x.e.razon)}</a></td><td colspan="5" class="legend">Sin tarifa registrada</td></tr>`;tt+=x.C.tc;ts+=x.C.saldo;
    return`<tr><td><a href="#n${esc(x.e.nit)}-cobros">${esc(x.e.razon)}</a></td><td class="legend">${esc(x.tar)}</td><td class="n">${fm(x.C.tc)}</td><td class="n">${fm(x.C.tp)}</td><td class="n${x.C.saldo>0?' dif':''}">${fm(x.C.saldo)}</td><td>${x.C.mora?x.C.mora+(x.C.mora===1?' mes':' meses'):'Al día'}</td></tr>`}).join('')+`<tr class="tot"><td colspan="2">Total</td><td class="n">${fm(tt)}</td><td></td><td class="n">${fm(ts)}</td><td></td></tr>`}
/* ---------- 71: pendientes del cliente ---------- */
const pcL=()=>{if(!Array.isArray(FICHA.pend))FICHA.pend=[];return FICHA.pend};
function renderPendCli(){if(VIEW!=='pendcli'||!$('#v-pendcli'))return;const L=pcL(),hoy=new Date().toISOString().slice(0,10);
  $('#pcadd').innerHTML=`<label>Qué debe entregar el cliente<input class="v" id="pct" style="min-width:320px" placeholder="Extractos bancarios de noviembre"></label><label>Fecha límite<input type="date" id="pcf"></label><button class="sm" id="pcok">Agregar pendiente</button>`;
  const ab=L.filter(x=>x.est!=='e'),ce=L.filter(x=>x.est==='e');
  $('#pctab').innerHTML=ab.length?`<tr><th>Pendiente</th><th>Fecha límite</th><th>Estado</th><th></th></tr>`+ab.sort((x,y)=>String(x.f||'9').localeCompare(String(y.f||'9'))).map(x=>`<tr><td>${esc(x.t)}</td><td class="${x.f&&x.f<hoy?'dif':''}">${esc(x.f?x.f.split('-').reverse().join('/'):'Sin fecha')}${x.f&&x.f<hoy?' · vencido':''}</td><td>Pendiente</td><td><button class="sm" data-pce="${x.id}">Marcar entregado</button> <button class="sm" data-pcdel="${x.id}">Quitar</button></td></tr>`).join(''):'<tr><td>El cliente no tiene pendientes.</td></tr>';
  $('#pcent').innerHTML=ce.length?`<tr><th>Entregado</th><th>Fecha</th><th></th></tr>`+ce.slice(-15).reverse().map(x=>`<tr><td>${esc(x.t)}</td><td>${esc(x.ent?new Date(x.ent).toLocaleDateString('es-CO'):'')}</td><td><button class="sm" data-pcr="${x.id}">Volver a pendiente</button></td></tr>`).join(''):''}
/* el paquete del portal lleva los pendientes abiertos */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);try{P.pendientes=pcL().filter(x=>x.est!=='e').map(x=>({t:x.t,f:x.f||''}))}catch(e){}return P}},0);
/* ---------- 72: contrato ---------- */
const ctD=()=>{const c=ADM.d.contrato||(ADM.d.contrato={});if(!c.acts)c.acts={param:1,reun:1,digit:1,ds:1,rc:1,nom:1,banc:1,imp:1,eeff:1,cert:1,renta:1};if(!c.emp)c.emp=2;if(!c.ctas)c.ctas=5;if(!c.reun)c.reun=6;return c};
function ctImps(){const r=(FICHA.regimen||'simple')==='simple',R=(S.cfg.cal&&S.cfg.cal.resp)||[],L=[];if(R.includes('07')||!R.length)L.push('retención en la fuente');if(!r)L.push('retención de industria y comercio (ReteICA)');
  if(R.includes('48')||!R.length)L.push('impuesto sobre las ventas (IVA)');L.push(r?'anticipos y declaración anual del régimen SIMPLE':'industria y comercio (ICA)');return L.join(', ').replace(/, ([^,]*)$/,' y $1')}
async function renderContrato(){if(VIEW!=='contrato'||!$('#v-contrato')||!S||!S.cfg)return;if(!ADMIN()){$('#v-contrato').innerHTML='<p class="note">Solo el administrador genera contratos.</p>';return}
  await admLoad();if(VIEW!=='contrato')return;const c=ctD(),K=ADM.app.contratista||{},T=tarNorm(ADM.d),F=FICHA,f=S.cfg;tarCtx(T);
  $('#ctyo').innerHTML=[['nombre','Nombre del contratista (representante)'],['cc','Cédula'],['ccDe','Expedida en'],['empresa','Empresa'],['nit','NIT'],['banco','Banco'],['cuenta','Cuenta para pagos'],['ciudad','Ciudad de firma']].map(([k,l])=>`<label>${l}<input class="v" data-ctk="${k}" value="${esc(K[k]||(k==='empresa'?'CONTABLEMENTE COLOMBIA SAS':k==='nit'?'901.115.745-1':k==='ciudad'?'Bogotá':''))}"></label>`).join('');
  const falta=[!rlDe(S.cfg).nombre&&'representante legal',!rlDe(S.cfg).num&&'documento del representante',!F.dir&&'dirección'].filter(Boolean);
  $('#ctcli').textContent=`EL CONTRATANTE: ${rlDe(S.cfg).nombre||'(representante legal)'}, C.C. ${rlDe(S.cfg).num||'(documento)'}, en representación de ${f.razon}, NIT ${f.nit}-${f.dv||''}, domiciliada en ${(f.mun||'(ciudad)').replace(/\.$/,'')}. Tarifas: ${tarResumen(T)}.${falta.length?' Falta en la Ficha: '+falta.join(', ')+'.':''}`;
  $('#ctacts').innerHTML=CACTS.map(([k,t])=>`<label class="chkl" style="align-items:flex-start"><input type="checkbox" data-cta="${k}"${c.acts[k]?' checked':''}> ${esc(ctTxt(t,c))}</label>`).join('');
  $('#ctpar').innerHTML=`<label>Empleados de nómina incluidos<input class="v" data-ctp="emp" value="${c.emp}" style="width:70px"></label><label>Cuentas bancarias incluidas<input class="v" data-ctp="ctas" value="${c.ctas}" style="width:70px"></label><label>Reuniones al año<input class="v" data-ctp="reun" value="${c.reun}" style="width:70px"></label><label>Desde<input type="date" data-ctp="ini" value="${esc(c.ini||S.anio+'-01-01')}"></label><label>Hasta<input type="date" data-ctp="fin" value="${esc(c.fin||S.anio+'-12-31')}"></label>`;
  $('#ctcat').innerHTML=`<tr><th>Servicio adicional</th><th>Detalle</th><th class="n">Valor</th><th></th></tr>`+(ADM.app.catalogo||[]).map((x,i)=>`<tr><td><input class="v" data-ctc="${i}|c" value="${esc(x.c)}"></td><td><input class="v" data-ctc="${i}|d" value="${esc(x.d||'')}" style="min-width:260px"></td><td class="n"><input class="v" data-ctc="${i}|v" value="${x.cot?'cotización':esc(String(x.v||''))}" style="width:120px"></td><td><button class="sm" data-ctcdel="${i}">Quitar</button></td></tr>`).join('')+`<tr><td colspan="4"><button class="sm" id="ctcadd">Agregar servicio</button></td></tr>`;
  const H=ADM.d.contratos||[];$('#cthist').innerHTML=H.length?'Contratos generados: '+H.slice(-5).reverse().map(x=>x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(new Date(x.at).toLocaleDateString('es-CO'))}</a>`:esc(new Date(x.at).toLocaleDateString('es-CO'))).join(' · '):''}
const ctTxt=(t,c)=>t.replace('{reun}',c.reun).replace('{emp}',c.emp).replace('{ctas}',c.ctas).replace('{imps}',ctImps());
const ctFecha=d=>{if(!d)return'(fecha)';const[y,m,dd]=d.split('-');return`${+dd} de ${MES[+m].toLowerCase()} de ${y}`};
function ctHTML(){const c=ctD(),K=ADM.app.contratista||{},T=tarNorm(ADM.d),F=FICHA,f=S.cfg,a=S.anio,b=s=>`<b>${esc(s)}</b>`,acts=CACTS.filter(([k])=>c.acts[k]);
  const vt=C=>C.tipo==='smmlv'?`${String(C.n).replace('.',',')} ${+C.n===1?'salario mínimo legal mensual vigente':'salarios mínimos legales mensuales vigentes'} (${fm(tarMes(C,a))} para ${a})`:fm(C.valor);
  const perT={m:'mensual',b:'bimestral',a:'anual'}[T.ase.per||'m'],items=[T.reg==='simple'&&(T.ase.per||'m')==='b'?`por la elaboración y presentación de cada anticipo bimestral del régimen SIMPLE (formulario 2593), ${vt(T.ase)} por anticipo, que se cobrará en el mes de su presentación`:`por la asesoría contable, un valor ${perT} de ${vt(T.ase)}${T.ase.per==='a'?`, que se cobrará en ${MESL[+T.ase.mes||1]}`:''}`];
  if(T.iva.on&&T.ivaOk!==false)items.push(ivaAnual(T)?`por la declaración anual consolidada de IVA (formulario 300), ${vt(T.iva)}, que se cobrará en ${MESL[+T.iva.mes||2]}`:`por la presentación de cada declaración de IVA (${T.ivaPer==='c'?'cuatrimestral':'bimestral'}), ${vt(T.iva)}, que se cobrará en el mes siguiente al periodo declarado`);
  if(T.anual.on)items.push(`por la ${T.reg==='ordinario'?'declaración de renta (formulario 110)':'declaración anual consolidada del régimen SIMPLE (formulario 260)'+(T.anual.conExo?' y la información exógena':'')}, ${vt(T.anual)}, que se cobrará en ${MESL[+T.anual.mes||4]}`);
  if(T.exo.on&&!(T.reg==='simple'&&T.anual.conExo))items.push(`por la presentación de la información exógena, ${vt(T.exo)}, que se cobrará en ${MESL[+T.exo.mes||4]}`);
  const cat=ADM.app.catalogo||[];
  return`<html><head><meta charset="utf-8"><title>Contrato ${esc(f.razon)}</title></head><body style="font-family:Arial;font-size:11pt;line-height:1.45">
<p style="text-align:center">${b('CONTRATO DE PRESTACIÓN DE SERVICIOS '+(K.empresa||'CONTABLEMENTE COLOMBIA SAS'))}</p>
<p>Entre los suscritos, ${b((K.nombre||'(nombre del contratista)').toUpperCase())}, mayor de edad, identificado con cédula de ciudadanía ${b('No. '+(K.cc||'(cédula)'))}${K.ccDe?' de '+esc(K.ccDe):''}, actuando en nombre y representación de ${b(K.empresa||'CONTABLEMENTE COLOMBIA SAS')}, identificada con ${b('NIT '+(K.nit||'901.115.745-1'))}, quien en adelante se denominará ${b('EL CONTRATISTA')}, y ${b((rlDe(S.cfg).nombre||'(representante legal)').toUpperCase())}, mayor de edad, identificado con cédula de ciudadanía No. ${esc(rlDe(S.cfg).num||'(documento)')}, domiciliado en ${esc(f.mun||'(ciudad)')}, actuando en nombre y representación de ${b(f.razon)}, identificada con NIT ${esc(f.nit+(f.dv?'-'+f.dv:''))}, quien para los efectos del presente documento se denominará ${b('EL CONTRATANTE')}, acuerdan celebrar el presente ${b('CONTRATO DE PRESTACIÓN DE SERVICIOS')}, que se regirá por las siguientes cláusulas:</p>
<p>${b('PRIMERA. OBJETO:')} ${b('EL CONTRATISTA')} se compromete con ${b('EL CONTRATANTE')} a prestar sus servicios profesionales como ${b('CONTADOR PÚBLICO')} y actividades administrativas, para llevar a cabo las siguientes actividades:</p>
<ol>${acts.map(([k,t])=>`<li>${esc(ctTxt(t,c))}</li>`).join('')}</ol>
${c.acts.fv?'':`<p>${b('Nota:')} la elaboración de las facturas de venta y la verificación de los eventos son responsabilidad de ${b('EL CONTRATANTE')}. Si se necesita esta función, se hará un otrosí con su valor.</p>`}
<p>Las actividades no incluidas en esta cláusula se cobran como servicios adicionales, previa autorización de ${b('EL CONTRATANTE')}.</p>
<p>${b('SEGUNDA. DURACIÓN O PLAZO:')} el plazo para la ejecución del presente contrato será del ${ctFecha(c.ini||a+'-01-01')} al ${ctFecha(c.fin||a+'-12-31')}.</p>
<p>${b('TERCERA. CANON:')} el valor del presente contrato será el siguiente:</p><ol type="a">${items.map(x=>`<li>${x}.</li>`).join('')}</ol>
<p>${b('Nota:')} los servicios adicionales serán cobrados previa autorización de ${b('EL CONTRATANTE')} e incluidos en la factura del mes correspondiente.</p>
<p>${b('CUARTA. FORMA DE PAGO:')} la forma de pago será mensual (mes vencido)${K.cuenta?`, con abono a la cuenta ${esc(K.cuenta)}${K.banco?' del '+esc(K.banco):''} a nombre de ${esc(K.empresa||'CONTABLEMENTE COLOMBIA SAS')}`:''}, los últimos cinco (5) días de cada mes, anexando el soporte de pago en el grupo de WhatsApp.</p>
<p>${b('Nota:')} el retraso en el pago de dos meses por parte de ${b('EL CONTRATANTE')} generará la suspensión inmediata del servicio. Para restablecerlo, ${b('EL CONTRATANTE')} deberá cancelar la totalidad de la deuda y una sanción del 20 % del valor de un mes de asesoría.</p>
<p>${b('QUINTA. TERMINACIÓN DEL CONTRATO:')} el contrato podrá terminarse de manera unilateral con aviso previo de 30 días. ${b('EL CONTRATISTA')} se compromete a entregar la documentación y los archivos relacionados con corte a la fecha del último pago realizado por ${b('EL CONTRATANTE')}, quien deberá estar a paz y salvo en el momento de la entrega.</p>
<p>${b('Nota:')} el no pago por un periodo igual o superior a seis meses continuos generará la cancelación automática del presente contrato y exonera a ${b('EL CONTRATISTA')} de cualquier responsabilidad contractual, legal o tributaria. En este caso se entregará la documentación e información relacionada hasta el periodo del último pago realizado por ${b('EL CONTRATANTE')}.</p>
<p>${b('SEXTA. SERVICIOS ADICIONALES:')} los costos de los servicios adicionales son:</p>
<table border="1" cellpadding="5" style="border-collapse:collapse;width:100%"><tr><th>Servicio</th><th>Detalle</th><th>Valor adicional</th></tr>${cat.map(x=>`<tr><td>${esc(x.c)}</td><td>${esc(x.d||'')}</td><td style="text-align:right">${x.cot||!x.v?'De acuerdo a cotización':fm(x.v)}</td></tr>`).join('')}</table>
<p>El presente contrato se firma el día ${new Date().getDate()} del mes de ${MES[new Date().getMonth()+1].toLowerCase()} del año ${new Date().getFullYear()}, en la ciudad de ${esc(K.ciudad||'Bogotá')}, por mutuo acuerdo y consentimiento de las partes.</p>
<br><br><table style="width:100%"><tr><td style="width:50%">_____________________________<br>${b('EL CONTRATANTE')}<br>${esc(rlDe(S.cfg).nombre||'Representante legal')}<br>C.C. ${esc(rlDe(S.cfg).num||'')}</td><td>_____________________________<br>${b('EL CONTRATISTA')}<br>${esc(K.nombre||'')}<br>C.C. ${esc(K.cc||'')}</td></tr></table></body></html>`}
async function ctGenerar(){const m=$('#ctmsg'),html=ctHTML(),nombre=`Contrato de prestación de servicios ${S.cfg.razon} ${S.anio}`;let url='';
  try{const mcp=await claude.use('mcp');if(mcp){m.textContent='Creando el contrato en la carpeta del cliente en Drive…';let cli=driveId(FICHA.drive);
      if(!cli){const raiz=await driveCarpeta(mcp,'Empresas Contablemente');cli=await driveCarpeta(mcp,S.cfg.razon,raiz);FICHA.drive='https://drive.google.com/drive/folders/'+cli;saveFicha()}
      const sub=await driveCarpeta(mcp,'Contratos',cli),r=await mcp.callTool('Google Drive','create_file',{title:nombre,parentId:sub,contentMimeType:'text/html',textContent:html},{cache:false});const p=r.payload||{};if(/^https:\/\//.test(p.viewUrl||''))url=p.viewUrl}}catch(e){}
  (ADM.d.contratos=ADM.d.contratos||[]).push({at:Date.now(),url});await admSave();
  if(url){m.innerHTML=`Contrato creado como documento de Google en Drive (carpeta Contratos del cliente). <a href="${esc(url)}" target="_blank" rel="noopener">Abrir el contrato</a>`}
  else{const b=new Blob(['﻿'+html],{type:'application/msword'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nombre+'.doc';document.body.appendChild(a);a.click();a.remove();m.textContent='Drive no respondió: se descargó el contrato en Word para que lo revise y lo suba a la carpeta del cliente.'}
  renderContrato()}
/* ---------- eventos ---------- */
const nmv=v=>+String(v||'').replace(/[^\d]/g,'')||0;
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.cbt){const T=tarNorm(ADM.d),[c,k]=t.dataset.cbt.split('|');if(!k)T[c]=t.value;else{const o=T[c];o[k]=k==='on'||k==='conExo'?t.checked:k==='n'?+String(t.value).replace(',','.')||0:k==='valor'?nmv(t.value):k==='mes'?+t.value:t.value}tarCtx(T);await admSave();renderCobros();return}
  if(t.dataset.ctk){const K=ADM.app.contratista||(ADM.app.contratista={});K[t.dataset.ctk]=t.value.trim();await admSaveApp();return}
  if(t.dataset.cta){ctD().acts[t.dataset.cta]=t.checked?1:0;await admSave();return}
  if(t.dataset.ctp){const c=ctD(),k=t.dataset.ctp;c[k]=k==='ini'||k==='fin'?t.value:nmv(t.value);await admSave();renderContrato();return}
  if(t.dataset.ctc){const[i,k]=t.dataset.ctc.split('|'),x=ADM.app.catalogo[+i];if(k==='v'){if(/cotiz/i.test(t.value)||!nmv(t.value)){x.cot=1;x.v=0}else{x.cot=0;x.v=nmv(t.value)}}else x[k]=t.value.trim();await admSaveApp();renderContrato();return}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='cbaok'){const c=$('#cbac').value.trim(),f=$('#cbaf').value;let v=nmv($('#cbav').value);const x=(ADM.app.catalogo||[]).find(y=>y.c===c);if(!v&&x&&!x.cot)v=x.v;
    if(!c||!v||!f){$('#cbmsg').textContent='Escriba el mes, el servicio y el valor.';return}(ADM.d.adic=ADM.d.adic||[]).push({id:Date.now().toString(36),f,c,v});await admSave();renderCobros();return}
  if(b.dataset.cbdel){ADM.d.adic=ADM.d.adic.filter(x=>x.id!==b.dataset.cbdel);await admSave();renderCobros();return}
  if(b.id==='cbpok'){const v=nmv($('#cbpv').value),f=$('#cbpf').value;if(!v||!f){$('#cbmsg').textContent='Escriba la fecha y el valor del pago.';return}(ADM.d.pagos=ADM.d.pagos||[]).push({id:Date.now().toString(36),f,v,n:$('#cbpn').value.trim()});await admSave();renderCobros();return}
  if(b.dataset.cbpdel){if(!(await ask('¿Quitar este pago?')))return;ADM.d.pagos=ADM.d.pagos.filter(x=>x.id!==b.dataset.cbpdel);await admSave();renderCobros();return}
  if(b.id==='cbtodosr'){ADM.todos=null;renderCobTodos();return}
  if(b.id==='pcok'){const t=$('#pct').value.trim();if(!t)return;pcL().push({id:Date.now().toString(36),t,f:$('#pcf').value||'',est:'p',at:Date.now()});saveFicha();renderPendCli();return}
  if(b.dataset.pce){const x=pcL().find(y=>y.id===b.dataset.pce);if(x){x.est='e';x.ent=Date.now()}saveFicha();renderPendCli();return}
  if(b.dataset.pcr){const x=pcL().find(y=>y.id===b.dataset.pcr);if(x){x.est='p';delete x.ent}saveFicha();renderPendCli();return}
  if(b.dataset.pcdel){FICHA.pend=pcL().filter(y=>y.id!==b.dataset.pcdel);saveFicha();renderPendCli();return}
  if(b.id==='ctcadd'){(ADM.app.catalogo=ADM.app.catalogo||[]).push({c:'Nuevo servicio',d:'',v:0});await admSaveApp();renderContrato();return}
  if(b.dataset.ctcdel!==undefined){ADM.app.catalogo.splice(+b.dataset.ctcdel,1);await admSaveApp();renderContrato();return}
  if(b.id==='ctgen'){ctGenerar();return}
  if(b.id==='ctver'){const w=$('#ctprev');w.hidden=!w.hidden;if(!w.hidden)w.innerHTML=ctHTML().replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g,'');return}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{if(ADM.k!==admK())ADM.d=null;renderCobros();renderPendCli();renderContrato()}catch(e){}return r}}
/* tarjeta del panel: pendientes del cliente */
{const o=window.renderPanel;if(typeof o==='function')window.renderPanel=function(...a){const r=o.apply(this,a);try{const pc=$('#pcards');if(pc&&VIEW==='inicio'&&!pc.querySelector('.pccard')){const L=pcL().filter(x=>x.est!=='e'),hoy=new Date().toISOString().slice(0,10),v=L.filter(x=>x.f&&x.f<hoy).length;
  pc.insertAdjacentHTML('beforeend',`<a class="pc pccard${v?' warn':''}" href="${lnk('pendcli')}"><span>Lo que debe entregar el cliente</span><b>${L.length}</b><small>${L.length?(v?v+' vencidos · ':'')+'se muestran en Mi Contablemente':'Sin pendientes'}</small></a>`)}}catch(e){}return r}}

/* Contablemente App · Tarea 27: paquete del mes cerrado. Tarea 29: respaldo en Drive.
   Paquete: lo que verá el cliente en su portal (estados financieros comparativos y resumen de facturación e IVA del mes).
   Se arma al cerrar el mes y se guarda en empresas/{nit}/paquetes/{año-mm}; también se descarga como archivo JSON.
   Respaldo: un Excel completo de la empresa al corte del mes, que el administrador guarda en la carpeta del cliente en
   Google Drive (Empresas Contablemente > carpeta del cliente > Respaldos Contablemente App). Si Drive no responde, se descarga. */
const PQP=(n,a,m)=>'empresas/'+n+'/paquetes/'+a+'-'+mm(m);
/* detalle de gastos y costos por cuenta de 4 dígitos para el tablero del portal: [{c,t,v:[mes,acum]}] */
async function paqGastos(){const [Lm,La]=await Promise.all([infSaldos('mes'),infSaldos('acum')]),G=new Map(),ad=(L,i)=>{for(const r of L){const c=String(r.c);if(!/^[567]/.test(c)||c.length<4)continue;const k=c.slice(0,4);let o=G.get(k);if(!o){o={c:k,t:infNom(k)||'',v:[0,0]};G.set(k,o)}o.v[i]+=(+r.d||0)-(+r.cr||0)}};
  ad(Lm,0);ad(La,1);return[...G.values()].map(o=>({c:o.c,t:o.t,v:o.v.map(rr2)})).filter(o=>o.v[0]||o.v[1]).sort((a,b)=>b.v[1]-a.v[1])}
async function buildPaq(){const D=await efCalc(),R=typeof resMes==='function'?resMes(MESV):null,pick=T=>T?{n:T.n,base:rr2(T.b),iva:rr2(T.iva),total:rr2(T.tot)}:null;
  return{v:1,tipo:'paquete-contablemente',nit:S.cfg.nit,razon:S.cfg.razon,tipoP:S.cfg.tipo||'PJ',rlTipo:S.cfg.tipo==='PN'?(S.cfg.pnTipo||'Cédula de ciudadanía'):(rlDe(S.cfg).tipo||''),rlNum:S.cfg.tipo==='PN'?S.cfg.nit:(rlDe(S.cfg).num||''),rlNombre:rlDe(S.cfg).nombre||'',regimen:(FICHA&&FICHA.regimen)||'',niif:(FICHA&&FICHA.niif)||'',anio:S.anio,mes:MESV,
    cerrado:typeof mesCerrado==='function'?!!mesCerrado(MESV):true,generado:Date.now(),por:typeof lkNom==='function'?await lkNom():'',eeff:{esf:D.esf,er:D.er,dif:D.dif,prev:D.prev},gastos:await paqGastos().catch(()=>null),
    impuestos:R?{fuente:R.src,ventas:pick(R.ing),compras:pick(R.gas),ivaGenerado:rr2(R.ing.iva),ivaDescontable:rr2(R.gas.iva),ivaNeto:rr2(R.ing.iva-R.gas.iva)}:null}}
async function savePaq(){const P=await buildPaq(),n=S.cfg.nit;if(!db)return P;await db.doc(PQP(n,S.anio,MESV)).set({json:JSON.stringify(P),at:P.generado});return P}
function bajar(nombre,mime,data){const b=new Blob([data],{type:mime}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function bajarPaq(){const msg=(VIEW==='pend'&&$('#pdpmsg'))||$('#cemsg');msg.textContent='Armando el paquete…';let P=null;const ab=typeof mesCerrado==='function'&&!mesCerrado(MESV);if(ab){try{P=await buildPaq()}catch(e){msg.textContent='No se pudo armar el avance.';return}}if(!P&&db){try{const d=await dget(PQP(S.cfg.nit,S.anio,MESV));if(d&&d.json)P=JSON.parse(d.json)}catch(e){}}
  if(!P){try{P=await savePaq()}catch(e){msg.textContent='No se pudo armar el paquete.';return}}
  const nom=`paquete-${S.cfg.nit}-${S.anio}-${mm(MESV)}${ab?'-avance':''}.json`,txt=JSON.stringify(P,null,1);
  try{const dl=await claude.use('downloads').catch(()=>null);if(dl)await dl.save({filename:nom,data:new Blob([txt],{type:'application/json'})});else bajar(nom,'application/json',txt)}
  catch(e){msg.textContent=e&&e.code==='declined'?'Descarga cancelada.':'No se pudo descargar ('+(e&&e.code||'error')+').';return}
  msg.textContent=(ab?'Avance entregado (mes sin cerrar): ':'Paquete entregado: ')+nom+'. Es el archivo que se carga en Mi Contablemente.'}
async function enviarPaq(){const msg=(VIEW==='pend'&&$('#pdpmsg'))||$('#cemsg');msg.textContent='Armando el paquete…';let P;const ab=!mesCerrado(MESV);
  try{P=ab?await buildPaq():await savePaq()}catch(e){msg.textContent='No se pudo armar el paquete.';return}
  const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){msg.textContent='Google Drive no está disponible. Use "Descargar archivo" y cárguelo a mano.';return}
  try{msg.textContent='Enviando a Mi Contablemente…';const car=await driveCarpeta(mcp,'Mi Contablemente - paquetes');if(!car)throw{code:'carpeta'};
    await mcp.callTool('Google Drive','create_file',{title:`paquete-${S.cfg.nit}-${S.anio}-${mm(MESV)}.json`,textContent:JSON.stringify(P),contentMimeType:'application/json',disableConversionToGoogleType:true,parentId:car},{cache:false});
    msg.textContent=(ab?'Avance enviado (mes sin cerrar). ':'Paquete enviado. ')+'En Mi Contablemente pulse "Traer de Contablemente App" para publicarlo.'}
  catch(e){const c=e&&e.code;msg.textContent=c==='not_in_manifest'||c==='approval_required'||c==='consent_required'?'La app no tiene permiso para usar Google Drive (vuelva a intentar y apruebe el acceso).':'No se pudo enviar a Drive ('+(c||'error')+'). Use "Descargar archivo".'}}
/* al cerrar el mes, se arma el paquete */
{const o=window.mcAccion;if(typeof o==='function')window.mcAccion=async function(acc){await o.call(this,acc);if(acc==='cierre'&&mesCerrado(MESV)){try{await savePaq();$('#cemsg').textContent+=' El paquete del cliente quedó listo.'}catch(e){$('#cemsg').textContent+=' No se pudo guardar el paquete del cliente; descárguelo abajo.'}renderCerrar()}}}
/* ---------- respaldo ---------- */
async function respLibro(){if(!(await needX()))throw new Error('No cargó el lector de Excel');const wb=XLSX.utils.book_new(),ad=(n,A)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),n.slice(0,31));
  const F=FICHA||{},C=await infComps(),La=await infSaldos('acum'),D=await efCalc();
  ad('Empresa',[['Razón social',S.cfg.razon],['NIT',S.cfg.nit+(S.cfg.dv?'-'+S.cfg.dv:'')],['Régimen',F.regimen||''],['Grupo NIIF',F.niif?NIIF[F.niif]:''],['Modo de contabilidad',typeof modoMes==='function'?modoMes(MESV):''],['Corte',`${MESL[MESV]} de ${S.anio}`],['Generado',new Date().toLocaleString('es-CO')],['Mes cerrado',mesCerrado(MESV)?'Sí':'No']]);
  ad('Balance acumulado',[['Cuenta','Nombre','Tercero','Nombre tercero','Saldo inicial del año','Débitos','Créditos','Saldo final'],...La.filter(r=>r.ini||r.d||r.cr).sort((p,q)=>p.c.localeCompare(q.c)||p.t.localeCompare(q.t)).map(r=>[r.c,infNom(r.c),r.t,terNom(r.t),r.ini,r.d,r.cr,r.fin])]);
  ad('Situación financiera',[['Cuenta','Concepto',`${MESL[MESV]} ${S.anio}`,`${MESL[MESV]} ${S.anio-1}`,`31 dic ${S.anio-1}`],...D.esf.map(r=>r.h?[r.h]:[r.c,r.t,...r.v])]);
  ad('Resultados',[['Cuenta','Concepto','Mes','Mes año anterior','Acumulado','Acumulado año anterior'],...D.er.map(r=>[r.c,r.t,...r.v])]);
  const LD=[['Mes','Comprobante','Fecha','Tercero','Detalle','Estado','Cuenta','Nombre cuenta','Tercero línea','Débito','Crédito','Detalle línea']];
  for(let m=1;m<=MESV;m++)for(const o of (C[m]||[]).slice().sort((p,q)=>p.f.localeCompare(q.f)||p.t.localeCompare(q.t)||p.n-q.n))for(const l of o.l)LD.push([m,`${o.t}-${o.n}`,o.f,o.ter||'',o.det,o.anu?'Anulado':'',l[0],infNom(l[0]),l[1]||'',+l[2]||0,+l[3]||0,l[4]||'']);
  ad('Libro diario',LD);
  ad('Saldos iniciales',[['Cuenta','Nombre','Tercero','Saldo'],...((SAL&&SAL.rows)||[]).map(r=>[r[0],infNom(r[0]),r[1]||'',+r[2]||0])]);
  ad('Plan de cuentas',[['Cuenta','Nombre'],...planAll().map(x=>[x.c,x.n])]);
  ad('Terceros',[['Identificación','Nombre'],...Object.entries(TER||{}).map(([k,v])=>[k,(v&&v.nom)||''])]);
  ad('Facturas',[['Fecha','Tipo','Prefijo-folio','Compra o venta','NIT','Nombre','Subtotal','IVA','INC y otros','Total','Origen','Cuenta'],...XD.docs.filter(d=>d.m<=MESV).map(d=>{const c=ctas(d);return[d.f,d.t,d.pf,d.dir==='v'?'Venta':'Compra',d.nit,d.nom,(d.neg?-1:1)*d.sub,(d.neg?-1:1)*d.iva,(d.neg?-1:1)*(d.inc+d.oti),(d.neg?-1:1)*d.tot,d.lis?'Listado DIAN':'XML',c.modo==='prod'?'Por producto':(c.s||'')]})]);
  const BX=[['Mes','Cuenta banco','Fecha','Descripción','Referencia','Valor','Contrapartida','Tercero','Cruzado']];for(let m=1;m<=MESV;m++){const B=await banLoad(m);for(const c in B)for(const x of B[c].mov||[])BX.push([m,c,x.f,x.d,x.r,x.v,x.cta||'',x.ter||'',x.cx?'Sí':''])}
  ad('Extractos',BX);
  return{nombre:`Respaldo ${S.cfg.razon} ${S.anio}-${mm(MESV)} (${new Date().toISOString().slice(0,10)}).xlsx`,b64:XLSX.write(wb,{type:'base64',bookType:'xlsx'}),wb}}
async function driveCarpeta(mcp,titulo,padre){const q=`mimeType = 'application/vnd.google-apps.folder' and title = '${titulo.replace(/'/g,"\\'")}' and trashed = false`+(padre?` and '${padre}' in parents`:'');
  const r=await mcp.callTool('Google Drive','search_files',{query:q,pageSize:5,excludeContentSnippets:true},{cache:false}),f=((r.payload&&r.payload.files)||[])[0];if(f)return f.id;
  const c=await mcp.callTool('Google Drive','create_file',Object.assign({title:titulo,contentMimeType:'application/vnd.google-apps.folder'},padre?{parentId:padre}:{}),{cache:false});return c.payload&&c.payload.id}
const driveId=u=>{const m=String(u||'').match(/folders\/([\w-]{10,})|[?&]id=([\w-]{10,})|^([\w-]{20,})$/);return m?(m[1]||m[2]||m[3]):''};
async function respDrive(){const msg=$('#cemsg');if(!(ME.rol==='admin'||!db))return;msg.textContent='Armando el respaldo…';let L;
  try{L=await respLibro()}catch(e){msg.textContent='No se pudo armar el respaldo: '+(e&&e.message||e);return}
  const mcp=await claude.use('mcp').catch(()=>null);
  const bajarlo=t=>{XLSX.writeFile(L.wb,L.nombre);msg.textContent=t+' Se descargó el Excel para que lo suba usted a la carpeta del cliente.'};
  if(!mcp){bajarlo('Google Drive no está disponible en esta vista.');return}
  try{msg.textContent='Buscando la carpeta del cliente en Drive…';const F=FICHA;let cli=driveId(F.drive);
    if(!cli){const raiz=await driveCarpeta(mcp,'Empresas Contablemente');cli=await driveCarpeta(mcp,S.cfg.razon,raiz);F.drive='https://drive.google.com/drive/folders/'+cli;saveFicha()}
    const sub=await driveCarpeta(mcp,'Respaldos Contablemente App',cli);msg.textContent='Subiendo el respaldo…';
    const r=await mcp.callTool('Google Drive','create_file',{title:L.nombre,parentId:sub,contentMimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',base64Content:L.b64,disableConversionToGoogleType:true},{cache:false});
    const p=r.payload||{};await mcLoad();const k=mcK(),R=MC.d[k]||(MC.d[k]={c:false,log:[]});R.resp=(R.resp||[]).concat({at:Date.now(),por:typeof lkNom==='function'?await lkNom():'',id:p.id||'',url:/^https:\/\//.test(p.viewUrl||'')?p.viewUrl:''});await mcSave();
    msg.textContent=`Respaldo guardado en Drive: ${L.nombre}.`;renderCerrar()}
  catch(e){const c=e&&e.code;bajarlo(c==='not_in_manifest'||c==='approval_required'||c==='consent_required'?'La app no tiene permiso para usar Google Drive (vuelva a intentar y apruebe el acceso).':c==='server_not_connected'?'Google Drive no está conectado en claude.ai.':'Drive no respondió ('+(c||'error')+').')}}
/* vista: botones en Cerrar el mes */
{const o=window.renderCerrar;if(typeof o==='function')window.renderCerrar=async function(...a){await o.apply(this,a);if(VIEW!=='cerrar')return;const box=$('#cepaq');if(!box)return;const c=mesCerrado(MESV),adm=ME.rol==='admin'||!db,R=(MC.d[mcK()]||{}).resp||[],u=R[R.length-1];
  box.hidden=false;if(!c){box.innerHTML=`<h3 style="margin-top:0">Avance del mes para Mi Contablemente</h3><div class="row"><button class="pri" id="paqenv">Enviar avance a Mi Contablemente</button><button class="sm" id="cepaqb">Descargar archivo</button></div><p class="legend">Arma el paquete con lo registrado hasta hoy. En el portal el cliente lo ve con el aviso "Mes sin cerrar: cifras preliminares". Al cerrar el mes, descargue el paquete definitivo y cárguelo de nuevo: reemplaza el avance.</p>`;return}
  box.innerHTML=`<h3 style="margin-top:0">Después del cierre</h3><div class="row"><button class="pri" id="paqenv">Enviar a Mi Contablemente</button><button class="sm" id="cepaqb">Descargar paquete del cliente</button>${adm?'<button class="pri" id="ceresp">Guardar respaldo en Drive</button>':''}</div>
    <p class="legend">El paquete es el archivo que se carga en el portal "Mi Contablemente" del cliente. El respaldo es un Excel completo de la empresa al corte del mes${FICHA&&FICHA.drive?'':' (si la empresa no tiene carpeta, se crea una con su nombre dentro de "Empresas Contablemente"; el enlace se puede cambiar en Configuración > Ficha)'}.</p>
    ${u?`<p class="note">Último respaldo: ${new Date(u.at).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'})}${u.por?' por '+esc(u.por):''}${u.url?` · <a href="${esc(u.url)}" target="_blank" rel="noopener noreferrer">Abrir en Drive</a>`:''}</p>`:'<p class="note">Este mes todavía no tiene respaldo en Drive.</p>'}`}}
/* ficha: enlace a la carpeta del cliente en Drive */
{const o=window.renderFicha;if(typeof o==='function')window.renderFicha=function(...a){const r=o.apply(this,a);try{const box=$('#fichaform');if(box&&!box.querySelector('[data-fi="drive"]')){const l=document.createElement('label');
  l.innerHTML=`Carpeta del cliente en Google Drive<input data-fi="drive" value="${esc((FICHA&&FICHA.drive)||'')}" placeholder="Pegue el enlace o use Elegir carpeta" autocomplete="off"><span class="row" style="margin:4px 0 0"><button type="button" class="sm" id="drvpick">Elegir carpeta</button>${FICHA&&FICHA.drive&&/^https:\/\//.test(FICHA.drive)?`<a href="${esc(FICHA.drive)}" target="_blank" rel="noopener noreferrer">Abrir</a>`:''}</span><span id="drvbox"></span>`;box.appendChild(l)}}catch(e){}return r}}
/* elegir la carpeta del cliente: lista las carpetas dentro de "Empresas Contablemente" */
let DRV=null;
async function drvPick(){const b=$('#drvbox');if(!b)return;b.innerHTML='<small>Buscando carpetas…</small>';const mcp=await claude.use('mcp').catch(()=>null);
  if(!mcp){b.innerHTML='<small class="dif">Google Drive no está disponible en esta vista. Pegue el enlace.</small>';return}
  try{const q0="mimeType = 'application/vnd.google-apps.folder' and title = 'Empresas Contablemente' and trashed = false",r0=await mcp.callTool('Google Drive','search_files',{query:q0,pageSize:5,excludeContentSnippets:true},{cache:false}),root=((r0.payload&&r0.payload.files)||[])[0];
    if(!root){b.innerHTML='<small class="dif">No encontré la carpeta "Empresas Contablemente" en su Drive. Pegue el enlace de la carpeta del cliente.</small>';return}
    let L=[],pt='';do{const r=await mcp.callTool('Google Drive','search_files',Object.assign({query:`'${root.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,pageSize:100,excludeContentSnippets:true},pt?{pageToken:pt}:{}),{cache:false});
      L=L.concat(((r.payload&&r.payload.files)||[]).map(f=>({id:String(f.id),t:String(f.title||'')})));pt=r.payload&&r.payload.nextPageToken||''}while(pt&&L.length<500);
    L.sort((p,q)=>p.t.localeCompare(q.t,'es'));DRV=L;drvList('')}
  catch(e){b.innerHTML=`<small class="dif">No se pudo consultar Drive (${esc(e&&e.code||'error')}). Pegue el enlace.</small>`}}
function drvList(q){const b=$('#drvbox');if(!b||!DRV)return;const n=norm(q),raz=norm(S.cfg.razon).split(' ')[0]||'';
  const L=DRV.filter(f=>!n||norm(f.t).includes(n));const sug=!n&&raz?DRV.filter(f=>norm(f.t).includes(raz)):[];
  b.innerHTML=`<input id="drvq" placeholder="Buscar carpeta (${DRV.length} en Empresas Contablemente)" value="${esc(q)}" autocomplete="off"><select id="drvsel" size="8" style="width:100%">${sug.length?`<optgroup label="Parecidas a ${esc(S.cfg.razon)}">${sug.map(f=>`<option value="${esc(f.id)}">${esc(f.t)}</option>`).join('')}</optgroup>`:''}<optgroup label="Todas">${L.map(f=>`<option value="${esc(f.id)}">${esc(f.t)}</option>`).join('')}</optgroup></select><button type="button" class="sm" id="drvok">Usar la carpeta seleccionada</button><small> También con doble clic o Enter. Si no está, deje el campo vacío y se crea al guardar el primer respaldo.</small>`;
  const qi=$('#drvq');if(q){qi.focus();qi.setSelectionRange(q.length,q.length)}}
function drvSet(id){if(!id)return;const f=(DRV||[]).find(x=>x.id===id);FICHA.drive='https://drive.google.com/drive/folders/'+id;saveFicha();$('#fichamsg').textContent=`Carpeta elegida: ${f?f.t:id}.`;render()}
document.addEventListener('click',e=>{if(e.target.id==='drvpick'){e.preventDefault();drvPick()}if(e.target.id==='drvok'){e.preventDefault();const v=($('#drvsel')||{}).value;if(v)drvSet(v);else $('#fichamsg').textContent='Seleccione una carpeta de la lista.'}});
document.addEventListener('input',e=>{if(e.target.id==='drvq')drvList(e.target.value)});
document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#drvsel')&&e.target.value!==undefined)drvSet(e.target.value||$('#drvsel').value)});
document.addEventListener('keydown',e=>{if(e.target.id==='drvsel'&&e.key==='Enter'){e.preventDefault();drvSet(e.target.value)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.id==='cepaqb'){bajarPaq();return}if(b.id==='ceresp'){respDrive()}});

/* avance también en Pendientes del mes */
{const o=window.renderPend;if(typeof o==='function')window.renderPend=async function(...a){await o.apply(this,a);if(VIEW!=='pend')return;const box=$('#pdpaq');if(!box)return;const c=mesCerrado(MESV);box.hidden=false;
  box.innerHTML=c?`<h3 style="margin-top:0">Mes cerrado</h3><div class="row"><button class="pri" id="paqenv">Enviar a Mi Contablemente</button><button class="sm" id="pdpaqb">Descargar archivo</button></div><p class="legend">Paquete definitivo para cargar en Mi Contablemente.</p><p class="note" id="pdpmsg"></p>`
  :`<h3 style="margin-top:0">Avance del mes para Mi Contablemente</h3><div class="row"><button class="pri" id="paqenv">Enviar avance a Mi Contablemente</button><button class="sm" id="pdpaqb">Descargar archivo</button></div><p class="legend">No necesita cerrar el mes ni resolver los pendientes. El cliente lo ve en el portal con el aviso "Mes sin cerrar: cifras preliminares".</p><p class="note" id="pdpmsg"></p>`}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&b.id==='pdpaqb')bajarPaq();if(b&&b.id==='paqenv')enviarPaq()});

/* envío de varios meses a la vez (pedido el 14-dic-2026) */
function rangoHTML(){const o=sel=>MESL.slice(1).map((n,i)=>`<option value="${i+1}"${i+1===sel?' selected':''}>${n}</option>`).join('');
  return`<div class="row" style="align-items:end;margin-top:10px;gap:8px"><label>Varios meses: de <select class="rgd">${o(1)}</select></label><label>a <select class="rgh">${o(MESV)}</select></label><button class="sm" data-paqrng="1">Enviar rango a Mi Contablemente</button></div><p class="note rgmsg"></p>`}
async function enviarRango(box){const msg=box.querySelector('.rgmsg'),d=+box.querySelector('.rgd').value,h=+box.querySelector('.rgh').value;if(d>h){msg.textContent='El mes inicial debe ser anterior al final.';return}
  const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){msg.textContent='Google Drive no está disponible.';return}
  let car;try{car=await driveCarpeta(mcp,'Mi Contablemente - paquetes')}catch(e){}if(!car){msg.textContent='No se pudo abrir la carpeta de Drive (apruebe el acceso y vuelva a intentar).';return}
  const mv=MESV,ok=[],mal=[];
  try{for(let m=d;m<=h;m++){msg.textContent=`Enviando ${MESL[m]} (${m-d+1} de ${h-d+1})…`;MESV=m;
      try{const P=await buildPaq();await mcp.callTool('Google Drive','create_file',{title:`paquete-${S.cfg.nit}-${S.anio}-${mm(m)}.json`,textContent:JSON.stringify(P),contentMimeType:'application/json',disableConversionToGoogleType:true,parentId:car},{cache:false});ok.push(MESL[m]+(P.cerrado?'':' (sin cerrar)'))}
      catch(e){mal.push(MESL[m])}}}
  finally{MESV=mv}
  msg.textContent=(ok.length?`Enviados ${ok.length}: ${ok.join(', ')}. En Mi Contablemente pulse "Traer de Contablemente App".`:'')+(mal.length?` No se pudieron enviar: ${mal.join(', ')}.`:'')}
{const add=(id)=>{const b=$(id);if(b&&!b.hidden&&!b.querySelector('[data-paqrng]'))b.insertAdjacentHTML('beforeend',rangoHTML())};
 const oc=window.renderCerrar;if(typeof oc==='function')window.renderCerrar=async function(...a){await oc.apply(this,a);if(VIEW==='cerrar')add('#cepaq')};
 const op=window.renderPend;if(typeof op==='function')window.renderPend=async function(...a){await op.apply(this,a);if(VIEW==='pend')add('#pdpaq')}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-paqrng]');if(!b)return;b.disabled=true;enviarRango(b.closest('.box')).finally(()=>{b.disabled=false})});

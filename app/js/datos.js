/* Contablemente App · Guardado en la base en línea, accesos y roles, ficha de la empresa, equipo y revisión de datos. */
/* ---------- guardado ----------
   Modelo de datos (esquema 2), en la base del artefacto:
   app/meta ........................ versión del esquema (solo el administrador escribe)
   equipo/{usuario} ................ rol y empresas asignadas (solo el administrador escribe)
   solicitudes/{usuario} ........... pedidos de acceso de auxiliares
   empresas/{nit} .................. ficha general + configuración tributaria
   empresas/{nit}/periodos/{año} ... SIMPLE: 2593 y 260 (periodo anual)
   empresas/{nit}/xml/{año-mes} .... facturas electrónicas del mes
   empresas/{nit}/meses/{año-mes} .. comprobantes y estado del mes (desde las tareas 9 y 17)
   empresas/{nit}/puc/reglas ....... codificación PUC de las facturas
   empresas/{nit}/estado/editor .... quién tiene la empresa abierta en edición (tarea 14)
   empresas/{nit}/cierres/{año-mes}  saldos de cierre del año anterior (tarea 16)
   empresas/{nit}/consecutivos/{año} numeración de comprobantes por tipo (tarea 17)
   empresas/{nit}/bancos/{año-mes} . extractos bancarios del mes y cruces de la conciliación (tareas 20 y 21)
   empresas/{nit}/bancos/reglas .... contrapartida recordada por descripción del movimiento
   municipios/{cod} ................ tarifas ICA compartidas
   El navegador guarda una copia de respaldo; la base en línea manda. */
let db=null,saveT=null,saving=false,dirty=false,EMP=[];
let ME={owner:false,id:null,rol:null,emps:[],pend:false},USR=null,FICHA={regimen:'simple'},FNIT=null,FOK=false,EQ=[],SOL=[];
const FD=n=>'rst-ficha-'+n,EMRE=/^[^\s@{}()]+@[^\s@{}()]+\.[^\s@{}()]+$/;
const SIMPLE_V=['ss','iva','f2593','comparativo','f260'];
const NIIF={'1':'Grupo 1 · NIIF plenas','2':'Grupo 2 · NIIF para pymes','3':'Grupo 3 · Microempresas'};
const okEmp=n=>ME.rol!=='aux'||ME.emps.includes(n);
/* formularios según el régimen, el tipo de persona y las responsabilidades del RUT (casilla 53) */
const SOLO_ORD=['f110','autoret','ret','concf','impdif','ica'];
function hiddenView(v){if(v==='equipo')return ME.rol!=='admin';if(v==='cobros'||v==='contrato')return !(ME.rol==='admin'||!db);if(typeof lsGet==='function'&&lsGet('rst-vertodos'))return false;
  const reg=FICHA.regimen||'simple',pn=S&&S.cfg&&S.cfg.tipo==='PN',R=(S&&S.cfg&&S.cfg.cal&&S.cfg.cal.resp)||[],tiene=k=>R.includes(k);
  if(reg==='ordinario'&&SIMPLE_V.includes(v))return true;
  if(reg==='simple'&&SOLO_ORD.includes(v))return true;
  if(pn&&(v==='f110'||v==='autoret'))return true;
  if(R.length){if((v==='f300'||v==='ivarev')&&(tiene('49')||!tiene('48')))return true;if(v==='iva'&&!tiene('48'))return true;
    if((v==='f350'||v==='ret')&&!tiene('07')&&!tiene('09'))return true;if(v==='autoret'&&!tiene('15')&&reg!=='ordinario')return true}
  return false}
function applyTabs(){document.body.dataset.reg=FICHA.regimen||'simple'}
const docsOf=q=>[...((q&&(q.docs||q))||[])].map(d=>typeof d.data==='function'?d.data():d).filter(Boolean);
async function initAcc(){USR=await claude.use('user').catch(()=>null);
  if(!USR){ME.rol=db?null:'admin';return}
  const me=await USR.me();ME.owner=!!me.isOwner;ME.id=me.id;
  if(ME.owner){ME.rol='admin';return}
  if(!db){ME.rol=null;return}
  if(!ME.id)return;
  try{const d=await dget('equipo/'+ME.id);if(d&&d.rol==='aux'){ME.rol='aux';ME.emps=JSON.parse(d.empresas||'[]')}}catch(e){}
  if(!ME.rol){try{const s=await dget('solicitudes/'+ME.id);ME.pend=!!(s&&s.uid)}catch(e){}}}
function gate(msg){document.body.dataset.acc='no';$('#gatemsg').textContent=msg;$('#gatereq').style.display=ME.id&&db&&!ME.pend&&!ME.rol?'':'none'}
async function loadFicha(n,nueva){FNIT=n;FOK=!db;FICHA=nueva?{}:(lsGet(FD(n))||{});
  let dE=null;if(db&&!nueva){try{const d=await dget(ED(n));dE=d||null;FOK=true;if(d&&d.ficha)FICHA=JSON.parse(d.ficha)}catch(e){}}
  if(nueva)FOK=true;if(!FICHA.regimen)FICHA.regimen='simple';lsSet(FD(n),FICHA);if(typeof fichaBase==='function')fichaBase(dE)}
function saveFicha(){if(FNIT!==S.cfg.nit)return;lsSet(FD(FNIT),FICHA);persist()}
function renderFicha(){syncRL();const f=S.cfg,F=FICHA,o=(k,v,t)=>`<option value="${v}"${String(F[k]??'')===v?' selected':''}>${t}</option>`;
  const inp=(k,l,ex)=>`<label>${l}<input data-fi="${k}" value="${esc(F[k]||'')}"${ex||''}></label>`;
  $('#fichaform').innerHTML=`<label>Tipo de persona<select data-cfg="tipo"><option value="PJ"${f.tipo!=='PN'?' selected':''}>Persona jurídica</option><option value="PN"${f.tipo==='PN'?' selected':''}>Persona natural</option></select></label>
  <label>NIT<input value="${esc(f.nit)}" readonly></label><label>DV<input data-cfg="dv" value="${esc(f.dv)}" inputmode="numeric"></label>
  <label>${f.tipo==='PN'?'Nombre completo':'Razón social'}<input data-cfg="razon" value="${esc(f.razon)}"></label>
  <label>Régimen de renta<select data-fi="regimen">${o('regimen','simple','Régimen SIMPLE')}${o('regimen','ordinario','Régimen ordinario')}</select></label>
  <label>Grupo NIIF<select data-fi="niif">${o('niif','','Sin definir')}${Object.entries(NIIF).map(([k,t])=>o('niif',k,t)).join('')}</select></label>
  <label>Año contable en curso<select data-fi="anioAct">${[2024,2025,2026,2027].map(y=>o('anioAct',String(y),String(y))).join('')}</select></label>
  <label>Mes de inicio en la app${typeof iniSelects==='function'?iniSelects('fi',F.inicio):`<input type="month" data-fi="inicio" value="${esc(F.inicio||'')}">`}</label>
  ${inp('dir','Dirección')}
  <label>Ciudad según el RUT<input value="${esc(f.munRut?(typeof MUNMAP!=='undefined'&&MUNMAP[f.munRut]||f.mun||f.munRut):(f.mun||''))}" readonly title="Se toma del RUT. El municipio del ICA se elige en RUT y responsabilidades."></label>
  ${inp('tel','Teléfono',' inputmode="tel"')}
  ${inp('mail','Correo de contacto',' inputmode="email"')}
  <label>Correo de facturación electrónica<input data-fi="mailFE" value="${esc(f.mailFE||'')}" inputmode="email"></label>
  ${inp('rlNom','Representante legal')}
  ${inp('rlDoc','Documento del representante',' inputmode="numeric"')}
  <label>Actividad principal (RUT 46)<input data-cfg="ciiu" inputmode="numeric" value="${esc(f.ciiu||'')}"></label>
  <label>Actividad secundaria (RUT 48)<input data-cfg="ciiu2" inputmode="numeric" value="${esc(f.ciiu2||'')}"></label>
  <label>Otra actividad (RUT 50)<input data-cfg="ciiu3" inputmode="numeric" value="${esc(f.ciiu3||'')}"></label>
  <label>Otra actividad (RUT 50)<input data-cfg="ciiu4" inputmode="numeric" value="${esc(f.ciiu4||'')}"></label>`;
  if(typeof fichaMarcas==='function')fichaMarcas();
  const w=[];if(!F.niif)w.push('Elija el grupo NIIF: de él dependen los estados financieros.');if(!F.anioAct)w.push('Elija el año contable en curso.');
  $('#fichawarn').textContent=w.join(' ');
  $('#migbox').hidden=!MIGT;$('#migbox').textContent=MIGT}
async function subirLocal(){if(!db)return{np:0,ne:0,nx:0,npu:0};let np=0,ne=0,nx=0,npu=0;const ks=[];
  try{for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i))}catch(e){}
  const has=async p=>{try{const d=await dget(p);return!!(d&&(d.json||d.nit))}catch(e){return true}};
  for(const k of ks){let m;
    if(m=k.match(/^rst-(\d{5,15})-(\d{4})$/)){const s=lsGet(k);if(!s||s.v!==1)continue;const[_,n,a]=m;
      if(!(await has(PD(n,a)))){await db.doc(PD(n,a)).set({json:JSON.stringify(s),at:Date.now()});np++}
      if(!(await has(ED(n)))){const c=s.cfg||{};await db.doc(ED(n)).set({nit:n,dv:c.dv||'',razon:c.razon||'',cfg:JSON.stringify(c),anio:+a,ficha:JSON.stringify(lsGet(FD(n))||{regimen:'simple'}),at:Date.now()});ne++}}
    else if(m=k.match(/^rst-xml-(\d{5,15})-(\d{4})$/)){const l=lsGet(k);if(!l||!l.docs)continue;const[_,n,a]=m;
      for(const ms of [...new Set(l.docs.map(d=>d.m))]){const p='empresas/'+n+'/xml/'+a+'-'+mm(ms);if(!(await has(p))){await db.doc(p).set({anio:+a,mes:ms,json:JSON.stringify(l.docs.filter(d=>d.m===ms)),cargas:JSON.stringify(l.cargas||[]),at:Date.now()});nx++}}}
    else if(m=k.match(/^rst-puc-(\d{5,15})$/)){const l=lsGet(k);if(!l)continue;const p='empresas/'+m[1]+'/puc/reglas';if(!(await has(p))){await db.doc(p).set({json:JSON.stringify(l),at:Date.now()});npu++}}}
  for(const a of [2024,2025,2026,2027]){if(await has(PD(BASE.nit,a)))continue;let s=null;try{const d=await dget('periodos/'+a);if(d&&d.json)s=JSON.parse(d.json)}catch(e){}
    if(!s)s=lsGet('rst2593-'+a);if(s&&s.v===1){await db.doc(PD(BASE.nit,a)).set({json:JSON.stringify(s),at:Date.now()});np++}}
  return{np,ne,nx,npu}}
async function migrar(){if(!db)return;let r={np:0,ne:0,nx:0,npu:0},nf=0,meta=null;
  try{r=await subirLocal()}catch(e){}
  try{meta=await dget('app/meta')}catch(e){return}
  if(!(meta&&+meta.esquema>=2)){
    try{const q=await tmo(db.collection('empresas').get());for(const e of docsOf(q)){if(!e.nit||e.ficha)continue;
      const fl=lsGet(FD(e.nit))||{regimen:'simple'};await db.doc(ED(e.nit)).set(Object.assign({},e,{ficha:JSON.stringify(fl)}));nf++}}catch(e){}
    try{await db.doc('app/meta').set({esquema:2,at:Date.now()})}catch(e){}}
  const tot=r.np+r.ne+r.nx+r.npu+nf;if(!tot&&meta)return;
  const t=`Revisión de datos del ${new Date().toLocaleDateString('es-CO')}: se subieron a la base en línea ${r.np} años de SIMPLE, ${r.ne} empresas, ${r.nx} meses de XML y ${r.npu} codificaciones PUC que estaban solo en este navegador, y se crearon ${nf} fichas de empresa. No se borró nada.`;
  MIGT=t;await listEmp();if(FNIT)await loadFicha(FNIT);render()}
async function loadEq(){if(ME.rol!=='admin'||!db)return;
  try{EQ=docsOf(await tmo(db.collection('equipo').get())).filter(x=>x.uid).map(x=>({uid:x.uid,nombre:x.nombre||'',emps:JSON.parse(x.empresas||'[]')}))}catch(e){EQ=[]}
  try{SOL=docsOf(await tmo(db.collection('solicitudes').get())).filter(x=>x.uid&&!EQ.some(m=>m.uid===x.uid))}catch(e){SOL=[]}
  await renderEq()}
async function renderEq(){if(ME.rol!=='admin')return;const ids=[...EQ,...SOL].map(x=>x.uid);
  const ps=USR&&ids.length?await USR.profiles(ids).catch(()=>({})):{};const nm=x=>(ps[x.uid]&&ps[x.uid].name)||'';
  $('#soltab').innerHTML=SOL.length?`<tr><th>Persona</th><th>Nombre que escribió</th><th>Fecha</th><th></th></tr>`+SOL.map(x=>`<tr><td>${esc(nm(x)||'Sin nombre visible')}</td><td>${esc(x.nombre||'')}</td><td>${esc(new Date(+x.at||0).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'}))}</td><td><button class="sm pri" data-solok="${esc(x.uid)}">Aprobar</button> <button class="sm" data-solno="${esc(x.uid)}">Rechazar</button></td></tr>`).join(''):'<tr><td class="legend">No hay solicitudes pendientes.</td></tr>';
  const nom=x=>nm(x)||x.nombre||'Auxiliar sin nombre visible';
  $('#eqtab').innerHTML=EQ.length?`<tr><th>Persona</th><th>Rol</th><th>Empresas asignadas</th><th></th></tr>`+EQ.map(x=>`<tr><td>${esc(nom(x))}</td><td>Auxiliar</td><td><div class="chks">${EMP.map(e=>`<label><input type="checkbox" data-eqe="${esc(x.uid)}" value="${esc(e.nit)}"${x.emps.includes(e.nit)?' checked':''}>${esc(e.razon||e.nit)}</label>`).join('')}</div></td><td><button class="sm" data-eqdel="${esc(x.uid)}">Quitar acceso</button></td></tr>`).join(''):'<tr><td class="legend">Aún no hay auxiliares.</td></tr>'}

const ART='https://claude.ai/artifact/118Q3LraizhpA2wa66B3zC';
const LS=(n,a)=>'rst-'+n+'-'+a,PD=(n,a)=>'empresas/'+n+'/periodos/'+a,ED=n=>'empresas/'+n;
/* Tarea 165: el listado DIAN de una empresa grande no cabe en un solo documento (límite 256 KB). Los documentos del listado (S.dian.docs)
   se guardan aparte, uno por mes en empresas/{nit}/dian/{año-mm}; el periodo guarda el resto con dian.split=1. Solo se escriben los meses que cambian. */
const DSP=(n,a,m)=>'empresas/'+n+'/dian/'+a+'-'+String(m).padStart(2,'0');let DSC={};
async function dsGuardar(n,a){const D=(S.dian&&S.dian.docs)||[],G={};for(const d of D){const m=+d.m||+String(d.f||'').slice(5,7)||0;(G[m]=G[m]||[]).push(d)}
  for(let m=0;m<=12;m++){const j=JSON.stringify(G[m]||[]),k=n+'|'+a+'|'+m;if(DSC[k]===j)continue;if(!G[m]&&DSC[k]===undefined)continue;await db.doc(DSP(n,a,m)).set({json:j,at:Date.now()});DSC[k]=j}}
async function dsCargar(n,a,s){if(!s||!s.dian||!s.dian.split)return;const L=await Promise.all(Array.from({length:13},(_,m)=>dget(DSP(n,a,m)).catch(()=>null)));const out=[];
  L.forEach((d,m)=>{const j=d&&d.json?d.json:'[]';DSC[n+'|'+a+'|'+m]=j;try{out.push(...JSON.parse(j))}catch(e){}});s.dian.docs=out}
const st=t=>$('#savest').textContent=t;
const lsGet=k=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const tmo=p=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j('t'),10000))]);
const dget=async p=>{const s=await tmo(db.doc(p).get());return s&&(typeof s.data==='function'?s.data():s)};
async function loadMuni(cod){if(!cod)return;const l=lsGet('rst-muni')||{};if(l[cod])MUNI[cod]=Object.assign({},l[cod],MUNI[cod]||{});
  if(db){try{const d=await dget('municipios/'+cod);if(d&&d.json)MUNI[cod]=Object.assign(MUNI[cod]||{},JSON.parse(d.json))}catch(e){}}}
async function saveMuni(cod){if(!cod||!MUNI[cod])return false;MUNI[cod].n=S.cfg.mun;const l=lsGet('rst-muni')||{};l[cod]=MUNI[cod];lsSet('rst-muni',l);
  if(!db)return false;try{await db.doc('municipios/'+cod).set({n:S.cfg.mun,json:JSON.stringify(MUNI[cod]),at:Date.now()});return true}catch(e){return false}}
function addEmp(){const F=S.cfg,i=EMP.findIndex(e=>e.nit===F.nit),e={nit:F.nit,dv:F.dv,razon:F.razon};if(i<0)EMP.push(e);else EMP[i]=e;lsSet('rst-empresas',EMP);lsSet('rst-last',F.nit)}
function persist(){dirty=true;lsSet(LS(S.cfg.nit,S.anio),S);addEmp();
  clearTimeout(saveT);saveT=setTimeout(flush,1200);st(db?'Cambios pendientes…':'Guardado en este navegador')}
async function flush(){if(!db||saving||!dirty)return;saving=true;dirty=false;st('Guardando…');const F=S.cfg;
  try{const P=typeof fichaPrevia==='function'?await fichaPrevia(F.nit):null;
    if(P==='conflicto'){saving=false;fichaConflicto(F.nit);return}
    if(P==='bloqueado'){saving=false;dirty=true;saveT=setTimeout(flush,1200);return}
    const Q=typeof perPrevia==='function'?await perPrevia(F.nit,S.anio):null;
    if(Q==='conflicto'){saving=false;fichaConflicto(F.nit);return}
    await dsGuardar(F.nit,S.anio);await perGuardarLinea(F.nit,S.anio,Q);
    await fichaGuardarLinea(F.nit,P);
    st('Guardado · '+new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}))}
  catch(e){dirty=true;st('No se pudo guardar en línea; copia en este navegador')}
  saving=false;if(dirty)saveT=setTimeout(flush,1200)}
async function load(n,a,cfNew){clearTimeout(saveT);if(dirty)await flush();if(!okEmp(n)){if(!EMP.length)return;n=EMP[0].nit}await loadFicha(n,!!cfNew);let s=null,cf=cfNew||null;if(typeof perBase==='function')perBase(null);
  if(db&&!cfNew){try{const d=await dget(PD(n,a));if(typeof perBase==='function')perBase(d);if(d&&d.json){s=JSON.parse(d.json);await dsCargar(n,a,s);if(s.dian&&s.dian.split&&!(s.dian.docs||[]).length&&typeof dsRecuperar==='function')dsRecuperar(n,a,s)}}catch(e){}
    if(!s&&n===BASE.nit){try{const d=await dget('periodos/'+a);if(d&&d.json)s=JSON.parse(d.json)}catch(e){}}
    if(!s){try{const d=await dget(ED(n));if(d&&d.cfg)cf=JSON.parse(d.cfg)}catch(e){}}}
  if(!s&&!cfNew)s=lsGet(LS(n,a))||(n===BASE.nit?lsGet('rst2593-'+a):null);
  if(!s&&!cf){const p=[a-1,a+1].map(y=>lsGet(LS(n,y))).find(Boolean);cf=p?p.cfg:(n===BASE.nit?BASE:null)}
  if(!s&&!cf){const e=EMP.find(x=>x.nit===n);cf=Object.assign({},BASE,{nit:n,dv:e?e.dv:'',razon:e?e.razon:'',grupo:'g2',ciiu:'',acts:[{ciiu:'',pct:100,tar:0}]})}
  S=s&&s.v===1?s:DEF(a,cf);S.anio=a;S.cfg.nit=n;addEmp();await loadMuni(S.cfg.munCod);autoTar();await loadPrev(n,a);await loadXml(n,a);await loadPuc(n);await loadPlan(n);if(typeof loadTer==='function'){await loadTer(n);await loadSal(n,a)}if(typeof lockEmp==='function')await lockEmp(n);if(typeof xdLis==='function')xdLis();if(typeof mcLoad==='function')await mcLoad();
  if(!s){dirty=true;lsSet(LS(n,a),S);flush()}
  setHash();render();st(db?'Guardado en línea':'Guardado en este navegador');if(typeof procBandeja==='function')setTimeout(procBandeja,0)}
async function listEmp(){const loc=lsGet('rst-empresas')||[];let rem=[];
  if(db){try{const q=await tmo(db.collection('empresas').get());const arr=(q&&(q.docs||q))||[];
    rem=[...arr].map(d=>typeof d.data==='function'?d.data():d).filter(x=>x&&x.nit).map(x=>({nit:x.nit,dv:x.dv,razon:x.razon}))}catch(e){}}
  const m=new Map();for(const e of [...(ME.rol==='aux'?[]:loc),...rem])m.set(e.nit,e);EMP=[...m.values()].filter(e=>okEmp(e.nit));renderEmp();if(ME.rol==='admin')renderEq()}
function renderEmp(){if(okEmp(S.cfg.nit)&&!EMP.some(e=>e.nit===S.cfg.nit))EMP.push({nit:S.cfg.nit,dv:S.cfg.dv,razon:S.cfg.razon});
  EMP.sort((x,y)=>String(x.razon).localeCompare(String(y.razon)));
  $('#emp').innerHTML=EMP.map(e=>`<option value="${esc(e.nit)}"${e.nit===S.cfg.nit?' selected':''}>${esc(e.razon||'Sin nombre')} · ${esc(e.nit)}${e.dv?'-'+esc(e.dv):''}</option>`).join('');
  $('#anio').innerHTML=[2024,2025,2026,2027].map(y=>`<option${y===S.anio?' selected':''}>${y}</option>`).join('')}
let VIEW='inicio';
function setHash(){const h='n'+S.cfg.nit+'-'+VIEW;try{if(location.hash.slice(1)!==h)history.replaceState(null,'','#'+h)}catch(e){}}
function parseHash(){const h=location.hash.slice(1),m=h.match(/^n(\d{5,15})(?:-([a-z0-9]+))?$/);return m?{nit:m[1],view:m[2]||VIEW}:{nit:null,view:h||VIEW}}
let nuevo=null;
function openEmp(){nuevo=null;['#empNit','#empDv','#empRaz','#empNiif','#empDrive'].forEach(s=>$(s).value='');$('#empReg').value='simple';$('#empModo').value='';$('#empMsg').textContent='';$('#dlgemp').showModal()}

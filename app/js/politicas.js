/* PN1 (16-dic-2026): Políticas contables NIIF por empresa.
   Clave nueva: empresas/{nit}/docleg/politicas = {at, json}, con json = texto JSON de {actual:{...}, historial:[...]}.
   Cada versión: version, url, fileId, nombre, grupo ('1'|'2'|'3'), fechaAprob (AAAA-MM-DD), aprobadoPor, estado ('pendiente'|'borrador'|'aprobada'), nota, at, por.
   En el historial, además: reemplazadaEn y reemplazadaPor. Ninguna versión se borra.
   No sube archivos: guarda el enlace o el ID de Drive. No escribe en la ficha, salvo ficha.niif cuando se pulsa
   "Usar grupo N del documento en la Ficha" (relee empresas/{nit} y cambia solo ese campo). */
const POLP=n=>'empresas/'+n+'/docleg/politicas';
const POLEST={pendiente:'Pendiente',borrador:'Borrador',aprobada:'Aprobada'};
const POLRO='Solo lectura: presiona Editar aquí para cambiar';
let POL={n:'',ok:false,err:'',d:null,cargando:null};
const polF=f=>f?f.split('-').reverse().join('/'):'';
const polG=g=>g&&NIIF[g]?NIIF[g]:'Sin grupo';
const polUrl=id=>id?'https://drive.google.com/file/d/'+id+'/view':'';
const polVacio=()=>({actual:null,historial:[]});
/* enlace de Drive o ID del archivo -> ID normalizado; las carpetas no se aceptan */
function polFid(v){const s=String(v||'').trim();if(!s)return{id:''};
  if(/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//i.test(s))return{err:'Ese enlace es de una carpeta. Pegue el enlace del archivo de políticas.'};
  let m;if(/^https?:\/\//i.test(s)){if(!/^https:\/\/(drive|docs)\.google\.com\//i.test(s))return{err:'El enlace debe ser de Google Drive (drive.google.com o docs.google.com).'};
    if((m=s.match(/\/d\/([\w-]{20,})/))||(m=s.match(/[?&]id=([\w-]{20,})/)))return{id:m[1]};return{err:'No encontré el ID del archivo en ese enlace de Drive.'}}
  if(/^[\w-]{20,}$/.test(s))return{id:s};return{err:'Pegue un enlace de Drive (https://drive.google.com/file/d/…) o el ID del archivo.'}}
function polFechaOk(f){if(!/^\d{4}-\d{2}-\d{2}$/.test(f||''))return false;const d=new Date(f+'T00:00:00');if(isNaN(d)||d.toISOString().slice(0,10)!==f)return false;
  const hoy=new Date();hoy.setHours(23,59,59,999);return +f.slice(0,4)>=2000&&d<=hoy}
/* estado que se muestra: sin registro o sin enlace = pendiente */
const polEst=a=>!a||!a.fileId?'pendiente':(POLEST[a.estado]?a.estado:'pendiente');
const polChip=e=>e==='aprobada'?'vigente':e==='borrador'?'porvencer':'falta';
function polParse(raw){if(!raw)return polVacio();let j=raw.json;if(typeof j==='string'){try{j=JSON.parse(j)}catch(e){throw new Error('dañado')}}
  if(!j||typeof j!=='object')throw new Error('dañado');return{actual:j.actual||null,historial:Array.isArray(j.historial)?j.historial:[]}}
async function polLeer(n){if(!db)throw new Error('sin base');return polParse(await dget(POLP(n)))}
async function polCargar(f){const n=S&&S.cfg&&S.cfg.nit;if(!n)return;if(POL.n===n&&POL.ok&&!f)return;
  if(POL.cargando&&POL.n===n&&!f)return POL.cargando;
  POL={n,ok:false,err:'',d:null,cargando:null};
  POL.cargando=(async()=>{try{const d=await polLeer(n);if(POL.n!==n)return;POL.d=d;POL.ok=true}
    catch(e){if(POL.n!==n)return;POL.err=e&&e.message==='sin base'?'Sin conexión con la base en línea: no se pueden ver las políticas.':e&&e.message==='dañado'?'El registro guardado de políticas no se pudo leer; no se modificará.':'No se pudieron leer las políticas.'}
    finally{if(POL.n===n)POL.cargando=null}
    try{polPintar();polFicha()}catch(x){}})();return POL.cargando}
const polEditable=()=>!RO&&!!db&&(ME.rol==='admin'||ME.rol==='aux');
/* ---------- tarjeta en Documentos legales ---------- */
function polPintar(){if(VIEW!=='docleg')return;const v=$('#v-docleg');if(!v)return;let b=$('#polbox');
  if(!b){const ref=$('#dlmsg');ref.insertAdjacentHTML('beforebegin','<div id="polbox" style="margin-top:16px"></div>');b=$('#polbox')}
  if(!POL.ok){b.innerHTML=`<div class="dlrow"><div class="dlh"><b>Políticas contables NIIF</b><span class="dlst">${POL.err?'Sin datos':'Cargando…'}</span><small>${esc(POL.err||'Leyendo el registro de la empresa…')}</small></div></div>`;if(!POL.err)polCargar();return}
  const D=POL.d,A=D.actual,E=polEst(A),ed=polEditable(),dis=ed?'':` disabled title="${POLRO}"`,fn=String(FICHA.niif||''),gd=A&&A.grupo?String(A.grupo):'';
  const det=A?[A.version?'Versión '+A.version:'Sin versión',A.fechaAprob?'fecha de aprobación '+polF(A.fechaAprob):'sin fecha de aprobación',polG(gd)].join(' · '):'Sin registro de políticas contables para esta empresa';
  let aviso='';
  if(gd&&fn&&fn!==gd)aviso=`<p class="dif" style="margin:8px 0 0">El grupo NIIF de la Ficha (${esc(polG(fn))}) no coincide con el de las políticas (${esc(polG(gd))}).</p>`;
  else if(gd&&!fn)aviso=`<p class="dif" style="margin:8px 0 0">La Ficha no tiene grupo NIIF.</p><div class="row"><button class="sm" id="polusar" data-g="${esc(gd)}"${dis}>Usar grupo ${esc(gd)} del documento en la Ficha</button></div>`;
  const H=[...D.historial].sort((p,q)=>(+q.reemplazadaEn||+q.at||0)-(+p.reemplazadaEn||+p.at||0));
  const hist=`<details id="polhist" style="margin-top:8px"><summary>Historial de versiones (${H.length})</summary>${H.length?`<div class="scroll"><table><tr><th>Versión</th><th>Estado</th><th>Aprobación</th><th>Grupo</th><th>Registrada</th><th>Reemplazada</th><th>Archivo</th></tr>${H.map(h=>`<tr><td>${esc(h.version||'')}</td><td>${esc(POLEST[polEst(h)])}</td><td>${esc(polF(h.fechaAprob))}</td><td>${esc(polG(h.grupo))}</td><td>${h.at?esc(new Date(h.at).toLocaleString('es-CO'))+(h.por?' · '+esc(h.por):''):''}</td><td>${h.reemplazadaEn?esc(new Date(h.reemplazadaEn).toLocaleString('es-CO'))+(h.reemplazadaPor?' · '+esc(h.reemplazadaPor):''):''}</td><td>${h.fileId?`<a href="${esc(polUrl(h.fileId))}" target="_blank" rel="noopener noreferrer">Abrir</a>`:''}</td></tr>`).join('')}</table></div>`:'<p class="legend">Todavía no hay versiones anteriores.</p>'}</details>`;
  const f0=A||{},sel=(id,ops,v)=>`<select id="${id}"${dis}>${ops.map(([k,t])=>`<option value="${k}"${String(v??'')===k?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  const form=`<details id="polform" style="margin-top:8px"${POL.abierto?' open':''}><summary>${A?'Nueva versión':'Registrar políticas'}</summary>
    <div class="form" style="margin-top:8px"><label>Enlace de Drive o ID del archivo<input id="polurl" autocomplete="off" placeholder="https://drive.google.com/file/d/…" value="${esc(f0.fileId?polUrl(f0.fileId):'')}"${dis}></label>
    <label>Nombre del documento<input id="polnom" value="${esc(f0.nombre||'Políticas contables NIIF')}"${dis}></label>
    <label>Versión<input id="polver" value="${esc(f0.version||'')}" placeholder="Por ejemplo 1 o 2026-1"${dis}></label>
    <label>Fecha de aprobación<input type="date" id="polfec" value="${esc(f0.fechaAprob||'')}"${dis}></label>
    <label>Grupo NIIF del documento${sel('polgru',[['','Elija'],...Object.entries(NIIF)],f0.grupo||fn)}</label>
    <label>Estado${sel('polest',Object.entries(POLEST),f0.estado||'pendiente')}</label>
    <label>Aprobado por<input id="polapr" value="${esc(f0.aprobadoPor||'')}" placeholder="Asamblea, junta o representante"${dis}></label>
    <label>Nota<input id="polnota" value="${esc(f0.nota||'')}"${dis}></label></div>
    <div class="row"><button class="pri" id="polreg"${dis}>${A?'Nueva versión':'Registrar'}</button></div></details>`;
  b.innerHTML=`<div class="dlrow" id="polrow"><div class="dlh"><b>Políticas contables NIIF</b><span class="dlst ${polChip(E)}">${esc(POLEST[E])}</span><small>${esc(det)}${A&&A.at?` · registrada el ${esc(new Date(A.at).toLocaleDateString('es-CO'))}${A.por?' por '+esc(A.por):''}`:''}</small></div>
    <div class="dlc">${A&&A.nota?`<p class="legend">${esc(A.nota)}</p>`:''}<div class="row" style="align-items:center">${A&&A.fileId?`<a class="btn" id="polabrir" href="${esc(polUrl(A.fileId))}" target="_blank" rel="noopener noreferrer">Abrir en Drive</a>`:'<span class="legend">Sin enlace al archivo.</span>'}</div>
    ${aviso}${ed?'':`<p class="legend" id="polro">${POLRO}.</p>`}${hist}${form}<p class="note" id="polmsg">${esc(POL.msg||'')}</p></div></div>`;POL.msg=''}
/* lo que se va a guardar y lo que cambia */
function polLeerForm(){const v=id=>($('#'+id)||{}).value||'',L=polFid(v('polurl'));
  const o={version:v('polver').trim(),fileId:L.id||'',nombre:v('polnom').trim()||'Políticas contables NIIF',grupo:v('polgru'),fechaAprob:v('polfec'),aprobadoPor:v('polapr').trim(),estado:v('polest'),nota:v('polnota').trim()};
  o.url=polUrl(o.fileId);const err=[];if(L.err)err.push(L.err);
  if(o.fechaAprob&&!polFechaOk(o.fechaAprob))err.push('La fecha de aprobación no es válida (no puede ser futura ni anterior al 2000).');
  if(o.grupo&&!NIIF[o.grupo])err.push('Elija el grupo NIIF 1, 2 o 3.');if(!POLEST[o.estado])err.push('Elija el estado.');
  if(o.estado==='aprobada'){const f=[];if(!o.fileId)f.push('el enlace');if(!o.version)f.push('la versión');if(!o.fechaAprob)f.push('la fecha de aprobación');if(!o.grupo)f.push('el grupo NIIF');
    if(f.length)err.push('Para marcarla como aprobada falta '+f.join(', ').replace(/, ([^,]*)$/,' y $1')+'.')}
  if(!o.fileId&&!o.version&&!o.fechaAprob&&!o.grupo&&o.estado==='pendiente'&&!o.nota)err.push('No hay nada que registrar.');return{o,err}}
const POLCAMPOS=[['fileId','Archivo (ID de Drive)'],['nombre','Nombre'],['version','Versión'],['fechaAprob','Fecha de aprobación'],['grupo','Grupo NIIF'],['estado','Estado'],['aprobadoPor','Aprobado por'],['nota','Nota']];
const polVal=(k,v)=>k==='fechaAprob'?polF(v):k==='grupo'?(v?polG(v):''):k==='estado'?(POLEST[v]||''):String(v||'');
function polDialogo(o,A){let d=$('#poldlg');if(!d){document.body.insertAdjacentHTML('beforeend','<dialog id="poldlg" style="max-width:720px"><h3 style="margin-top:0" id="poldt"></h3><div id="poldc"></div><div class="row"><button class="pri" id="polok">Confirmar y guardar</button><button id="polno">Cancelar</button></div></dialog>');d=$('#poldlg')}
  const fil=POLCAMPOS.map(([k,t])=>{const a=A?polVal(k,A[k]):'',b=polVal(k,o[k]);return`<tr${a!==b?' style="font-weight:700"':''}><td>${esc(t)}</td><td>${esc(a||'—')}</td><td>${esc(b||'—')}</td></tr>`}).join('');
  $('#poldt').textContent=A?'Nueva versión de las políticas contables':'Registrar políticas contables';
  $('#poldc').innerHTML=`<table><tr><th>Campo</th><th>${A?'Versión actual':'Antes'}</th><th>Nueva</th></tr>${fil}</table>
    <p class="note">${A?`La versión actual${A.version?' ('+esc(A.version)+')':''} pasa al historial con la fecha y quién la reemplazó. No se borra ninguna versión.`:'Se crea el registro de políticas de esta empresa.'} Solo se guarda en <b>${esc(POLP(S.cfg.nit))}</b>; la Ficha no cambia.</p>
    ${A&&A.version&&A.version===o.version?'<p class="dif">La versión nueva tiene el mismo número que la actual.</p>':''}`;
  return new Promise(res=>{d.showModal();$('#polok').onclick=()=>{d.close();res(true)};$('#polno').onclick=()=>{d.close();res(false)}})}
async function polRegistrar(){const m=$('#polmsg');if(!polEditable()){m.textContent=POLRO+'.';return}
  const {o,err}=polLeerForm();if(err.length){m.textContent=err.join(' ');return}
  const n=S.cfg.nit,A0=POL.d.actual;if(!(await polDialogo(o,A0)))return;
  m.textContent='Guardando…';
  try{let D;try{D=await polLeer(n)}catch(e){m.textContent=e&&e.message==='dañado'?'El registro guardado no se pudo leer; no se modificó.':'No se pudo releer el registro; no se guardó.';return}
    const aOk=JSON.stringify(D.actual||null)===JSON.stringify(A0||null);
    if(!aOk){POL.d=D;POL.msg='Otra sesión cambió las políticas mientras usted editaba. No se guardó nada: revise la versión actual y vuelva a intentar.';polPintar();return}
    if(RO||S.cfg.nit!==n){m.textContent='No se guardó: la empresa cambió o pasó a solo lectura.';return}
    const ahora=Date.now(),por=typeof lkNom==='function'?await lkNom():'';
    const J={actual:Object.assign({},o,{at:ahora,por}),historial:D.historial.slice()};
    if(D.actual)J.historial.push(Object.assign({},D.actual,{reemplazadaEn:ahora,reemplazadaPor:por}));
    await db.doc(POLP(n)).set({at:ahora,json:JSON.stringify(J)});
    POL.d=J;POL.abierto=false;POL.msg=A0?'Se guardó la nueva versión; la anterior quedó en el historial.':'Se registraron las políticas contables.';polPintar();polFicha()}
  catch(e){m.textContent='No se pudo guardar ('+(e&&(e.code||e.message)||'error')+'). No cambió nada.'}}
/* "Usar grupo N del documento en la Ficha": relee la empresa y cambia solo ficha.niif */
async function polUsarGrupo(g){const m=$('#polmsg');if(!polEditable()){m.textContent=POLRO+'.';return}if(!NIIF[g])return;const n=S.cfg.nit;
  if(!(await ask(`¿Poner ${polG(g)} como grupo NIIF en la Ficha de ${S.cfg.razon}? Solo cambia ese campo; los demás datos de la Ficha y de la empresa quedan iguales.`)))return;
  try{const d=await dget(ED(n));if(!d||typeof d.ficha!=='string'){m.textContent='No se pudo leer la Ficha guardada; no se cambió nada.';return}
    let F;try{F=JSON.parse(d.ficha)}catch(e){m.textContent='La Ficha guardada no se pudo leer; no se cambió nada.';return}
    if(F.niif){FICHA.niif=F.niif;m.textContent=`La Ficha ya tiene grupo NIIF (${polG(F.niif)}), puesto por otra sesión. No se cambió.`;polPintar();return}
    if(RO||S.cfg.nit!==n){m.textContent='No se guardó: la empresa cambió o pasó a solo lectura.';return}
    F.niif=g;await db.doc(ED(n)).update({ficha:JSON.stringify(F)});
    if(FNIT===n){FICHA.niif=g;try{lsSet(FD(n),FICHA)}catch(e){}}
    try{render()}catch(e){}POL.msg=`Grupo NIIF de la Ficha: ${polG(g)}.`;polPintar();polFicha()}
  catch(e){m.textContent='No se pudo guardar ('+(e&&(e.code||e.message)||'error')+').'}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#polreg,#polusar');if(!b||b.disabled)return;
  if(b.id==='polreg')polRegistrar();else polUsarGrupo(b.dataset.g)});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='polform')POL.abierto=e.target.open},true);
/* ---------- línea de solo lectura en la Ficha ---------- */
function polFicha(){if(VIEW!=='empresa')return;const box=$('#fichaform');if(!box||!S||!S.cfg)return;let l=$('#polfl');
  if(!l){const g=box.querySelector('[data-fi="niif"]');const lb=g&&g.closest('label');if(!lb)return;lb.insertAdjacentHTML('afterend','<label id="polfl">Políticas contables NIIF<span class="legend" id="polfltx" style="display:block;padding:8px 0"></span></label>');l=$('#polfl')}
  const t=$('#polfltx');if(!POL.ok||POL.n!==S.cfg.nit){t.textContent=POL.err||'Cargando…';polCargar();return}
  const A=POL.d.actual,E=polEst(A);t.innerHTML=`<span class="dlst ${polChip(E)}">${esc(POLEST[E])}</span> ${A&&A.version?'versión '+esc(A.version):''}${A&&A.fechaAprob?' · '+esc(polF(A.fechaAprob)):''} · <a href="${esc(lnk('docleg'))}" data-polir="1">Ver en Documentos legales</a>`}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-polir]');if(!a)return;e.preventDefault();location.hash=lnk('docleg');setTimeout(()=>{const b=$('#polbox');if(b)b.scrollIntoView({block:'center'})},600)});
/* ---------- Administración: empresas por revisar (solo administrador) ---------- */
let POLADM={k:'',rows:null,run:false};
async function polAdmCargar(){if(POLADM.run)return;POLADM.run=true;const out=[];
  try{for(const e of EMP){let fn='',st='pendiente',gd='',err='';
      try{const d=await dget(ED(e.nit));if(d&&d.ficha){try{fn=String(JSON.parse(d.ficha).niif||'')}catch(x){}}}catch(x){err='sin ficha'}
      try{const P=await polLeer(e.nit);st=polEst(P.actual);gd=P.actual&&P.actual.grupo?String(P.actual.grupo):''}catch(x){err=err||'registro ilegible'}
      const mot=[];if(st!=='aprobada')mot.push('Sin políticas aprobadas');if(fn&&gd&&fn!==gd)mot.push(`Grupo distinto (Ficha ${fn}, documento ${gd})`);
      if(mot.length)out.push({nit:e.nit,razon:e.razon||e.nit,fn,gd,st,mot:mot.join(' · ')+(err?' ('+err+')':'')})}}
  finally{POLADM.rows=out;POLADM.k=EMP.map(x=>x.nit).join(',');POLADM.run=false}polAdmPintar()}
function polAdmPintar(){if(VIEW!=='equipo'||ME.rol!=='admin')return;const v=$('#v-equipo');if(!v)return;let b=$('#poladm');
  if(!b){const h=v.querySelector('h2');h.insertAdjacentHTML('afterend','<div class="box adm" id="poladm" style="margin:8px 0"></div>');b=$('#poladm')}
  const R=POLADM.rows;
  b.innerHTML=`<b>Políticas contables NIIF: empresas por revisar</b><p class="legend" style="margin:4px 0">Empresas sin políticas aprobadas (sin registro, pendientes o en borrador) y empresas cuyo grupo del documento es distinto del grupo NIIF de la Ficha. Solo lectura.</p>
    <div class="row"><button class="sm" id="poladmgo" data-keep="1">${R?'Volver a revisar':'Revisar empresas'}</button></div>
    ${POLADM.run?'<p class="note">Revisando…</p>':R?(R.length?`<div class="scroll"><table><tr><th>Empresa</th><th>Grupo de la Ficha</th><th>Grupo del documento</th><th>Estado</th><th>Motivo</th></tr>${R.map(r=>`<tr><td><a href="#n${esc(r.nit)}-docleg">${esc(r.razon)}</a><small style="display:block">NIT ${esc(r.nit)}</small></td><td>${esc(r.fn?polG(r.fn):'Sin definir')}</td><td>${esc(r.gd?polG(r.gd):'—')}</td><td>${esc(POLEST[r.st])}</td><td>${esc(r.mot)}</td></tr>`).join('')}</table></div>`:'<p class="note">Todas las empresas tienen políticas aprobadas y con el mismo grupo de la Ficha.</p>'):''}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#poladmgo');if(!b)return;POLADM.rows=null;polAdmPintar();polAdmCargar().then(polAdmPintar)});
/* ---------- enganches ---------- */
{const o=window.renderDocLeg;if(typeof o==='function')window.renderDocLeg=function(...a){const r=o.apply(this,a);try{if(S&&S.cfg&&POL.n!==S.cfg.nit)POL={n:'',ok:false,err:'',d:null,cargando:null};polPintar()}catch(e){}return r}}
{const o=window.renderFicha;if(typeof o==='function')window.renderFicha=function(...a){const r=o.apply(this,a);try{polFicha()}catch(e){}return r}}
{const o=window.applyRO;if(typeof o==='function')window.applyRO=function(...a){const r=o.apply(this,a);try{polPintar()}catch(e){}return r}}
setTimeout(()=>{try{if(typeof ROID!=='undefined')ROID.add('poladmgo')}catch(x){}},0);
setInterval(()=>{try{if(VIEW==='equipo'&&ME.rol==='admin'&&!$('#poladm'))polAdmPintar()}catch(x){}},1500);
window.addEventListener('hashchange',()=>setTimeout(()=>{try{if(VIEW==='docleg')polPintar();if(VIEW==='empresa')polFicha();if(VIEW==='equipo')polAdmPintar()}catch(x){}},80));
/* la app puede dibujar la vista antes de que cargue este archivo: pintar al cargar */
setTimeout(()=>{try{if(typeof VIEW==='undefined')return;if(VIEW==='docleg')polPintar();if(VIEW==='empresa')polFicha();if(VIEW==='equipo')polAdmPintar()}catch(x){}},0);

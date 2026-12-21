/* Contablemente App · Tarea 187: "Importar respaldo JSON", solo para el propietario (Administración › Equipo y accesos, junto a "Exportar respaldo JSON").
   1) Lee un archivo hecho con "Exportar respaldo JSON".
   2) Lee lo guardado hoy y muestra la vista previa: claves y empresas del archivo, cuáles son nuevas, cuáles cambian y cuáles quedan iguales,
      y la lista de claves guardadas que NO vienen en el archivo (no se borran).
   3) Pide escribir RESTAURAR.
   4) Antes de escribir descarga un respaldo del estado actual (mismo formato del exportador).
   5) Escribe cada clave nueva o distinta con su mismo nombre y su mismo valor (base en línea: misma ruta; navegador: misma clave rst-*).
   No borra nada: las claves guardadas que no vienen en el archivo se listan y se dejan como están.
   La marca de sesión empresas/{nit}/estado/editor no se restaura: es una señal de quién tiene abierta la empresa, no un dato, y restaurarla bloquearía la edición. */
const PBI={R:null,act:null,dif:null,nom:''};
const pbiEsMarca=k=>/^empresas\/[^/]+\/estado\/editor$/.test(k);
const pbiN=n=>Number(n).toLocaleString('es-CO');
function pbiCaja(){const box=document.getElementById('rspbox');if(!box||!ME.owner)return;if(document.getElementById('pbibox'))return;
  box.insertAdjacentHTML('beforeend',`<div id="pbibox" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--line,#D1D1D6)">
    <b>Restaurar desde un respaldo</b><p class="legend" style="margin:4px 0">Lee un archivo hecho con "Exportar respaldo JSON", le muestra qué cambia y solo escribe cuando usted lo confirme. No borra nada.</p>
    <button type="button" id="pbigo" data-keep="1" data-ic="1">Importar respaldo JSON</button><input type="file" id="pbifile" accept=".json,.gz,application/json,application/gzip" hidden>
    <p class="note" id="pbimsg"></p><div id="pbiprev"></div></div>`)}
async function pbiLeerActual(msg){const comp={},cols=[];let nEmp=0;
  if(db){for(const c of RSP_TOP){const ids=await rspLeerCol(c,comp,cols);if(c==='empresas'){nEmp=ids.length;let i=0;
      for(const n of ids){i++;msg(`Leyendo lo guardado hoy: empresa ${i} de ${ids.length}…`);for(const s of RSP_SUB)await rspLeerCol('empresas/'+n+'/'+s,comp,cols)}}}}
  const pers={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^rst/.test(k))pers[k]=localStorage.getItem(k)}
  return{comp,pers,cols,nEmp}}
function pbiEmpresas(R){const s=new Set();for(const k of Object.keys(R.compartidas||{})){const m=k.match(/^empresas\/([^/]+)/);if(m)s.add(m[1])}return s.size}
function pbiStable(v){return JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,q)=>(o[q]=x[q],o),{}):x)}
function pbiComparar(R,A){const d={nuevas:[],cambian:[],iguales:[],marcas:[],soloAct:[]};const eq=(a,b)=>pbiStable(a)===pbiStable(b);
  for(const[k,v]of Object.entries(R.compartidas||{})){if(pbiEsMarca(k)){d.marcas.push(k);continue}if(!(k in A.comp))d.nuevas.push(['c',k]);else if(eq(v,A.comp[k]))d.iguales.push(['c',k]);else d.cambian.push(['c',k])}
  for(const[k,v]of Object.entries(R.personales||{})){if(!(k in A.pers))d.nuevas.push(['p',k]);else if(String(v)===String(A.pers[k]))d.iguales.push(['p',k]);else d.cambian.push(['p',k])}
  for(const k of Object.keys(A.comp))if(!(k in (R.compartidas||{}))&&!pbiEsMarca(k))d.soloAct.push(['c',k]);
  for(const k of Object.keys(A.pers))if(!(k in (R.personales||{})))d.soloAct.push(['p',k]);return d}
const pbiLista=(L,max)=>`<ul style="margin:6px 0 0;padding-left:20px;max-height:220px;overflow:auto;font-size:13px">${L.slice(0,max).map(([t,k])=>`<li>${t==='c'?'En línea':'Navegador'} · <code>${esc(k)}</code></li>`).join('')}${L.length>max?`<li>… y ${pbiN(L.length-max)} más</li>`:''}</ul>`;
function pbiPintar(){const P=document.getElementById('pbiprev');if(!P)return;const R=PBI.R,d=PBI.dif;if(!R||!d){P.innerHTML='';return}
  const nc=Object.keys(R.compartidas||{}).length,np=Object.keys(R.personales||{}).length,ne=pbiEmpresas(R),es=d.nuevas.length+d.cambian.length;
  P.innerHTML=`<div class="box" style="margin-top:8px;max-width:900px">
   <b>Vista previa · ${esc(PBI.nom)}</b><p class="legend" style="margin:4px 0">Respaldo del ${esc(R.fechaLocal||R.fecha||'')}.</p>
   <table style="max-width:560px;margin:8px 0"><tr><th>En el archivo</th><th class="n">Cantidad</th></tr>
    <tr><td>Claves en total</td><td class="n">${pbiN(nc+np)}</td></tr><tr><td>Claves de la base en línea</td><td class="n">${pbiN(nc)}</td></tr>
    <tr><td>Claves del navegador (rst-*)</td><td class="n">${pbiN(np)}</td></tr><tr><td>Empresas</td><td class="n">${pbiN(ne)}</td></tr>
    <tr><th>Frente a lo guardado hoy</th><th></th></tr>
    <tr><td>Nuevas (no existen hoy)</td><td class="n">${pbiN(d.nuevas.length)}</td></tr><tr><td>Distintas (se reemplazan por las del archivo)</td><td class="n">${pbiN(d.cambian.length)}</td></tr>
    <tr><td>Iguales (no se escriben)</td><td class="n">${pbiN(d.iguales.length)}</td></tr>
    <tr><td>Guardadas hoy que no vienen en el archivo (no se borran)</td><td class="n">${pbiN(d.soloAct.length)}</td></tr></table>
   ${d.cambian.length?`<details><summary>Ver las claves distintas (${pbiN(d.cambian.length)})</summary>${pbiLista(d.cambian,300)}</details>`:''}
   ${d.nuevas.length?`<details><summary>Ver las claves nuevas (${pbiN(d.nuevas.length)})</summary>${pbiLista(d.nuevas,300)}</details>`:''}
   ${d.soloAct.length?`<details><summary>Ver las claves que no están en el archivo (${pbiN(d.soloAct.length)})</summary><p class="legend" style="margin:4px 0">Estas claves se quedan como están. Si quiere borrar alguna, dígamelo aparte; esta función no borra nada.</p>${pbiLista(d.soloAct,500)}</details>`:''}
   ${d.marcas.length?`<p class="legend" style="margin:6px 0">${pbiN(d.marcas.length)} marca(s) de sesión abierta (estado/editor) no se restauran: no son datos y bloquearían la edición.</p>`:''}
   ${es?`<p style="margin:12px 0 6px">Antes de escribir se descargará un respaldo de lo guardado hoy. Para continuar escriba <b>RESTAURAR</b>:</p>
   <div class="row"><input id="pbiconf" autocomplete="off" placeholder="RESTAURAR" aria-label="Escriba RESTAURAR para confirmar" style="max-width:220px"><button type="button" class="pri" id="pbiok" data-keep="1" data-ic="1" disabled>Restaurar ${pbiN(es)} claves</button><button type="button" id="pbicancel" data-keep="1" data-ic="1">Cancelar</button></div>`
   :`<p style="margin:12px 0 0"><b>No hay nada que restaurar:</b> todo lo del archivo es igual a lo guardado hoy.</p><button type="button" id="pbicancel" data-keep="1" data-ic="1">Cerrar</button>`}</div>`}
async function pbiArchivo(f){const m=document.getElementById('pbimsg'),say=t=>{m.textContent=t};PBI.R=null;PBI.dif=null;pbiPintar();
  if(!ME.owner){say('Solo el propietario puede restaurar un respaldo.');return}
  if(typeof RO!=='undefined'&&RO){say('La empresa abierta está en solo lectura (otra sesión la tiene abierta). Ciérrela allá o use "Editar aquí" antes de restaurar.');return}
  let R=null;try{let t;const cab=new Uint8Array(await f.slice(0,2).arrayBuffer());if(cab[0]===0x1f&&cab[1]===0x8b)t=await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text();else t=await f.text();R=JSON.parse(t)}catch(e){say('El archivo no es un JSON válido.');return}
  if(!R||R.tipo!=='respaldo'||typeof R.compartidas!=='object'||typeof R.personales!=='object'){say('Este archivo no parece un respaldo hecho con "Exportar respaldo JSON". No se cargó nada.');return}
  say('Leyendo lo guardado hoy para comparar…');let A;try{A=await pbiLeerActual(say)}catch(e){say('No se pudo leer lo guardado hoy: '+(e&&e.message||e));return}
  if((A.cols||[]).some(c=>c.error)){say('Algunas colecciones de hoy no se pudieron leer; la comparación podría estar incompleta. Revise la vista previa antes de confirmar.')}else say('');
  PBI.R=R;PBI.act=A;PBI.nom=f.name;PBI.dif=pbiComparar(R,A);pbiPintar()}
async function pbiDescargar(nom,txt){const blob=new Blob([txt],{type:'application/json'});const dl=await claude.use('downloads').catch(()=>null);
  if(dl){try{await dl.save({filename:nom,data:blob});return true}catch(x){}}
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return true}catch(x){return false}}
async function pbiRestaurar(){const m=document.getElementById('pbimsg'),b=document.getElementById('pbiok'),say=t=>{m.textContent=t};const R=PBI.R,d=PBI.dif,A=PBI.act;
  if(!R||!d||!A)return;if((document.getElementById('pbiconf')||{}).value!=='RESTAURAR'){say('Escriba RESTAURAR para confirmar.');return}
  if(typeof RO!=='undefined'&&RO){say('La empresa abierta está en solo lectura; no se escribió nada.');return}
  b.disabled=true;
  /* respaldo automático de lo guardado hoy, con el mismo formato del exportador */
  const ahora=new Date(),p=n=>String(n).padStart(2,'0'),kc=Object.keys(A.comp).sort(),kp=Object.keys(A.pers).sort();
  const B={app:'Contablemente App',tipo:'respaldo',fecha:ahora.toISOString(),fechaLocal:ahora.toLocaleString('es-CO'),nota:'Respaldo automático tomado justo antes de restaurar otro respaldo. Mismo formato de "Exportar respaldo JSON".',
    conteo:{claves:kc.length+kp.length,compartidas:kc.length,personales:kp.length,empresas:A.nEmp},claves:{compartidas:kc,personales:kp},colecciones:A.cols,
    compartidas:Object.fromEntries(kc.map(k=>[k,A.comp[k]])),personales:Object.fromEntries(kp.map(k=>[k,A.pers[k]]))};
  const nom=`respaldo-antes-de-restaurar-${ahora.getFullYear()}${p(ahora.getMonth()+1)}${p(ahora.getDate())}-${p(ahora.getHours())}${p(ahora.getMinutes())}.json`;
  say('Descargando el respaldo de lo guardado hoy…');if(!(await pbiDescargar(nom,JSON.stringify(B)))){say('No se pudo descargar el respaldo previo. No se escribió nada.');b.disabled=false;return}
  const L=[...d.nuevas,...d.cambian];let ok=0,okC=0,okP=0;const err=[];
  for(let i=0;i<L.length;i++){const[t,k]=L[i];if(i%10===0)say(`Restaurando ${pbiN(i+1)} de ${pbiN(L.length)}…`);
    try{if(t==='c'){if(!db)throw new Error('sin base en línea');await db.doc(k).set(R.compartidas[k]);okC++}else{localStorage.setItem(k,R.personales[k]);okP++}ok++}catch(e){err.push([t,k,String(e&&e.message||e)])}}
  PBI.R=null;PBI.dif=null;pbiPintar();
  const P=document.getElementById('pbiprev');
  say('');P.innerHTML=`<div class="box" style="margin-top:8px;max-width:900px"><b>Restauración terminada</b>
    <p style="margin:6px 0">Restauradas <b>${pbiN(ok)}</b> de ${pbiN(L.length)} claves (${pbiN(okC)} en línea, ${pbiN(okP)} del navegador). Iguales sin escribir: ${pbiN(d.iguales.length)}. No se borró ninguna clave.</p>
    <p class="legend" style="margin:4px 0">Respaldo previo descargado: ${esc(nom)}</p>
    ${err.length?`<p class="dif" style="margin:6px 0">${pbiN(err.length)} claves no se pudieron escribir:</p><ul style="font-size:13px;max-height:200px;overflow:auto">${err.slice(0,200).map(([t,k,e])=>`<li><code>${esc(k)}</code> · ${esc(e)}</li>`).join('')}</ul>`:''}
    <p style="margin:8px 0 6px">Recargue la app para ver los datos restaurados.</p><button type="button" class="pri" id="pbireload" data-keep="1" data-ic="1">Recargar la app</button></div>`}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#pbigo,#pbiok,#pbicancel,#pbireload');if(!t)return;
  if(t.id==='pbigo'){const f=document.getElementById('pbifile');f.value='';f.click()}
  else if(t.id==='pbiok')pbiRestaurar();
  else if(t.id==='pbicancel'){PBI.R=null;PBI.dif=null;pbiPintar();document.getElementById('pbimsg').textContent='No se restauró nada.'}
  else if(t.id==='pbireload')location.reload()});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='pbifile'&&e.target.files&&e.target.files[0])pbiArchivo(e.target.files[0])});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='pbiconf'){const b=document.getElementById('pbiok');if(b)b.disabled=e.target.value!=='RESTAURAR'}});
if(typeof ROID!=='undefined')['pbigo','pbicancel','pbireload'].forEach(i=>ROID.add(i));
setInterval(()=>{try{if(typeof VIEW!=='undefined'&&VIEW==='equipo')pbiCaja()}catch(x){}},1000);

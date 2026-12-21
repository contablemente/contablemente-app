/* Contablemente App · Tarea 167: "Exportar respaldo JSON", solo para el propietario del artefacto.
   SOLO LECTURA: lee la base en línea del artefacto (colecciones compartidas) y la copia de este navegador (localStorage, claves rst-*),
   y descarga un único archivo JSON con los valores tal como están guardados. No escribe, borra, renombra ni migra nada. */
const RSP_TOP=['app','equipo','solicitudes','municipios','periodos','empresas','cartera_clientes','cartera_facturas','cartera_pagos','comision_config','comision_liquidaciones','pendientes_v1'];
const RSP_SUB=['periodos','xml','meses','puc','estado','cierres','consecutivos','bancos','nomina','dian','terceros','activos','niif','saldos','ppto','paquetes','admin','docleg'];
async function rspLeerCol(path,out,cols){let q=null;try{q=await db.collection(path).get()}catch(e){cols.push({coleccion:path,error:String(e&&(e.code||e.message)||e)});return[]}
  const D=(q&&q.docs)||[];cols.push({coleccion:path,documentos:D.length});const ids=[];
  for(const d of D){const id=d.id;if(!id)continue;const v=typeof d.data==='function'?d.data():d;out[path+'/'+id]=v;ids.push(id)}return ids}
/* Armar el respaldo (solo lee). Devuelve {txt,nom,R,kc,kp,nEmp,cols}. */
async function rspArmar(m){const comp={},cols=[];let nEmp=0;m.textContent='Leyendo la base en línea…';
  if(db){for(const c of RSP_TOP){const ids=await rspLeerCol(c,comp,cols);if(c==='empresas'){nEmp=ids.length;let i=0;
        for(const n of ids){i++;m.textContent=`Leyendo empresa ${i} de ${ids.length}…`;for(const s of RSP_SUB)await rspLeerCol('empresas/'+n+'/'+s,comp,cols)}}}}
  const pers={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^rst/.test(k))pers[k]=localStorage.getItem(k)}
  const kc=Object.keys(comp).sort(),kp=Object.keys(pers).sort(),ahora=new Date();
  const R={app:'Contablemente App',tipo:'respaldo',fecha:ahora.toISOString(),fechaLocal:ahora.toLocaleString('es-CO'),
    nota:'Respaldo de solo lectura. "compartidas": documentos de la base en línea del artefacto (ruta completa como clave, valor sin modificar). "personales": copia guardada en este navegador (localStorage, claves rst-*, texto sin modificar).',
    conteo:{claves:kc.length+kp.length,compartidas:kc.length,personales:kp.length,empresas:nEmp},
    claves:{compartidas:kc,personales:kp},colecciones:cols,
    compartidas:Object.fromEntries(kc.map(k=>[k,comp[k]])),personales:Object.fromEntries(kp.map(k=>[k,pers[k]]))};
  const txt=JSON.stringify(R),p=n=>String(n).padStart(2,'0'),nom=`respaldo-contablemente-${ahora.getFullYear()}${p(ahora.getMonth()+1)}${p(ahora.getDate())}-${p(ahora.getHours())}${p(ahora.getMinutes())}.json`;
  return {txt,nom,R,kc,kp,nEmp,cols}}
function rspResumen(A){const err=A.cols.filter(c=>c.error).length;
  return `${A.nom} · ${A.R.conteo.claves.toLocaleString('es-CO')} claves (${A.kc.length.toLocaleString('es-CO')} en línea, ${A.kp.length} del navegador) · ${A.nEmp} empresas · ${(A.txt.length/1048576).toFixed(1).replace('.',',')} MB.${err?` ${err} colecciones no se pudieron leer (quedan anotadas en el archivo).`:''}`}
async function rspBajar(A){const dl=await claude.use('downloads').catch(()=>null),blob=new Blob([A.txt],{type:'application/json'});
  let ok=false;if(dl){try{await dl.save({filename:A.nom,data:blob});ok=true}catch(x){}}
  if(!ok){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=A.nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}}
async function rspExportar(){const b=$('#btn-exportar-respaldo'),m=$('#rspmsg');if(!ME.owner){m.textContent='Solo el propietario puede exportar el respaldo.';return}
  b.disabled=true;
  try{const A=await rspArmar(m);await rspBajar(A);m.textContent='Respaldo descargado: '+rspResumen(A)}
  catch(e){m.textContent='No se pudo armar el respaldo: '+(e&&(e.message||e.code)||e)}finally{b.disabled=false}}
/* Respaldar en Drive: sube el mismo JSON a la carpeta "Contablemente App - Respaldos" de Google Drive (no modifica la base). */
const RSP_DRIVE='Contablemente App - Respaldos';
/* El JSON completo pesa varios MB (19 MB en dic. 2026); comprimido en .gz baja a cerca de la décima parte. "Importar respaldo JSON" lo lee directo. */
async function rspGzip(txt){const st=new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')),buf=new Uint8Array(await new Response(st).arrayBuffer());
  let b='';for(let i=0;i<buf.length;i+=0x8000)b+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return {b64:btoa(b),n:buf.length}}
async function rspDrive(){const b=$('#btn-respaldo-drive'),m=$('#rspmsg');if(!ME.owner){m.textContent='Solo el propietario puede respaldar en Drive.';return}
  b.disabled=true;let A=null;
  try{A=await rspArmar(m)}catch(e){m.textContent='No se pudo armar el respaldo: '+(e&&(e.message||e.code)||e);b.disabled=false;return}
  const falla=async t=>{try{await rspBajar(A)}catch(x){}m.textContent=t+' Se descargó el archivo para que lo suba usted a Drive: '+rspResumen(A)};
  try{const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){await falla('Google Drive no está disponible en esta vista.');return}
    m.textContent='Buscando la carpeta "'+RSP_DRIVE+'" en Drive…';const car=await driveCarpeta(mcp,RSP_DRIVE);if(!car)throw Object.assign(new Error('sin carpeta'),{code:'sin carpeta'});
    m.textContent='Comprimiendo el respaldo…';const gz=await rspGzip(A.txt);
    m.textContent=`Subiendo el respaldo a Drive (${(gz.n/1048576).toFixed(1).replace('.',',')} MB comprimido)…`;
    const r=await mcp.callTool('Google Drive','create_file',{title:A.nom+'.gz',parentId:car,contentMimeType:'application/gzip',base64Content:gz.b64,disableConversionToGoogleType:true},{cache:false});
    const p=(r&&r.payload)||{},url=/^https:\/\//.test(p.viewUrl||'')?p.viewUrl:'';
    try{localStorage.setItem('rst-ultimo-respaldo-drive',JSON.stringify({at:Date.now(),nom:A.nom,url}))}catch(x){}
    m.innerHTML='Respaldo guardado en Drive, carpeta "'+esc(RSP_DRIVE)+'", comprimido como .json.gz: '+esc(rspResumen(A))+(url?` <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Abrir en Drive</a>`:'');rspUltimo()}
  catch(e){const c=e&&e.code;await falla(c==='not_in_manifest'||c==='approval_required'||c==='consent_required'?'La app no tiene permiso para usar Google Drive (vuelva a intentar y apruebe el acceso).':c==='server_not_connected'?'Google Drive no está conectado en claude.ai.':'Drive no recibió el respaldo ('+(c||e&&e.message||'error')+').')}
  finally{b.disabled=false}}
function rspUltimo(){const n=$('#rspult');if(!n)return;let u=null;try{u=JSON.parse(localStorage.getItem('rst-ultimo-respaldo-drive')||'null')}catch(x){}
  n.innerHTML=u?`Último respaldo en Drive desde este navegador: ${new Date(u.at).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'})}${u.url?` · <a href="${esc(u.url)}" target="_blank" rel="noopener noreferrer">Abrir</a>`:''}`:'Todavía no se ha hecho un respaldo en Drive desde este navegador.'}
function rspCaja(){const v=$('#v-equipo');if(!v)return;let c=$('#rspbox');if(!ME.owner){if(c)c.remove();return}if(c)return;
  v.querySelector('h2').insertAdjacentHTML('afterend',`<div class="box" id="rspbox" style="margin:8px 0"><b>Respaldo de datos</b><p class="legend" style="margin:4px 0">Guarda en un archivo JSON todo lo de la app (base en línea y copia de este navegador), sin modificar nada. Puede descargarlo o subirlo comprimido (.json.gz) a Google Drive, a la carpeta \"Contablemente App - Respaldos\". \"Importar respaldo JSON\" lee los dos. Solo lo ve el propietario.</p><div class="row"><button class="pri" id="btn-exportar-respaldo" data-keep="1">Exportar respaldo JSON</button><button class="pri" id="btn-respaldo-drive" data-keep="1">Respaldar en Drive</button></div><p class="legend" id="rspult" style="margin:4px 0"></p><p class="note" id="rspmsg"></p></div>`);rspUltimo()}
document.addEventListener('click',e=>{if(!e.target.closest)return;if(e.target.closest('#btn-exportar-respaldo'))rspExportar();else if(e.target.closest('#btn-respaldo-drive'))rspDrive()});
/* tarea 168: en modo consulta el bloqueo de botones no debe frenar el respaldo (solo lee); y el botón se muestra aunque la pantalla no se vuelva a dibujar */
setTimeout(()=>{try{if(typeof ROID!=='undefined'){ROID.add('btn-exportar-respaldo');ROID.add('btn-respaldo-drive')}}catch(x){}},0);
setInterval(()=>{try{const v=$('#v-equipo');if(v&&VIEW==='equipo')rspCaja()}catch(x){}},1500);
setTimeout(()=>{const o=window.render;if(typeof o!=='function')return;window.render=function(...a){const r=o.apply(this,a);try{if(VIEW==='equipo')rspCaja()}catch(x){}return r}},0);
window.addEventListener('hashchange',()=>setTimeout(()=>{try{if(VIEW==='equipo')rspCaja()}catch(x){}},50));

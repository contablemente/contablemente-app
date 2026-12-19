/* Contablemente App · Tarea 167: "Exportar respaldo JSON", solo para el propietario del artefacto.
   SOLO LECTURA: lee la base en línea del artefacto (colecciones compartidas) y la copia de este navegador (localStorage, claves rst-*),
   y descarga un único archivo JSON con los valores tal como están guardados. No escribe, borra, renombra ni migra nada. */
const RSP_TOP=['app','equipo','solicitudes','municipios','periodos','empresas','cartera_clientes','cartera_facturas','cartera_pagos','comision_config','comision_liquidaciones','pendientes_v1'];
const RSP_SUB=['periodos','xml','meses','puc','estado','cierres','consecutivos','bancos','nomina','dian','terceros','activos','niif','saldos','ppto','paquetes','admin','docleg'];
async function rspLeerCol(path,out,cols){let q=null;try{q=await db.collection(path).get()}catch(e){cols.push({coleccion:path,error:String(e&&(e.code||e.message)||e)});return[]}
  const D=(q&&q.docs)||[];cols.push({coleccion:path,documentos:D.length});const ids=[];
  for(const d of D){const id=d.id;if(!id)continue;const v=typeof d.data==='function'?d.data():d;out[path+'/'+id]=v;ids.push(id)}return ids}
async function rspExportar(){const b=$('#btn-exportar-respaldo'),m=$('#rspmsg');if(!ME.owner){m.textContent='Solo el propietario puede exportar el respaldo.';return}
  b.disabled=true;m.textContent='Leyendo la base en línea…';const comp={},cols=[];let nEmp=0;
  try{if(db){for(const c of RSP_TOP){const ids=await rspLeerCol(c,comp,cols);if(c==='empresas'){nEmp=ids.length;let i=0;
          for(const n of ids){i++;m.textContent=`Leyendo empresa ${i} de ${ids.length}…`;for(const s of RSP_SUB)await rspLeerCol('empresas/'+n+'/'+s,comp,cols)}}}}
    const pers={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^rst/.test(k))pers[k]=localStorage.getItem(k)}
    const kc=Object.keys(comp).sort(),kp=Object.keys(pers).sort(),ahora=new Date();
    const R={app:'Contablemente App',tipo:'respaldo',fecha:ahora.toISOString(),fechaLocal:ahora.toLocaleString('es-CO'),
      nota:'Respaldo de solo lectura. "compartidas": documentos de la base en línea del artefacto (ruta completa como clave, valor sin modificar). "personales": copia guardada en este navegador (localStorage, claves rst-*, texto sin modificar).',
      conteo:{claves:kc.length+kp.length,compartidas:kc.length,personales:kp.length,empresas:nEmp},
      claves:{compartidas:kc,personales:kp},colecciones:cols,
      compartidas:Object.fromEntries(kc.map(k=>[k,comp[k]])),personales:Object.fromEntries(kp.map(k=>[k,pers[k]]))};
    const txt=JSON.stringify(R),p=n=>String(n).padStart(2,'0'),nom=`respaldo-contablemente-${ahora.getFullYear()}${p(ahora.getMonth()+1)}${p(ahora.getDate())}-${p(ahora.getHours())}${p(ahora.getMinutes())}.json`;
    const dl=await claude.use('downloads').catch(()=>null),blob=new Blob([txt],{type:'application/json'});
    let ok=false;if(dl){try{await dl.save({filename:nom,data:blob});ok=true}catch(x){}}
    if(!ok){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
    const err=cols.filter(c=>c.error).length;
    m.textContent=`Respaldo descargado: ${nom} · ${R.conteo.claves.toLocaleString('es-CO')} claves (${kc.length.toLocaleString('es-CO')} en línea, ${kp.length} del navegador) · ${nEmp} empresas · ${(txt.length/1048576).toFixed(1).replace('.',',')} MB.${err?` ${err} colecciones no se pudieron leer (quedan anotadas en el archivo).`:''}`}
  catch(e){m.textContent='No se pudo armar el respaldo: '+(e&&(e.message||e.code)||e)}finally{b.disabled=false}}
function rspCaja(){const v=$('#v-equipo');if(!v)return;let c=$('#rspbox');if(!ME.owner){if(c)c.remove();return}if(c)return;
  v.querySelector('h2').insertAdjacentHTML('afterend',`<div class="box" id="rspbox" style="margin:8px 0"><b>Respaldo de datos</b><p class="legend" style="margin:4px 0">Descarga en un archivo JSON todo lo guardado en la app (base en línea y copia de este navegador), sin modificar nada. Solo lo ve el propietario.</p><button class="pri" id="btn-exportar-respaldo" data-keep="1">Exportar respaldo JSON</button><p class="note" id="rspmsg"></p></div>`)}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#btn-exportar-respaldo'))rspExportar()});
/* tarea 168: en modo consulta el bloqueo de botones no debe frenar el respaldo (solo lee); y el botón se muestra aunque la pantalla no se vuelva a dibujar */
setTimeout(()=>{try{if(typeof ROID!=='undefined')ROID.add('btn-exportar-respaldo')}catch(x){}},0);
setInterval(()=>{try{const v=$('#v-equipo');if(v&&VIEW==='equipo')rspCaja()}catch(x){}},1500);
setTimeout(()=>{const o=window.render;if(typeof o!=='function')return;window.render=function(...a){const r=o.apply(this,a);try{if(VIEW==='equipo')rspCaja()}catch(x){}return r}},0);
window.addEventListener('hashchange',()=>setTimeout(()=>{try{if(VIEW==='equipo')rspCaja()}catch(x){}},50));

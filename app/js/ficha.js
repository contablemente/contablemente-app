/* Contablemente App · Tarea 189: guardado seguro de la ficha de la empresa (documento empresas/{nit}).
   Antes: cada guardado escribía el documento completo y podía pisar lo que otra sesión guardó o dejar campos vacíos.
   Ahora:
   1) Solo lo editado: se comparan la ficha (FICHA) y los datos de empresa (S.cfg) con lo que estaba guardado al cargar
      (FBASE, CBASE). Solo esos campos se escriben encima de lo guardado: leer, fusionar y actualizar. Nunca un .set() del documento completo
      (salvo si el documento aún no existe, es decir, una empresa nueva).
   2) Conflicto: al cargar se guarda "at" en AT_CARGADO. Antes de escribir se vuelve a leer; si "at" cambió, no se guarda,
      se avisa y se recarga la empresa. Después de guardar, AT_CARGADO toma el nuevo "at".
   3) No vaciar: si un campo con valor quedaría vacío, se pide confirmación campo por campo (si dice que no, vuelve su valor).
      Si quedarían vacíos razón social, NIT y municipio a la vez, se bloquea el guardado y se avisa.
   4) Historial: antes de cada guardado, la versión anterior va a localStorage "rst-hist-<nit>" (máximo 10). */
let AT_CARGADO=null,FBASE=null,CBASE=null;const FEDIT=new Set();
const fjc=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const fjs=v=>JSON.stringify(v===undefined?null:v);
const fVacio=v=>v===undefined||v===null||String(v).trim()==='';
const fTexto=v=>typeof v==='string'||typeof v==='number';
const FNOM={razon:'Razón social',nit:'NIT',dv:'DV',mun:'Municipio',munRut:'Ciudad según el RUT',dir:'Dirección',tel:'Teléfono',mail:'Correo de contacto',mailFE:'Correo de facturación electrónica',
  rlNom:'Representante legal',rlDoc:'Documento del representante',rlNombre:'Representante legal',rlNum:'Documento del representante',ciiu:'Actividad principal',ciiu2:'Actividad secundaria',ciiu3:'Otra actividad',ciiu4:'Otra actividad',
  regimen:'Régimen de renta',niif:'Grupo NIIF',anioAct:'Año contable en curso',inicio:'Mes de inicio en la app',drive:'Carpeta de Drive',tipo:'Tipo de persona'};
/* lo guardado al cargar la empresa (lo llama loadFicha) */
function fichaBase(d){AT_CARGADO=d&&d.at!=null?d.at:null;let f=null,c=null;try{f=d&&d.ficha?JSON.parse(d.ficha):null}catch(e){}try{c=d&&d.cfg?JSON.parse(d.cfg):null}catch(e){}
  FBASE=f?fjc(f):(FICHA?fjc(FICHA):{});CBASE=c?fjc(c):null;FEDIT.clear()}
function fDif(a,b){const k=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);return[...k].filter(x=>fjs((a||{})[x])!==fjs((b||{})[x]))}
/* campos editados en esta sesión */
function fichaEditados(){const fe=FOK&&FNIT===S.cfg.nit?fDif(FICHA,FBASE):[],ce=CBASE?fDif(S.cfg,CBASE):Object.keys(S.cfg||{});
  fe.forEach(k=>FEDIT.add('ficha.'+k));ce.forEach(k=>FEDIT.add('cfg.'+k));return{fe,ce}}
function fichaMsg(t){st(t);const m=document.getElementById('fichamsg');if(m)m.textContent=t}
function fichaRepintar(){try{if(typeof VIEW!=='undefined'&&VIEW==='empresa'&&typeof renderFicha==='function')renderFicha();if(typeof render==='function')render()}catch(e){}}
/* antes de escribir: conflicto, vaciado y bloqueo. Devuelve {d,fe,ce} | 'conflicto' | 'bloqueado' */
async function fichaPrevia(n){n=FNIT||n;const d=await dget(ED(n));const atR=d&&d.at!=null?d.at:null;
  if(atR!==AT_CARGADO)return'conflicto';
  let{fe,ce}=fichaEditados();let rf={},rc={};try{rf=d&&d.ficha?JSON.parse(d.ficha):{}}catch(e){}try{rc=d&&d.cfg?JSON.parse(d.cfg):{}}catch(e){}
  /* bloqueo: los tres campos principales vacíos */
  const C=S.cfg;if(fVacio(C.razon)&&fVacio(C.nit)&&fVacio(C.mun||C.munRut)){
    for(const k of['razon','mun','munRut'])if(rc[k]!==undefined)C[k]=rc[k];C.nit=n;lsSet(LS(n,S.anio),S);fichaRepintar();
    fichaMsg('No se guardó: la razón social, el NIT y el municipio no pueden quedar vacíos a la vez. Se dejaron los valores guardados.');return'bloqueado'}
  /* el NIT es la llave de la empresa: si quedara vacío se vuelve a poner (en la ficha no se edita) */
  if(fVacio(C.nit)){C.nit=n;ce=ce.filter(x=>x!=='nit');lsSet(LS(n,S.anio),S)}
  /* confirmación campo por campo */
  const pend=[...fe.map(k=>['f',k,rf[k],FICHA[k]]),...ce.map(k=>['c',k,rc[k],C[k]])].filter(([,,a,b])=>fTexto(a)&&!fVacio(a)&&fVacio(b));
  for(const[t,k,a]of pend){const ok=await ask(`El campo "${FNOM[k]||k}" tenía el valor "${String(a)}" y quedaría vacío. ¿Guardarlo vacío?`);
    if(!ok){if(t==='f'){FICHA[k]=a;lsSet(FD(n),FICHA);fe=fe.filter(x=>x!==k)}else{C[k]=a;lsSet(LS(n,S.anio),S);ce=ce.filter(x=>x!==k)}fichaRepintar()}}
  return{d,fe,ce,rf,rc}}
/* historial local: últimas 10 versiones anteriores */
function fichaHist(n,d){if(!d)return;const k='rst-hist-'+n;let L=[];try{L=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}
  L.push({guardadoAntesDe:Date.now(),at:d.at??null,razon:d.razon??null,dv:d.dv??null,anio:d.anio??null,cfg:d.cfg??null,ficha:d.ficha??null});
  while(L.length>10)L.shift();try{localStorage.setItem(k,JSON.stringify(L))}catch(e){}}
/* escribe solo lo editado, fusionado con lo que está guardado */
async function fichaGuardarLinea(n,P){const{d,fe,ce,rf,rc}=P,at=Date.now();
  const mf=Object.assign({},rf);for(const k of fe){if(FICHA[k]===undefined)delete mf[k];else mf[k]=fjc(FICHA[k])}
  const mc=Object.assign({},rc);for(const k of ce){if(S.cfg[k]===undefined)delete mc[k];else mc[k]=fjc(S.cfg[k])}
  const conFicha=FOK&&FNIT===n;
  if(!d){const nuevo={nit:n,dv:S.cfg.dv,razon:S.cfg.razon,cfg:JSON.stringify(S.cfg),anio:S.anio,at};if(conFicha)nuevo.ficha=JSON.stringify(FICHA);
    await db.doc(ED(n)).set(nuevo);AT_CARGADO=at;FBASE=fjc(conFicha?FICHA:{});CBASE=fjc(S.cfg);return}
  if(!fe.length&&!ce.length&&d.anio===S.anio)return;
  fichaHist(n,d);
  const up={dv:mc.dv??d.dv??'',razon:mc.razon??d.razon??'',cfg:JSON.stringify(mc),anio:S.anio,at};if(conFicha&&fe.length)up.ficha=JSON.stringify(mf);
  await db.doc(ED(n)).update(up);AT_CARGADO=at;if(conFicha)FBASE=fjc(mf);CBASE=fjc(mc)}
/* otra sesión guardó: no se guarda y se recarga la empresa */
async function fichaConflicto(n){const t='Otra sesión guardó cambios en esta empresa. Se recargará para que no se pierda nada.';fichaMsg(t);
  dirty=false;clearTimeout(saveT);await load(n,S.anio);fichaMsg(t)}

/* Sprint 33 (14-dic-2026). Tareas 88, 89 y 92.
   88: Documentos legales en Configuración. Cada archivo va a Drive, carpeta "Documentos legales" del cliente,
       y sus datos quedan en la ficha (FICHA.docs). La Cámara de Comercio sigue en FICHA.ccb (camara.js).
   89: datos y avisos: RUT con la fecha de generación leída del PDF ("Fecha generación documento PDF"),
       resoluciones con prefijo, rango y vencimiento, fecha de RUB, certificación accionaria y cédula.
       Aviso: RUT con más de 30 días, resolución a 30 días de vencer o vencida, documento que falta.
   92: la Ficha reúne los datos de identificación; los que llenó el RUT se marcan "del RUT" o "cambiado a mano". */
const DLT=[['rut','RUT'],['ccb','Certificado de Cámara de Comercio'],['ced','Cédula del representante legal'],['res','Resoluciones de facturación'],['rub','RUB (Registro Único de Beneficiarios Finales)'],['acc','Certificación de participación accionaria']];
const DLDIAS=30;
const dlD=()=>{if(!FICHA.docs)FICHA.docs={};return FICHA.docs};
const dlHoy=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const dlDias=f=>f?Math.floor((dlHoy()-new Date(f+'T00:00:00'))/864e5):null;
const dlF=f=>f?f.split('-').reverse().join('/'):'';
/* fecha de generación del RUT: "Fecha generación documento PDF: 18-08-2026 05:00:11PM" */
function rutFechaGen(t){const m=String(t||'').replace(/\s+/g,' ').match(/fecha\s+generaci[oó]n\s+(?:del\s+)?documento\s+pdf\s*:?\s*(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/i);
  return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''}
/* estado de cada documento: t = texto corto, n = detalle, w = aviso, st = vigente|porvencer|vencido|falta|cargado */
function dlEstado(k){const D=dlD(),pj=S&&S.cfg&&S.cfg.tipo!=='PN';
  if(k==='ccb'){const E=typeof ccbEstado==='function'?ccbEstado():{t:'Sin certificado',sin:true};return{st:E.sin?'falta':E.ok?'vigente':'vencido',t:E.t,n:E.n||'',w:!!E.w}}
  const x=D[k];
  if(k==='res'){const L=(x&&x.lista)||[];if(!L.length)return{st:'falta',t:'Falta',n:'Ninguna resolución cargada',w:true};
    let peor='vigente';const N=L.map(r=>{const d=r.vence?-dlDias(r.vence):null;let s='vigente';if(d!==null&&d<0)s='vencido';else if(d!==null&&d<=DLDIAS)s='porvencer';if(s==='vencido'||(s==='porvencer'&&peor==='vigente'))peor=s;
      return `${r.pref||'sin prefijo'} ${r.desde||'?'} a ${r.hasta||'?'}${r.vence?(d<0?` · vencida el ${dlF(r.vence)}`:` · vence el ${dlF(r.vence)} (${d} días)`):' · sin fecha de vencimiento'}`});
    return{st:peor,t:peor==='vencido'?'Hay resoluciones vencidas':peor==='porvencer'?'Resolución por vencer':`${L.length} vigente${L.length===1?'':'s'}`,n:N.join(' | '),w:peor!=='vigente'}}
  if(!x||!x.archivo&&!x.fecha&&!x.num)return{st:'falta',t:'Falta',n:k==='rub'&&!pj?'Las personas naturales no reportan RUB':k==='acc'&&!pj?'No aplica a personas naturales':'Sin cargar',w:pj||k==='rut'||k==='ced'};
  if(k==='rut'){const d=dlDias(x.fecha);if(d===null)return{st:'cargado',t:'Cargado',n:'Sin fecha de generación: escríbala',w:true};
    return{st:d>DLDIAS?'vencido':'vigente',t:d>DLDIAS?'Desactualizado':'Vigente',n:`Generado el ${dlF(x.fecha)} (hace ${d} día${d===1?'':'s'})`,w:d>DLDIAS}}
  return{st:'cargado',t:'Cargado',n:[x.num?'No. '+x.num:'',x.fecha?'Fecha '+dlF(x.fecha):''].filter(Boolean).join(' · ')||'Archivo cargado',w:false}}
async function dlDrive(f,titulo){const mcp=await claude.use('mcp');if(!mcp)throw new Error('sin conexión a Drive');let cli=driveId(FICHA.drive);
  if(!cli){const raiz=await driveCarpeta(mcp,'Empresas Contablemente');cli=await driveCarpeta(mcp,S.cfg.razon,raiz);FICHA.drive='https://drive.google.com/drive/folders/'+cli}
  const sub=await driveCarpeta(mcp,'Documentos legales',cli),b64=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(f)});
  const ext=(f.name.match(/\.[a-z0-9]+$/i)||['.pdf'])[0].toLowerCase(),ct=f.type||(ext==='.pdf'?'application/pdf':'application/octet-stream');
  const r=await mcp.callTool('Google Drive','create_file',{title:titulo+ext,parentId:sub,contentMimeType:ct,base64Content:b64,disableConversionToGoogleType:true},{cache:false});
  const p=r.payload||{};return/^https:\/\//.test(p.viewUrl||'')?p.viewUrl:''}
const dlQuien=()=>{try{return(ME&&(ME.nombre||ME.name))||''}catch(e){return''}};
async function dlSubir(k,f,extra){const m=$('#dlmsg')||{};const D=dlD(),hoy=new Date().toISOString().slice(0,10),nom=(DLT.find(x=>x[0]===k)||[])[1]||k;
  let x;if(k==='res'){const L=(D.res||(D.res={lista:[]})).lista;x=L[extra];if(!x)return}else x=D[k]||(D[k]={});
  Object.assign(x,{archivo:f.name,at:Date.now(),por:dlQuien()});
  if(k==='rut'&&/pdf$/i.test(f.name)){try{const t=await ccbTexto(f),g=rutFechaGen(t);if(g)x.fecha=g}catch(e){}}
  saveFicha();renderDocLeg();m.textContent='Guardando en Drive…';
  try{const u=await dlDrive(f,`${nom}${k==='res'&&x.pref?' '+x.pref:''} ${S.cfg.razon} ${x.fecha||hoy}`);if(u)x.url=u;saveFicha();m.textContent=`${nom}: guardado en Drive (Documentos legales).`}
  catch(e){m.textContent=`${nom}: los datos quedaron en la ficha, pero no se pudo guardar el archivo en Drive.`}
  renderDocLeg();if(typeof renderPanel==='function')renderPanel()}
function renderDocLeg(){if(VIEW!=='docleg'||!$('#v-docleg')||!S||!S.cfg)return;const D=dlD(),C=(k,t)=>`<span class="dlst ${k}">${esc(t)}</span>`;
  const est=DLT.map(([k])=>dlEstado(k)),nw=est.filter(e=>e.w).length;
  $('#dlres').innerHTML=nw?`<b class="dif">${nw} documento${nw===1?'':'s'} con aviso</b> (falta, desactualizado o por vencer).`:'<b>Todos los documentos al día.</b>';
  const fila=(k,n,E,campos,file,url,extra)=>`<div class="dlrow"><div class="dlh"><b>${esc(n)}</b>${C(E.st,E.t)}<small>${esc(E.n)}</small></div>
    <div class="dlc">${campos}<div class="row" style="align-items:center">${file?`<label class="sm" style="font-weight:700">${url||D[k]&&D[k].archivo?'Reemplazar':'Cargar'} archivo <input type="file" data-dlup="${k}"${extra!==undefined?` data-dli="${extra}"`:''} accept=".pdf,image/*"></label>`:''}${url?`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Abrir en Drive</a>`:''}</div></div></div>`;
  const inp=(k,f,l,v,t)=>`<label>${l}<input ${t==='date'?'type="date"':''} data-dlk="${k}" data-dlf="${f}" value="${esc(v||'')}"></label>`;
  let h='';
  const R=D.rut||{};h+=fila('rut','RUT',dlEstado('rut'),`<div class="form">${inp('rut','fecha','Fecha de generación del documento',R.fecha,'date')}</div><p class="legend">${R.archivo?`Archivo: ${esc(R.archivo)}${R.por?' · cargado por '+esc(R.por):''}. `:''}Al cargar el RUT aquí también se leen las responsabilidades, las actividades y los datos de la Ficha.</p>`,1,R.url);
  h+=`<div class="dlrow"><div class="dlh"><b>Certificado de Cámara de Comercio</b>${C(dlEstado('ccb').st,dlEstado('ccb').t)}<small>${esc(dlEstado('ccb').n)}</small></div><div class="dlc"><p class="legend">Se carga en el recuadro de abajo.</p></div></div>`;
  const Ce=D.ced||{};h+=fila('ced','Cédula del representante legal',dlEstado('ced'),`<div class="form">${inp('ced','num','Número',Ce.num||FICHA.rlDoc)}${inp('ced','fecha','Fecha de expedición',Ce.fecha,'date')}</div>${Ce.archivo?`<p class="legend">Archivo: ${esc(Ce.archivo)}</p>`:''}`,1,Ce.url);
  const L=(D.res&&D.res.lista)||[];
  h+=fila('res','Resoluciones de facturación',dlEstado('res'),L.map((r,i)=>`<div class="dlres"><div class="form"><label>Número<input data-dlres="${i}" data-dlf="num" value="${esc(r.num||'')}"></label><label>Fecha<input type="date" data-dlres="${i}" data-dlf="fecha" value="${esc(r.fecha||'')}"></label><label>Prefijo<input data-dlres="${i}" data-dlf="pref" value="${esc(r.pref||'')}"></label><label>Desde<input data-dlres="${i}" data-dlf="desde" inputmode="numeric" value="${esc(r.desde||'')}"></label><label>Hasta<input data-dlres="${i}" data-dlf="hasta" inputmode="numeric" value="${esc(r.hasta||'')}"></label><label>Vence<input type="date" data-dlres="${i}" data-dlf="vence" value="${esc(r.vence||'')}"></label></div>
    <div class="row" style="align-items:center"><label class="sm" style="font-weight:700">${r.archivo?'Reemplazar':'Cargar'} archivo <input type="file" data-dlup="res" data-dli="${i}" accept=".pdf,image/*"></label>${r.url?`<a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Abrir en Drive</a>`:''}<button class="sm" data-dlresdel="${i}">Quitar</button></div></div>`).join('')+`<div class="row"><button class="sm pri" id="dlresadd">Agregar resolución</button></div>`,0,'');
  const Rb=D.rub||{};h+=fila('rub','RUB (Registro Único de Beneficiarios Finales)',dlEstado('rub'),`<div class="form">${inp('rub','fecha','Fecha del reporte',Rb.fecha,'date')}</div>${Rb.archivo?`<p class="legend">Archivo: ${esc(Rb.archivo)}</p>`:''}`,1,Rb.url);
  const A=D.acc||{};h+=fila('acc','Certificación de participación accionaria',dlEstado('acc'),`<div class="form">${inp('acc','fecha','Fecha de la certificación',A.fecha,'date')}</div>${A.archivo?`<p class="legend">Archivo: ${esc(A.archivo)}</p>`:''}`,1,A.url);
  $('#dllist').innerHTML=h;try{renderCcb()}catch(e){}}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.dlup){const f=t.files&&t.files[0];if(f)dlSubir(t.dataset.dlup,f,t.dataset.dli!==undefined?+t.dataset.dli:undefined);t.value='';return}
  if(t.dataset.dlk){const D=dlD(),x=D[t.dataset.dlk]||(D[t.dataset.dlk]={});x[t.dataset.dlf]=t.value.trim();saveFicha();renderDocLeg();return}
  if(t.dataset.dlres!==undefined){const L=(dlD().res||{}).lista||[],r=L[+t.dataset.dlres];if(r){r[t.dataset.dlf]=t.value.trim();saveFicha();renderDocLeg()}}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#dlresadd,[data-dlresdel]');if(!b)return;const D=dlD(),R=D.res||(D.res={lista:[]});
  if(b.id==='dlresadd')R.lista.push({});else{if(typeof ask==='function'&&!(await ask('¿Quitar esta resolución de la lista? El archivo en Drive no se borra.')))return;R.lista.splice(+b.dataset.dlresdel,1)}saveFicha();renderDocLeg()});
/* RUT cargado desde RUT y responsabilidades: también queda en Documentos legales, con su fecha de generación y el archivo en Drive */
{const o=window.readRUT;if(typeof o==='function')window.readRUT=async function(f,...a){const r=await o.call(this,f,...a);
  try{const msg=($('#rutmsg')||{}).textContent||'';if(!/^Este RUT es del NIT|^No se encontr|^No se pudo|^El archivo no parece/.test(msg)){
    /* R1a: ficha.rutF y ficha.rutMan los marca la confirmación del RUT (js/rutform.js), solo con los campos tomados o cambiados */
    if(VIEW!=='docleg'&&!window.DLSCAN)await dlSubir('rut',f)}}catch(e){}return r}}
/* RUT cargado desde Documentos legales: se lee completo como en RUT y responsabilidades */
{const o=dlSubir;window.dlSubir=async function(k,f,extra){if(k==='rut'&&VIEW==='docleg'&&/pdf$/i.test(f.name)&&typeof readRUT==='function'){const tmp=$('#rutmsg');if(!tmp){const p=document.createElement('p');p.id='rutmsg';p.hidden=true;document.body.appendChild(p)}
    try{await (window.readRUT.__orig||readRUT)(f)}catch(e){}}return o(k,f,extra)}}
/* 92: marcas "del RUT" y "cambiado a mano" en la Ficha */
function fichaMarcas(){const F=FICHA.rutF||[],M=FICHA.rutMan||[],fg=(FICHA.docs&&FICHA.docs.rut&&FICHA.docs.rut.fecha)||'';if(!F.length)return;
  for(const el of document.querySelectorAll('#fichaform [data-cfg],#fichaform [data-fi]')){const k=el.dataset.cfg||el.dataset.fi;if(!F.includes(k))continue;const lb=el.closest('label');if(!lb||lb.querySelector('.rutmk'))continue;
    const man=M.includes(k);lb.insertAdjacentHTML('beforeend',`<small class="rutmk${man?' man':''}">${man?'cambiado a mano':'del RUT'+(fg?' generado el '+dlF(fg):'')}</small>`)}}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#fichaform'))return;const k=t.dataset.cfg||t.dataset.fi;if(!k||!(FICHA.rutF||[]).includes(k))return;
  const M=FICHA.rutMan||(FICHA.rutMan=[]);if(!M.includes(k)){M.push(k);saveFicha()}},true);
/* aviso en el panel de control */
{const o=window.renderPanel;if(typeof o==='function')window.renderPanel=function(...a){const r=o.apply(this,a);try{const pc=$('#pcards');if(pc&&VIEW==='inicio'&&!pc.querySelector('.dlcard')){
  const L=DLT.filter(([k])=>k!=='ccb').map(([k,n])=>[n,dlEstado(k)]).filter(x=>x[1].w);
  pc.insertAdjacentHTML('beforeend',`<a class="pc dlcard${L.length?' warn':''}" href="${lnk('docleg')}"><span>Documentos legales</span><b>${L.length?L.length+' con aviso':'Al día'}</b><small>${esc(L.length?L.map(x=>x[0].split(' (')[0]+': '+x[1].t.toLowerCase()).join(' · '):'RUT, cédula, resoluciones, RUB y certificación')}</small></a>`)}}catch(e){}return r}}
{const o=window.renderNav;if(typeof o==='function')window.renderNav=function(...a){const r=o.apply(this,a);try{renderDocLeg()}catch(e){}return r}}
/* Tarea 90 (sprint 34): los documentos viajan en el paquete para Mi Contablemente.
   Solo datos y el id del archivo en Drive; el portal trae el archivo con "Traer de Contablemente App". */
const dlFid=u=>{const m=String(u||'').match(/\/d\/([\w-]{10,})|[?&]id=([\w-]{10,})/);return m?(m[1]||m[2]):''};
function paqDocs(){if(!S||!S.cfg)return[];const D=dlD(),O=[];
  for(const [k,n] of DLT){const E=dlEstado(k);
    if(k==='res'){const L=(D.res&&D.res.lista)||[];if(!L.length)O.push({k,n,st:E.st,t:E.t,det:'Su contador todavía no las tiene. Envíeselas cuando pueda.',fid:''});
      L.forEach((r,i)=>{const d=r.vence?-dlDias(r.vence):null,st=d===null?'vigente':d<0?'vencido':d<=DLDIAS?'porvencer':'vigente';
        O.push({k:'res'+i,n:'Resolución de facturación'+(r.pref?' '+r.pref:''),st,t:st==='vencido'?'Vencida':st==='porvencer'?'Por vencer':'Vigente',det:`${r.num?'No. '+r.num+' · ':''}${r.desde||'?'} a ${r.hasta||'?'}${r.vence?' · vence el '+dlF(r.vence):''}`,fid:dlFid(r.url)})});continue}
    if((k==='rub'||k==='acc')&&S.cfg.tipo==='PN')continue;
    const x=k==='ccb'?(FICHA.ccb||{}):(D[k]||{});O.push({k,n,st:E.st,t:E.t,det:E.st==='falta'?'Su contador todavía no lo tiene. Envíeselo cuando pueda.':E.n,fid:dlFid(x.url)})}
  return O}
{const o=window.buildPaq;if(typeof o==='function')window.buildPaq=async function(...a){const P=await o.apply(this,a);try{P.docs=paqDocs()}catch(e){}return P}}

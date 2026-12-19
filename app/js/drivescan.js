/* 14-dic-2026 (pedido directo de Mauricio).
   1. Al crear la empresa se pide el enlace de su carpeta de Drive.
   2. driveScan(): recorre esa carpeta (hasta 3 niveles), reconoce los documentos y los registra en Documentos legales:
      RUT, Cámara de Comercio, cédula del representante, resoluciones de facturación, RUB, certificación accionaria,
      declaraciones de impuestos y planillas de seguridad social. No vuelve a subir nada: deja el enlace al archivo que ya está en Drive.
   3. Cédula: la fecha de expedición se lee del PDF; si es escaneada o imagen, se le pregunta a Claude con la imagen. */
const DSMES={ENE:1,FEB:2,MAR:3,ABR:4,MAY:5,JUN:6,JUL:7,AGO:8,SEP:9,SEPT:9,OCT:10,NOV:11,DIC:12};
const dsF=(d,m,a)=>{const mm=isNaN(+m)?DSMES[String(m).toUpperCase().slice(0,3)]:+m;return mm&&+d>=1&&+d<=31&&+a>1900?`${a}-${String(mm).padStart(2,'0')}-${String(d).padStart(2,'0')}`:''};
const dsUrl=id=>`https://drive.google.com/file/d/${id}/view`;
const dsFid=u=>{const m=String(u||'').match(/\/d\/([\w-]{3,})|[?&]id=([\w-]{3,})/);return m?(m[1]||m[2]):''};
/* ---------- cédula ---------- */
function cedTexto(t){const T=String(t||'').replace(/\s+/g,' ').toUpperCase();
  const m=T.match(/EXPEDICI[OÓ]N\s*:?\s*(\d{1,2})[-\/. ]([A-Z]{3,4}|\d{1,2})[-\/. ](\d{4})/)||T.match(/(\d{1,2})[-\/ ]([A-Z]{3})[-\/ ](\d{4})\s+[A-ZÁÉÍÓÚÑ .]+\s*(?:LUGAR|EXPEDICI)/);
  const n=T.match(/(?:N[UÚ]MERO|NUIP|C[EÉ]DULA DE CIUDADAN[IÍ]A)\s*:?\s*([\d.]{6,15})/);
  return{fecha:m?dsF(m[1],m[2],m[3]):'',num:n?n[1].replace(/\D/g,''):''}}
async function cedImagenes(blob){if(/^image\//.test(blob.type))return[blob];
  if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}
  const d=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise,out=[];
  for(let p=1;p<=Math.min(d.numPages,2);p++){const pg=await d.getPage(p),vp=pg.getViewport({scale:2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;out.push(await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.85)))}
  return out}
async function cedLeer(blob){let o={fecha:'',num:''};
  if(blob.type==='application/pdf'||/\.pdf$/i.test(blob.name||'')){try{o=cedTexto(await ccbTexto(blob))}catch(e){}}
  if(o.fecha)return Object.assign(o,{fuente:'pdf'});
  try{const sample=await claude.use('sample');if(!sample){o.err='Claude no está disponible en esta vista para leer imágenes.';return o}const L=await sample.limits().catch(()=>null);if(L&&L.images===false){o.err='Su plan no permite que la app le envíe imágenes a Claude.';return o}
    const imgs=await cedImagenes(blob);
    const r=await sample.json('Estas imágenes son una cédula de ciudadanía colombiana (frente y/o reverso). Lee la fecha de expedición (en el reverso dice "FECHA Y LUGAR DE EXPEDICION") y el número de la cédula. Responde solo JSON: {"fecha_expedicion":"AAAA-MM-DD o vacío si no se ve","numero":"solo dígitos o vacío"}. No adivines: si no se lee, deja vacío.',{images:imgs,modelTier:'quick'});
    const f=String(r&&r.fecha_expedicion||'');if(/^\d{4}-\d{2}-\d{2}$/.test(f))o.fecha=f;const n=String(r&&r.numero||'').replace(/\D/g,'');if(n)o.num=o.num||n;if(o.fecha)o.fuente='claude';else o.err='Claude no encontró la fecha en la imagen.'}catch(e){o.err=e&&e.code==='not_granted'?'Falta aprobar que la app use Claude para leer la imagen.':e&&e.code==='rate_limited'?'Claude está ocupado; intente en un minuto.':'No se pudo leer la imagen ('+(e&&(e.code||e.message)||'error')+').'}
  return o}
/* al cargar la cédula a mano también se lee la fecha */
{const o=window.dlSubir;if(typeof o==='function')window.dlSubir=async function(k,f,extra){const r=await o.call(this,k,f,extra);
  if(k==='ced'){const m=$('#dlmsg')||{};const D=dlD(),x=D.ced||(D.ced={});if(!x.fecha){m.textContent='Leyendo la fecha de expedición de la cédula…';const c=await cedLeer(f);
    if(c.fecha){x.fecha=c.fecha;if(!x.num&&c.num)x.num=c.num;saveFicha();renderDocLeg();m.textContent=`Cédula: fecha de expedición ${dlF(c.fecha)}${c.fuente==='claude'?' (leída de la imagen; revísela)':''}.`}
    else m.textContent='No pude leer la fecha de expedición de la cédula'+(c.err?': '+c.err:'.')+' Escríbala a mano o use "Leer fecha de expedición".'}}
  return r}}
/* ---------- reconocer documentos ---------- */
function dsTipoNombre(n){const t=String(n||'').toLowerCase();
  if(/\brut\b|registro [uú]nico tributario/.test(t))return'rut';if(/c[aá]mara|\bccb\b|existencia y repre|matr[ií]cula mercantil/.test(t))return'ccb';
  if(/c[eé]dula|\bcc\b|documento de identidad/.test(t))return'ced';if(/resoluci[oó]n|\b1876\b|autorizaci[oó]n.*factura|habilitaci[oó]n/.test(t))return'res';
  if(/\brub\b|beneficiari/.test(t))return'rub';if(/accionari|composici[oó]n accion|participaci[oó]n/.test(t))return'acc';
  if(/\bpila\b|planilla|seguridad social|aportes|parafiscal/.test(t))return'ss';
  if(/\b(300|350|260|2593|110|210|220|240|1732)\b|declaraci[oó]n|\biva\b|\bica\b|reteica|retenci[oó]n|renta|anticipo|simple/.test(t))return'imp';return''}
function dsTipoTexto(x){const T=String(x||'').replace(/\s+/g,' ').toUpperCase();
  if(/REGISTRO [UÚ]NICO TRIBUTARIO|FECHA GENERACI[OÓ]N DOCUMENTO PDF/.test(T)&&!/DECLARACI[OÓ]N/.test(T.slice(0,600)))return'rut';
  if(/CERTIFICADO DE (EXISTENCIA|MATR[IÍ]CULA)|C[AÁ]MARA DE COMERCIO/.test(T))return'ccb';
  if(/PLANILLA INTEGRADA|LIQUIDACI[OÓ]N DE APORTES|PILA\b|APORTES A SEGURIDAD SOCIAL/.test(T))return'ss';
  if(/BENEFICIARIOS? FINALES/.test(T))return'rub';if(/COMPOSICI[OÓ]N ACCIONARIA|PARTICIPACI[OÓ]N ACCIONARIA/.test(T))return'acc';
  if(/(AUTORIZACI[OÓ]N|HABILITACI[OÓ]N) DE NUMERACI[OÓ]N|RESOLUCI[OÓ]N DE FACTURACI[OÓ]N|FORMULARIO 1302|1876/.test(T))return'res';
  if(/DECLARACI[OÓ]N|FORMULARIO\s*(300|350|260|2593|110|210)|ANTICIPO|IMPUESTO SOBRE LAS VENTAS|INDUSTRIA Y COMERCIO/.test(T))return'imp';
  if(/C[EÉ]DULA DE CIUDADAN[IÍ]A|REP[UÚ]BLICA DE COLOMBIA.*IDENTIFICACI[OÓ]N/.test(T))return'ced';return''}
const DSFORM=[['2593','Anticipo SIMPLE',/\b2593\b|ANTICIPO BIMESTRAL|RECIBO ELECTR[OÓ]NICO SIMPLE/],['260','SIMPLE anual',/\b260\b|DECLARACI[OÓ]N ANUAL CONSOLIDADA|R[EÉ]GIMEN SIMPLE/],['300','IVA',/IMPUESTO SOBRE LAS VENTAS|FORMULARIO\s*300|\b300\b/],['350','Retención en la fuente',/RETENCI[OÓ]N EN LA FUENTE|\b350\b/],['110','Renta personas jurídicas',/\b110\b/],['210','Renta personas naturales',/\b210\b/],['ICA','Industria y comercio',/INDUSTRIA Y COMERCIO|\bICA\b|RETEICA/]];
function dsDecl(text,name){const T=(String(text||'')+' '+String(name||'')).replace(/\s+/g,' ').toUpperCase(),f=DSFORM.find(x=>x[2].test(T))||['','Declaración'];
  const a=T.match(/A[ÑN]O\s*:?\s*(20\d\d)/)||T.match(/\b(20[1-3]\d)\b/),p=T.match(/PER[IÍ]ODO\s*:?\s*(\d{1,2})\b/);return{form:f[0],nom:f[1],anio:a?a[1]:'',per:p?p[1]:''}}
function dsSS(text,name){const T=(String(text||'')+' '+String(name||'')).replace(/\s+/g,' ').toUpperCase();
  const m=T.match(/PER[IÍ]ODO[^0-9]{0,25}(20\d\d)[-\/ ]?(\d{2})/)||T.match(/(20\d\d)[-_ ](\d{2})/);const pl=T.match(/PLANILLA\s*(?:N[OÚ°.]*|N[UÚ]MERO)?\s*:?\s*(\d{6,})/);
  return{per:m?`${m[1]}-${m[2]}`:'',planilla:pl?pl[1]:''}}
function dsRes(text){const T=String(text||'').replace(/\s+/g,' ');const g=(re)=>{const m=T.match(re);return m?m[1]:''};
  return{num:g(/(?:Resoluci[oó]n|Formulario)\s*(?:No\.?|N[uú]mero)?\s*:?\s*(\d{10,})/i),pref:g(/Prefijo\s*:?\s*([A-Z0-9]{1,4})\b/),desde:g(/[Dd]esde\s*(?:el)?\s*(?:n[uú]mero)?\s*:?\s*(\d+)/),hasta:g(/[Hh]asta\s*(?:el)?\s*(?:n[uú]mero)?\s*:?\s*(\d+)/)}}
/* ---------- recorrer la carpeta ---------- */
async function dsListar(mcp,raiz){const F=[],Q=[[raiz,'',0]];let n=0;
  while(Q.length&&n<40){const[id,ruta,dep]=Q.shift();n++;let pt='';
    do{const r=await mcp.callTool('Google Drive','search_files',Object.assign({query:`'${id}' in parents and trashed = false`,pageSize:100,excludeContentSnippets:true},pt?{pageToken:pt}:{}),{cache:false});const p=r.payload||{};
      for(const f of p.files||[]){if(f.mimeType==='application/vnd.google-apps.folder'){if(dep<2)Q.push([f.id,ruta+f.title+' / ',dep+1])}else if(/pdf|image\/(jpeg|png)/.test(f.mimeType||''))F.push(Object.assign({ruta},f))}
      pt=p.nextPageToken||''}while(pt&&F.length<400)}
  return F}
async function dsBajar(mcp,f){const r=await mcp.callTool('Google Drive','download_file_content',{fileId:f.id},{cache:false}),q=r.payload||{};
  const b=String(typeof q==='string'?q:(q.content||q.base64Content||q.data||'')).replace(/\s/g,'');if(!b)throw new Error('vacío');
  const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));return new File([u],f.title||'archivo',{type:f.mimeType||'application/pdf'})}
let DSRUN=false;
async function driveScan(){if(DSRUN)return;const m=$('#dsmsg')||$('#dlmsg')||{};const raiz=driveId(FICHA.drive);
  if(!raiz){m.textContent='Primero pegue el enlace de la carpeta de Drive del cliente.';return}
  const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){m.textContent='Google Drive no está disponible en esta vista.';return}
  DSRUN=true;window.DLSCAN=true;const D=dlD(),C={},hechos=[];let leidos=0;
  try{m.textContent='Revisando la carpeta de Drive…';const F=await dsListar(mcp,raiz);
    const ya=new Set([...(Object.values(D).flatMap(x=>x&&x.lista?x.lista.map(r=>dsFid(r.url)):[dsFid(x&&x.url)])),dsFid((FICHA.ccb||{}).url),...(D.decl||[]).map(x=>dsFid(x.url)),...(D.ss||[]).map(x=>dsFid(x.url))].filter(Boolean));
    const HE=new Set(FICHA.dsHechos||[]);const nuevos=F.filter(f=>!ya.has(f.id)&&!HE.has(f.id)&&!/^paquete-\d+-/.test(f.title||'')&&!/^Respaldo /.test(f.title||''));
    m.textContent=`Encontré ${F.length} archivos (${nuevos.length} sin registrar). Leyendo…`;
    for(const f of nuevos){let tipo=dsTipoNombre(f.title),file=null,txt='';
      const leer=['rut','ccb','ced','res','imp','ss',''].includes(tipo)&&leidos<60&&f.mimeType==='application/pdf';
      if(leer){try{file=await dsBajar(mcp,f);leidos++;txt=await ccbTexto(file);const t2=dsTipoTexto(txt);if(t2)tipo=t2}catch(e){}}
      if(!tipo)continue;m.textContent=`Leyendo ${f.title}…`;
      const base={archivo:f.title,url:dsUrl(f.id),at:Date.now(),por:'Drive'};
      if(tipo==='rut'){const fe=rutFechaGen(txt);if(!C.rut||fe>(C.rut.fecha||'')){C.rut=Object.assign({},base,{fecha:fe});C.rutFile=file}}
      else if(tipo==='ccb'){const o=txt?ccbParse(txt):{};if(!C.ccb||(o.exp||'')>(C.ccb.exp||''))C.ccb=Object.assign({},base,{exp:o.exp||'',renov:o.renov||'',mat:o.mat||'',camara:o.camara||'',cancelada:o.cancelada||0})}
      else if(tipo==='ced'){if(!C.ced){C.ced=Object.assign({},base);C.cedFile=file||(f.mimeType.startsWith('image/')?await dsBajar(mcp,f).catch(()=>null):null)}}
      else if(tipo==='res'){(C.res||(C.res=[])).push(Object.assign({},base,dsRes(txt)))}
      else if(tipo==='rub'||tipo==='acc'){if(!C[tipo])C[tipo]=Object.assign({},base,{fecha:(String(f.modifiedTime||'').slice(0,10))})}
      else if(tipo==='imp'&&file){(C.imp||(C.imp=[])).push(Object.assign({file,id:f.id},dsDecl(txt,f.title)))}
      else if(tipo==='ss'&&file){(C.ss||(C.ss=[])).push({file,id:f.id})}}
    if(C.rut){const x=D.rut||{};if(!x.fecha||(C.rut.fecha||'')>=(x.fecha||'')){if(C.rutFile){try{await readRUT(C.rutFile)}catch(e){}}D.rut=Object.assign(x,C.rut);hechos.push('RUT')}}
    if(C.ccb){const x=FICHA.ccb||{};if(!x.exp||(C.ccb.exp||'')>=(x.exp||'')){FICHA.ccb=Object.assign({},x,C.ccb);hechos.push('Cámara de Comercio')}}
    if(C.ced&&!(D.ced&&D.ced.url)){D.ced=Object.assign(D.ced||{},C.ced);if(C.cedFile){m.textContent='Leyendo la fecha de expedición de la cédula…';const c=await cedLeer(C.cedFile);if(c.fecha)D.ced.fecha=c.fecha;if(c.num&&!D.ced.num)D.ced.num=c.num}hechos.push('cédula')}
    if(C.res){const L=(D.res||(D.res={lista:[]})).lista;for(const r of C.res)L.push(r);hechos.push(C.res.length===1?'resolución':C.res.length+' resoluciones')}
    for(const k of ['rub','acc'])if(C[k]&&!(D[k]&&D[k].url)){D[k]=Object.assign(D[k]||{},C[k]);hechos.push(k==='rub'?'RUB':'certificación accionaria')}
    const usados=[];
    if(C.imp){const a0=String(S.anio-1),b=C.imp.filter(x=>x.form==='2593');
      if(b.length&&typeof read2593==='function'){m.textContent=`Cargando ${b.length} formulario${b.length===1?'':'s'} 2593 en Formulario 2593 › Presentado DIAN…`;try{await read2593(b.map(x=>x.file));usados.push(...b.map(x=>x.id));hechos.push(b.length===1?'1 anticipo 2593':b.length+' anticipos 2593')}catch(e){}}
      const ult=(L)=>L.sort((x,y)=>(+y.per||0)-(+x.per||0))[0];
      const iv=ult(C.imp.filter(x=>x.form==='300'&&x.anio===a0));if(iv&&typeof prevCargar==='function'){try{await prevCargar('iva',iv.file);usados.push(iv.id);hechos.push('IVA (300) del año anterior para el saldo a favor')}catch(e){}}
      const rs=ult(C.imp.filter(x=>x.form==='260'&&x.anio===a0));if(rs&&typeof prevCargar==='function'){try{await prevCargar('rst',rs.file);usados.push(rs.id);hechos.push('260 del año anterior para el saldo a favor')}catch(e){}}}
    if(C.ss&&C.ss.length&&typeof readPILA==='function'){m.textContent=`Cargando ${C.ss.length} planilla${C.ss.length===1?'':'s'} en Seguridad social…`;try{await readPILA(C.ss.map(x=>x.file));usados.push(...C.ss.map(x=>x.id));hechos.push(C.ss.length===1?'1 planilla de seguridad social':C.ss.length+' planillas de seguridad social')}catch(e){}}
    FICHA.dsHechos=[...new Set([...(FICHA.dsHechos||[]),...usados])].slice(-500);
    FICHA.dsAt=Date.now();saveFicha();
    const cuenta=a=>{const o={};for(const x of a)o[x]=(o[x]||0)+1;return Object.entries(o).map(([k,n])=>n>1&&!/\d/.test(k)?`${n} ${k==='declaración'?'declaraciones':k==='planilla'?'planillas':k}`:k).join(', ')};
    m.textContent=hechos.length?`Listo. Se cargaron desde Drive: ${cuenta(hechos)}. Revise las fechas de cada documento.`:`Listo. No encontré documentos nuevos en la carpeta (${F.length} archivos revisados).`}
  catch(e){const c=e&&e.code;m.textContent=c==='not_in_manifest'||c==='approval_required'||c==='consent_required'?'Falta el permiso para usar Google Drive: vuelva a intentar y apruebe el acceso.':'No se pudo revisar la carpeta ('+(c||e&&e.message||'error')+').'}
  finally{DSRUN=false;window.DLSCAN=false;renderDocLeg();try{renderCcb()}catch(e){}if(typeof renderPanel==='function')renderPanel()}}
/* ---------- vista: carpeta, botón y listas nuevas en Documentos legales ---------- */
{const o=window.renderDocLeg;if(typeof o==='function')window.renderDocLeg=function(...a){const r=o.apply(this,a);if(VIEW!=='docleg'||!$('#dllist'))return r;
  const L=$('#dllist');for(const row of L.querySelectorAll('.dlrow'))if(/Se carga en el recuadro de abajo/.test(row.textContent))row.remove();
  {const D2=dlD(),cx=D2.ced||{};const row=[...L.querySelectorAll('.dlrow')].find(r=>/Cédula del representante/.test(r.textContent));
   if(row&&cx.url&&!cx.fecha&&!row.querySelector('#cedleer'))row.querySelector('.dlc').insertAdjacentHTML('beforeend','<div class="row"><button class="pri" id="cedleer">Leer fecha de expedición</button></div><p class="note" id="cedmsg"></p>')}
  if(!$('#dsbox')){L.insertAdjacentHTML('beforebegin',`<div class="box" id="dsbox" style="max-width:1100px;margin-bottom:14px"><h3 style="margin-top:0">Carpeta de Drive del cliente</h3><div class="row" style="align-items:end"><label style="flex:1;min-width:260px">Enlace de la carpeta<input id="dsurl" autocomplete="off" placeholder="https://drive.google.com/drive/folders/…"></label><button class="pri" id="dsgo">Buscar documentos en Drive</button><button class="sm" id="dsfechas">Leer fechas automáticamente</button><button class="sm" id="dsenv">Enviar documentos a Mi Contablemente</button></div><p class="legend">Revisa la carpeta y sus subcarpetas, reconoce RUT, Cámara de Comercio, cédula, resoluciones, RUB y certificación accionaria, y los registra aquí con su enlace. Los formularios 2593 van a Formulario 2593 › Presentado DIAN, el 300 y el 260 del año anterior al saldo a favor, y las planillas PILA a Seguridad social. No mueve ni copia archivos.</p><p class="note" id="dsmsg"></p></div>`)}
  const u=$('#dsurl');if(u&&document.activeElement!==u)u.value=FICHA.drive||'';const g=$('#dsgo');if(g)g.disabled=DSRUN;return r}}
document.addEventListener('change',e=>{if(e.target.id==='dsurl'){FICHA.drive=e.target.value.trim();saveFicha()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#dsgo');if(!b)return;const u=$('#dsurl');if(u){FICHA.drive=u.value.trim();saveFicha()}b.disabled=true;driveScan().finally(()=>{b.disabled=false})});
/* Los documentos llegan a Mi Contablemente aunque no se envíe un mes: cada cambio deja "documentos-NIT.json" en la carpeta de paquetes. */
let DOCTMR=null;
function docsAlPortal(){clearTimeout(DOCTMR);DOCTMR=setTimeout(async()=>{try{if(!S||!S.cfg||!S.cfg.nit)return;const mcp=await claude.use('mcp').catch(()=>null);if(!mcp)return;
  const car=await driveCarpeta(mcp,'Mi Contablemente - paquetes');if(!car)return;
  const P={tipo:'documentos-contablemente',nit:S.cfg.nit,razon:S.cfg.razon,generado:Date.now(),docs:paqDocs()};
  await mcp.callTool('Google Drive','create_file',{title:`documentos-${S.cfg.nit}.json`,textContent:JSON.stringify(P),contentMimeType:'application/json',disableConversionToGoogleType:true,parentId:car},{cache:false})}catch(e){}},2500)}
for(const fn of ['dlSubir','ccbSubir','driveScan']){const o=window[fn];if(typeof o==='function')window[fn]=async function(...a){const r=await o.apply(this,a);docsAlPortal();return r}}
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&(t.dataset.dlk||t.dataset.dlres!==undefined||t.dataset.ccb))docsAlPortal()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#dsenv');if(!b)return;const m=$('#dsmsg')||{};b.disabled=true;m.textContent='Enviando documentos…';
  try{const mcp=await claude.use('mcp');const car=await driveCarpeta(mcp,'Mi Contablemente - paquetes');const P={tipo:'documentos-contablemente',nit:S.cfg.nit,razon:S.cfg.razon,generado:Date.now(),docs:paqDocs()};
    await mcp.callTool('Google Drive','create_file',{title:`documentos-${S.cfg.nit}.json`,textContent:JSON.stringify(P),contentMimeType:'application/json',disableConversionToGoogleType:true,parentId:car},{cache:false});
    m.textContent='Documentos enviados. En Mi Contablemente pulse "Traer de Contablemente App". Desde ahora cada documento que cargue se envía solo.'}catch(x){m.textContent='No se pudo enviar ('+(x&&x.code||'error')+').'}b.disabled=false});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#cedleer');if(!b)return;const m=$('#cedmsg')||{},x=dlD().ced||{},id=dsFid(x.url);b.disabled=true;
  try{m.textContent='Trayendo la cédula de Drive…';const mcp=await claude.use('mcp');const f=await dsBajar(mcp,{id,title:x.archivo||'cedula.pdf',mimeType:/\.(jpe?g|png)$/i.test(x.archivo||'')?'image/jpeg':'application/pdf'});
    m.textContent='Leyendo la fecha de expedición (puede tardar unos segundos)…';const c=await cedLeer(f);
    if(c.fecha){x.fecha=c.fecha;if(!x.num&&c.num)x.num=c.num;saveFicha();renderDocLeg();docsAlPortal();const m2=$('#dlmsg');if(m2)m2.textContent=`Cédula: fecha de expedición ${dlF(c.fecha)}${c.fuente==='claude'?' (leída de la imagen; revísela)':''}.`}
    else{m.textContent='No pude leer la fecha'+(c.err?': '+c.err:'.')+' Escríbala a mano.';b.disabled=false}}
  catch(x2){m.textContent='No se pudo traer el archivo de Drive ('+(x2&&(x2.code||x2.message)||'error')+').';b.disabled=false}});
/* Fechas automáticas en Documentos legales (14-dic-2026).
   Al cargar un documento (a mano o desde Drive) se leen sus fechas: primero del texto del PDF; si no hay texto
   (escaneo o foto), Claude las lee de la imagen. Botón "Leer fechas automáticamente" para los que ya estaban cargados. */
const DOCQ={
  rut:['un RUT de la DIAN (Colombia)','{"fecha":"fecha de generación del documento PDF (dice \\"Fecha generación documento PDF\\"), AAAA-MM-DD"}'],
  ccb:['un certificado de existencia y representación legal o de matrícula mercantil de una Cámara de Comercio de Colombia','{"fecha":"fecha de expedición del certificado, AAAA-MM-DD","renov":"último año renovado, 4 dígitos","mat":"número de matrícula mercantil"}'],
  ced:['una cédula de ciudadanía colombiana (frente y/o reverso)','{"fecha":"fecha de expedición (en el reverso: FECHA Y LUGAR DE EXPEDICION), AAAA-MM-DD","num":"número de la cédula, solo dígitos"}'],
  res:['una resolución o formulario 1876 de autorización o habilitación de numeración de facturación de la DIAN','{"num":"número de la resolución o formulario, solo dígitos","fecha":"fecha de la resolución, AAAA-MM-DD","pref":"prefijo","desde":"número inicial del rango","hasta":"número final del rango","vence":"fecha hasta la que está vigente la autorización, AAAA-MM-DD (si dice vigencia en meses, súmelos a la fecha)"}'],
  rub:['un reporte o constancia del Registro Único de Beneficiarios Finales (RUB) de la DIAN','{"fecha":"fecha del reporte o de presentación, AAAA-MM-DD"}'],
  acc:['una certificación de composición o participación accionaria de una sociedad colombiana','{"fecha":"fecha de la certificación, AAAA-MM-DD"}']};
const dsIso=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v):'';
async function docLeer(k,blob){const Q=DOCQ[k];if(!Q)return{};let txt='';const o={};
  if(blob.type==='application/pdf'||/\.pdf$/i.test(blob.name||'')){try{txt=await ccbTexto(blob)}catch(e){}}
  if(k==='rut'){const f=rutFechaGen(txt);if(f)return{fecha:f,fuente:'pdf'}}
  if(k==='ccb'&&txt){const c=ccbParse(txt);if(c.exp)return{fecha:c.exp,renov:c.renov||'',mat:c.mat||'',fuente:'pdf'}}
  if(k==='ced'&&txt){const c=cedTexto(txt);if(c.fecha)return Object.assign(c,{fuente:'pdf'})}
  try{const sample=await claude.use('sample');if(!sample)return{err:'Claude no está disponible en esta vista.'};
    const pr=`El documento es ${Q[0]}. Extrae los datos y responde SOLO JSON con esta forma: ${Q[1]}. Usa cadena vacía en lo que no se vea con claridad; no adivines.`;
    let r;if(txt.replace(/\s/g,'').length>150)r=await sample.json(pr+'\n\nTexto del documento:\n'+txt.slice(0,12000),{modelTier:'quick'});
    else{const L=await sample.limits().catch(()=>null);if(L&&L.images===false)return{err:'Su plan no permite enviar imágenes a Claude.'};r=await sample.json(pr,{images:await cedImagenes(blob),modelTier:'quick'})}
    r=r||{};const out={fuente:'claude'};for(const [a,b] of Object.entries(r)){const v=String(b==null?'':b).trim();if(!v)continue;out[a]=/fecha|vence/.test(a)?dsIso(v):a==='num'||a==='desde'||a==='hasta'?v.replace(/\D/g,''):a==='renov'?v.replace(/\D/g,'').slice(0,4):v.slice(0,20)}
    if(!out.fecha&&!out.vence)out.err='Claude no encontró la fecha en el documento.';return out}
  catch(e){return{err:e&&e.code==='not_granted'?'Falta aprobar que la app use Claude para leer documentos.':e&&e.code==='rate_limited'?'Claude está ocupado; intente en un minuto.':'No se pudo leer ('+(e&&(e.code||e.message)||'error')+').'}}}
/* aplica lo leído al documento k (i = índice de la resolución) */
function docAplicar(k,i,r){const D=dlD();let n=0;
  if(k==='ccb'){const C=FICHA.ccb||(FICHA.ccb={});if(r.fecha&&!C.exp){C.exp=r.fecha;n++}if(r.renov&&!C.renov){C.renov=+r.renov||r.renov;n++}if(r.mat&&!C.mat){C.mat=r.mat;n++}return n}
  const x=k==='res'?((D.res||{}).lista||[])[i]:D[k];if(!x)return 0;
  for(const f of (k==='res'?['num','fecha','pref','desde','hasta','vence']:k==='ced'?['fecha','num']:['fecha']))if(r[f]&&!x[f]){x[f]=r[f];n++}return n}
const docFalta=(k,x)=>k==='ccb'?!x.exp:k==='res'?!(x.fecha&&x.vence):!x.fecha;
/* todos los documentos cargados a los que les falta la fecha */
async function autoFechas(){const m=$('#dsmsg')||$('#dlmsg')||{},D=dlD(),T=[];
  for(const k of ['rut','ced','rub','acc']){const x=D[k];if(x&&x.url&&docFalta(k,x))T.push([k,undefined,x])}
  const C=FICHA.ccb;if(C&&C.url&&docFalta('ccb',C))T.push(['ccb',undefined,C]);
  ((D.res||{}).lista||[]).forEach((r,i)=>{if(r.url&&docFalta('res',r))T.push(['res',i,r])});
  if(!T.length){m.textContent='Todos los documentos cargados ya tienen sus fechas.';return}
  const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){m.textContent='Google Drive no está disponible.';return}
  let ok=0;const mal=[];
  for(const [k,i,x] of T){const nom=(DLT.find(d=>d[0]===k)||[])[1]||k;m.textContent=`Leyendo fechas: ${nom}…`;
    try{const f=await dsBajar(mcp,{id:dsFid(x.url),title:x.archivo||nom+'.pdf',mimeType:/\.(jpe?g|png)$/i.test(x.archivo||'')?'image/jpeg':'application/pdf'});const r=await docLeer(k,f);
      if(docAplicar(k,i,r))ok++;else mal.push(nom+(r.err?' ('+r.err+')':''))}catch(e){mal.push(nom+' (no se pudo traer de Drive)')}}
  saveFicha();renderDocLeg();try{renderCcb()}catch(e){}docsAlPortal();
  m.textContent=(ok?`Fechas leídas en ${ok} documento${ok===1?'':'s'}; revíselas.`:'')+(mal.length?` Sin fecha: ${mal.join(', ')}.`:'')}
/* al cargar un documento a mano */
{const o=window.dlSubir;if(typeof o==='function')window.dlSubir=async function(k,f,extra){const r=await o.call(this,k,f,extra);
  if(k!=='ced'&&DOCQ[k]){const D=dlD(),x=k==='res'?((D.res||{}).lista||[])[extra]:D[k];if(x&&docFalta(k,x)){const m=$('#dlmsg')||{};m.textContent='Leyendo las fechas del documento…';const q=await docLeer(k,f);
    if(docAplicar(k,extra,q)){saveFicha();renderDocLeg();m.textContent=`Fechas leídas ${q.fuente==='claude'?'de la imagen o el texto por Claude; revíselas':'del PDF'}.`}else m.textContent='No pude leer la fecha'+(q.err?': '+q.err:'.')+' Escríbala a mano.'}}
  return r}}
{const o=window.ccbSubir;if(typeof o==='function')window.ccbSubir=async function(f){const r=await o.call(this,f);const C=FICHA.ccb||{};
  if(!C.exp){const m=$('#ccbmsg')||{};m.textContent='El PDF no trae texto; leyendo la fecha con Claude…';const q=await docLeer('ccb',f);if(docAplicar('ccb',undefined,q)){saveFicha();renderCcb();m.textContent='Fecha de expedición leída por Claude; revísela.'}else m.textContent='No pude leer la fecha'+(q.err?': '+q.err:'.')+' Escríbala a mano.'}
  return r}}
/* después de buscar en Drive, completar las fechas que falten */
{const o=window.driveScan;if(typeof o==='function')window.driveScan=async function(...a){const r=await o.apply(this,a);try{const m=$('#dsmsg')||{},t=m.textContent||'';await autoFechas();if(/^Todos los documentos/.test(m.textContent||''))m.textContent=t}catch(e){}return r}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#dsfechas');if(!b)return;b.disabled=true;autoFechas().finally(()=>{b.disabled=false})});

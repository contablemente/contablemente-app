/* Tareas 55, 56 y 66: descarga DIAN con la extensión "Contablemente DIAN" y carga masiva de ZIP.
   La app arma el trabajo y abre el portal con él después de # (cmj=...). La extensión lo lee, exporta el listado y baja los XML
   a ritmo pausado; se detiene si la DIAN pide "Soy humano". Los archivos quedan en Descargas › Contablemente DIAN › NIT. */

function extUrl(o,pag){const j=Object.assign({nit:S.cfg.nit,razon:S.cfg.razon||''},o);
  const b=btoa(unescape(encodeURIComponent(JSON.stringify(j)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return 'https://catalogo-vpfe.dian.gov.co/Document/'+(pag||'Received')+'#cmj='+b}
const extFin=(a,m)=>{const d=new Date(a,m,0).getDate();return a+'-'+mm(m)+'-'+String(d).padStart(2,'0')};
function extAbrir(o,pag,msg){window.open(extUrl(o,pag),'_blank','noopener');const e=$('#extmsg');if(e)e.textContent=msg}
/* 18-dic-2026: "Bajar listado con la extensión" hace el proceso completo. La extensión 1.2.7 baja el listado y se lo entrega
   a esta pestaña (window.opener); la app lo carga con el mismo lector de "Subir listado" y muestra si el cargue salió bien o no.
   Se valida el origen (portal DIAN), un código de un solo uso y el NIT. No escribe claves nuevas. */
const EXTL_ORIGEN='https://catalogo-vpfe.dian.gov.co',EXTL_ESPERA=20*60000;let EXTL=null;
function extlFin(){if(EXTL){clearTimeout(EXTL.t);window.removeEventListener('message',EXTL.h);EXTL=null}}
function extlMsg(t,mal){const m=$('#xlismsg');if(!m)return;m.textContent=t;if(mal===true||mal===false)try{m.scrollIntoView({block:'center',behavior:'smooth'})}catch(x){}m.style.color=mal===true?'#c00':mal===false?'#1a7f37':'';m.style.fontWeight=mal===true||mal===false?'600':''}
function extListado(){const L=lisRango(),nit=String(S.cfg.nit||'');
  if(!nit){extlMsg('Primero elija la empresa.',true);return}
  extlFin();const tk=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
  const w=window.open(extUrl({de:L.de,ha:L.ha,tipo:'cv',lis:L,xml:false,envio:'app',tk,orig:location.origin},'Export'),'_blank');
  if(!w){extlMsg('Cargue fallido: el navegador bloqueó la pestaña de la DIAN. Permita las ventanas emergentes y vuelva a pulsar el botón.',true);return}
  extlMsg(`Se abrió la DIAN con el pedido del listado del ${L.de} al ${L.ha}. Cuando la extensión lo baje, se cargará aquí solo (puede tardar varios minutos). No cierre esta pestaña. Si no hay sesión, abra antes el enlace del token y pulse "Seguir" en el recuadro de la extensión.`);
  const h=async e=>{const d=e.data;if(!d||typeof d!=='object'||d.fuente!=='contablemente-dian'||d.tipo!=='cm-dian-listado'||d.tk!==tk)return;
    /* llega directo del portal (window.opener) o por el puente de la extensión 1.2.9 dentro de esta misma página */
    const puente=e.source===window&&e.origin===location.origin&&d.via==='puente';if(e.origin!==EXTL_ORIGEN&&!puente)return;
    extlFin();const src=e.source,av=o=>{try{if(puente)window.postMessage(Object.assign({fuente:'contablemente-app',tk},o),location.origin);else if(src)src.postMessage(Object.assign({fuente:'contablemente-app',tk},o),EXTL_ORIGEN)}catch(y){}},
      fin=(x,mal)=>{extlMsg(x,mal);av({tipo:'cm-dian-cargue',estado:mal?'error':'ok',mensaje:x})};av({tipo:'cm-dian-recibido'});
    if(String(d.nit||'')!==nit){fin('Cargue fallido: el listado que llegó no es de esta empresa. No se cargó.',true);return}
    if(String(S.cfg.nit||'')!==nit){fin(`Cargue fallido: llegó el listado del NIT ${nit}, pero ahora está abierta otra empresa. Abra esa empresa y súbalo a mano desde Descargas › Contablemente DIAN › ${nit}.`,true);return}
    if(d.estado!=='ok'){fin('Cargue fallido: '+String(d.mensaje||'la extensión no pudo entregar el listado.'),true);return}
    if(typeof RO!=='undefined'&&RO){fin('Cargue fallido: la empresa está en "Solo lectura". Pulse "Editar aquí" y súbalo a mano desde Descargas › Contablemente DIAN › '+nit+'.',true);return}
    const buf=d.buf;if(!(buf instanceof ArrayBuffer)||!buf.byteLength||buf.byteLength>50*1024*1024){fin('Cargue fallido: el archivo llegó vacío o es demasiado grande. Súbalo a mano.',true);return}
    let nombre=String(d.nombre||'listado-dian.zip').split(/[\\/]/).pop().slice(0,120);if(!/\.(zip|xlsx|xls|csv)$/i.test(nombre))nombre+='.zip';
    extlMsg('Llegó el listado ('+nombre+'). Cargando…');
    let out;try{out=await readFiles([{name:nombre,arrayBuffer:async()=>buf}])}catch(x){out=null}
    const ok=(out||[]).filter(s=>/documentos nuevos agregados/.test(s));
    if(ok.length){let nu=0,re=0,ex=0;ok.forEach(s=>{const n=s.match(/(\d+) documentos nuevos/),r=s.match(/(\d+) repetidos/),x=s.match(/(\d+) excluidos/);nu+=n?+n[1]:0;re+=r?+r[1]:0;ex+=x?+x[1]:0});
      fin(`Cargue exitoso: ${nu} documentos nuevos, ${re} repetidos omitidos, ${ex} excluidos (${nombre}).`,false)}
    else fin('Cargue fallido: '+((out&&out.length?out.join(' '):(($('#dianmsg')||{}).textContent||'no se pudo leer el archivo.')))+' Súbalo a mano si hace falta.',true)};
  window.addEventListener('message',h);
  EXTL={h,t:setTimeout(()=>{extlFin();extlMsg(`Cargue fallido: no llegó el listado de la extensión en 20 minutos. Si se descargó, súbalo a mano desde Descargas › Contablemente DIAN › ${nit} en "Subir listado".`,true)},EXTL_ESPERA)}}
function extXml(){const de=$('#xdlde').value,ha=$('#xdlha').value,tp=$('#xdltipo').value;
  if(!de||!ha||de>ha){$('#extmsg').textContent='Revise las fechas Desde y Hasta.';return}
  extAbrir({de,ha,tipo:tp,lis:null,xml:true},'Received',`Se abrió el portal para bajar los XML ${tp==='c'?'recibidos':tp==='v'?'emitidos':'recibidos y emitidos'} del ${de} al ${ha}.`)}
function extFaltantes(){const rde=($('#xdlde')||{}).value||'',rha=($('#xdlha')||{}).value||'',usaR=rde&&rha&&rde<=rha;
  const mes=usaR?0:(+$('#gmmes').value||0),F=usaR?faltantes(0).filter(x=>x.f&&x.f>=rde&&x.f<=rha):faltantes(mes);
  if(!((S.dian&&S.dian.docs)||[]).length){$('#extmsg').textContent='Primero cargue el listado DIAN en el paso 3.';return}
  if(!F.length){$('#extmsg').textContent='No falta ningún documento'+(usaR?` del ${rde} al ${rha}`:mes?' en '+MES[mes]:'')+'.';return}
  const only=F.slice(0,400).map(x=>({k:x.k&&!String(x.k).includes('|')?String(x.k):'',n:String((x.pf||'')+(x.fo||'')).replace(/\s/g,''),pf:String(x.pf||'').trim(),fo:String(x.fo||'').trim(),nit:String(x.nit||'').replace(/\D/g,'')}));
  const fs=F.map(x=>x.f).filter(Boolean).sort(),a=S.anio,de=usaR?rde:mes?a+'-'+mm(mes)+'-01':(fs[0]||a+'-01-01'),ha=usaR?rha:mes?extFin(a,mes):(fs[fs.length-1]||a+'-12-31');
  const emi=F.some(x=>x.e),rec=F.some(x=>!x.e),tipo=emi&&rec?'cv':emi?'v':'c';
extAbrir({de,ha,tipo,lis:null,xml:true,only},emi&&!rec?'Sent':'Received',`Se abrió el portal para bajar solo ${only.length} documentos que faltan (${[rec?F.filter(x=>!x.e).length+' recibidos':'',emi?F.filter(x=>x.e).length+' emitidos':''].filter(Boolean).join(' y ')})${F.length>400?' (de '+F.length+'; vuelva a pedir los demás después)':''}. Cuando termine, arrastre la carpeta Descargas › Contablemente DIAN › ${S.cfg.nit} al paso de carga de XML.`)}

/* carga masiva: ZIP y XML sueltos, una carpeta completa o arrastrando. Los ZIP del listado (traen Excel) van al paso 3 y los demás a facturas XML */
async function extCargar(list){const m=$('#xmlmsg');const fs=[...list].filter(f=>/\.(zip|xml|xlsx|xls|csv)$/i.test(f.name));
  if(!fs.length){m.textContent='No hay archivos ZIP, XML o Excel en lo que eligió.';return}
  if(fs.some(f=>/\.zip$/i.test(f.name))&&!window.JSZip){try{await loadJS(JSZIPU)}catch(e){m.textContent='No cargó el lector de ZIP.';return}}
  const lis=[],xml=[];let i=0;
  for(const f of fs){i++;if(i%25===0)m.textContent=`Revisando ${i} de ${fs.length} archivos…`;
    if(/\.(xlsx|xls|csv)$/i.test(f.name)){lis.push(f);continue}if(/\.xml$/i.test(f.name)){xml.push(f);continue}
    try{const z=await JSZip.loadAsync(await f.arrayBuffer()),ns=Object.keys(z.files).map(n=>n.toLowerCase());
      if(ns.some(n=>/\.(xlsx|xls|csv)$/.test(n))&&!ns.some(n=>n.endsWith('.xml')))lis.push(f);else xml.push(f)}catch(e){xml.push(f)}}
  if(lis.length){m.textContent=`Cargando ${lis.length} ${lis.length===1?'listado':'listados'} DIAN…`;await readFiles(lis)}
  if(xml.length)await xmlFiles(xml);else m.textContent=lis.length?'Se cargó el listado DIAN (ver paso 3). No había facturas XML.':m.textContent}
async function extEntradas(dt){const out=[],walk=async ent=>{if(ent.isFile)out.push(await new Promise((ok,no)=>ent.file(ok,no)));
    else if(ent.isDirectory){const rd=ent.createReader();let b;do{b=await new Promise((ok,no)=>rd.readEntries(ok,no));for(const e of b)await walk(e)}while(b.length)}};
  const its=[...(dt.items||[])].map(x=>x.webkitGetAsEntry&&x.webkitGetAsEntry()).filter(Boolean);
  if(its.length){for(const e of its)await walk(e);return out}return [...dt.files]}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='extlis')extListado();else if(b.id==='extxml')extXml();else if(b.id==='extfalt')extFaltantes()});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='xmldir'&&t.files.length){extCargar([...t.files]);t.value=''}});
document.addEventListener('dragover',e=>{const z=e.target.closest&&e.target.closest('#xmldrop');if(z){e.preventDefault();z.classList.add('on')}});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('#xmldrop');if(z)z.classList.remove('on')});
document.addEventListener('drop',async e=>{const z=e.target.closest&&e.target.closest('#xmldrop');if(!z)return;e.preventDefault();z.classList.remove('on');
  if(typeof RO!=='undefined'&&RO)return;extCargar(await extEntradas(e.dataTransfer))});

/* descarga de la extensión desde la app (no depende de la cuenta de Google abierta en Chrome) */
document.addEventListener('click',async e=>{const a=e.target.closest&&e.target.closest('#extdl');if(!a)return;e.preventDefault();const m=$('#extdlmsg')||{};
  try{const dl=await claude.use('downloads').catch(()=>null);if(!dl){m.textContent='La descarga no está disponible en esta vista.';return}
    m.textContent='Preparando…';const b64=(await (await fetch('data/ext-dian-1.2.9.txt')).text()).trim(),bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    await dl.save({filename:'contablemente-dian-1.2.9.zip',data:new Blob([u],{type:'application/zip'})});m.textContent='Archivo entregado (versión 1.2.9).'}
  catch(x){m.textContent=x&&x.code==='declined'?'Descarga cancelada.':'No se pudo descargar ('+(x&&x.code||x&&x.message||'error')+').'}});
/* al llegar desde "Facturas del listado sin XML", llevar la vista al botón de faltantes */
window.addEventListener('hashchange',()=>{if(/-conx$/.test(location.hash))setTimeout(()=>{const g=$('#gmmes');if(g&&[...g.options].some(o=>+o.value===+MESV))g.value=String(MESV);const d1=$('#xdlde'),d2=$('#xdlha');if(d1&&d2){d1.value=S.anio+'-'+mm(MESV)+'-01';d2.value=extFin(S.anio,MESV)}const b=$('#extfalt');if(b){b.scrollIntoView({block:'center'});b.focus()}},400)});

/* La línea #xlismsg también la usa "Descargar Excel del listado DIAN" (lisxls.js): al pulsarlo se quita el color del último cargue */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#lisxls')){const m=$('#xlismsg');if(m){m.style.color='';m.style.fontWeight=''}}},true);

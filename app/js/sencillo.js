/* Contablemente App · Tareas 58 a 60: modo sencillo.
   Cada empresa se lleva en modo completo (listado DIAN más XML) o sencillo (solo el listado DIAN).
   Ficha: modo0 = modo con que se creó; modoLog = [{desde: 'AAAA-MM', modo, at, por}] con cada cambio.
   El modo de un mes es el del último cambio cuyo "desde" sea igual o anterior a ese mes.
   En los meses en modo sencillo, cada documento del listado entra a la codificación como si fuera un XML
   (marcado lis: 1, sin líneas de producto) y nunca se guarda en empresas/{nit}/xml. Si ya hay XML de esa
   factura, se usa el XML. */
const MODOS={completo:'Completo: listado DIAN y XML',sencillo:'Sencillo: solo el listado DIAN'};
function modoMes(m,y){const F=(typeof FICHA!=='undefined'&&FICHA)||{},ym=(y||S.anio)+'-'+mm(m||MESV);let r=F.modo0||'completo';
  for(const e of [...(F.modoLog||[])].sort((p,q)=>p.desde.localeCompare(q.desde)))if(ym>=e.desde)r=e.modo;return r}
const esSencillo=m=>modoMes(m)==='sencillo';
/* 18-dic-2026: al pasar un mes de Sencillo a Completo no se pierde nada. Los documentos del listado que ese mes ya tenía
   siguen en Codificar, informes y libro (marcados "listado") hasta que llegue el XML de cada uno; el XML los reemplaza y
   conserva la codificación hecha (PUC.doc por clave). Vale también para cambios hechos antes de este arreglo. */
function modoAntes(m,y){const F=(typeof FICHA!=='undefined'&&FICHA)||{},ym=(y||S.anio)+'-'+mm(m||MESV);
  const L=[...(F.modoLog||[])].filter(e=>e&&e.desde<=ym).sort((p,q)=>p.desde.localeCompare(q.desde));if(!L.length)return null;
  let r=F.modo0||'completo';for(const e of L.slice(0,-1))r=e.modo;return{rige:L[L.length-1].modo,antes:r}}
const conservaLis=m=>{const x=modoAntes(m);return!!x&&x.rige==='completo'&&x.antes==='sencillo'};
function lisDocs(){const xk=new Set(XD.docs.filter(d=>!d.lis).map(d=>String(d.k).slice(0,20)));
  return((S.dian&&S.dian.docs)||[]).filter(x=>!x.x&&(esSencillo(x.m)||conservaLis(x.m))&&!xk.has(String(x.k).slice(0,20))).map(x=>{
    const tot=rr2(+x.tot||0),iva=rr2(+x.iva||0),sub=rr2(+x.b||0),ot=rr2(tot-sub-iva);
    return{k:String(x.k),lis:1,c:0,f:x.f,y:S.anio,m:x.m,t:x.t,neg:!!x.neg,dir:x.e?'v':'c',pf:String(x.pf||'')+String(x.fo||''),nit:String(x.nit||'').replace(/\D/g,''),nom:x.nom||'',
      sub,iva,inc:ot>0?ot:0,oti:0,ret:0,desc:0,carg:0,antic:0,tot,lin:[]}})}
function xdLis(){if(typeof XD==='undefined'||!XD||!XD.docs)return;XD.docs=XD.docs.filter(d=>!d.lis).concat(lisDocs());XD.docs.sort((p,q)=>String(p.f).localeCompare(String(q.f)))}
/* el listado y los XML cambian: se recalculan los documentos del modo sencillo */
{const o=window.ingest;if(typeof o==='function')window.ingest=function(...a){const r=o.apply(this,a);try{xdLis()}catch(e){}return r}}
{const o=window.saveXml;if(typeof o==='function')window.saveXml=function(...a){const r=o.apply(this,a);try{xdLis()}catch(e){}return r}}
/* ficha: selector del modo */
function modoFicha(){const box=$('#fichaform');if(!box||box.querySelector('[data-modo]'))return;const adm=ME.rol==='admin'||!db,F=FICHA||{},cur=modoMes(MESV);
  const L=[...(F.modoLog||[])].sort((p,q)=>p.desde.localeCompare(q.desde));
  const hist=L.length?L.map(e=>`${MESL[+e.desde.slice(5)]} de ${e.desde.slice(0,4)}: ${e.modo} (${esc(e.por||'')} el ${new Date(e.at).toLocaleDateString('es-CO')})`).join(' · '):`Desde la creación: ${F.modo0||'completo'}`;
  const lab=document.createElement('label');lab.innerHTML=`Modo de contabilidad en ${esc(MESL[MESV])} de ${S.anio}<select data-modo="1"${adm?'':' disabled'}>${Object.entries(MODOS).map(([k,t])=>`<option value="${k}"${k===cur?' selected':''}>${esc(t)}</option>`).join('')}</select><small>${adm?'El cambio rige desde el mes abierto. ':'Solo el administrador lo cambia. '}${hist}</small>`;
  box.prepend(lab)}
{const o=window.renderFicha;if(typeof o==='function')window.renderFicha=function(...a){const r=o.apply(this,a);try{modoFicha()}catch(e){}return r}}
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.modo)return;const nuevo=t.value,ant=modoMes(MESV),desde=S.anio+'-'+mm(MESV);
  if(nuevo===ant)return;if(!(ME.rol==='admin'||!db)){t.value=ant;return}
  if(!(await ask(`¿Llevar ${S.cfg.razon} en modo ${nuevo} desde ${MESL[MESV]} de ${S.anio}? Los meses anteriores quedan en el modo que tenían.${nuevo==='sencillo'?' Las facturas se codifican desde el listado DIAN, sin XML.':' Desde ese mes se necesitan los XML de las facturas. Las facturas del listado que ya tiene no se borran: siguen en Codificar con su codificación hasta que llegue el XML de cada una.'}`))){t.value=ant;return}
  const F=FICHA;F.modoLog=(F.modoLog||[]).filter(x=>x.desde!==desde);F.modoLog.push({desde,modo:nuevo,at:Date.now(),por:(typeof lkNom==='function'?await lkNom():'')});
  saveFicha();xdLis();render();route();$('#fichamsg').textContent=`Modo ${nuevo} desde ${MESL[MESV]} de ${S.anio}.`});
/* Conexión DIAN: en modo sencillo no se muestran los pasos de XML */
/* B (16-dic-2026): el recuadro de XML se oculta solo si los 12 meses del año están en Sencillo; la nota sale solo si el mes elegido es Sencillo */
function sencBand(){const b=$('#xmlbox'),n=$('#sencnote');if(!b||!n)return;const s=esSencillo(MESV),todo=[...Array(12)].every((_,i)=>esSencillo(i+1));b.hidden=todo;n.hidden=!s;
  if(s)n.innerHTML=`<b>Modo sencillo en ${esc(MESL[MESV])} de ${S.anio}:</b> no se descargan XML. Las compras y ventas salen del listado DIAN del paso 3 y se codifican por proveedor o cliente en Movimientos &gt; Facturas y codificación. Para cambiar el modo: Configuración &gt; Ficha.`}
{const o=window.renderBand;if(typeof o==='function')window.renderBand=function(...a){const r=o.apply(this,a);try{sencBand()}catch(e){}return r}}
/* A (16-dic-2026): volver a calcular el recuadro al cambiar el mes, el año o la empresa, y después de render() */
document.addEventListener('change',e=>{const id=e.target&&e.target.id;if(id==='mes'||id==='anio'||id==='emp')setTimeout(()=>{try{sencBand()}catch(x){}},0)});
{const o=window.render;if(typeof o==='function')window.render=function(...a){const r=o.apply(this,a);try{sencBand()}catch(e){}return r}}
/* B: al bajar XML del rango, si el rango incluye meses en Sencillo se avisa (no bloquea la descarga) */
function sencMesesRango(de,ha){const out=[];if(!/^\d{4}-\d{2}/.test(de||'')||!/^\d{4}-\d{2}/.test(ha||'')||de>ha)return out;let y=+de.slice(0,4),m=+de.slice(5,7);const y2=+ha.slice(0,4),m2=+ha.slice(5,7);
  for(let i=0;i<240&&(y<y2||(y===y2&&m<=m2));i++){if(modoMes(m,y)==='sencillo')out.push(MESL[m]+' de '+y);m++;if(m>12){m=1;y++}}return out}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#extxml');if(!b)return;
  const L=sencMesesRango(($('#xdlde')||{}).value,($('#xdlha')||{}).value),msg=$('#extmsg');if(!msg)return;let p=$('#sencxav');
  if(!L.length){if(p)p.remove();return}
  if(!p){p=document.createElement('p');p.id='sencxav';p.className='note dif';msg.after(p)}
  p.textContent=`Aviso: el rango incluye ${L.length===1?'un mes':L.length+' meses'} en modo Sencillo (${L.join(', ')}). Esos meses se codifican desde el listado DIAN; si baja el XML de una factura de esos meses, la app usará el XML en lugar del listado. La descarga sigue normal.`});

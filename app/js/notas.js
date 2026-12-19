/* Notas a los estados financieros (14-dic-2026). Cierre anual: 31 de diciembre del año abierto frente al 31 de diciembre anterior.
   Cifras: saldos por cuenta (4 dígitos) desde los comprobantes del año y los saldos del año anterior.
   Textos: Claude los redacta con los datos de la empresa; el contador los revisa en el documento.
   Salida: Google Doc en la carpeta del cliente (se descarga en Word o PDF desde Drive) y archivo .doc de respaldo.
   Marco: Grupo 1 anexo 1, Grupo 2 anexo 2 (NIIF para las Pymes, Sección 8; Dec. 2483 de 2018 y Dec. 701 de 2026), Grupo 3 anexo 3 del DUR 2420 de 2015. */
const NTG=[['11','Efectivo y equivalentes de efectivo'],['12','Inversiones'],['13','Deudores comerciales y otras cuentas por cobrar'],['14','Inventarios'],['15','Propiedades, planta y equipo'],['16','Intangibles'],['17','Gastos pagados por anticipado y diferidos'],['18','Otros activos'],['19','Valorizaciones'],
  ['21','Obligaciones financieras'],['22','Proveedores'],['23','Cuentas por pagar'],['24','Impuestos, gravámenes y tasas'],['25','Obligaciones laborales'],['26','Pasivos estimados y provisiones'],['27','Diferidos'],['28','Otros pasivos'],
  ['31','Capital social'],['32','Superávit de capital'],['33','Reservas'],['36','Resultado del ejercicio'],['37','Resultados de ejercicios anteriores'],['38','Superávit por valorizaciones'],
  ['41','Ingresos de actividades ordinarias'],['42','Otros ingresos'],['51','Gastos de administración'],['52','Gastos de ventas'],['53','Otros gastos'],['54','Impuesto de renta y complementarios'],['61','Costo de ventas'],['62','Compras'],['71','Costos de producción'],['72','Mano de obra directa'],['73','Costos indirectos'],['74','Contratos de servicios']];
const ntSg=c=>/^[234]/.test(c)?-1:1;
const NTMARCO={'1':'Normas de Información Financiera para el Grupo 1 (NIIF plenas), anexo 1 del Decreto Único Reglamentario 2420 de 2015 y sus modificaciones',
  '2':'NIIF para las Pymes, Grupo 2, anexo 2 del Decreto Único Reglamentario 2420 de 2015, con el texto del Decreto 2483 de 2018 y las modificaciones del Decreto 701 de 2026',
  '3':'Marco técnico normativo de información financiera para microempresas, Grupo 3, anexo 3 del Decreto Único Reglamentario 2420 de 2015'};
async function ntDatos(){const n=S.cfg.nit,a=S.anio,mv=MESV;let cur,prev;
  try{MESV=12;const La=await infSaldos('acum');cur=efSum(La.map(r=>[r.c,r.t,r.fin]));await loadCie(n,a-1);const Pd=cieSaldos(12);prev=Pd?efSum(Pd):new Map()}finally{MESV=mv}
  const G=[];for(const [g,t] of NTG){const sg=ntSg(g),c=sg*(cur.get(g)||0),p=sg*(prev.get(g)||0);if(Math.abs(c)<1&&Math.abs(p)<1)continue;
    const ks=new Set();for(const M of [cur,prev])for(const k of M.keys())if(k.length===4&&k.startsWith(g))ks.add(k);
    const R=[...ks].sort().map(k=>({c:k,t:pucName(k)||k,v:sg*(cur.get(k)||0),p:sg*(prev.get(k)||0)})).filter(r=>Math.abs(r.v)>=1||Math.abs(r.p)>=1);
    G.push({g,t,v:Math.round(c),p:Math.round(p),R})}
  const tot=k=>({v:Math.round(ntSg(k)*(cur.get(k)||0)),p:Math.round(ntSg(k)*(prev.get(k)||0))});
  const ut=M=>-['4','5','6','7'].reduce((t,k)=>t+(M.get(k)||0),0),res={v:Math.round(ut(cur)),p:Math.round(ut(prev))},p3=tot('3');
  return{G,act:tot('1'),pas:tot('2'),pat:{v:p3.v+res.v,p:p3.p+res.p},res,ing:tot('4'),hayPrev:prev.size>0,cerrado:typeof mesCerrado==='function'?!!mesCerrado(12):false}}
async function ntTextos(D){const sample=await claude.use('sample').catch(()=>null);if(!sample)throw new Error('Claude no está disponible en esta vista');
  const F=FICHA||{},C=S.cfg,niif=String(F.niif||'2'),reg=(F.regimen||'simple')==='simple'?'Régimen Simple de Tributación (SIMPLE)':'régimen ordinario del impuesto de renta';
  const emp={razon:C.razon,nit:C.nit+'-'+(C.dv||''),tipo:C.tipo==='PN'?'persona natural':'persona jurídica',municipio:C.mun||'',ciiu:[C.ciiu,C.ciiu2,C.ciiu3].filter(Boolean),regimen_tributario:reg,grupo_niif:niif,marco:NTMARCO[niif],
    representante:(typeof rlDe==='function'?rlDe(C).nombre:(C.rlNombre||F.rlNom))||'',matricula:(F.ccb||{}).mat||'',camara:(F.ccb||{}).camara||'',anio:S.anio,anio_anterior:S.anio-1,comparativo:D.hayPrev,cierre_definitivo:D.cerrado};
  const cif=D.G.map(x=>({nota:x.g,rubro:x.t,actual:x.v,anterior:x.p,variacion_pct:x.p?Math.round((x.v-x.p)/Math.abs(x.p)*100):null,cuentas:x.R.slice(0,8).map(r=>[r.t,Math.round(r.v),Math.round(r.p)])}));
  const pr=`Eres contador público en Colombia. Redacta las notas a los estados financieros al 31 de diciembre de ${S.anio} de esta empresa, bajo el marco: ${emp.marco}.
Reglas: español de Colombia, claro y concreto, sin frases de relleno ni palabras como "crucial", "fundamental" o "robusto"; no uses guion largo. No inventes hechos que no estén en los datos (fechas de constitución, socios, contratos, litigios): donde haga falta un dato que no tienes, escribe [COMPLETAR: qué dato]. Las políticas contables deben corresponder al grupo NIIF ${niif} y solo a los rubros con saldo. Para cada rubro explica qué incluye y comenta la variación cuando sea mayor al 20 %. Si el régimen es SIMPLE, explica que el impuesto SIMPLE reemplaza el impuesto de renta. ${emp.cierre_definitivo?'':'El año aún no está cerrado: indica en las bases que las cifras son preliminares.'}
Datos de la empresa: ${JSON.stringify(emp)}
Cifras por rubro (pesos colombianos; nota = código PUC del grupo): ${JSON.stringify(cif)}
Responde SOLO JSON con esta forma: {"entidad":"texto","bases":"texto (declaración de cumplimiento, moneda funcional peso colombiano, base de medición, negocio en marcha, periodo)","politicas":[{"titulo":"...","texto":"..."}],"juicios":"texto","notas":{"11":"texto", "...":"..."},"hechos_posteriores":"texto","aprobacion":"texto"}`;
  return await sample.json(pr,{modelTier:'default'})}
function ntHtml(D,T){const C=S.cfg,a=S.anio,f=v=>fm(Math.round(v||0)),pct=(v,p)=>p?((v-p)/Math.abs(p)*100).toLocaleString('es-CO',{maximumFractionDigits:1})+' %':'',e=t=>esc(String(t||'')),par=t=>String(t||'').split(/\n+/).filter(Boolean).map(x=>`<p>${e(x)}</p>`).join('');
  const nn=[];let i=4;for(const x of D.G)nn.push(Object.assign({n:i++},x));
  const tb=x=>`<table border="1" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:10pt"><tr style="background:#e8eef5"><th align="left">Cuenta</th><th align="right">${a}</th><th align="right">${a-1}</th><th align="right">Variación</th></tr>${x.R.map(r=>`<tr><td>${e(r.c+' '+r.t)}</td><td align="right">${f(r.v)}</td><td align="right">${f(r.p)}</td><td align="right">${pct(r.v,r.p)}</td></tr>`).join('')}<tr style="font-weight:bold;background:#f3f6f9"><td>Total</td><td align="right">${f(x.v)}</td><td align="right">${f(x.p)}</td><td align="right">${pct(x.v,x.p)}</td></tr></table>`;
  const idx=[['1','Entidad reportante','n1'],['2','Bases de preparación','n2'],['3','Políticas contables significativas','n3'],...nn.map(x=>[String(x.n),x.t,'n'+x.n]),[String(i),'Juicios y estimaciones','nj'],[String(i+1),'Hechos ocurridos después del periodo','nh'],[String(i+2),'Aprobación de los estados financieros','na']];
  const H=(id,num,t)=>`<h2 id="${id}">Nota ${num}. ${e(t)}</h2>`;
  return`<html><head><meta charset="utf-8"><title>Notas a los estados financieros ${e(C.razon)} ${a}</title><style>body{font-family:Arial,sans-serif;font-size:11pt;color:#1a1a1a}h1{font-size:20pt}h2{font-size:13pt;color:#1f3a5f;margin-top:18pt}td,th{font-size:10pt}</style></head><body>
<h1>Notas a los estados financieros</h1><p><b>${e(C.razon)}</b><br>NIT ${e(C.nit)}-${e(C.dv||'')}<br>Al 31 de diciembre de ${a}, comparativo con el 31 de diciembre de ${a-1}<br>Cifras en pesos colombianos</p>
${D.cerrado?'':'<p><i>Versión preliminar: el año todavía no está cerrado en la contabilidad.</i></p>'}
<h2>Índice</h2><table cellpadding="3" style="font-size:10.5pt">${idx.map(r=>`<tr><td>Nota ${r[0]}</td><td><a href="#${r[2]}">${e(r[1])}</a></td></tr>`).join('')}</table>
<h2>Resumen</h2><table border="1" cellpadding="5" style="border-collapse:collapse;font-size:10pt"><tr style="background:#e8eef5"><th align="left"></th><th align="right">${a}</th><th align="right">${a-1}</th></tr>${[['Total activo',D.act],['Total pasivo',D.pas],['Patrimonio (incluye el resultado del ejercicio)',D.pat],['Ingresos',D.ing],['Resultado del ejercicio',D.res]].map(([t,x])=>`<tr><td>${t}</td><td align="right">${f(x.v)}</td><td align="right">${f(x.p)}</td></tr>`).join('')}</table>
${H('n1',1,'Entidad reportante')}${par(T.entidad)}
${H('n2',2,'Bases de preparación')}${par(T.bases)}
${H('n3',3,'Políticas contables significativas')}${(T.politicas||[]).map(p=>`<h3>${e(p.titulo)}</h3>${par(p.texto)}`).join('')}
${nn.map(x=>H('n'+x.n,x.n,x.t)+par((T.notas||{})[x.g])+tb(x)).join('\n')}
${H('nj',i,'Juicios y estimaciones')}${par(T.juicios)}
${H('nh',i+1,'Hechos ocurridos después del periodo')}${par(T.hechos_posteriores)}
${H('na',i+2,'Aprobación de los estados financieros')}${par(T.aprobacion)}
<p style="margin-top:30pt">_____________________________<br>Representante legal<br><br>_____________________________<br>Contador público · T.P. [COMPLETAR]</p>
<p style="font-size:8pt;color:#666">Preparado con Contablemente App. Los textos fueron redactados con apoyo de Claude y deben ser revisados por el contador antes de su aprobación.</p></body></html>`}
async function ntGenerar(){const m=$('#ntmsg'),b=$('#ntgo');if(!S||!S.cfg)return;b.disabled=true;
  try{m.textContent='Calculando los saldos al 31 de diciembre…';const D=await ntDatos();if(!D.G.length){m.textContent='No hay saldos para el año.';return}
    m.textContent=`Claude está redactando las notas (${D.G.length} rubros con saldo). Puede tardar un minuto…`;let T;
    try{T=await ntTextos(D)}catch(e){T={};m.textContent='No se pudieron redactar los textos ('+(e&&(e.code||e.message)||'error')+'); el documento sale con las tablas y espacios para completar.'}
    const html=ntHtml(D,T||{}),tit=`Notas a los estados financieros ${S.cfg.razon} ${S.anio}`;NTLAST={html,tit};
    let url='';try{const mcp=await claude.use('mcp');if(mcp){m.textContent='Guardando el documento en Drive…';let cli=driveId(FICHA.drive);
        if(!cli){const raiz=await driveCarpeta(mcp,'Empresas Contablemente');cli=await driveCarpeta(mcp,S.cfg.razon,raiz);FICHA.drive='https://drive.google.com/drive/folders/'+cli;saveFicha()}
        const sub=await driveCarpeta(mcp,'Estados financieros',cli);const r=await mcp.callTool('Google Drive','create_file',{title:tit,parentId:sub,contentMimeType:'text/html',textContent:html},{cache:false});const p=r.payload||{};if(/^https:\/\//.test(p.viewUrl||''))url=p.viewUrl}}catch(e){}
    $('#ntres').innerHTML=(url?`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Abrir el documento en Google Docs</a>`:'')+'<button class="sm" id="ntdoc">Descargar en Word</button>';
    m.textContent=(url?'Listo. El documento quedó en la carpeta del cliente › Estados financieros. Desde Google Docs se descarga en Word o PDF.':'Listo. No se pudo guardar en Drive; descárguelo en Word.')+' Revise los textos y complete lo marcado [COMPLETAR].'}
  catch(e){m.textContent='No se pudieron generar las notas ('+(e&&(e.message||e.code)||'error')+').'}finally{b.disabled=false}}
let NTLAST=null;
async function ntWord(){if(!NTLAST)return;const dl=await claude.use('downloads').catch(()=>null);const nom=NTLAST.tit.replace(/[\\/:*?"<>|]/g,'')+'.doc',blob=new Blob(['﻿'+NTLAST.html],{type:'application/msword'});
  try{if(dl)await dl.save({filename:nom,data:blob});else{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove()}}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ntgo,#ntdoc');if(!b)return;if(b.id==='ntgo')ntGenerar();else ntWord()});
/* recuadro en Estados financieros */
{const o=window.renderEeff;if(typeof o==='function')window.renderEeff=async function(...a){const r=await o.apply(this,a);try{const v=$('#v-eeff');if(v&&!$('#ntbox')){v.insertAdjacentHTML('beforeend',`<div class="box" id="ntbox" style="max-width:1100px;margin-top:18px"><h3 style="margin-top:0">Notas a los estados financieros</h3><p class="note">Cierre anual al 31 de diciembre de <b id="ntanio"></b> frente al año anterior. La app arma las notas por rubro con el detalle por cuenta, y Claude redacta la entidad, las bases de preparación, las políticas, los juicios y el texto de cada nota según el grupo NIIF de la Ficha. El documento queda en Google Docs, con índice, para revisarlo y descargarlo en Word o PDF.</p><div class="row"><button class="pri" id="ntgo">Generar notas</button></div><p class="note" id="ntmsg"></p><div class="row" id="ntres"></div></div>`)}const y=$('#ntanio');if(y)y.textContent=S.anio}catch(e){}return r}}

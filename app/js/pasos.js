/* Paso 3 Comprobantes (11-dic-2026): facturas codificadas del mes que ya están en el libro diario. */
let PASL={k:'',comps:null};
function pasLib(){const m=MESV,k=S.cfg.nit+'|'+S.anio+'|'+m;if(typeof LIB!=='undefined'&&LIB.ok&&LIB.k===k){PASL={k,comps:LIB.comps};return}if(PASL.k===k||typeof LDP!=='function')return;PASL={k,comps:null};
  (async()=>{let d=null;try{if(typeof db!=='undefined'&&db)d=await dget(LDP(S.cfg.nit,S.anio,m));else d=lsGet(LLS(S.cfg.nit,S.anio,m))}catch(e){}
    if(PASL.k!==k)return;try{PASL.comps=d&&d.comps?JSON.parse(d.comps):[]}catch(e){PASL.comps=[]}renderPasos();if(VIEW==='inicio'&&typeof renderPanel==='function')renderPanel()})()}
/* Opción C de formato (11-dic-2026): barra con los pasos del mes y su avance, y franja fija abajo con el resumen del mes.
   Pasos: 1 Informe DIAN, 2 Codificar, 3 Comprobantes, 4 Seguridad social y nómina, 5 Bancos, 6 Cartera, 7 Impuestos, 8 Cierre.
   Estados: hecho (verde), pendiente (rosa, con cantidad), sin datos o por revisar (azul). */
let PASB={k:'',ban:null};
function pasDocs(m){return(typeof XD!=='undefined'&&XD.docs?XD.docs:[]).filter(d=>+d.m===m)}
function pasEstados(){const m=MESV,ord=(FICHA.regimen||'simple')==='ordinario',D=pasDocs(m),L=[];
  const lis=S.dian&&S.dian.meses&&S.dian.meses[m];const nD=D.length||(lis&&lis.n)||0;
  L.push({n:'Informe DIAN',v:'conx',st:nD?'g':'r',t:nD?`${nD} documento${nD===1?'':'s'} del mes`:'Falta bajar el listado y los XML del mes'});
  const falta=D.filter(d=>{try{return ctas(d).falta}catch(e){return false}}).length;
  L.push({n:'Codificar',v:'xml',st:!D.length?'b':falta?'r':'g',t:!D.length?'Sin facturas del mes':falta?`${falta} factura${falta===1?'':'s'} sin codificar`:'Todas codificadas',k:falta});
  pasLib();{const cod=D.filter(d=>{try{return!ctas(d).falta}catch(e){return false}});let st='b',t='Sin facturas codificadas del mes',k=0;
    if(cod.length){if(PASL.comps===null){t='Revisando el libro…'}else{const ya=new Set(PASL.comps.filter(x=>x.k&&!x.anu).map(x=>String(x.k).slice(0,20)));k=cod.filter(d=>!ya.has(String(d.k).slice(0,20))).length;st=k?'r':'g';t=k?`${k} factura${k===1?'':'s'} codificada${k===1?'':'s'} sin comprobante`:`${cod.length} comprobante${cod.length===1?'':'s'} de facturas en el libro`}}
    L.push({n:'Comprobantes',v:'libro',st,t,k})}
  /* paso 4: la planilla del periodo (no la fecha de pago) y, si la planilla es de empleados, la nómina del mes en el libro (comprobante NM) */
  {const per=S.anio+'-'+mm(m);let PL=[];try{PL=ssRows().filter(r=>String(r.per||'')===per)}catch(e){}
    const emp=PL.some(r=>r.tipo==='E'||(r.det&&r.det.length>0))||(typeof NOM!=='undefined'&&NOM.k===S.cfg.nit+'|'+S.anio&&NOM.d.emps.length>0);
    const nm=PASL.comps?PASL.comps.find(x=>x.k==='NOM|'+per&&!x.anu):null;let st,t,k=0;
    if(!PL.length){st=nm?'r':'b';t='Falta cargar la planilla PILA del periodo '+per;k=nm?1:0}
    else if(emp&&!nm){st=PASL.comps===null?'b':'r';t=PASL.comps===null?'Revisando el libro…':`Planilla ${per} cargada; falta pasar la nómina al libro`;k=1}
    else{const P=typeof npPasos==='function'?npPasos(m):{};
      if(P===null){st='b';t='Revisando los pagos…'}
      else{const f=[];if(P.nom&&P.nom.v-P.nom.p>=1)f.push(`nómina ${fm(P.nom.v-P.nom.p)}`);if(P.pla&&P.pla.v-P.pla.p>=1)f.push(`planilla ${fm(P.pla.v-P.pla.p)}`);
        if(f.length){st='r';k=f.length;t='Falta registrar el pago de: '+f.join(' y ')}else{st='g';t=`Planilla ${per}, nómina${nm?` (${nm.t}-${nm.n})`:''} y pagos al día`}}}
    L.push({n:'Nómina y seguridad social',v:'nomina',st,t,k})}
  const B=PASB.k===S.cfg.nit+'|'+S.anio+'|'+m?PASB.ban:null;let bt='Revisando extractos…',bs='b';
  let bk=0;if(B){const mv=[];for(const[c,E]of Object.entries(B))for(const x of (E&&E.mov)||[])mv.push([c,x]);
    const enLib=(c,x)=>PASL.comps?PASL.comps.some(y=>y.k==='BAN|'+c+'|'+x.id&&!y.anu):true;
    const sinC=mv.filter(([c,x])=>!x.cx&&!x.cta).length,sinP=mv.filter(([c,x])=>!x.cx&&x.cta&&!enLib(c,x)).length;bk=sinC+sinP;
    bs=!mv.length?'b':bk?'r':'g';bt=!mv.length?'Sin extracto del mes':bk?[sinC?`${sinC} movimiento${sinC===1?'':'s'} sin conciliar`:'',sinP?`${sinP} codificado${sinP===1?'':'s'} sin pasar al libro`:''].filter(Boolean).join(' · '):'Extractos conciliados'}
  L.push({n:'Bancos',v:'banco',st:bs,t:bt,k:bk});
  L.push({n:'Tesorería',v:'cartera',st:'b',t:'Cobros y pagos: cuentas por cobrar y por pagar'});
  L.push({n:'Impuestos',v:ord?'resimp':'f2593',st:'b',t:ord?'Borradores del mes':'Anticipo SIMPLE del bimestre'});
  const cer=typeof mesCerrado==='function'&&mesCerrado(m);
  L.push({n:'Cierre',v:cer?'cerrar':'pend',st:cer?'g':'b',t:cer?'Mes cerrado':'Revisión antes del cierre'});
  return L}
function pasBan(){const m=MESV,k=S.cfg.nit+'|'+S.anio+'|'+m;if(PASB.k===k||typeof banLoad!=='function')return;PASB={k,ban:null};
  banLoad(m).then(b=>{if(PASB.k===k){PASB.ban=b||{};renderPasos();if(VIEW==='inicio'&&typeof renderPanel==='function')renderPanel()}}).catch(()=>{if(PASB.k===k){PASB.ban={};renderPasos()}})}
function renderPasos(){const nav=$('#nav');if(!nav||!S||!S.cfg||!S.cfg.nit)return;let bar=$('#pasos');
  if(!bar){bar=document.createElement('div');bar.id='pasos';bar.setAttribute('aria-label','Pasos del mes');const sn=$('#subnav');sn?sn.before(bar):nav.appendChild(bar)}
  pasBan();const L=pasEstados(),hechos=L.filter(x=>x.st==='g').length;
  bar.innerHTML=`<span class="pscap">${esc(MESL[MESV].replace(/^./,c=>c.toUpperCase()))} · ${hechos} de ${L.length}</span>`+L.map((x,i)=>`<a class="ps ${x.st}${VIEW===x.v?' on':''}" href="${lnk(x.v)}" title="${esc(x.t)}"><i>${x.st==='g'?'✓':i+1}</i>${esc(x.n)}${x.st==='r'&&x.k?`<b>${x.k}</b>`:''}</a>`).join('');
  renderResFijo()}
/* franja fija con el resumen del mes */
function renderResFijo(){let f=$('#resfijo');if(!f){f=document.createElement('div');f.id='resfijo';document.body.appendChild(f)}
  if(VIEW==='inicio'||!S||!S.cfg||!S.cfg.nit){f.hidden=true;return}f.hidden=false;
  const D=pasDocs(MESV),sg=d=>d.neg?-1:1,sum=(dir,k)=>D.filter(d=>d.dir===dir).reduce((a,d)=>a+sg(d)*(+d[k]||0),0);
  let riv=0;try{for(const d of D)if(d.dir==='v'&&typeof rcVals==='function')riv+=sg(d)*(rcVals(d).o.riv||0)}catch(e){}
  const falta=D.filter(d=>{try{return ctas(d).falta}catch(e){return false}}).length;
  const it=[['Por codificar',String(falta),falta?'r':''],['Ventas',fm(sum('v','sub')),''],['IVA generado',fm(sum('v','iva')),''],['Compras',fm(sum('c','sub')),''],['IVA descontable',fm(sum('c','iva')),''],['ReteIVA que le practicaron',fm(riv),'']];
  f.innerHTML=`<span class="rfm">${esc(MESL[MESV].replace(/^./,c=>c.toUpperCase()))} ${S.anio}</span>`+it.map(([a,b,c])=>`<span class="rfi${c?' r':''}"><small>${esc(a)}</small>${esc(b)}</span>`).join('')}
{const o=window.renderNav;if(typeof o==='function')window.renderNav=function(...a){const r=o.apply(this,a);try{renderPasos()}catch(e){}return r}}
{let t=null;const o=window.persist;if(typeof o==='function')window.persist=function(...a){const r=o.apply(this,a);clearTimeout(t);t=setTimeout(()=>{try{renderPasos()}catch(e){}},400);return r}}
setTimeout(()=>{try{renderPasos()}catch(e){}},0);
{const o=window.saveLibro;if(typeof o==='function')window.saveLibro=async function(...a){const r=await o.apply(this,a);try{PASL={k:'',comps:null};renderPasos()}catch(e){}return r}}
/* Tarea 150: al cambiar el mes o el año del encabezado se recalculan los pasos (barra y menú lateral). */
document.addEventListener('change',e=>{const t=e.target;if(!t||(t.id!=='mes'&&t.id!=='anio'))return;
  const r=()=>{try{PASL={k:'',comps:null};if(typeof PASP!=='undefined')PASP={k:'',r:null,run:false};renderPasos();if(typeof lateralPasos==='function')lateralPasos()}catch(x){}};
  setTimeout(r,0);setTimeout(()=>{try{renderPasos();if(typeof lateralPasos==='function')lateralPasos()}catch(x){}},1500)});

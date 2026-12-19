/* Contablemente App · Tarea 188: módulos "Cartera y cobros" y "Comisiones" (de la firma, no de cada empresa cliente).
   Datos en colecciones NUEVAS de la base en línea:
     cartera_clientes/{id}   {id, nombre, nit}
     cartera_facturas/{id}   {id, cliente, numero, fecha, vence, subtotal, iva, total, nota}
     cartera_pagos/{id}      {id, fecha, valor, medio, cliente, factura, aparte, nota}
     comision_config/general {pct, socio, asistente, clienteImp}
     comision_liquidaciones/{AAAA-MM} {periodo, estado, ded:{psocio, pasist, ivacli, simplecli}, foto, log}
   Sin base en línea (vista local) se guardan en el navegador con claves cartera_* y comision_*. Empiezan vacíos: no trae datos de ejemplo.
   Solo valores: no se guardan archivos adjuntos. No toca ninguna colección ni clave existente. */
(function(){const st=document.createElement('style');st.textContent=`
.ccw{max-width:1240px}
.ccw .cck{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin:12px 0 16px}
.ccw .cck div{background:var(--surf,#fff);border:1px solid var(--line,#D1D1D6);border-radius:16px;padding:14px 16px}
.ccw .cck span{display:block;font-size:13px;color:var(--mut,#6C6C70)}.ccw .cck b{display:block;font-size:24px;font-weight:700;color:var(--ink,#000)}.ccw .cck small{font-size:12px;color:var(--mut,#6C6C70)}
.ccw .cct{background:var(--surf,#fff);border:1px solid var(--line,#D1D1D6);border-radius:16px;overflow:auto;margin:8px 0 16px}
.ccw table{width:100%;border-collapse:collapse;font-size:14px}.ccw th{font-size:12.5px;font-weight:600;color:var(--mut,#6C6C70);text-align:left;padding:9px 12px;border-bottom:1px solid var(--line,#D1D1D6)}
.ccw td{padding:9px 12px;border-bottom:1px solid #E5E5EA;vertical-align:middle}.ccw tr:last-child td{border-bottom:0}.ccw .n{text-align:right;white-space:nowrap}
.ccw tr.tot td{font-weight:700;background:#F2F2F7}
.ccw .ccf{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;background:var(--surf,#fff);border:1px solid var(--line,#D1D1D6);border-radius:16px;padding:14px 16px;margin:8px 0 16px}
.ccw .ccf label{display:flex;flex-direction:column;font-size:13px;color:var(--mut,#6C6C70);gap:4px}
.ccw .tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;background:#E5E5EA;color:#1C1C1E}
.ccw .tag.ap{background:#FFF4EC;color:#8A3A00}.ccw .tag.ok{background:#E8F5EC;color:#006B27}.ccw .tag.wa{background:#FFF4EC;color:#8A3A00}.ccw .tag.bl{background:#EAF1FE;color:#0C4FC4}
.ccw .ccmsg{min-height:20px;color:var(--mut,#6C6C70);font-size:14px}
#pbeqav{background:#FFF4EC;border:1px solid var(--warn,#C55300);color:#8A3A00;border-radius:12px;padding:12px 16px;margin:8px 0 16px;font-weight:600;max-width:900px}`;document.head.appendChild(st)})();
const CCMEDIOS=['Iris Bank','Davivienda','Caja por Nequi','Sin identificar'];
const CCCOL={cli:'cartera_clientes',fac:'cartera_facturas',pag:'cartera_pagos',cfg:'comision_config',liq:'comision_liquidaciones'};
const CC={ok:false,cli:[],fac:[],pag:[],cfg:{pct:70,socio:'Socio comercial',asistente:'Asistente',clienteImp:''},liq:{},corte:'2026-11-30',per:'2026-11',edFac:null,edPag:null};
const ccHayDb=()=>typeof db!=='undefined'&&!!db;
const ccId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ccLs=c=>c;
async function ccLeer(c){if(ccHayDb()){try{const q=await db.collection(c).get();return((q&&(q.docs||q))||[]).map(d=>typeof d.data==='function'?d.data():d).filter(Boolean)}catch(e){return[]}}
  try{return JSON.parse(localStorage.getItem(ccLs(c))||'[]')}catch(e){return[]}}
async function ccGuardar(c,id,v){if(ccHayDb()){await db.doc(c+'/'+id).set(v);return}
  const L=await ccLeer(c),i=L.findIndex(x=>(x.id||x.periodo||'general')===id);if(i>=0)L[i]=v;else L.push(v);localStorage.setItem(ccLs(c),JSON.stringify(L))}
async function ccCargar(f){if(CC.ok&&!f)return;const[a,b,c,d,e]=await Promise.all([ccLeer(CCCOL.cli),ccLeer(CCCOL.fac),ccLeer(CCCOL.pag),ccLeer(CCCOL.cfg),ccLeer(CCCOL.liq)]);
  CC.cli=a;CC.fac=b;CC.pag=c;const g=d.find(x=>x.id==='general');if(g)CC.cfg=Object.assign(CC.cfg,g);CC.liq={};for(const x of e)if(x.periodo)CC.liq[x.periodo]=x;CC.ok=true}
const ccCli=id=>CC.cli.find(c=>c.id===id);const ccNom=id=>{const c=ccCli(id);return c?c.nombre:'Sin cliente'};
const ccFac=id=>CC.fac.find(f=>f.id===id);
const ccFecha=s=>{if(!s)return'';const[a,m,d]=String(s).split('-');return d?`${d}/${m}/${a}`:s};
const ccDias=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const ccEsSas=p=>!p.aparte;
/* saldo de una factura a una fecha: total menos pagos de la SAS aplicados hasta esa fecha */
function ccSaldo(f,hasta){const pg=CC.pag.filter(p=>p.factura===f.id&&ccEsSas(p)&&(!hasta||p.fecha<=hasta)).reduce((s,p)=>s+(+p.valor||0),0);return(+f.total||0)-pg}
function ccTramo(d){return d<=0?'Por vencer':d<=30?'1 a 30 días':d<=60?'31 a 60 días':d<=90?'61 a 90 días':'Más de 90 días'}
const CCTR=['Por vencer','1 a 30 días','31 a 60 días','61 a 90 días','Más de 90 días'];
function ccOpts(L,v,vacio){return(vacio?`<option value="">${esc(vacio)}</option>`:'')+L.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(v||'')?' selected':''}>${esc(t)}</option>`).join('')}
async function ccDescargar(nom,txt,tipo){const blob=new Blob([txt],{type:tipo});const dl=await claude.use('downloads').catch(()=>null);if(dl){try{await dl.save({filename:nom,data:blob});return}catch(x){}}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
const ccNum=v=>{const n=parseFloat(String(v||'').replace(/\./g,'').replace(',','.'));return isNaN(n)?0:Math.round(n)};
/* ---------- vistas ---------- */
const CCV={carfac:'Facturas y saldos',carpag:'Pagos recibidos',carsin:'Sin identificar',comliq:'Liquidación del socio'};
function ccSec(v){let s=document.getElementById('v-'+v);if(s)return s;const ref=document.getElementById('v-inicio');s=document.createElement('section');s.className='view band';s.id='v-'+v;ref.parentElement.appendChild(s);return s}
function ccVacio(t){return `<p class="pbvac">${esc(t)}</p>`}
function ccPintar(){if(typeof VIEW==='undefined'||!CCV[VIEW])return;const s=ccSec(VIEW);if(!CC.ok){s.innerHTML=`<h2>${esc(CCV[VIEW])}</h2><p class="note">Cargando…</p>`;ccCargar().then(ccPintar);return}
  ({carfac:ccFacturas,carpag:ccPagos,carsin:ccSin,comliq:ccLiq})[VIEW](s)}
function ccCab(t,nota){return `<h2>${esc(t)}</h2><p class="note">${nota}</p><p class="ccmsg" role="status"></p>`}
function ccFacturas(s){const corte=CC.corte,F=CC.fac.filter(f=>f.fecha<=corte).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const tr={};CCTR.forEach(t=>tr[t]=0);let tot=0;const porCli={};
  const filas=F.map(f=>{const sal=ccSaldo(f,corte),d=ccDias(f.vence||f.fecha,corte),t=ccTramo(d);if(sal>0){tr[t]+=sal;tot+=sal;porCli[f.cliente]=(porCli[f.cliente]||0)+sal}
    return `<tr><td>${esc(ccNom(f.cliente))}</td><td>${esc(f.numero)}</td><td>${ccFecha(f.fecha)}</td><td>${ccFecha(f.vence)}</td><td class="n">${fm(f.subtotal)}</td><td class="n">${fm(f.iva)}</td><td class="n">${fm(f.total)}</td><td class="n"><b>${fm(sal)}</b></td><td>${sal>0?`<span class="tag${d>30?' wa':''}">${esc(t)}${d>0?` · ${d} d`:''}</span>`:'<span class="tag ok">Pagada</span>'}</td><td><button type="button" class="sm" data-cc="1" data-keep="1" data-ccedf="${esc(f.id)}">Editar</button></td></tr>`}).join('');
  const k=(a,b,c)=>`<div><span>${esc(a)}</span><b>${fm(b)}</b><small>${esc(c)}</small></div>`;
  const ed=CC.edFac?ccFac(CC.edFac)||{}:{};
  s.innerHTML=`<div class="ccw">${ccCab('Cartera: facturas y saldos','Facturas de honorarios de la firma por cliente. El saldo y la antigüedad se calculan al corte, contando solo los pagos de la SAS (los marcados "cobro aparte" no entran).')}
   <div class="ccf"><label>Corte<input type="date" id="cccorte" value="${esc(corte)}"></label><span class="legend">Por defecto 30/11/2026.</span></div>
   <div class="cck">${k('Saldo total al corte',tot,'facturas con saldo')}${CCTR.map(t=>k(t,tr[t],'')).join('')}</div>
   <h3>Saldo por cliente</h3>${Object.keys(porCli).length?`<div class="cct"><table><tr><th>Cliente</th><th class="n">Saldo al corte</th></tr>${Object.entries(porCli).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<tr><td>${esc(ccNom(c))}</td><td class="n">${fm(v)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="n">${fm(tot)}</td></tr></table></div>`:ccVacio('No hay saldos pendientes al corte.')}
   <h3>Facturas</h3>${F.length?`<div class="cct"><table><tr><th>Cliente</th><th>Número</th><th>Fecha</th><th>Vence</th><th class="n">Sin IVA</th><th class="n">IVA</th><th class="n">Total</th><th class="n">Saldo</th><th>Antigüedad</th><th></th></tr>${filas}</table></div>`:ccVacio('Aún no hay facturas de honorarios hasta el corte.')}
   <h3>${CC.edFac?'Editar factura':'Nueva factura'}</h3>
   <div class="ccf"><label>Cliente<select id="ccfcli">${ccOpts(CC.cli.map(c=>[c.id,c.nombre]),ed.cliente,'Elija el cliente')}</select></label><label>O cliente nuevo<input id="ccfclin" placeholder="Nombre del cliente"></label>
    <label>Número<input id="ccfnum" value="${esc(ed.numero||'')}" placeholder="FE-120" style="max-width:120px"></label><label>Fecha<input type="date" id="ccffec" value="${esc(ed.fecha||'')}"></label><label>Vence<input type="date" id="ccfven" value="${esc(ed.vence||'')}"></label>
    <label>Valor sin IVA<input id="ccfsub" inputmode="numeric" value="${ed.subtotal||''}" style="max-width:140px"></label><label>IVA<input id="ccfiva" inputmode="numeric" value="${ed.iva??''}" placeholder="19 % si lo deja vacío" style="max-width:160px"></label>
    <button type="button" class="pri" id="ccfok" data-cc="1" data-keep="1">${CC.edFac?'Guardar cambios':'Agregar factura'}</button>${CC.edFac?'<button type="button" id="ccfcan" data-cc="1" data-keep="1">Cancelar</button>':''}</div></div>`}
function ccFilaPago(p,acc){const f=p.factura?ccFac(p.factura):null;
  return `<tr><td>${ccFecha(p.fecha)}</td><td class="n">${fm(p.valor)}</td><td>${esc(p.medio)}</td><td>${p.cliente?esc(ccNom(p.cliente)):'<span class="tag wa">Sin identificar</span>'}</td><td>${f?esc(f.numero):''}</td><td>${p.aparte?'<span class="tag bl">Cobro aparte</span>':''}</td><td>${esc(p.nota||'')}</td><td>${acc}</td></tr>`}
function ccPagos(s){const L=[...CC.pag].sort((a,b)=>b.fecha.localeCompare(a.fecha)),ed=CC.edPag?CC.pag.find(p=>p.id===CC.edPag)||{}:{};
  const facs=CC.fac.map(f=>[f.id,`${f.numero} · ${ccNom(f.cliente)} · saldo ${fm(ccSaldo(f))}`]);
  s.innerHTML=`<div class="ccw">${ccCab('Cartera: pagos recibidos','Cada pago lleva su medio (lista cerrada). Si no sabe de quién es, déjelo sin cliente: queda en la bandeja "Sin identificar". "Cobro aparte" marca lo que cobra el socio por su cuenta: no entra en la cartera de la SAS.')}
   <h3>${CC.edPag?'Editar pago':'Registrar pago'}</h3>
   <div class="ccf"><label>Fecha<input type="date" id="ccpfec" value="${esc(ed.fecha||'')}"></label><label>Valor<input id="ccpval" inputmode="numeric" value="${ed.valor||''}" style="max-width:140px"></label>
    <label>Medio<select id="ccpmed">${ccOpts(CCMEDIOS.map(m=>[m,m]),ed.medio||'',)}</select></label><label>Cliente<select id="ccpcli">${ccOpts(CC.cli.map(c=>[c.id,c.nombre]),ed.cliente,'Sin identificar')}</select></label>
    <label>Factura<select id="ccpfac">${ccOpts(facs,ed.factura,'Sin factura')}</select></label><label style="flex-direction:row;align-items:center;gap:6px;color:var(--ink,#000)"><input type="checkbox" id="ccpap"${ed.aparte?' checked':''}> Cobro aparte del socio</label>
    <label>Nota<input id="ccpnot" value="${esc(ed.nota||'')}" style="min-width:200px"></label><button type="button" class="pri" id="ccpok" data-cc="1" data-keep="1">${CC.edPag?'Guardar cambios':'Registrar pago'}</button>${CC.edPag?'<button type="button" id="ccpcan" data-cc="1" data-keep="1">Cancelar</button>':''}</div>
   <h3>Pagos</h3>${L.length?`<div class="cct"><table><tr><th>Fecha</th><th class="n">Valor</th><th>Medio</th><th>Cliente</th><th>Factura</th><th></th><th>Nota</th><th></th></tr>${L.map(p=>ccFilaPago(p,`<button type="button" class="sm" data-cc="1" data-keep="1" data-ccedp="${esc(p.id)}">Editar</button>`)).join('')}</table></div>`:ccVacio('Aún no hay pagos registrados.')}</div>`}
function ccSin(s){const L=CC.pag.filter(p=>!p.cliente&&!p.aparte).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  s.innerHTML=`<div class="ccw">${ccCab('Cartera: bandeja "Sin identificar"','Pagos que aún no tienen cliente. Asigne el cliente y, si aplica, la factura; desde ese momento cuentan en la cartera y en la base de la comisión.')}
   ${L.length?`<div class="cct"><table><tr><th>Fecha</th><th class="n">Valor</th><th>Medio</th><th>Cliente</th><th>Factura</th><th></th><th>Nota</th><th>Asignar</th></tr>${L.map(p=>ccFilaPago(p,`<select id="ccsc-${esc(p.id)}" aria-label="Cliente">${ccOpts(CC.cli.map(c=>[c.id,c.nombre]),'','Cliente')}</select> <select id="ccsf-${esc(p.id)}" aria-label="Factura">${ccOpts(CC.fac.map(f=>[f.id,f.numero+' · '+ccNom(f.cliente)]),'','Factura (opcional)')}</select> <button type="button" class="pri sm" data-cc="1" data-keep="1" data-ccasig="${esc(p.id)}">Asignar</button>`)).join('')}<tr class="tot"><td>Total</td><td class="n">${fm(L.reduce((a,p)=>a+(+p.valor||0),0))}</td><td colspan="6"></td></tr></table></div>`:ccVacio('No hay pagos sin identificar.')}</div>`}
/* ---------- comisión ---------- */
function ccCalc(per){const P=CC.pag.filter(p=>String(p.fecha).slice(0,7)===per);const pct=(+CC.cfg.pct||0)/100;
  const base=(sinNequi)=>{let bruto=0,sinIva=0;const det=[];for(const p of P){if(p.aparte||!p.cliente||!p.factura)continue;if(sinNequi&&p.medio==='Caja por Nequi')continue;const f=ccFac(p.factura);if(!f)continue;
      const r=(+f.total||0)?(+f.subtotal||0)/(+f.total):1,v=Math.round((+p.valor||0)*r);bruto+=+p.valor||0;sinIva+=v;det.push([p,f,v])}return{bruto,sinIva,com:Math.round(sinIva*pct),det}};
  return{P,con:base(false),sin:base(true),aparte:P.filter(p=>p.aparte),pend:P.filter(p=>!p.aparte&&(!p.cliente||!p.factura))}}
function ccLiq(s){const per=CC.per,L=CC.liq[per]||{periodo:per,estado:'borrador',ded:{psocio:0,pasist:0,ivacli:0,simplecli:0},log:[]};const fijo=L.estado!=='borrador';
  const C=fijo&&L.foto?L.foto:ccCalc(per),ded=L.ded||{},td=(+ded.psocio||0)+(+ded.pasist||0)+(+ded.ivacli||0)+(+ded.simplecli||0);
  const netoCon=C.con.com-td,netoSin=C.sin.com-td,own=!!(ME&&ME.owner);
  const tag={borrador:'<span class="tag">Borrador</span>',aprobada:'<span class="tag wa">Aprobada</span>',pagada:'<span class="tag ok">Pagada</span>'}[L.estado]||'';
  const inp=(id,v)=>`<input id="${id}" inputmode="numeric" value="${+v||0}" style="max-width:150px"${fijo?' disabled':''}>`;
  const meses=[];for(let y=2026;y>=2025;y--)for(let m=12;m>=1;m--)meses.push([`${y}-${String(m).padStart(2,'0')}`,`${typeof MESL!=="undefined"?MESL[m]:m} de ${y}`]);
  const row=(t,a,b,bold)=>`<tr${bold?' class="tot"':''}><td>${esc(t)}</td><td class="n">${a}</td><td class="n">${b}</td></tr>`;
  s.innerHTML=`<div class="ccw">${ccCab('Comisiones: liquidación del socio comercial','El socio recibe el '+esc(String(CC.cfg.pct))+' % del valor sin IVA de lo efectivamente recaudado por la SAS en el mes (pagos con cliente y factura; sin cobros aparte). De su parte se restan sus parafiscales, los de la asistente y el IVA y el SIMPLE del cliente indicado. Mientras no se defina si Nequi cuenta como recaudo de la SAS, se muestran los dos totales.')}
   <div class="ccf"><label>Periodo<select id="cclper">${ccOpts(meses,per)}</select></label><span>Estado: ${tag}</span>${fijo?'<span class="legend">Los valores quedaron fijos al aprobar.</span>':''}</div>
   <div class="cct"><table><tr><th>Concepto</th><th class="n">Con Nequi</th><th class="n">Sin Nequi</th></tr>
    ${row('Recaudo bruto de la SAS (con IVA)',fm(C.con.bruto),fm(C.sin.bruto))}${row('Recaudo sin IVA (base)',fm(C.con.sinIva),fm(C.sin.sinIva))}
    ${row(`Comisión ${CC.cfg.pct} %`,fm(C.con.com),fm(C.sin.com),1)}
    ${row('− Parafiscales del socio',fm(ded.psocio||0),fm(ded.psocio||0))}${row('− Parafiscales de la asistente',fm(ded.pasist||0),fm(ded.pasist||0))}
    ${row('− IVA del cliente indicado',fm(ded.ivacli||0),fm(ded.ivacli||0))}${row('− SIMPLE del cliente indicado',fm(ded.simplecli||0),fm(ded.simplecli||0))}
    ${row('Neto a pagar al socio',fm(netoCon),fm(netoSin),1)}</table></div>
   <h3>Descuentos del periodo</h3>
   <div class="ccf"><label>Parafiscales del socio${inp('ccdps',ded.psocio)}</label><label>Parafiscales de la asistente${inp('ccdpa',ded.pasist)}</label>
    <label>Cliente indicado<select id="ccdcli"${fijo?' disabled':''}>${ccOpts(CC.cli.map(c=>[c.id,c.nombre]),L.clienteImp||CC.cfg.clienteImp,'Elija el cliente')}</select></label>
    <label>IVA del cliente${inp('ccdiva',ded.ivacli)}</label><label>SIMPLE del cliente${inp('ccdsim',ded.simplecli)}</label>
    ${fijo?'':'<button type="button" id="ccdok" data-cc="1" data-keep="1">Guardar borrador</button>'}</div>
   <div class="row">${L.estado==='borrador'?(own?'<button type="button" class="pri" id="cclapr" data-cc="1" data-keep="1">Aprobar liquidación</button>':'<span class="legend">Solo el propietario puede aprobar.</span>'):''}
    ${L.estado==='aprobada'?(own?'<button type="button" class="pri" id="cclpag" data-cc="1" data-keep="1">Marcar como pagada</button><button type="button" id="cclreab" data-cc="1" data-keep="1">Volver a borrador</button>':'<span class="legend">Aprobada. Solo el propietario la marca como pagada.</span>'):''}
    <button type="button" id="cccsv" data-cc="1" data-keep="1">Exportar CSV</button><button type="button" id="ccjson" data-cc="1" data-keep="1">Exportar JSON</button></div>
   <h3>Pagos que forman la base</h3>${C.con.det.length?`<div class="cct"><table><tr><th>Fecha</th><th>Cliente</th><th>Factura</th><th>Medio</th><th class="n">Recibido</th><th class="n">Sin IVA</th></tr>${C.con.det.map(([p,f,v])=>`<tr><td>${ccFecha(p.fecha)}</td><td>${esc(ccNom(p.cliente))}</td><td>${esc(f.numero)}</td><td>${esc(p.medio)}</td><td class="n">${fm(p.valor)}</td><td class="n">${fm(v)}</td></tr>`).join('')}</table></div>`:ccVacio('No hay pagos de la SAS con cliente y factura en este periodo.')}
   ${C.aparte.length?`<h3>Cobros aparte del socio (no entran)</h3><div class="cct"><table><tr><th>Fecha</th><th>Cliente</th><th>Medio</th><th class="n">Valor</th><th>Nota</th></tr>${C.aparte.map(p=>`<tr><td>${ccFecha(p.fecha)}</td><td>${esc(ccNom(p.cliente))}</td><td>${esc(p.medio)}</td><td class="n">${fm(p.valor)}</td><td>${esc(p.nota||'')}</td></tr>`).join('')}</table></div>`:''}
   ${C.pend.length?`<h3>Pagos sin cliente o sin factura (no entran hasta asignarlos)</h3><div class="cct"><table><tr><th>Fecha</th><th>Cliente</th><th>Medio</th><th class="n">Valor</th></tr>${C.pend.map(p=>`<tr><td>${ccFecha(p.fecha)}</td><td>${p.cliente?esc(ccNom(p.cliente)):'Sin identificar'}</td><td>${esc(p.medio)}</td><td class="n">${fm(p.valor)}</td></tr>`).join('')}</table></div>`:''}
   ${(L.log||[]).length?`<h3>Historial</h3><ul class="note">${L.log.map(x=>`<li>${esc(new Date(x.at).toLocaleString('es-CO'))} · ${esc(x.acc)}${x.por?' · '+esc(x.por):''}</li>`).join('')}</ul>`:''}</div>`}
async function ccLiqGuardar(cambios,acc){const per=CC.per,L=Object.assign({periodo:per,estado:'borrador',ded:{},log:[]},CC.liq[per]||{},cambios);
  if(acc){let por='';try{por=typeof lkNom==='function'?await lkNom():''}catch(e){}L.log=(L.log||[]).concat({acc,at:Date.now(),por})}
  await ccGuardar(CCCOL.liq,per,L);CC.liq[per]=L}
function ccExport(tipo){const per=CC.per,C=(CC.liq[per]&&CC.liq[per].foto)||ccCalc(per),L=CC.liq[per]||{periodo:per,estado:'borrador',ded:{}};
  if(tipo==='json'){const o={tipo:'comision',periodo:per,estado:L.estado,porcentaje:CC.cfg.pct,descuentos:L.ded,totales:{conNequi:{bruto:C.con.bruto,sinIva:C.con.sinIva,comision:C.con.com},sinNequi:{bruto:C.sin.bruto,sinIva:C.sin.sinIva,comision:C.sin.com}},
      pagos:C.P.map(p=>Object.assign({},p,{clienteNombre:p.cliente?ccNom(p.cliente):'',facturaNumero:p.factura&&ccFac(p.factura)?ccFac(p.factura).numero:''})),historial:L.log||[]};
    return ccDescargar(`comision-${per}.json`,JSON.stringify(o,null,2),'application/json')}
  const q=v=>{v=String(v??'');return/[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const rows=[['Periodo',per],['Estado',L.estado],['Porcentaje',CC.cfg.pct],[],['Concepto','Con Nequi','Sin Nequi'],['Recaudo bruto',C.con.bruto,C.sin.bruto],['Recaudo sin IVA',C.con.sinIva,C.sin.sinIva],['Comisión',C.con.com,C.sin.com],
    ['Parafiscales socio',L.ded.psocio||0,L.ded.psocio||0],['Parafiscales asistente',L.ded.pasist||0,L.ded.pasist||0],['IVA cliente indicado',L.ded.ivacli||0,L.ded.ivacli||0],['SIMPLE cliente indicado',L.ded.simplecli||0,L.ded.simplecli||0],[],
    ['Fecha','Valor','Medio','Cliente','Factura','Cobro aparte','Nota'],...C.P.map(p=>[p.fecha,p.valor,p.medio,p.cliente?ccNom(p.cliente):'Sin identificar',p.factura&&ccFac(p.factura)?ccFac(p.factura).numero:'',p.aparte?'Sí':'No',p.nota||''])];
  return ccDescargar(`comision-${per}.csv`,'﻿'+rows.map(r=>r.map(q).join(';')).join('\n'),'text/csv')}
/* ---------- acciones ---------- */
const ccMsg=t=>{const m=document.querySelector('section.view.on .ccmsg')||document.querySelector('.ccmsg');if(m)m.textContent=t};
const ccV=id=>(document.getElementById(id)||{}).value||'';
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-cc]');if(!b)return;
  try{
  if(b.dataset.ccedf){CC.edFac=b.dataset.ccedf;ccPintar();return}if(b.id==='ccfcan'){CC.edFac=null;ccPintar();return}
  if(b.dataset.ccedp){CC.edPag=b.dataset.ccedp;ccPintar();return}if(b.id==='ccpcan'){CC.edPag=null;ccPintar();return}
  if(b.id==='ccfok'){let cli=ccV('ccfcli');const nuevo=ccV('ccfclin').trim();if(nuevo){const c={id:ccId('cli'),nombre:nuevo,nit:''};await ccGuardar(CCCOL.cli,c.id,c);CC.cli.push(c);cli=c.id}
    const sub=ccNum(ccV('ccfsub')),ivs=ccV('ccfiva').trim(),iva=ivs===''?Math.round(sub*0.19):ccNum(ivs);
    if(!cli||!ccV('ccfnum')||!ccV('ccffec')||!sub){ccMsg('Complete cliente, número, fecha y valor sin IVA.');return}
    const f=Object.assign(CC.edFac?ccFac(CC.edFac)||{}:{id:ccId('fac')},{cliente:cli,numero:ccV('ccfnum').trim(),fecha:ccV('ccffec'),vence:ccV('ccfven')||ccV('ccffec'),subtotal:sub,iva,total:sub+iva});
    await ccGuardar(CCCOL.fac,f.id,f);if(!CC.edFac)CC.fac.push(f);CC.edFac=null;ccPintar();ccMsg('Factura guardada.');return}
  if(b.id==='ccpok'){const val=ccNum(ccV('ccpval'));if(!ccV('ccpfec')||!val){ccMsg('Complete fecha y valor.');return}
    const med=ccV('ccpmed');if(!CCMEDIOS.includes(med)){ccMsg('Elija un medio de la lista.');return}
    const p=Object.assign(CC.edPag?CC.pag.find(x=>x.id===CC.edPag)||{}:{id:ccId('pag')},{fecha:ccV('ccpfec'),valor:val,medio:med,cliente:ccV('ccpcli'),factura:ccV('ccpfac'),aparte:!!(document.getElementById('ccpap')||{}).checked,nota:ccV('ccpnot').trim()});
    await ccGuardar(CCCOL.pag,p.id,p);if(!CC.edPag)CC.pag.push(p);CC.edPag=null;ccPintar();ccMsg(p.cliente?'Pago registrado.':'Pago registrado en la bandeja "Sin identificar".');return}
  if(b.dataset.ccasig){const p=CC.pag.find(x=>x.id===b.dataset.ccasig),cl=ccV('ccsc-'+p.id);if(!cl){ccMsg('Elija el cliente.');return}
    const n=Object.assign({},p,{cliente:cl,factura:ccV('ccsf-'+p.id)});await ccGuardar(CCCOL.pag,n.id,n);Object.assign(p,n);ccPintar();ccMsg('Pago asignado a '+ccNom(cl)+'.');return}
  if(b.id==='ccdok'){await ccLiqGuardar({ded:{psocio:ccNum(ccV('ccdps')),pasist:ccNum(ccV('ccdpa')),ivacli:ccNum(ccV('ccdiva')),simplecli:ccNum(ccV('ccdsim'))},clienteImp:ccV('ccdcli')},'Borrador guardado');ccPintar();ccMsg('Borrador guardado.');return}
  if(b.id==='cclapr'){if(!ME.owner){ccMsg('Solo el propietario puede aprobar.');return}
    const ded={psocio:ccNum(ccV('ccdps')),pasist:ccNum(ccV('ccdpa')),ivacli:ccNum(ccV('ccdiva')),simplecli:ccNum(ccV('ccdsim'))};
    if(!(await ask(`¿Aprobar la liquidación de ${CC.per}? Los valores quedan fijos.`)))return;
    await ccLiqGuardar({estado:'aprobada',ded,clienteImp:ccV('ccdcli'),foto:ccCalc(CC.per)},'Aprobada');ccPintar();ccMsg('Liquidación aprobada.');return}
  if(b.id==='cclpag'){if(!ME.owner)return;if(!(await ask('¿Marcar la liquidación como pagada?')))return;await ccLiqGuardar({estado:'pagada'},'Pagada');ccPintar();ccMsg('Liquidación marcada como pagada.');return}
  if(b.id==='cclreab'){if(!ME.owner)return;if(!(await ask('¿Volver la liquidación a borrador? Se recalcula con los pagos actuales.')))return;await ccLiqGuardar({estado:'borrador',foto:null},'Vuelta a borrador');ccPintar();return}
  if(b.id==='cccsv')return ccExport('csv');if(b.id==='ccjson')return ccExport('json');
  }catch(x){ccMsg('No se pudo guardar: '+(x&&x.message||x))}});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;if(t.id==='cccorte'&&t.value){CC.corte=t.value;ccPintar()}if(t.id==='cclper'){CC.per=t.value;ccPintar()}});
/* ---------- módulos, vistas y menú ---------- */
(function(){if(typeof MODS==='undefined')return;
  MODS.push({id:'cartcob',n:'Cartera y cobros',d:'Facturas de honorarios por cliente, saldos, antigüedad, pagos recibidos y bandeja sin identificar',it:[['carfac','Facturas y saldos'],['carpag','Pagos recibidos'],['carsin','Sin identificar']]},
    {id:'comis',n:'Comisiones',d:'Liquidación mensual de la comisión del socio comercial',it:[['comliq','Liquidación del socio']]});
  if(typeof MICO!=='undefined'){MICO.cartcob='cash';MICO.comis='percentage'}
  if(typeof VICO!=='undefined'){VICO.carfac='file-invoice';VICO.carpag='cash';VICO.carsin='list-check';VICO.comliq='percentage'}
  if(typeof PBCORTO!=='undefined'){PBCORTO.carfac='Facturas y saldos';PBCORTO.carpag='Pagos';PBCORTO.carsin='Sin identificar';PBCORTO.comliq='Liquidación'}
  if(typeof VIEWS!=='undefined')for(const v of Object.keys(CCV)){if(!VIEWS.includes(v))VIEWS.push(v);ccSec(v)}
  if(typeof ROK!=='undefined'&&!ROK.includes('cc'))ROK.push('cc');
  /* si la app abrió con la dirección de una de estas vistas, la primera ruta la mandó al panel (aún no existían): se vuelve a ella */
  const h0=typeof H0==='string'?H0:'',m=h0.match(/-([a-z]+)$/);if(m&&CCV[m[1]])setTimeout(()=>{location.hash=h0},0)})();
window.addEventListener('hashchange',()=>setTimeout(()=>{if(CCV[VIEW])ccPintar()},40));
setTimeout(()=>{const o=window.render;if(typeof o==='function')window.render=function(...a){const r=o.apply(this,a);try{if(CCV[VIEW])ccPintar()}catch(x){}return r}},0);
/* aviso en Equipo y accesos */
setInterval(()=>{try{if(VIEW!=='equipo')return;const v=document.getElementById('v-equipo');if(!v||document.getElementById('pbeqav'))return;const h=v.querySelector('h2');
  if(h)h.insertAdjacentHTML('afterend','<p id="pbeqav" role="note">Los permisos por usuario son solo visuales; no compartas esta app con quien no deba ver todas las empresas.</p>')}catch(x){}},800);

/* Tarea 30a: cuentas por cobrar y por pagar. Buscar facturas por tercero o número y cambiar su contrapartida (la cuenta del total).
   Propuesta según la forma de pago del XML: crédito 130505 (emitidas) o 220505 (recibidas); contado o sin dato 110505 Caja general.
   Si la empresa usa auxiliares de esas cuentas (por ejemplo 11050501) se propone el auxiliar. Cualquier cuenta del plan se puede poner a mano,
   por factura (PUC.doc[k].t) o por tercero (PUC.ter[tercero].t). Los comprobantes ya pasados al libro se actualizan; los meses cerrados no se tocan. */
const CXD={caja:'110505',c:'220505',v:'130505'};
let CXF={dir:'c',mes:-1,q:'',sel:new Set()};
function cxAux(c){let best='';for(const k of pucMap().keys())if(k.length>c.length&&k.startsWith(c)&&(!best||k<best))best=k;return best||c}
/* propuesta por forma de pago; las facturas cargadas antes de leer la forma de pago (fp sin definir) siguen con la cuenta predeterminada */
function fpDef(d){if(!d||d.fp===undefined||d.lis)return '';return cxAux(d.fp==='2'?CXD[d.dir]:CXD.caja)}
const cxFp=d=>d.lis?'Listado':d.fp===undefined?'No leída':d.fp==='2'?'Crédito':d.fp==='1'?'Contado':'Sin dato';
function cxOrigen(d){const O=(PUC.doc||{})[d.k]||{},R0=PUC.ter[tkey(d)]||{};return O.t?'Esta factura':R0.t?'Regla del tercero':fpDef(d)?'Forma de pago':'Predeterminada'}
function cxDocs(){const q=norm(CXF.q),m=CXF.mes<0?MESV:CXF.mes;
  return XD.docs.filter(d=>d.y===S.anio&&d.dir===CXF.dir&&(!m||d.m===m)&&(!q||norm(d.nom).includes(q)||String(d.nit).includes(q.replace(/\D/g,'')||'§')||norm(d.pf).includes(q)))
    .sort((a,b)=>a.f.localeCompare(b.f)||String(a.pf).localeCompare(String(b.pf)))}
function renderCxcp(){if(VIEW!=='cxcp'||!$('#v-cxcp')||!S||!S.cfg)return;
  if(!BASEP){loadBase().then(x=>{if(x)renderCxcp()});return}
  $('#cxdir').value=CXF.dir;$('#cxq').value!==CXF.q&&document.activeElement!==$('#cxq')&&($('#cxq').value=CXF.q);
  const ms=$('#cxmes');if(!ms.options.length)ms.innerHTML=`<option value="-1">El mes del encabezado</option><option value="0">Todos los meses</option>`+MES.slice(1).map((x,i)=>`<option value="${i+1}">${x}</option>`).join('');ms.value=String(CXF.mes);
  const L=cxDocs(),nm=c=>pucMap().get(c)||'',lab=CXF.dir==='c'?'Proveedor':'Cliente',cred=cxAux(CXD[CXF.dir]),caja=cxAux(CXD.caja);
  $('#cxquick').innerHTML=`<button class="sm" data-cxq="${esc(caja)}">${esc(caja)} Caja</button><button class="sm" data-cxq="${esc(cred)}">${esc(cred)} ${CXF.dir==='c'?'Proveedores':'Clientes'}</button>`;
  for(const k of [...CXF.sel])if(!L.some(d=>d.k===k))CXF.sel.delete(k);
  let h=`<tr><th><input type="checkbox" id="cxall"${L.length&&L.every(d=>CXF.sel.has(d.k))?' checked':''} aria-label="Marcar todas"></th><th>Fecha</th><th>Documento</th><th>${lab}</th><th class="n">Total</th><th>Forma de pago</th><th>Contrapartida</th><th>De dónde sale</th><th>Cambiar en esta factura</th></tr>`;
  for(const d of L){const C=ctas(d),O=(PUC.doc||{})[d.k]||{},cer=typeof mesCerrado==='function'&&mesCerrado(d.m);
    h+=`<tr${cer?' class="mut"':''}><td><input type="checkbox" data-cxs="${esc(d.k)}"${CXF.sel.has(d.k)?' checked':''}${cer?' disabled title="Mes cerrado"':''}></td><td>${esc(d.f)}</td><td>${esc(d.t==='Factura'?'':d.t+' ')}${esc(d.pf)}</td>
      <td>${esc(d.nom)}<small>${esc(d.nit)}</small></td><td class="n">${fm(d.neg?-d.tot:d.tot)}</td><td>${esc(cxFp(d))}${d.fpv?`<small>Vence ${esc(d.fpv)}</small>`:''}</td>
      <td><b>${esc(C.t||'—')}</b><small>${esc(nm(C.t))}</small></td><td>${esc(cxOrigen(d))}</td>
      <td>${cer?'<small>Mes cerrado</small>':`<input class="v" style="text-align:left;min-width:120px" list="puclist" data-cxd="${esc(d.k)}" value="${esc(O.t||'')}" placeholder="${esc(C.t||'')}">`}</td></tr>`}
  $('#cxtab').innerHTML=L.length?h:`<tr><td>No hay facturas ${CXF.dir==='c'?'recibidas':'emitidas'} con ese filtro.</td></tr>`;
  const tot=L.reduce((a,d)=>a+(d.neg?-d.tot:d.tot),0),noL=L.filter(d=>d.fp===undefined&&!d.lis).length;
  $('#cxinfo').textContent=`${L.length} ${L.length===1?'documento':'documentos'} por ${fm(tot)}. ${CXF.sel.size?CXF.sel.size+' marcadas. ':''}${noL?noL+' se cargaron antes de que la app leyera la forma de pago: conservan la cuenta predeterminada; si vuelve a cargar su XML se lee.':''}`;
  /* reglas por tercero de lo filtrado */
  const T=new Map();for(const d of L){const k=tkey(d);if(!T.has(k))T.set(k,{k,nom:d.nom,nit:d.nit,n:0});T.get(k).n++}
  $('#cxter').innerHTML=T.size?`<tr><th>${lab}</th><th class="n">Documentos</th><th>Regla: cuenta para todas sus facturas</th></tr>`+[...T.values()].map(t=>`<tr><td>${esc(t.nom)}<small>${esc(t.nit)}</small></td><td class="n">${t.n}</td>
    <td><input class="v" style="text-align:left;min-width:140px" list="puclist" data-cxt="${esc(t.k)}" value="${esc((PUC.ter[t.k]||{}).t||'')}" placeholder="Sin regla"></td></tr>`).join(''):''}
/* actualiza los comprobantes ya pasados al libro en los meses abiertos */
async function cxLibro(docs){const n=S.cfg.nit,a=S.anio,ms=[...new Set(docs.map(d=>d.m))].filter(m=>!(typeof mesCerrado==='function'&&mesCerrado(m)));let act=0;
  for(const m of ms){await loadLibro(n,a,m);if(!LIB.ok)continue;let ch=0;
    for(const d of docs.filter(x=>x.m===m)){const x=LIB.comps.find(c=>c.k&&!c.anu&&String(c.k).slice(0,20)===String(d.k).slice(0,20));if(!x)continue;
      if(ctas(d).falta)continue;const L2=ldLinXml(d);if(L2.some(l=>!l[0]))continue;if(JSON.stringify(x.l)!==JSON.stringify(L2)){x.l=L2;x.ed=(x.ed||[]).concat({at:Date.now(),por:ME.id||'',cx:1});ch++}}
    if(ch&&await saveLibro())act+=ch}
  await loadLibro(n,a,MESV);return act}
async function cxAplicar(docs,cta,msg){const ok=[],cer=[];PUC.doc=PUC.doc||{};
  for(const d of docs){if(typeof mesCerrado==='function'&&mesCerrado(d.m)){cer.push(d);continue}const O=PUC.doc[d.k]||(PUC.doc[d.k]={});if(cta)O.t=cta;else delete O.t;if(!O.s&&!O.i&&!O.t)delete PUC.doc[d.k];ok.push(d)}
  savePuc();const act=ok.length?await cxLibro(ok):0;
  $('#cxmsg').textContent=`${msg}: ${ok.length} ${ok.length===1?'factura':'facturas'}${act?`; ${act} ${act===1?'comprobante actualizado':'comprobantes actualizados'} en el libro`:''}.${cer.length?` ${cer.length} no se cambiaron porque su mes está cerrado.`:''}`;renderCxcp()}
const cxCta=v=>String(v||'').trim().replace(/\s.*$/,'');
document.addEventListener('change',async e=>{const t=e.target;if(!t.closest||!t.closest('#v-cxcp'))return;
  if(t.id==='cxdir'){CXF.dir=t.value;CXF.sel.clear();renderCxcp();return}if(t.id==='cxmes'){CXF.mes=+t.value;renderCxcp();return}
  if(t.id==='cxall'){for(const d of cxDocs())if(!(typeof mesCerrado==='function'&&mesCerrado(d.m))){if(t.checked)CXF.sel.add(d.k);else CXF.sel.delete(d.k)}renderCxcp();return}
  if(t.dataset.cxs!==undefined){if(t.checked)CXF.sel.add(t.dataset.cxs);else CXF.sel.delete(t.dataset.cxs);renderCxcp();return}
  if(t.dataset.cxd!==undefined){const d=XD.docs.find(x=>x.k===t.dataset.cxd),c=cxCta(t.value);if(!d)return;
    if(c&&!pucMap().has(c)){$('#cxmsg').textContent=`La cuenta ${c} no está en el plan de cuentas de la empresa.`;return}
    await cxAplicar([d],c,c?`Contrapartida ${c} en ${d.pf}`:`Se quitó el ajuste de ${d.pf}`);return}
  if(t.dataset.cxt!==undefined){const k=t.dataset.cxt,c=cxCta(t.value);if(c&&!pucMap().has(c)){$('#cxmsg').textContent=`La cuenta ${c} no está en el plan de cuentas de la empresa.`;return}
    const docs=XD.docs.filter(d=>tkey(d)===k&&d.y===S.anio);PUC.doc=PUC.doc||{};
    /* los meses cerrados conservan la cuenta que tenían */
    for(const d of docs)if(typeof mesCerrado==='function'&&mesCerrado(d.m)){const O=PUC.doc[d.k]||(PUC.doc[d.k]={});if(!O.t)O.t=ctas(d).t}
    const R0=PUC.ter[k]||(PUC.ter[k]={});if(c)R0.t=c;else delete R0.t;savePuc();
    const act=await cxLibro(docs.filter(d=>!(PUC.doc[d.k]||{}).t));$('#cxmsg').textContent=(c?`Regla guardada: ${c} para ${docs.length} documentos del tercero`:'Regla quitada')+(act?`; ${act} comprobantes actualizados en el libro`:'')+'. Las facturas con cuenta propia y las de meses cerrados no cambian.';renderCxcp()}});
document.addEventListener('input',e=>{if(e.target.id==='cxq'){CXF.q=e.target.value;clearTimeout(CXF.tm);CXF.tm=setTimeout(renderCxcp,250)}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#v-cxcp button');if(!b)return;
  const sel=()=>XD.docs.filter(d=>CXF.sel.has(d.k));
  if(b.dataset.cxq){$('#cxbulk').value=b.dataset.cxq;return}
  if(b.id==='cxapl'){const c=cxCta($('#cxbulk').value),D=sel();if(!D.length){$('#cxmsg').textContent='Marque primero las facturas.';return}
    if(!c||!pucMap().has(c)){$('#cxmsg').textContent='Escriba o elija una cuenta del plan de cuentas.';return}await cxAplicar(D,c,`Contrapartida ${c}`);CXF.sel.clear();renderCxcp();return}
  if(b.id==='cxprop'){const D=sel();if(!D.length){$('#cxmsg').textContent='Marque primero las facturas.';return}await cxAplicar(D,'','Vuelven a la propuesta (regla del tercero o forma de pago)');CXF.sel.clear();renderCxcp()}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderCxcp()}catch(e){}return r}}

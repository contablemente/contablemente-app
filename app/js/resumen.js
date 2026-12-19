/* Contablemente App · Resumen DIAN por mes (tarea 51) y cifras del encabezado (tarea 53).
   Ingresos = facturas emitidas, sin documentos soporte: base, IVA generado y total.
   Gastos = facturas recibidas más documentos soporte: base, IVA descontable y total.
   Fuente: el listado DIAN del mes; si el mes no tiene listado, las facturas XML cargadas. Notas crédito restan. */
function resMes(m){const Z=()=>({n:0,b:0,iva:0,tot:0}),o={m,src:'',ing:Z(),gas:Z(),ds:Z(),rec:Z()};
  const L=((S.dian&&S.dian.docs)||[]).filter(x=>x.m===m&&!x.x);
  const add=(T,sg,b,iva,tot)=>{T.n++;T.b+=sg*b;T.iva+=sg*iva;T.tot+=sg*tot};
  if(L.length){o.src='listado';for(const x of L){const sg=x.neg?-1:1,ds=norm(x.t).includes('soporte');
      if(x.e)add(o.ing,sg,x.b,x.iva,x.tot);else{add(o.gas,sg,x.b,x.iva,x.tot);add(ds?o.ds:o.rec,sg,x.b,x.iva,x.tot)}}}
  else{const X=(typeof XD!=='undefined'?XD.docs:[]).filter(d=>d.m===m);if(X.length)o.src='xml';
    for(const d of X){const sg=d.neg?-1:1,ds=norm(d.t).includes('soporte');
      if(d.dir==='v'&&!ds)add(o.ing,sg,d.sub,d.iva,d.tot);else{add(o.gas,sg,d.sub,d.iva,d.tot);add(ds?o.ds:o.rec,sg,d.sub,d.iva,d.tot)}}}
  for(const T of [o.ing,o.gas,o.ds,o.rec])for(const k of ['b','iva','tot'])T[k]=Math.round(T[k]*100)/100;
  return o}
function renderResDian(){if(VIEW!=='resdian'||!S||!S.cfg||!$('#v-resdian'))return;
  const f=(T,c)=>`<td class="n ${c}${c==='cg'?' sep':''}">${T.n||''}</td><td class="n ${c}">${fm(T.b)}</td><td class="n ${c}">${fm(T.iva)}</td><td class="n ${c}">${fm(T.tot)}</td>`;$('#rdtab').classList.add('idian');$('#rdmes').classList.add('idian');
  let h=`<tr><th rowspan="2">Mes</th><th rowspan="2">Fuente</th><th colspan="4" class="grp hi">Ingresos (facturas emitidas)</th><th colspan="4" class="grp hg sep">Gastos (recibidas y documentos soporte)</th><th rowspan="2" class="n">IVA a pagar estimado</th></tr><tr><th class="n">Docs</th><th class="n">Base</th><th class="n">IVA generado</th><th class="n">Total</th><th class="n sep">Docs</th><th class="n">Base</th><th class="n">IVA descontable</th><th class="n">Total</th></tr>`;
  const A={ing:{n:0,b:0,iva:0,tot:0},gas:{n:0,b:0,iva:0,tot:0}};
  for(let m=1;m<=12;m++){const o=resMes(m);for(const g of ['ing','gas'])for(const k of ['n','b','iva','tot'])A[g][k]+=o[g][k];
    h+=`<tr${m===MESV?' style="background:var(--skybg);font-weight:700"':''}><td>${MES[m]}</td><td class="legend">${o.src==='listado'?'Listado DIAN':o.src==='xml'?'XML cargados':'Sin datos'}</td>${f(o.ing,'ci')}${f(o.gas,'cg')}<td class="n">${o.src?fm(o.ing.iva-o.gas.iva):''}</td></tr>`}
  h+=`<tr class="tot"><td colspan="2">Total ${S.anio}</td>${f(A.ing,'ci')}${f(A.gas,'cg')}<td class="n">${fm(A.ing.iva-A.gas.iva)}</td></tr>`;
  $('#rdtab').innerHTML=h;
  const o=resMes(MESV);
  $('#rdmes').innerHTML=`<tr><th>${MES[MESV]} ${S.anio}</th><th class="n">Docs</th><th class="n">Base</th><th class="n">IVA</th><th class="n">Total</th></tr>
    <tr class="ci"><td><span class="dlado ci">Ingresos</span> facturas emitidas</td><td class="n">${o.ing.n}</td><td class="n">${fm(o.ing.b)}</td><td class="n">${fm(o.ing.iva)}</td><td class="n">${fm(o.ing.tot)}</td></tr>
    <tr class="cg"><td><span class="dlado cg">Gastos</span> facturas recibidas</td><td class="n">${o.rec.n}</td><td class="n">${fm(o.rec.b)}</td><td class="n">${fm(o.rec.iva)}</td><td class="n">${fm(o.rec.tot)}</td></tr>
    <tr><td>Gastos: documentos soporte</td><td class="n">${o.ds.n}</td><td class="n">${fm(o.ds.b)}</td><td class="n">${fm(o.ds.iva)}</td><td class="n">${fm(o.ds.tot)}</td></tr>
    <tr class="tot"><td>Total gastos</td><td class="n">${o.gas.n}</td><td class="n">${fm(o.gas.b)}</td><td class="n">${fm(o.gas.iva)}</td><td class="n">${fm(o.gas.tot)}</td></tr>
    <tr class="tot"><td>IVA generado menos IVA descontable</td><td></td><td></td><td class="n">${fm(o.ing.iva-o.gas.iva)}</td><td></td></tr>`;
  $('#rdsrc').textContent=o.src==='listado'?'Este mes sale del listado DIAN cargado (paso 3 de Mes › 1. Descargar de la DIAN). La base es el total menos los impuestos del listado.':o.src==='xml'?'Este mes no tiene listado DIAN: sale de las facturas XML cargadas. Cargue el listado para tener el mes completo.':'Este mes no tiene listado DIAN ni facturas XML cargadas.'}

/* encabezado: 4 cifras del mes según el régimen y las 3 próximas fechas de impuestos */
function renderHead(){const k=$('#kpis');if(!k||!S||!S.cfg)return;const ORD=FICHA.regimen==='ordinario',m=MESV,o=resMes(m),mn=MES[m];
  const card=(t,v,n)=>`<div class="kpi"><span>${esc(t)}</span><b>${typeof v==='number'?fm(v):esc(v)}</b>${n?`<small>${esc(n)}</small>`:''}</div>`;
  const src=o.src==='listado'?'Listado DIAN':o.src==='xml'?'Facturas XML':'Sin datos del mes';
  let c4;if(ORD){let rf=0,ri=0,ok=typeof retRow==='function'&&RETD;
      if(ok)for(const d of XD.docs)if(d.dir==='c'&&d.m===m){const r=retRow(d);if(r){rf+=r.rfs;ri+=r.ris}}
      c4=card('Retención + reteICA de '+mn,ok?rf+ri:'…',ok?`Renta ${fm(rf)} · ICA ${fm(ri)}`:'Cargando tablas')}
  else{const b=Math.ceil(m/2),v=R&&R.borr&&R.borr[b]?R.borr[b][56]:0;c4=card(`Anticipo SIMPLE bimestre ${b}`,v||0,'Borrador del 2593 (casilla 56)')}
  k.innerHTML=card('Ingresos de '+mn,o.ing.b,`${o.ing.n} doc. · ${src}`)+card('Gastos de '+mn,o.gas.b,`${o.gas.n} doc.${o.ds.n?` (${o.ds.n} soporte)`:''}`)+card('IVA a pagar de '+mn,o.ing.iva-o.gas.iva,`Generado ${fm(o.ing.iva)} − descontable ${fm(o.gas.iva)}`)+c4;
  const v=$('#kvenc');if(!v)return;
  if(typeof proxVenc!=='function'||!CALD){v.textContent='Próximos vencimientos: cargando…';if(typeof loadCal==='function')loadCal().then(a=>{if(a)renderHead()});return}
  const P=proxVenc().slice(0,3);
  v.innerHTML=P.length?`<span class="kvl">Próximos vencimientos</span>`+P.map(i=>{const n=faltan(i.f);return `<a class="kv${n<=7?' pro':''}" href="${lnk('cal')}"><b>${fCorta(i.f)}</b> ${esc(i.n)}${i.per?' · '+esc(i.per):''} <small>${txtDias(n)}</small></a>`}).join(''):`<span class="kvl">Próximos vencimientos</span><a class="kv" href="${lnk('cal')}">Ninguno con lo marcado en el calendario</a>`}
if(typeof loadRet==='function')loadRet().then(()=>renderHead());

/* Tarea 68: IVA, DIAN frente a lo presentado. Por periodo (bimestral o cuatrimestral) compara lo que muestran las
   facturas de la DIAN (listado o XML) y el libro con lo declarado en el formulario 300, y pide las retenciones de IVA
   que le practicaron (certificados de los clientes), que se usan también en el borrador del 300. */
let IVR={per:0};
const i3P=()=>{const I=impC();if(!I.p300)I.p300={};return I.p300};
const i3n=v=>+String(v??'').replace(/[^\d,-]/g,'').replace(',','.')||0;
async function ivrPer(p,k){const r=await calc300(p,k),P=i3P()[p+k]||{},has=Object.values(P).some(v=>v!==''&&v!==undefined);
  const pres={ing:i3n(P.ing),gen:i3n(P.gen),des:i3n(P.des),ret:i3n(P.ret),sfa:i3n(P.sfa)};pres.neto=P.neto!==undefined&&P.neto!==''?i3n(P.neto):rr2(pres.gen-pres.des-pres.ret-pres.sfa);
  return{r,P,has,pres,dian:{ing:rr2(r.ing19+r.ing5+r.ing0-r.dev),gen:r.gen,des:r.des,ret:r.retIva,sfa:r.sfa,neto:r.neto}}}
async function renderIvaRev(){if(VIEW!=='ivarev'||!$('#v-ivarev')||!S||!S.cfg)return;if((FICHA.regimen||'simple')==='simple'){renderIvaRevRST();return}const p=ivaPer(),n=p==='a'?1:p==='c'?3:6;
  if(!IVR.per||IVR.per>n)IVR.per=perDeMes(p,MESV);
  $('#ivrper').innerHTML=Array.from({length:n},(_,i)=>`<option value="${i+1}"${i+1===IVR.per?' selected':''}>${perNom(p,i+1)}</option>`).join('');
  if(calC().resp.length&&!calC().resp.includes('48')){$('#ivrtab').innerHTML='';$('#ivrres').innerHTML='';$('#ivrinfo').textContent='La empresa no tiene la responsabilidad 48 (IVA) en el RUT.';return}
  const X=await ivrPer(p,IVR.per);if(VIEW!=='ivarev')return;const k=p+IVR.per,r=X.r;
  $('#ivrinfo').textContent=`${p==='a'?'Anual (SIMPLE)':p==='c'?'Cuatrimestral':'Bimestral'} · ${perNom(p,IVR.per)}. Columna DIAN: ${r.src||'sin listado ni XML en el periodo'} y libro diario. Columna Presentado: escriba los valores del formulario 300 que se presentó.`;
  const inP=(f,v)=>`<input class="v" data-p300="${k}|${f}" inputmode="decimal" value="${X.P[f]!==undefined&&X.P[f]!==''?esc(String(X.P[f])):''}" placeholder="0" style="width:140px">`;
  const dif=(a,b)=>{const d=rr2(a-b);return`<td class="n${X.has&&Math.abs(d)>1000?' dif':''}">${X.has?fm(d):''}</td>`};
  const fila=(t,f,dv,dIn)=>`<tr><td>${t}</td><td class="n">${dIn||fm(dv)}</td><td class="n">${inP(f)}</td>${dif(dv,X.pres[f])}</tr>`;
  $('#ivrtab').innerHTML=`<tr><th>Concepto</th><th class="n">Según DIAN y libro</th><th class="n">Presentado (300)</th><th class="n">Diferencia</th></tr>`
    +fila('Ingresos del periodo (gravados, exentos y excluidos, menos devoluciones)','ing',X.dian.ing)
    +fila('Total impuesto generado','gen',X.dian.gen)+fila('Total impuestos descontables','des',X.dian.des)
    +fila('Retenciones de IVA que le practicaron','ret',X.dian.ret,impIn('retiva'+k,r.retMan,fm(r.retLib).replace('$','')))
    +fila('Saldo a favor del periodo anterior','sfa',X.dian.sfa,impIn('sfa'+k,r.sfa))
    +`<tr class="tot"><td>Saldo a pagar (negativo: saldo a favor)</td><td class="n">${fm(X.dian.neto)}</td><td class="n">${inP('neto')}</td>${dif(X.dian.neto,X.pres.neto)}</tr>`;
  const w=[];if(!r.retMan&&r.retLib)w.push(`Las retenciones de IVA salen del libro (cuenta 135517: ${fm(r.retLib)}). Escríbalas según los certificados de sus clientes para confirmarlas.`);
  if(!r.retMan&&!r.retLib)w.push('No hay retenciones de IVA registradas en el periodo. Si algún cliente le retuvo IVA, escríbalo en la casilla de retenciones.');
  if(X.has&&Math.abs(X.dian.gen-X.pres.gen)>1000)w.push('El IVA generado presentado no coincide con las facturas de la DIAN: revise facturas omitidas, notas crédito o facturas de otro periodo.');
  if(X.has&&Math.abs(X.dian.des-X.pres.des)>1000)w.push('El IVA descontable presentado no coincide con las facturas recibidas en la DIAN: revise compras sin factura electrónica, prorrateo o IVA llevado al costo.');
  $('#ivrwarn').innerHTML=w.map(x=>`<li>${esc(x)}</li>`).join('');
  /* resumen del año */
  let h=`<tr><th>Periodo</th><th class="n">Saldo según DIAN y libro</th><th class="n">Saldo presentado</th><th class="n">Diferencia</th><th>Estado</th></tr>`,tD=0,tP=0;
  for(let i=1;i<=n;i++){const Y=await ivrPer(p,i);if(VIEW!=='ivarev')return;tD+=Y.dian.neto;if(Y.has)tP+=Y.pres.neto;const d=rr2(Y.dian.neto-Y.pres.neto),ok=Y.has&&Math.abs(d)<=1000;
    h+=`<tr${i===IVR.per?' class="h"':''}><td><button class="sm" data-ivrp="${i}">${esc(perNom(p,i))}</button></td><td class="n">${fm(Y.dian.neto)}</td><td class="n">${Y.has?fm(Y.pres.neto):''}</td><td class="n${Y.has&&!ok?' dif':''}">${Y.has?fm(d):''}</td><td>${!Y.has?'Sin datos de lo presentado':ok?'Cuadra':'Revisar'}</td></tr>`}
  $('#ivrres').innerHTML=h+`<tr class="tot"><td>Total del año</td><td class="n">${fm(tD)}</td><td class="n">${fm(tP)}</td><td class="n">${fm(tD-tP)}</td><td></td></tr>`}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ivrper'){IVR.per=+t.value;renderIvaRev();return}
  if(t.dataset&&t.dataset.p300){const[k,f]=t.dataset.p300.split('|'),P=i3P(),o=P[k]||(P[k]={});const v=t.value.trim();if(v==='')delete o[f];else o[f]=i3n(v);if(!Object.keys(o).length)delete P[k];persist();renderIvaRev()}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ivrp],#ivrxls');if(!b)return;if(b.dataset.ivrp){IVR.per=+b.dataset.ivrp;renderIvaRev();return}
  if(!(await needX()))return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ivrtab')),'Periodo');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ivrres')),'Año');XLSX.writeFile(wb,`IVA DIAN frente a presentado ${S.cfg.razon} ${S.anio}.xlsx`)});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderIvaRev()}catch(e){}return r}}

/* SIMPLE: el IVA se declara en los anticipos bimestrales (2593, casillas 66 a 75) y se consolida en el 300 anual.
   Columna DIAN: borrador del 2593 calculado con el Informe DIAN. Columna Presentado: el 2593 cargado como presentado. */
function renderIvaRevRST(){if(calC().resp.length&&!calC().resp.includes('48')){$('#ivrtab').innerHTML='';$('#ivrres').innerHTML='';$('#ivrwarn').innerHTML='';$('#ivrinfo').textContent='La empresa no tiene la responsabilidad 48 (IVA) en el RUT.';return}
  try{R=calcAll()}catch(e){}if(!R||!R.dian){$('#ivrinfo').textContent='Abra Anticipos SIMPLE (2593) para calcular los bimestres.';return}
  const B=[1,2,3,4,5,6],nb=v=>+v||0;
  const V=(c,k)=>!c?null:k==='sfa'?nb(c[68])+nb(c[69]):k==='neto'?nb(c[74])-nb(c[75]):nb(c[{ing:39,gen:66,des:67,ret:70}[k]]);
  if(!IVR.per||IVR.per>6)IVR.per=Math.ceil(MESV/2);const b=IVR.per;
  $('#ivrper').innerHTML=B.map(i=>`<option value="${i}"${i===b?' selected':''}>Bimestre ${i} (${MES[2*i-1]}–${MES[2*i]})</option>`).join('');
  const D=R.dian[b],P=R.pres[b];
  {const L=$('#ivrleg');if(L)L.textContent='Diferencias mayores a $1.000 se marcan en rosa. Los valores presentados salen de los anticipos 2593 cargados; las retenciones de IVA se escriben en la hoja IVA del SIMPLE.'}
  $('#ivrinfo').textContent=`Régimen SIMPLE · bimestre ${b}. El IVA se paga en los anticipos (2593) y se consolida en la declaración anual (300). Columna DIAN: borrador del 2593 con el Informe DIAN. Columna Presentado: el 2593 que se cargó como presentado en Anticipos SIMPLE.`;
  const dif=(a,q)=>{if(q===null)return'<td class="n"></td>';const d=rr2(q-a);return`<td class="n${Math.abs(d)>1000?' dif':''}">${fm(d)}</td>`};
  const fila=(t,k,tot)=>{const a=V(D,k),q=V(P,k);return`<tr${tot?' class="tot"':''}><td>${t}</td><td class="n">${fm(a)}</td><td class="n">${q===null?'—':fm(q)}</td>${dif(a,q)}</tr>`};
  $('#ivrtab').innerHTML=`<tr><th>Concepto (casilla del 2593)</th><th class="n">Según DIAN</th><th class="n">Presentado (anticipo)</th><th class="n">Diferencia</th></tr>`
    +fila('Ingresos brutos del bimestre (39)','ing')+fila('IVA generado (66)','gen')+fila('IVA descontable (67)','des')
    +fila('Saldo a favor año anterior y excedente del bimestre anterior (68 y 69)','sfa')+fila('Retenciones de IVA que le practicaron (70)','ret')
    +fila('IVA a pagar en el anticipo (74 menos 75; negativo: excedente)','neto',1);
  const w=[];if(!P)w.push(`El bimestre ${b} no tiene el 2593 presentado. Cárguelo en Anticipos SIMPLE (2593), sección de presentados.`);
  else{if(Math.abs(V(P,'gen')-V(D,'gen'))>1000)w.push('El IVA generado del anticipo no coincide con las facturas emitidas en la DIAN: revise facturas omitidas, notas crédito o facturas de otro bimestre.');
    if(Math.abs(V(P,'des')-V(D,'des'))>1000)w.push('El IVA descontable del anticipo no coincide con las facturas recibidas en la DIAN: revise compras sin factura electrónica o IVA llevado al costo.');
    if(Math.abs(V(P,'ret')-V(D,'ret'))>1000)w.push('Las retenciones de IVA presentadas no coinciden con las de la hoja IVA del SIMPLE: confirme con los certificados de los clientes.')}
  $('#ivrwarn').innerHTML=w.map(x=>`<li>${esc(x)}</li>`).join('');
  let h=`<tr><th>Bimestre</th><th class="n">IVA generado DIAN</th><th class="n">IVA generado presentado</th><th class="n">Descontable DIAN</th><th class="n">Descontable presentado</th><th class="n">A pagar DIAN</th><th class="n">A pagar presentado</th><th class="n">Diferencia</th><th>Estado</th></tr>`;
  const T={gd:0,gp:0,dd:0,dp:0,nd:0,np:0};
  for(const i of B){const d=R.dian[i],p=R.pres[i],x=k=>V(d,k),y=k=>V(p,k);T.gd+=x('gen');T.dd+=x('des');T.nd+=x('neto');if(p){T.gp+=y('gen');T.dp+=y('des');T.np+=y('neto')}
    const df=p?rr2(y('neto')-x('neto')):null,ok=p&&Math.abs(df)<=1000&&Math.abs(y('gen')-x('gen'))<=1000&&Math.abs(y('des')-x('des'))<=1000;
    h+=`<tr${i===b?' class="h"':''}><td><button class="sm" data-ivrp="${i}">Bimestre ${i}</button></td><td class="n">${fm(x('gen'))}</td><td class="n">${p?fm(y('gen')):'—'}</td><td class="n">${fm(x('des'))}</td><td class="n">${p?fm(y('des')):'—'}</td><td class="n">${fm(x('neto'))}</td><td class="n">${p?fm(y('neto')):'—'}</td><td class="n${p&&!ok?' dif':''}">${p?fm(df):''}</td><td>${!p?'Sin anticipo presentado':ok?'Cuadra':'Revisar'}</td></tr>`}
  $('#ivrres').innerHTML=h+`<tr class="tot"><td>Total del año (base de la declaración anual 300)</td><td class="n">${fm(T.gd)}</td><td class="n">${fm(T.gp)}</td><td class="n">${fm(T.dd)}</td><td class="n">${fm(T.dp)}</td><td class="n">${fm(T.nd)}</td><td class="n">${fm(T.np)}</td><td class="n">${fm(T.np-T.nd)}</td><td></td></tr>`}

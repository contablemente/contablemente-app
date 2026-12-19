/* Contablemente App · Tarea 22: balance de prueba. Tarea 23: libro auxiliar. Tarea 24: pendientes del mes.
   Fuente: saldos iniciales (SAL) más los comprobantes no anulados del libro diario, de enero al mes elegido. */
let INF={k:'',m:{}};const BP={modo:'mes',niv:'99',ter:false,q:'',cero:false},AX={cta:'',ter:'',modo:'mes'};
async function infComps(){const n=S.cfg.nit,a=S.anio,k=n+'|'+a;if(INF.k!==k)INF={k,m:{}};
  await Promise.all([...Array(MESV)].map(async(_,i)=>{const m=i+1;INF.m[m]=await ldComps(n,a,m)}));return INF.m}
const infNom=c=>{const x=findC(c);if(x)return x.n;const M=typeof pucMap==='function'?pucMap():null;return(M&&M.get(c))||''};
/* saldos por cuenta y tercero: ini = saldo al empezar el periodo, d y c = movimiento del periodo */
async function infSaldos(modo){const C=await infComps(),R=new Map(),g=(c,t)=>{const k=c+'|'+(t||'');let r=R.get(k);if(!r){r={c,t:t||'',ini:0,d:0,cr:0};R.set(k,r)}return r};
  for(const r of (SAL&&SAL.rows)||[])g(String(r[0]),r[1]).ini+=+r[2]||0;
  for(let m=1;m<=MESV;m++)for(const o of C[m]||[]){if(o.anu)continue;for(const l of o.l){const r=g(String(l[0]),l[1]),d=+l[2]||0,c=+l[3]||0;
    if(modo==='acum'||m===MESV){r.d+=d;r.cr+=c}else r.ini+=d-c}}
  for(const r of R.values()){r.ini=rr2(r.ini);r.d=rr2(r.d);r.cr=rr2(r.cr);r.fin=rr2(r.ini+r.d-r.cr)}return[...R.values()]}
/* ---------- balance de prueba ---------- */
let BPD=null;
async function renderBal(){if(VIEW!=='balance'||!$('#v-balance'))return;if(!BASEP){loadBase().then(x=>{if(x)renderBal()});return}
  const k=S.cfg.nit+'|'+S.anio+'|'+MESV+'|'+BP.modo;$('#bpinfo').textContent='Calculando…';const L=await infSaldos(BP.modo);if(VIEW!=='balance'||k!==S.cfg.nit+'|'+S.anio+'|'+MESV+'|'+BP.modo)return;
  $('#bpper').textContent=BP.modo==='acum'?`enero a ${MESL[MESV]} de ${S.anio}`:`${MESL[MESV]} de ${S.anio}`;
  const niv=+BP.niv,A=new Map(),add=(c,r)=>{let x=A.get(c);if(!x){x={c,ini:0,d:0,cr:0,fin:0,ters:[]};A.set(c,x)}x.ini+=r.ini;x.d+=r.d;x.cr+=r.cr;x.fin+=r.fin;return x};
  let T={ini:0,d:0,cr:0,fin:0};
  for(const r of L){if(!r.ini&&!r.d&&!r.cr)continue;T.ini+=r.ini;T.d+=r.d;T.cr+=r.cr;T.fin+=r.fin;
    for(const n of [1,2,4,6])if(r.c.length>n&&n<=niv)add(r.c.slice(0,n),r);if(r.c.length<=niv||niv===99){const x=add(r.c.length>niv?r.c.slice(0,niv):r.c,r);if(BP.ter&&niv===99&&r.t)x.ters.push(r)}}
  const q=norm(BP.q),rows=[...A.values()].filter(x=>(BP.cero||Math.abs(x.ini)+Math.abs(x.d)+Math.abs(x.cr)>=0.005)&&(!q||x.c.startsWith(BP.q.trim())||norm(infNom(x.c)).includes(q))).sort((p,r)=>p.c.localeCompare(r.c));
  const cuadra=Math.abs(T.d-T.cr)<1,sal0=Math.abs(T.fin)<1;BPD=rows;
  $('#bpinfo').innerHTML=`${rows.length.toLocaleString('es-CO')} cuentas · Débitos ${fm(T.d)} · Créditos ${fm(T.cr)} · ${cuadra?'Débitos = créditos':'<span class="dif">Débitos y créditos no cuadran</span>'} · ${sal0?'Saldos finales suman cero':'<span class="dif">Los saldos finales no suman cero: revise los saldos iniciales</span>'}${SAL?'':' · No hay saldos iniciales cargados'}`;
  const sgn=v=>fm(v),lv=c=>c.length<=1?'font-weight:700':c.length<=2?'font-weight:600':c.length<=4?'font-weight:500':'';
  let h=`<tr><th>Cuenta</th><th>Nombre</th><th class="n">Saldo inicial</th><th class="n">Débitos</th><th class="n">Créditos</th><th class="n">Saldo final</th></tr>`;
  for(const x of rows.slice(0,3000)){const hoja=!rows.some(y=>y!==x&&y.c.length>x.c.length&&y.c.startsWith(x.c));
    h+=`<tr style="${lv(x.c)}"><td class="cas">${hoja?`<a href="#" data-bpaux="${esc(x.c)}">${esc(x.c)}</a>`:esc(x.c)}</td><td>${esc(infNom(x.c))}</td><td class="n">${sgn(x.ini)}</td><td class="n">${fm(x.d)}</td><td class="n">${fm(x.cr)}</td><td class="n">${sgn(x.fin)}</td></tr>`;
    for(const t of x.ters.sort((p,r)=>p.t.localeCompare(r.t)))h+=`<tr style="background:var(--skybg)"><td></td><td><a href="#" data-bpaux="${esc(x.c)}" data-bpter="${esc(t.t)}">${esc(t.t)}</a> ${esc(terNom(t.t))}</td><td class="n">${fm(t.ini)}</td><td class="n">${fm(t.d)}</td><td class="n">${fm(t.cr)}</td><td class="n">${fm(t.fin)}</td></tr>`}
  if(rows.length>3000)h+=`<tr><td colspan="6" class="legend">Se muestran 3.000 de ${rows.length}. Use el filtro o un nivel menor.</td></tr>`;
  h+=`<tr class="tot"><td colspan="2">Total (cuentas de movimiento)</td><td class="n">${fm(T.ini)}</td><td class="n">${fm(T.d)}</td><td class="n">${fm(T.cr)}</td><td class="n">${fm(T.fin)}</td></tr>`;
  $('#bptab').innerHTML=h}
async function balExcel(){const m=$('#bpmsg');if(!BPD||!BPD.length){m.textContent='No hay datos para exportar.';return}if(!(await needX())){m.textContent='No cargó el lector de Excel.';return}
  const A=[['Cuenta','Nombre','Saldo inicial','Débitos','Créditos','Saldo final']];for(const x of BPD)A.push([x.c,infNom(x.c),rr2(x.ini),rr2(x.d),rr2(x.cr),rr2(x.fin)]);
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'Balance');XLSX.writeFile(wb,`Balance de prueba ${S.cfg.razon} ${S.anio}-${mm(MESV)}${BP.modo==='acum'?' acumulado':''}.xlsx`);m.textContent='Excel descargado.'}
/* ---------- libro auxiliar ---------- */
let AXD=null;
async function renderAux(){if(VIEW!=='aux'||!$('#v-aux'))return;if(!BASEP){loadBase().then(x=>{if(x)renderAux()});return}
  const ci=$('#axcta');if(document.activeElement!==ci)ci.value=AX.cta;const ti=$('#axter');if(document.activeElement!==ti)ti.value=AX.ter;$('#axmodo').value=AX.modo;
  $('#axper').textContent=AX.modo==='acum'?`enero a ${MESL[MESV]} de ${S.anio}`:`${MESL[MESV]} de ${S.anio}`;
  const c=AX.cta.trim(),t=idN(AX.ter);if(!c){$('#axinfo').textContent='Escriba una cuenta (o el comienzo de un código, por ejemplo 1110 para todos los bancos).';$('#axtab').innerHTML='';return}
  $('#axinfo').textContent='Calculando…';const C=await infComps();let ini=0;
  for(const r of (SAL&&SAL.rows)||[])if(String(r[0]).startsWith(c)&&(!t||idN(r[1])===t))ini+=+r[2]||0;
  const L=[],m0=AX.modo==='acum'?1:MESV;
  for(let m=1;m<=MESV;m++)for(const o of C[m]||[]){if(o.anu)continue;o.l.forEach((l,i)=>{if(!String(l[0]).startsWith(c)||(t&&idN(l[1])!==t))return;const v=(+l[2]||0)-(+l[3]||0);if(m<m0){ini+=v;return}L.push({m,o,l,i})})}
  L.sort((p,q)=>p.o.f.localeCompare(q.o.f)||p.o.t.localeCompare(q.o.t)||p.o.n-q.o.n);ini=rr2(ini);let s=ini,td=0,tc=0;
  let h=`<tr><th>Fecha</th><th>Comprobante</th><th>Cuenta</th><th>Tercero</th><th>Detalle</th><th class="n">Débito</th><th class="n">Crédito</th><th class="n">Saldo</th></tr><tr><td colspan="7"><b>Saldo inicial</b></td><td class="n"><b>${fm(ini)}</b></td></tr>`;
  for(const x of L.slice(0,3000)){const d=+x.l[2]||0,cr=+x.l[3]||0;s=rr2(s+d-cr);td+=d;tc+=cr;
    h+=`<tr><td>${esc(x.o.f)}</td><td><a href="#" data-axgo="${x.m}|${esc(x.o.id)}">${esc(x.o.t)}-${x.o.n}</a></td><td class="cas">${esc(x.l[0])}</td><td>${esc(x.l[1]||'')}${terNom(x.l[1])?' · '+esc(terNom(x.l[1])):''}</td><td>${esc(x.l[4]||x.o.det)}</td><td class="n">${d?fm(d):''}</td><td class="n">${cr?fm(cr):''}</td><td class="n">${fm(s)}</td></tr>`}
  if(L.length>3000)h+=`<tr><td colspan="8" class="legend">Se muestran 3.000 de ${L.length} movimientos. Filtre por tercero o use el mes.</td></tr>`;
  h+=`<tr class="tot"><td colspan="5">Totales y saldo final</td><td class="n">${fm(td)}</td><td class="n">${fm(tc)}</td><td class="n">${fm(s)}</td></tr>`;
  AXD={c,t,L,ini};$('#axinfo').textContent=`${L.length.toLocaleString('es-CO')} movimientos de ${c} ${infNom(c)}${t?' con el tercero '+t+' '+terNom(t):''}. Toque un comprobante para abrirlo en el libro diario.`;$('#axtab').innerHTML=h}
function irComp(m,id){MESV=+m;lsSet('rst-mes',MESV);if(typeof renderMes==='function')renderMes();LDF.op=id;LDF.t='';LDF.q='';LIB.k='';location.hash=lnk('libro')}
/* ---------- pendientes del mes ---------- */
async function pendMes(m){m=m||MESV;const n=S.cfg.nit,a=S.anio,P=[];const it=(ok,t,det,v,av)=>P.push({ok:ok||!!av,av:!ok&&!!av,t,det,v});
  if(!SAL)it(false,'Saldos iniciales','No hay saldos iniciales cargados para el año. No impide el cierre, pero el balance no tendrá los saldos de apertura.','saldos',1);
  const lis=((S.dian&&S.dian.docs)||[]).filter(x=>x.m===m);it(lis.length>0,'Listado DIAN del mes',lis.length?`${lis.length} documentos en el listado.`:'No hay documentos del listado DIAN en este mes. No impide el cierre; si sí hubo facturas, cargue el listado.','conx',1);
  if(!(typeof esSencillo==='function'&&esSencillo(m))){const f=faltantes(m);it(!f.length,'Facturas del listado sin XML',f.length?`${f.length} documentos del listado no tienen XML.`:'Todos los documentos del listado tienen XML.','conx')}
  const X=XD.docs.filter(d=>d.m===m),sin=X.filter(d=>ctas(d).falta),dif=X.filter(d=>!ctas(d).falta&&asiento(d).some(r=>!r.cta));
  it(!sin.length,'Facturas sin codificar',sin.length?`${sin.length} facturas sin cuenta asignada.`:'Todas las facturas del mes tienen cuenta.','xcod');
  it(!dif.length,'Facturas con diferencia por revisar',dif.length?`${dif.length} asientos no cuadran (descuentos, anticipos o redondeos): ${dif.slice(0,5).map(d=>d.pf).join(', ')}${dif.length>5?'…':''}.`:'Ningún asiento de factura con diferencia.','xml');
  const C=await ldComps(n,a,m),ks=new Set(C.filter(o=>o.k).map(o=>String(o.k).slice(0,20)));
  const np=X.filter(d=>!ctas(d).falta&&!asiento(d).some(r=>!r.cta)&&!ks.has(String(d.k).slice(0,20)));
  it(!np.length,'Facturas codificadas sin pasar al libro',np.length?`${np.length} facturas listas para pasar al libro diario.`:'Todas las facturas codificadas están en el libro.','libro');
  const des=C.filter(o=>!o.anu&&Math.abs(ldTot(o).d-ldTot(o).c)>=0.01);it(!des.length,'Comprobantes descuadrados',des.length?`${des.map(o=>o.t+'-'+o.n).join(', ')}.`:'Todos los comprobantes del mes cuadran.','libro');
  const B=await banLoad(m),cts=Object.keys(B).filter(c=>(B[c].mov||[]).length);let bs=0,bc=0;
  for(const c of cts)for(const x of B[c].mov){if(x.cx||C.some(o=>o.k==='BAN|'+c+'|'+x.id))continue;if(x.cta)bc++;else bs++}
  it(!bs&&!bc,'Movimientos bancarios sin registrar',bs||bc?`${bs} sin codificar y ${bc} codificados sin pasar al libro.`:cts.length?'Todos los movimientos de los extractos están en el libro o cruzados.':'No hay extractos cargados en este mes.','banco');
  if(m===MESV&&cts.length){const ant=CONC.cta,R=[];for(const c of cts){CONC.cta=c;const r=await concCalc();R.push([c,r])}CONC.cta=ant;
    const mal=R.filter(([,r])=>r.dif===null||Math.abs(r.dif)>=1);it(!mal.length,'Conciliación bancaria',mal.length?mal.map(([c,r])=>r.dif===null?`${c}: falta el saldo del extracto`:`${c}: diferencia ${fm(r.dif)}`).join(' · '):'Todas las cuentas de banco quedan conciliadas.','conc')}
  return P}
async function renderPend(){if(VIEW!=='pend'||!$('#v-pend'))return;if(!BASEP){loadBase().then(x=>{if(x)renderPend()});return}
  $('#pdmes').textContent=MESL[MESV]+' de '+S.anio;$('#pdinfo').textContent='Revisando…';const k=S.cfg.nit+'|'+MESV,P=await pendMes(MESV);if(VIEW!=='pend'||k!==S.cfg.nit+'|'+MESV)return;
  const f=P.filter(x=>!x.ok).length;$('#pdinfo').innerHTML=f?`<b class="dif">${f} ${f===1?'pendiente':'pendientes'}</b> antes de cerrar ${MESL[MESV]}.`:'<b>Sin pendientes:</b> el mes está listo para cerrar.';
  $('#pdtab').innerHTML=`<tr><th>Estado</th><th>Revisión</th><th>Detalle</th><th></th></tr>`+P.map(x=>`<tr><td${x.ok&&!x.av?'':' class="dif"'}>${x.av?'Aviso':x.ok?'Listo':'Pendiente'}</td><td>${esc(x.t)}</td><td>${esc(x.det)}</td><td>${x.ok&&!x.av?'':`<a class="btn sm" href="${lnk(x.v)}">Ir</a>`}</td></tr>`).join('')}
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='bpmodo'){BP.modo=t.value;renderBal();return}if(t.id==='bpniv'){BP.niv=t.value;renderBal();return}if(t.id==='bpter'){BP.ter=t.checked;renderBal();return}if(t.id==='bpcero'){BP.cero=t.checked;renderBal();return}
  if(t.id==='axcta'){AX.cta=t.value.trim().split(/\s/)[0]||'';renderAux();return}if(t.id==='axter'){AX.ter=t.value.trim();renderAux();return}if(t.id==='axmodo'){AX.modo=t.value;renderAux();return}});
let BPT=null;document.addEventListener('input',e=>{if(e.target.id==='bpq'){BP.q=e.target.value;clearTimeout(BPT);BPT=setTimeout(renderBal,300)}});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a,button');if(!a)return;
  if(a.dataset.bpaux){e.preventDefault();AX.cta=a.dataset.bpaux;AX.ter=a.dataset.bpter||'';AX.modo=BP.modo;location.hash=lnk('aux');return}
  if(a.dataset.axgo){e.preventDefault();const[m,id]=a.dataset.axgo.split('|');irComp(m,id);return}
  if(a.id==='bpxls'){balExcel();return}});
/* selector de mes al pie de los botones: queda sincronizado con el mes de la barra de la empresa */
function mesLoc(){document.querySelectorAll('select.mesloc').forEach(x=>{x.innerHTML=MES.slice(1).map((m,i)=>`<option value="${i+1}">${esc(MESL[i+1])} ${S.anio}</option>`).join('');x.value=String(MESV)})}
document.addEventListener('change',e=>{const t=e.target;if(t.classList&&t.classList.contains('mesloc')){const top=$('#mes');if(top){top.value=t.value;top.dispatchEvent(new Event('change',{bubbles:true}))}mesLoc();return}
  if(t.id==='mes')setTimeout(mesLoc,0)});
window.addEventListener('hashchange',()=>setTimeout(mesLoc,50));setTimeout(()=>{try{mesLoc()}catch(e){}},1500);

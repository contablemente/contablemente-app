/* Contablemente App · Tarea 120: Nómina y seguridad social en un solo paso del mes.
   Flujo: 1 Empleados → 2 Horas extras y pago (devengado menos deducciones) → 3 Seguridad social (IBC y aportes calculados frente a las planillas PILA pagadas)
   → 4 Provisiones (cesantías, intereses, prima, vacaciones) → 5 Cuentas PUC (editables) → 6 Pasar al libro (comprobante NM).
   Las cuentas propias se guardan en NOM.d.cfg.ctas y reemplazan las de NOMCTA. */
const NOMCTA0=Object.assign({},NOMCTA);
const NCG=[['sueldo','Sueldos (básico y otros salariales)'],['extra','Horas extras y recargos'],['aux','Auxilio de transporte y no salariales'],['ces','Cesantías'],['int','Intereses sobre cesantías'],['prima','Prima de servicios'],['vac','Vacaciones'],
  ['salud','Aporte salud empleador'],['pen','Aporte pensión empleador'],['arl','ARL'],['caja','Caja de compensación'],['icbf','ICBF'],['sena','SENA']];
const NCP=[['pagar','Salarios por pagar (neto)'],['pSalud','Salud por pagar (EPS)'],['pPen','Pensión y FSP por pagar (fondo)'],['pArl','ARL por pagar'],['pPara','Caja, ICBF y SENA por pagar'],['ret','Retención en la fuente'],['otras','Otras deducciones'],
  ['pCes','Cesantías consolidadas'],['pInt','Intereses sobre cesantías'],['pVac','Vacaciones consolidadas'],['pPrima','Prima de servicios']];
function nomCtas(){const c=(NOM.d&&NOM.d.cfg&&NOM.d.cfg.ctas)||{};for(const k in NOMCTA0)NOMCTA[k]=c[k]||NOMCTA0[k]}
setTimeout(()=>{const o=window.nomLineas;if(typeof o==='function')window.nomLineas=function(...a){nomCtas();return o.apply(this,a)}},0);
const ncNom=c=>{const x=typeof findC==='function'?findC(c):null;return x?x.n:''};
let NMFIRST=1;
setTimeout(()=>{const o=window.renderNom;if(typeof o!=='function')return;window.renderNom=async function(...a){
  if(NMFIRST&&VIEW==='nomina'){try{await nomLoad();if(!NOM.d.emps.length)NTAB='emp'}catch(e){}NMFIRST=0}
  const r=await o.apply(this,a);try{if(VIEW==='nomina')nfRender()}catch(e){console.log('nomflujo',e)}return r}},0);
function nfPer(){return S.anio+'-'+mm(MESV)}
function nfRender(){nomCtas();const P=npar(),A=P?nomActivos():[],R=(NOM.m[MESV]&&NOM.m[MESV].rows)||{},L=A.map(e=>nomLiq(e,R[e.id]||{})).filter(Boolean),S2=f=>L.reduce((a,x)=>a+f(x),0);
  const vacio=!L.length?`<p class="note dif">${!P?'Faltan los parámetros del año.':NOM.d.emps.length?`Ningún empleado activo en ${MESL[MESV]}.`:'Primero cree los empleados en el paso 1.'}</p>`:'';
  /* 3. seguridad social */
  const per=nfPer(),PL=ssRows().filter(x=>String(x.per||'')===per),pg=k=>PL.reduce((a,x)=>a+(+x[k]||0),0);
  const cmp=[['Pensión (empleado, FSP y empleador)',S2(x=>x.dPen+x.dFsp+x.ap.pen),pg('pen')],['Salud (empleado y empleador)',S2(x=>x.dSal+x.ap.salud),pg('sal')],['Riesgos laborales (ARL)',S2(x=>x.ap.arl),pg('arl')],['Caja de compensación',S2(x=>x.ap.caja),pg('ccf')]];
  const tol=Math.max(100,L.length*100);
  const carga=`<div class="row"><label class="sm" style="font-weight:700">Cargar planillas PILA (PDF, Excel o CSV) <input type="file" id="nmpila" accept=".pdf,.xlsx,.xlsm,.xls,.csv,.ods,.txt" multiple></label><a class="btn sm" href="${lnk('ss')}">Ver todas las planillas</a></div><p class="note" id="nmpilamsg"></p>`;
  $('#nm-ssn').innerHTML=(L.length?'':`<p class="note">Si ya pagó la seguridad social del mes, cargue aquí la planilla PILA (periodo de pensión ${per}): la app arma el borrador de la nómina y crea los empleados que falten.</p>`+carga+(NOM.d.emps.length?vacio:''))+(L.length?`<p class="note">El IBC (ingreso base de cotización) sale del pago del paso 3: salario y demás pagos salariales, sin el auxilio de transporte; mínimo 1 salario mínimo por 30 días y máximo 25 (Ley 100 de 1993, art. 18). Si los pagos no salariales superan el 40 % del total de la remuneración, el exceso se suma al IBC (Ley 1393 de 2010, art. 30); el auxilio legal de transporte no entra en ese cálculo, y en "Otros no salariales" solo deben ir pagos que retribuyen el servicio (Consejo de Estado, sentencia de unificación 2021CE-SUJ-4 del 9-dic-2021). Salario integral: 70 %.</p>
    <div class="scroll"><table><tr><th>Empleado</th><th class="n">Días</th><th class="n">Exceso 40 %</th><th class="n">IBC</th><th class="n">Salud empl.</th><th class="n">Pensión empl.</th><th class="n">FSP</th><th class="n">Salud empresa</th><th class="n">Pensión empresa</th><th class="n">ARL</th><th class="n">Caja</th><th class="n">ICBF</th><th class="n">SENA</th></tr>
    ${L.map(x=>`<tr><td>${esc(x.e.nom)}</td><td class="n">${x.dias}</td><td class="n">${x.exc?fm(x.exc):''}</td><td class="n"><b>${fm(x.ibc)}</b></td><td class="n">${fm(x.dSal)}</td><td class="n">${fm(x.dPen)}</td><td class="n">${fm(x.dFsp)}</td><td class="n">${fm(x.ap.salud)}</td><td class="n">${fm(x.ap.pen)}</td><td class="n">${fm(x.ap.arl)}</td><td class="n">${fm(x.ap.caja)}</td><td class="n">${fm(x.ap.icbf)}</td><td class="n">${fm(x.ap.sena)}</td></tr>`).join('')}
    <tr class="tot"><td>Total</td><td></td><td class="n">${fm(S2(x=>x.exc))}</td><td class="n">${fm(S2(x=>x.ibc))}</td><td class="n">${fm(S2(x=>x.dSal))}</td><td class="n">${fm(S2(x=>x.dPen))}</td><td class="n">${fm(S2(x=>x.dFsp))}</td><td class="n">${fm(S2(x=>x.ap.salud))}</td><td class="n">${fm(S2(x=>x.ap.pen))}</td><td class="n">${fm(S2(x=>x.ap.arl))}</td><td class="n">${fm(S2(x=>x.ap.caja))}</td><td class="n">${fm(S2(x=>x.ap.icbf))}</td><td class="n">${fm(S2(x=>x.ap.sena))}</td></tr></table></div>
    <h3>Calculado frente a las planillas pagadas (periodo ${per})</h3>
    ${carga}
    ${PL.length?`<p class="legend">Planillas del periodo: ${PL.map(x=>esc((x.planilla||'sin número')+' · pagada '+(x.pago||'')+' · '+fm(+x.total||0))).join(' | ')}</p>`:`<p class="note dif">No hay planillas cargadas con periodo ${per}. Cárguelas aquí (las que paga por el operador: Aportes en Línea, SOI, Mi Planilla…).</p>`}
    <div class="scroll" style="max-width:900px"><table><tr><th>Subsistema</th><th class="n">Calculado en la nómina</th><th class="n">Pagado en planillas</th><th class="n">Diferencia</th><th>Estado</th></tr>
    ${cmp.map(([t,c,p])=>{const d=p-c;return`<tr><td>${t}</td><td class="n">${fm(c)}</td><td class="n">${PL.length?fm(p):'—'}</td><td class="n${PL.length&&Math.abs(d)>tol?' dif':''}">${PL.length?fm(d):'—'}</td><td>${!PL.length?'Falta la planilla':Math.abs(d)<=tol?'<b>Cuadra</b>':d>0?'Se pagó más: revise novedades, IBC o intereses de mora':'Se pagó menos: revise IBC, días o empleados que faltan en la planilla'}</td></tr>`}).join('')}</table></div>
    <p class="legend">ICBF y SENA no se comparan porque la planilla no siempre los trae por separado${NOM.d.cfg.exon?'; con la exoneración del art. 114-1 E.T. quedan en cero para quienes ganan menos de 10 salarios mínimos':''}. Diferencias hasta ${fm(tol)} se toman como redondeo (los aportes se redondean a la centena por persona). Los intereses de mora de la planilla no entran en la comparación.</p>`:'');
  /* 4. provisiones */
  $('#nm-prov').innerHTML=vacio+(L.length?`<p class="note">Provisiones del mes sobre el pago del paso 3. Cesantías 8,33 % (CST art. 249), intereses 1 % mensual sobre las cesantías (Ley 52 de 1975), prima 8,33 % (CST art. 306) sobre salario, recargos y auxilio de transporte; vacaciones 4,17 % sobre el salario (CST art. 186). El salario integral no causa cesantías, intereses ni prima.</p>
    <div class="scroll" style="max-width:980px"><table><tr><th>Empleado</th><th class="n">Cesantías</th><th class="n">Intereses</th><th class="n">Prima</th><th class="n">Vacaciones</th><th class="n">Total</th></tr>
    ${L.map(x=>`<tr><td>${esc(x.e.nom)}${x.e.tipo==='integral'?' <small>integral</small>':''}</td><td class="n">${fm(x.pr.ces)}</td><td class="n">${fm(x.pr.int)}</td><td class="n">${fm(x.pr.prima)}</td><td class="n">${fm(x.pr.vac)}</td><td class="n"><b>${fm(x.tpr)}</b></td></tr>`).join('')}
    <tr class="tot"><td>Total</td><td class="n">${fm(S2(x=>x.pr.ces))}</td><td class="n">${fm(S2(x=>x.pr.int))}</td><td class="n">${fm(S2(x=>x.pr.prima))}</td><td class="n">${fm(S2(x=>x.pr.vac))}</td><td class="n">${fm(S2(x=>x.tpr))}</td></tr></table></div>`:'');
  /* 5. cuentas PUC */
  const C=NOMCTA,inp=(k,w)=>`<input class="v" style="text-align:left;width:${w}px" data-nmcta="${k}" value="${esc(C[k])}" inputmode="numeric"${String(C[k]).length>=4?' data-pl="1" autocomplete="off"':''}>`;
  $('#nm-cta').innerHTML=`<p class="note">Cuentas con las que se arma el comprobante de nómina. Gastos: el código se forma con la cuenta del área del empleado (5105 administración, 5205 ventas, 7205 costo) más los dos dígitos de la subcuenta. Pasivos: la cuenta completa. Los cambios se guardan para esta empresa y valen para los meses que vuelva a pasar al libro.</p>
    <div class="scroll" style="max-width:1000px"><table><tr><th>Concepto (gasto)</th><th>Subcuenta</th><th>Administración</th><th>Ventas</th><th>Costo</th></tr>
    ${NCG.map(([k,t])=>`<tr><td>${t}</td><td>${inp(k,56)}</td>${['5105','5205','7205'].map(p=>`<td>${p+C[k]} <small>${esc(ncNom(p+C[k])||'No está en el plan')}</small></td>`).join('')}</tr>`).join('')}</table></div>
    <div class="scroll" style="max-width:1000px;margin-top:12px"><table><tr><th>Concepto (pasivo)</th><th>Cuenta</th><th>Nombre en el plan</th></tr>
    ${NCP.map(([k,t])=>`<tr><td>${t}</td><td>${inp(k,90)}</td><td><small>${esc(ncNom(C[k])||'No está en el plan')}</small></td></tr>`).join('')}</table></div>
    <div class="row"><button class="sm" id="nmctares">Volver a las cuentas sugeridas</button></div><p class="note" id="nmctamsg"></p>`;
  /* 6. pasar al libro */
  let lh='';if(L.length){const lin=nomLineas(L),G={};for(const l of lin){const g=G[l[0]]||(G[l[0]]={d:0,c:0,t:l[4]});g.d+=l[2];g.c+=l[3]}
    const td=lin.reduce((a,l)=>a+l[2],0),tc=lin.reduce((a,l)=>a+l[3],0),o=LIB.ok&&LIB.k===ldK()?LIB.comps.find(y=>y.k==='NOM|'+S.anio+'-'+mm(MESV)&&!y.anu):null;
    lh=`<p class="note">${o?`Ya está en el libro como <b>${o.t}-${o.n}</b>. Si cambió algo en los pasos anteriores, vuelva a pasarla y el comprobante se actualiza (no se duplica).`:'Todavía no está en el libro diario.'} Vista previa del comprobante NM de ${MESL[MESV]}, agrupado por cuenta (en el libro queda por tercero):</p>
    <div class="scroll" style="max-width:900px"><table><tr><th>Cuenta</th><th>Nombre</th><th class="n">Débito</th><th class="n">Crédito</th></tr>
    ${Object.keys(G).sort().map(c=>`<tr><td>${c}</td><td>${esc(ncNom(c)||G[c].t)}</td><td class="n">${G[c].d?fm(G[c].d):''}</td><td class="n">${G[c].c?fm(G[c].c):''}</td></tr>`).join('')}
    <tr class="tot"><td colspan="2">Total ${Math.abs(td-tc)<0.01?'· cuadra':'· NO cuadra'}</td><td class="n">${fm(td)}</td><td class="n">${fm(tc)}</td></tr></table></div>
    <div class="row"><button class="pri" id="nmlib2">${o?'Actualizar el comprobante en el libro':'Pasar al libro diario'}</button></div><p class="note" id="nmlibmsg"></p>`}
  $('#nm-lib').innerHTML=vacio+lh}
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.closest||!t.closest('#v-nomina'))return;
  if(t.id==='nmpila'&&t.files.length){const f=[...t.files];t.value='';$('#nmpilamsg').textContent='Leyendo planillas…';await readPILA(f);const m=$('#ssmsg');const tx=((m&&m.textContent)||'Planillas cargadas.')+` El borrador aparece en el mes del periodo de pensión de la planilla (ahora está en ${MESL[MESV]}).`;await renderNom();const z=$('#nmpilamsg');if(z)z.textContent=tx;return}
  if(t.dataset.nmcta){const k=t.dataset.nmcta,v=t.value.replace(/\D/g,'');const need=NOMCTA0[k].length;if(v.length!==need){$('#nmctamsg').textContent=`Escriba ${need} dígitos.`;renderNom();return}
    NOM.d.cfg.ctas=NOM.d.cfg.ctas||{};if(v===NOMCTA0[k])delete NOM.d.cfg.ctas[k];else NOM.d.cfg.ctas[k]=v;await nomSaveD();renderNom().then(()=>{const m=$('#nmctamsg');if(m)m.textContent='Cuenta guardada.'})}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='nmctares'){if(!(await ask('¿Volver a las cuentas sugeridas para la nómina de esta empresa?')))return;delete NOM.d.cfg.ctas;await nomSaveD();renderNom();return}
  if(b.id==='nmlib2'){await nomLibro();const m=$('#nmmsg');await renderNom();const x=$('#nmlibmsg');if(x&&m)x.textContent=m.textContent}});

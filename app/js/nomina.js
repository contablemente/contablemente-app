/* Contablemente App · Tareas 32 a 34: nómina básica mensual.
   32: empleados y parámetros del año. 33: liquidación del mes. 34: provisiones y comprobante NM en el libro diario.
   Base: empresas/{nit}/nomina/datos = {json: {emps: [...], cfg: {...}}}   empresas/{nit}/nomina/{año}-{mm} = {json: {rows: {idEmpleado: novedades}}}
   No envía nada a la DIAN (la nómina electrónica está en "Por ahora no" del PRD). */
const NOMP={
  2026:{smmlv:1750905,aux:249095,verif:'2026-12-09',src:'Salario mínimo: Decreto 1469 de 2025 (suspendido y repuesto; el Decreto 0159 de 2026 lo fijó de forma transitoria por el mismo valor). Auxilio de transporte: Decreto 1470 de 2025. Jornada: Ley 2101 de 2021 (44 h hasta el 14 de julio, 42 h desde el 15 de julio de 2026). Recargo dominical y festivo: Ley 2466 de 2025 (80 % hasta junio, 90 % desde el 1 de julio de 2026). Jornada nocturna desde las 7:00 p. m.: Ley 2466 de 2025.',
    horas:m=>m<=6?220:210,dom:m=>m<=6?0.80:0.90},
  2025:{smmlv:1423500,aux:200000,verif:'2026-12-09',src:'Salario mínimo: Decreto 1572 de 2024. Auxilio de transporte: Decreto 1573 de 2024. Jornada: Ley 2101 de 2021 (46 h hasta el 14 de julio, 44 h desde el 15 de julio de 2025). Recargo dominical: Ley 2466 de 2025 (75 % hasta junio, 80 % desde el 1 de julio de 2025).',
    horas:m=>m<=6?230:220,dom:m=>m<=6?0.75:0.80}};
const NOMF={noct:0.35,hed:0.25,hen:0.75,sal:0.04,pen:0.04,salE:0.085,penE:0.12,caja:0.04,icbf:0.03,sena:0.02,ces:0.0833,int:0.01,prima:0.0833,vac:0.0417,arl:{1:0.00522,2:0.01044,3:0.02436,4:0.0435,5:0.0696}};
const NOMCTA={sueldo:'06',extra:'15',aux:'27',ces:'30',int:'33',prima:'36',vac:'39',arl:'68',salud:'69',pen:'70',caja:'72',icbf:'75',sena:'78',
  pagar:'250505',pSalud:'237005',pPen:'238030',pArl:'237006',pPara:'237010',ret:'236505',otras:'238095',pCes:'261005',pInt:'261010',pVac:'261015',pPrima:'261020'};
const NOV=[['dias','Días',30],['hed','HE diurnas'],['hen','HE nocturnas'],['rn','Recargo nocturno (h)'],['rd','Dominical/festivo diurno (h)'],['rnd','Dominical/festivo nocturno (h)'],['hedd','HE dominical diurna'],['hend','HE dominical nocturna'],['otrs','Otros salariales $'],['otrn','Otros no salariales $'],['ret','Retención $'],['ded','Otras deducciones $']];
let NOM={k:'',d:{emps:[],cfg:{exon:true}},m:{},ok:false},NTAB='mes';
const NDP=n=>'empresas/'+n+'/nomina/datos',NMP=(n,a,m)=>'empresas/'+n+'/nomina/'+a+'-'+mm(m);
const npar=()=>NOMP[S.anio]||null,c100=v=>v>0?Math.ceil(v/100)*100:0,r0=v=>Math.round(v||0);
async function nomLoad(){const n=S.cfg.nit,k=n+'|'+S.anio;if(NOM.k!==k){NOM={k,d:{emps:[],cfg:{exon:true}},m:{},ok:false};
    if(db){try{const x=await dget(NDP(n));if(x&&x.json)NOM.d=JSON.parse(x.json)}catch(e){}}else NOM.d=lsGet('rst-nom-'+n)||NOM.d;NOM.d.cfg=NOM.d.cfg||{exon:true};NOM.ok=true}
  if(!NOM.m[MESV]){let r={rows:{}};if(db){try{const x=await dget(NMP(n,S.anio,MESV));if(x&&x.json)r=JSON.parse(x.json)}catch(e){}}else r=lsGet('rst-nomm-'+n+'-'+S.anio+'-'+MESV)||r;NOM.m[MESV]=r}}
async function nomSaveD(){const n=S.cfg.nit;if(!db){lsSet('rst-nom-'+n,NOM.d);return true}try{await db.doc(NDP(n)).set({json:JSON.stringify(NOM.d),at:Date.now()});return true}catch(e){st('No se pudo guardar la nómina en línea');return false}}
async function nomSaveM(){const n=S.cfg.nit,r=NOM.m[MESV];if(!db){lsSet('rst-nomm-'+n+'-'+S.anio+'-'+MESV,r);return true}try{await db.doc(NMP(n,S.anio,MESV)).set({json:JSON.stringify(r),at:Date.now()});return true}catch(e){st('No se pudo guardar la nómina en línea');return false}}
/* empleados activos en el mes */
const nomActivos=()=>{const i=S.anio+'-'+mm(MESV)+'-31',f=S.anio+'-'+mm(MESV)+'-01';return NOM.d.emps.filter(e=>(!e.ing||e.ing<=i)&&(!e.ret||e.ret>=f))};
function nomDiasDef(e){let d=30;const ym=S.anio+'-'+mm(MESV);if(e.ing&&e.ing.slice(0,7)===ym)d=Math.min(d,31-+e.ing.slice(8,10));if(e.ret&&e.ret.slice(0,7)===ym)d=Math.min(d,Math.min(30,+e.ret.slice(8,10)));return Math.max(0,d)}
/* liquidación de un empleado en el mes */
function nomLiq(e,nv){const P=npar();if(!P)return null;const F=NOMF,m=MESV,sal=+e.sal||0,int=e.tipo==='integral',dias=nv.dias!==undefined&&nv.dias!==''?+nv.dias:nomDiasDef(e);
  const hv=sal/P.horas(m),dom=P.dom(m),h=k=>+nv[k]||0,min=P.smmlv;
  const bas=r0(sal/30*dias),ext={hed:r0(hv*(1+F.hed)*h('hed')),hen:r0(hv*(1+F.hen)*h('hen')),rn:r0(hv*F.noct*h('rn')),rd:r0(hv*dom*h('rd')),rnd:r0(hv*(dom+F.noct)*h('rnd')),hedd:r0(hv*(1+dom+F.hed)*h('hedd')),hend:r0(hv*(1+dom+F.hen)*h('hend'))};
  const tex=Object.values(ext).reduce((a,v)=>a+v,0),otrs=r0(+nv.otrs||0),otrn=r0(+nv.otrn||0),salarial=bas+tex+otrs;
  const aux=!int&&sal<=2*min&&e.aux!=='no'?r0(P.aux/30*dias):0,dev=salarial+aux+otrn;
  const exc=r0(Math.max(0,otrn-0.4*(salarial+otrn)));let ibc=(int?salarial*0.7:salarial)+exc;ibc=Math.min(Math.max(ibc,dias?min/30*dias:0),25*min);ibc=r0(ibc);
  const q=dias?ibc*30/dias/min:0,fspP=q>=4?(q>=20?0.02:q>=19?0.018:q>=18?0.016:q>=17?0.014:q>=16?0.012:0.01):0;
  const dSal=c100(ibc*F.sal),dPen=c100(ibc*F.pen),dFsp=c100(ibc*fspP),ret=r0(+nv.ret||0),ded=r0(+nv.ded||0),tded=dSal+dPen+dFsp+ret+ded;
  const exo=!!NOM.d.cfg.exon&&salarial<10*min;
  const ap={salud:exo?0:c100(ibc*F.salE),pen:c100(ibc*F.penE),arl:c100(ibc*(F.arl[e.arl||1]||F.arl[1])),caja:c100(ibc*F.caja),icbf:exo?0:c100(ibc*F.icbf),sena:exo?0:c100(ibc*F.sena)};
  const bp=salarial+aux,pr=int?{ces:0,int:0,prima:0,vac:r0(bas*F.vac)}:{ces:r0(bp*F.ces),int:r0(bp*F.int),prima:r0(bp*F.prima),vac:r0(bas*F.vac)};
  return{e,dias,bas,ext,tex,otrs,otrn,aux,dev,ibc,exc,dSal,dPen,dFsp,ret,ded,tded,neto:dev-tded,ap,tap:Object.values(ap).reduce((a,v)=>a+v,0),pr,tpr:Object.values(pr).reduce((a,v)=>a+v,0),exo}}
/* comprobante NM: gasto por centro (5105 administración, 5205 ventas, 7205 costo) */
function nomLineas(L){const C=NOMCTA,lin=[],add=(c,t,d,cr,det)=>{if(d||cr)lin.push([c,t,rr2(d||0),rr2(cr||0),det])};
  for(const x of L){const e=x.e,pf=e.cc==='ventas'?'5205':e.cc==='costo'?'7205':'5105',id=idN(e.id),g=s=>pf+C[s];
    add(g('sueldo'),id,x.bas+x.otrs,0,'Sueldo');add(g('extra'),id,x.tex,0,'Horas extras y recargos');add(g('aux'),id,x.aux+x.otrn,0,'Auxilio de transporte y no salariales');
    add(g('ces'),id,x.pr.ces,0,'Cesantías');add(g('int'),id,x.pr.int,0,'Intereses sobre cesantías');add(g('prima'),id,x.pr.prima,0,'Prima de servicios');add(g('vac'),id,x.pr.vac,0,'Vacaciones');
    add(g('salud'),idN(e.eps)||id,x.ap.salud,0,'Aporte salud empleador');add(g('pen'),idN(e.afp)||id,x.ap.pen,0,'Aporte pensión empleador');add(g('arl'),idN(NOM.d.cfg.arlNit)||id,x.ap.arl,0,'ARL');
    add(g('caja'),idN(NOM.d.cfg.cajaNit)||id,x.ap.caja,0,'Caja de compensación');add(g('icbf'),id,x.ap.icbf,0,'ICBF');add(g('sena'),id,x.ap.sena,0,'SENA');
    add(C.pagar,id,0,x.neto,'Neto a pagar');add(C.pSalud,idN(e.eps)||id,0,x.dSal+x.ap.salud,'Salud por pagar');add(C.pPen,idN(e.afp)||id,0,x.dPen+x.dFsp+x.ap.pen,'Pensión y FSP por pagar');
    add(C.pArl,idN(NOM.d.cfg.arlNit)||id,0,x.ap.arl,'ARL por pagar');add(C.pPara,idN(NOM.d.cfg.cajaNit)||id,0,x.ap.caja+x.ap.icbf+x.ap.sena,'Caja, ICBF y SENA por pagar');
    add(C.ret,id,0,x.ret,'Retención en la fuente');add(C.otras,id,0,x.ded,'Otras deducciones');
    add(C.pCes,id,0,x.pr.ces,'Provisión cesantías');add(C.pInt,id,0,x.pr.int,'Provisión intereses');add(C.pPrima,id,0,x.pr.prima,'Provisión prima');add(C.pVac,id,0,x.pr.vac,'Provisión vacaciones')}
  return lin}
const nomRes=()=>nomActivos().map(e=>nomLiq(e,(NOM.m[MESV].rows||{})[e.id]||{})).filter(Boolean);
async function nomLibro(){const msg=$('#nmmsg'),L=nomRes().filter(x=>x.dias>0||x.dev);if(!L.length){msg.textContent='No hay empleados con nómina en el mes.';return}
  if(typeof mesCerrado==='function'&&mesCerrado(MESV)){msg.textContent='El mes está cerrado.';return}
  const[n,a]=[S.cfg.nit,S.anio];if(LIB.k!==ldK()||!LIB.ok)await loadLibro(n,a,MESV);const lin=nomLineas(L),T=ldTot({l:lin});
  if(Math.abs(T.d-T.c)>=1){msg.textContent=`El asiento no cuadra (${fm(T.d)} contra ${fm(T.c)}). Revise los valores.`;return}
  const last=new Date(a,MESV,0).getDate(),k='NOM|'+a+'-'+mm(MESV),o=LIB.comps.find(x=>x.k===k&&!x.anu),f=a+'-'+mm(MESV)+'-'+last;
  if(o){o.l=lin;o.f=f;o.ed=(o.ed||[]).concat({at:Date.now(),por:ME.id||'',nom:1})}
  else{let num;try{num=await nextNum('NM')}catch(e){msg.textContent='No se pudo obtener el número del comprobante.';return}
    LIB.comps.push({id:'NM-'+num+'-'+Date.now().toString(36),t:'NM',n:num,f,ter:'',det:`Nómina de ${MESL[MESV]} de ${a}`,l:lin,k,src:'nomina',por:ME.id||'',at:Date.now()})}
  const ok=await saveLibro(),x=LIB.comps.find(y=>y.k===k&&!y.anu);msg.textContent=ok?`${o?'Se actualizó':'Se creó'} ${x.t}-${x.n} con ${lin.length} líneas: débitos y créditos ${fm(T.d)}.`:'No se pudo guardar en el libro.'}
/* ---------- vista ---------- */
async function renderNom(){if(VIEW!=='nomina'||!$('#v-nomina'))return;if(!BASEP){loadBase().then(x=>{if(x)renderNom()});return}
  const k=S.cfg.nit+'|'+S.anio+'|'+MESV;await nomLoad();if(VIEW!=='nomina'||k!==S.cfg.nit+'|'+S.anio+'|'+MESV)return;const P=npar();
  document.querySelectorAll('[data-ntab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ntab===NTAB)));
  for(const t of ['mes','emp','par','pago','ssn','prov','cta','lib'])if($('#nm-'+t))$('#nm-'+t).hidden=NTAB!==t;$('#nmmes').textContent=MESL[MESV]+' de '+S.anio;
  /* parámetros */
  $('#nm-par').innerHTML=P?`<table style="max-width:820px"><tr><th>Parámetro ${S.anio}</th><th class="n">Valor</th></tr>
    <tr><td>Salario mínimo mensual</td><td class="n">${fm(P.smmlv)}</td></tr><tr><td>Auxilio de transporte (hasta 2 salarios mínimos)</td><td class="n">${fm(P.aux)}</td></tr>
    <tr><td>Horas del mes para el valor de la hora en ${esc(MESL[MESV])}</td><td class="n">${P.horas(MESV)}</td></tr><tr><td>Recargo dominical y festivo en ${esc(MESL[MESV])}</td><td class="n">${Math.round(P.dom(MESV)*100)} %</td></tr>
    <tr><td>Recargo nocturno (7:00 p. m. a 6:00 a. m.) · Hora extra diurna · Hora extra nocturna</td><td class="n">35 % · 25 % · 75 %</td></tr>
    <tr><td>Empleado: salud · pensión · Fondo de solidaridad (desde 4 salarios mínimos)</td><td class="n">4 % · 4 % · 1 % a 2 %</td></tr>
    <tr><td>Empleador: pensión · salud · caja · ICBF · SENA</td><td class="n">12 % · 8,5 % · 4 % · 3 % · 2 %</td></tr>
    <tr><td>ARL por clase de riesgo I a V</td><td class="n">0,522 % · 1,044 % · 2,436 % · 4,35 % · 6,96 %</td></tr>
    <tr><td>Provisiones: cesantías · intereses · prima · vacaciones</td><td class="n">8,33 % · 1 % · 8,33 % · 4,17 %</td></tr></table>
    <p class="legend">${esc(P.src)} Verificado el ${esc(P.verif)}. En julio el cambio de jornada es el día 15: si hay horas extras antes de esa fecha, el valor de la hora era con 220 horas.</p>
    <div class="form" style="max-width:900px"><label class="chkl"><input type="checkbox" id="nmexo"${NOM.d.cfg.exon?' checked':''}> Exonerada de salud del empleador, ICBF y SENA para quienes ganan menos de 10 salarios mínimos (art. 114-1 del Estatuto Tributario)</label>
      <label>NIT de la ARL<input id="nmarl" value="${esc(NOM.d.cfg.arlNit||'')}" inputmode="numeric"></label><label>NIT de la caja de compensación<input id="nmcaja" value="${esc(NOM.d.cfg.cajaNit||'')}" inputmode="numeric"></label></div>
    <p class="legend">La exoneración aplica a personas jurídicas y a personas naturales con dos o más empleados, y a los contribuyentes del régimen SIMPLE; no aplica a salarios integrales ni desde 10 salarios mínimos. Confírmela para cada empresa.</p>`
    :`<p class="note dif">No hay parámetros de nómina cargados para ${S.anio}. Pídale a Claude que los verifique y los agregue.</p>`;
  /* empleados */
  const E=NOM.d.emps;
  $('#nm-emp').innerHTML=`<div class="scroll"><table><tr><th>Identificación</th><th>Nombre</th><th>Cargo</th><th>Ingreso</th><th>Retiro</th><th class="n">Salario</th><th>Tipo</th><th>Área</th><th>ARL</th><th>NIT EPS</th><th>NIT pensión</th><th></th></tr>
    ${E.map((e,i)=>{const t=(f,w,x)=>`<input class="v" style="text-align:left;min-width:${w||90}px" data-nmemp="${i}" data-f="${f}" value="${esc(e[f]||'')}"${x||''}>`;
      return`<tr><td>${esc(e.id)}</td><td>${t('nom',180)}</td><td>${t('cargo',110)}</td><td>${t('ing',130,' type="date"')}</td><td>${t('ret',130,' type="date"')}</td><td class="n">${t('sal',110,' inputmode="numeric"')}</td>
      <td><select data-nmemp="${i}" data-f="tipo"><option value="ordinario">Ordinario</option><option value="integral"${e.tipo==='integral'?' selected':''}>Integral</option></select></td>
      <td><select data-nmemp="${i}" data-f="cc">${[['adm','Administración'],['ventas','Ventas'],['costo','Costo']].map(([v,l])=>`<option value="${v}"${(e.cc||'adm')===v?' selected':''}>${l}</option>`).join('')}</select></td>
      <td><select data-nmemp="${i}" data-f="arl">${[1,2,3,4,5].map(c=>`<option value="${c}"${(+e.arl||1)===c?' selected':''}>Clase ${c}</option>`).join('')}</select></td><td>${t('eps',100,' inputmode="numeric"')}</td><td>${t('afp',100,' inputmode="numeric"')}</td>
      <td><button class="sm" data-nmdel="${i}">Quitar</button></td></tr>`}).join('')}</table></div>
    <h3>Agregar empleado</h3><div class="form" style="max-width:1000px"><label>Identificación<input id="nmnid" inputmode="numeric"></label><label>Nombre completo<input id="nmnnom"></label><label>Salario mensual<input id="nmnsal" inputmode="numeric"></label><label>Fecha de ingreso<input id="nmning" type="date"></label></div>
    <div class="row"><button class="pri" id="nmadd">Agregar</button></div>`;
  /* nómina del mes */
  const A=nomActivos(),R=NOM.m[MESV].rows||(NOM.m[MESV].rows={}),Ls=A.map(e=>nomLiq(e,R[e.id]||{})).filter(Boolean);
  if(!P||!A.length){$('#nm-tab').innerHTML='';$('#nm-tot').innerHTML='';$('#nminfo').textContent=P?(E.length?`Ningún empleado activo en ${MESL[MESV]}.`:'Primero agregue los empleados en la pestaña Empleados.'):'';return}
  let h=`<tr><th>Empleado</th>${NOV.map(([,l])=>`<th class="n">${esc(l)}</th>`).join('')}<th class="n">Devengado</th><th class="n">Deducciones</th><th class="n">Neto</th></tr>`;
  for(const x of Ls){const nv=R[x.e.id]||{};h+=`<tr><td>${esc(x.e.nom)}<small>${esc(x.e.id)} · ${fm(x.e.sal)}</small></td>${NOV.map(([k])=>`<td class="n"><input class="v" style="width:${k==='dias'?56:k.length>3?110:64}px" data-nmnov="${esc(x.e.id)}" data-f="${k}" value="${esc(nv[k]??(k==='dias'?x.dias:''))}" inputmode="decimal"></td>`).join('')}
    <td class="n">${fm(x.dev)}</td><td class="n">${fm(x.tded)}</td><td class="n"><b>${fm(x.neto)}</b></td></tr>`}
  const S2=f=>Ls.reduce((a,x)=>a+f(x),0);h+=`<tr class="tot"><td>Total (${Ls.length})</td>${NOV.map(()=>'<td></td>').join('')}<td class="n">${fm(S2(x=>x.dev))}</td><td class="n">${fm(S2(x=>x.tded))}</td><td class="n">${fm(S2(x=>x.neto))}</td></tr>`;
  $('#nm-tab').innerHTML=h;
  const r=(t,v,b)=>`<tr${b?' class="tot"':''}><td>${t}</td><td class="n">${fm(v)}</td></tr>`;
  $('#nm-tot').innerHTML=r('Sueldos (básico y otros salariales)',S2(x=>x.bas+x.otrs))+r('Horas extras y recargos',S2(x=>x.tex))+r('Auxilio de transporte y no salariales',S2(x=>x.aux+x.otrn))+r('Total devengado',S2(x=>x.dev),1)
    +r('Salud y pensión del empleado',S2(x=>x.dSal+x.dPen))+r('Fondo de solidaridad pensional',S2(x=>x.dFsp))+r('Retención y otras deducciones',S2(x=>x.ret+x.ded))+r('Neto a pagar',S2(x=>x.neto),1)
    +r('Aportes del empleador: salud, pensión, ARL',S2(x=>x.ap.salud+x.ap.pen+x.ap.arl))+r('Parafiscales: caja, ICBF, SENA',S2(x=>x.ap.caja+x.ap.icbf+x.ap.sena))+r('Provisiones: cesantías, intereses, prima, vacaciones',S2(x=>x.tpr))
    +r('Costo total de la nómina para la empresa',S2(x=>x.dev+x.tap+x.tpr),1);
  const o=LIB.ok&&LIB.k===ldK()?LIB.comps.find(y=>y.k==='NOM|'+S.anio+'-'+mm(MESV)&&!y.anu):null;
  $('#nminfo').textContent=`${Ls.length} empleados en ${MESL[MESV]}. ${o?`Ya está en el libro como ${o.t}-${o.n}; si cambia algo, vuelva a pasarla y se actualiza.`:'Todavía no está en el libro diario.'} Los aportes se redondean a la centena, como en la planilla PILA.`}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.ntab){NTAB=b.dataset.ntab;renderNom();return}
  if(b.id==='nmadd'){const id=idN($('#nmnid').value),nom=$('#nmnnom').value.trim(),sal=+String($('#nmnsal').value).replace(/\D/g,'');
    if(!id||!nom||!sal){$('#nmmsg').textContent='Escriba identificación, nombre y salario.';return}if(NOM.d.emps.some(x=>x.id===id)){$('#nmmsg').textContent='Ese empleado ya existe.';return}
    NOM.d.emps.push({id,nom,sal,ing:$('#nmning').value||'',tipo:'ordinario',cc:'adm',arl:1});if(typeof terAdd==='function'&&terAdd(id,nom,'n'))saveTer();await nomSaveD();$('#nmmsg').textContent=`Se agregó ${nom}.`;renderNom();return}
  if(b.dataset.nmdel){const i=+b.dataset.nmdel,x=NOM.d.emps[i];if(!(await ask(`¿Quitar a ${x.nom}? Para un retiro normal, mejor ponga la fecha de retiro.`)))return;NOM.d.emps.splice(i,1);await nomSaveD();renderNom();return}
  if(b.id==='nmlib'){nomLibro().then(renderNom);return}
  if(b.id==='nmxls'){nomExcel()}});
document.addEventListener('change',async e=>{const t=e.target;if(!t.closest||!t.closest('#v-nomina'))return;
  if(t.dataset.nmemp!==undefined){const x=NOM.d.emps[+t.dataset.nmemp];let v=t.value.trim();if(t.dataset.f==='sal')v=+v.replace(/\D/g,'')||0;if(['eps','afp'].includes(t.dataset.f))v=idN(v);x[t.dataset.f]=v;await nomSaveD();renderNom();return}
  if(t.dataset.nmnov){if(typeof mesCerrado==='function'&&mesCerrado(MESV)){if(typeof mcMsg==='function')mcMsg();renderNom();return}const R=NOM.m[MESV].rows,id=t.dataset.nmnov,v=t.value.trim();R[id]=R[id]||{};if(v==='')delete R[id][t.dataset.f];else R[id][t.dataset.f]=+v.replace(/\./g,'').replace(',','.')||0;await nomSaveM();
    const a=document.activeElement,s=a&&a.dataset&&a.dataset.nmnov?`[data-nmnov="${a.dataset.nmnov}"][data-f="${a.dataset.f}"]`:null;renderNom().then(()=>{if(s){const z=document.querySelector(s);if(z)z.focus()}});return}
  if(t.id==='nmexo'){NOM.d.cfg.exon=t.checked;await nomSaveD();renderNom();return}if(t.id==='nmarl'||t.id==='nmcaja'){NOM.d.cfg[t.id==='nmarl'?'arlNit':'cajaNit']=idN(t.value);await nomSaveD();return}});
async function nomExcel(){const L=nomRes();if(!L.length||!(await needX()))return;const A=[['Identificación','Nombre','Días','Básico','Extras y recargos','Otros salariales','Auxilio','No salariales','Devengado','IBC','Salud','Pensión','FSP','Retención','Otras deducciones','Neto','Salud empleador','Pensión empleador','ARL','Caja','ICBF','SENA','Cesantías','Intereses','Prima','Vacaciones']];
  for(const x of L)A.push([x.e.id,x.e.nom,x.dias,x.bas,x.tex,x.otrs,x.aux,x.otrn,x.dev,x.ibc,x.dSal,x.dPen,x.dFsp,x.ret,x.ded,x.neto,x.ap.salud,x.ap.pen,x.ap.arl,x.ap.caja,x.ap.icbf,x.ap.sena,x.pr.ces,x.pr.int,x.pr.prima,x.pr.vac]);
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'Nómina');XLSX.writeFile(wb,`Nómina ${S.cfg.razon} ${S.anio}-${mm(MESV)}.xlsx`)}

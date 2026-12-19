/* Contablemente App · Tarea 26: estado de situación financiera y estado de resultados.
   Año actual: saldos iniciales más el libro diario (informes.js). Año anterior: saldos de cierre de cada mes (tarea 16).
   Saldos con signo: positivo débito, negativo crédito. Presentación simplificada por grupos del PUC.
   efCalc() arma los datos (también los usa el paquete del mes, tarea 27) y renderEeff() los muestra. */
const EFC={act:['11','12','13','14'],pas:['21','22','23','24','25','26','28']};let EFD=null;const EFV={ver:'ambos'};
function efSum(rows){const S2=new Map();for(const [c0,,s] of rows){const c=String(c0);for(const n of [1,2,4,6])if(c.length>=n)S2.set(c.slice(0,n),(S2.get(c.slice(0,n))||0)+(+s||0))}return S2}
const efG=(M,k)=>M?(M.get(k)||0):null;
const efRes=M=>M?-(['4','5','6','7'].reduce((a,k)=>a+(M.get(k)||0),0)):null;
const EFER=[['41','Ingresos operacionales',-1],['6','Costo de ventas',1],['7','Costos de producción o de operación',1],['UB','UTILIDAD BRUTA'],['51','Gastos operacionales de administración',1],['52','Gastos operacionales de ventas',1],['UO','UTILIDAD OPERACIONAL'],['42','Ingresos no operacionales',-1],['53','Gastos no operacionales',1],['UAI','UTILIDAD ANTES DE IMPUESTOS'],['54','Impuesto de renta y complementarios',1],['UN','UTILIDAD NETA']];
async function efCalc(){const n=S.cfg.nit,a=S.anio;
  const [Lm,La]=await Promise.all([infSaldos('mes'),infSaldos('acum')]);await loadCie(n,a-1);
  const fin=efSum(La.map(r=>[r.c,r.t,r.fin])),mov=efSum(Lm.map(r=>[r.c,r.t,r.d-r.cr]));
  const P=cieSaldos(MESV),Pa=MESV>1?cieSaldos(MESV-1):null,Pd=cieSaldos(12);
  const pfin=P?efSum(P):null,pdic=Pd?efSum(Pd):null,okPrevMov=!!P&&(MESV===1||!!Pa);
  const pmov=okPrevMov?(()=>{const A=efSum(P),B=Pa?efSum(Pa):new Map(),M=new Map();for(const [k,v] of A)M.set(k,v-(B.get(k)||0));for(const [k,v] of B)if(!A.has(k))M.set(k,-v);return M})():null;
  const grupos=cl=>{const s=new Set();for(const M of [fin,pfin,pdic])if(M)for(const k of M.keys())if(k.length===2&&k[0]===cl)s.add(k);return[...s].sort()};
  /* situación financiera: filas {c, t, v:[actual, mismo mes año anterior, 31 dic año anterior], b: negrilla, h: título} */
  const esf=[],r3=(c,t,sg,f,b)=>esf.push({c,t,b:!!b,v:[f(fin),f(pfin),f(pdic)].map(x=>x===null?null:rr2(sg*x))});
  const sec=(cl,tit,sg,corr)=>{const G=grupos(cl),sum=gs=>M=>M?gs.reduce((s,g)=>s+(M.get(g)||0),0):null;
    if(corr){for(const [lab,gs] of [[tit+' corriente',G.filter(g=>corr.includes(g))],[tit+' no corriente',G.filter(g=>!corr.includes(g))]]){if(!gs.length)continue;for(const g of gs)r3(g,infNom(g),sg,M=>efG(M,g));r3('','Total '+lab.toLowerCase(),sg,sum(gs),1)}}
    else for(const g of G)r3(g,infNom(g),sg,M=>efG(M,g))};
  esf.push({h:'ACTIVO'});sec('1','Activo',1,EFC.act);r3('1','TOTAL ACTIVO',1,M=>efG(M,'1'),1);
  esf.push({h:'PASIVO'});sec('2','Pasivo',-1,EFC.pas);r3('2','TOTAL PASIVO',-1,M=>efG(M,'2'),1);
  esf.push({h:'PATRIMONIO'});sec('3','Patrimonio',-1);r3('','Resultado del ejercicio en curso',1,M=>efRes(M));
  const tpat=M=>M?-(M.get('3')||0)+efRes(M):null;r3('','TOTAL PATRIMONIO',1,tpat,1);r3('','TOTAL PASIVO Y PATRIMONIO',1,M=>M?-(M.get('2')||0)+tpat(M):null,1);
  const dif=rr2((efG(fin,'1')||0)-(-(fin.get('2')||0)+tpat(fin)));
  /* resultados: filas {c, t, v:[mes, mes año anterior, acumulado, acumulado año anterior], b} */
  const calc=M=>{if(!M)return null;const g=c=>M.get(c)||0,o={};o.UB=-g('41')-g('6')-g('7');o.UO=o.UB-g('51')-g('52');o.UAI=o.UO-g('42')-g('53');o.UN=o.UAI-g('54');return o};
  const C4=[mov,pmov,fin,pfin],T4=C4.map(calc),er=[];
  for(const [c,t,sg] of EFER){if(sg===undefined){er.push({c:'',t,b:true,v:T4.map(o=>o?rr2(o[c]):null)});continue}const v=C4.map(M=>M?rr2(sg*(M.get(c)||0)):null);if(v.every(x=>!x))continue;er.push({c,t,b:false,v})}
  const av=[];if(Math.abs(dif)>=1)av.push(`El activo no es igual al pasivo más el patrimonio: diferencia ${fm(dif)}. Revise los saldos iniciales en Informes > Balance de prueba.`);
  if(!P)av.push(`Sin saldos de cierre de ${MESL[MESV]} de ${a-1}: cárguelos en Configuración > Cierres mensuales del año anterior para ver el comparativo.`);else if(!okPrevMov)av.push(`Para el resultado del mes de ${a-1} hace falta también ${MESL[MESV-1]} de ${a-1}.`);
  if(!SAL)av.push('No hay saldos iniciales del año cargados.');
  return{anio:a,mes:MESV,esf,er,dif,av,prev:!!P}}
async function renderEeff(){if(VIEW!=='eeff'||!$('#v-eeff'))return;if(!BASEP){loadBase().then(x=>{if(x)renderEeff()});return}
  $('#efinfo').textContent='Calculando…';const k=S.cfg.nit+'|'+S.anio+'|'+MESV,D=await efCalc();if(VIEW!=='eeff'||k!==S.cfg.nit+'|'+S.anio+'|'+MESV)return;
  const a=D.anio,ya=a-1,L=MESL[MESV],v=x=>x===null||x===undefined?'':fm(x),pct=(x,y)=>x===null||y===null||!y?'':((x-y)/Math.abs(y)*100).toLocaleString('es-CO',{maximumFractionDigits:1})+'%';
  let h=`<tr><th>Cuenta</th><th>Concepto</th><th class="n">${esc(L)} ${a}</th><th class="n">${esc(L)} ${ya}</th><th class="n">Variación</th><th class="n">31 dic ${ya}</th></tr>`;
  for(const r of D.esf){if(r.h){h+=`<tr><td colspan="6"><b>${esc(r.h)}</b></td></tr>`;continue}
    h+=`<tr${r.b?' class="tot"':''}><td class="cas">${esc(r.c)}</td><td>${r.b?'<b>'+esc(r.t)+'</b>':esc(r.t)}</td><td class="n">${v(r.v[0])}</td><td class="n">${v(r.v[1])}</td><td class="n">${r.v[0]!==null&&r.v[1]!==null?fm(r.v[0]-r.v[1]):''}</td><td class="n">${v(r.v[2])}</td></tr>`}
  $('#efesf').innerHTML=h;
  const sel=EFV.ver==='mes'?[0,1,2]:EFV.ver==='acum'?[3,4,5]:[0,1,2,3,4,5],hd=[`${esc(L)} ${a}`,`${esc(L)} ${ya}`,'Var. %',`Ene-${esc(MES[MESV])} ${a}`,`Ene-${esc(MES[MESV])} ${ya}`,'Var. %'];
  let e=`<tr><th>Cuenta</th><th>Concepto</th>${sel.map(i=>`<th class="n">${hd[i]}</th>`).join('')}</tr>`;
  for(const r of D.er){const x=r.v,C2=[v(x[0]),v(x[1]),pct(x[0],x[1]),v(x[2]),v(x[3]),pct(x[2],x[3])];
    if(!r.b&&sel.every(i=>!x[[0,1,0,2,3,2][i]]))continue;
    e+=`<tr${r.b?' class="tot"':''}><td class="cas">${esc(r.c)}</td><td>${r.b?'<b>'+esc(r.t)+'</b>':esc(r.t)}</td>${sel.map(i=>`<td class="n">${C2[i]}</td>`).join('')}</tr>`}
  $('#efer').innerHTML=e;
  $('#efinfo').innerHTML=(Math.abs(D.dif)<1?'Activo = pasivo + patrimonio. ':'')+D.av.map(t=>t.startsWith('El activo')?`<span class="dif">${esc(t)}</span>`:esc(t)).join(' ');
  $('#efper').textContent=`${L} de ${a}`;$('#efniif').textContent=FICHA&&FICHA.niif?NIIF[FICHA.niif]:'Grupo NIIF sin definir (Configuración > Ficha)';
  EFD={esf:$('#efesf'),er:$('#efer')}}
async function eeffExcel(){const m=$('#efmsg');if(!EFD){m.textContent='Abra primero los estados.';return}if(!(await needX())){m.textContent='No cargó el lector de Excel.';return}
  const wb=XLSX.utils.book_new(),num=s=>{const t=String(s).trim();if(!/^-?\$?[\d.]+(,\d+)?$/.test(t.replace(/\s/g,'')))return t;const neg=t.includes('-');const v=+t.replace(/[^\d,]/g,'').replace(',','.');return neg?-v:v};
  for(const [nm,tb] of [['Situación financiera',EFD.esf],['Resultados',EFD.er]]){const A=[...tb.querySelectorAll('tr')].map(r=>[...r.children].map((c,i)=>i>1&&!/%$/.test(c.textContent)?num(c.textContent):c.textContent.trim()));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([[S.cfg.razon],[`NIT ${S.cfg.nit}`],[`${nm} · ${MESL[MESV]} de ${S.anio}`],[],...A]),nm)}
  XLSX.writeFile(wb,`Estados financieros ${S.cfg.razon} ${S.anio}-${mm(MESV)}.xlsx`);m.textContent='Excel descargado.'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&b.id==='efxls')eeffExcel()});
document.addEventListener('change',e=>{if(e.target.id==='efver'){EFV.ver=e.target.value;renderEeff()}});

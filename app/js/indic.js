/* Tarea 37: indicadores financieros del juego fijo, al corte del mes y acumulados, frente al mismo corte del año anterior.
   Saldos de balance al corte; resultados acumulados del año y del mes. Año anterior: saldos de cierre mensuales cargados
   (Configuración › Cierres mensuales del año anterior). El pasivo de los grupos 21 a 28 se toma como corriente, igual que en los estados financieros. */
function inBal(rows){const M=new Map();for(const[c,,s]of rows){const k=String(c);M.set(k,(M.get(k)||0)+(+s||0))}
  const P=pre=>{let s=0;for(const[c,v]of M)if(pre.some(p=>c.startsWith(p)))s+=v;return s};
  const ing=-P(['41']),cost=P(['6','7']),gop=P(['51','52']),un=-P(['4','5','6','7']);
  return{ac:P(['11','12','13','14']),inv:P(['14']),cxc:P(['13']),act:P(['1']),pc:-P(['21','22','23','24','25','26','28']),pas:-P(['2']),cxp:-P(['22']),pat:-P(['3'])+un,ing,cost,ub:ing-cost,uo:ing-cost-gop,un}}
async function inDatos(){const m=MESV,act=(await infSaldos('acum')).map(r=>[r.c,r.t,r.fin]),mes=(await infSaldos('mes')).map(r=>[r.c,r.t,r.d-r.cr]);
  let ant=null,antMes=null;try{await loadCie(S.cfg.nit,S.anio-1);const a=cieSaldos(m),b=m>1?cieSaldos(m-1):[];if(a){ant=a;if(b){const D=new Map();for(const[c,t,s]of a)D.set(c+'|'+t,[c,t,s]);for(const[c,t,s]of b){const x=D.get(c+'|'+t)||[c,t,0];x[2]-=s;D.set(c+'|'+t,x)}antMes=[...D.values()]}}}catch(e){}
  return{A:inBal(act),M:inBal(mes),P:ant?inBal(ant):null,PM:antMes?inBal(antMes):null,m}}
const IND=[
  ['liq','Razón corriente','Activo corriente ÷ pasivo corriente','x',D=>D.pc?D.ac/D.pc:null,1,'b'],
  ['acida','Prueba ácida','(Activo corriente − inventarios) ÷ pasivo corriente','x',D=>D.pc?(D.ac-D.inv)/D.pc:null,1,'b'],
  ['ct','Capital de trabajo','Activo corriente − pasivo corriente','$',D=>D.ac-D.pc,1,'b'],
  ['end','Endeudamiento','Pasivo total ÷ activo total','%',D=>D.act?D.pas/D.act*100:null,-1,'b'],
  ['mb','Margen bruto','Utilidad bruta ÷ ingresos operacionales','%',D=>D.ing?D.ub/D.ing*100:null,1,'r'],
  ['mo','Margen operacional','Utilidad operacional ÷ ingresos operacionales','%',D=>D.ing?D.uo/D.ing*100:null,1,'r'],
  ['mn','Margen neto','Utilidad neta ÷ ingresos operacionales','%',D=>D.ing?D.un/D.ing*100:null,1,'r'],
  ['roa','Rentabilidad del activo','Utilidad neta del año ÷ activo total','%',D=>D.act?D.un/D.act*100:null,1,'a'],
  ['roe','Rentabilidad del patrimonio','Utilidad neta del año ÷ patrimonio','%',D=>D.pat?D.un/D.pat*100:null,1,'a'],
  ['rcar','Días de cartera','Deudores ÷ ingresos del año × días transcurridos','d',(D,m)=>D.ing?D.cxc/D.ing*m*30:null,-1,'a'],
  ['rpro','Días de proveedores','Proveedores ÷ costo de ventas del año × días transcurridos','d',(D,m)=>D.cost?D.cxp/D.cost*m*30:null,0,'a']];
const inFmt=(v,u)=>v===null||v===undefined||!isFinite(v)?'—':u==='$'?fm(v):u==='%'?v.toLocaleString('es-CO',{maximumFractionDigits:1})+' %':u==='d'?Math.round(v)+' días':v.toLocaleString('es-CO',{maximumFractionDigits:2});
async function inCalc(){const D=await inDatos();return IND.map(([id,n,f,u,fn,mejor,tipo])=>{const a=fn(D.A,D.m),p=D.P?fn(D.P,D.m):null,ms=tipo==='r'?fn(D.M,1):null,pm=tipo==='r'&&D.PM?fn(D.PM,1):null;return{id,n,f,u,a,p,ms,pm,mejor,tipo}})}
async function renderIndic(){if(VIEW!=='indic'||!$('#v-indic')||!S||!S.cfg)return;const L=await inCalc();if(VIEW!=='indic')return;const m=MESV;
  $('#ininfo').textContent=`Corte: ${MESL[m]} de ${S.anio}. Frente al mismo corte de ${S.anio-1}${L.some(x=>x.p!==null)?'':' (no hay saldos de cierre de ese año cargados en Configuración › Cierres mensuales del año anterior)'}.`;
  const tend=x=>{if(x.a===null||x.p===null||!x.mejor)return'';const up=x.a>x.p,bien=x.mejor>0?up:!up;return Math.abs(x.a-x.p)<1e-9?'':`<span class="${bien?'':'dif'}">${up?'▲':'▼'} ${bien?'mejora':'empeora'}</span>`};
  $('#intab').innerHTML=`<tr><th>Indicador</th><th>Cómo se calcula</th><th class="n">${MESL[m]} ${S.anio} (acumulado)</th><th class="n">Mismo corte ${S.anio-1}</th><th>Tendencia</th><th class="n">Solo ${MESL[m]}</th><th class="n">${MESL[m]} ${S.anio-1}</th></tr>`
    +L.map(x=>`<tr><td><b>${esc(x.n)}</b></td><td class="legend">${esc(x.f)}</td><td class="n">${inFmt(x.a,x.u)}</td><td class="n">${inFmt(x.p,x.u)}</td><td>${tend(x)}</td><td class="n">${x.tipo==='r'?inFmt(x.ms,x.u):''}</td><td class="n">${x.tipo==='r'?inFmt(x.pm,x.u):''}</td></tr>`).join('')}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b||b.id!=='inxls')return;const L=await inCalc();if(!(await needX()))return;
  const A=[['Indicador','Cómo se calcula',`${MESL[MESV]} ${S.anio}`,`${MESL[MESV]} ${S.anio-1}`,`Solo ${MESL[MESV]}`],...L.map(x=>[x.n,x.f,x.a,x.p,x.tipo==='r'?x.ms:''])];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'Indicadores');XLSX.writeFile(wb,`Indicadores ${S.cfg.razon} ${S.anio}-${mm(MESV)}.xlsx`)});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderIndic()}catch(e){}return r}}
/* el paquete del mes lleva presupuesto e indicadores al portal */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);try{P.ppto=await ppResumen()}catch(e){}try{P.indic=(await inCalc()).map(x=>({n:x.n,u:x.u,a:x.a,p:x.p,mejor:x.mejor}))}catch(e){}return P}},0);

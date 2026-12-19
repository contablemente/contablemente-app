/* Tarea 49: estado de cambios en el patrimonio y estado de flujos de efectivo (método indirecto), de enero al mes del encabezado.
   Sale de los saldos iniciales y del libro. Flujo: cada cuenta distinta de efectivo (11) aporta el cambio de su saldo con signo contrario;
   la suma de las tres actividades es igual al cambio del efectivo. Las depreciaciones y deterioros (1592, 1597, 1598, 1599, 1399, 1499)
   se suman a la utilidad dentro de la operación. */
let EF2={tab:'pat'};
const EFPAT=[['31','Capital social'],['32','Superávit de capital'],['33','Reservas'],['34','Revalorización del patrimonio'],['35','Dividendos o participaciones decretados'],['36','Resultados del ejercicio'],['37','Resultados de ejercicios anteriores'],['38','Superávit por valorizaciones']];
async function ef2Calc(){const R=await infSaldos('acum'),G=new Map(),add=(k,ini,fin)=>{const o=G.get(k)||{ini:0,fin:0};o.ini+=ini;o.fin+=fin;G.set(k,o)};
  for(const r of R){const c=String(r.c);add(c,r.ini,r.fin)}
  const sum=(f)=>{let ini=0,fin=0;for(const[c,o]of G)if(f(c)){ini+=o.ini;fin+=o.fin}return{ini,fin,d:fin-ini}};
  const un=-sum(c=>/^[4567]/.test(c)).d;
  /* patrimonio: saldos crédito como positivos */
  const pat=EFPAT.map(([g,n])=>{const s=sum(c=>c.startsWith(g));let aum=0,dis=0;for(const r of R)if(String(r.c).startsWith(g)){aum+=r.cr;dis+=r.d}return{g,n,ini:-s.ini,aum,dis,fin:-s.fin}}).filter(x=>x.ini||x.fin||x.aum||x.dis);
  pat.push({g:'UE',n:'Utilidad o pérdida del periodo (aún sin trasladar)',ini:0,aum:un>0?un:0,dis:un<0?-un:0,fin:un});
  /* flujo */
  const AJ=/^(1592|1597|1598|1599|1399|1499)/,OP=/^(13|14|17|22|23|24|25|26|27|28|19)/,INV=/^(12|15|16|18)/,FIN=/^(21|3)/;
  const cat=c=>/^11/.test(c)?'caja':/^[4567]/.test(c)?'res':AJ.test(c)?'aj':OP.test(c)?'op':INV.test(c)?'inv':FIN.test(c)?'fin':'op';
  const L={op:[],inv:[],fin:[]},grp=c=>c.slice(0,4),acc=new Map();
  for(const[c,o]of G){const k=cat(c);if(k==='caja'||k==='res')continue;const key=k+'|'+grp(c),v=-(o.fin-o.ini);acc.set(key,(acc.get(key)||0)+v)}
  let dep=0;for(const[key,v]of acc){const[k,g]=key.split('|');if(k==='aj'){dep+=v;continue}if(Math.abs(v)<1)continue;L[k].push({g,n:typeof infNom==='function'?infNom(g):g,v})}
  for(const k in L)L[k].sort((a,b)=>a.g.localeCompare(b.g));
  const tot=k=>L[k].reduce((a,x)=>a+x.v,0),caja=sum(c=>/^11/.test(c));
  const op=un+dep+tot('op'),inv=tot('inv'),fin=tot('fin');return{pat,un,dep,L,op,inv,fin,caja,dif:rr2(op+inv+fin-caja.d)}}
async function renderEf2(){if(VIEW!=='eeffx'||!$('#v-eeffx')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderEf2()});return}
  const D=await ef2Calc();if(VIEW!=='eeffx')return;const m=MESV,per=`Enero a ${MESL[m]} de ${S.anio}`;
  document.querySelectorAll('[data-ef2]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ef2===EF2.tab)));
  $('#ef2pat').hidden=EF2.tab!=='pat';$('#ef2flu').hidden=EF2.tab!=='flu';$('#ef2info').textContent=per+'. Cifras del libro y de los saldos iniciales.';
  const T=k=>D.pat.reduce((a,x)=>a+x[k],0);
  $('#ef2pt').innerHTML=`<tr><th>Concepto</th><th class="n">Saldo al 1 de enero</th><th class="n">Aumentos</th><th class="n">Disminuciones</th><th class="n">Saldo al corte</th></tr>`
    +D.pat.map(x=>`<tr><td>${esc(x.g==='UE'?'':x.g+' ')}${esc(x.n)}</td><td class="n">${fm(x.ini)}</td><td class="n">${fm(x.aum)}</td><td class="n">${fm(x.dis)}</td><td class="n">${fm(x.fin)}</td></tr>`).join('')
    +`<tr class="tot"><td>Total patrimonio</td><td class="n">${fm(T('ini'))}</td><td class="n">${fm(T('aum'))}</td><td class="n">${fm(T('dis'))}</td><td class="n">${fm(T('fin'))}</td></tr>`;
  const r=(t,v,b,i)=>`<tr${b?' class="tot"':''}><td${i?' style="padding-left:24px"':''}>${esc(t)}</td><td class="n">${fm(v)}</td></tr>`,sec=k=>D.L[k].map(x=>r(`${x.g} ${x.n}`,x.v,0,1)).join('');
  $('#ef2ft').innerHTML=`<tr><th>Concepto</th><th class="n">Valor</th></tr><tr class="h"><td colspan="2">Actividades de operación</td></tr>`+r('Utilidad o pérdida del periodo',D.un,0,1)+r('Más depreciaciones y deterioros',D.dep,0,1)
    +`<tr><td colspan="2" class="legend" style="padding-left:24px">Cambios en el capital de trabajo (positivo: entra efectivo)</td></tr>`+sec('op')+r('Efectivo neto de operación',D.op,1)
    +`<tr class="h"><td colspan="2">Actividades de inversión</td></tr>`+sec('inv')+r('Efectivo neto de inversión',D.inv,1)
    +`<tr class="h"><td colspan="2">Actividades de financiación</td></tr>`+sec('fin')+r('Efectivo neto de financiación',D.fin,1)
    +r('Aumento o disminución neta del efectivo',D.op+D.inv+D.fin,1)+r('Efectivo al 1 de enero',D.caja.ini)+r('Efectivo al corte',D.caja.fin,1);
  $('#ef2fw').textContent=Math.abs(D.dif)>1?`El flujo no cuadra con el cambio del efectivo por ${fm(D.dif)}: revise comprobantes descuadrados en Pendientes del mes.`:'El flujo cuadra con el cambio del efectivo (grupo 11).'}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.dataset.ef2){EF2.tab=b.dataset.ef2;renderEf2();return}
  if(b.id==='ef2xls'){if(!(await needX()))return;await renderEf2();const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ef2pt')),'Cambios en el patrimonio');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ef2ft')),'Flujo de efectivo');XLSX.writeFile(wb,`Patrimonio y flujo ${S.cfg.razon} ${S.anio}-${mm(MESV)}.xlsx`)}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderEf2()}catch(e){}return r}}

/* Tarea 38: el 2593 y el 260 pueden tomar los ingresos del libro diario en vez del listado DIAN */
let LSIM={k:'',ing:{},ok:false,run:false};
async function libSimLoad(){if(LSIM.run)return;const k=S.cfg.nit+'|'+S.anio+'|'+MESV;if(LSIM.k===k&&LSIM.ok)return;LSIM.run=true;
  try{const C=await infComps(),ing={};for(let m=1;m<=MESV;m++){let s=0;for(const c of C[m]||[]){if(c.anu)continue;for(const l of c.l||[])if(/^4/.test(String(l[0])))s+=(+l[3]||0)-(+l[2]||0)}ing[m]=Math.round(s)}
    const cambio=JSON.stringify(ing)!==JSON.stringify(LSIM.ing);LSIM={k,ing,ok:true,run:false};if(cambio&&typeof render==='function')render()}catch(e){LSIM.run=false}}
const simLibro=()=>(S&&S.cfg&&S.cfg.simSrc)==='libro';
setTimeout(()=>{const o=window.bimDian;if(o)window.bimDian=function(b){const D=o(b);if(!simLibro())return D;if(!LSIM.ok||LSIM.k!==S.cfg.nit+'|'+S.anio+'|'+MESV){libSimLoad();return D}
    const ms=[2*b-1,2*b].filter(m=>LSIM.ing[m]!==undefined);if(!ms.length)return D;const v=ms.reduce((a,m)=>a+LSIM.ing[m],0);return Object.assign({},D,{ing:v,n:D.n||(v?1:0),lib:1})};
  const t=window.bimTag;if(t)window.bimTag=function(b){const s=t(b);return simLibro()&&Array.isArray(s)?s.map(x=>x==='DIAN'?'Libro':x):s}},0);
document.addEventListener('change',e=>{if(e.target.id!=='simsrc')return;S.cfg.simSrc=e.target.value;LSIM.k='';persist();if(simLibro())libSimLoad();if(typeof render==='function')render()});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{document.querySelectorAll('[id=simsrc]').forEach(s=>s.value=simLibro()?'libro':'dian');if(simLibro()&&['f2593','f260','comparativo'].includes(VIEW))libSimLoad()}catch(e){}return r}}

/* Tarea 44: borrador del formulario 110 (renta personas jurídicas), desde la conciliación fiscal (niif.js).
   Renglones 36 a 46 del formulario prescrito para los años gravables recientes; el formulario del año gravable 2026 lo
   prescribe la DIAN en 2027: revise la numeración contra el oficial. Tarifa general 35 % (art. 240 E.T.).
   Anticipo (art. 807 E.T.): 25 % el primer año, 50 % el segundo y 75 % los siguientes, por el menor de dos procedimientos. */
const F1K=['bio','incr','i60','i61','i62','i63','comp','pres','exen','grav','go72','go73','go74','tgo','desc','ia','antAnt','sfa','impAnt','anios','retCtas'];
const f1D=()=>{const d=NIF.d;if(!d.f110)d.f110={tgo:15,anios:3,retCtas:'135515'};return d.f110};
async function f1Calc(){const D=await nfCalc(),V=f1D(),n=k=>+String(V[k]||0).replace(/[^\d.-]/g,'')||0,E=p=>(D.esf.find(x=>x.p===p)||{f:0}).f,I=p=>(D.er.find(x=>x.p===p)||{f:0}).f;
  const R={};R[36]=E('11');R[37]=E('12');R[38]=E('13');R[39]=E('14');R[40]=E('16');R[41]=n('bio');R[42]=E('15')-R[41];R[43]=E('17')+E('18|19');
  R[44]=[36,37,38,39,40,41,42,43].reduce((a,k)=>a+R[k],0);R[45]=D.esf.filter(x=>x.t==='P').reduce((a,x)=>a+x.f,0);R[46]=Math.max(0,R[44]-R[45]);
  const dev=Math.max(0,D.R.filter(r=>/^4175/.test(String(r.c))).reduce((a,r)=>a+r.fin,0));
  R[47]=I('41')+dev;R[48]=I('4210');R[49]=I('42');R[50]=R[47]+R[48]+R[49];R[51]=dev;R[52]=n('incr');R[53]=R[50]-R[51]-R[52];
  R[54]=I('6|7');R[55]=I('51');R[56]=I('52');R[57]=I('5305');R[58]=I('53');R[59]=R[54]+R[55]+R[56]+R[57]+R[58];
  R[60]=n('i60');R[61]=n('i61');R[62]=n('i62');R[63]=n('i63');const rlo=R[53]-R[59]-R[60]+R[61]+R[62]+R[63];R[64]=Math.max(0,rlo);R[65]=Math.max(0,-rlo);
  R[66]=Math.min(n('comp'),R[64]);R[67]=R[64]-R[66];R[68]=n('pres');R[69]=n('exen');R[70]=n('grav');R[71]=Math.max(0,Math.max(R[67],R[68])-R[69]+R[70]);
  R[72]=n('go72');R[73]=n('go73');R[74]=n('go74');R[75]=Math.max(0,R[72]-R[73]-R[74]);R[76]=Math.round(R[71]*D.tasa/100);
  const desc=Math.min(n('desc'),R[76]),neto=R[76]-desc+n('ia'),igo=Math.round(R[75]*n('tgo')/100),cargo=neto+igo;
  const pre=String(V.retCtas||'135515').split(/[\s,;]+/).filter(Boolean);let ret=0;const C=await infComps();
  for(let m=1;m<=12;m++)for(const c of C[m]||[]){if(c.anu)continue;for(const l of c.l||[])if(pre.some(p=>String(l[0]||'').startsWith(p)))ret+=(+l[2]||0)-(+l[3]||0)}
  const an=n('anios')||3,pct=an<=1?25:an===2?50:75,p1=Math.max(0,neto*pct/100-ret),p2=an>=2?Math.max(0,(neto+n('impAnt'))/2*pct/100-ret):p1,ant=Math.round(Math.min(p1,p2));
  const tot=cargo-n('antAnt')-n('sfa')-ret+ant;return{D,R,dev,desc,neto,igo,cargo,ret,pct,p1:Math.round(p1),p2:Math.round(p2),ant,pagar:Math.max(0,Math.round(tot)),favor:Math.max(0,-Math.round(tot))}}
async function render110(){if(VIEW!=='f110'||!$('#v-f110')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)render110()});return}
  const X=await f1Calc();if(VIEW!=='f110')return;const V=f1D(),R=X.R;
  const inp=(k,w)=>`<input class="v" data-f1="${k}" value="${esc(String(V[k]??''))}" style="width:${w||130}px;text-align:right">`;
  const row=(r,t,v,k)=>`<tr><td>${r}</td><td>${t}</td><td class="n">${k?inp(k):`<b>${fm(v)}</b>`}</td></tr>`,h=t=>`<tr class="h"><td colspan="3">${t}</td></tr>`;
  $('#f1info').textContent=`Año gravable ${S.anio}, libro de enero a ${MESL[MESV]}${MESV<12?' (para el borrador final ponga diciembre en el encabezado)':''}. Los valores fiscales salen de NIIF y fiscal › Conciliación fiscal. Tarifa ${X.D.tasa} %.`;
  $('#f1tab').innerHTML=`<tr><th>Renglón</th><th>Concepto</th><th class="n">Valor</th></tr>`+h('Patrimonio')
    +row(36,'Efectivo y equivalentes al efectivo',R[36])+row(37,'Inversiones e instrumentos financieros derivados',R[37])+row(38,'Cuentas, documentos y arrendamientos financieros por cobrar',R[38])+row(39,'Inventarios',R[39])
    +row(40,'Activos intangibles',R[40])+row(41,'Activos biológicos (se restan de la PPE)',0,'bio')+row(42,'Propiedades, planta y equipo, propiedades de inversión y ANCMV',R[42])+row(43,'Otros activos',R[43])
    +row(44,'Total patrimonio bruto',R[44])+row(45,'Pasivos',R[45])+row(46,'Total patrimonio líquido',R[46])+h('Ingresos')
    +row(47,'Ingresos brutos de actividades ordinarias',R[47])+row(48,'Ingresos financieros',R[48])+row(49,'Otros ingresos',R[49])+row(50,'Total ingresos brutos',R[50])
    +row(51,'Devoluciones, rebajas y descuentos en ventas',R[51])+row(52,'Ingresos no constitutivos de renta ni ganancia ocasional',0,'incr')+row(53,'Total ingresos netos',R[53])+h('Costos y deducciones')
    +row(54,'Costos',R[54])+row(55,'Gastos de administración',R[55])+row(56,'Gastos de distribución y ventas',R[56])+row(57,'Gastos financieros',R[57])+row(58,'Otros gastos y deducciones',R[58])+row(59,'Total costos y gastos deducibles',R[59])
    +h('Renta')+row(60,'Inversiones efectuadas en el año',0,'i60')+row(61,'Inversiones liquidadas de periodos gravables anteriores',0,'i61')+row(62,'Renta por recuperación de deducciones',0,'i62')+row(63,'Renta pasiva ECE sin residencia fiscal en Colombia',0,'i63')
    +row(64,'Renta líquida ordinaria del ejercicio',R[64])+row(65,'o Pérdida líquida del ejercicio',R[65])+row(66,'Compensaciones (tope: renta líquida ordinaria)',0,'comp')+row(67,'Renta líquida',R[67])
    +row(68,'Renta presuntiva',0,'pres')+row(69,'Renta exenta',0,'exen')+row(70,'Rentas gravables',0,'grav')+row(71,'Renta líquida gravable',R[71])
    +h('Ganancias ocasionales')+row(72,'Ingresos por ganancias ocasionales',0,'go72')+row(73,'Costos por ganancias ocasionales',0,'go73')+row(74,'Ganancias ocasionales no gravadas y exentas',0,'go74')+row(75,'Ganancias ocasionales gravables',R[75])
    +h('Liquidación privada')+row(76,`Impuesto sobre la renta líquida gravable (${X.D.tasa} %)`,R[76])+row('','Descuentos tributarios',0,'desc')+row('','Impuesto a adicionar (tasa mínima de tributación, art. 240 par. 6 E.T.)',0,'ia')
    +row('','Impuesto neto de renta',X.neto)+`<tr><td></td><td>Impuesto de ganancias ocasionales (tarifa ${inp('tgo',50)} %)</td><td class="n"><b>${fm(X.igo)}</b></td></tr>`+row('','Total impuesto a cargo',X.cargo)
    +row('','Anticipo de renta liquidado el año anterior',0,'antAnt')+row('','Saldo a favor del año anterior sin solicitud de devolución',0,'sfa')
    +`<tr><td></td><td>Retenciones del año (cuentas ${inp('retCtas',110)})</td><td class="n"><b>${fm(X.ret)}</b></td></tr>`
    +`<tr><td></td><td>Anticipo para el año siguiente (${X.pct} %; procedimiento 1 ${fm(X.p1)}, procedimiento 2 ${fm(X.p2)}, se toma el menor)</td><td class="n"><b>${fm(X.ant)}</b></td></tr>`
    +`<tr class="tot"><td></td><td>Saldo a pagar</td><td class="n">${fm(X.pagar)}</td></tr><tr class="tot"><td></td><td>o Total saldo a favor</td><td class="n">${fm(X.favor)}</td></tr>`;
  $('#f1ant').innerHTML=`<label>Años declarando renta<select data-f1="anios">${[1,2,3].map(a=>`<option value="${a}"${+V.anios===a?' selected':''}>${a===3?'3 o más':a}</option>`).join('')}</select></label><label>Impuesto neto de renta del año anterior ${inp('impAnt')}</label>`}
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||t.dataset.f1===undefined)return;f1D()[t.dataset.f1]=t.value.trim();await nfSave();render110()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b||b.id!=='f1xls')return;await render110();if(!(await needX()))return;
  const wb=XLSX.utils.book_new(),aoa=[...$('#f1tab').rows].map(r=>[...r.cells].map(c=>{const i=c.querySelector('input,select');const v=i?i.value:c.textContent.trim();const num=+String(v).replace(/[$.\s]/g,'').replace(',','.');return/^-?\$?[\d.]+$/.test(String(v).replace(/\s/g,''))&&!isNaN(num)?num:v}));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'Formulario 110');XLSX.writeFile(wb,`Formulario 110 ${S.cfg.razon} ${S.anio} (borrador).xlsx`)});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{render110()}catch(e){}return r}}

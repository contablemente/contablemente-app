/* Tareas 42 y 43: exógena nacional, formatos 1001, 1003, 1005, 1006, 1007, 1008, 1009, 1010 y 1012, armados desde el libro del año.
   Reglas (Resolución DIAN 000162 de 2023, compilada en el Título 3 de la Resolución 000227 de 2025 y modificada por las
   Resoluciones 000233 de 2025 y 000033 de 2026): 1001 se reporta por beneficiario desde 3 UVT; lo menor va en un registro
   222222222 "CUANTÍAS MENORES", salvo los pagos con retención, que van siempre identificados. 1008 y 1009 desde 12 UVT
   por tercero a 31 de diciembre; lo menor a 222222222. Es un borrador: se valida con el prevalidador de la DIAN. */
let EXV={f:'1001'};
const EX1001=[['5105(06|07|10|12|15|18|21|24|27|30|33|36|39|42|45|48|51|54|57|60|63|66|84|95)','5001','Salarios, prestaciones y demás pagos laborales'],['510568|510569','5011','Aportes a EPS y riesgos laborales'],['510570','5012','Aportes obligatorios a pensiones'],['51057[2-8]','5010','Aportes parafiscales'],
  ['5205(06|07|10|12|15|18|21|24|27|30|33|36|39|42|45|48|51|54|57|60|63|66|84|95)','5001','Salarios, prestaciones y demás pagos laborales'],['520568|520569','5011','Aportes a EPS y riesgos laborales'],['520570','5012','Aportes obligatorios a pensiones'],['52057[2-8]','5010','Aportes parafiscales'],
  ['5110|5210','5002','Honorarios'],['5115|5215','5015','Impuestos solicitados como deducción'],['5120|5220','5005','Arrendamientos'],['5135|5145|5150|5235|5245|5250','5004','Servicios'],
  ['530520|530515','5006','Intereses y rendimientos financieros'],['6|14','5007','Compra de activos movibles'],['15','5008','Compra de activos fijos'],['51|52|53','5016','Demás costos y deducciones']];
const EXSKIP=/^(5160|5165|5199|5260|5265|5299|5310|5315|54|59|1592|1598|1599|159)/;
const EXN={'5001':'Salarios y demás pagos laborales','5002':'Honorarios','5003':'Comisiones','5004':'Servicios','5005':'Arrendamientos','5006':'Intereses y rendimientos','5007':'Compra de activos movibles','5008':'Compra de activos fijos','5010':'Aportes parafiscales','5011':'Aportes a EPS y riesgos laborales','5012':'Aportes obligatorios a pensiones','5015':'Impuestos','5016':'Demás costos y deducciones','5101':'Gravamen a los movimientos financieros'};
/* impuestos y retenciones por pagar se reportan a nombre de la DIAN */
const EXDIAN='800197268';
const EXNOTE={'1003':' 1003: sale de la 135515 (renta) y la 135517 (IVA, concepto 1309). El concepto se toma de la cuenta de ingreso del mismo comprobante: 4135 ventas (1302), 4210 intereses (1306), 4220 arrendamientos (1307), demás 41 servicios (1303). Las retenciones de ICA y las autorretenciones no van en el 1003.',
  '1005':' 1005: débitos a la 2408 en comprobantes de compras y gastos; si el comprobante tiene devolución en ventas (4175) va en la segunda columna. Se excluyen los pagos a la DIAN.',
  '1006':' 1006: créditos a la 2408 en comprobantes con ingresos; los créditos sin ingreso (devoluciones en compras) van en la segunda columna; impuesto al consumo de la 2464.',
  '1010':' 1010: saldo a 31 de diciembre de la 3105 y la 3115 por socio. Verifique el criterio de valor patrimonial con la especificación técnica vigente.',
  '1012':' 1012: saldo a 31 de diciembre de la 1110 y la 1120 por entidad (concepto 1110; moneda extranjera 111010, concepto 1115). El tercero de cada cuenta debe ser el banco. Las inversiones (grupo 12) se revisan aparte.'};
const exC=()=>{const F=S.cfg;if(!F.exo)F.exo={map:{}};if(!F.exo.map)F.exo.map={};return F.exo};
function exCon(c){const M=exC().map;for(let i=c.length;i>=2;i--)if(M[c.slice(0,i)])return M[c.slice(0,i)]==='—'?'':M[c.slice(0,i)];if(EXSKIP.test(c))return'';
  const nm=norm(pucMap().get(c)||pucMap().get(c.slice(0,6))||'');if(/^53/.test(c)&&nm.includes('gravamen'))return'5101';
  for(const[re,k]of EX1001)if(new RegExp('^('+re+')').test(c))return k;return''}
/* retención por subcuenta de 2365 → concepto */
const exRetCon=c=>/^236505/.test(c)?'5001':/^236515/.test(c)?'5002':/^236520/.test(c)?'5003':/^236525/.test(c)?'5004':/^236530/.test(c)?'5005':/^236535/.test(c)?'5006':/^236540/.test(c)?'5007':'';
const exDV=n=>{const p=[3,7,13,17,19,23,29,37,41,43,47,53,59,67,71],s=String(n).replace(/\D/g,'').split('').reverse();let t=0;s.forEach((d,i)=>t+=(+d)*p[i]);const r=t%11;return r>1?11-r:r};
const exTipo=id=>{const T=TER[id];return(T&&T.per==='PJ')||(typeof esPJ==='function'&&esPJ(id))?'31':'13'};
async function exCalc(){const C=await infComps(),U=typeof uvtDe==='function'&&RETD?uvtDe(S.anio+'-12-31'):null,P=new Map(),I=new Map();
  const add=(M,k,f,v)=>{let o=M.get(k);if(!o){o={pago:0,ret:0,riva:0,dev:0};M.set(k,o)}o[f]+=v};
  for(let m=1;m<=MESV;m++)for(const c of C[m]||[]){if(c.anu)continue;const L=c.l||[];
    for(const l of L){const a=String(l[0]||''),t=idN(l[1]||c.ter||''),d=+l[2]||0,cr=+l[3]||0;
      if(/^[5671]/.test(a)){const k=t?exCon(a):'';if(k)add(P,k+'|'+t,'pago',/^1/.test(a)?d:d-cr)}
      else if(/^2365/.test(a)&&t){/* retención: al concepto de su subcuenta o al mayor pago del tercero en el comprobante */
        let k=exRetCon(a);if(!k){const g=L.filter(x=>idN(x[1]||c.ter||'')===t&&exCon(String(x[0]||'')));k=g.length?exCon(String(g[0][0])):'5016'}add(P,k+'|'+t,'ret',cr-d)}
      else if(/^2367/.test(a)&&t){const g=L.filter(x=>idN(x[1]||c.ter||'')===t&&exCon(String(x[0]||'')));add(P,(g.length?exCon(String(g[0][0])):'5016')+'|'+t,'riva',cr-d)}
      else if(/^4/.test(a)){const k=/^4175/.test(a)?'4001':/^4210/.test(a)?'4003':/^41/.test(a)?'4001':'4002';if(/^4175/.test(a))add(I,k+'|'+t,'dev',d-cr);else add(I,k+'|'+t,'pago',cr-d)}}}
  const F1001=[],men={};for(const[k,o]of P){const[c,t]=k.split('|');if(Math.abs(o.pago)<1&&!o.ret&&!o.riva)continue;
    if(U&&!o.ret&&!o.riva&&Math.abs(o.pago)<3*U||!t){const m=men[c]||(men[c]={pago:0,ret:0,riva:0});m.pago+=o.pago;m.ret+=o.ret;m.riva+=o.riva;continue}F1001.push({c,t,...o})}
  for(const[c,o]of Object.entries(men))F1001.push({c,t:'222222222',men:1,...o});
  const F1007=[...I].map(([k,o])=>{const[c,t]=k.split('|');return{c,t:t||'222222222',men:!t,pago:o.pago,dev:o.dev}}).filter(x=>Math.abs(x.pago)>=1||x.dev);
  /* saldos al corte */
  const S0=(await infSaldos('acum')).filter(r=>Math.abs(r.fin)>=1),s8=new Map(),s9=new Map();
  const c08=a=>/^1399/.test(a)?'1318':/^(1305|1310|1335)/.test(a)?'1315':/^(1320|1325|1328)/.test(a)?'1316':'1317';
  const c09=a=>/^(2355|2357|2360)/.test(a)?'2202':/^21/.test(a)?'2203':/^(24|236|2367|2368)/.test(a)?'2204':/^(2370|2380|2510)/.test(a)?'2214':/^25/.test(a)?'2215':/^22/.test(a)?'2201':'2206';
  for(const r of S0){const a=String(r.c);if(/^13/.test(a)&&!/^(1355|1365)/.test(a))add(s8,c08(a)+'|'+idN(r.t),'pago',r.fin);else if(/^2/.test(a)&&!/^(26|27|28)/.test(a))add(s9,c09(a)+'|'+(/^(2365|2367|2404|2408|2412)/.test(a)?EXDIAN:idN(r.t)),'pago',-r.fin)}
  const sal=(M)=>{const out=[],mn={};for(const[k,o]of M){const[c,t]=k.split('|');if(Math.abs(o.pago)<1)continue;if(!t||U&&Math.abs(o.pago)<12*U){mn[c]=(mn[c]||0)+o.pago;continue}out.push({c,t,pago:o.pago})}
    for(const[c,v]of Object.entries(mn))out.push({c,t:'222222222',men:1,pago:v});return out};
  /* 1003 retenciones que le practicaron; 1005 y 1006 IVA; por comprobante */
  const r3=new Map(),i5=new Map(),i6=new Map();
  for(let m=1;m<=MESV;m++)for(const c of C[m]||[]){if(c.anu||c.t==='CI')continue;const L=c.l||[],acc=l=>String(l[0]||''),ter=l=>idN(l[1]||c.ter||'');
    const op=L.some(l=>/^(4|5|6|7|14|15|16|17)/.test(acc(l))),dev=L.some(l=>/^4175/.test(acc(l))&&(+l[2]||0)>0);
    for(const l of L){const a=acc(l),t=ter(l),d=+l[2]||0,cr=+l[3]||0;if(!t||t===EXDIAN)continue;
      if(/^135515/.test(a)){const ing=L.filter(x=>/^4/.test(acc(x))&&!/^4175/.test(acc(x))&&ter(x)===t);const a4=ing.length?acc(ing[0]):'';
        const k=/^4135/.test(a4)?'1302':/^4210/.test(a4)?'1306':/^4220/.test(a4)?'1307':/^41/.test(a4)?'1303':'1308';add(r3,k+'|'+t,'ret',d-cr);add(r3,k+'|'+t,'pago',ing.reduce((s2,x)=>s2+(+x[3]||0)-(+x[2]||0),0))}
      else if(/^135517/.test(a)){add(r3,'1309|'+t,'ret',d-cr);add(r3,'1309|'+t,'pago',L.filter(x=>/^2408/.test(acc(x))).reduce((s2,x)=>s2+(+x[3]||0)-(+x[2]||0),0))}
      else if(/^2408/.test(a)&&op){if(d>0){if(dev)add(i5,t,'dev',d);else add(i5,t,'pago',d)}if(cr>0){if(L.some(x=>/^4/.test(acc(x))&&!/^4175/.test(acc(x))))add(i6,t,'pago',cr);else add(i6,t,'dev',cr)}}
      else if(/^2464/.test(a)&&op&&cr>0)add(i6,t,'ret',cr)}}
  const F1003=[...r3].map(([k,o])=>{const[c,t]=k.split('|');return{c,t,pago:o.pago,ret:o.ret}}).filter(x=>Math.abs(x.ret)>=1);
  const F1005=[...i5].map(([t,o])=>({c:'',t,pago:o.pago,dev:o.dev})).filter(x=>x.pago>=1||x.dev>=1);
  const F1006=[...i6].map(([t,o])=>({c:'',t,pago:o.pago,dev:o.dev,ret:o.ret})).filter(x=>x.pago>=1||x.dev>=1||x.ret>=1);
  /* 1010 socios; 1012 cuentas bancarias */
  const so=new Map();let tc=0;for(const r of S0){const a=String(r.c);if(/^(3105|3115)/.test(a)){const t=idN(r.t)||'';so.set(t,(so.get(t)||0)-r.fin);tc-=r.fin}}
  const pat=-S0.filter(r=>/^3/.test(String(r.c))).reduce((s2,r)=>s2+r.fin,0)-S0.filter(r=>/^[4-7]/.test(String(r.c))).reduce((s2,r)=>s2+r.fin,0);
  const F1010=[...so].filter(([t,v])=>Math.abs(v)>=1).map(([t,v])=>({c:'',t:t||'222222222',men:!t,pago:v,pct:tc?v/tc*100:0,vp:tc?v/tc*pat:0}));
  const bk=new Map();for(const r of S0){const a=String(r.c);if(/^(1110|1120)/.test(a)){const k=(/^111010/.test(a)?'1115':'1110')+'|'+idN(r.t);bk.set(k,(bk.get(k)||0)+r.fin)}}
  const F1012=[...bk].filter(([k,v])=>Math.abs(v)>=1).map(([k,v])=>{const[c,t]=k.split('|');return{c,t:t||'222222222',men:!t,pago:v}});
  return{U,F1001,F1003,F1005,F1006,F1007,F1008:sal(s8),F1009:sal(s9),F1010,F1012}}
const EXCOL={'1001':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Pago o abono deducible','Retención en la fuente practicada','Retención de IVA practicada'],
  '1007':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Ingresos brutos recibidos','Devoluciones, rebajas y descuentos'],
  '1003':['Concepto','Tipo doc.','Número','DV','Nombre o razón social (quien retuvo)','Base sujeta a retención','Retención que le practicaron'],
  '1005':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Impuesto descontable','IVA resultante por devoluciones en ventas'],
  '1006':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Impuesto generado','IVA recuperado en devoluciones en compras','Impuesto al consumo'],
  '1010':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Valor nominal de las acciones o aportes','% de participación','Valor patrimonial (% × patrimonio contable)'],
  '1012':['Concepto','Tipo doc.','Número','DV','Entidad financiera','Saldo a 31 de diciembre'],
  '1008':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Saldo a 31 de diciembre'],'1009':['Concepto','Tipo doc.','Número','DV','Nombre o razón social','Saldo a 31 de diciembre']};
const exFila=(f,x)=>{const men=x.men||x.t==='222222222',id=men?'222222222':x.t,tp=men?'43':exTipo(id),dv=tp==='31'?exDV(id):'',nom=men?'CUANTÍAS MENORES':id===EXDIAN?'DIRECCIÓN DE IMPUESTOS Y ADUANAS NACIONALES DIAN':(terNom(id)||'');
  const base=[x.c,tp,id,dv,nom];return f==='1001'?[...base,Math.round(x.pago),Math.round(x.ret),Math.round(x.riva)]:f==='1007'||f==='1005'?[...base,Math.round(x.pago),Math.round(x.dev)]:f==='1003'?[...base,Math.round(x.pago),Math.round(x.ret)]:f==='1006'?[...base,Math.round(x.pago),Math.round(x.dev),Math.round(x.ret)]:f==='1010'?[...base,Math.round(x.pago),Math.round(x.pct*100)/100,Math.round(x.vp)]:[...base,Math.round(x.pago)]};
async function renderExo(){if(VIEW!=='exo'||!$('#v-exo')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderExo()});return}
  try{if(typeof loadRet==='function')await loadRet()}catch(e){}const R=await exCalc();if(VIEW!=='exo')return;const f=EXV.f,L=R['F'+f].slice().sort((a,b)=>a.c.localeCompare(b.c)||Math.abs(b.pago)-Math.abs(a.pago));
  document.querySelectorAll('[data-exf]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.exf===f)));
  $('#exinfo').textContent=`Año gravable ${S.anio}, con el libro de enero a ${MESL[MESV]}${MESV<12?' (para el reporte definitivo ponga diciembre en el encabezado)':''}. UVT ${R.U?fm(R.U):'sin cargar'}: 1001 desde ${R.U?fm(3*R.U):'3 UVT'} por tercero; 1008 y 1009 desde ${R.U?fm(12*R.U):'12 UVT'}.${EXNOTE[f]||''}`;
  const cols=EXCOL[f],num=i=>i>=5;
  $('#extab').innerHTML=`<tr>${cols.map((c,i)=>`<th${num(i)?' class="n"':''}>${c}</th>`).join('')}</tr>`+L.map(x=>`<tr>${exFila(f,x).map((v,i)=>`<td${num(i)?' class="n"':''}>${num(i)?(f==='1010'&&i===6?String(v).replace('.',',')+' %':fm(v)):esc(String(v))}${i===0&&EXN[v]?`<small>${esc(EXN[v])}</small>`:''}</td>`).join('')}</tr>`).join('')
    +(L.length?`<tr class="tot"><td colspan="5">Total (${L.length} registros)</td>${cols.slice(5).map((_,j)=>`<td class="n">${f==='1010'&&j===1?'':fm(L.reduce((a,x)=>a+exFila(f,x)[5+j],0))}</td>`).join('')}</tr>`:'<tr><td>Sin datos en el libro para este formato.</td></tr>');
  const sinNom=L.filter(x=>!x.men&&x.t!=='222222222'&&x.t!==EXDIAN&&!terNom(x.t)).length;$('#exwarn').textContent=sinNom?`${sinNom} terceros no tienen nombre en Configuración › Terceros. Para el archivo de la DIAN también hacen falta dirección, departamento y municipio.`:'Para el archivo de la DIAN complete dirección, departamento y municipio de cada tercero.';
  /* cuentas y conceptos del 1001 */
  if(f==='1001'){const A=new Set();const C=await infComps();for(let m=1;m<=MESV;m++)for(const c of C[m]||[])for(const l of c.l||[]){const a=String(l[0]||'');if(/^[5671]/.test(a))A.add(a)}
    $('#exmap').innerHTML=`<tr><th>Cuenta</th><th>Concepto 1001</th></tr>`+[...A].sort().map(a=>`<tr><td><b>${esc(a)}</b><small>${esc(pucMap().get(a)||'')}</small></td><td><select data-exm="${esc(a)}"><option value="">No se reporta</option>${Object.entries(EXN).map(([k,n])=>`<option value="${k}"${exCon(a)===k?' selected':''}>${k} ${esc(n)}</option>`).join('')}</select></td></tr>`).join('');$('#exmapbox').hidden=false}
  else $('#exmapbox').hidden=true}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.exm!==undefined){exC().map[t.dataset.exm]=t.value||'—';persist();renderExo()}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.dataset.exf){EXV.f=b.dataset.exf;renderExo();return}
  if(b.id==='exxls'){const R=await exCalc();if(!(await needX()))return;const wb=XLSX.utils.book_new();
    for(const f of ['1001','1003','1005','1006','1007','1008','1009','1010','1012'])XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([EXCOL[f],...R['F'+f].map(x=>exFila(f,x))]),'Formato '+f);
    XLSX.writeFile(wb,`Exógena ${S.anio} ${S.cfg.razon} (borrador).xlsx`)}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderExo()}catch(e){}return r}}

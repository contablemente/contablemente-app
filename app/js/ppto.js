/* Tareas 35 y 36: presupuesto por cuenta y mes, y presupuesto frente a lo real (mes y acumulado).
   Base: empresas/{nit}/ppto/{año} = {json:{cuenta:[12 valores]}}. Valores en sentido natural: ingresos y gastos positivos.
   Lo real sale del libro: clase 4 créditos menos débitos; clases 5, 6 y 7 débitos menos créditos. */
let PP={k:'',d:{},ok:false},PPV={ver:'mes'};
const PPP=(n,a)=>'empresas/'+n+'/ppto/'+a;
async function ppLoad(){const n=S.cfg.nit,a=S.anio,k=n+'|'+a;if(PP.k===k&&PP.ok)return;PP={k,d:{},ok:false};
  if(db){try{const x=await dget(PPP(n,a));if(x&&x.json)PP.d=JSON.parse(x.json)}catch(e){}}else PP.d=lsGet('rst-pp-'+n+'-'+a)||{};PP.ok=true}
async function ppSave(){const n=S.cfg.nit,a=S.anio;if(!db){lsSet('rst-pp-'+n+'-'+a,PP.d);return true}try{await db.doc(PPP(n,a)).set({json:JSON.stringify(PP.d),at:Date.now()});return true}catch(e){st('No se pudo guardar el presupuesto en línea');return false}}
const ppSg=c=>String(c)[0]==='4'?-1:1;
/* movimiento real por cuenta y mes del año en curso */
async function ppReal(){const C=await infComps(),M=new Map();for(let m=1;m<=MESV;m++)for(const o of C[m]||[]){if(o.anu)continue;for(const l of o.l||[]){const c=String(l[0]||'');if(!/^[4567]/.test(c))continue;
  let v=M.get(c);if(!v){v=Array(13).fill(0);M.set(c,v)}v[m]+=ppSg(c)*((+l[2]||0)-(+l[3]||0))}}return M}
const ppSum=(M,pre,ms)=>{let s=0;for(const[c,v]of M)if(c.startsWith(pre))for(const m of ms)s+=v[m];return rr2(s)};
const ppTot=(pre,ms)=>{let s=0;for(const[c,v]of Object.entries(PP.d))if(c.startsWith(pre)&&!Object.keys(PP.d).some(o=>o!==c&&c.startsWith(o)))for(const m of ms)s+=+v[m-1]||0;return rr2(s)};
/* resumen para el portal y el panel */
async function ppResumen(){await ppLoad();if(!Object.keys(PP.d).length)return null;const R=await ppReal(),m=MESV,A=[...Array(m)].map((_,i)=>i+1);
  const blk=ms=>{const ing=[ppTot('4',ms),ppSum(R,'4',ms)],gas=[rr2(ppTot('5',ms)+ppTot('6',ms)+ppTot('7',ms)),rr2(ppSum(R,'5',ms)+ppSum(R,'6',ms)+ppSum(R,'7',ms))];const grp=[['41','Ingresos operacionales'],['42','Ingresos no operacionales'],['6','Costo de ventas'],['7','Costos de producción'],['51','Gastos de administración'],['52','Gastos de ventas'],['53','Gastos no operacionales'],['54','Impuesto de renta']].map(([c,t])=>[c,t,ppTot(c,ms),ppSum(R,c,ms)]).filter(x=>x[2]||x[3]);return{ing,gas,un:[rr2(ing[0]-gas[0]),rr2(ing[1]-gas[1])],grp}};
  return{mes:blk([m]),acum:blk(A)}}
/* ---------- edición del presupuesto ---------- */
async function renderPptoEd(){if(VIEW!=='pptoed'||!$('#v-pptoed')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderPptoEd()});return}
  await ppLoad();if(VIEW!=='pptoed')return;const nm=c=>pucMap().get(c)||'',K=Object.keys(PP.d).sort();
  let h=`<tr><th>Cuenta</th>${MES.slice(1).map(x=>`<th class="n">${x}</th>`).join('')}<th class="n">Total</th><th></th></tr>`;
  for(const c of K){const v=PP.d[c];h+=`<tr><td><b>${esc(c)}</b><small>${esc(nm(c))}</small></td>${v.map((x,i)=>`<td class="n"><input class="v" style="width:96px" data-pp="${esc(c)}" data-m="${i}" value="${x?fm(x).replace('$',''):''}" inputmode="numeric"></td>`).join('')}<td class="n">${fm(v.reduce((a,x)=>a+(+x||0),0))}</td><td><button class="sm" data-ppdel="${esc(c)}">Quitar</button></td></tr>`}
  const tot=p=>{const s=Array(12).fill(0);for(const c of K)if(c.startsWith(p)&&!K.some(o=>o!==c&&c.startsWith(o)))PP.d[c].forEach((x,i)=>s[i]+=+x||0);return s};
  if(K.length){const I=tot('4'),G=[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>tot('5')[i]+tot('6')[i]+tot('7')[i]);
    h+=`<tr class="tot"><td>Ingresos</td>${I.map(x=>`<td class="n">${fm(x)}</td>`).join('')}<td class="n">${fm(I.reduce((a,b)=>a+b,0))}</td><td></td></tr><tr class="tot"><td>Costos y gastos</td>${G.map(x=>`<td class="n">${fm(x)}</td>`).join('')}<td class="n">${fm(G.reduce((a,b)=>a+b,0))}</td><td></td></tr>
      <tr class="tot"><td>Utilidad presupuestada</td>${I.map((x,i)=>`<td class="n">${fm(x-G[i])}</td>`).join('')}<td class="n">${fm(I.reduce((a,b)=>a+b,0)-G.reduce((a,b)=>a+b,0))}</td><td></td></tr>`}
  $('#pptab').innerHTML=K.length?h:'<tr><td>Todavía no hay presupuesto para '+S.anio+'. Agregue cuentas, importe un Excel o llénelo con el real del año anterior.</td></tr>'}
async function ppImport(f){const m=$('#ppmsg');if(!(await needX()))return;const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),A=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true});let n=0;
  for(const r of A){const c=String(r[0]??'').replace(/\D/g,'');if(!/^[4567]\d{1,9}$/.test(c))continue;const nums=r.slice(1).map(x=>typeof x==='number'?x:+String(x??'').replace(/[$\s.]/g,'').replace(',','.')).filter(x=>!isNaN(x)&&String(x)!=='');
    const v=nums.slice(-12);if(v.length<12)continue;PP.d[c]=v.map(x=>Math.round(x));n++}
  if(!n){m.textContent='No encontré filas válidas: la columna A debe tener la cuenta (clases 4 a 7) y las 12 últimas columnas los meses de enero a diciembre.';return}
  await ppSave();m.textContent=`Se importaron ${n} cuentas.`;renderPptoEd()}
async function ppDesdeAnterior(){const m=$('#ppmsg'),pct=+String($('#pppct').value||'0').replace(',','.')||0,n=S.cfg.nit;await loadCie(n,S.anio-1);
  const mov=new Map();let prev=new Map(),hay=0;for(let k=1;k<=12;k++){const rows=cieSaldos(k);if(!rows){prev=null;continue}hay++;const cur=new Map();
    for(const[c,,s]of rows){const cc=String(c).slice(0,4);if(!/^[4567]/.test(cc))continue;cur.set(cc,(cur.get(cc)||0)+ppSg(cc)*s)}
    for(const[c,v]of cur){const p=prev&&prev.get(c)||0;let a=mov.get(c);if(!a){a=Array(12).fill(0);mov.set(c,a)}a[k-1]=v-(k===1?0:p)}prev=cur}
  if(!hay){m.textContent=`No hay saldos de cierre de ${S.anio-1} cargados (Configuración › Cierres mensuales del año anterior).`;return}
  if(Object.keys(PP.d).length&&!(await ask('¿Reemplazar el presupuesto actual con el real del año anterior?')))return;
  PP.d={};for(const[c,a]of mov)if(a.some(x=>Math.abs(x)>0.5))PP.d[c]=a.map(x=>Math.round(x*(1+pct/100)));await ppSave();m.textContent=`Presupuesto armado con el real de ${S.anio-1} por cuenta de 4 dígitos${pct?`, más ${pct} %`:''}. Ajuste lo que necesite.`;renderPptoEd()}
/* ---------- presupuesto frente a lo real ---------- */
async function renderPpto(){if(VIEW!=='ppto'||!$('#v-ppto')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderPpto()});return}
  await ppLoad();const R=await ppReal();if(VIEW!=='ppto')return;const m=MESV,ms=PPV.ver==='mes'?[m]:[...Array(m)].map((_,i)=>i+1),nm=c=>pucMap().get(c)||'',K=Object.keys(PP.d).sort();
  document.querySelectorAll('[data-ppver]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ppver===PPV.ver)));
  $('#ppvinfo').textContent=(PPV.ver==='mes'?MESL[m]:'Enero a '+MESL[m])+' de '+S.anio+'.';
  if(!K.length){$('#ppvtab').innerHTML='<tr><td>No hay presupuesto para este año. Créelo en la pestaña Presupuesto.</td></tr>';return}
  const row=(t,p,r,b,c)=>{const d=rr2(r-p),e=p?r/p*100:null,bueno=String(c||'')[0]==='4'||c==='I'||c==='U'?d>=0:d<=0;
    return`<tr${b?' class="tot"':''}><td>${t}</td><td class="n">${fm(p)}</td><td class="n">${fm(r)}</td><td class="n${d&&!bueno?' dif':''}">${fm(d)}</td><td class="n">${e===null?'':e.toLocaleString('es-CO',{maximumFractionDigits:1})+' %'}</td></tr>`};
  let h=`<tr><th>Cuenta</th><th class="n">Presupuesto</th><th class="n">Real</th><th class="n">Diferencia</th><th class="n">Ejecución</th></tr>`;
  for(const c of K){const p=rr2(ms.reduce((a,k)=>a+(+PP.d[c][k-1]||0),0)),r=ppSum(R,c,ms);h+=row(`<b>${esc(c)}</b> ${esc(nm(c))}`,p,r,0,c)}
  const I=[ppTot('4',ms),ppSum(R,'4',ms)],G=[rr2(ppTot('5',ms)+ppTot('6',ms)+ppTot('7',ms)),rr2(ppSum(R,'5',ms)+ppSum(R,'6',ms)+ppSum(R,'7',ms))];
  h+=row('Total ingresos',I[0],I[1],1,'I')+row('Total costos y gastos',G[0],G[1],1,'G')+row('Utilidad',I[0]-G[0],I[1]-G[1],1,'U');
  $('#ppvtab').innerHTML=h;
  const fuera=[...R.keys()].filter(c=>!K.some(k=>c.startsWith(k))&&Math.abs(ms.reduce((a,k)=>a+R.get(c)[k],0))>0.5);
  $('#ppvwarn').textContent=fuera.length?`${fuera.length} cuentas con movimiento no tienen presupuesto (por ejemplo ${fuera.slice(0,4).join(', ')}): entran en los totales reales pero no en el presupuesto.`:''}
document.addEventListener('change',async e=>{const t=e.target;if(t.dataset&&t.dataset.pp!==undefined){const v=+String(t.value).replace(/[^\d-]/g,'')||0;PP.d[t.dataset.pp][+t.dataset.m]=v;await ppSave();renderPptoEd();return}
  if(t.id==='ppfile'&&t.files.length){ppImport(t.files[0]);t.value=''}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.ppver){PPV.ver=b.dataset.ppver;renderPpto();return}
  if(b.id==='ppadd'){const c=$('#ppcta').value.trim().replace(/\s.*$/,'');if(!/^[4567]\d{1,9}$/.test(c)){$('#ppmsg').textContent='Escriba una cuenta de las clases 4 a 7 (por ejemplo 4135 o 5105).';return}
    if(PP.d[c]){$('#ppmsg').textContent='Esa cuenta ya está.';return}const v=+String($('#ppval').value||'').replace(/\D/g,'')||0;PP.d[c]=Array(12).fill(v);await ppSave();$('#ppcta').value='';$('#ppmsg').textContent=`Se agregó ${c}.`;renderPptoEd();return}
  if(b.dataset.ppdel!==undefined){delete PP.d[b.dataset.ppdel];await ppSave();renderPptoEd();return}
  if(b.id==='ppant'){ppDesdeAnterior();return}
  if(b.id==='pptpl'){if(!(await needX()))return;const A=[['Cuenta','Nombre',...MES.slice(1)],...Object.keys(PP.d).sort().map(c=>[c,pucMap().get(c)||'',...PP.d[c]])];if(A.length===1)A.push(['4135','Ventas',...Array(12).fill(0)],['5105','Gastos de personal',...Array(12).fill(0)]);
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'Presupuesto');XLSX.writeFile(wb,`Presupuesto ${S.cfg.razon} ${S.anio}.xlsx`)}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderPptoEd();renderPpto()}catch(e){}return r}}

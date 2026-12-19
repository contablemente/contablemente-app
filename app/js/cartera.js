/* Tarea 30b: saldos por tercero con facturas abiertas, edades de vencimiento y cruce con los pagos del banco.
   Lee el libro del año hasta el mes del encabezado y los saldos iniciales. Cuentas por cobrar: débitos son documentos y créditos abonos;
   por pagar, al revés. Los abonos se aplican a los documentos más antiguos primero. El vencimiento sale del XML (PaymentDueDate);
   si no hay, de la fecha del documento más el plazo que se escriba. */
let CAF={dir:'v',q:'',open:new Set()};
const caCfg=()=>{const F=S.cfg;if(!F.car)F.car={v:'1305',c:'2205,2335',plazo:30};return F.car};
const caPre=()=>String(caCfg()[CAF.dir]||'').split(/[\s,;]+/).map(x=>x.replace(/\D/g,'')).filter(Boolean);
const caDias=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const caSuma=(f,dias)=>{const d=new Date(f+'T12:00:00');d.setDate(d.getDate()+dias);return d.toISOString().slice(0,10)};
async function caCalc(){const C=await infComps(),pre=caPre(),cxc=CAF.dir==='v',plazo=+caCfg().plazo||0,T=new Map(),fin=(()=>{const d=new Date(S.anio,MESV,0).toISOString().slice(0,10),h=new Date().toISOString().slice(0,10);return d<h?d:h})();
  const ok=c=>pre.some(p=>String(c).startsWith(p)),g=t=>{let o=T.get(t);if(!o){o={t,nom:terNom(t)||(typeof tsNomAlt==='function'?tsNomAlt(t):'')||t||'Sin tercero',docs:[],ab:0,abBan:0};T.set(t,o)}return o};
  const xd=new Map(XD.docs.map(d=>[String(d.k).slice(0,20),d]));
  for(const r of (SAL&&SAL.rows)||[]){if(!ok(r[0]))continue;const v=(cxc?1:-1)*(+r[2]||0);const o=g(idN(r[1]||''));if(v>0)o.docs.push({f:S.anio+'-01-01',ven:S.anio+'-01-01',doc:'Saldo inicial',v,ini:1});else if(v<0)o.ab+=-v}
  for(let m=1;m<=MESV;m++)for(const c of C[m]||[]){if(c.anu)continue;for(const l of c.l||[]){if(!ok(l[0]))continue;const d=+l[2]||0,cr=+l[3]||0,carg=cxc?d-cr:cr-d,o=g(idN(l[1]||''));if(!carg)continue;
      if(carg>0){const x=c.k?xd.get(String(c.k).slice(0,20)):null;o.docs.push({f:c.f,ven:x&&x.fpv?x.fpv:caSuma(c.f,plazo),doc:x?(x.t==='Factura'?'':x.t+' ')+x.pf:`${c.t}-${c.n}`,v:carg,det:c.det||''})}
      else{o.ab+=-carg;if(c.src==='banco'||c.t==='RC'||c.t==='CE')o.abBan+=-carg}}}
  const R=[];for(const o of T.values()){o.docs.sort((a,b)=>a.f.localeCompare(b.f));let ab=o.ab;
    for(const x of o.docs){const ap=Math.min(ab,x.v);x.abon=rr2(ap);x.sal=rr2(x.v-ap);ab-=ap}
    o.fav=rr2(ab);o.abiertas=o.docs.filter(x=>x.sal>0.5);o.b=[0,0,0,0,0];
    for(const x of o.abiertas){const dv=caDias(x.ven,fin);x.dv=dv;o.b[dv<=0?0:dv<=30?1:dv<=60?2:dv<=90?3:4]+=x.sal}
    o.sal=rr2(o.abiertas.reduce((a,x)=>a+x.sal,0)-o.fav);if(Math.abs(o.sal)>0.5||o.abiertas.length)R.push(o)}
  return{fin,R:R.sort((a,b)=>b.sal-a.sal)}}
async function renderCartera(){if(VIEW!=='cartera'||!$('#v-cartera')||!S||!S.cfg)return;const K=caCfg(),cxc=CAF.dir==='v';
  $('#cadir').value=CAF.dir;if(document.activeElement!==$('#cactas'))$('#cactas').value=K[CAF.dir]||'';if(document.activeElement!==$('#caplazo'))$('#caplazo').value=K.plazo;
  const {fin,R}=await caCalc();if(VIEW!=='cartera')return;const q=norm(CAF.q),L=R.filter(o=>!q||norm(o.nom).includes(q)||String(o.t).includes(q));
  const B=['Por vencer','1 a 30 días','31 a 60','61 a 90','Más de 90'],tot=[0,0,0,0,0];let ts=0,tb=0;
  let h=`<tr><th>${cxc?'Cliente':'Proveedor'}</th><th class="n">Saldo</th>${B.map(b=>`<th class="n">${b}</th>`).join('')}<th class="n">${cxc?'Recaudos':'Pagos'} por banco</th><th></th></tr>`;
  for(const o of L){o.b.forEach((v,i)=>tot[i]+=v);ts+=o.sal;tb+=o.abBan;const op=CAF.open.has(o.t);
    h+=`<tr><td><b>${esc(o.nom)}</b><small style="display:block">NIT ${esc(o.t)}${o.fav>0.5?` · a favor del tercero ${fm(o.fav)}`:''}</small></td><td class="n"><b>${fm(o.sal)}</b></td>${o.b.map((v,i)=>`<td class="n${i>=3&&v>0?' dif':''}">${v?fm(v):''}</td>`).join('')}<td class="n">${o.abBan?fm(o.abBan):''}</td>
      <td><button class="sm" data-caopen="${esc(o.t)}">${op?'Ocultar':'Ver'} ${o.abiertas.length} abiertas</button></td></tr>`;
    if(op)h+=`<tr><td colspan="9"><table class="sub"><tr><th>Documento</th><th>Fecha</th><th>Vence</th><th class="n">Valor</th><th class="n">Abonado</th><th class="n">Saldo</th><th class="n">Días vencida</th></tr>${o.abiertas.map(x=>`<tr><td>${esc(x.doc)}</td><td>${esc(x.f)}</td><td>${esc(x.ven)}</td><td class="n">${fm(x.v)}</td><td class="n">${x.abon?fm(x.abon):''}</td><td class="n">${fm(x.sal)}</td><td class="n${x.dv>90?' dif':''}">${x.dv>0?x.dv:'Al día'}</td></tr>`).join('')}</table></td></tr>`}
  h+=`<tr class="tot"><td>Total (${L.length})</td><td class="n">${fm(ts)}</td>${tot.map(v=>`<td class="n">${fm(v)}</td>`).join('')}<td class="n">${fm(tb)}</td><td></td></tr>`;
  $('#catab').innerHTML=L.length?h:`<tr><td>No hay saldos en las cuentas ${esc(caPre().join(', '))} hasta ${esc(fin)}.</td></tr>`;
  $('#cainfo').textContent=`Corte al ${fin}. Cuentas ${caPre().join(', ')}. Los abonos se aplican a los documentos más antiguos; el vencimiento sale del XML o de la fecha del documento más ${K.plazo} días.`}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#v-cartera'))return;const K=caCfg();
  if(t.id==='cadir'){CAF.dir=t.value;CAF.open.clear();renderCartera();return}
  if(t.id==='cactas'){K[CAF.dir]=t.value;persist();renderCartera();return}if(t.id==='caplazo'){K.plazo=Math.max(0,+t.value||0);persist();renderCartera();return}});
document.addEventListener('input',e=>{if(e.target.id==='caq'){CAF.q=e.target.value;clearTimeout(CAF.tm);CAF.tm=setTimeout(renderCartera,250)}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#v-cartera button');if(!b)return;
  if(b.dataset.caopen!==undefined){const k=b.dataset.caopen;if(CAF.open.has(k))CAF.open.delete(k);else CAF.open.add(k);renderCartera();return}
  if(b.id==='caxls'){const {fin,R}=await caCalc();if(!(await needX()))return;const A=[['NIT','Tercero','Documento','Fecha','Vence','Valor','Abonado','Saldo','Días vencida']];
    for(const o of R)for(const x of o.abiertas)A.push([o.t,o.nom,x.doc,x.f,x.ven,x.v,x.abon,x.sal,Math.max(0,x.dv)]);
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),CAF.dir==='v'?'Por cobrar':'Por pagar');XLSX.writeFile(wb,`${CAF.dir==='v'?'Cartera':'Cuentas por pagar'} ${S.cfg.razon} ${fin}.xlsx`)}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderCartera()}catch(e){}return r}}

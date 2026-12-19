/* Contablemente App · Hoja "Estado de codificación": facturas cargadas por codificar y ya codificadas, filtrables por mes. */
const XC={mes:MESV,dir:'c',est:''};
function renderCodif(){if(VIEW!=='xcod'||!$('#v-xcod'))return;
  const sm=$('#xcmes');sm.innerHTML=`<option value="0"${XC.mes?'':' selected'}>Todos los meses</option>`+MES.slice(1).map((n,i)=>`<option value="${i+1}"${i+1===XC.mes?' selected':''}>${n}</option>`).join('');
  const A=XD.docs.map(d=>({d,C:ctas(d)})),F=A.filter(x=>(!XC.mes||+x.d.m===XC.mes)&&(!XC.dir||x.d.dir===XC.dir)),por=F.filter(x=>x.C.falta),cod=F.filter(x=>!x.C.falta);
  const tot=L=>L.reduce((s,x)=>s+(x.d.neg?-1:1)*x.d.tot,0),A2=A.filter(x=>!XC.mes||+x.d.m===XC.mes),fila=(t,L,b)=>{const p=L.filter(x=>x.C.falta),c=L.filter(x=>!x.C.falta);return `<tr${b?' style="font-weight:800"':''}><td>${t}</td><td class="n${p.length?' dif':''}">${p.length}</td><td class="n">${fm(tot(p))}</td><td class="n">${c.length}</td><td class="n">${fm(tot(c))}</td><td class="n">${L.length}</td></tr>`};
  $('#xcres').innerHTML=`<tr><th></th><th class="n">Por codificar</th><th class="n">Valor</th><th class="n">Codificadas</th><th class="n">Valor</th><th class="n">Total</th></tr>`+fila('Recibidas (compras)',A2.filter(x=>x.d.dir==='c'))+fila('Emitidas (ventas)',A2.filter(x=>x.d.dir==='v'))+fila('Total',A2,1);
  document.querySelectorAll('#xctabs button').forEach(b=>b.classList.toggle('pri',b.dataset.xcd===XC.dir));
  const L=(XC.est==='p'?por:XC.est==='c'?cod:[...por,...cod]).sort((a,b)=>(a.d.dir===b.d.dir?0:a.d.dir==='c'?-1:1)||(b.C.falta?1:0)-(a.C.falta?1:0)||String(a.d.f).localeCompare(String(b.d.f)));
  let h=`<tr><th>Fecha</th><th>Mes</th><th>Tipo</th><th>Recibida o emitida</th><th>Prefijo-folio</th><th>NIT</th><th>Tercero</th><th class="n">Subtotal</th><th class="n">IVA</th><th class="n">Total</th><th>Cuentas</th><th>Retenciones</th><th>Estado</th></tr>`;
  let gd='';for(const{d,C}of L.slice(0,1000)){if(!XC.dir&&d.dir!==gd){gd=d.dir;h+=`<tr><td colspan="13" style="font-weight:800;background:var(--skybg)">${gd==='c'?'Recibidas (compras)':'Emitidas (ventas)'}</td></tr>`}const sg=d.neg?-1:1,cs=C.modo==='prod'?[...new Set(C.ls.map(x=>x.s||'?'))].join(', '):C.s;
    h+=`<tr><td>${esc(d.f)}</td><td>${MES[+d.m]||''}</td><td>${esc(d.t)}</td><td>${d.dir==='c'?'Recibida (compra)':'Emitida (venta)'}</td><td>${esc(d.pf)}</td><td>${esc(d.nit)}</td><td>${esc(d.nom)}</td><td class="n">${fm(sg*d.sub)}</td><td class="n">${fm(sg*d.iva)}</td><td class="n">${fm(sg*d.tot)}</td><td>${C.falta?'':esc([cs,C.i,C.t].filter(Boolean).join(' · '))}</td><td>${rcCell(d)}</td><td>${C.falta?`<span class="dif">Por codificar</span> <button class="sm" data-xcfix="${esc(d.k)}">Codificar</button>`:'Codificada'}</td></tr>`+(XC.ret===d.k?rcBox(d):'')}
  if(!L.length)h+=`<tr><td colspan="13" class="legend">No hay facturas cargadas con estos filtros.</td></tr>`;
  $('#xctab').innerHTML=h}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#v-xcod'))return;
  if(t.id==='xcmes'){XC.mes=+t.value;if(XC.mes){MESV=XC.mes;lsSet('rst-mes',MESV);renderMes()}}else if(t.id==='xcest')XC.est=t.value;else return;renderCodif()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-xcd]');if(b){XC.dir=b.dataset.xcd;renderCodif();return}const t=e.target.closest&&e.target.closest('button[data-xcfix]');if(!t)return;const k=t.dataset.xcfix;
  location.hash=lnk('xml').slice(1);setTimeout(()=>{const b=document.createElement('button');b.dataset.xfix=k;b.hidden=true;document.body.appendChild(b);b.click();b.remove()},200)});

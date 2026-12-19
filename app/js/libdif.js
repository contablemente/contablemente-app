/* Contablemente App · Tarea 149: en Mes › 3. Comprobantes, lista las facturas codificadas que no están en el libro y por qué,
   con un botón para abrirlas en 2. Codificar (filtrada por el folio y en modo edición). */
function ldPend(){if(typeof LIB==='undefined'||!LIB.ok||LIB.k!==ldK())return null;const ya=new Set(LIB.comps.filter(x=>x.k&&!x.anu).map(x=>String(x.k).slice(0,20)));
  const out=[];for(const d of XD.docs.filter(d=>d.y===S.anio&&d.m===MESV)){let C;try{C=ctas(d)}catch(e){continue}if(C.falta)continue;if(ya.has(String(d.k).slice(0,20)))continue;
    let L=[];try{L=asiento(d)}catch(e){}const sd=L.find(r=>!r.cta);out.push({d,dif:sd?rr2(sd.deb||sd.cre):0})}return out}
function ldPendHtml(){const P=ldPend();if(!P||!P.length)return'';
  return`<div class="box" id="ldpend" style="max-width:1100px;margin:8px 0"><b>Facturas codificadas que no están en el libro (${P.length})</b>
  <table class="t" style="margin-top:6px"><thead><tr><th>Factura</th><th>Tercero</th><th style="text-align:right">Total</th><th>Motivo</th><th></th></tr></thead><tbody>
  ${P.map(({d,dif})=>`<tr><td>${esc(d.pf)} <small style="display:block">${d.dir==='c'?'Compra':'Venta'} · ${esc(d.f||'')}</small></td><td><b>${esc(d.nom||'')}</b><small style="display:block">NIT ${esc(d.nit)}</small></td><td style="text-align:right">${fm(d.tot)}</td>
    <td>${dif?`<span class="dif">El asiento no cuadra por ${fm(dif)}</span><small style="display:block">Descuento, cargo, anticipo o retención sin cuenta. Pulse "Ver en Codificar" y escriba la cuenta en "Cuenta de la diferencia"; luego vuelva a "Pasar facturas XML del mes".</small>`:'Lista para pasar: pulse "Pasar facturas XML del mes".'}</td>
    <td><button data-ldver="${esc(d.k)}" data-keep="1">Ver en Codificar</button></td></tr>`).join('')}</tbody></table></div>`}
function ldPendPut(){const v=$('#v-libro');if(!v||VIEW!=='libro')return;const o=v.querySelector('#ldpend');if(o)o.remove();const h=ldPendHtml();if(!h)return;const m=$('#ldmsg');m?m.insertAdjacentHTML('afterend',h):v.insertAdjacentHTML('afterbegin',h)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ldver]');if(!b)return;const d=XD.docs.find(x=>x.k===b.dataset.ldver);if(!d)return;
  XF.dir=d.dir==='v'?'v':'c';XF.mes=d.m;XF.mha=0;XF.q=d.pf||'';XF.ed=d.k;location.hash='#n'+S.cfg.nit+'-xml';
  setTimeout(()=>{const q=$('#xq');if(q)q.value=XF.q;try{renderXml()}catch(x){}const r=document.querySelector(`[data-xdoc="${typeof CSS!=="undefined"&&CSS.escape?CSS.escape(d.k):d.k}"]`);if(r&&r.scrollIntoView)r.scrollIntoView({block:'center'})},400)});
setTimeout(()=>{const o=window.renderLibro;if(typeof o!=='function')return;window.renderLibro=function(...a){const r=o.apply(this,a);try{ldPendPut()}catch(x){console.log('libdif',x)}return r}},0);

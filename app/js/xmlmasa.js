/* Contablemente App · Tarea 166: Codificar › documentos: marcar varias facturas y ponerles la misma cuenta de una vez
   (cuenta del subtotal, del IVA o contrapartida). Queda como ajuste por factura (PUC.doc), igual que al editar una por una. */
const XSEL=new Set();
function xmFiltrados(){const dir=XF.dir,q=norm(XF.q);return XD.docs.filter(d=>d.dir===dir&&xfMes(d)&&(!q||norm([d.nit,d.nom,d.pf,d.t].join(' ')).includes(q))).slice(0,XFMAX)}
function xmBarra(){const L=xmFiltrados(),n=L.filter(d=>XSEL.has(d.k)).length;
  return`<div class="box" id="xmbar" style="margin:6px 0;padding:8px 10px"><b>Misma cuenta a varias facturas</b> <span class="legend">${n?`${n} marcada${n===1?'':'s'}`:'Marque las facturas en la primera columna (o todas con la casilla del título).'}</span>
  <div class="row" style="margin-top:4px"><label>Aplicar a <select id="xmcampo"><option value="s">Cuenta del subtotal (${XF.dir==='c'?'gasto, costo o activo':'ingreso'})</option><option value="i">Cuenta del IVA</option><option value="t">Contrapartida (${XF.dir==='c'?'por pagar o caja':'por cobrar o caja'})</option></select></label>
  <label>Cuenta <input id="xmcta" data-pl="1" autocomplete="off" style="width:120px" placeholder="Código"></label>
  <button class="pri" id="xmok" data-keep="1"${n?'':' disabled'}>Aplicar a ${n} factura${n===1?'':'s'}</button><button id="xmquita" data-keep="1"${n?'':' disabled'}>Volver a la cuenta del tercero</button><button id="xmnone" data-keep="1"${n?'':' disabled'}>Desmarcar</button></div>
  <p class="note" id="xmmsg"></p></div>`}
function xmDecor(){const T=$('#xdocs');if(!T)return;const L=xmFiltrados(),R=[...T.rows];if(!R.length)return;
  const h=R[0];if(h&&!h.querySelector('#xmall')){const th=document.createElement('th');th.innerHTML=`<input type="checkbox" id="xmall" title="Marcar todas las de la lista"${L.length&&L.every(d=>XSEL.has(d.k))?' checked':''}>`;h.insertBefore(th,h.firstChild)}
  for(let i=1;i<R.length;i++){const r=R[i];if(r.querySelector('.xmck')||r.querySelector('[data-xmx]'))continue;const d=L[i-1],td=document.createElement('td');
    if(d&&!r.classList.contains('tot')){td.innerHTML=`<input type="checkbox" class="xmck" data-k="${esc(d.k)}"${XSEL.has(d.k)?' checked':''}>`}else td.setAttribute('data-xmx','1');r.insertBefore(td,r.firstChild)}
  const o=$('#xmbar');if(o)o.remove();T.closest('.scroll').insertAdjacentHTML('beforebegin',xmBarra())}
function xmAplicar(quitar){const f=$('#xmcampo').value,v=String($('#xmcta').value||'').trim().replace(/\s.*$/,''),msg=$('#xmmsg'),K=xmFiltrados().filter(d=>XSEL.has(d.k)).map(d=>d.k);
  if(!K.length)return;if(!quitar&&!/^\d{4,}$/.test(v)){msg.textContent='Escriba o elija la cuenta (código del PUC).';return}
  if(!quitar&&typeof findC==='function'&&!findC(v)&&!pucName(v)){msg.textContent=`La cuenta ${v} no está en el plan de cuentas. Créela primero en Configuración › Plan de cuentas.`;return}
  PUC.doc=PUC.doc||{};for(const k of K){const O=PUC.doc[k]||(PUC.doc[k]={});if(quitar)delete O[f];else O[f]=v;if(!O.s&&!O.i&&!O.t&&!O.df)delete PUC.doc[k]}
  savePuc();const n=K.length;renderXml();setTimeout(()=>{const m=$('#xmmsg');if(m)m.textContent=quitar?`${n} factura${n===1?'':'s'} volvieron a la cuenta del tercero.`:`Cuenta ${v} aplicada a ${n} factura${n===1?'':'s'}. Si ya estaban en el libro, pulse "Pasar facturas XML del mes" en 3. Comprobantes para actualizarlas.`},50)}
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.classList&&t.classList.contains('xmck')){t.checked?XSEL.add(t.dataset.k):XSEL.delete(t.dataset.k);const o=$('#xmbar');if(o)o.outerHTML=xmBarra();return}
  if(t.id==='xmall'){for(const d of xmFiltrados())t.checked?XSEL.add(d.k):XSEL.delete(d.k);document.querySelectorAll('.xmck').forEach(c=>c.checked=t.checked);const o=$('#xmbar');if(o)o.outerHTML=xmBarra()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#xmok,#xmquita,#xmnone');if(!b)return;
  if(b.id==='xmnone'){XSEL.clear();renderXml();return}xmAplicar(b.id==='xmquita')});
setTimeout(()=>{const o=window.renderXml;if(typeof o!=='function')return;window.renderXml=function(...a){const r=o.apply(this,a);try{xmDecor()}catch(x){console.log('xmlmasa',x)}return r}},0);
/* por cliente o proveedor: marcar varios terceros y ponerles la misma cuenta (queda en el tercero y aplica a todas sus facturas) */
const XTSEL=new Set();
function xtBarra(){const lab=XF.dir==='c'?'proveedor':'cliente',n=XTSEL.size;
  return`<div class="box" id="xtbar" style="margin:6px 0;padding:8px 10px"><b>Misma cuenta a varios ${lab}es</b> <span class="legend">${n?`${n} marcado${n===1?'':'s'}`:`Marque los ${lab}es en la primera columna (o todos con la casilla del título).`}</span>
  <div class="row" style="margin-top:4px"><label>Aplicar a <select id="xtcampo"><option value="s">Cuenta subtotal (${XF.dir==='c'?'gasto, costo o activo':'ingreso'})</option><option value="i">Cuenta IVA</option><option value="t">Cuenta total (contrapartida)</option></select></label>
  <label>Cuenta <input id="xtcta" data-pl="1" autocomplete="off" style="width:120px" placeholder="Código"></label>
  <button class="pri" id="xtok" data-keep="1"${n?'':' disabled'}>Aplicar a ${n} ${lab}${n===1?'':'es'}</button><button id="xtnone" data-keep="1"${n?'':' disabled'}>Desmarcar</button></div>
  <p class="legend" style="margin:2px 0">Aplica a todas las facturas de esos ${lab}es, salvo las que tengan una cuenta propia por factura. Los que se codifican por producto no cambian la cuenta del subtotal.</p><p class="note" id="xtmsg"></p></div>`}
function xtDecor(){const T=$('#xter');if(!T)return;const R=[...T.rows];if(!R.length)return;const ks=[];
  for(let i=1;i<R.length;i++){const r=R[i];if(r.querySelector('.xtck,[data-xtx]'))continue;const s=r.querySelector('select[data-xr][data-f="modo"]'),td=document.createElement('td');
    if(s){const k=s.dataset.xr;ks.push(k);td.innerHTML=`<input type="checkbox" class="xtck" data-k="${esc(k)}"${XTSEL.has(k)?' checked':''}>`}else td.setAttribute('data-xtx','1');r.insertBefore(td,r.firstChild)}
  if(R[0]&&!R[0].querySelector('#xtall')){const th=document.createElement('th');th.innerHTML=`<input type="checkbox" id="xtall" title="Marcar todos"${ks.length&&ks.every(k=>XTSEL.has(k))?' checked':''}>`;R[0].insertBefore(th,R[0].firstChild)}
  const o=$('#xtbar');if(o)o.remove();(T.closest('.scroll')||T).insertAdjacentHTML('beforebegin',xtBarra())}
function xtAplicar(){const f=$('#xtcampo').value,v=String($('#xtcta').value||'').trim().replace(/\s.*$/,''),msg=$('#xtmsg');const K=[...XTSEL];if(!K.length)return;
  if(!/^\d{4,}$/.test(v)){msg.textContent='Escriba o elija la cuenta (código del PUC).';return}
  if(typeof findC==='function'&&!findC(v)&&!pucName(v)){msg.textContent=`La cuenta ${v} no está en el plan de cuentas. Créela primero en Configuración › Plan de cuentas.`;return}
  let n=0,p=0;for(const k of K){const R0=PUC.ter[k]||(PUC.ter[k]={});if(f==='s'&&R0.modo==='prod'){p++;continue}R0[f]=v;n++}
  savePuc();renderXml();setTimeout(()=>{const m=$('#xtmsg');if(m)m.textContent=`Cuenta ${v} aplicada a ${n} tercero${n===1?'':'s'}.${p?` ${p} se codifican por producto y no se cambiaron.`:''} Si sus facturas ya estaban en el libro, pulse "Pasar facturas XML del mes" en 3. Comprobantes para actualizarlas.`},50)}
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.classList&&t.classList.contains('xtck')){t.checked?XTSEL.add(t.dataset.k):XTSEL.delete(t.dataset.k);const o=$('#xtbar');if(o)o.outerHTML=xtBarra();return}
  if(t.id==='xtall'){document.querySelectorAll('.xtck').forEach(c=>{c.checked=t.checked;t.checked?XTSEL.add(c.dataset.k):XTSEL.delete(c.dataset.k)});const o=$('#xtbar');if(o)o.outerHTML=xtBarra()}
  if(t.id==='xdir'){XTSEL.clear();XSEL.clear();renderXml()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#xtok,#xtnone');if(!b)return;if(b.id==='xtnone'){XTSEL.clear();renderXml();return}xtAplicar()});
setTimeout(()=>{const o=window.renderXml;if(typeof o!=='function')return;window.renderXml=function(...a){const r=o.apply(this,a);try{xtDecor()}catch(x){console.log('xmlmasa',x)}return r}},0);

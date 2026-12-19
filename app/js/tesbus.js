/* Contablemente App · Tarea 155: Tesorería › buscar en los extractos cargados los cobros de clientes (y pagos a proveedores).
   Criterios: el NIT o el nombre del tercero en la descripción del movimiento; el valor igual a una factura abierta, a la suma de las más
   antiguas o al saldo; o igual a esos valores menos una retención usual (posible neto). Solo movimientos del año sin registrar:
   sin cuenta y sin cruzar, o incluidos en el comprobante NB de la conciliación rápida (contra caja).
   "Registrar" crea el RC/CE: si el movimiento está libre, débito al banco y se cruza el movimiento; si ya está en el NB, débito a la caja
   (el NB ya llevó el banco contra caja), así no se duplica el banco. */
let TSB={t:null,res:null,run:false};
const TSB_RET=[0.04,0.06,0.11,0.1,0.035,0.025,0.015];
function tsbCC(cxc){const cta=(caPre()[0]||(cxc?'1305':'2205')),C=planAll().filter(x=>x.c.startsWith(cta)&&x.c.length>=6&&!x.ina).map(x=>x.c);return C.includes(cxc?'130505':'220505')?(cxc?'130505':'220505'):(C[0]||(cxc?'130505':'220505'))}
function tsbPalabras(nom){return norm(nom||'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=4&&!['sas','ltda','s.a.s','sociedad','limitada','compania','empresa','grupo','colombia','servicios'].includes(w)).slice(0,2)}
async function tsbMovs(cxc){const out=[];for(let m=1;m<=12;m++){let D=null;try{D=await banLoad(m)}catch(e){}if(!D)continue;
  for(const[c,E]of Object.entries(D))for(const x of (E&&E.mov)||[]){if(cxc?!(x.v>0):!(x.v<0))continue;if(x.tsrc)continue;const bgb=String(x.cx||'').startsWith('BGB:');if((x.cx&&!bgb)||(x.cta&&!bgb))continue;out.push({m,c,x,bgb})}}
  return out}
function tsbMatch(o,mv){const t=String(o.t||''),tc=t.replace(/\D/g,''),W=tsbPalabras(o.nom),out=[];const ab=o.abiertas||[];
  const f0=ab.length?ab[0].f:'';const sums=[];let s=0;for(const d of ab){s=rr2(s+d.sal);sums.push([s,ab.indexOf(d)+1])}
  for(const z of mv){const v=Math.abs(z.x.v),ds=norm(z.x.d||'')+' '+norm(z.x.r||''),dg=String((z.x.d||'')+' '+(z.x.r||'')).replace(/\D/g,' ');
    const porNit=tc.length>=6&&dg.split(/\s+/).some(g=>g.length>=6&&(g===tc||g.startsWith(tc)||tc.startsWith(g)&&g.length>=8));
    const porNom=W.length&&W.every(w=>ds.includes(w));
    let val='',ret=0;const una=ab.find(d=>Math.abs(d.sal-v)<1);
    if(una)val='Igual a '+una.doc;else{const k=sums.find(([sv])=>Math.abs(sv-v)<1);if(k)val=k[1]===ab.length?'Igual al saldo':`Igual a las ${k[1]} facturas más antiguas`}
    if(!val)for(const r of TSB_RET){const d=ab.find(d=>Math.abs(rr2(d.sal*(1-r))-v)<2);if(d){val=`${d.doc} menos ${String(r*100).replace('.',',')} % (posible retención)`;ret=rr2(d.sal-v);break}}
    if(!porNit&&!porNom&&!val)continue;if(!porNit&&!porNom&&f0&&z.x.f<f0)continue;
    out.push({...z,v,ret,mot:[porNit?'NIT en la descripción':porNom?'Nombre en la descripción':'',val].filter(Boolean).join(' · '),fuerte:(porNit||porNom)&&!!val})}
  return out.sort((a,b)=>(b.fuerte-a.fuerte)||a.x.f.localeCompare(b.x.f))}
async function tsbBuscar(t){const cxc=CAF.dir==='v';TSB={t,res:null,run:true};await renderCartera();
  try{const{R}=await caCalc(),mv=await tsbMovs(cxc),usado=new Set(),res=[];
    for(const o of R.filter(o=>!t||o.t===t)){if(!(o.sal>0.5))continue;for(const s of tsbMatch(o,mv)){const id=s.m+'|'+s.c+'|'+s.x.id;if(!t&&!s.fuerte&&usado.has(id))continue;usado.add(id);res.push({...s,o})}}
    TSB={t,res,run:false}}catch(e){console.log('tesbus',e);TSB={t,res:[],run:false}}await renderCartera()}
function tsbHtml(){const cxc=CAF.dir==='v',L=TSB.res;if(TSB.run)return'<p class="legend">Buscando en los extractos del año…</p>';if(!L)return'';
  if(!L.length)return`<p class="note">No encontré ${cxc?'entradas':'salidas'} en los extractos del año que coincidan${TSB.t?' con este tercero':''} (por NIT, nombre o valor). Revise que los extractos estén cargados en Bancos.</p>`;
  return`<table class="t" style="margin:4px 0"><thead><tr>${TSB.t?'':`<th>${cxc?'Cliente':'Proveedor'}</th>`}<th>Fecha</th><th>Banco</th><th>Descripción</th><th style="text-align:right">Valor</th><th>Coincide por</th><th>Retención</th><th></th></tr></thead><tbody>
  ${L.map((s,i)=>`<tr>${TSB.t?'':`<td><b>${esc(s.o.nom)}</b><small style="display:block">NIT ${esc(s.o.t)}</small></td>`}<td>${esc(s.x.f)}</td><td>${esc(s.c)}${s.bgb?'<small style="display:block">en el NB (contra caja)</small>':''}</td><td>${esc(s.x.d||'')}</td><td style="text-align:right">${fm(s.v)}</td>
    <td>${s.fuerte?'<b style="color:#0b6b4c">':''}${esc(s.mot)}${s.fuerte?'</b>':''}</td><td>${cxc?`<input class="tsbret" data-i="${i}" value="${s.ret||0}" style="width:90px;text-align:right">`:''}</td><td><button class="sm pri" data-tsbok="${i}" data-keep="1">${cxc?'Registrar cobro':'Registrar pago'}</button></td></tr>`).join('')}</tbody></table>
  <p class="legend">Se abona a las facturas más antiguas del tercero. La retención que escriba va a 135515 y también disminuye la cuenta por cobrar. Si el movimiento ya estaba en el NB de la conciliación rápida, el ${cxc?'RC':'CE'} se hace contra la caja para no contar dos veces el banco.</p><p class="note" id="tsbmsg"></p>`}
async function tsbRegistrar(i){const s=TSB.res&&TSB.res[i],cxc=CAF.dir==='v',msg=$('#tsbmsg');if(!s)return;const t=s.o.t,nom=s.o.nom,cc=tsbCC(cxc);
  const ret=cxc?rr2(banNum((document.querySelector(`.tsbret[data-i="${i}"]`)||{}).value||0)):0,deb=s.bgb?bgCta('caja'):s.c,tot=rr2(s.v+ret),det=(cxc?'Cobro a ':'Pago a ')+nom+' · extracto '+s.x.f;
  const L=cxc?[[deb,t,s.v,0,det],...(ret?[['135515',t,ret,0,'Retención en la fuente que nos practicaron']]:[]),[cc,t,0,tot,det]]:[[cc,t,s.v,0,det],[deb,t,0,s.v,det]];
  const r=await tsComp(s.x.f,cxc?'RC':'CE',det,L,'TES|'+t+'|'+s.c+'|'+s.x.id,t,'tesoreria');if(r.err){if(msg)msg.textContent='No se hizo: '+r.err;return}
  try{const D=await banLoad(s.m),E=D&&D[s.c],x=E&&E.mov.find(y=>y.id===s.x.id);if(x){x.tsrc=r.x.id;if(!x.cx)x.cx=r.x.id+'#0';await banSave(s.m)}}catch(e){}
  TSB.res.splice(i,1);await renderCartera();const m=$('#tsbmsg')||$('#cainfo');if(m)m.textContent=`Se creó ${r.nom} en ${MESL[r.m]}: ${fm(tot)} de ${nom}.`+(r.m>MESV?` Ponga el mes del encabezado en ${MESL[r.m]} o posterior para verlo en el saldo.`:'')}
async function tsbDecor(){if(VIEW!=='cartera')return;const T=$('#catab');if(!T)return;const cxc=CAF.dir==='v';
  if(!$('#tsbbtn')){const r=$('#caq');if(r)r.closest('label').insertAdjacentHTML('afterend',` <button class="sm" data-keep="1" id="tsbbtn">Buscar ${cxc?'cobros':'pagos'} en los extractos</button>`)}else $('#tsbbtn').textContent=`Buscar ${cxc?'cobros':'pagos'} en los extractos`;
  T.querySelectorAll('[data-tsreg]').forEach(b=>{if(b.parentElement.querySelector('[data-tsbus]'))return;b.insertAdjacentHTML('afterend',`<button class="sm" data-keep="1" data-tsbus="${esc(b.dataset.tsreg)}">Buscar en extractos</button> `)});
  const o=$('#tsbbox');if(o)o.remove();T.querySelectorAll('tr.tsbrow').forEach(r=>r.remove());if(!TSB.run&&!TSB.res)return;
  const h=`<div class="box" style="margin:4px 0;background:#f4f7fd"><b>${cxc?'Cobros':'Pagos'} encontrados en los extractos</b> <button class="sm" id="tsbx" data-keep="1">Cerrar</button>${tsbHtml()}</div>`;
  if(TSB.t){const b=[...T.querySelectorAll('[data-tsbus]')].find(z=>z.dataset.tsbus===TSB.t);if(b){b.closest('tr').insertAdjacentHTML('afterend',`<tr class="tsbrow"><td colspan="12">${h}</td></tr>`);return}}
  T.closest('.scroll')?T.closest('.scroll').insertAdjacentHTML('beforebegin',`<div id="tsbbox">${h}</div>`):T.insertAdjacentHTML('beforebegin',`<div id="tsbbox">${h}</div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#tsbbtn,[data-tsbus],[data-tsbok],#tsbx');if(!b)return;
  if(b.id==='tsbbtn'){tsbBuscar(null);return}if(b.id==='tsbx'){TSB={t:null,res:null,run:false};renderCartera();return}
  if(b.dataset.tsbus!==undefined){if(TSB.t===b.dataset.tsbus&&TSB.res){TSB={t:null,res:null,run:false};renderCartera();return}tsbBuscar(b.dataset.tsbus);return}
  if(b.dataset.tsbok!==undefined){b.disabled=true;tsbRegistrar(+b.dataset.tsbok).finally(()=>{b.disabled=false})}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='cadir'){TSB={t:null,res:null,run:false}}});
setTimeout(()=>{const o=window.renderCartera;if(typeof o!=='function')return;window.renderCartera=async function(...a){const r=await o.apply(this,a);try{await tsbDecor()}catch(e){console.log('tesbus',e)}return r}},0);

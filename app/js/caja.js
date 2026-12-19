/* Contablemente App · Tarea 139: caja como cuenta de paso (método de la firma).
   En Conciliación bancaria: saldo de caja al cierre del mes (debe tender a cero; si es negativo hay ingresos sin soporte o salidas dobles; si crece, faltan ajustes de clientes o proveedores).
   En diciembre: reclasificación del saldo de caja de cierre contra el arqueo (efectivo real a 31 de diciembre), con comprobante CC (k = 'RECAJA|año'). */
const cjCta=()=>(typeof bgCta==='function'?bgCta('caja'):'110505');
async function cjSaldo(){const R=await infSaldos('acum'),c=cjCta();return rr2(R.filter(r=>String(r.c).startsWith(c)).reduce((a,r)=>a+r.fin,0))}
async function cjRender(){if(VIEW!=='conc')return;const ref=$('#comsg');if(!ref)return;let b=$('#cjbox');if(!b){ref.insertAdjacentHTML('afterend','<div class="box" id="cjbox" style="max-width:1100px;margin:10px 0"></div>');b=$('#cjbox')}
  let sal;try{sal=await cjSaldo()}catch(e){b.innerHTML='';return}if(VIEW!=='conc')return;const c=cjCta(),n=(findC(c)||{}).n||'Caja',cerca=Math.abs(sal)<1000;
  let h=`<h3 style="margin:0 0 6px">Caja (${esc(c)} ${esc(n)}) al cierre de ${esc(MESL[MESV])}: <span style="color:${sal<0?'#b8285a':cerca?'#0b6b4c':'#8a5a07'}">${fm(sal)}</span></h3>
    <p class="legend">Caja es la cuenta de paso: las facturas entran contra caja y la conciliación rápida lleva contra caja lo que se mueve por el banco. Con clientes y proveedores ajustados cada mes, el saldo debe tender a cero. <a href="${lnk('cxcp')}">Ajustar cartera y proveedores</a></p>`;
  if(sal<-1)h+=`<p class="note dif">Caja quedó negativa en ${esc(MESL[MESV])} (${fm(sal)}): entró dinero al banco sin factura que lo soporte, o hay una salida registrada dos veces. Revise antes del cierre.</p>`;
  if(MESV===12){const o=LIB.ok&&LIB.k===ldK()?LIB.comps.find(y=>y.k==='RECAJA|'+S.anio&&!y.anu):null;
    h+=`<h3 style="margin:10px 0 6px">Reclasificación de caja al cierre del año</h3>
    <div class="row"><label>Efectivo real a 31 de diciembre (arqueo) <input id="cjarq" inputmode="decimal" value="${esc(String(bgCfg().arqueo&&bgCfg().arqueo[S.anio]||0))}" style="width:140px"></label>
    <label>Diferencia a la cuenta <input id="cjdst" value="${esc(bgCfg().cjdst||'')}" placeholder="Ej. 138095 o 238095" style="width:120px" list="puclist"></label>
    <button class="pri" id="cjgo" data-keep="1">${o?`Actualizar ${o.t}-${o.n}`:'Reclasificar el saldo de caja'}</button></div>
    <p class="legend">Se reclasifica la diferencia entre el saldo de caja y el arqueo. Si caja es mayor que el efectivo real, va al débito de la cuenta elegida (por ejemplo anticipos o deudores varios); si es menor (o negativa), va al crédito (por ejemplo cuentas por pagar a socios o ingresos por identificar). La cuenta depende de lo que explique la diferencia: revísela antes de hacerlo.</p><p class="note" id="cjmsg"></p>`}
  b.innerHTML=h}
async function cjReclasificar(){const msg=$('#cjmsg'),arq=banNum($('#cjarq').value),dst=String($('#cjdst').value||'').replace(/\D/g,''),c=cjCta();
  if(!dst||!findC(dst)){msg.textContent='Escriba una cuenta que exista en el plan de cuentas.';return}if(dst.startsWith(c)){msg.textContent='La cuenta destino no puede ser la misma caja.';return}
  if(typeof mesCerrado==='function'&&mesCerrado(12)){msg.textContent='Diciembre está cerrado.';return}
  const G=bgCfg();G.arqueo=G.arqueo||{};G.arqueo[S.anio]=arq;G.cjdst=dst;banRegSave();
  const k='RECAJA|'+S.anio,[n,a]=[S.cfg.nit,S.anio];if(LIB.k!==ldK()||!LIB.ok)await loadLibro(n,a,12);const o=LIB.comps.find(y=>y.k===k&&!y.anu);
  const L0=o?o.l:[],sal0=await cjSaldo(),previo=rr2(L0.filter(l=>l[0]===c).reduce((s2,l)=>s2+(+l[2]||0)-(+l[3]||0),0)),sal=rr2(sal0-previo),d=rr2(sal-arq);
  if(Math.abs(d)<1){msg.textContent=`Caja (${fm(sal)}) ya coincide con el arqueo: no hay nada que reclasificar.`;if(o){o.anu=1;await saveLibro()}return}
  const det='Reclasificación del saldo de caja al cierre '+a,L=d>0?[[dst,'',d,0,det],[c,'',0,d,det]]:[[c,'',-d,0,det],[dst,'',0,-d,det]],f=a+'-12-31';
  if(o){o.l=L;o.f=f;o.ed=(o.ed||[]).concat({at:Date.now(),por:ME.id||''})}else{const num=await nextNum('CC');LIB.comps.push({id:'CC-'+num+'-'+Date.now().toString(36),t:'CC',n:num,f,ter:'',det,l:L,k,src:'caja',por:ME.id||'',at:Date.now()})}
  const ok=await saveLibro(),x=LIB.comps.find(y=>y.k===k&&!y.anu);await cjRender();const z=$('#cjmsg');if(z)z.textContent=ok?`${o?'Se actualizó':'Se creó'} ${x.t}-${x.n}: ${fm(Math.abs(d))} de caja a ${dst}. Caja queda en ${fm(arq)}.`:'No se pudo guardar el libro.'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#cjgo');if(b){b.disabled=true;cjReclasificar()}});
setTimeout(()=>{const o=window.renderConc;if(typeof o!=='function')return;window.renderConc=async function(...a){const r=await o.apply(this,a);try{await cjRender()}catch(x){console.log('caja',x)}return r}},0);

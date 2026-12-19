/* Contablemente App · Tarea 186: un solo indicador de estado en una franja bajo la cabecera (no flota sobre el contenido).
   - "Guardado · hh:mm" cuando la sesión puede editar y la última escritura salió bien.
   - "Solo lectura" cuando otra sesión tiene la empresa abierta (modo consulta), con detalle, "Volver a intentar" y "Editar aquí".
   - "Error al guardar" con "Reintentar" cuando una escritura falla (js/guardado.js).
   Reemplaza el aviso flotante de modo consulta y el texto "Guardado en línea" del menú. No cambia quién edita ni cómo se guarda. */
(function(){const st=document.createElement('style');st.textContent=`
html body #robar{display:none!important}
html body #savest{display:none!important}
#pbest{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:8px 24px;min-height:36px;box-sizing:border-box;background:var(--surf,#fff);border-bottom:1px solid var(--line,#D1D1D6);font-size:13px;color:var(--mut,#6C6C70)}
#pbest .pbe{display:inline-flex;align-items:center;gap:6px;font-weight:600;color:var(--ink,#000)}
#pbest .pbe i{width:10px;height:10px;border-radius:50%;background:var(--ok,#008932);flex:none}
#pbest[data-s="ro"] .pbe i{background:#6C6C70}
#pbest[data-s="err"]{background:#FFEFEF}
#pbest[data-s="err"] .pbe{color:var(--errt,#DB0004)}#pbest[data-s="err"] .pbe i{background:var(--errt,#DB0004)}
#pbest .pbt{color:var(--mut,#6C6C70)}
#pbest .pbm{color:var(--ink,#000);font-weight:500}
#pbest button{min-height:32px!important;padding:4px 12px!important;font-size:13px!important}
#pbest .pbd{flex-basis:100%;color:var(--mut,#6C6C70);line-height:1.4}
#pbest .pbd[hidden]{display:none}
@media print{#pbest{display:none}}`;document.head.appendChild(st)})();
const PBE={s:'ok',t:0,err:'',msg:'',mt:null,det:false};
const pbHora=t=>new Date(t).toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'});
function pbEstArmar(){let b=document.getElementById('pbest');if(b)return b;const h=document.querySelector('header');if(!h)return null;
  b=document.createElement('div');b.id='pbest';b.setAttribute('role','status');b.setAttribute('aria-live','polite');h.after(b);return b}
function pbEstado(){const b=pbEstArmar();if(!b)return;const ro=typeof RO!=='undefined'&&RO;const s=ro?'ro':PBE.s;b.dataset.s=s;
  let h='';
  if(s==='ro'){const yo=ro.yo;h=`<span class="pbe"><i></i>Solo lectura</span><span class="pbt">Los cambios no se guardan mientras otra sesión tenga esta empresa abierta.</span>`
    +`<button class="sm" type="button" data-keep="1" data-ic="1" id="pbedet">${PBE.det?'Ocultar detalle':'Ver detalle'}</button>`
    +`<button class="sm" type="button" data-keep="1" data-ic="1" id="pberev">Volver a intentar</button>`+(yo?`<button class="sm" type="button" data-keep="1" data-ic="1" id="pbetake">Editar aquí</button>`:'')
    +`<span class="pbd" id="pbedtx"${PBE.det?'':' hidden'}></span>`}
  else if(s==='err')h=`<span class="pbe"><i></i>Error al guardar</span><span class="pbt">El último cambio no quedó guardado en línea.</span><button class="sm pri" type="button" data-keep="1" data-ic="1" id="pberetry">Reintentar</button>`
  else h=`<span class="pbe"><i></i>Guardado</span><span class="pbt">${PBE.t?'a las '+pbHora(PBE.t):'sin cambios en esta sesión'}</span>`;
  if(PBE.msg)h+=`<span class="pbm"></span>`;
  if(b.dataset.h!==h){b.innerHTML=h;b.dataset.h=h}
  const m=b.querySelector('.pbm');if(m)m.textContent='· '+PBE.msg;
  const d=b.querySelector('#pbedtx');if(d){const t=document.getElementById('robtxt');d.textContent=t?t.textContent:''}}
/* resultado de cada escritura (lo emite js/guardado.js) */
window.addEventListener('pbguardado',e=>{if(e.detail.ok){if(typeof PBFAIL==='undefined'||!PBFAIL.size){PBE.s='ok';PBE.t=Date.now()}}else{PBE.s='err';PBE.err=e.detail.err}pbEstado()});
/* mensajes de la app que antes salían junto al menú: los de estado se reemplazan; los demás se muestran un momento en la franja */
const PBEST_RE=/^(Guardado|Guardando|Cambios pendientes|Conectando|Cargando|Modo consulta|Sigue en modo consulta|Ya puede editar|Revisando|La empresa quedó libre)/i;
function pbSave(){const s=document.getElementById('savest');if(!s)return;const t=(s.textContent||'').trim();if(!t||t===PBE.last)return;PBE.last=t;
  if(/^Guardado en este navegador/i.test(t)&&!(typeof db!=='undefined'&&db)){PBE.s='ok';PBE.t=Date.now()}
  if(!PBEST_RE.test(t)){PBE.msg=t;clearTimeout(PBE.mt);PBE.mt=setTimeout(()=>{PBE.msg='';pbEstado()},6000)}pbEstado()}
setTimeout(()=>{const s=document.getElementById('savest');if(s)new MutationObserver(()=>{PBE.last='';pbSave()}).observe(s,{childList:true,characterData:true,subtree:true});
  const r=document.getElementById('robar');if(r)new MutationObserver(pbEstado).observe(r,{attributes:true,childList:true,subtree:true,characterData:true});
  const o=window.applyRO;if(typeof o==='function')window.applyRO=function(...a){const x=o.apply(this,a);try{pbEstado()}catch(e){}return x};
  pbEstado()},0);
/* la burbuja de avisos ya no se corre por el aviso flotante, que ahora está en la franja */
window.avPos=function(){const n=document.getElementById('nav');if(!n)return;const b=document.getElementById('avbub');if(b)b.style.top=Math.max(8,n.getBoundingClientRect().bottom+10)+'px'};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#pbest button');if(!t)return;
  if(t.id==='pbedet'){PBE.det=!PBE.det;pbEstado()}
  else if(t.id==='pberev'){const x=document.getElementById('lkretry');if(x)x.click()}
  else if(t.id==='pbetake'){const x=document.getElementById('lktake');if(x)x.click()}
  else if(t.id==='pberetry'&&typeof pbReintentar==='function'){t.disabled=true;t.textContent='Reintentando…';pbReintentar().then(()=>{if(!PBFAIL.size){PBE.s='ok';PBE.t=Date.now()}pbEstado()})}});
setInterval(pbEstado,5000);

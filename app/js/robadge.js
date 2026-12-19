/* Contablemente App · 18-dic-2026: etiqueta "Solo lectura" en la barra fija de navegación (opción A).
   La franja de estado (estado.js) se va al bajar la pantalla y no se ve con el encabezado oculto. Esta etiqueta vive en la
   barra de "Panel de control · Mes", que siempre queda arriba. Al pulsarla muestra el detalle (quién tiene la empresa y desde
   qué hora). "Editar aquí" (si es usted mismo en otra pestaña) o "Volver a intentar" usan los mismos botones de siempre.
   Solo cambia lo que se ve; no lee ni escribe datos. */
(function(){const st=document.createElement('style');st.textContent=`
#robadge{display:inline-flex;align-items:center;gap:6px;margin-left:10px;position:relative;vertical-align:middle}
#robadge[hidden]{display:none!important}
#robadge .rbt{display:inline-flex;align-items:center;gap:6px;min-height:30px!important;padding:3px 10px!important;border-radius:999px!important;border:1px solid #e0a800!important;background:#fff4d6!important;color:#5c4400!important;font-size:13px!important;font-weight:700!important;cursor:pointer}
#robadge .rbt i{width:9px;height:9px;border-radius:50%;background:#e0a800;flex:none}
#robadge .rba{min-height:30px!important;padding:3px 10px!important;font-size:13px!important;border-radius:8px!important}
#robdet{position:absolute;top:calc(100% + 8px);left:0;z-index:60;width:min(420px,80vw);background:#fffdf5;color:#3d2e00;border:1px solid #e8c75a;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.15);padding:10px 12px;font-size:12.5px;line-height:1.4;font-weight:400}
#robdet[hidden]{display:none}
@media print{#robadge{display:none!important}}`;document.head.appendChild(st)})();
function rbArmar(){let w=document.getElementById('robadge');if(w)return w;const ref=document.getElementById('modname');if(!ref)return null;
  ref.insertAdjacentHTML('afterend','<span id="robadge" role="status" aria-live="polite" hidden><button type="button" class="rbt" id="rbver" title="Ver por qué" data-keep="1"><i></i>Solo lectura</button><button type="button" class="sm rba" id="rbacc" data-keep="1"></button><span id="robdet" hidden></span></span>');
  return document.getElementById('robadge')}
function rbPintar(){const w=rbArmar();if(!w)return;const ro=typeof RO!=='undefined'&&RO;w.hidden=!ro;if(!ro){const d=document.getElementById('robdet');if(d)d.hidden=true;return}
  const a=document.getElementById('rbacc');a.textContent=RO.yo?'Editar aquí':'Volver a intentar';a.dataset.yo=RO.yo?'1':'';
  const t=document.getElementById('robtxt');document.getElementById('robdet').textContent=(t&&t.textContent)||'Otra sesión tiene esta empresa abierta. Puede mirar todo, pero lo que cambie aquí no se guarda.'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#rbver,#rbacc');
  if(!b){const d=document.getElementById('robdet');if(d&&!d.hidden&&!(e.target.closest&&e.target.closest('#robadge')))d.hidden=true;return}
  if(b.id==='rbver'){const d=document.getElementById('robdet');rbPintar();d.hidden=!d.hidden;return}
  const x=document.getElementById(b.dataset.yo?'lktake':'lkretry');if(x)x.click()});
{const o=window.applyRO;if(typeof o==='function')window.applyRO=function(...a){const r=o.apply(this,a);try{rbPintar()}catch(e){}return r}}
setTimeout(()=>{try{rbPintar();const r=document.getElementById('robar');if(r)new MutationObserver(()=>{try{rbPintar()}catch(e){}}).observe(r,{attributes:true,childList:true,subtree:true,characterData:true})}catch(e){}},0);

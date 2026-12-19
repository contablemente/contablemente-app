/* Contablemente App · Tareas 128 y 129: todas las advertencias se muestran en una burbuja tipo comentario que sale del encabezado
   (arriba a la derecha, debajo del menú fijo), en lugar de recuadros rojos dentro de la página.
   Fuentes: los avisos de Nómina (fechas de ingreso) y cualquier advertencia roja (.note.dif) de la pantalla abierta que sea solo texto o enlaces.
   Las que tienen campos o botones propios se quedan en la página para que sigan funcionando.
   "Ver" despliega el detalle; la X la cierra hasta que cambien los avisos. */
(function(){const st=document.createElement('style');st.textContent=`
#avbub{position:fixed;right:22px;z-index:45;max-width:440px;background:#fff8e6;color:#5c4400;border:1px solid #e8c75a;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.15);font-size:12.5px;line-height:1.35}
#avbub[hidden]{display:none}
#avbub::before{content:'';position:absolute;top:-7px;right:34px;width:12px;height:12px;background:#fff8e6;border-left:1px solid #e8c75a;border-top:1px solid #e8c75a;transform:rotate(45deg)}
#avbub .avh{display:flex;align-items:center;gap:8px;padding:6px 8px 6px 10px}
#avbub .avh b{font-weight:800}#avbub .avi{flex:none;width:18px;height:18px;border-radius:50%;background:#e0a800;color:#fff;font-weight:900;text-align:center;line-height:18px;font-size:12px}
#avbub button{border:0;background:transparent;color:#5c4400;font:inherit;font-weight:700;cursor:pointer;padding:2px 6px;border-radius:6px;min-height:0}
#avbub button:hover{background:#f3e2a8}#avbub .avx{margin-left:auto;font-size:15px;line-height:1}
#avbub ul.avl{margin:0;padding:0 12px 8px 30px;max-height:300px;overflow:auto}#avbub ul.avl>li{margin:4px 0}
#avbub ul.avl ul{margin:2px 0;padding-left:16px}#avbub a{color:#7a4f00;font-weight:700}
.avhid{display:none!important}
#robar{position:fixed!important;top:auto;right:22px;left:auto;z-index:46;max-width:440px;margin:0!important;background:#fff8e6!important;color:#5c4400!important;border:1px solid #e8c75a!important;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.15);font-size:12.5px;line-height:1.35;padding:6px 8px 6px 10px!important;gap:6px 8px!important}
#robar::before{content:'';position:absolute;top:-7px;right:34px;width:12px;height:12px;background:#fff8e6;border-left:1px solid #e8c75a;border-top:1px solid #e8c75a;transform:rotate(45deg)}
#robar.flash{outline:3px solid #e0a800!important}
#robar .roh{display:flex;align-items:center;gap:8px;width:100%}#robar .roh b{font-weight:800}
#robar #robtxt{width:100%}#robar:not(.roab) #robtxt{display:none}
#robar button{border:1px solid #e8c75a;background:#fff;color:#5c4400;font-size:12px;min-height:0;padding:3px 9px;border-radius:8px}
#robar button.icx .btx{max-width:none!important;margin-left:5px!important}#robar button.icx{gap:0}#robar button.rov{border:0;background:transparent;font-weight:700}
@media print{#avbub{display:none}.avhid{display:block!important}}`;document.head.appendChild(st)})();
let AVOPEN=false,AVCERR='',AVNOM=[];
function avPos(){const n=$('#nav');if(!n)return;let top=Math.max(8,n.getBoundingClientRect().bottom+10);const r=$('#robar');
  if(r&&!r.hidden){r.style.top=top+'px';top=r.getBoundingClientRect().bottom+12}const b=$('#avbub');if(b)b.style.top=top+'px'}
/* aviso de "Modo consulta" (otra sesión abierta) en el mismo formato de burbuja */
function roArmar(){const r=$('#robar');if(!r)return;if(!r.querySelector('.roh')){r.insertAdjacentHTML('afterbegin','<div class="roh"><span class="avi" style="flex:none;width:18px;height:18px;border-radius:50%;background:#e0a800;color:#fff;font-weight:900;text-align:center;line-height:18px;font-size:12px">!</span><b>Modo consulta: los cambios no se guardan</b><button class="rov" id="rover" data-keep="1">Ver</button></div>');
    for(const id of ['lkretry','lktake']){const x=document.getElementById(id);if(x){x.dataset.keep='1';x.dataset.ic='1'}}}avPos()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#rover');if(!t)return;const r=$('#robar');r.classList.toggle('roab');t.textContent=r.classList.contains('roab')?'Ocultar':'Ver';avPos()});
setTimeout(()=>{roArmar();const r=$('#robar');if(r)new MutationObserver(()=>{roArmar()}).observe(r,{attributes:true,attributeFilter:['hidden']});
  const o=window.applyRO;if(typeof o==='function')window.applyRO=function(...a){const x=o.apply(this,a);try{roArmar()}catch(e){}return x}},0);
function avScan(){const v=document.getElementById('v-'+VIEW);const L=[];if(!v)return L;
  v.querySelectorAll('.note.dif').forEach(el=>{if(el.closest('#avbub'))return;const t=(el.textContent||'').trim();
    if(!t||el.querySelector('input,select,textarea,button,[id]')){el.classList.remove('avhid');return}
    const vis=el.classList.contains('avhid')||(el.offsetParent!==null&&!el.closest('[hidden]'));if(!vis)return;
    el.classList.add('avhid');L.push(el.tagName==='UL'||el.tagName==='OL'?`<ul>${el.innerHTML}</ul>`:el.innerHTML)});
  return L}
function avTitulo(){if(VIEW==='nomina')return'de nómina';try{const m=typeof modOf==='function'?modOf(VIEW):null,it=m&&m.it.find(i=>i[0]===VIEW||(i[3]||[]).includes(VIEW));return it?'· '+String(it[1]).replace(/^\d+\.\s*/,''):''}catch(e){return''}}
let AVSHOW=null;
function avVK(){return'rst-avvistos-'+((S&&S.cfg&&S.cfg.nit)||'')}
function avVistos(){try{return new Set(JSON.parse(localStorage.getItem(avVK())||'[]'))}catch(e){return new Set()}}
function avH(t){t=String(t).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return VIEW+':'+h}
function avMarcar(L){try{const V=avVistos();for(const t of L)V.add(avH(t));localStorage.setItem(avVK(),JSON.stringify([...V].slice(-800)))}catch(e){}}
function avRender(){let b=$('#avbub');if(!b){b=document.createElement('div');b.id='avbub';b.setAttribute('role','status');document.body.appendChild(b)}
  const V=avVistos(),L=AVOPEN&&AVSHOW?AVSHOW:(VIEW==='nomina'?AVNOM:[]).concat(avScan()).filter(t=>!V.has(avH(t))),k=VIEW+'|'+L.join('|');
  if(!L.length||VIEW==='inicio'||AVCERR===k){b.hidden=true;b.dataset.k=k;return}
  if(b.dataset.k===k&&!b.hidden&&b.dataset.o===String(AVOPEN))return;
  b.hidden=false;b.dataset.k=k;b.dataset.o=String(AVOPEN);
  b.innerHTML=`<div class="avh"><span class="avi">!</span><b>${L.length} aviso${L.length===1?'':'s'} ${esc(avTitulo())}</b><button id="avver">${AVOPEN?'Ocultar':'Ver'}</button>${VIEW==='nomina'&&AVNOM.length?'<button id="avir">Ir a Empleados</button>':''}<button class="avx" id="avx" title="Cerrar" aria-label="Cerrar">×</button></div>${AVOPEN?`<ul class="avl">${L.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}`;avPos()}
let AVT=0;const avLuego=()=>{clearTimeout(AVT);AVT=setTimeout(()=>{try{avRender()}catch(e){console.log('avisos',e)}},120)};
window.addEventListener('resize',avPos);window.addEventListener('scroll',avPos,{passive:true});
window.addEventListener('hashchange',()=>{AVOPEN=false;AVSHOW=null;avLuego()});
function avActual(){const V=avVistos();return(VIEW==='nomina'?AVNOM:[]).concat(avScan()).filter(t=>!V.has(avH(t)))}
setTimeout(()=>{const m=document.querySelector('main');if(m)new MutationObserver(avLuego).observe(m,{childList:true,subtree:true,characterData:true});avLuego()},0);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#avver,#avir,#avx');if(!t)return;const b=$('#avbub');
  if(t.id==='avx'){avMarcar(AVSHOW||avActual());AVOPEN=false;AVSHOW=null;AVCERR=b.dataset.k||'';b.hidden=true;return}
  if(t.id==='avver'){if(!AVOPEN){AVSHOW=avActual();avMarcar(AVSHOW);AVOPEN=true}else{AVOPEN=false;AVSHOW=null}avRender();return}
  if(t.id==='avir'){NTAB='emp';renderNom()}});
/* avisos que arma la nómina (fechas de ingreso) */
setTimeout(()=>{const o=window.pilaDecor;if(typeof o!=='function')return;window.pilaDecor=function(){o();try{const L=[];
  for(const id of ['pnini','pnpend','pnest']){const el=document.getElementById(id);if(!el)continue;L.push(esc(el.textContent.trim().replace(/^Pendiente:\s*/,'')));el.remove()}
  AVNOM=L;avLuego()}catch(x){console.log('avisos',x)}}},0);

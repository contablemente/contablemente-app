/* Contablemente App · Tarea 193: ocultar el encabezado para trabajar con más espacio.
   "Ocultar encabezado" esconde el logo, el título y la barra de empresa, año y mes, y deja una franja delgada con la empresa
   y el periodo, más el botón "Mostrar encabezado". La preferencia se recuerda en este navegador (clave rst-enc-oculto).
   Solo cambia lo que se ve; no lee ni escribe datos. */
(function(){const st=document.createElement('style');st.textContent=`
body.encoculto header.top>.brand,body.encoculto header.top>.topbar{display:none!important}
#encmini{display:none;align-items:center;gap:12px;flex-wrap:wrap;padding:6px 24px;min-height:40px;box-sizing:border-box;background:var(--surf,#fff);border-bottom:1px solid var(--line,#D1D1D6);font-size:13px;color:var(--mut,#6C6C70)}
body.encoculto #encmini{display:flex}
#encmini b{color:var(--ink,#000);font-weight:600;font-size:14px;max-width:60vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#encmini .encsel{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--mut,#6C6C70)}
#encmini select{min-height:32px;padding:2px 8px;font-size:13px}
#encmini button,#encbtn{min-height:32px!important;padding:4px 12px!important;font-size:13px!important}
@media print{#encmini,#encbtn{display:none!important}}`;document.head.appendChild(st)})();
const ENCK='rst-enc-oculto';
function encOculto(){try{return localStorage.getItem(ENCK)==='1'}catch(e){return false}}
function encAplicar(v){document.body.classList.toggle('encoculto',!!v);try{localStorage.setItem(ENCK,v?'1':'0')}catch(e){}encPintar()}
function encPintar(){const h=document.querySelector('header.top');if(!h)return;
  let m=document.getElementById('encmini');if(!m){m=document.createElement('div');m.id='encmini';h.prepend(m)}
  const F=(typeof S!=='undefined'&&S&&S.cfg)||{},mesN=typeof MESL!=='undefined'&&typeof MESV!=='undefined'?MESL[MESV]:'';
  const t=`${F.razon||''}${F.nit?' · NIT '+F.nit+(F.dv?'-'+F.dv:''):''}`,p=`${mesN} de ${(typeof S!=='undefined'&&S&&S.anio)||''}`;
  /* año y mes se pueden cambiar sin abrir el encabezado: estas listas copian las de arriba y les pasan el cambio */
  const sa=document.getElementById('anio'),sm=document.getElementById('mes'),op=s=>s?[...s.options].map(o=>`<option value="${esc(o.value)}"${o.value===s.value?' selected':''}>${esc(o.textContent)}</option>`).join(''):'';
  const html=`<b title="${esc(t)}">${esc(t)}</b><label class="encsel">Año<select id="encanio" aria-label="Año">${op(sa)}</select></label><label class="encsel">Mes<select id="encmes" aria-label="Mes">${op(sm)}</select></label><button type="button" class="sm" id="encshow" data-keep="1" data-ic="1">Mostrar encabezado</button>`;
  const act=document.activeElement&&/^enc(anio|mes)$/.test(document.activeElement.id);
  if(m.dataset.h!==html&&!act){m.innerHTML=html;m.dataset.h=html}
  const bar=document.querySelector('header.top .empbar');if(bar&&!document.getElementById('encbtn')){const b=document.createElement('button');b.type='button';b.className='sm';b.id='encbtn';b.dataset.keep='1';b.dataset.ic='1';b.textContent='Ocultar encabezado';b.title='Esconde el logo y la barra de empresa para dar más espacio. Se vuelve a mostrar con "Mostrar encabezado".';const ref=document.getElementById('linkmsg');ref?bar.insertBefore(b,ref):bar.appendChild(b)}}
document.addEventListener('change',e=>{const t=e.target;if(!t||!/^enc(anio|mes)$/.test(t.id))return;const o=document.getElementById(t.id==='encanio'?'anio':'mes');if(!o||o.value===t.value)return;o.value=t.value;o.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(encPintar,300)});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#encbtn,#encshow');if(!t)return;encAplicar(t.id==='encbtn');if(t.id==='encshow')window.scrollTo({top:0})});
setTimeout(()=>{if(typeof ROID!=='undefined'){ROID.add('encbtn');ROID.add('encshow')}encAplicar(encOculto())},0);
setInterval(encPintar,1500);

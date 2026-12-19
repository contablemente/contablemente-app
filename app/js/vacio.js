/* Contablemente App · Tarea 186: cuando una lista o tabla de la vista abierta no tiene datos, se muestra un mensaje claro debajo de su título.
   Solo agrega un aviso visual al lado; no toca la tabla, los datos ni lo que se guarda. */
(function(){const st=document.createElement('style');st.textContent=`
html body .pbvac{display:flex;align-items:center;gap:10px;max-width:800px;margin:8px 0 16px;padding:14px 16px;border:1px dashed var(--line,#D1D1D6);border-radius:12px;background:var(--surf,#fff);color:var(--mut,#6C6C70);font-size:15px;line-height:1.4}
html body .pbvac[hidden]{display:none}
html body .pbvac svg{flex:none;width:20px;height:20px;color:var(--mut,#6C6C70)}`;document.head.appendChild(st)})();
/* mensaje por lista; las demás usan el mensaje general */
const PBVAC={riven:'No hay vencimientos próximos.',pcent:'Aún no hay entregas registradas.',saltab:'Aún no hay saldos iniciales cargados para este año.',
  ldtab:'Aún no hay comprobantes registrados.',bntab:'Aún no hay movimientos de extractos cargados.',axtab:'No hay movimientos para la cuenta y el periodo elegidos.',
  cxter:'Aún no hay reglas por tercero.',exmap:'Aún no hay cuentas asignadas a los conceptos del 1001.',dxtab:'Aún no hay documentos cargados para este periodo.',
  tertab:'Aún no hay terceros registrados.',puctab:'Aún no hay cuentas en el plan.',cietab:'Aún no hay saldos de cierre cargados.','nm-emp':'Aún no hay empleados registrados.'};
/* listas que ya explican su estado en otro texto, avisos que solo aparecen si hay algo, o cajas de ayuda */
const PBVSKIP=new Set(['i3tab','i5tab','gmfalt','toksteps']);
const PBVICO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/></svg>';
function pbVis(e){for(let x=e;x&&x!==document.body;x=x.parentElement){if(x.hidden||getComputedStyle(x).display==='none')return false}return true}
function pbVacia(e){if(e.tagName==='TABLE'){if(!e.rows.length)return true;return![...e.rows].some(r=>r.querySelector('td'))}
  return!e.textContent.trim()&&!e.querySelector('input,select,button,textarea')}
function pbVacio(){const sec=[...document.querySelectorAll('section.view')].find(s=>pbVis(s));
  for(const p of document.querySelectorAll('.pbvac')){const t=p._pbt;if(!t||!t.isConnected||!sec||!sec.contains(t))p.hidden=true}
  if(!sec)return;
  for(const e of sec.querySelectorAll('table,ul[id]:not(.dif),ol[id]')){const box=e.id?null:e.parentElement.closest('[id]');const k=e.id||(box&&box!==sec?box.id:'');
    if(!k||PBVSKIP.has(k)||e.closest('details,.pbvac')||e.parentElement.closest('table'))continue;
    const anc=e.parentElement.classList.contains('scroll')?e.parentElement:e;let p=anc.nextElementSibling;
    if(!p||!p.classList.contains('pbvac')||p._pbt!==e){p=document.createElement('p');p.className='pbvac';p._pbt=e;p.dataset.for=k;p.setAttribute('role','status');p.hidden=true;
      p.innerHTML=PBVICO+'<span></span>';p.querySelector('span').textContent=PBVAC[k]||'Aún no hay información en esta sección.';anc.after(p)}
    const ver=pbVis(anc)&&pbVacia(e);if(p.hidden===ver)p.hidden=!ver}}
setInterval(pbVacio,600);window.addEventListener('hashchange',()=>setTimeout(pbVacio,80));

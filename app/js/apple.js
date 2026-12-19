/* Contablemente App · Tarea 185: rediseño estilo Apple en modo claro (aprobado en la copia de prueba, pasos 3 a 7). Solo presentación; no lee ni escribe datos.
   - La hoja css/apple.css queda siempre al final del <head>, después de los estilos que agregan otros scripts.
   - Menú lateral: empuja el contenido al abrirse y se cierra al elegir una opción (hasta que el cursor salga).
   - La barra fija de totales del mes informa su alto (--rfh) para reservar ese espacio abajo y no tapar contenido. */
(()=>{const al=()=>{const l=document.getElementById('applecss');if(l&&l.parentNode&&l!==document.head.lastElementChild)document.head.appendChild(l)};
  document.addEventListener('DOMContentLoaded',al);window.addEventListener('load',al);[800,2000,5000].forEach(t=>setTimeout(al,t));
  try{new MutationObserver(al).observe(document.head,{childList:true})}catch(e){}})();
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('#lateral a,#lateral .lt');if(!a)return;const L=document.getElementById('lateral');if(!L)return;
  L.classList.add('lcerr');try{document.activeElement&&document.activeElement.blur()}catch(x){}});
document.addEventListener('mouseout',e=>{const L=document.getElementById('lateral');if(!L||!L.classList.contains('lcerr'))return;if(!e.relatedTarget||!L.contains(e.relatedTarget))L.classList.remove('lcerr')});
(()=>{let ro=null;const med=()=>{const f=document.getElementById('resfijo');const h=f&&getComputedStyle(f).display!=='none'?f.getBoundingClientRect().height:0;document.documentElement.style.setProperty('--rfh',Math.ceil(h)+'px');
    if(f&&!ro&&typeof ResizeObserver==='function'){ro=new ResizeObserver(med);ro.observe(f)}};
  window.addEventListener('resize',med);setInterval(med,1000);document.addEventListener('DOMContentLoaded',med)})();

/* Opción A de formato (11-dic-2026): menú lateral fijo a la izquierda con los módulos.
   Angosto (solo íconos); al pasar el mouse se abre y muestra los nombres. El módulo de la pantalla abierta queda resaltado.
   En pantallas angostas (celular) no se muestra y queda el menú de siempre. */
if(typeof ICO!=='undefined'&&!ICO.home)ICO.home='<path d="M5 12l-2 0l9 -9l9 9l-2 0"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"/><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6"/>';
function renderLateral(){if(typeof MODS==='undefined'||!S||!S.cfg||!S.cfg.nit)return;let L=$('#lateral');
  if(!L){L=document.createElement('nav');L.id='lateral';L.setAttribute('aria-label','Módulos');document.body.prepend(L);document.body.classList.add('conlat')}
  const cur=VIEW==='inicio'?null:modOf(VIEW),ic=n=>typeof icoSvg==='function'?icoSvg(n):'';
  const it=MODS.filter(m=>!m.adm||ME.rol==='admin').map(m=>{const ok=vis(m).filter(i=>!i[2]);if(!ok.length)return'';
    return `<a class="lt${cur&&cur.id===m.id?' on':''}" href="${lnk(ok[0][0])}" title="${esc(m.n)}">${ic(MICO[m.id]||'file-text')}<span>${esc(m.n)}</span></a>`}).join('');
  L.innerHTML=`<a class="lt${VIEW==='inicio'?' on':''}" href="${lnk('inicio')}" title="Panel de control">${ic('home')}<span>Panel de control</span></a><hr>`+it}
{const o=window.renderNav;if(typeof o==='function')window.renderNav=function(...a){const r=o.apply(this,a);try{renderLateral()}catch(e){}return r}}
setTimeout(()=>{try{renderLateral()}catch(e){}},0);

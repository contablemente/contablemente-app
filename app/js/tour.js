/* Contablemente App · Tarea 187: Recorrido guiado para usuarios nuevos.
   Se abre solo la primera vez y se puede volver a ver desde el botón "Ayuda" del menú.
   Recuerda que ya se vio con la clave del navegador "rst-tour-visto". No toca datos de empresas. */
(function(){const st=document.createElement('style');st.textContent=`
#pbtour{position:fixed;inset:0;z-index:200;pointer-events:none}
#pbtour .tspot{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.45);outline:3px solid #fff;transition:all .2s ease;pointer-events:none}
#pbtour .tcard{position:fixed;width:min(360px,calc(100vw - 32px));background:#fff;color:#000;border-radius:16px;padding:18px 20px;box-shadow:0 12px 32px rgba(0,0,0,.25);pointer-events:auto;font-size:15px;line-height:1.45}
#pbtour .tcard small{display:block;font-size:12px;color:#6C6C70;margin-bottom:4px}
#pbtour .tcard h4{margin:0 0 6px;font-size:17px;font-weight:600}
#pbtour .tcard p{margin:0 0 14px;color:#1C1C1E}
#pbtour .tbtn{display:flex;gap:8px;justify-content:flex-end}
#pbtour .tbtn button{min-height:40px}
#pbayuda{margin-left:auto;order:9}
#pbayw{position:relative;display:inline-flex}
#pbaymenu{position:absolute;right:0;top:calc(100% + 6px);z-index:60;background:#fff;border:1px solid var(--line,#D1D1D6);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:6px;min-width:220px}
#pbaymenu[hidden]{display:none}
#pbaymenu button{display:block;width:100%;text-align:left;background:transparent!important;border:0!important;min-height:40px;padding:8px 12px;border-radius:8px;color:#000!important;font-weight:500}
#pbaymenu button:hover,#pbaymenu button:focus-visible{background:#F2F2F7!important}
@media print{#pbtour,#pbayw{display:none}}`;document.head.appendChild(st)})();
const PBTOUR_K='rst-tour-visto';
const PBTOUR=[
  {s:'#lateral',t:'Menú principal',d:'Aquí están los módulos (Configuración, Mes, Impuestos, Cierre, NIIF y Administración) y los 8 pasos del mes en orden. Pase el mouse para verlo completo.'},
  {s:'.empbar',t:'Empresa, año y mes',d:'Elija la empresa y el periodo con el que va a trabajar. Todo lo que vea abajo corresponde a esa selección.'},
  {s:'#pbest',t:'Estado del guardado',d:'Le dice si sus cambios quedaron guardados y a qué hora, si la empresa está en solo lectura o si hubo un error (con botón Reintentar).'},
  {s:'#pbtab',t:'Avance de las empresas',d:'Resumen del mes por empresa: documentos recibidos, cierre, declaraciones del mes y próximo vencimiento. Con "Abrir" entra a la empresa.'},
  {s:'#busq',t:'Buscar en el menú',d:'Escriba lo que necesita (por ejemplo "IVA" o "bancos") y vaya directo a esa pantalla.'},
  {s:'#pbayuda',t:'Ayuda',d:'Desde aquí puede volver a ver este recorrido cuando quiera.'}];
let PBTI=-1;
function pbTourVisible(e){if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0}
function pbTourPaso(i){const L=PBTOUR.filter(p=>pbTourVisible(document.querySelector(p.s)));if(i>=L.length)return pbTourFin();PBTI=i;const p=L[i],el=document.querySelector(p.s);
  el.scrollIntoView({block:'nearest',inline:'nearest'});const r=el.getBoundingClientRect(),pad=6;
  let w=document.getElementById('pbtour');if(!w){w=document.createElement('div');w.id='pbtour';w.innerHTML='<div class="tspot"></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="pbtourt"></div>';document.body.appendChild(w)}
  const sp=w.querySelector('.tspot');Object.assign(sp.style,{left:(r.left-pad)+'px',top:(r.top-pad)+'px',width:(r.width+pad*2)+'px',height:(Math.min(r.height,window.innerHeight-40)+pad*2)+'px'});
  const c=w.querySelector('.tcard'),ult=i===L.length-1;
  c.innerHTML=`<small>Paso ${i+1} de ${L.length}</small><h4 id="pbtourt"></h4><p></p><div class="tbtn">${ult?'':'<button class="sm" type="button" id="pbtomit" data-keep="1" data-ic="1">Omitir</button>'}<button class="sm pri" type="button" id="pbtsig" data-keep="1" data-ic="1">${ult?'Terminar':'Siguiente'}</button></div>`;
  c.querySelector('h4').textContent=p.t;c.querySelector('p').textContent=p.d;
  /* la tarjeta va debajo del elemento si cabe; si no, encima o al lado */
  const cw=c.offsetWidth,ch=c.offsetHeight,vw=window.innerWidth,vh=window.innerHeight;let x=Math.min(Math.max(16,r.left),vw-cw-16),y=r.bottom+14;
  if(y+ch>vh-16){y=r.top-ch-14;if(y<16){y=Math.min(Math.max(16,r.top),vh-ch-16);x=r.right+14+cw<vw?r.right+14:Math.max(16,r.left-cw-14)}}
  c.style.left=x+'px';c.style.top=y+'px';c.querySelector('#pbtsig').focus()}
function pbTourFin(){PBTI=-1;const w=document.getElementById('pbtour');if(w)w.remove();try{localStorage.setItem(PBTOUR_K,JSON.stringify({visto:1,at:Date.now()}))}catch(e){}}
function pbTourAbrir(){const m=document.getElementById('pbaymenu');if(m)m.hidden=true;
  if(typeof VIEW!=='undefined'&&VIEW!=='inicio'&&typeof lnk==='function'&&S&&S.cfg&&S.cfg.nit){location.hash=lnk('inicio');setTimeout(()=>pbTourPaso(0),700)}else pbTourPaso(0)}
/* botón Ayuda en la fila del menú */
function pbAyudaArmar(){const r=document.querySelector('#nav .navrow');if(!r||document.getElementById('pbayw'))return;
  r.insertAdjacentHTML('beforeend',`<span id="pbayw"><button class="sm" type="button" id="pbayuda" data-keep="1" data-ic="1" aria-haspopup="true" aria-expanded="false">Ayuda</button><div id="pbaymenu" role="menu" hidden><button type="button" role="menuitem" id="pbaytour" data-keep="1" data-ic="1">Ver el recorrido guiado</button></div></span>`)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#pbayuda,#pbaytour,#pbtsig,#pbtomit');
  const m=document.getElementById('pbaymenu');if(m&&!m.hidden&&!(e.target.closest&&e.target.closest('#pbayw'))){m.hidden=true;document.getElementById('pbayuda').setAttribute('aria-expanded','false')}
  if(!t)return;if(t.id==='pbayuda'){m.hidden=!m.hidden;t.setAttribute('aria-expanded',String(!m.hidden));if(!m.hidden)document.getElementById('pbaytour').focus()}
  else if(t.id==='pbaytour')pbTourAbrir();else if(t.id==='pbtsig')pbTourPaso(PBTI+1);else if(t.id==='pbtomit')pbTourFin()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PBTI>=0)pbTourFin()});
window.addEventListener('resize',()=>{if(PBTI>=0)pbTourPaso(PBTI)});
if(typeof ROID!=='undefined')['pbayuda','pbaytour','pbtsig','pbtomit'].forEach(i=>ROID.add(i));
/* primera vez: se abre solo cuando la app terminó de cargar y está en el Panel de control */
setInterval(()=>{pbAyudaArmar()},800);
(function auto(n){if(n>60)return;let v=null;try{v=localStorage.getItem(PBTOUR_K)}catch(e){}if(v)return;
  if(document.body.dataset.acc==='ok'&&typeof VIEW!=='undefined'&&VIEW==='inicio'&&document.getElementById('pbayuda')&&document.getElementById('pbtab'))return setTimeout(()=>{if(PBTI<0)pbTourPaso(0)},800);
  setTimeout(()=>auto(n+1),1000)})(0);

/* Contablemente App · Tarea 124 (14-dic-2026): encabezado compacto y siempre visible; debajo, fijo, el menú de la opción elegida;
   los pasos del mes pasan a la barra lateral izquierda como íconos (con su número o ✓), igual que el Panel de control.
   En pantallas angostas (sin barra lateral) los pasos siguen arriba como antes. */
(function(){const st=document.createElement('style');st.id='layout2';st.textContent=`
header.top{position:sticky;top:0;z-index:35}
header.top .band{padding-top:6px;padding-bottom:6px}
header.top .brand{padding-top:8px;padding-bottom:8px;align-items:center}
.brand{flex-wrap:nowrap;gap:8px 16px}
.brand .logo{height:38px;object-fit:contain;margin:0}
.brand .ttlbox{flex:1 1 auto;min-width:0;display:flex;align-items:baseline;gap:14px}
.top h1{font-size:21px;margin:0;white-space:nowrap;flex:none;line-height:1.2}
.brand .ent{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.topbar{padding-top:6px}
.topbar::after{height:3px;margin:6px calc(-1*max(4vw,16px)) -6px}
.empbar{margin:0;gap:6px 12px;align-items:center}
.empbar label{flex-direction:row;align-items:center;gap:6px;font-size:12px}
.empbar select{min-height:30px;padding:2px 8px;font-size:13.5px;border-width:1px}
.empbar button{min-height:30px;padding:3px 10px;font-size:12px}
nav.mods{top:var(--toph,0px);z-index:30;box-shadow:0 4px 8px -6px rgba(0,0,0,.25)}
.navrow{min-height:38px}
body.conlat #pasos{display:none}
#lateral{overflow-y:auto;overflow-x:hidden;scrollbar-width:none}
#lateral .lcap{color:#fff;font-size:11px;font-weight:800;text-align:center;opacity:.9;white-space:nowrap;padding:2px 0}
#lateral .lt .lic{position:relative;display:flex;flex:none}
#lateral .lt .pb{position:absolute;right:-7px;bottom:-6px;min-width:15px;height:15px;border-radius:999px;font-size:9.5px;font-style:normal;font-weight:800;line-height:15px;text-align:center;background:#fff;color:var(--em);border:1px solid var(--em)}
#lateral .lt.g .pb{background:#1a9e74;color:#fff;border-color:#fff}
#lateral .lt.r .pb{background:#D4537E;color:#fff;border-color:#fff}
#lateral .lt.on .pb{border-color:var(--em)}
#lateral .lt span small{display:block;font-size:11px;font-weight:500;opacity:.85}
#lateral .lt.stp{min-height:42px}
#lateral:hover,#lateral:focus-within{width:272px}
#lateral .lt span{min-width:0;overflow:hidden;text-overflow:ellipsis}#lateral .lt span small{overflow:hidden;text-overflow:ellipsis}
@media (max-width:760px){header.top{position:static}nav.mods{top:0}}
@media print{header.top,nav.mods{position:static}}`;document.head.appendChild(st)})();
/* altura del encabezado, para que el menú quede justo debajo */
(function(){const set=()=>{const h=document.querySelector('header.top');if(h)document.documentElement.style.setProperty('--toph',(window.innerWidth>760?h.offsetHeight:0)+'px')};
  try{new ResizeObserver(set).observe(document.querySelector('header.top'))}catch(e){}window.addEventListener('resize',set);setTimeout(set,0)})();
const PSICO={dian:'file-invoice',xml:'tags',libro:'book-2',nomina:'users',ss:'users',banco:'building-bank',cxcp:'arrows-exchange',cartera:'arrows-exchange',resimp:'receipt-tax',f2593:'receipt-tax',pend:'checklist',cerrar:'lock'};
function lateralPasos(){const L=$('#lateral');if(!L||typeof pasEstados!=='function'||!S||!S.cfg||!S.cfg.nit)return;const old=L.querySelector('.lpasos');if(old)old.remove();
  let P;try{P=pasEstados()}catch(e){return}const h=P.filter(x=>x.st==='g').length,ic=n=>typeof icoSvg==='function'?icoSvg(n):'';
  const html=`<div class="lpasos"><hr><div class="lcap" title="Pasos del mes de ${esc(MESL[MESV])}">${esc(MESL[MESV].slice(0,3).replace(/^./,c=>c.toUpperCase()))} ${h}/${P.length}</div>`+
    P.map((x,i)=>`<a class="lt stp ${x.st}${VIEW===x.v?' on':''}" href="${lnk(x.v)}" title="${i+1}. ${esc(x.n)}: ${esc(x.t)}"><b class="lic">${ic(PSICO[x.v]||'file-text')}<i class="pb">${x.st==='g'?'✓':i+1}</i></b><span>${i+1}. ${esc(x.n)}<small>${esc(x.t)}</small></span></a>`).join('')+'</div>';
  L.insertAdjacentHTML('beforeend',html)}
setTimeout(()=>{for(const f of ['renderLateral','renderPasos']){const o=window[f];if(typeof o==='function')window[f]=function(...a){const r=o.apply(this,a);try{lateralPasos()}catch(e){}return r}}
  try{lateralPasos()}catch(e){}},0);

/* Contablemente App · Tarea 125: si la opción del menú tiene submenú, se muestra fijo debajo del menú, con el nombre del submenú
   y los íconos de sus opciones (la abierta muestra su nombre; las demás al pasar el mouse). Fuentes:
   - grupos de VTABS (Informe DIAN, Codificar, Borradores de impuestos, Saldos, Cartera, Presentado frente a DIAN, Presupuesto…);
   - pestañas de Nómina y seguridad social.
   Las pestañas que estaban dentro de la página se esconden para no repetirlas. */
(function(){const st=document.createElement('style');st.textContent=`
#subsub{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:0 0 8px}#subsub[hidden]{display:none}
#subsub .ssn{font-size:12.5px;font-weight:800;color:var(--emk);margin-right:6px;white-space:nowrap;display:flex;align-items:center;gap:6px}
#subsub .ssn::before{content:'';width:3px;height:16px;background:var(--sky);border-radius:2px}
#subsub a.chip{display:inline-flex;align-items:center;gap:0;padding:4px 8px;font-size:12.5px;border-radius:9px;border:1px solid var(--line,#ccd);text-decoration:none;color:var(--emk);background:var(--card,#fff)}
#subsub a.chip svg.ico{width:15px;height:15px;flex:none}
#subsub a.chip .btx{display:inline-block;max-width:0;overflow:hidden;white-space:nowrap;vertical-align:middle;transition:max-width .25s ease,margin .25s ease}
#subsub a.chip.on{background:var(--em);color:#fff;border-color:var(--em)}
#subsub a.chip.on .btx,#subsub a.chip:hover .btx,#subsub a.chip:focus-visible .btx{max-width:320px;margin-left:6px}
@media (hover:none){#subsub a.chip .btx{max-width:320px;margin-left:6px}}
body.consub .vtabs[data-vt]{display:none!important}
body.consub.ssnom #v-nomina > .row > button[data-ntab]{display:none}
@media print{#subsub{display:none}}`;document.head.appendChild(st)})();
const SSICO={dian:'file-invoice',resdian:'chart-bar',xml:'tags',xcod:'list-check',ret:'percentage',comparativo:'scale',ivarev:'receipt-tax',saldos:'coins',cierres:'history',
  resimp:'report-money',f2593:'file-text',iva:'receipt-tax',f260:'file-certificate',f300:'receipt',f350:'percentage',f110:'file-pencil',ica:'building',autoret:'percentage',
  pptoed:'chart-pie',ppto:'chart-line',cxcp:'arrows-exchange',cartera:'cash',
  'n:emp':'users','n:mes':'calendar','n:pago':'cash','n:ssn':'clipboard-list','n:prov':'coins','n:cta':'list-numbers','n:lib':'book-2','n:par':'adjustments'};
function ssPadre(v){if(typeof MODS==='undefined')return'';for(const m of MODS)for(const i of m.it)if(i[0]===v||(i[3]||[]).includes(v))return String(typeof vLbl==='function'?vLbl(i[0],i[1]):i[1]);return''}
function renderSubsub(){const nav=$('#nav');if(!nav)return;let b=$('#subsub');if(!b){b=document.createElement('div');b.id='subsub';b.setAttribute('aria-label','Submenú');const sn=$('#subnav');sn?sn.after(b):nav.appendChild(b)}
  const ic=n=>typeof icoSvg==='function'?icoSvg(n):'',off=()=>{b.hidden=true;b.innerHTML='';document.body.classList.remove('consub','ssnom')};
  if(!S||!S.cfg||!S.cfg.nit||VIEW==='inicio')return off();
  let nom='',ops=[];
  if(VIEW==='nomina'){nom='Nómina y seguridad social';const B=[...document.querySelectorAll('#v-nomina > .row > button[data-ntab]')];
    ops=B.map(x=>({t:x.textContent.trim(),k:'n:'+x.dataset.ntab,on:x.dataset.ntab===NTAB,nt:x.dataset.ntab}))}
  else if(typeof VTABS!=='undefined'){const g=Object.values(VTABS).find(G=>G.some(([v])=>v===VIEW));
    if(g){const L=g.filter(([v])=>!(typeof hiddenView==='function'&&hiddenView(v)));nom=ssPadre(VIEW).replace(/^\d+\.\s*/,'');
      ops=L.map(([v,t])=>({t:v==='f300'&&typeof FICHA!=='undefined'&&(FICHA.regimen||'simple')==='simple'?'IVA anual (300): borrador':t,k:v,on:v===VIEW,href:lnk(v)}))}}
  if(ops.length<2)return off();
  b.hidden=false;document.body.classList.add('consub');document.body.classList.toggle('ssnom',VIEW==='nomina');
  b.innerHTML=`<span class="ssn">${esc(nom)}</span>`+ops.map(o=>`<a class="chip${o.on?' on':''}" href="${o.href||'#'}"${o.nt?` data-ssnt="${o.nt}"`:''} title="${esc(o.t)}"${o.on?' aria-current="page"':''}>${ic(SSICO[o.k]||'file-text')}<span class="btx">${esc(o.t)}</span></a>`).join('')}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('#subsub [data-ssnt]');if(!a)return;e.preventDefault();NTAB=a.dataset.ssnt;renderNom()});
setTimeout(()=>{for(const f of ['renderNav','renderNom','renderVtabs']){const o=window[f];if(typeof o!=='function')continue;
    window[f]=function(...a){const r=o.apply(this,a);const go=()=>{try{renderSubsub()}catch(x){}};if(r&&typeof r.then==='function')r.then(go,go);else go();return r}}
  window.addEventListener('hashchange',()=>setTimeout(()=>{try{renderSubsub()}catch(x){}},30));try{renderSubsub()}catch(x){}},0);

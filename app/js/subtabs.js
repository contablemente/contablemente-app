/* Contablemente App · Tarea 186: las subpestañas muestran ícono y texto corto siempre; si no caben, pasan a otra línea.
   Solo cambia lo que se ve: los enlaces, las vistas y los datos siguen iguales. El nombre completo queda en title y aria-label. */
(function(){const st=document.createElement('style');st.id='pbtabscss';st.textContent=`
html body #subnav,html body #subsub{flex-wrap:wrap!important;overflow-x:visible!important;row-gap:8px!important}
html body #subnav a.chip .btx,html body #subsub a.chip .btx{max-width:none!important;overflow:visible!important;margin-left:6px!important;transition:none!important}
html body #subnav a.chip,html body #subsub a.chip{white-space:nowrap}`;document.head.appendChild(st)})();
/* texto corto por vista (la clave es la vista del enlace, no se guarda en ningún lado) */
const PBCORTO={empresa:'Ficha',docleg:'Documentos legales',config:'RUT',puc:'Plan de cuentas',terceros:'Terceros',saldos:'Saldos',
  conx:'1. Descargar DIAN',dian:'Informe DIAN',xml:'2. Codificar',libro:'3. Comprobantes',nomina:'4. Nómina',banco:'5. Bancos',cartera:'6. Tesorería',activos:'Activos fijos',
  resimp:'Borradores',cal:'Calendario',comparativo:'Presentado vs. DIAN',exo:'Exógena',uvt:'UVT',
  pend:'Revisión',conc:'Conciliación',cerrar:'Cerrar el mes',balance:'Balance de prueba',aux:'Auxiliar',eeff:'Estados financieros',eeffx:'Patrimonio y flujo',pptoed:'Presupuesto',indic:'Indicadores',
  ajniif:'Ajustes NIIF',concf:'Conciliación fiscal',impdif:'Impuesto diferido',
  cobros:'Honorarios',contrato:'Contrato',pendcli:'Entregas del cliente',equipo:'Equipo'};
function pbCorto(){for(const a of document.querySelectorAll('#subnav a.chip')){const v=(a.getAttribute('href')||'').replace(/^#n[^-]+-/,''),c=PBCORTO[v];if(!c)continue;
  const sp=a.querySelector('.btx');if(!sp)continue;if(!a.dataset.pbfull)a.dataset.pbfull=a.getAttribute('aria-label')||sp.textContent;
  if(sp.textContent!==c)sp.textContent=c;if(!a.title)a.title=a.dataset.pbfull}}
new MutationObserver(()=>requestAnimationFrame(pbCorto)).observe(document.documentElement,{childList:true,subtree:true});
/* las dos subpestañas que no tenían ícono */
if(typeof VICO!=='undefined'){VICO.docleg=VICO.docleg||'file-certificate';VICO.cartera=VICO.cartera||'cash'}

/* Corre dentro de la página de la DIAN para usar su jQuery: fija rangos de fecha en los selectores del portal.
   Solo recibe mensajes de la propia página (cs.js de esta extensión). No lee ni envía datos. */
(()=>{window.addEventListener('message',e=>{if(e.source!==window||!e.data||e.data.cmd!=='cm-range')return;
  const {sel,de,ha,fmt}=e.data;let ok=false;
  try{const $=window.jQuery;if($){const el=$(sel);const p=el.data&&el.data('daterangepicker');
      if(p){const m=window.moment;if(m){p.setStartDate(m(de,'YYYY-MM-DD'));p.setEndDate(m(ha,'YYYY-MM-DD'))}else{p.setStartDate(de);p.setEndDate(ha)}
        el.val((fmt||'YYYY-MM-DD')==='YYYY-MM-DD'?de+' - '+ha:de.replace(/-/g,'/')+' - '+ha.replace(/-/g,'/'));el.trigger('apply.daterangepicker',[p]);ok=true}}}catch(x){}
  window.postMessage({cmd:'cm-range-ok',sel,ok},'*')})})();

/* Contablemente App · Rutas (dirección #n{nit}-{vista}) y arranque de la app. */
const VIEWS=['inicio','empresa','docleg','puc','config','uvt','dian','xml','ss','iva','f2593','comparativo','f260','equipo','cal','conx','xcod','ret','resdian','autoret','terceros','saldos','cierres','libro','banco','conc','balance','aux','pend','cerrar','eeff','nomina','cxcp','f300','f350','resimp','cartera','activos','pptoed','ppto','indic','ica','exo','eeffx','ajniif','concf','impdif','f110','ivarev','cobros','contrato','pendcli'];
function route(){const p=parseHash();applyTabs();VIEW=VIEWS.includes(p.view)&&!hiddenView(p.view)?p.view:'inicio';
  document.body.dataset.v=VIEW;document.querySelectorAll('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+VIEW));
  renderNav();renderPanel();renderPuc();renderCal();renderCodif();if(typeof renderRet==='function')renderRet();if(typeof renderResDian==='function'){renderResDian();renderHead()}if(typeof renderAR==='function')renderAR();if(typeof renderTer==='function'){renderTer();renderSal()}if(typeof renderBand==="function")renderBand();if(typeof renderCie==='function'){renderCie();renderLibro()}if(typeof renderBanco==='function'){renderBanco();renderConc()}if(typeof renderBal==='function'){renderBal();renderAux();renderPend()}if(typeof renderCerrar==='function'){renderCerrar();renderEeff();mcLoad().then(mcBar)}if(typeof renderNom==='function')renderNom();if(typeof renderCxcp==='function')renderCxcp();try{window.scrollTo(0,0)}catch(e){}
  if((VIEW==='puc'||VIEW==='xml'||VIEW==='conx'||VIEW==='xcod'||VIEW==='ret')&&!BASEP)loadBase().then(a=>{if(a){renderXml();renderPuc();renderCodif();if(typeof renderRet==='function')renderRet()}});
  if(VIEW==='equipo'&&booted)loadEq();
  if(p.nit&&p.nit!==S.cfg.nit&&booted)load(p.nit,S.anio);else setHash()}
let booted=false;const H0=location.hash;let MIGT='';
window.addEventListener('hashchange',route);
{const p=parseHash(),n=p.nit||lsGet('rst-last')||BASE.nit,s=lsGet(LS(n,2026));EMP=lsGet('rst-empresas')||[];
  if(s&&s.v===1)S=s;else if(n!==BASE.nit){const e=EMP.find(x=>x.nit===n);S=DEF(2026,Object.assign({},BASE,{nit:n,dv:e?e.dv:'',razon:e?e.razon:'',grupo:'g2',ciiu:'',acts:[{ciiu:'',pct:100,tar:0}]}))}}
route();render();st('Conectando…');
(async()=>{try{db=await claude.use('db')}catch(e){db=null}if(db&&typeof partesDb==='function')db=partesDb(db);if(db&&typeof trkDb==='function')db=trkDb(db);if(db&&typeof wrapDb==='function')db=wrapDb(db);
  await initAcc();
  if(!ME.rol){gate(!db?'Abra esta app desde claude.ai con su cuenta para entrar.':ME.id?(ME.pend?'Su solicitud ya fue enviada. Cuando el administrador la apruebe y le asigne empresas, vuelva a abrir la app.':'Todavía no tiene acceso. Escriba su nombre y solicítelo; el administrador lo aprobará.'):'No se pudo identificar su usuario. Abra la app desde claude.ai con su cuenta.');return}
  document.body.dataset.acc='ok';document.body.dataset.rol=ME.rol;
  await listEmp();
  if(ME.rol==='aux'&&!EMP.length){gate('Ya tiene acceso, pero aún no le han asignado empresas. Avísele al administrador.');$('#gatereq').style.display='none';return}
  await load(okEmp(S.cfg.nit)?S.cfg.nit:EMP[0].nit,S.anio);booted=true;await listEmp();
  try{if(H0)history.replaceState(null,'',H0)}catch(e){}route();
  if(ME.rol==='admin'){await migrar();await loadEq()}
  if(!db)st('Guardado en este navegador')})();

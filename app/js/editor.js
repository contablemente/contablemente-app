/* Contablemente App · Tarea 14: un editor a la vez por empresa.
   Quien abre la empresa deja una marca en empresas/{nit}/estado/editor y la renueva cada minuto.
   Si otra pestaña o persona ya tiene una marca reciente (menos de 3 minutos), esta entra en modo consulta:
   puede mirar todo, pero nada se guarda. Cuando la marca se vence, la app pasa sola a edición y recarga los datos. */
const SID=Math.random().toString(36).slice(2)+Date.now().toString(36);
const LKP=n=>'empresas/'+n+'/estado/editor',LKTTL=180000;
let RO=null,LKN=null,LKT=null,LKME='',DB0=null,ROMT=null;
const LKDISP=(()=>{const u=navigator.userAgent||'';const b=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'navegador';
  const o=/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac OS/.test(u)?'Mac':/Linux/.test(u)?'Linux':'';
  const app=/Electron|Claude\//.test(u)?'la app de escritorio de Claude':b;return app+(o?' en '+o:'')})();
const hhmm=t=>new Date(+t||0).toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'});
function roPath(p){p=String(p);return!!(RO&&LKN&&(p==='empresas/'+LKN||p.startsWith('empresas/'+LKN+'/'))&&p!==LKP(LKN))}
/* envoltura de la base: en modo consulta rechaza toda escritura sobre la empresa abierta */
function wrapDb(raw){if(!raw)return raw;DB0=raw;const no=()=>{roMsg();return Promise.reject(new Error('Modo consulta'))};
  const wd=(p,d)=>({get:(...a)=>d.get(...a),onSnapshot:(...a)=>d.onSnapshot(...a),
    set:(...a)=>roPath(p)?no():d.set(...a),update:(...a)=>roPath(p)?no():d.update(...a),delete:(...a)=>roPath(p)?no():d.delete(...a)});
  const wc=(p,c)=>{const o={doc:k=>wd(p+'/'+k,c.doc(k))};for(const k of ['get','where','orderBy','limit','onSnapshot'])if(typeof c[k]==='function')o[k]=(...a)=>c[k](...a);
    if(typeof c.add==='function')o.add=(...a)=>roPath(p+'/x')?no():c.add(...a);return o};
  return{doc:p=>wd(p,raw.doc(p)),collection:p=>wc(p,raw.collection(p))}}
async function lkNom(){if(LKME)return LKME;
  try{if(USR&&ME.id){const p=await USR.profiles([ME.id]);LKME=(p&&p[ME.id]&&p[ME.id].name)||''}}catch(e){}
  if(!LKME&&ME.id&&ME.rol==='aux'){try{const d=await dget('equipo/'+ME.id);LKME=(d&&d.nombre)||''}catch(e){}}
  return LKME||(ME.rol==='admin'?'El administrador':'Un auxiliar')}
const lkData=async n=>{const s=await tmo(DB0.doc(LKP(n)).get());return s&&(typeof s.data==='function'?s.data():s)};
/* intenta quedar como editor; devuelve true si lo logra */
async function lkTry(n){let d=null;try{d=await lkData(n)}catch(e){RO=null;return true}
  const now=Date.now();
  if(d&&d.sid&&d.sid!==SID&&now-(+d.at||0)<LKTTL){RO={uid:d.uid||'',nom:d.nom||'Otra persona',disp:d.disp||'',at:+d.at||0,desde:+d.desde||+d.at||0,yo:!!ME.id&&d.uid===ME.id};return false}
  try{await DB0.doc(LKP(n)).set({sid:SID,uid:ME.id||'',nom:await lkNom(),disp:LKDISP,at:now,desde:(d&&d.sid===SID&&+d.desde)||now})}catch(e){}
  RO=null;return true}
async function lkFree(n){if(!DB0||!n)return;try{const d=await lkData(n);if(d&&d.sid===SID)await DB0.doc(LKP(n)).delete()}catch(e){}}
/* se llama al abrir cada empresa (desde load) */
async function lockEmp(n){clearInterval(LKT);if(typeof LIB!=='undefined')LIB.k='';if(typeof CIE!=='undefined')CIE.k='';if(typeof BANM!=='undefined'){BANM.k='';BREG.n='';BIMP=null}if(typeof MC!=='undefined')MC.n='';if(typeof INF!=='undefined')INF.k='';if(LKN&&LKN!==n&&!RO)lkFree(LKN);LKN=n;RO=null;
  if(DB0&&ME.rol){await lkTry(n);LKT=setInterval(lkBeat,60000)}applyRO()}
async function lkBeat(){const n=LKN;if(!n||!DB0)return;
  if(RO){let d=null;try{d=await lkData(n)}catch(e){return}
    if(!d||!d.sid||Date.now()-(+d.at||0)>=LKTTL){RO=null;applyRO();st('La empresa quedó libre: pasa a edición');await load(n,S.anio)}
    else{RO.at=+d.at||RO.at;RO.nom=d.nom||RO.nom;applyRO();if(VIEW==='libro'&&typeof renderLibro==='function'){LIB.k='';renderLibro()}}return}
  let d=null;try{d=await lkData(n)}catch(e){return}
  if(d&&d.sid&&d.sid!==SID&&Date.now()-(+d.at||0)<LKTTL){RO={uid:d.uid||'',nom:d.nom||'Otra persona',disp:d.disp||'',at:+d.at||0,desde:+d.desde||+d.at||0,yo:!!ME.id&&d.uid===ME.id};applyRO();return}
  try{await DB0.doc(LKP(n)).set({sid:SID,uid:ME.id||'',nom:await lkNom(),disp:LKDISP,at:Date.now(),desde:(d&&d.sid===SID&&+d.desde)||Date.now()})}catch(e){}}
function applyRO(){document.body.dataset.ro=RO?'1':'';const b=$('#robar');if(!b)return;b.hidden=!RO;if(!RO)return;
  const donde=RO.disp?` (${RO.disp})`:'',quien=RO.yo?`Usted mismo tiene esta empresa abierta en otra pestaña o en otro equipo${donde}`:`${RO.nom} tiene esta empresa abierta${donde}`;const tk=$('#lktake');if(tk)tk.hidden=!RO.yo;
  $('#robtxt').textContent=`Modo consulta. ${quien} desde las ${hhmm(RO.desde)} (última señal: ${hhmm(RO.at)}). Puede mirar todo, pero lo que cambie aquí no se guarda. Cuando la otra sesión se cierre, esta pantalla pasa sola a edición en máximo 3 minutos.${RO.yo?' Si no encuentra la otra sesión (por ejemplo, una pestaña vieja que quedó al actualizarse la app), toque "Editar aquí".':''}`}
function roMsg(){st('Modo consulta: el cambio no se guardó');const b=$('#robar');if(!b)return;b.classList.add('flash');clearTimeout(ROMT);ROMT=setTimeout(()=>b.classList.remove('flash'),1600)}
/* en modo consulta, las funciones de guardado no hacen nada */
for(const f of ['persist','saveFicha','saveTer','savePlan','savePuc','saveXml','salSave','banSave','banRegSave','procBandeja'])if(typeof window[f]==='function'){const o=window[f];window[f]=function(...a){if(RO){if(f!=='procBandeja')roMsg();return}return o.apply(this,a)}}
/* bloqueo en pantalla: botones que cambian datos, campos sin id (los de edición) y archivos */
const ROK=['salop','terpg','xsel','cald','calv','copy','ldop','cieop','bnpg','ntab'];
const ROID=new Set(['copylink','eqref','copy','copypres','xls','xmlxls','pucxls','lkretry','dlgok','dlgno','cepaqb','pdpaqb','paqenv','dsenv','efxls','bpxls','nmxls']);
document.addEventListener('click',e=>{if(!RO)return;const b=e.target.closest&&e.target.closest('main button');if(!b)return;
  if(ROID.has(b.id)||Object.keys(b.dataset).some(k=>ROK.includes(k)))return;e.stopImmediatePropagation();e.preventDefault();roMsg()},true);
for(const ev of ['change','input'])document.addEventListener(ev,e=>{if(!RO)return;const t=e.target;if(!t.closest||!t.closest('main'))return;
  if(t.type!=='file'&&t.id&&!t.closest('#v-empresa,#ldform'))return;e.stopImmediatePropagation();roMsg();if(t.type==='file'){t.value='';try{alertRO(t)}catch(x){}}
  if(ev==='change')setTimeout(()=>{try{render();route()}catch(x){}},0)},true);
document.addEventListener('click',async e=>{if(!e.target.closest||!e.target.closest('#lkretry'))return;if(!LKN)return;st('Revisando…');
  if(await lkTry(LKN)){applyRO();st('Ya puede editar');await load(LKN,S.anio)}else{applyRO();st('Sigue en modo consulta')}});
window.addEventListener('pagehide',()=>{if(DB0&&LKN&&!RO){try{DB0.doc(LKP(LKN)).delete()}catch(e){}}});
document.addEventListener('click',async e=>{if(!e.target.closest||!e.target.closest('#lktake'))return;if(!LKN||!RO||!RO.yo||!DB0)return;
  if(!(await ask('¿Editar en esta pestaña? La otra sesión suya pasará a modo consulta en el próximo minuto; lo que haya cambiado allí en los últimos segundos podría no quedar guardado.')))return;
  try{await DB0.doc(LKP(LKN)).set({sid:SID,uid:ME.id||'',nom:await lkNom(),disp:LKDISP,at:Date.now(),desde:Date.now()})}catch(x){st('No se pudo tomar la edición');return}
  RO=null;applyRO();st('Ya puede editar en esta pestaña');await load(LKN,S.anio)});
function alertRO(t){const b=t.closest('.box,section');if(!b)return;let p=b.querySelector('.romsg');if(!p){p=document.createElement('p');p.className='note dif romsg';t.closest('.row,label,div').after(p)}p.textContent='No se cargó: la empresa está en modo consulta porque otra sesión la tiene abierta (vea la franja rosada arriba). Toque "Editar aquí" o espere a que se libere.';setTimeout(()=>p.remove(),9000)}

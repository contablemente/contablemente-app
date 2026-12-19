/* Contablemente App · Tarea 25: cierre del mes con bloqueo.
   Base: empresas/{nit}/estado/meses = {json: {'AAAA-MM': {c: true si está cerrado, log: [{acc: 'cierre'|'reapertura', at, por, motivo}]}}}
   El mes solo se cierra sin pendientes (los de la tarea 24). Cerrado, no se crean, editan ni anulan comprobantes, ni se tocan
   los extractos o cruces de ese mes. Solo el administrador lo reabre, con motivo. */
const MCP=n=>'empresas/'+n+'/estado/meses';let MC={n:'',d:{},ok:false};
async function mcLoad(){const n=S.cfg.nit;if(MC.n===n&&MC.ok)return MC.d;MC={n,d:{},ok:false};
  if(db){try{const x=await dget(MCP(n));if(x&&x.json)MC.d=JSON.parse(x.json)}catch(e){}}else MC.d=lsGet('rst-mc-'+n)||{};if(MC.n===n)MC.ok=true;return MC.d}
async function mcSave(){const n=MC.n;if(!db){lsSet('rst-mc-'+n,MC.d);return true}try{await db.doc(MCP(n)).set({json:JSON.stringify(MC.d),at:Date.now()});return true}catch(e){return false}}
const mcK=(m,a)=>(a||S.anio)+'-'+mm(m||MESV);
function mesCerrado(m,a){return!!(MC.ok&&MC.n===S.cfg.nit&&MC.d[mcK(m,a)]&&MC.d[mcK(m,a)].c)}
function mcMsg(){st(`${MESL[MESV]} de ${S.anio} está cerrado: no se puede modificar`);const b=$('#mcbar');if(b){b.classList.add('flash');setTimeout(()=>b.classList.remove('flash'),1500)}}
/* respaldo: ningún guardado de libro o extractos sobre un mes cerrado */
{const o=window.saveLibro;if(typeof o==='function')window.saveLibro=async function(...a){const[n,y,m]=(LIB.k||'').split('|');if(mesCerrado(+m,+y)){mcMsg();return false}return o.apply(this,a)}}
{const o=window.banSave;if(typeof o==='function')window.banSave=async function(m,...r){if(mesCerrado(+m)){mcMsg();return false}return o.call(this,m,...r)}}
/* bloqueo en pantalla del libro, extractos y conciliación del mes cerrado */
const MCV='#v-libro,#v-banco,#v-conc',MCOK=['ldop','bnpg','axgo','bpaux'];
document.addEventListener('click',e=>{if(!mesCerrado(MESV))return;const b=e.target.closest&&e.target.closest('button');if(!b||!b.closest(MCV))return;
  if(Object.keys(b.dataset).some(k=>MCOK.includes(k)))return;e.stopImmediatePropagation();e.preventDefault();mcMsg()},true);
for(const ev of ['change','input'])document.addEventListener(ev,e=>{if(!mesCerrado(MESV))return;const t=e.target;if(!t.closest||!t.closest(MCV))return;
  if(t.classList.contains('mesloc')||['ldtipo','ldq','bncta','bnest','bnq','bnrec','cocta'].includes(t.id))return;e.stopImmediatePropagation();mcMsg();if(t.type==='file')t.value='';
  if(ev==='change')setTimeout(()=>{try{route()}catch(x){}},0)},true);
function mcBar(){const b=$('#mcbar');if(!b)return;const c=mesCerrado(MESV),v=['libro','banco','conc'].includes(VIEW);b.hidden=!(c&&v);
  if(c&&v){const L=MC.d[mcK()].log||[],u=[...L].reverse().find(x=>x.acc==='cierre');b.textContent=`${MESL[MESV]} de ${S.anio} está cerrado${u?` (lo cerró ${u.por||'alguien'} el ${new Date(u.at).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'})})`:''}. Puede consultar, pero no modificar. Solo el administrador lo reabre en Cierre > Cerrar el mes.`}}
window.addEventListener('hashchange',()=>setTimeout(()=>{mcLoad().then(mcBar)},60));document.addEventListener('change',e=>{if(e.target.id==='mes'||(e.target.classList&&e.target.classList.contains('mesloc')))setTimeout(mcBar,80)});
/* vista */
async function renderCerrar(){if(VIEW!=='cerrar'||!$('#v-cerrar'))return;if(!BASEP){loadBase().then(x=>{if(x)renderCerrar()});return}
  await mcLoad();const k=mcK(),R=MC.d[k]||{},c=!!R.c,adm=ME.rol==='admin'||!db;$('#cemes').textContent=MESL[MESV]+' de '+S.anio;
  $('#cestado').innerHTML=c?'<b>Cerrado.</b> No se pueden crear, editar ni anular comprobantes de este mes, ni tocar sus extractos.':'<b>Abierto.</b>';
  const box=$('#ceacc');box.innerHTML='Revisando pendientes…';
  if(c){box.innerHTML=adm?`<div class="form" style="max-width:800px;grid-template-columns:1fr"><label>Motivo de la reapertura (obligatorio)<input id="cemot" maxlength="300" autocomplete="off" placeholder="Por ejemplo: llegó una factura de proveedor después del cierre"></label></div><div class="row"><button class="pri" id="ceabrir">Reabrir ${esc(MESL[MESV])}</button></div>`:'<p class="note">Solo el administrador puede reabrir el mes.</p>'}
  else{const P=await pendMes(MESV),f=P.filter(x=>!x.ok);if(VIEW!=='cerrar'||k!==mcK())return;
    box.innerHTML=f.length?`<p class="note dif">No se puede cerrar: hay ${f.length} ${f.length===1?'pendiente':'pendientes'}.</p><ul>${f.map(x=>`<li>${esc(x.t)}: ${esc(x.det)} <a href="${lnk(x.v)}">Ir</a></li>`).join('')}</ul>`
      :`<p class="note">Sin pendientes. Al cerrar, nadie podrá modificar los comprobantes ni los extractos de ${esc(MESL[MESV])} hasta que el administrador lo reabra.</p><div class="row"><button class="pri" id="cecerrar">Cerrar ${esc(MESL[MESV])} de ${S.anio}</button></div>`}
  const H=[];for(const [kk,v] of Object.entries(MC.d))for(const x of v.log||[])H.push([kk,x]);H.sort((p,q)=>q[1].at-p[1].at);
  $('#celog').innerHTML=H.length?`<tr><th>Mes</th><th>Acción</th><th>Quién</th><th>Cuándo</th><th>Motivo</th></tr>`+H.map(([kk,x])=>`<tr><td>${esc(MESL[+kk.slice(5)])} ${kk.slice(0,4)}</td><td>${x.acc==='cierre'?'Cierre':'Reapertura'}</td><td>${esc(x.por||'')}</td><td>${new Date(x.at).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'})}</td><td>${esc(x.motivo||'')}</td></tr>`).join(''):'<tr><td class="legend">Todavía no hay cierres.</td></tr>'}
async function mcAccion(acc){const k=mcK(),msg=$('#cemsg');await mcLoad();const R=MC.d[k]||(MC.d[k]={c:false,log:[]});let motivo='';
  if(acc==='cierre'){const P=await pendMes(MESV);if(P.some(x=>!x.ok)){msg.textContent='Aparecieron pendientes nuevos; revise la lista.';renderCerrar();return}
    if(!(await ask(`¿Cerrar ${MESL[MESV]} de ${S.anio}? Desde ahora nadie podrá modificar sus comprobantes ni sus extractos.`)))return}
  else{if(!(ME.rol==='admin'||!db))return;motivo=($('#cemot')||{}).value||'';motivo=motivo.trim();if(motivo.length<5){msg.textContent='Escriba el motivo de la reapertura.';return}
    if(!(await ask(`¿Reabrir ${MESL[MESV]} de ${S.anio}? Quedará registrado con el motivo: "${motivo}".`)))return}
  const prev=JSON.stringify(R);R.c=acc==='cierre';R.log=(R.log||[]).concat({acc,at:Date.now(),por:typeof lkNom==='function'?await lkNom():'',motivo});
  if(await mcSave()){msg.textContent=acc==='cierre'?`${MESL[MESV]} quedó cerrado.`:`${MESL[MESV]} quedó abierto de nuevo.`}else{Object.assign(R,JSON.parse(prev));msg.textContent='No se pudo guardar en línea. Intente de nuevo.'}
  renderCerrar();if(typeof renderPanel==='function')renderPanel()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.id==='cecerrar'){mcAccion('cierre');return}if(b.id==='ceabrir'){mcAccion('reapertura')}});

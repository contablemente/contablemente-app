/* Contablemente App · Módulo "Pendientes" (copia de prueba).
   Almacenamiento: UNA sola clave compartida, pendientes_v1/datos. La clave se crea solo la primera vez que se guarda una tarea.
   Escritura segura: cada cambio vuelve a leer la clave, aplica el cambio solo sobre la tarea (por id) y escribe únicamente esa clave.
   Si la lectura falla o el contenido no es válido, no escribe. Nunca escribe una lista vacía ni una con menos tareas que la leída.
   No lee, cambia, borra, renombra ni migra ninguna otra clave. No hay botón para borrar tareas (se usa el estado Cancelada). */
const PDK='pendientes_v1/datos';
const PDRESP=['Mauricio','Mauroxx','Raúl','Eliana','Cliente'];
const PDPRI={alta:'Alta',media:'Media',baja:'Baja'},PDPRIO={alta:0,media:1,baja:2};
const PDEST={pendiente:'Pendiente',en_proceso:'En proceso',hecha:'Hecha',cancelada:'Cancelada'};
const PDVIEWS=['pendientes','pendemp'];
const PNDT={data:null,estado:'nada',filtro:'mias',emp:'',resp:'Raúl',hechas:false,hechasEmp:false,editId:null,snap:null,ultimo:null,ultimoMsg:'',toastT:null,cargando:null,guardando:false};

/* ---------- fechas, hora de Bogotá (UTC-05:00, sin horario de verano) ---------- */
const pd2=n=>String(n).padStart(2,'0');
function pdAhora(){const d=new Date(Date.now()-5*3600e3);return `${d.getUTCFullYear()}-${pd2(d.getUTCMonth()+1)}-${pd2(d.getUTCDate())}T${pd2(d.getUTCHours())}:${pd2(d.getUTCMinutes())}:${pd2(d.getUTCSeconds())}-05:00`}
const pdHoy=()=>pdAhora().slice(0,10);
function pdFmt(iso){const s=String(iso||'');if(!/^\d{4}-\d{2}-\d{2}/.test(s))return '';return s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4)}
function pdLeerFecha(txt){const s=String(txt||'').trim();if(!s)return '';const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)return null;
  const d=+m[1],mo=+m[2],y=+m[3],t=new Date(Date.UTC(y,mo-1,d));if(t.getUTCFullYear()!==y||t.getUTCMonth()!==mo-1||t.getUTCDate()!==d)return null;return `${y}-${pd2(mo)}-${pd2(d)}`}
function pdSemana(){const h=pdHoy(),t=new Date(h+'T00:00:00Z'),dw=(t.getUTCDay()+6)%7,lu=new Date(t.getTime()-dw*864e5),do_=new Date(lu.getTime()+6*864e5),f=x=>x.toISOString().slice(0,10);return [f(lu),f(do_)]}

/* ---------- reglas de las tareas ---------- */
const pdAbierta=t=>t.estado==='pendiente'||t.estado==='en_proceso';
const pdVencida=t=>pdAbierta(t)&&!!t.fechaLimite&&t.fechaLimite<pdHoy();
function pdEmpNom(id,guardado){if(id==null||id==='')return 'General';const e=(typeof EMP!=='undefined'?EMP:[]).find(x=>String(x.nit)===String(id));return e&&e.razon?e.razon:(guardado||String(id))}
function pdVisible(t){if(t.empresaId==null)return true;if(typeof ME!=='undefined'&&ME.rol==='aux')return typeof okEmp==='function'?okEmp(t.empresaId):false;return true}
function pdOrden(a,b){const va=pdVencida(a)?0:1,vb=pdVencida(b)?0:1;if(va!==vb)return va-vb;
  const fa=a.fechaLimite||'9999-99-99',fb=b.fechaLimite||'9999-99-99';if(fa!==fb)return fa<fb?-1:1;
  return (PDPRIO[a.prioridad]??1)-(PDPRIO[b.prioridad]??1)}
const pdTareas=()=>((PNDT.data&&PNDT.data.tareas)||[]).filter(pdVisible);
function pdQuien(){if(typeof ME!=='undefined'&&ME.rol==='admin')return 'Mauricio';return (typeof LKME!=='undefined'&&LKME)||'Auxiliar'}

/* ---------- lectura ---------- */
function pdExiste(s){if(s==null)return false;if(typeof s.exists==='function')return !!s.exists();if(typeof s.exists==='boolean')return s.exists;const v=typeof s.data==='function'?s.data():s;return v!=null}
const pdValido=d=>!!d&&typeof d==='object'&&('version' in d)&&Array.isArray(d.tareas);
async function pdLeer(){if(typeof db==='undefined'||!db)throw new Error('sin base');
  const p=db.doc(PDK).get(),s=await(typeof tmo==='function'?tmo(p):p);if(!pdExiste(s))return null;
  const d=typeof s.data==='function'?s.data():s;if(!pdValido(d))throw new Error('contenido no válido');return d}
async function pdCargar(){if(PNDT.cargando)return PNDT.cargando;
  PNDT.cargando=(async()=>{if(PNDT.estado!=='ok')PNDT.estado='cargando';pdPintarTodo();
    try{PNDT.data=await pdLeer();PNDT.estado='ok'}catch(e){PNDT.estado='error'}
    PNDT.cargando=null;pdPintarTodo()})();return PNDT.cargando}

/* ---------- escritura segura: leer de nuevo, cambiar solo esa tarea, escribir solo esta clave ---------- */
async function pdMutar(fn,crear){let base;
  try{base=await pdLeer()}catch(e){PNDT.estado='error';pdPintarTodo();throw {tipo:'leer'}}
  if(!base){if(!crear)throw {tipo:'falta'};base={version:1,actualizadoEn:pdAhora(),siguienteNumero:1,tareas:[]}}
  const doc=JSON.parse(JSON.stringify(base)),n0=doc.tareas.length;
  const res=await fn(doc);if(res==='SIN')return res;
  if(!pdValido(doc)||!doc.tareas.length||doc.tareas.length<n0)throw {tipo:'guardar',msg:'protección contra pérdida de datos'};
  doc.actualizadoEn=pdAhora();
  PNDT.guardando=true;
  try{await db.doc(PDK).set(doc)}catch(e){throw {tipo:'guardar',msg:String(e&&(e.code||e.message)||e)}}
  finally{PNDT.guardando=false}
  PNDT.data=doc;PNDT.estado='ok';pdPintarTodo();return res}
function pdHist(t,h){if(!Array.isArray(t.historial))t.historial=[];t.historial.push(Object.assign({en:pdAhora(),por:pdQuien()},h))}
function pdCambiarEstado(t,nuevo){const de=t.estado;if(de===nuevo)return;const ahora=pdAhora(),cerr=x=>x==='hecha'||x==='cancelada';
  t.estado=nuevo;t.actualizadaEn=ahora;
  if(cerr(nuevo))t.cerradaEn=ahora;
  else if(cerr(de)){t.cerradaEn=null;pdHist(t,{accion:'reabierta',de,a:nuevo});return}
  pdHist(t,{accion:'estado',de,a:nuevo})}

/* ---------- estilos (estilo Apple, solo modo claro) ---------- */
(()=>{const st=document.createElement('style');st.id='pdcss';st.textContent=`
#pdcard,#v-pendientes .pdbox,#v-pendemp .pdbox{background:#fff;border:1px solid #D1D1D6;border-radius:12px;padding:16px;max-width:1100px;color:#000;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
#pdcard{margin:0 0 16px}
#pdcard .pdhead,.pdtop{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 8px}
#pdcard .pdhead b{font-size:17px;font-weight:600;margin-right:auto;display:flex;align-items:center;gap:8px}
.pdstats{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}
.pdstat{background:#F2F2F7;border-radius:8px;padding:6px 12px;font-size:13px;color:#6C6C70;min-height:44px;display:flex;flex-direction:column;justify-content:center}
.pdstat b{font-size:18px;color:#000;font-weight:600;line-height:1.1}.pdstat.r b{color:#DB0004}
.pdlist{display:flex;flex-direction:column}
.pdrow{display:flex;align-items:flex-start;gap:8px;padding:6px 0;border-top:1px solid #D1D1D6}
.pdrow:first-child{border-top:0}
.pdchk{flex:none;width:44px;height:44px;min-height:44px;padding:0;border:0!important;background:transparent!important;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:8px}
.pdchk span{width:22px;height:22px;border-radius:50%;border:2px solid #8E8E93;display:block;box-sizing:border-box}
.pdchk:hover span{border-color:#1E6EF4}
.pdrow.cerr .pdchk span{background:#008932;border-color:#008932;position:relative}
.pdrow.cerr .pdchk span::after{content:'';position:absolute;left:6px;top:2px;width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}
.pdtx{flex:1;min-width:0;padding-top:4px}
.pdlink{display:block;width:100%;text-align:left;border:0!important;background:transparent!important;padding:2px 0!important;min-height:0!important;color:#000!important;font-weight:500!important;font-size:15px;cursor:pointer;overflow-wrap:anywhere}
.pdrow.cerr .pdlink{color:#6C6C70!important;text-decoration:line-through}
.pdmeta{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:13px;color:#6C6C70;margin-top:2px;overflow-wrap:anywhere}
.pdtag{display:inline-block;border-radius:999px;padding:0 8px;font-size:12px;font-weight:600;line-height:20px}
.pdtag.venc{background:#FFEFEF;color:#DB0004}.pdtag.alta{background:#FFF1E6;color:#C55300}.pdtag.proc{background:#EAF1FE;color:#0C61EF}.pdtag.cer{background:#F2F2F7;color:#6C6C70}
.pdmas{margin-left:auto;font-size:15px;font-weight:600;color:#0C61EF;text-decoration:none;min-height:44px;display:inline-flex;align-items:center}
.pdseg{display:flex;flex-wrap:wrap;gap:4px;background:#E5E5EA;border-radius:8px;padding:2px;max-width:100%}
.pdseg button{min-height:44px;border:0!important;border-radius:7px!important;background:transparent!important;color:#000!important;padding:6px 12px!important;font-size:14px;font-weight:500!important;flex:1 1 auto}
.pdseg button[aria-pressed=true]{background:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.15);font-weight:600!important}
.pdctl{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:12px 0}
.pdctl select,.pddlg select,.pddlg input,.pddlg textarea{min-height:44px;border:1px solid #D1D1D6!important;border-radius:8px!important;background:#fff!important;color:#000!important;padding:8px 10px;font-size:15px;max-width:100%}
.pdctl button,.pddlg button{min-height:44px;border-radius:8px!important}
.pdsw{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:15px;cursor:pointer}
.pdsw input{appearance:none;-webkit-appearance:none;width:44px;height:26px;border-radius:13px;background:#E5E5EA;position:relative;cursor:pointer;margin:0;flex:none;transition:background .2s}
.pdsw input::after{content:'';position:absolute;top:2px;left:2px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .2s}
.pdsw input:checked{background:#008932}.pdsw input:checked::after{left:20px}
.pdsw input:focus-visible{outline:3px solid #1E6EF4;outline-offset:2px}
.pdvacio{color:#6C6C70;padding:12px 0;font-size:15px}
.pdaviso{background:#FFEFEF;color:#DB0004;border-radius:8px;padding:8px 12px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:8px 0;font-size:14px;font-weight:600}
.pdaviso button{min-height:44px}
dialog.pddlg{border:0!important;border-radius:16px!important;padding:20px!important;max-width:min(560px,calc(100vw - 24px))!important;width:100%;background:#fff!important;color:#000!important;box-shadow:0 10px 40px rgba(0,0,0,.25)}
dialog.pddlg::backdrop{background:rgba(0,0,0,.3)}
.pddlg h3{margin:0 0 12px!important}
.pddlg .pdf{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pddlg .pdf label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#6C6C70;font-weight:500}
.pddlg .pdf .ancho{grid-column:1/-1}
.pddlg textarea{min-height:88px;resize:vertical;font-family:inherit}
.pddlg .pdbtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:16px}
.pddlg .pderr{color:#DB0004;font-size:14px;font-weight:600;margin-top:8px}
@media(max-width:600px){.pddlg .pdf{grid-template-columns:1fr}}
#pdtoast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;background:#1C1C1E;color:#fff;border-radius:12px;padding:6px 8px 6px 16px;display:flex;align-items:center;gap:12px;font-size:15px;box-shadow:0 6px 24px rgba(0,0,0,.3);max-width:calc(100vw - 24px)}
#pdtoast[hidden]{display:none}
#pdtoast button{min-height:44px;background:transparent!important;border:0!important;color:#64A8FF!important;font-weight:600!important;padding:0 12px!important}`;document.head.appendChild(st)})();

/* ---------- pantallas: vista general, pestaña de la empresa, formulario y aviso ---------- */
function pdArmarDom(){const main=document.querySelector('main'),ini=document.getElementById('v-inicio');if(!main||!ini||document.getElementById('v-pendientes'))return;
  ini.insertAdjacentHTML('afterend',`<section class="view band" id="v-pendientes"><h2>Pendientes</h2>
    <div class="pdbox"><div class="pdseg" role="group" aria-label="Filtro" id="pdseg"></div>
      <div class="pdctl"><span id="pdextra"><select id="pdselemp" aria-label="Empresa" hidden></select><select id="pdselresp" aria-label="Responsable" hidden></select></span><label class="pdsw"><input type="checkbox" id="pdhechas" role="switch"> Mostrar hechas</label>
        <button class="pri" data-pdk="nueva">Nueva tarea</button><button data-pdk="csv">Exportar CSV</button></div>
      <div id="pdmsg-g"></div><div class="pdlist" id="pdlist-g"></div></div></section>
  <section class="view band" id="v-pendemp"><h2 id="pdemph">Pendientes de la empresa</h2>
    <div class="pdbox"><div class="pdctl"><label class="pdsw"><input type="checkbox" id="pdhechasemp" role="switch"> Mostrar hechas</label>
      <button class="pri" data-pdk="nuevaemp">Nueva tarea</button></div>
      <div id="pdmsg-e"></div><div class="pdlist" id="pdlist-e"></div></div></section>`);
  document.body.insertAdjacentHTML('beforeend',`<dialog class="pddlg" id="pddlg" aria-labelledby="pddlgt"><h3 id="pddlgt">Nueva tarea</h3>
    <div class="pdf"><label class="ancho">Empresa<select id="pdfemp"></select></label>
      <label class="ancho">Descripción (obligatoria)<textarea id="pdfdesc" maxlength="1000"></textarea></label>
      <label>Responsable<select id="pdfresp">${PDRESP.map(r=>`<option>${esc(r)}</option>`).join('')}</select></label>
      <label>Fecha límite (dd/mm/aaaa, opcional)<input id="pdffecha" inputmode="numeric" placeholder="dd/mm/aaaa" autocomplete="off"></label>
      <label>Prioridad<select id="pdfpri">${Object.entries(PDPRI).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
      <label>Estado<select id="pdfest">${Object.entries(PDEST).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label></div>
    <div class="pderr" id="pdferr" role="alert"></div>
    <div class="pdbtns"><button id="pdfcan">Cancelar</button><button class="pri" id="pdfok">Guardar</button></div></dialog>
    <div id="pdtoast" role="status" hidden><span id="pdtoastt">Tarea hecha</span><button id="pdundo">Deshacer</button></div>`)}

function pdFila(t){const cerr=t.estado==='hecha'||t.estado==='cancelada',v=pdVencida(t);
  const meta=[`<span>${esc(pdEmpNom(t.empresaId,t.empresaNombre))}</span>`,`<span>${esc(t.responsable||'')}</span>`,
    `<span>${t.fechaLimite?'Vence '+esc(pdFmt(t.fechaLimite)):'Sin fecha'}</span>`,
    `<span class="pdtag${t.prioridad==='alta'?' alta':''}">Prioridad ${esc((PDPRI[t.prioridad]||'Media').toLowerCase())}</span>`];
  if(v)meta.push('<span class="pdtag venc">Vencida</span>');
  if(t.estado==='en_proceso')meta.push('<span class="pdtag proc">En proceso</span>');
  if(cerr)meta.push(`<span class="pdtag cer">${esc(PDEST[t.estado])}${t.cerradaEn?' el '+esc(pdFmt(t.cerradaEn)):''}</span>`);
  const lbl=cerr?'Reabrir: ':'Marcar como hecha: ';
  return `<div class="pdrow${cerr?' cerr':''}"><button class="pdchk" data-pdk="chk" data-id="${esc(t.id)}" aria-label="${esc(lbl+(t.descripcion||''))}" title="${cerr?'Reabrir':'Marcar como hecha'}"><span></span></button>
    <div class="pdtx"><button class="pdlink" data-pdk="edit" data-id="${esc(t.id)}" title="Editar">${esc(t.descripcion||'')}</button><div class="pdmeta">${meta.join('')}</div></div></div>`}
function pdAviso(){if(PNDT.estado==='error')return `<div class="pdaviso" role="alert">No se pudieron leer los pendientes<button data-pdk="recargar">Reintentar</button></div>`;
  if(PNDT.ultimo)return `<div class="pdaviso" role="alert">Error al guardar${PNDT.ultimoMsg?' ('+esc(PNDT.ultimoMsg)+')':''}<button data-pdk="reintentar">Reintentar</button></div>`;return ''}
function pdLista(L){if(PNDT.estado==='cargando'&&!PNDT.data)return '<div class="pdvacio">Cargando pendientes…</div>';if(PNDT.estado==='error')return '';
  return L.length?L.map(pdFila).join(''):'<div class="pdvacio">No hay pendientes</div>'}

/* tarjeta del Panel de control */
function pdCard(){if(typeof VIEW==='undefined'||VIEW!=='inicio')return;const ini=document.getElementById('v-inicio');if(!ini)return;let c=document.getElementById('pdcard');
  if(!c){const h=ini.querySelector('h2');if(!h)return;h.insertAdjacentHTML('afterend','<div id="pdcard" aria-label="Pendientes"></div>');c=document.getElementById('pdcard')}
  const A=pdTareas().filter(pdAbierta),M=A.filter(t=>t.responsable==='Mauricio'||t.responsable==='Mauroxx').sort(pdOrden);
  const nM=A.filter(t=>t.responsable==='Mauricio').length,nX=A.filter(t=>t.responsable==='Mauroxx').length,nV=M.filter(pdVencida).length;
  const ic=typeof icoSvg==='function'?icoSvg('checklist'):'';
  c.innerHTML=`<div class="pdhead"><b>${ic}Pendientes</b><a class="pdmas" href="${typeof lnk==='function'?lnk('pendientes'):'#'}">Ver todos los pendientes</a></div>
    <div class="pdstats"><div class="pdstat"><b>${nM}</b>Mauricio</div><div class="pdstat"><b>${nX}</b>Mauroxx</div><div class="pdstat${nV?' r':''}"><b>${nV}</b>Vencidas</div></div>
    ${pdAviso()}<div class="pdlist" style="max-height:420px;overflow-y:auto">${pdLista(M)}</div>`}

/* vista general */
const PDSEG=[['mias','Mías'],['mauroxx','De Mauroxx'],['semana','Vencen esta semana'],['vencidas','Vencidas'],['emp','Por empresa'],['resp','Por responsable']];
function pdFiltroGeneral(){let L=pdTareas();if(!PNDT.hechas)L=L.filter(pdAbierta);
  const f=PNDT.filtro;
  if(f==='mias')L=L.filter(t=>t.responsable==='Mauricio');
  else if(f==='mauroxx')L=L.filter(t=>t.responsable==='Mauroxx');
  else if(f==='semana'){const [a,b]=pdSemana();L=L.filter(t=>t.fechaLimite&&t.fechaLimite>=a&&t.fechaLimite<=b)}
  else if(f==='vencidas')L=L.filter(pdVencida);
  else if(f==='emp')L=L.filter(t=>PNDT.emp===''?t.empresaId==null:t.empresaId!=null&&String(t.empresaId)===PNDT.emp);
  else if(f==='resp')L=L.filter(t=>t.responsable===PNDT.resp);
  return L.sort(pdOrden)}
function pdEmpLista(){return [...(typeof EMP!=='undefined'?EMP:[])].filter(e=>e&&e.nit!=null&&e.nit!=='').map(e=>({id:String(e.nit),n:String(e.razon||e.nit)}))
  .sort((a,b)=>a.n.localeCompare(b.n,'es'))}
/* llena un selector de empresa por id interno (texto) y deja elegido exactamente ese id; solo cambia las opciones si cambió la lista */
function pdLlenarEmp(sel,id,extraNom){if(!sel)return;id=id==null?'':String(id);const L=pdEmpLista();
  if(id!==''&&!L.some(e=>e.id===id))L.push({id,n:String(extraNom||id)});
  const firma=JSON.stringify(L);
  if(sel.dataset.firma!==firma){sel.innerHTML='<option value="">General</option>'+L.map(e=>`<option value="${esc(e.id)}">${esc(e.n)}</option>`).join('');sel.dataset.firma=firma}
  if(sel.value!==id)sel.value=id}
function pdGeneral(){const seg=document.getElementById('pdseg');if(!seg)return;
  if(!seg.children.length)seg.innerHTML=PDSEG.map(([k,t])=>`<button data-pdk="seg" data-f="${k}">${t}</button>`).join('');
  for(const b of seg.querySelectorAll('button'))b.setAttribute('aria-pressed',String(PNDT.filtro===b.dataset.f));
  const se=document.getElementById('pdselemp'),sr=document.getElementById('pdselresp');
  se.hidden=PNDT.filtro!=='emp';sr.hidden=PNDT.filtro!=='resp';
  pdLlenarEmp(se,PNDT.emp);
  if(!sr.options.length)sr.innerHTML=PDRESP.filter(r=>r!=='Mauricio'&&r!=='Mauroxx').concat(['Mauricio','Mauroxx']).map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join('');
  if(sr.value!==PNDT.resp)sr.value=PNDT.resp;
  document.getElementById('pdhechas').checked=PNDT.hechas;
  document.getElementById('pdmsg-g').innerHTML=pdAviso();
  document.getElementById('pdlist-g').innerHTML=pdLista(pdFiltroGeneral())}
/* pestaña de la empresa abierta */
function pdEmpresa(){const box=document.getElementById('pdlist-e');if(!box||typeof S==='undefined'||!S||!S.cfg)return;const n=S.cfg.nit;
  document.getElementById('pdemph').textContent='Pendientes de '+pdEmpNom(n,S.cfg.razon);
  document.getElementById('pdhechasemp').checked=PNDT.hechasEmp;
  let L=pdTareas().filter(t=>t.empresaId!=null&&String(t.empresaId)===String(n));if(!PNDT.hechasEmp)L=L.filter(pdAbierta);
  document.getElementById('pdmsg-e').innerHTML=pdAviso();box.innerHTML=pdLista(L.sort(pdOrden))}
function pdPintarTodo(){try{pdCard()}catch(e){}if(typeof VIEW==='undefined')return;try{if(VIEW==='pendientes')pdGeneral();if(VIEW==='pendemp')pdEmpresa()}catch(e){}}
function pdAlEntrar(){if(typeof VIEW==='undefined')return;if(VIEW==='inicio'||PDVIEWS.includes(VIEW)){pdPintarTodo();if(!PNDT.guardando)pdCargar()}}

/* ---------- formulario ---------- */
function pdAbrir(id,empPre){const dl=document.getElementById('pddlg');if(!dl)return;const t=id?pdTareas().find(x=>x.id===id):null;
  if(id&&!t)return;PNDT.editId=t?t.id:null;PNDT.snap=t?JSON.parse(JSON.stringify(t)):null;
  const empSel=t?(t.empresaId??''):(empPre??'');pdLlenarEmp(document.getElementById('pdfemp'),empSel,t?t.empresaNombre:'');
  document.getElementById('pddlgt').textContent=t?'Editar tarea':'Nueva tarea';
  document.getElementById('pdfdesc').value=t?t.descripcion||'':'';
  document.getElementById('pdfresp').value=t?t.responsable||'Mauricio':'Mauricio';
  document.getElementById('pdffecha').value=t?pdFmt(t.fechaLimite):'';
  document.getElementById('pdfpri').value=t?t.prioridad||'media':'media';
  document.getElementById('pdfest').value=t?t.estado||'pendiente':'pendiente';
  document.getElementById('pdferr').textContent='';document.getElementById('pdfok').textContent='Guardar';
  if(!dl.open)dl.showModal();setTimeout(()=>document.getElementById('pdfdesc').focus(),0)}
function pdValoresForm(){const err=document.getElementById('pdferr'),desc=document.getElementById('pdfdesc').value.trim(),fx=document.getElementById('pdffecha').value,f=pdLeerFecha(fx);
  if(!desc){err.textContent='Escriba la descripción.';return null}
  if(f===null){err.textContent='La fecha límite debe ir como dd/mm/aaaa (por ejemplo 31/12/2026), o déjela vacía.';return null}
  const e=document.getElementById('pdfemp').value;
  return {empresaId:e===''?null:e,descripcion:desc,responsable:document.getElementById('pdfresp').value,fechaLimite:f||null,prioridad:document.getElementById('pdfpri').value,estado:document.getElementById('pdfest').value}}
async function pdPreguntar(msg){if(typeof ask==='function'){try{return !!(await ask(msg))}catch(e){}}try{return window.confirm(msg)}catch(e){return false}}
async function pdGuardarForm(){const err=document.getElementById('pdferr'),ok=document.getElementById('pdfok');const v=pdValoresForm();if(!v)return;
  err.textContent='';ok.disabled=true;ok.textContent='Guardando…';
  try{if(!PNDT.editId){
      await pdMutar(doc=>{let n=Math.max(1,+doc.siguienteNumero||1),id;do{id='p_'+String(n).padStart(6,'0');n++}while(doc.tareas.some(x=>x.id===id));
        const ahora=pdAhora(),cerr=v.estado==='hecha'||v.estado==='cancelada';
        doc.tareas.push({id,empresaId:v.empresaId,empresaNombre:pdEmpNom(v.empresaId),descripcion:v.descripcion,responsable:v.responsable,fechaLimite:v.fechaLimite,
          prioridad:v.prioridad,prioridadPorConfirmar:false,estado:v.estado,creadaEn:ahora,creadaPor:pdQuien(),cerradaEn:cerr?ahora:null,actualizadaEn:ahora,
          origen:'manual',claveAuto:null,notas:'',historial:[]});doc.siguienteNumero=n},true)}
    else{const id=PNDT.editId,snap=PNDT.snap;
      await pdMutar(async doc=>{const t=doc.tareas.find(x=>x.id===id);if(!t)throw {tipo:'falta'};
        const campos=['empresaId','descripcion','responsable','fechaLimite','prioridad','estado'].filter(k=>(v[k]??null)!==(snap[k]??null));
        if(!campos.length)return 'SIN';
        const choque=campos.filter(k=>(t[k]??null)!==(snap[k]??null));
        if(choque.length&&!(await pdPreguntar('Otra persona cambió esta misma tarea mientras usted la editaba. ¿Guardar sus cambios encima de los de la otra persona?')))throw {tipo:'cancelado'};
        const nuevoEst=v.estado;for(const k of campos)if(k!=='estado')t[k]=v[k];
        if(campos.includes('empresaId'))t.empresaNombre=pdEmpNom(t.empresaId);
        const otros=campos.filter(k=>k!=='estado');if(otros.length){t.actualizadaEn=pdAhora();pdHist(t,{accion:'editada',campos:otros})}
        if(campos.includes('estado'))pdCambiarEstado(t,nuevoEst)})}
    document.getElementById('pddlg').close()}
  catch(e){const k=e&&e.tipo;
    err.innerHTML=k==='leer'?'No se pudieron leer los pendientes. Lo que escribió sigue aquí. <button id="pdfre" class="sm">Reintentar</button>':
      k==='cancelado'?'No se guardó. Sus cambios siguen en el formulario.':
      k==='falta'?'Esa tarea ya no está en la lista guardada. No se guardó nada.':
      'Error al guardar. Lo que escribió sigue aquí. <button id="pdfre" class="sm">Reintentar</button>'}
  finally{ok.disabled=false;ok.textContent='Guardar'}}

/* ---------- check: marcar hecha o reabrir, con Deshacer ---------- */
function pdToast(txt,deshacer){const t=document.getElementById('pdtoast');if(!t)return;document.getElementById('pdtoastt').textContent=txt;
  const u=document.getElementById('pdundo');u.hidden=!deshacer;u.onclick=deshacer?()=>{t.hidden=true;deshacer()}:null;t.hidden=false;clearTimeout(PNDT.toastT);PNDT.toastT=setTimeout(()=>{t.hidden=true},6000)}
async function pdCheck(id){const t0=pdTareas().find(x=>x.id===id);if(!t0)return;const cerr=t0.estado==='hecha'||t0.estado==='cancelada';
  const op=async()=>{let previo=null;
    await pdMutar(doc=>{const t=doc.tareas.find(x=>x.id===id);if(!t)throw {tipo:'falta'};
      if(cerr){if(t.estado==='hecha'||t.estado==='cancelada')pdCambiarEstado(t,'pendiente')}
      else{if(pdAbierta(t)){previo=t.estado;pdCambiarEstado(t,'hecha')}}});
    return previo};
  try{PNDT.ultimo=null;const previo=await op();
    if(!cerr&&previo)pdToast('Tarea hecha',()=>pdDeshacer(id,previo));else if(cerr)pdToast('Tarea reabierta',null)}
  catch(e){pdFallo(e,()=>pdCheck(id))}}
async function pdDeshacer(id,previo){try{PNDT.ultimo=null;await pdMutar(doc=>{const t=doc.tareas.find(x=>x.id===id);if(!t)throw {tipo:'falta'};if(t.estado==='hecha')pdCambiarEstado(t,previo||'pendiente')})}
  catch(e){pdFallo(e,()=>pdDeshacer(id,previo))}}
function pdFallo(e,retry){const k=e&&e.tipo;if(k==='leer'){PNDT.ultimo=null;pdPintarTodo();return}
  if(k==='falta'){PNDT.ultimo=null;pdCargar();pdToast('Esa tarea ya no está en la lista guardada',null);return}
  PNDT.ultimo=retry;PNDT.ultimoMsg=(e&&e.msg)||'';pdPintarTodo()}

/* ---------- exportar CSV (según el filtro de la vista general) ---------- */
function pdCsv(){const L=pdFiltroGeneral(),q=s=>{s=String(s??'');return /[;"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s},
    fx=s=>{s=String(s??'');return /^[=+\-@]/.test(s)?"'"+s:s};
  const cab=['id','empresaId','empresa','descripcion','responsable','fechaLimite','prioridad','estado','creadaEn','cerradaEn','origen'];
  const filas=L.map(t=>[t.id,t.empresaId??'',fx(pdEmpNom(t.empresaId,t.empresaNombre)),fx(t.descripcion),t.responsable,pdFmt(t.fechaLimite),PDPRI[t.prioridad]||t.prioridad,PDEST[t.estado]||t.estado,pdFmt(t.creadaEn),pdFmt(t.cerradaEn),t.origen].map(q).join(';'));
  const txt='﻿'+[cab.join(';'),...filas].join('\r\n'),nom='pendientes-'+pdHoy()+'.csv',blob=new Blob([txt],{type:'text/csv;charset=utf-8'});
  (async()=>{let ok=false;try{const dl=await claude.use('downloads');if(dl){await dl.save({filename:nom,data:blob});ok=true}}catch(e){}
    if(!ok){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
    pdToast(`CSV descargado: ${L.length} ${L.length===1?'tarea':'tareas'}`,null)})()}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pdk],#pdfok,#pdfcan,#pdfre');if(!b)return;
  if(b.id==='pdfok'||b.id==='pdfre'){e.preventDefault();pdGuardarForm();return}
  if(b.id==='pdfcan'){e.preventDefault();document.getElementById('pddlg').close();return}
  const k=b.dataset.pdk;
  if(k==='chk')pdCheck(b.dataset.id);
  else if(k==='edit')pdAbrir(b.dataset.id);
  else if(k==='nueva')pdAbrir(null,PNDT.filtro==='emp'?PNDT.emp:'');
  else if(k==='nuevaemp')pdAbrir(null,(typeof S!=='undefined'&&S&&S.cfg)?String(S.cfg.nit):'');
  else if(k==='seg'){PNDT.filtro=b.dataset.f;pdGeneral()}
  else if(k==='csv')pdCsv();
  else if(k==='recargar')pdCargar();
  else if(k==='reintentar'&&PNDT.ultimo){const r=PNDT.ultimo;PNDT.ultimo=null;pdPintarTodo();r()}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.id)return;
  if(t.id==='pdhechas'){PNDT.hechas=t.checked;pdGeneral()}else if(t.id==='pdhechasemp'){PNDT.hechasEmp=t.checked;pdEmpresa()}
  else if(t.id==='pdselemp'){PNDT.emp=String(t.value);pdGeneral()}else if(t.id==='pdselresp'){PNDT.resp=t.value;pdGeneral()}});

/* ---------- accesos: vista nueva en las rutas, módulo en el menú lateral y en el panel, pestaña por empresa ---------- */
(function pdConectar(){pdArmarDom();
  try{if(typeof VIEWS!=='undefined')for(const v of PDVIEWS)if(!VIEWS.includes(v))VIEWS.push(v)}catch(e){}
  try{if(typeof MODS!=='undefined'&&!MODS.some(m=>m.id==='pendt'))MODS.push({id:'pendt',n:'Pendientes',d:'Tareas del equipo: generales y por empresa, con responsable, fecha límite y prioridad',it:[['pendientes','Todos los pendientes'],['pendemp','Pendientes de la empresa']]})}catch(e){}
  try{if(typeof MICO!=='undefined')MICO.pendt='checklist'}catch(e){}
  try{if(typeof VICO!=='undefined'){VICO.pendientes='checklist';VICO.pendemp='clipboard-list'}}catch(e){}
  try{if(typeof PBCORTO!=='undefined'){PBCORTO.pendientes='Todos';PBCORTO.pendemp='De esta empresa'}}catch(e){}
  /* en modo consulta de una empresa la app frena los botones de la pantalla; las tareas no son datos de la empresa abierta */
  try{if(typeof ROK!=='undefined'&&!ROK.includes('pdk'))ROK.push('pdk')}catch(e){}
  /* igual que Cartera y cobros: si la app abrió con la dirección de una de estas vistas, la primera ruta la mandó al panel (aún no existían); se vuelve a ella */
  try{const h0=typeof H0==='string'?H0:'',m=h0.match(/-([a-z0-9]+)$/);if(m&&PDVIEWS.includes(m[1]))setTimeout(()=>{location.hash=h0},0)}catch(e){}
  {const o=window.renderNav;if(typeof o==='function')window.renderNav=function(...a){const r=o.apply(this,a);try{pdAlEntrar()}catch(x){}return r}}
  {const o=window.renderPanel;if(typeof o==='function')window.renderPanel=function(...a){const r=o.apply(this,a);try{pdCard()}catch(x){}return r}}
  window.addEventListener('hashchange',()=>setTimeout(()=>{try{pdAlEntrar()}catch(x){}},40));
  /* primera carga cuando la base esté lista, y una revisión por minuto mientras se ve el módulo o el panel */
  let n=0;const esp=setInterval(()=>{n++;if((typeof db!=='undefined'&&db)||n>60){clearInterval(esp);pdAlEntrar()}},500);
  setInterval(()=>{const dl=document.getElementById('pddlg');if(PNDT.guardando||(dl&&dl.open))return;if(typeof VIEW!=='undefined'&&(VIEW==='inicio'||PDVIEWS.includes(VIEW))&&typeof db!=='undefined'&&db)pdCargar()},60000)})();

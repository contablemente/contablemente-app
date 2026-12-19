/* ---------- plan de cuentas (PUC) ----------
   Base: data/puc.json, PUC para comerciantes (Decreto 2650 de 1993 y modificaciones),
   [código, nombre, naturaleza D/C]. Cada empresa guarda solo sus cambios en
   empresas/{nit}/puc/plan: cuentas propias (add), nombres cambiados (ren) e inactivas (ina). */
let BASEP=null,BASEP_P=null,PLAN={add:{},ren:{},ina:[]},PLANN=null,PLT=null,PLALL=null;
const PF={q:'',cl:'',ina:false,mias:false};
const PLS2=n=>'rst-plan-'+n,PLD=n=>'empresas/'+n+'/puc/plan';
const PUCSRC='PUC para comerciantes, Decreto 2650 de 1993 con sus modificaciones: 9 clases, 52 grupos, 344 cuentas y 2.101 subcuentas. Tomado del compilado de puc.com.co y comparado por muestreo con el texto del decreto publicado en el Gestor Normativo de la CREG el 1 de diciembre de 2026 (37 subcuentas revisadas; una sola diferencia, de puntuación).';
function loadBase(){if(BASEP)return Promise.resolve(BASEP);
  if(!BASEP_P)BASEP_P=fetch('data/puc.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(a=>{BASEP=a;PLALL=null;return a}).catch(e=>{BASEP_P=null;const m=$('#pucmsg');if(m)m.textContent='No se pudo cargar el PUC base. Revise la conexión y vuelva a abrir esta vista.';return null});
  return BASEP_P}
async function loadPlan(n){PLANN=n;PLALL=null;PLAN=Object.assign({add:{},ren:{},ina:[]},lsGet(PLS2(n))||{});
  if(db){try{const d=await dget(PLD(n));if(d&&d.json)PLAN=Object.assign({add:{},ren:{},ina:[]},JSON.parse(d.json))}catch(e){}}}
function savePlan(){if(PLANN!==S.cfg.nit)return;PLALL=null;const n=PLANN;lsSet(PLS2(n),PLAN);clearTimeout(PLT);
  PLT=setTimeout(async()=>{if(!db)return;try{await db.doc(PLD(n)).set({json:JSON.stringify(PLAN),at:Date.now()});st('Plan de cuentas guardado')}catch(e){st('No se pudo guardar el plan en línea; queda en este navegador')}},800)}
const nivelC=c=>({1:'Clase',2:'Grupo',4:'Cuenta',6:'Subcuenta'})[c.length]||'Auxiliar';
/* plan completo de la empresa: base + propias, con nombres cambiados e inactivas */
function planAll(){if(PLALL)return PLALL;if(!BASEP)return[];const ina=new Set(PLAN.ina),out=[];
  for(const [c,n,nat] of BASEP)out.push({c,n:PLAN.ren[c]||n,nb:n,nat,o:'d',ina:ina.has(c)});
  for(const [c,a] of Object.entries(PLAN.add))out.push({c,n:a.n,nb:a.n,nat:a.nat,o:'e',ina:ina.has(c)});
  /* Tarea 152: las cuentas sugeridas que usa la codificación (ej. 240810 IVA descontable) cuentan como parte del plan aunque el PUC base no las traiga */
  if(typeof PUCDEF!=='undefined'){const ya=new Set(out.map(x=>x.c));for(const [c,n] of PUCDEF)if(!ya.has(c)){ya.add(c);out.push({c,n,nb:n,nat:/^[234]/.test(c)?'C':'D',o:'s',ina:ina.has(c)})}}
  out.sort((x,y)=>x.c<y.c?-1:x.c>y.c?1:0);return PLALL=out}
function findC(c){return planAll().find(x=>x.c===c)}
function padreC(c){return c.length<=6?c.slice(0,c.length===6?4:c.length===4?2:1):c.slice(0,c.length-2)}
function validaC(c,n){if(!/^\d+$/.test(c))return'El código solo lleva números.';
  if(c.length<4||c.length>12||c.length%2)return'Use 4 dígitos (cuenta), 6 (subcuenta) u 8, 10 o 12 (auxiliar).';
  if(findC(c))return'Ese código ya existe.';const p=findC(padreC(c));
  if(!p)return`No existe la cuenta superior ${padreC(c)}. Créela primero.`;if(p.ina)return`La cuenta superior ${p.c} está inactiva.`;
  if(!n)return'Escriba el nombre de la cuenta.';return''}
function addC(c,n){const p=findC(padreC(c));PLAN.add[c]={n:n.toUpperCase().slice(0,120),nat:p?p.nat:'D'};PLALL=null}
function renderPuc(){const v=$('#v-puc');if(!v||VIEW!=='puc')return;
  if(!BASEP){$('#puctab').innerHTML='<tr><td class="legend">Cargando el PUC base…</td></tr>';loadBase().then(a=>{if(a)renderPuc()});return}
  const all=planAll(),q=norm(PF.q),own=Object.keys(PLAN.add).length;
  let L=all.filter(x=>(!PF.cl||x.c[0]===PF.cl)&&(PF.ina||!x.ina)&&(!PF.mias||x.o==='e'||PLAN.ren[x.c])&&(!q||x.c.startsWith(PF.q.trim())||norm(x.n).includes(q)));
  const tot=L.length;L=L.slice(0,300);
  $('#pucsum').textContent=`${all.length.toLocaleString('es-CO')} cuentas en el plan de ${S.cfg.razon}: ${own} propias, ${Object.keys(PLAN.ren).length} con nombre cambiado y ${PLAN.ina.length} inactivas.`;
  $('#puctab').innerHTML=`<tr><th>Código</th><th>Nombre</th><th>Nivel</th><th>Naturaleza</th><th>Origen</th><th>Activa</th><th></th></tr>`+L.map(x=>{const lv=x.c.length;
    return `<tr class="lv${Math.min(lv,8)}${x.ina?' ina':''}"><td class="cas">${esc(x.c)}</td><td>${lv>=4?`<input class="pn" data-pn="${esc(x.c)}" value="${esc(x.n)}" aria-label="Nombre de la cuenta ${esc(x.c)}">`:`<b>${esc(x.n)}</b>`}${PLAN.ren[x.c]?`<small class="legend"> Decreto: ${esc(x.nb)}</small>`:''}</td><td>${nivelC(x.c)}</td><td>${x.nat==='D'?'Débito':'Crédito'}</td><td>${x.o==='e'?'Empresa':'Decreto'}</td><td>${lv>=4?`<input type="checkbox" data-pa="${esc(x.c)}"${x.ina?'':' checked'} aria-label="Cuenta ${esc(x.c)} activa">`:''}</td><td>${x.o==='e'?`<button class="sm" data-pdel="${esc(x.c)}">Borrar</button>`:''}</td></tr>`}).join('')
    +(tot>300?`<tr><td colspan="7" class="legend">Se muestran 300 de ${tot.toLocaleString('es-CO')}. Escriba un código o un nombre para encontrar el resto.</td></tr>`:'')+(!tot?'<tr><td colspan="7" class="legend">Ninguna cuenta coincide con la búsqueda.</td></tr>':'');
  $('#pucsrc').textContent=PUCSRC}
async function readPucFile(f){const m=$('#pucmsg');if(!(await needX())){m.textContent='No cargó el lector de Excel. Revise la conexión.';return}
  if(!BASEP)await loadBase();
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});let add=0,ya=0,mal=[];
    for(const sn of wb.SheetNames)for(const r of XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:false})){
      const c=String((r||[])[0]??'').replace(/\D/g,''),n=String((r||[])[1]??'').trim();if(!c||!n||c.length<4)continue;
      if(findC(c)){ya++;continue}const e=validaC(c,n);if(e){if(mal.length<8)mal.push(c+': '+e);continue}addC(c,n);add++}
    savePlan();renderPuc();m.textContent=`Importadas ${add} cuentas propias. ${ya} ya existían y no se cambiaron.`+(mal.length?' No se importaron: '+mal.join(' · '):'')}
  catch(e){m.textContent='No se pudo leer el archivo. Use un Excel o CSV con el código en la columna A y el nombre en la B.'}}
async function pucExcel(){const m=$('#pucmsg');if(!(await needX())){m.textContent='No cargó el lector de Excel. Revise la conexión.';return}
  if(!BASEP)await loadBase();const H=[['Código','Nombre','Nivel','Naturaleza','Origen','Activa']];
  for(const x of planAll())H.push([x.c,x.n,nivelC(x.c),x.nat==='D'?'Débito':'Crédito',x.o==='e'?'Empresa':'Decreto 2650',x.ina?'No':'Sí']);
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(H),'Plan de cuentas');
  const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'}),dl=await claude.use('downloads').catch(()=>null);
  if(!dl){m.textContent='La descarga no está disponible en esta vista.';return}
  try{await dl.save({filename:`Plan de cuentas ${S.cfg.nit}.xlsx`,data:new Blob([buf])});m.textContent='Archivo entregado.'}catch(e){m.textContent=e&&e.code==='declined'?'Descarga cancelada.':'No se pudo descargar ('+(e&&e.code||'error')+').'}}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='pucq'){PF.q=t.value;renderPuc()}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='pucclase'){PF.cl=t.value;renderPuc();return}
  if(t.id==='pucina'){PF.ina=t.checked;renderPuc();return}
  if(t.id==='pucmias'){PF.mias=t.checked;renderPuc();return}
  if(t.id==='pucfile'){if(t.files[0])readPucFile(t.files[0]);t.value='';return}
  if(t.dataset.pn){const c=t.dataset.pn,x=findC(c),v=t.value.trim().toUpperCase().slice(0,120);if(!x)return;
    if(x.o==='e'){if(!v){t.value=x.n;return}PLAN.add[c].n=v}else if(!v||v===x.nb)delete PLAN.ren[c];else PLAN.ren[c]=v;
    savePlan();setTimeout(renderPuc,0);return}
  if(t.dataset.pa){const c=t.dataset.pa,s=new Set(PLAN.ina);if(t.checked)s.delete(c);else s.add(c);PLAN.ina=[...s];savePlan();setTimeout(renderPuc,0);return}});
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
  if(t.id==='pucadd'){const c=$('#pucc').value.replace(/\D/g,''),n=$('#pucn').value.trim();if(!BASEP)await loadBase();const er=validaC(c,n);
    if(er){$('#pucmsg').textContent=er;return}addC(c,n);savePlan();$('#pucc').value='';$('#pucn').value='';PF.q=c;$('#pucq').value=c;
    $('#pucmsg').textContent=`Cuenta ${c} creada.`;renderPuc();return}
  if(t.dataset.pdel){const c=t.dataset.pdel;if(planAll().some(x=>x.c!==c&&x.c.startsWith(c))){$('#pucmsg').textContent='Esa cuenta tiene cuentas debajo. Bórrelas primero.';return}
    if(!(await ask('¿Borrar la cuenta '+c+'?')))return;delete PLAN.add[c];PLAN.ina=PLAN.ina.filter(x=>x!==c);savePlan();renderPuc();return}
  if(t.id==='pucxls'){pucExcel();return}});
/* crear cuenta: al escribir el código o el nombre se filtra la tabla y se avisa la cuenta padre o si ya existe */
document.addEventListener('input',e=>{const t=e.target;if(t.id!=='pucc'&&t.id!=='pucn')return;const c=$('#pucc').value.replace(/\D/g,''),n=$('#pucn').value.trim();
  PF.q=t.id==='pucc'?c:(n||c);$('#pucq').value=PF.q;renderPuc();if(!BASEP)return;
  let m='';if(c){const x=findC(c);if(x)m=`El código ${c} ya existe: ${x.n}.`;else{let p='';for(let i=c.length-1;i>=1;i--){const y=findC(c.slice(0,i));if(y){p=`${y.c} ${y.n}`;break}}m=p?`Quedaría bajo ${p}.`:''}}
  if(!c&&n)m=`Cuentas cuyo nombre contiene "${n}".`;$('#pucmsg').textContent=m});

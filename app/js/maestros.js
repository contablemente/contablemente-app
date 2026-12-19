/* Contablemente App · Terceros por empresa (tarea 13) y saldos iniciales (tarea 15).
   Terceros: empresas/{nit}/terceros/lista = {json:{[id]:{nom,per,mail,tel,dir,ciu,o}}}. Se crean a mano, se importan de Excel,
   se traen de las facturas XML y se agregan solos al cargar los saldos iniciales.
   Saldos: empresas/{nit}/saldos/{año} = {json:[[cuenta,id,saldo]], src, corte, at}. Saldo con signo: débito positivo, crédito negativo. */
let TER={},TERN=null,TERT=null;const TF={q:'',ed:null,pag:0};
const TLS=n=>'rst-ter-'+n,TLD=n=>'empresas/'+n+'/terceros/lista';
const idN=v=>String(v??'').replace(/[^\dA-Za-z]/g,'').replace(/^0+(?=\d)/,'');
async function loadTer(n){TERN=n;TER=lsGet(TLS(n))||{};if(db){try{const d=await dget(TLD(n));if(d&&d.json)TER=JSON.parse(d.json)}catch(e){}}}
function saveTer(){if(TERN!==S.cfg.nit)return;const n=TERN;lsSet(TLS(n),TER);clearTimeout(TERT);
  TERT=setTimeout(async()=>{if(!db)return;try{await db.doc(TLD(n)).set({json:JSON.stringify(TER),at:Date.now()});st('Terceros guardados')}catch(e){st('No se pudieron guardar los terceros en línea; quedan en este navegador')}},800)}
/* agrega o completa un tercero sin pisar lo que ya tiene; devuelve true si era nuevo */
function terAdd(id,nom,o,extra){id=idN(id);if(!id)return false;const T=TER[id];
  if(T){if(!T.nom&&nom)T.nom=String(nom).trim();if(extra)for(const k in extra)if(extra[k]&&!T[k])T[k]=extra[k];return false}
  TER[id]=Object.assign({nom:String(nom||'').trim(),per:esPJ(id)?'PJ':'PN',o},extra||{});return true}
const OTER={m:'A mano',x:'Facturas XML',e:'Excel',s:'Saldos iniciales'};
function renderTer(){if(VIEW!=='terceros'||!$('#v-terceros'))return;const q=norm(TF.q),all=Object.entries(TER).sort((a,b)=>String(a[1].nom).localeCompare(String(b[1].nom)));
  const L=all.filter(([id,T])=>!q||id.includes(TF.q.replace(/\D/g,'')||'§')||norm(T.nom).includes(q)),P=200,pg=Math.min(TF.pag,Math.max(0,Math.ceil(L.length/P)-1));
  $('#tersum').textContent=`${all.length.toLocaleString('es-CO')} terceros en ${S.cfg.razon}${q?` · ${L.length.toLocaleString('es-CO')} coinciden con la búsqueda`:''}.`;
  const inp=(id,f,v,ph,w)=>`<input data-ter="${esc(id)}" data-f="${f}" value="${esc(v||'')}" placeholder="${esc(ph||'')}" style="min-width:${w||120}px">`;
  let h=`<tr><th>Identificación</th><th>Nombre o razón social</th><th>Persona</th><th>Correo</th><th>Teléfono</th><th>Dirección</th><th>Ciudad</th><th>Origen</th><th></th></tr>`;
  for(const [id,T] of L.slice(pg*P,pg*P+P)){const ed=TF.ed===id;
    h+=ed?`<tr style="background:var(--skybg)"><td>${esc(id)}</td><td>${inp(id,'nom',T.nom,'',260)}</td><td><select data-ter="${esc(id)}" data-f="per"><option value="PJ"${T.per==='PJ'?' selected':''}>Jurídica</option><option value="PN"${T.per==='PN'?' selected':''}>Natural</option></select></td><td>${inp(id,'mail',T.mail,'correo@')}</td><td>${inp(id,'tel',T.tel,'',100)}</td><td>${inp(id,'dir',T.dir,'',160)}</td><td>${inp(id,'ciu',T.ciu,'',110)}</td><td class="legend">${esc(OTER[T.o]||'')}</td><td><button class="sm" data-tered="">Listo</button> <button class="sm" data-terdel="${esc(id)}">Quitar</button></td></tr>`
      :`<tr><td>${esc(id)}</td><td>${esc(T.nom)}</td><td>${T.per==='PJ'?'Jurídica':'Natural'}</td><td>${esc(T.mail||'')}</td><td>${esc(T.tel||'')}</td><td>${esc(T.dir||'')}</td><td>${esc(T.ciu||'')}</td><td class="legend">${esc(OTER[T.o]||'')}</td><td><button class="sm" data-tered="${esc(id)}">Editar</button></td></tr>`}
  if(!L.length)h+=`<tr><td colspan="9" class="legend">${all.length?'Ningún tercero coincide con la búsqueda.':'Todavía no hay terceros. Agréguelos a mano, impórtelos de Excel o tráigalos de las facturas XML.'}</td></tr>`;
  $('#tertab').innerHTML=h;const np=Math.ceil(L.length/P);
  $('#terpag').innerHTML=np>1?`Página ${pg+1} de ${np} <button class="sm" data-terpg="-1"${pg?'':' disabled'}>Anterior</button> <button class="sm" data-terpg="1"${pg<np-1?'':' disabled'}>Siguiente</button>`:''}
function terDeXml(){let n=0;for(const d of XD.docs)if(terAdd(d.nit,d.nom,'x'))n++;
  for(const x of ((S.dian&&S.dian.docs)||[]))if(x.nit&&terAdd(x.nit,x.nom,'x'))n++;saveTer();renderTer();$('#termsg').textContent=n?`Se agregaron ${n} terceros de las facturas XML y del listado DIAN.`:'No hay terceros nuevos en las facturas cargadas.'}
/* algunos programas (Siigo) exportan el Excel con el rango de la hoja mal declarado: se recalcula con las celdas reales */
function hoja(ws){let mr=0,mc=0;for(const k in ws){if(k[0]==='!')continue;const a=XLSX.utils.decode_cell(k);if(a.r>mr)mr=a.r;if(a.c>mc)mc=a.c}ws['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:mr,c:mc}});return ws}
const hcol=(H,...ks)=>H.findIndex(h=>ks.some(k=>h===k||h.startsWith(k)));
async function terExcel(f){const m=$('#termsg');if(!(await needX())){m.textContent='No cargó el lector de Excel. Revise la conexión.';return}
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});let add=0,upd=0,vistos=0;
    for(const sn of wb.SheetNames){const R=XLSX.utils.sheet_to_json(hoja(wb.Sheets[sn]),{header:1,raw:false});let h=-1,H=[];
      for(let i=0;i<Math.min(R.length,40);i++){const r=Array.from(R[i]||[],v=>norm(v));if(hcol(r,'identificacion','nit','documento','cedula')>=0&&hcol(r,'nombre tercero','nombre','razon social')>=0){h=i;H=r;break}}
      if(h<0)continue;const ci=hcol(H,'identificacion','nit','documento','cedula'),cn=hcol(H,'nombre tercero','razon social','nombre'),cm=hcol(H,'correo','email','e-mail'),ct=hcol(H,'telefono','celular'),cd=hcol(H,'direccion'),cc=hcol(H,'ciudad','municipio');
      for(const r of R.slice(h+1)){const id=idN(r[ci]);if(!id||id.length<5)continue;vistos++;const ex={mail:cm>=0?String(r[cm]??'').trim():'',tel:ct>=0?String(r[ct]??'').trim():'',dir:cd>=0?String(r[cd]??'').trim():'',ciu:cc>=0?String(r[cc]??'').trim():''};
        if(terAdd(id,r[cn],'e',ex))add++;else upd++}}
    if(!vistos){m.textContent='No encontré una fila de encabezados con "Identificación" (o NIT) y "Nombre". Revise el archivo.';return}
    saveTer();renderTer();m.textContent=`${add} terceros nuevos. ${upd} filas eran de terceros que ya existían: solo se completaron los datos vacíos.`}
  catch(e){m.textContent='No se pudo leer el archivo. Use un Excel o CSV con columnas Identificación y Nombre.'}}
document.addEventListener('input',e=>{if(e.target.id==='terq'){TF.q=e.target.value;TF.pag=0;renderTer()}});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest)return;
  if(t.id==='terfile'&&t.files[0]){terExcel(t.files[0]);t.value='';return}
  if(t.id==='salfile'&&t.files[0]){salLeer(t.files[0]);t.value='';return}
  if(t.dataset.ter!==undefined){const T=TER[t.dataset.ter];if(!T)return;const v=t.value.trim();if(t.dataset.f==='nom'&&!v)return;if(v)T[t.dataset.f]=t.dataset.f==='nom'?v.toUpperCase():v;else delete T[t.dataset.f];saveTer();return}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='teradd'){const id=idN($('#ternid').value),nom=$('#ternnom').value.trim(),m=$('#termsg');if(!id||id.length<5){m.textContent='Escriba la identificación (solo números, sin dígito de verificación).';return}if(!nom){m.textContent='Escriba el nombre.';return}
    if(TER[id]){m.textContent=`Ya existe: ${TER[id].nom}.`;TF.q=id;$('#terq').value=id;renderTer();return}terAdd(id,nom.toUpperCase(),'m');$('#ternid').value='';$('#ternnom').value='';saveTer();TF.q='';$('#terq').value='';renderTer();m.textContent='Tercero agregado.';return}
  if(b.id==='terxml'){terDeXml();return}
  if(b.dataset.tered!==undefined){TF.ed=b.dataset.tered||null;renderTer();return}
  if(b.dataset.terdel!==undefined){const id=b.dataset.terdel;if(await ask(`¿Quitar a ${TER[id]?TER[id].nom:id} de los terceros?`)){delete TER[id];TF.ed=null;saveTer();renderTer()}return}
  if(b.dataset.terpg){TF.pag=Math.max(0,TF.pag+ +b.dataset.terpg);renderTer();return}
  if(b.id==='salok'){salGuardar();return}
  if(b.id==='salno'){SALP=null;renderSal();return}
  if(b.id==='saldel'){if(await ask(`¿Quitar los saldos iniciales de ${S.anio}? Las cuentas y terceros creados se conservan.`)){SAL=null;await salSave();renderSal()}return}});

/* ---------- saldos iniciales ---------- */
let SAL=null,SALN='',SALP=null;const SALF={q:''};
const SLD=(n,a)=>'empresas/'+n+'/saldos/'+a,SLS=(n,a)=>'rst-sal-'+n+'-'+a;
async function loadSal(n,a){SALN=n+'|'+a;SAL=lsGet(SLS(n,a))||null;if(db){try{const d=await dget(SLD(n,a));if(d&&d.json)SAL={rows:JSON.parse(d.json),src:d.src,corte:d.corte,at:d.at}}catch(e){}}}
async function salSave(){const n=S.cfg.nit,a=S.anio;if(SALN!==n+'|'+a)return;lsSet(SLS(n,a),SAL);if(!db)return;
  try{if(SAL)await db.doc(SLD(n,a)).set({json:JSON.stringify(SAL.rows),src:SAL.src,corte:SAL.corte,at:Date.now()});else await db.doc(SLD(n,a)).delete();st('Saldos iniciales guardados')}catch(e){st('No se pudieron guardar los saldos en línea; quedan en este navegador')}}
const rr2=v=>Math.round(v*100)/100;
async function salLeer(f){const m=$('#salmsg');m.textContent='Leyendo el archivo…';if(!(await needX())){m.textContent='No cargó el lector de Excel. Revise la conexión.';return}if(!BASEP)await loadBase();
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),R=XLSX.utils.sheet_to_json(hoja(wb.Sheets[wb.SheetNames[0]]),{header:1,raw:true});let h=-1,H=[];
    for(let i=0;i<Math.min(R.length,40);i++){const r=Array.from(R[i]||[],v=>norm(v));if(hcol(r,'codigo cuenta','cuenta','codigo')>=0&&hcol(r,'saldo inicial')>=0){h=i;H=r;break}}
    if(h<0){const P2=salLeerSaldos(R,f);if(P2&&P2.err){m.textContent=P2.err;return}if(P2){SALP=P2;renderSal();m.textContent='';return}
      m.textContent='No encontré la fila de encabezados con el código de la cuenta y el saldo ("Saldo inicial", "Saldo anterior", "Saldo final" o "Saldo", o columnas Débito y Crédito). Use el balance de prueba tal como sale del software contable.';return}
    const cc=hcol(H,'codigo cuenta','codigo','cuenta'),cn=hcol(H,'nombre cuenta'),ci=hcol(H,'identificacion','nit','documento'),ct=hcol(H,'nombre tercero','tercero'),cs=hcol(H,'saldo inicial'),cf=hcol(H,'saldo final'),cx=hcol(H,'transaccional','transactional');
    const top=R.slice(0,h).map(r=>(r||[]).filter(v=>v!==null&&v!==undefined&&v!=='').join(' ')).filter(Boolean);
    const nitF=(top.join(' ').replace(/(\d)\.(?=\d{3})/g,'$1').match(/\b(\d{6,10})-?\d?\b/)||[])[1]||'',per=top.find(t=>/\b(19|20)\d{2}\b/.test(t)&&/de\s|a\s/i.test(t))||'';
    const pd=salPeriodo(per),filasF=[];const filas=[],ctas=new Map(),num=v=>typeof v==='number'?v:+String(v??'').replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.')||0;
    const conTer=ci>=0&&R.slice(h+1).some(r=>r&&r[ci]);
    for(const r of R.slice(h+1)){if(!r)continue;const c0=String(r[cc]??'').trim();if(!/^\d+$/.test(c0))continue;const c=c0;
      const tr=cx>=0?norm(r[cx]):'';if(cx>=0&&!(tr==='si'||tr==='sí'||tr==='yes'))continue;if(cx<0&&conTer&&!r[ci])continue;
      if(!ctas.has(c))ctas.set(c,String(r[cn]??'').trim());const id=idN(ci>=0?r[ci]:''),nm=String(ct>=0?r[ct]??'':'').trim();
      if(cf>=0){const sf=rr2(num(r[cf]));if(sf)filasF.push([c,id,sf,nm])}const s=rr2(num(r[cs]));if(!s)continue;filas.push([c,id,s,nm])}
    /* Tarea 162: un solo corte en el título ("Saldos al 31 de octubre de 2026") dentro del año: la columna de saldo es el saldo a esa fecha */
    let pd1=pd;if(!pd1){const fx=[...norm(top.join(' ')).matchAll(/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+(?:de\s+|del\s+)?(\d{4})/g)].map(x=>`${x[3]}-${String(MESN[x[2]]).padStart(2,'0')}-${String(+x[1]).padStart(2,'0')}`);
      const fin=fx[fx.length-1];if(fin&&fin.slice(0,4)===String(S.anio)&&fin<`${S.anio}-12-31`&&!filasF.length){const d=new Date(fin+'T12:00:00');d.setDate(d.getDate()+1);const q=n=>String(n).padStart(2,'0');pd1={ini:`${S.anio}-01-01`,fin,sig:`${d.getFullYear()}-${q(d.getMonth()+1)}-${q(d.getDate())}`,uno:1};filasF.push(...filas)}}
    const parcial=!!(pd1&&(pd1.uno||pd1.ini.slice(5)!=='01-01'||pd1.fin<`${S.anio}-12-31`)&&filasF.length);
    const ini0=(()=>{try{const L=(FICHA&&FICHA.modoLog)||[];return(L.length?L[L.length-1].desde:'')||''}catch(e){return''}})(),modo0=!parcial?'ini':(pd1.uno||pd1.ini.slice(5)!=='01-01'||(pd1.sig&&ini0===pd1.sig.slice(0,7)))?'fin':'ini';
    if(!filas.length&&!parcial){m.textContent='El archivo no trae saldos iniciales distintos de cero en las cuentas de movimiento.';return}
    SALP={file:f.name,nitF,per,filas:modo0==='fin'?filasF:filas,filasI:filas,filasF,ctas,pd:pd1,parcial,modo:modo0,uno:!!(pd1&&pd1.uno)};renderSal();m.textContent=''}
  catch(e){m.textContent='No se pudo leer el archivo: '+(e&&e.message||e)}}
/* Tarea 156: balance de saldos sin columna "Saldo inicial" (ej. saldos al 31 de diciembre del año anterior, con columna Saldo o Débito/Crédito
   y una columna Nivel). Toma solo las cuentas de movimiento (nivel Auxiliar, o las que no tienen subcuentas en el archivo). Si es el cierre del año
   anterior y las cuentas de resultado (4 a 7) no se han cerrado, las cierra contra 360505 Utilidad del ejercicio (o 361005 Pérdida). */
function salLeerSaldos(R,f){let h=-1,H=[];for(let i=0;i<Math.min(R.length,40);i++){const r=Array.from(R[i]||[],v=>norm(v));const cc=hcol(r,'codigo cuenta','codigo','cuenta');
    if(cc>=0&&(hcol(r,'saldo anterior','saldo final','nuevo saldo','saldo')>=0||(hcol(r,'debito')>=0&&hcol(r,'credito')>=0))){h=i;H=r;break}}
  if(h<0)return null;
  const cc=hcol(H,'codigo cuenta','codigo','cuenta'),cn=H.findIndex((x,i)=>i!==cc&&(x.startsWith('nombre cuenta')||x==='cuenta'||x==='nombre'||x.startsWith('descripcion'))),
    ci=hcol(H,'identificacion','nit','documento'),ct=hcol(H,'nombre tercero','tercero'),cl=hcol(H,'nivel'),
    cs=H.findIndex(x=>x==='saldo final'||x==='nuevo saldo'||x==='saldo'||x==='saldo actual'),ca=hcol(H,'saldo anterior'),cd=H.findIndex(x=>x==='debito'||x==='debitos'),ck=H.findIndex(x=>x==='credito'||x==='creditos');
  const num=v=>typeof v==='number'?v:+String(v??'').replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.')||0;
  const top=R.slice(0,h).map(r=>(r||[]).filter(v=>v!==null&&v!==undefined&&v!=='').join(' ')).filter(Boolean),tt=top.join(' ');
  const nitF=(tt.replace(/(\d)\.(?=\d{3})/g,'$1').match(/\b(\d{6,10})-?\d?\b/)||[])[1]||'';
  const fx=[...norm(tt).matchAll(/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+(?:de\s+|del\s+)?(\d{4})/g)].map(x=>`${x[3]}-${String(MESN[x[2]]).padStart(2,'0')}-${String(+x[1]).padStart(2,'0')}`);
  const pd0=salPeriodo(top.find(t=>/\b(19|20)\d{2}\b/.test(t))||'');let fin=pd0?pd0.fin:(fx.length?fx[fx.length-1]:'');
  const usarAnt=ca>=0&&cs<0;
  const rows=[];for(const r of R.slice(h+1)){if(!r)continue;const c=String(r[cc]??'').trim();if(!/^\d+$/.test(c))continue;
    const sv=usarAnt?num(r[ca]):cs>=0?num(r[cs]):num(r[cd])-num(r[ck]);rows.push({c,n:String(cn>=0?r[cn]??'':'').trim(),niv:cl>=0?norm(r[cl]):'',id:idN(ci>=0?r[ci]:''),nom:String(ct>=0?r[ct]??'':'').trim(),s:rr2(sv)})}
  if(!rows.length)return{err:'Encontré los encabezados, pero ninguna fila con código de cuenta.'};
  const codes=new Set(rows.map(x=>x.c)),conNivel=rows.some(x=>/auxiliar|transaccional|movimiento/.test(x.niv));
  const hoja=x=>conNivel?/auxiliar|transaccional|movimiento/.test(x.niv):![...codes].some(o=>o!==x.c&&o.startsWith(x.c));
  const ctas=new Map();for(const x of rows)if(!ctas.has(x.c))ctas.set(x.c,x.n.replace(/\s+/g,' '));
  let filas=rows.filter(x=>hoja(x)&&x.s).map(x=>[x.c,x.id,x.s,x.nom]);
  if(!filas.length)return{err:'El archivo no trae saldos distintos de cero en las cuentas de movimiento.'};
  let per='',pd=null,parcial=false,cierre=null;const a=S.anio;
  if(usarAnt){per='Columna "Saldo anterior" como saldo al 1 de enero de '+a}
  else if(fin===`${a-1}-12-31`||!fin){per=fin?`Saldos al 31 de diciembre de ${a-1}: se toman como saldo de apertura al 1 de enero de ${a}`:''}
  else if(fin.slice(0,4)===String(a)&&fin<`${a}-12-31`){const d=new Date(fin+'T12:00:00');d.setDate(d.getDate()+1);const p=n=>String(n).padStart(2,'0');pd={ini:`${a}-01-01`,fin,sig:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};parcial=true;per=`Saldos al ${fLarga(fin)}`}
  else return{err:`El archivo tiene saldos al ${fLarga(fin)}, que no sirven como saldo inicial de ${a}. Para ${a} use el balance al 31 de diciembre de ${a-1}, o cambie el año del encabezado.`};
  if(!parcial){const res=filas.filter(x=>/^[4-7]/.test(x[0])),tot=rr2(res.reduce((t,x)=>t+x[2],0));
    if(res.length){filas=filas.filter(x=>!/^[4-7]/.test(x[0]));if(Math.abs(tot)>=1){const c=tot<0?'360505':'361005';filas.push([c,'',tot,'']);if(!ctas.has(c))ctas.set(c,tot<0?'Utilidad del ejercicio':'Pérdida del ejercicio')}cierre={n:res.length,tot}}}
  return{file:f.name,nitF,per,filas,filasI:filas,filasF:parcial?filas:[],ctas,pd,parcial,modo:parcial?'fin':'ini',cierre,sal2:1}}
/* cuentas del archivo que no están en el plan, en orden para poder crearlas (primero las de código más corto) */
function salFaltan(P){const out=[],usadas=new Set(P.filas.map(x=>x[0]));for(const c of usadas){let k=c;while(k.length>=4&&!findC(k)){if(!out.includes(k))out.push(k);k=padreC(k)}}return out.sort((a,b)=>a.length-b.length||a.localeCompare(b))}
function salResumen(rows){const cl={},tot={d:0,c:0},cu=new Map();for(const [c,id,s] of rows){const k=c[0];cl[k]=(cl[k]||0)+s;if(s>0)tot.d+=s;else tot.c-=s;const x=cu.get(c)||{c,s:0,n:0};x.s+=s;x.n++;cu.set(c,x)}return{cl,tot,cu:[...cu.values()].sort((a,b)=>a.c.localeCompare(b.c))}}
const CLN={1:'Activo',2:'Pasivo',3:'Patrimonio',4:'Ingresos',5:'Gastos',6:'Costos de ventas',7:'Costos de producción',8:'Cuentas de orden deudoras',9:'Cuentas de orden acreedoras'};
function renderSal(){if(VIEW!=='saldos'||!$('#v-saldos'))return;if(!BASEP){loadBase().then(a=>{if(a)renderSal()});return}
  const box=$('#salprev'),P=SALP;
  if(P){const R=salResumen(P.filas),dif=rr2(R.tot.d-R.tot.c),falt=salFaltan(P),ids=[...new Set(P.filas.map(x=>x[1]).filter(Boolean))],nuevos=ids.filter(i=>!TER[i]),sinT=P.filas.filter(x=>!x[1]).length;
    const nitOk=!P.nitF||P.nitF===String(S.cfg.nit);
    box.hidden=false;box.innerHTML=`<h3 style="margin-top:0">Revise antes de guardar: ${esc(P.file)}</h3>
      <ul>${P.nitF?`<li class="${nitOk?'':'dif'}">NIT del archivo: <b>${esc(P.nitF)}</b>${nitOk?' (coincide con la empresa abierta)':` · la empresa abierta es ${esc(S.cfg.razon)} (${esc(S.cfg.nit)}). Abra la empresa correcta antes de guardar.`}</li>`:''}
      ${P.parcial&&P.uno?`<li>Saldos al <b>${esc(fLarga(P.pd.fin))}</b>: se cargan como saldo de apertura desde el <b>${esc(fLarga(P.pd.sig))}</b>. La contabilidad en la app empieza en ${esc(MESL[+P.pd.sig.slice(5,7)])}.</li>`:P.parcial?`<li><b>${P.pd.ini.slice(5)==='01-01'?`El archivo va del 1 de enero al ${esc(fLarga(P.pd.fin))}`:'El archivo no empieza el 1 de enero'}</b> (${esc(P.per)}). Elija qué saldo cargar:<div style="margin:6px 0 2px"><label class="chkl"><input type="radio" name="salmodo" value="fin"${P.modo==='fin'?' checked':''}> <b>Saldo final al ${esc(fLarga(P.pd.fin))}</b> como saldo de apertura desde el ${esc(fLarga(P.pd.sig))} (${P.pd.ini.slice(5)==='01-01'?`si la app lleva la contabilidad desde ${esc(MESL[+P.pd.sig.slice(5,7)])}`:`recomendado: la app lleva la contabilidad desde ${esc(MESL[+P.pd.sig.slice(5,7)])}`})</label><br><label class="chkl"><input type="radio" name="salmodo" value="ini"${P.modo==='ini'?' checked':''}> Saldo inicial al ${esc(fLarga(P.pd.ini))} como saldo al 1 de enero (${P.pd.ini.slice(5)==='01-01'?'si la app lleva la contabilidad desde enero':'no recomendado: no corresponde al 1 de enero'})</label></div></li>`:P.per?`<li>Periodo del archivo: ${esc(P.per)}.${P.sal2?'':` Se toma la columna "Saldo inicial" como saldo al 1 de enero de ${S.anio}.`}</li>`:''}
      ${P.cierre?`<li>Las cuentas de resultado (clases 4 a 7, ${P.cierre.n} cuentas) no estaban cerradas: se cerraron contra <b>${P.cierre.tot<0?'360505 Utilidad del ejercicio':'361005 Pérdida del ejercicio'}</b> por ${fm(Math.abs(P.cierre.tot))}. Después de la asamblea, traslade ese valor a 3705 (utilidades acumuladas) con un comprobante.</li>`:''}
      <li>${P.filas.length.toLocaleString('es-CO')} saldos distintos de cero en ${R.cu.length} cuentas y ${ids.length.toLocaleString('es-CO')} terceros${sinT?` (${sinT} sin tercero)`:''}.</li>
      <li class="${Math.abs(dif)<1?'':'dif'}">Débitos ${fm(R.tot.d)} · Créditos ${fm(R.tot.c)} · ${Math.abs(dif)<1?'<b>Cuadra</b>':'<b>No cuadra</b>: diferencia '+fm(dif)+'. Revise el archivo; no se puede guardar descuadrado.'}</li>
      <li>${falt.length?`${falt.length} cuentas no están en el plan de cuentas de la empresa y se crearán con el nombre del archivo: ${falt.slice(0,12).map(esc).join(', ')}${falt.length>12?'…':''}`:'Todas las cuentas ya están en el plan de la empresa.'}</li>
      <li>${nuevos.length?`${nuevos.length.toLocaleString('es-CO')} terceros nuevos se agregarán a Terceros.`:'Todos los terceros ya existen.'}</li></ul>
      <div class="scroll" style="max-width:640px"><table><tr><th>Clase</th><th class="n">${P.parcial&&P.modo==='fin'?'Saldo de apertura':'Saldo inicial'}</th></tr>${Object.entries(R.cl).sort().map(([k,v])=>`<tr><td>${k} ${CLN[k]||''}</td><td class="n">${fm(v)}</td></tr>`).join('')}</table></div>
      ${SAL?`<p class="note dif">Ya hay saldos iniciales guardados para ${S.anio}: si guarda, se reemplazan.</p>`:''}
      <div class="row"><button class="pri" id="salok"${Math.abs(dif)<1&&nitOk?'':' disabled'}>Guardar saldos iniciales</button><button id="salno">Cancelar</button></div>`}
  else{box.hidden=true;box.innerHTML=''}
  const S0=SAL&&SAL.rows||[];$('#saldel').hidden=!S0.length;
  if(!S0.length){$('#salinfo').textContent=`No hay saldos iniciales cargados para ${S.anio}.`;$('#saltab').innerHTML='';return}
  const R=salResumen(S0),q=norm(SALF.q);const co=SAL.corte&&SAL.corte!==S.anio+'-01-01'?SAL.corte:'';$('#salinfo').innerHTML=(co?`<b>Saldos de apertura al ${esc(fLarga(co))}</b> (la contabilidad en la app empieza en ${esc(MESL[+co.slice(5,7)])}; los meses anteriores no deben tener comprobantes): `:`Saldos al 1 de enero de ${S.anio}: `)+` ${S0.length.toLocaleString('es-CO')} saldos en ${R.cu.length} cuentas · Débitos ${fm(R.tot.d)} · Créditos ${fm(R.tot.c)} · ${Math.abs(R.tot.d-R.tot.c)<1?'Cuadra':'<span class="dif">No cuadra</span>'}${SAL.src?` · Archivo: ${esc(SAL.src)}`:''}`;
  let h=`<tr><th>Cuenta</th><th>Nombre</th><th class="n">Terceros</th><th class="n">Saldo inicial</th></tr>`;
  for(const x of R.cu){const nm=(findC(x.c)||{}).n||'';if(q&&!x.c.startsWith(SALF.q.trim())&&!norm(nm).includes(q))continue;const op=SALF.op===x.c;
    h+=`<tr><td class="cas">${esc(x.c)}</td><td>${esc(nm)}</td><td class="n"><button class="sm" data-salop="${esc(x.c)}">${x.n} ${op?'▲':'▼'}</button></td><td class="n">${fm(x.s)}</td></tr>`;
    if(op)h+=S0.filter(r=>r[0]===x.c).sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])).slice(0,300).map(r=>`<tr style="background:var(--skybg)"><td></td><td>${esc(r[1])} · ${esc((TER[r[1]]||{}).nom||'')}</td><td></td><td class="n">${fm(r[2])}</td></tr>`).join('')}
  $('#saltab').innerHTML=h}
async function salGuardar(){const P=SALP,m=$('#salmsg');if(!P)return;const falt=salFaltan(P);let nc=0,nt=0;
  for(const c of falt){const n=P.ctas.get(c)||('CUENTA '+c);if(!validaC(c,n)){addC(c,n);nc++}}if(nc)savePlan();
  for(const [c,id,s,nom] of P.filas)if(id&&terAdd(id,nom,'s'))nt++;if(nt)saveTer();
  SAL={rows:P.filas.map(x=>[x[0],x[1],x[2]]),src:P.file,corte:P.parcial&&P.modo==='fin'?P.pd.sig:S.anio+'-01-01',at:Date.now()};SALP=null;await salSave();renderSal();
  m.textContent=`Saldos iniciales de ${S.anio} guardados.${nc?` Se crearon ${nc} cuentas en el plan.`:''}${nt?` Se agregaron ${nt.toLocaleString('es-CO')} terceros.`:''}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-salop]');if(!b)return;SALF.op=SALF.op===b.dataset.salop?null:b.dataset.salop;renderSal()});
document.addEventListener('input',e=>{if(e.target.id==='salq'){SALF.q=e.target.value;renderSal()}});

/* periodo del encabezado del balance (Siigo: "De Agosto 1 2026 a Octubre 31 2026"); sig = día siguiente al fin */
const MESN={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
function salPeriodo(t){const s=norm(t||''),re=/(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+(\d{1,2})(?:\s+de)?\s+(\d{4})/g,F=[];let x;
  while((x=re.exec(s)))F.push(`${x[3]}-${String(MESN[x[1]]).padStart(2,'0')}-${String(+x[2]).padStart(2,'0')}`);if(F.length<2)return null;
  const d=new Date(F[1]+'T12:00:00');d.setDate(d.getDate()+1);const p=n=>String(n).padStart(2,'0');return{ini:F[0],fin:F[1],sig:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`}}
const fLarga=f=>{const[a,m,d]=String(f).split('-');return `${+d} de ${MESL[+m]} de ${a}`};
document.addEventListener('change',e=>{const t=e.target;if(t.name!=='salmodo'||!SALP||!SALP.parcial)return;SALP.modo=t.value;SALP.filas=t.value==='fin'?SALP.filasF:SALP.filasI;renderSal()});

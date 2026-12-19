/* Contablemente App · Tarea 20: extractos bancarios. Tarea 21: conciliación bancaria.
   Base:
   empresas/{nit}/bancos/{año}-{mm} = {anio, mes, json: {cuentaBanco: {mov: [...], src: [archivos], saldoArch, saldoFin}}}
     mov = {id, f: fecha, d: descripción, r: referencia, v: valor (+ entra al banco, - sale), cta, ter, rg: 1 si la puso una regla, cx: 'idComprobante#línea' si se cruzó con el libro}
   empresas/{nit}/bancos/reglas = {json: {clave de la descripción: {cta, ter}}}
   Los movimientos codificados pasan al libro como RC (entradas) o CE (salidas), con k = 'BAN|cuenta|id' y src = 'banco'. */
const BDP=(n,a,m)=>'empresas/'+n+'/bancos/'+a+'-'+mm(m),BRP=n=>'empresas/'+n+'/bancos/reglas',BLS=(n,a,m)=>'rst-ban-'+n+'-'+a+'-'+mm(m);
let BANM={k:'',m:{}},BREG={n:'',r:{},ok:false},BIMP=null,BRT=null,CONC={cta:''};const BF={cta:'',est:'',q:'',pag:0,rec:true};
const banK=()=>S.cfg.nit+'|'+S.anio;
async function banLoad(m){const k=banK();if(BANM.k!==k)BANM={k,m:{}};if(BANM.m[m])return BANM.m[m];const[n,a]=k.split('|');let d=null;
  if(db){try{const x=await dget(BDP(n,a,m));if(x&&x.json)d=JSON.parse(x.json)}catch(e){}}else d=lsGet(BLS(n,a,m));
  if(BANM.k!==k)return{};if(!BANM.m[m])BANM.m[m]=d||{};return BANM.m[m]}
async function banSave(m){const[n,a]=BANM.k.split('|');const d=BANM.m[m]||{};if(!n)return false;
  if(!db){lsSet(BLS(n,a,m),d);return true}
  try{await db.doc(BDP(n,a,m)).set({anio:+a,mes:m,json:JSON.stringify(d),at:Date.now()});st('Extractos guardados · '+new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}));return true}
  catch(e){st('No se pudieron guardar los extractos en línea');return false}}
async function banReg(){const n=S.cfg.nit;if(BREG.n===n&&BREG.ok)return;BREG={n,r:{},ok:false};
  if(db){try{const x=await dget(BRP(n));if(x&&x.json)BREG.r=JSON.parse(x.json)}catch(e){}}else BREG.r=lsGet('rst-banreg-'+n)||{};BREG.ok=true}
function banRegSave(){const n=BREG.n;if(!n)return;lsSet('rst-banreg-'+n,BREG.r);clearTimeout(BRT);BRT=setTimeout(async()=>{if(db){try{await db.doc(BRP(n)).set({json:JSON.stringify(BREG.r),at:Date.now()})}catch(e){}}},1200)}
/* clave de una descripción para las reglas: sin números, tildes ni signos ("PAGO PSE 123 ACME" -> "pago pse acme") */
const banKey=d=>norm(d).replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim();
function banAplica(D){let n=0;for(const c in D)for(const x of D[c].mov||[]){if(x.cta||x.cx)continue;const r=BREG.r[banKey(x.d)];if(r&&r.cta){x.cta=r.cta;x.ter=r.ter||'';x.rg=1;n++}}return n}
/* cuentas de bancos: auxiliares de 1110 (bancos) y 1120 (cuentas de ahorro) del plan, más las que ya tengan extractos */
function banCtas(){const P=planAll().filter(x=>!x.ina&&/^11(10|20)/.test(x.c)&&x.c.length>=6),m=new Map();
  for(const x of P)if(!P.some(y=>y.c!==x.c&&y.c.startsWith(x.c)))m.set(x.c,x.n);
  for(const M of Object.values(BANM.m))for(const c in M)if(!m.has(c))m.set(c,(findC(c)||{}).n||'');return[...m].sort((a,b)=>a[0].localeCompare(b[0]))}
/* números y fechas como vienen de los bancos */
function banNum(v){if(typeof v==='number')return v;let s=String(v??'').trim();if(!s)return 0;const neg=/^\(.*\)$/.test(s)||s.includes('-');s=s.replace(/[^\d.,]/g,'');if(!s)return 0;
  const lc=s.lastIndexOf(','),lp=s.lastIndexOf('.');let dec='';
  if(lc>=0&&lp>=0)dec=lc>lp?',':'.';else if(lc>=0)dec=s.split(',').length===2&&s.length-lc-1!==3?',':'';else if(lp>=0)dec=s.split('.').length===2&&s.length-lp-1!==3?'.':'';
  if(dec){const i=s.lastIndexOf(dec);s=s.slice(0,i).replace(/[.,]/g,'')+'.'+s.slice(i+1)}else s=s.replace(/[.,]/g,'');const n=+s||0;return neg?-n:n}
const MABR={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12,jan:1,apr:4,aug:8,dec:12};
const banChk=(y,m,d)=>y>1990&&y<2100&&m>=1&&m<=12&&d>=1&&d<=31?y+'-'+mm(m)+'-'+String(d).padStart(2,'0'):null;
function banFecha(v,y0){if(v instanceof Date&&!isNaN(v))return banChk(v.getFullYear(),v.getMonth()+1,v.getDate());
  if(typeof v==='number'){if(v>19000000&&v<21000000){const s=String(Math.round(v));return banChk(+s.slice(0,4),+s.slice(4,6),+s.slice(6,8))}
    if(v>20000&&v<80000&&window.XLSX){const p=XLSX.SSF.parse_date_code(v);return p?banChk(p.y,p.m,p.d):null}return null}
  const s=String(v??'').trim().toLowerCase();let m;
  if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return banChk(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/))return banChk(+m[3]<100?2000+ +m[3]:+m[3],+m[2],+m[1]);
  if(m=s.match(/^(\d{4})(\d{2})(\d{2})$/))return banChk(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(\d{1,2})[-\/ ]([a-z]{3})[a-z]*\.?(?:[-\/ ](\d{2,4}))?/)){const mo=MABR[m[2]];if(mo)return banChk(m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):y0,mo,+m[1])}
  if(m=s.match(/^(\d{1,2})[-\/](\d{1,2})$/))return banChk(y0,+m[2],+m[1]);return null}
function banHash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)}
/* ---------- importar ---------- */
async function banLeer(f){const msg=$('#bnmsg');msg.textContent='Leyendo el archivo…';if(!(await needX())){msg.textContent='No cargó el lector de Excel. Revise la conexión.';return}if(!BASEP)await loadBase();
  try{let wb;if(/\.(csv|txt)$/i.test(f.name)){const buf=new Uint8Array(await f.arrayBuffer());let tx=new TextDecoder('utf-8').decode(buf);if(tx.includes('\uFFFD'))tx=new TextDecoder('windows-1252').decode(buf);
      const L=tx.split(/\r?\n/).slice(0,15).join('\n'),cuenta=ch=>(L.match(new RegExp('\\'+ch,'g'))||[]).length,fs=[';',',','\t','|'].sort((a,b)=>cuenta(b)-cuenta(a))[0];
      wb=XLSX.read(tx,{type:'string',FS:fs,raw:true})}
    else wb=XLSX.read(await f.arrayBuffer(),{type:'array'});
    const R=XLSX.utils.sheet_to_json(hoja(wb.Sheets[wb.SheetNames[0]]),{header:1,raw:true,defval:''}).filter(r=>r&&r.some(v=>v!==''&&v!==null&&v!==undefined));
    let h=-1;for(let i=0;i<Math.min(R.length,30);i++){const r=R[i].map(norm);if(r.some(x=>x.includes('fecha'))&&r.some(x=>/descrip|concepto|detalle|transacc|movimiento/.test(x))){h=i;break}}
    const nc=Math.max(1,...R.slice(0,80).map(r=>r.length)),H=[...Array(nc)].map((_,i)=>h>=0&&String(R[h][i]??'').trim()?String(R[h][i]).trim():'Columna '+(i+1));
    const N=H.map(norm),g=re=>N.findIndex(x=>re.test(x));
    const map={f:g(/fecha/),d:g(/descrip|concepto|detalle|transacc|movimiento/),r:g(/referencia|documento|comprobante|^doc|numero/),v:g(/^valor|monto|importe/),e:g(/credito|abono|consign|deposito|entrada|ingreso/),s:g(/debito|cargo|retiro|salida|egreso/),sa:g(/saldo/)};
    if(map.e>=0&&map.s>=0)map.v=-1;else{map.e=-1;map.s=-1}
    if(h<0){/* sin encabezado: adivina la fecha y el valor por el contenido */const D=R.slice(0,40);
      const sc=fn=>[...Array(nc)].map((_,i)=>D.filter(r=>fn(r[i])).length);const fd=sc(v=>banFecha(v,S.anio)),fv=sc(v=>v!==''&&typeof v==='number'||/^-?[\d.,$ ]+$/.test(String(v).trim())&&/\d/.test(String(v)));
      map.f=fd.indexOf(Math.max(...fd));const tx=sc(v=>typeof v==='string'&&/[a-z]{3}/i.test(v));map.d=tx.indexOf(Math.max(...tx));
      let bv=-1,bn=0;fv.forEach((n,i)=>{if(i!==map.f&&n>bn){bn=n;bv=i}});map.v=bv}
    const cs=banCtas();BIMP={file:f.name,R:R.slice(h+1),H,map,cta:BF.cta||(cs[0]||[''])[0],inv:false};msg.textContent=''}
  catch(e){msg.textContent='No se pudo leer el archivo: '+(e&&e.message||e);return}
  renderBanco()}
/* movimientos que salen del archivo con la asignación de columnas actual */
function banFilas(){const B=BIMP,M=B.map,y=S.anio,out=[],cnt={};let fuera=0,sinf=0;
  for(const r of B.R){const f=M.f>=0?banFecha(r[M.f],y):null;if(!f){sinf++;continue}
    let v=M.v>=0?banNum(r[M.v]):banNum(r[M.e])-Math.abs(banNum(r[M.s]));if(M.v<0&&M.e>=0&&banNum(r[M.e])<0)v=-Math.abs(banNum(r[M.e]));if(B.inv)v=-v;v=rr2(v);if(!v)continue;
    if(+f.slice(0,4)!==y||+f.slice(5,7)!==MESV){fuera++;continue}
    const d=String(M.d>=0?r[M.d]??'':'').replace(/\s+/g,' ').trim(),rf=String(M.r>=0?r[M.r]??'':'').trim(),base=f+'|'+v+'|'+banKey(d)+'|'+rf;cnt[base]=(cnt[base]||0)+1;
    out.push({id:banHash(base+'|'+cnt[base]),f,d,r:rf,v,sa:M.sa>=0&&r[M.sa]!==''?banNum(r[M.sa]):null})}
  return{out,fuera,sinf}}
async function banGuardarImp(){const B=BIMP,msg=$('#bnmsg');if(!B)return;const c=B.cta;if(!c||!findC(c)){msg.textContent='Elija la cuenta contable del banco.';return}
  const{out}=banFilas();if(!out.length){msg.textContent='El archivo no trae movimientos de este mes con la asignación de columnas elegida.';return}
  const D=await banLoad(MESV);const E=D[c]||(D[c]={mov:[],src:[]}),ids=new Set(E.mov.map(x=>x.id));let nn=0;
  for(const x of out)if(!ids.has(x.id)){E.mov.push({id:x.id,f:x.f,d:x.d,r:x.r,v:x.v,cta:'',ter:''});nn++}
  E.mov.sort((p,q)=>p.f.localeCompare(q.f));E.src=[...new Set([...(E.src||[]),B.file])];
  const conS=out.filter(x=>x.sa!==null);if(B.pdf&&B.pdf.saldo!==null&&B.pdf.saldo!==undefined&&isFinite(B.pdf.saldo)&&(B.R||[]).every(r=>!/^\d{4}-\d{2}/.test(String(r[0]))||String(r[0]).slice(0,7)<=S.anio+'-'+mm(MESV)))E.saldoArch=rr2(B.pdf.saldo);else if(conS.length){const asc=out[0].f<=out[out.length-1].f,mx=out.reduce((a,x)=>x.f>a?x.f:a,'');const L=conS.filter(x=>x.f===mx);const u=(asc?L[L.length-1]:L[0])||conS[asc?conS.length-1:0];E.saldoArch=u.sa}
  await banReg();const nr=banAplica(D);BF.cta=c;BIMP=null;const ok=await banSave(MESV);
  msg.textContent=ok?(!nn&&E.saldoArch!==undefined?`No había movimientos nuevos. Saldo del extracto: ${fm(E.saldoArch)}.`:`Se ${nn===1?'agregó 1 movimiento':'agregaron '+nn+' movimientos'}${out.length-nn?` (${out.length-nn} ya estaban y no se repitieron)`:''}.${nr?` Las reglas guardadas codificaron ${nr}.`:''}`):'No se pudo guardar en línea. Intente de nuevo.';renderBanco()}
/* ---------- pasar al libro ---------- */
const banLin=(c,x)=>{const v=rr2(Math.abs(x.v)),t=idN(x.ter||''),dt=x.d.slice(0,120);
  /* Tarea 135: un movimiento puede repartirse en varias cuentas (pago de planilla o de nómina): x.split = [[cuenta, tercero, valor, detalle], ...] */
  if(x.split&&x.split.length){const S2=x.split.map(([cc,tt,vv,dd])=>[cc,idN(tt||''),rr2(vv),dd||dt]),sm=rr2(S2.reduce((q,l)=>q+l[2],0));if(Math.abs(sm-v)<0.01)return x.v>0?[[c,t,v,0,dt],...S2.map(l=>[l[0],l[1],0,l[2],l[3]])]:[...S2.map(l=>[l[0],l[1],l[2],0,l[3]]),[c,t,0,v,dt]]}
  return x.v>0?[[c,t,v,0,dt],[x.cta,t,0,v,dt]]:[[x.cta,t,v,0,dt],[c,t,0,v,dt]]};
async function banLib(){const msg=$('#bnmsg'),[n,a]=banK().split('|');
  if(LIB.k!==ldK()||!LIB.ok)await loadLibro(n,+a,MESV);if(!LIB.ok){msg.textContent='No cargó el libro del mes; intente de nuevo.';return}
  const D=await banLoad(MESV),ya=new Map(LIB.comps.filter(x=>x.k).map(x=>[x.k,x])),nv={RC:[],CE:[]};let act=0,igual=0,sin=0,mal=0;
  for(const c in D)for(const x of D[c].mov||[]){if(x.cx)continue;if(!x.cta){sin++;continue}if(!findC(x.cta)||x.cta===c){mal++;continue}
    const L=banLin(c,x),k='BAN|'+c+'|'+x.id,o=ya.get(k);
    if(o){if(o.anu){igual++;continue}if(JSON.stringify(o.l)!==JSON.stringify(L)||o.ter!==idN(x.ter||'')){o.l=L;o.ter=idN(x.ter||'');o.ed=(o.ed||[]).concat({at:Date.now(),por:ME.id||'',banco:1});act++}else igual++;continue}
    nv[x.v>0?'RC':'CE'].push({c,x,L,k})}
  const tot=nv.RC.length+nv.CE.length;
  if(!tot&&!act){msg.textContent=`No hay movimientos nuevos para pasar al libro.${igual?` ${igual} ya ${igual===1?'estaba':'estaban'}.`:''}${sin?` ${sin} ${sin===1?'sigue':'siguen'} sin codificar.`:''}${mal?` ${mal} ${mal===1?'tiene':'tienen'} una cuenta que no está en el plan.`:''}`;return}
  const rg=[];try{for(const t of ['RC','CE']){const A=nv[t].sort((p,q)=>p.x.f.localeCompare(q.x.f));if(!A.length)continue;let n0=await nextNum(t,A.length);rg.push(A.length===1?`${t}-${n0}`:`${t}-${n0} a ${t}-${n0+A.length-1}`);
      for(const {c,x,L,k} of A){const nn=n0++;LIB.comps.push({id:t+'-'+nn+'-'+Date.now().toString(36),t,n:nn,f:x.f,ter:idN(x.ter||''),det:(x.d+(x.r?' · Ref. '+x.r:'')).slice(0,200)||'Movimiento bancario',l:L,k,src:'banco',por:ME.id||'',at:Date.now()})}}}
  catch(e){msg.textContent='No se pudo obtener la numeración. Revise la conexión.';return}
  const ok=await saveLibro();
  msg.textContent=ok?`Listo:${tot?` ${tot} ${tot===1?'movimiento pasó':'movimientos pasaron'} al libro (${rg.join(', ')})${act?' y':''}`:''}${act?` ${act} se ${act===1?'actualizó':'actualizaron'} porque cambió su codificación`:''}.${sin?` ${sin} ${sin===1?'sigue':'siguen'} sin codificar.`:''}${mal?` ${mal} ${mal===1?'tiene':'tienen'} una cuenta que no está en el plan.`:''}`:'No se pudo guardar el libro en línea. Vuelva a intentar: no se duplicará nada.';
  if(!ok)await loadLibro(n,+a,MESV);renderBanco()}
/* ---------- vista de extractos ---------- */
function banEstado(c,x){if(x.cx)return['Cruzado con el libro','cx'];const o=LIB.ok&&LIB.k===ldK()?LIB.comps.find(y=>y.k==='BAN|'+c+'|'+x.id):null;
  if(o)return[o.anu?`${o.t}-${o.n} anulado`:`En libro ${o.t}-${o.n}`,'lib'];return x.cta?['Codificado','cod']:['Sin codificar','sin']}
function renderBanco(){if(VIEW!=='banco'||!$('#v-banco'))return;if(!BASEP){loadBase().then(x=>{if(x)renderBanco()});return}
  const k=banK();if(BANM.k!==k||!BANM.m[MESV]){$('#bninfo').textContent='Cargando…';Promise.all([banLoad(MESV),banReg()]).then(renderBanco);return}
  if(LIB.k!==ldK()){const[n,a]=k.split('|');loadLibro(n,+a,MESV).then(renderBanco);return}
  const D=BANM.m[MESV],cs=banCtas();$('#bnmes').textContent=MESL[MESV]+' de '+S.anio;
  /* importación */
  const box=$('#bnimp');
  if(BIMP){const B=BIMP,F=banFilas(),ex=new Set(((D[B.cta]||{}).mov||[]).map(x=>x.id)),nue=F.out.filter(x=>!ex.has(x.id)),te=nue.filter(x=>x.v>0).reduce((a,x)=>a+x.v,0),ts=nue.filter(x=>x.v<0).reduce((a,x)=>a-x.v,0);
    const smp=i=>{const r=B.R.find(r=>r[i]!==''&&r[i]!==undefined);return r?String(r[i]).slice(0,24):''};
    const sel=(k,t,opt)=>`<label>${t}<select data-bnmap="${k}">${opt?'<option value="-1">No aplica</option>':''}${B.H.map((h,i)=>`<option value="${i}"${B.map[k]===i?' selected':''}>${esc(h)}${smp(i)?' · '+esc(smp(i)):''}</option>`).join('')}</select></label>`;
    box.hidden=false;box.innerHTML=`<h3 style="margin-top:0">Revise antes de guardar: ${esc(B.file)}</h3>
      <div class="form" style="max-width:1100px"><label>Cuenta contable del banco<select id="bnimpcta">${cs.map(([c,nm])=>`<option value="${esc(c)}"${c===B.cta?' selected':''}>${esc(c)} · ${esc(nm)}</option>`).join('')}</select></label>
      ${sel('f','Columna de la fecha')}${sel('d','Columna de la descripción')}${sel('r','Columna de la referencia',1)}${sel('v','Valor en una sola columna (+ entra, - sale)',1)}${sel('e','O bien: columna de entradas (abonos)',1)}${sel('s','y columna de salidas (cargos)',1)}${sel('sa','Columna del saldo',1)}
      <label class="chkl"><input type="checkbox" id="bninv"${B.inv?' checked':''}> Invertir signos (si las entradas salen como salidas)</label></div>
      ${cs.length?'':'<p class="note dif">No hay cuentas de bancos en el plan (1110 o 1120 con auxiliar). Créelas en Configuración > Plan de cuentas.</p>'}
      <ul><li>${F.out.length.toLocaleString('es-CO')} movimientos de ${esc(MESL[MESV])}${F.fuera?` · ${F.fuera} de otros meses se ${F.fuera===1?'omite':'omiten'} (cambie el mes arriba para cargarlos)`:''}${F.sinf?` · ${F.sinf} filas sin fecha válida se omiten`:''}.</li>
      <li>${nue.length.toLocaleString('es-CO')} nuevos${F.out.length-nue.length?`, ${F.out.length-nue.length} ya estaban cargados`:''}: entradas ${fm(te)} · salidas ${fm(ts)}.</li></ul>
      <div class="scroll" style="max-height:260px"><table><tr><th>Fecha</th><th>Descripción</th><th>Referencia</th><th class="n">Entrada</th><th class="n">Salida</th></tr>${F.out.slice(0,8).map(x=>`<tr><td>${x.f}</td><td>${esc(x.d)}</td><td>${esc(x.r)}</td><td class="n">${x.v>0?fm(x.v):''}</td><td class="n">${x.v<0?fm(-x.v):''}</td></tr>`).join('')}</table></div>
      <div class="row"><button class="pri" id="bnok"${(nue.length||(B.pdf&&B.pdf.saldo!=null))&&B.cta?'':' disabled'}>${nue.length?`Guardar ${nue.length} movimientos`:'Actualizar el saldo del extracto'}</button><button id="bnno">Cancelar</button></div>`}
  else{box.hidden=true;box.innerHTML=''}
  /* movimientos */
  const conD=Object.keys(D).filter(c=>(D[c].mov||[]).length);if(!BF.cta||(!D[BF.cta]&&conD.length))BF.cta=conD[0]||BF.cta||(cs[0]||[''])[0];
  $('#bncta').innerHTML=cs.map(([c,nm])=>`<option value="${esc(c)}"${c===BF.cta?' selected':''}>${esc(c)} · ${esc(nm)}${D[c]&&D[c].mov&&D[c].mov.length?` (${D[c].mov.length})`:''}</option>`).join('');
  $('#bnrec').checked=BF.rec;
  const E=D[BF.cta]||{mov:[]},M=E.mov||[],q=norm(BF.q);let ce=0,cs2=0,cnt={sin:0,cod:0,lib:0,cx:0};
  const L=M.filter(x=>{const e=banEstado(BF.cta,x)[1];cnt[e]++;if(x.v>0)ce+=x.v;else cs2-=x.v;return(!BF.est||BF.est===e)&&(!q||norm(x.d+' '+x.r+' '+x.cta+' '+x.ter).includes(q))});
  $('#bninfo').innerHTML=M.length?`${M.length} movimientos · Entradas ${fm(ce)} · Salidas ${fm(cs2)} · Sin codificar: <b>${cnt.sin}</b> · Codificados sin pasar: ${cnt.cod} · En el libro: ${cnt.lib} · Cruzados: ${cnt.cx}${E.src&&E.src.length?` · Archivos: ${esc(E.src.join(', '))}`:''}`:`No hay extracto de esta cuenta en ${MESL[MESV]}.`;
  const P0=BF.pag*200,pg=L.slice(P0,P0+200);
  let h=L.length?`<tr><th>Fecha</th><th>Descripción</th><th>Ref.</th><th class="n">Entrada</th><th class="n">Salida</th><th>Contrapartida</th><th>Tercero</th><th>Estado</th></tr>`:'';
  for(const x of pg){const[et,ek]=banEstado(BF.cta,x),fij=ek==='lib'||ek==='cx',cn=x.cta?(findC(x.cta)||{}).n:'';
    h+=`<tr><td>${x.f}</td><td>${esc(x.d)}</td><td>${esc(x.r)}</td><td class="n">${x.v>0?fm(x.v):''}</td><td class="n">${x.v<0?fm(-x.v):''}</td>
    <td>${fij?esc(x.cta):`<input class="v" style="text-align:left;min-width:110px" data-pl="1" data-bnc="${esc(x.id)}" data-f="cta" value="${esc(x.cta)}" placeholder="Cuenta" autocomplete="off">`}<small${x.cta&&!cn?' class="dif"':''}>${x.cta?(cn?esc(cn):'No está en el plan'):''}${x.rg?' · por regla':''}</small></td>
    <td>${fij?esc(x.ter):`<input class="v" style="min-width:100px" data-bnc="${esc(x.id)}" data-f="ter" value="${esc(x.ter)}" inputmode="numeric">`}<small>${esc(terNom(idN(x.ter)))}</small></td>
    <td${ek==='sin'?' class="dif"':''}>${esc(et)}</td></tr>`}
  if(L.length>200)h+=`<tr><td colspan="8"><button class="sm" data-bnpg="-1"${BF.pag?'':' disabled'}>Anteriores</button> ${P0+1} a ${Math.min(P0+200,L.length)} de ${L.length} <button class="sm" data-bnpg="1"${P0+200<L.length?'':' disabled'}>Siguientes</button></td></tr>`;
  $('#bntab').innerHTML=h;$('#bndel').hidden=!M.some(x=>banEstado(BF.cta,x)[1]!=='lib'&&!x.cx)}
async function banDel(){const D=await banLoad(MESV),E=D[BF.cta];if(!E)return;const q=E.mov.filter(x=>{const e=banEstado(BF.cta,x)[1];return e!=='lib'&&e!=='cx'});if(!q.length)return;
  if(!(await ask(`¿Quitar ${q.length} movimientos de ${BF.cta} en ${MESL[MESV]} que no están en el libro ni cruzados? Los que ya pasaron al libro se conservan.`)))return;
  const ids=new Set(q.map(x=>x.id));E.mov=E.mov.filter(x=>!ids.has(x.id));if(!E.mov.length){delete E.saldoArch;E.src=[]}await banSave(MESV);$('#bnmsg').textContent=`Se quitaron ${q.length} movimientos.`;renderBanco()}
document.addEventListener('change',async e=>{const t=e.target;if(!t.closest)return;
  if(t.id==='bnfile'&&t.files[0]){banLeer(t.files[0]);t.value='';return}
  if(t.dataset.bnmap&&BIMP){BIMP.map[t.dataset.bnmap]=+t.value;if((t.dataset.bnmap==='e'||t.dataset.bnmap==='s')&&+t.value>=0)BIMP.map.v=-1;if(t.dataset.bnmap==='v'&&+t.value>=0){BIMP.map.e=-1;BIMP.map.s=-1}renderBanco();return}
  if(t.id==='bnimpcta'&&BIMP){BIMP.cta=t.value;renderBanco();return}
  if(t.id==='bninv'&&BIMP){BIMP.inv=t.checked;renderBanco();return}
  if(t.id==='bncta'){BF.cta=t.value;BF.pag=0;renderBanco();return}
  if(t.id==='bnest'){BF.est=t.value;BF.pag=0;renderBanco();return}
  if(t.id==='bnrec'){BF.rec=t.checked;return}
  if(t.dataset.bnc){const D=BANM.m[MESV]||{},E=D[BF.cta];if(!E)return;const x=E.mov.find(y=>y.id===t.dataset.bnc);if(!x)return;
    const v=t.dataset.f==='ter'?idN(t.value):t.value.trim();x[t.dataset.f]=v;delete x.rg;if(x.split){delete x.split;delete x.auto;delete x.autoT}let n=0;
    if(BF.rec&&x.cta){const key=banKey(x.d);if(key){BREG.r[key]={cta:x.cta,ter:x.ter||''};banRegSave();
      for(const c in D)for(const y of D[c].mov||[])if(y!==x&&!y.cx&&banKey(y.d)===key&&(!y.cta||y.rg)&&banEstado(c,y)[1]!=='lib'){y.cta=x.cta;y.ter=x.ter||'';y.rg=1;n++}}}
    await banSave(MESV);$('#bnmsg').textContent=n?`Regla guardada: se aplicó la misma contrapartida a ${n} ${n===1?'movimiento':'movimientos'} con descripción parecida.`:'';
    const a=document.activeElement,s2=a&&a.dataset&&a.dataset.bnc?`[data-bnc="${a.dataset.bnc}"][data-f="${a.dataset.f}"]`:null;renderBanco();if(s2){const z=$('#bntab').querySelector(s2);if(z)z.focus()}}});
document.addEventListener('input',e=>{if(e.target.id==='bnq'){BF.q=e.target.value;BF.pag=0;renderBanco()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='bnok'){banGuardarImp();return}if(b.id==='bnno'){BIMP=null;renderBanco();return}
  if(b.id==='bnlib'){banLib();return}if(b.id==='bndel'){banDel();return}
  if(b.dataset.bnpg){BF.pag=Math.max(0,BF.pag+ +b.dataset.bnpg);renderBanco();return}
  if(b.dataset.cocx){concCruzar(b.dataset.cocx);return}if(b.dataset.coun){concDeshacer(b.dataset.coun);return}});
/* ---------- conciliación bancaria (tarea 21) ---------- */
async function ldComps(n,a,m){if(LIB.k===n+'|'+a+'|'+m&&LIB.ok)return LIB.comps;let d=null;
  if(db){try{d=await dget(LDP(n,a,m))}catch(e){}}else d=lsGet(LLS(n,a,m));try{return d&&d.comps?JSON.parse(d.comps):[]}catch(e){return[]}}
let CONCD=null;
async function concCalc(){const[n,a]=banK().split('|'),M=MESV,c=CONC.cta,ms=[...Array(M)].map((_,i)=>i+1);
  await Promise.all(ms.map(m=>banLoad(m)));const CP={};await Promise.all(ms.map(async m=>{CP[m]=await ldComps(n,+a,m)}));
  const cx=new Set(),A=[],B=[],keys=new Set();for(const m of ms)for(const o of CP[m])if(o.k&&!o.anu)keys.add(o.k);
  for(const m of ms){const E=(BANM.m[m]||{})[c];if(!E)continue;for(const x of E.mov||[]){if(x.cx){cx.add(x.cx);continue}if(!keys.has('BAN|'+c+'|'+x.id))A.push({m,x})}}
  let lib=0;for(const r of (SAL&&SAL.rows)||[])if(r[0]===c)lib+=r[2];
  for(const m of ms)for(const o of CP[m]){if(o.anu)continue;o.l.forEach((l,i)=>{if(l[0]!==c)return;const v=rr2((+l[2]||0)-(+l[3]||0));lib+=v;if(o.src==='banco')return;const id=o.id+'#'+i;if(!cx.has(id))B.push({m,o,i,v})})}
  const E=(BANM.m[M]||{})[c]||{},ext=E.saldoFin!==undefined&&E.saldoFin!==null?E.saldoFin:(E.saldoArch!==undefined?E.saldoArch:null);
  const sA=rr2(A.reduce((s,y)=>s+y.x.v,0)),sB=rr2(B.reduce((s,y)=>s+y.v,0)),conc=rr2(lib+sA-sB);
  const cruz=[];for(const m of ms){const E2=(BANM.m[m]||{})[c];if(E2)for(const x of E2.mov||[])if(x.cx&&m===M)cruz.push({m,x})}
  return{lib:rr2(lib),A,B,sA,sB,conc,ext,dif:ext===null?null:rr2(ext-conc),cruz,CP,arch:E.saldoArch}}
async function renderConc(){if(VIEW!=='conc'||!$('#v-conc'))return;if(!BASEP){loadBase().then(x=>{if(x)renderConc()});return}
  $('#comes').textContent=MESL[MESV]+' de '+S.anio;$('#coinfo').textContent='Calculando…';
  await banLoad(MESV);const cs=banCtas(),con=cs.filter(([c])=>Object.values(BANM.m).some(M=>M[c]&&(M[c].mov||[]).length));if(!CONC.cta||!cs.some(([c])=>c===CONC.cta))CONC.cta=(con[0]||cs[0]||[''])[0];
  $('#cocta').innerHTML=cs.map(([c,nm])=>`<option value="${esc(c)}"${c===CONC.cta?' selected':''}>${esc(c)} · ${esc(nm)}</option>`).join('');
  if(!CONC.cta){$('#coinfo').textContent='No hay cuentas de bancos en el plan de cuentas.';$('#cores').innerHTML='';$('#coa').innerHTML='';$('#cob').innerHTML='';return}
  const k=banK()+'|'+MESV+'|'+CONC.cta,R=await concCalc();if(k!==banK()+'|'+MESV+'|'+CONC.cta||VIEW!=='conc')return;CONCD=R;
  const E=(BANM.m[MESV]||{})[CONC.cta]||{};$('#cosal').value=E.saldoFin!==undefined&&E.saldoFin!==null?String(E.saldoFin).replace('.',','):(R.arch!==undefined?String(R.arch).replace('.',','):'');
  $('#coinfo').innerHTML=R.ext===null?'Escriba el saldo final que trae el extracto del banco para este mes.':(R.arch!==undefined&&(E.saldoFin===undefined||E.saldoFin===null)?'El saldo del extracto se tomó del archivo cargado. Corríjalo si no coincide con el extracto impreso.':'');
  const row=(t,v,b,cl)=>`<tr${cl?` class="${cl}"`:''}><td>${b?'<b>'+t+'</b>':t}</td><td class="n">${b?'<b>'+fm(v)+'</b>':fm(v)}</td></tr>`;
  $('#cores').innerHTML=row(`Saldo en libros al cierre de ${MESL[MESV]}`,R.lib)+row(`(+) Movimientos del banco que no están en libros (${R.A.length})`,R.sA)+row(`(−) Movimientos de libros que no aparecen en el banco (${R.B.length})`,R.sB)+row('Saldo conciliado',R.conc,1)
    +(R.ext===null?'':row('Saldo según extracto',R.ext,1)+`<tr><td><b>Diferencia</b></td><td class="n${Math.abs(R.dif)<1?'':' dif'}"><b>${Math.abs(R.dif)<1?'Conciliado':fm(R.dif)}</b></td></tr>`);
  const sug=y=>R.B.filter(z=>Math.abs(z.v-y.x.v)<0.01).slice(0,3);
  $('#coa').innerHTML=R.A.length?`<tr><th>Mes</th><th>Fecha</th><th>Descripción</th><th class="n">Valor</th><th>Qué hacer</th></tr>`+R.A.map(y=>{const S2=sug(y);return`<tr><td>${esc(MES[y.m])}</td><td>${y.x.f}</td><td>${esc(y.x.d)}</td><td class="n">${fm(y.x.v)}</td><td>${S2.length?S2.map(z=>`<button class="sm" data-cocx="${y.m}|${esc(y.x.id)}|${esc(z.o.id)}#${z.i}">Cruzar con ${esc(z.o.t)}-${z.o.n} (${esc(z.o.f)})</button>`).join(' '):(y.x.cta?'Pasarlo al libro en Extractos bancarios':'Codificarlo en Extractos bancarios')}</td></tr>`}).join(''):'<tr><td class="legend">Ninguno.</td></tr>';
  $('#cob').innerHTML=R.B.length?`<tr><th>Comprobante</th><th>Fecha</th><th>Detalle</th><th class="n">Valor</th></tr>`+R.B.map(z=>`<tr><td class="cas">${esc(z.o.t)}-${z.o.n}</td><td>${esc(z.o.f)}</td><td>${esc(z.o.det)}${z.o.l[z.i][4]?' · '+esc(z.o.l[z.i][4]):''}</td><td class="n">${fm(z.v)}</td></tr>`).join(''):'<tr><td class="legend">Ninguno.</td></tr>';
  $('#cocz').innerHTML=R.cruz.length?`<tr><th>Fecha</th><th>Movimiento del banco</th><th class="n">Valor</th><th>Cruzado con</th><th></th></tr>`+R.cruz.map(y=>{const[id,i]=y.x.cx.split('#');let o=null;for(const m in R.CP){o=R.CP[m].find(z=>z.id===id);if(o)break}
    return`<tr><td>${y.x.f}</td><td>${esc(y.x.d)}</td><td class="n">${fm(y.x.v)}</td><td>${o?`${esc(o.t)}-${o.n} (${esc(o.f)})`:'Comprobante no encontrado'}</td><td><button class="sm" data-coun="${y.m}|${esc(y.x.id)}">Deshacer</button></td></tr>`}).join(''):'<tr><td class="legend">No hay cruces en este mes.</td></tr>'}
async function concCruzar(v){const[m,id,cx]=v.split('|');const E=((await banLoad(+m))||{})[CONC.cta];const x=E&&E.mov.find(y=>y.id===id);if(!x)return;x.cx=cx;
  if(await banSave(+m))$('#comsg').textContent='Partidas emparejadas.';else{delete x.cx;$('#comsg').textContent='No se pudo guardar el cruce.'}renderConc()}
async function concDeshacer(v){const[m,id]=v.split('|');const E=((await banLoad(+m))||{})[CONC.cta];const x=E&&E.mov.find(y=>y.id===id);if(!x)return;const o=x.cx;delete x.cx;
  if(await banSave(+m))$('#comsg').textContent='Emparejamiento deshecho.';else{x.cx=o;$('#comsg').textContent='No se pudo deshacer.'}renderConc()}
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='cocta'){CONC.cta=t.value;renderConc();return}
  if(t.id==='cosal'){const D=await banLoad(MESV),E=D[CONC.cta]||(D[CONC.cta]={mov:[],src:[]}),v=t.value.trim();if(v==='')delete E.saldoFin;else E.saldoFin=rr2(banNum(v));await banSave(MESV);renderConc()}});

/* Tarea 116: cargar extractos desde Conciliación bancaria. Se usa el mismo lector de Extractos (columnas, reglas, sin duplicar) y al guardar se ofrece volver. */
let BVOLVER=0;
document.addEventListener('change',async e=>{const t=e.target;if(!t||t.id!=='cofile'||!t.files[0])return;const f=t.files[0];t.value='';
  if(CONC.cta)BF.cta=CONC.cta;BVOLVER=1;location.hash=lnk('banco');
  for(let i=0;i<40&&VIEW!=='banco';i++)await new Promise(r=>setTimeout(r,50));banLeer(f)});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('#coverext');if(!a)return;e.preventDefault();if(CONC.cta)BF.cta=CONC.cta;BVOLVER=1;location.hash=lnk('banco')});
setTimeout(()=>{const o=window.banGuardarImp;if(typeof o==='function')window.banGuardarImp=async function(...a){const r=await o.apply(this,a);
  const m=$('#bnmsg');if(BVOLVER&&m&&/agreg/.test(m.textContent))m.insertAdjacentHTML('beforeend',` <a href="${lnk('conc')}">Volver a la conciliación</a>`);return r};
  const rc=window.renderConc;if(typeof rc==='function')window.renderConc=async function(...a){const r=await rc.apply(this,a);try{const el=$('#cosrc');if(el){const E=((BANM.m||{})[MESV]||{})[CONC.cta];const L=(E&&E.src)||[];
    el.textContent=L.length?`Extractos cargados en este mes: ${L.join(', ')}`:'Todavía no hay extracto cargado para esta cuenta en este mes.'}}catch(x){}return r}},0);

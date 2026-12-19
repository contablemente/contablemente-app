/* Contablemente App · Tarea 121: borrador de nómina desde la planilla PILA.
   1) Lee el detalle por cotizante de la planilla (documento, nombre, días, IBC, códigos y NIT de EPS, AFP, ARL y caja, clase de riesgo, marca de novedad).
      Formatos probados: "Planilla integrada de autoliquidación" (Compensar operador y similares) y "Planilla resumen" con "Liquidación detallada de aportes".
   2) También lee los totales del formato "Planilla resumen", que antes no se reconocía.
   3) En Nómina y seguridad social ofrece "Crear borrador de la nómina": crea los empleados que falten (sin fecha de ingreso, marcados como pendientes),
      con salario estimado = IBC x 30 / días, y pone los días del mes. No toca empleados ni novedades que ya existan. */
const PNUM=s=>+String(s||'0').replace(/[$\s.,]/g,'')||0;
const PUP=/^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ ]*$/;
function pilaNits(t){const M={};let r;
  const a=/(?:^|\n)(\S+)\s+[^\n]*?\s(\d{9})-\d\b/g;while((r=a.exec(t)))if(/^(EPS|CCF|\d{2}-\d{2}|\d{6}|[A-Z]{2,4}\d{2,4})/.test(r[1])&&!M[r[1]])M[r[1]]=r[2];
  const b=/\s(\S+)\s+(\d{3},\d{3},\d{3})\s+\d\s+\d+\s+\$/g;while((r=b.exec(t)))if(!M[r[1]])M[r[1]]=r[2].replace(/,/g,'');
  return M}
function pilaDet(lines){const t=lines.join('\n'),out=[],N=pilaNits(t),seen=new Set();
  /* formato "Liquidación detallada de aportes": una fila por empleado y los nombres en la línea siguiente */
  const rA=/^(\d{1,3})\s+(CC|CE|TI|PA|PT|PE|RC|CD|SC)\s+(\d{4,15})\s+([A-ZÁÉÍÓÚÑÜ ]+?)\s+((?:X\s+)*)(\S+)\s+(\d{1,2})\s+\$([\d,.]+)\s+\$([\d,.]+)\s+(\S+)\s+(\d{1,2})\s+\$([\d,.]+)\s+\$([\d,.]+)\s+(\S+)\s+(\d{1,2})\s+\$([\d,.]+)\s+\$([\d,.]+)\s+(\S+)\s+(\d{1,2})\s+\$([\d,.]+)\s+(?:([\d.,]+)%\s+)?\$([\d,.]+)/;
  /* formato "Planilla integrada": la fila tiene los valores; tipo, número y nombres pueden venir en la línea anterior y la siguiente */
  const rB=/^(\d{1,3})\s+(.*?)\s*\b\d{1,2}\s+\d\s+[SN]\s+((?:X\s+)*)(\S+)\s+([\d.]+)\s+(\d{1,2})\s+([\d.]+)\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+(\S+)\s+([\d.]+)\s+(\d{1,2})\s+([\d.]+)\s+(\S+)\s+([\d.]+)\s+(\d{1,2})\s+(\d)\s+([\d.]+)\s+(\S+)\s+([\d.]+)\s+(\d{1,2})\s+([\d.]+)/;
  for(let i=0;i<lines.length;i++){const L=lines[i].trim();let m=L.match(rA);
    if(m){const nx=(lines[i+1]||'').trim(),ibc=PNUM(m[8]),ia=PNUM(m[20]),ap=PNUM(m[22]),tar=m[21]?parseFloat(m[21].replace(',','.'))/100:0;
      /* columnas angostas: el final de los códigos y de los nombres puede quedar en la línea siguiente */
      const nt=nx.split(/\s+/).filter(Boolean),dg=nt.filter(x=>/^\d{1,2}$/.test(x)),nm=nt.filter(x=>/^[A-ZÁÉÍÓÚÑÜ]{2,}$/.test(x));
      const cod=[m[6],m[10],m[14],m[18]];if(!/^(Total|Página|SUCURSAL|Centro|Ciudad)/i.test(nx)){let k=0;for(let j=0;j<cod.length&&k<dg.length;j++)if(!N[cod[j]]&&Object.keys(N).some(c=>c.startsWith(cod[j])&&c!==cod[j]))cod[j]+=dg[k++]}
      const o={td:m[2],id:m[3],nom:(m[4]+(nm.length&&!/^(Total|Página|SUCURSAL|Centro|Ciudad)/i.test(nx)?' '+nm.join(' '):'')).replace(/\s+/g,' ').trim(),nov:!!m[5].trim(),afp:cod[0],dias:+m[7]||+m[11],ibc:ibc||PNUM(m[12]),eps:cod[1],ccf:cod[2],arlc:cod[3],
        clase:pilaClase(tar||(ia?ap/ia:0))};
      if(!seen.has(o.id)){seen.add(o.id);out.push(o)}continue}
    m=L.match(rB);if(m){const pv=(lines[i-1]||'').trim(),nx=(lines[i+1]||'').trim();
      const toks=[pv,m[2],nx].map(s=>/^(CC|CE|TI|PA|PT|PE|RC|CD|SC)?\s*\d*\s*[A-ZÁÉÍÓÚÑÜ ]*$/.test(s)&&!/[a-z]/.test(s)?s:'').join(' ').split(/\s+/).filter(Boolean);
      const td=toks.find(x=>/^(CC|CE|TI|PA|PT|PE|RC|CD|SC)$/.test(x))||'CC',id=toks.find(x=>/^\d{4,15}$/.test(x))||'',nom=toks.filter(x=>/^[A-ZÁÉÍÓÚÑÜ]{2,}$/.test(x)&&!/^(CC|CE|TI|PA|PT|PE|RC|CD|SC)$/.test(x)).join(' ');
      const o={td,id,nom,nov:!!m[3].trim(),afp:m[4],ibc:PNUM(m[5])||PNUM(m[9]),dias:+m[6]||+m[10],eps:m[8],arlc:m[12],clase:+m[15]||0,ccf:m[17]};
      if(id&&!seen.has(id)){seen.add(id);out.push(o)}}}
  for(const o of out){o.afpNit=N[o.afp]||'';o.epsNit=N[o.eps]||'';o.arlNit=N[o.arlc]||'';o.ccfNit=N[o.ccf]||''}
  return out}
function pilaClase(r){const T=[[1,0.00522],[2,0.01044],[3,0.02436],[4,0.0435],[5,0.0696]];let b=1,d=9;for(const [c,v] of T){const x=Math.abs(r-v);if(x<d){d=x;b=c}}return b}
/* totales del formato "Planilla resumen" (no traía número de planilla en la misma línea) */
function pilaResumen(t){const m=t.match(/(\d{4}-\d{2})\s+(\d{4}-\d{2})\s+(?:(\d{6,})\s+)?([A-Z])\s+(\d{4}\/\d{2}\/\d{2})/);if(!m||!/LIQUIDACION DETALLADA|RESUMEN DE PAGO/i.test(t))return null;
  const o={per:m[1],tipo:m[4],pago:m[5].replace(/\//g,'-'),planilla:m[3]||'',fmt:'C',mora:0};
  const sec=k=>{const r=t.match(new RegExp(k+'\\s*\\(ADMINISTRADORAS:\\s*\\d+\\)\\s+(\\d+)\\s+\\$\\s?([\\d.,]+)\\s+\\$\\s?([\\d.,]+)'));return r?{af:+r[1],liq:PNUM(r[2]),int:PNUM(r[3])}:null};
  const a=sec('AFP'),e=sec('EPS'),r=sec('ARL'),c=sec('CCF');if(a){o.pen=a.liq;o.penInt=a.int;o.afil=a.af}o.sal=e?e.liq:0;o.arl=r?r.liq:0;o.ccf=c?c.liq:0;
  const tt=t.match(/\bTOTAL\s+\d+\s+\$([\d,.]+)/);o.total=tt?PNUM(tt[1]):(o.pen||0)+o.sal+o.arl+o.ccf;
  const ap=t.match(/\bNIT\s+(\d{6,})/);if(ap)o.aportante=ap[1];if(!o.planilla)o.planilla='C-'+(o.aportante||'')+'-'+o.per+'-'+o.tipo;return o}
setTimeout(()=>{const o=window.parsePILA;if(typeof o!=='function')return;window.parsePILA=function(lines){let r=o(lines);
  if(!r.per&&!r.pen){const c=pilaResumen(lines.join('\n'));if(c)r=c}
  try{const d=pilaDet(lines);if(d.length)r.det=d}catch(e){}return r}},0);

/* ---------- borrador de nómina ---------- */
function pilaPlan(){const per=S.anio+'-'+mm(MESV),P=npar(),PL=ssRows().filter(x=>String(x.per||'')===per&&x.det&&x.det.length);if(!PL.length||!P)return null;
  const R=(NOM.m[MESV]&&NOM.m[MESV].rows)||{},E=new Map(NOM.d.emps.map(e=>[idN(e.id),e])),L=[],vis=new Set();
  for(const pl of PL)for(const d of pl.det){const id=idN(d.id);if(!id||vis.has(id))continue;vis.add(id);
    const dias=Math.max(1,Math.min(30,+d.dias||30)),min=P.smmlv;let sal=Math.round((+d.ibc||0)*30/dias);if(Math.abs(sal-min)<=1000)sal=min;
    const e=E.get(id);L.push({d,id,dias,sal,nuevo:!e,tieneDias:!!(R[id]&&R[id].dias!==undefined&&R[id].dias!==''),pl:pl.planilla||pl.archivo||''})}
  return{per,L}}
function pilaSinDet(){return ssRows().filter(x=>!(x.det&&x.det.length)&&x.archivo&&String(x.per||'').slice(0,4)===String(S.anio))}
function pilaFaltaHtml(){const per=S.anio+'-'+mm(MESV),F=pilaSinDet();if(!F.length)return'';const deEste=F.filter(x=>String(x.per||'')===per);
  return`<div class="box" id="pnfalta" style="max-width:1100px;margin:10px 0"><h3 style="margin-top:0">Planillas ya cargadas en Seguridad social</h3>
    <p class="note">${F.length} planilla${F.length===1?'':'s'} de ${S.anio} ${F.length===1?'está':'están'} cargada${F.length===1?'':'s'} solo con los totales${deEste.length?` (incluida la del periodo ${per}: ${esc(deEste.map(x=>x.archivo).join(', '))})`:''}. La app las busca en Google Drive por el nombre del archivo y les agrega el detalle por empleado, sin crear filas nuevas. Si alguna no está en Drive, vuelva a cargar el PDF y se completa la que ya existe.</p>
    <div class="row"><button class="pri" id="pncomp">Leer el detalle de las planillas cargadas</button></div><p class="note" id="pncmsg"></p></div>`}
async function pilaLineas(file){if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}
  const d=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let L=[];
  for(let p=1;p<=Math.min(d.numPages,6);p++){const it=(await (await d.getPage(p)).getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5]}));L=L.concat(linesOf(it))}return L}
async function pilaCompletar(){const m=$('#pncmsg')||{},F=pilaSinDet();if(!F.length)return;const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){m.textContent='Google Drive no está disponible en esta vista.';return}
  const raiz=typeof driveId==='function'&&FICHA.drive?driveId(FICHA.drive):'';let ok=0;const no=[];
  for(const r of F){m.textContent=`Leyendo ${r.archivo} (${ok+no.length+1} de ${F.length})…`;
    try{const t=String(r.archivo).replace(/\\/g,'\\\\').replace(/'/g,"\\'");let f=null;
      for(const q of [raiz?`title = '${t}' and trashed = false and '${raiz}' in ancestors`:'',`title = '${t}' and trashed = false`].filter(Boolean)){
        const x=await mcp.callTool('Google Drive','search_files',{query:q,pageSize:5,excludeContentSnippets:true},{cache:false});const fs=((x.payload&&x.payload.files)||[]).filter(y=>/pdf/.test(y.mimeType||''));if(fs.length){f=fs[0];break}}
      if(!f){no.push(r.archivo+' (no está en Drive)');continue}
      const L=await pilaLineas(await dsBajar(mcp,f)),o=parsePILA(L);
      if(r.planilla&&o.planilla&&o.planilla!==r.planilla&&o.per!==r.per){no.push(r.archivo+' (el archivo de Drive es de otra planilla)');continue}
      if(!o.det||!o.det.length){no.push(r.archivo+' (no trae detalle por empleado)');continue}
      r.det=o.det;r.drive=f.id;ok++}catch(e){no.push(r.archivo+' (no se pudo leer)')}}
  persist();await renderNom();const z=$('#pncmsg')||$('#pnmsg')||$('#nmmsg');if(z)z.textContent=`Se completó el detalle de ${ok} planilla${ok===1?'':'s'}.${no.length?' Sin completar: '+no.join('; ')+'.':''}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pncomp');if(b){b.disabled=true;pilaCompletar()}});
function pilaBoxHtml(){const X=pilaPlan();if(!X)return'';const nu=X.L.filter(x=>x.nuevo).length,sd=X.L.filter(x=>!x.tieneDias).length;
  return`<div class="box" id="pnbox" style="max-width:1100px;margin:10px 0"><h3 style="margin-top:0">Borrador de la nómina desde la planilla ${esc(X.per)}</h3>
    <p class="note">La planilla trae ${X.L.length} cotizante${X.L.length===1?'':'s'}. ${nu?`${nu} no ${nu===1?'está':'están'} en Empleados y se crea${nu===1?'':'n'} sin fecha de ingreso (queda pendiente).`:'Todos ya están en Empleados.'} ${sd?`A ${sd} se le${sd===1?'':'s'} ponen los días de la planilla en este mes.`:'Todos ya tienen los días del mes.'} El salario se estima como IBC × 30 / días: si en el IBC hay horas extras, recargos o comisiones, corríjalo en Empleados.</p>
    <div class="scroll"><table><tr><th>Documento</th><th>Nombre</th><th class="n">Días</th><th class="n">IBC</th><th class="n">Salario estimado</th><th>EPS</th><th>Pensión</th><th>ARL</th><th>Novedad</th><th>Acción</th></tr>
    ${X.L.map(x=>`<tr><td>${esc(x.d.td+' '+x.id)}</td><td>${esc(x.d.nom)}</td><td class="n">${x.dias}</td><td class="n">${fm(x.d.ibc)}</td><td class="n">${x.nuevo?fm(x.sal):''}</td><td>${esc(x.d.eps)}</td><td>${esc(x.d.afp)}</td><td>${x.d.clase?'Clase '+x.d.clase:''}</td><td>${x.d.nov?'Sí (revise ingreso o retiro)':''}</td>
      <td>${x.nuevo?'Crear empleado':''}${x.nuevo&&!x.tieneDias?' y ':''}${!x.tieneDias?'Poner días':''}${!x.nuevo&&x.tieneDias?'Nada':''}</td></tr>`).join('')}</table></div>
    <div class="row"><button class="pri" id="pngo"${!nu&&!sd?' disabled':''}>Crear borrador de la nómina</button></div><p class="note" id="pnmsg"></p></div>`}
async function pilaBorrador(){const X=pilaPlan(),msg=$('#pnmsg');if(!X)return;if(typeof mesCerrado==='function'&&mesCerrado(MESV)){if(msg)msg.textContent='El mes está cerrado.';return}
  const R=NOM.m[MESV].rows||(NOM.m[MESV].rows={});let ne=0,nd=0;
  for(const x of X.L){const d=x.d;if(x.nuevo){NOM.d.emps.push({id:x.id,nom:d.nom,sal:x.sal,ing:'',tipo:'ordinario',cc:'adm',arl:d.clase||1,eps:idN(d.epsNit||''),afp:idN(d.afpNit||''),pend:'ing',origen:'Planilla '+x.pl});ne++;
      if(typeof terAdd==='function')terAdd(x.id,d.nom,'n')}
    if(!x.tieneDias){R[x.id]=Object.assign(R[x.id]||{},{dias:x.dias});nd++}}
  const arl=X.L.map(x=>x.d.arlNit).find(Boolean),ccf=X.L.map(x=>x.d.ccfNit).find(Boolean);if(arl&&!NOM.d.cfg.arlNit)NOM.d.cfg.arlNit=idN(arl);if(ccf&&!NOM.d.cfg.cajaNit)NOM.d.cfg.cajaNit=idN(ccf);
  const ni=pilaAjIng();
  const a=await nomSaveD(),b=await nomSaveM();if(ne&&typeof saveTer==='function')try{saveTer()}catch(e){}
  await renderNom();const m=$('#pnmsg')||$('#nmmsg');if(m)m.textContent=a&&b?`Borrador creado: ${ne} empleado${ne===1?'':'s'} nuevo${ne===1?'':'s'} y días puestos a ${nd}. ${ne?'Complete la fecha de ingreso de los marcados en Empleados. ':''}${ni?`A ${ni} se le puso la fecha de ingreso según la primera planilla en que aparece. `:''}Revise horas extras y novedades en el paso 2 y el pago en el paso 3.`:'No se pudo guardar en línea. Intente de nuevo.'}
setTimeout(()=>{const o=window.renderNom;if(typeof o!=='function')return;window.renderNom=async function(...a){const r=await o.apply(this,a);try{if(VIEW==='nomina')pilaDecor()}catch(e){console.log('pilanom',e)}return r}},0);
function pilaDecor(){const h=pilaBoxHtml()+pilaFaltaHtml();for(const id of ['nm-emp','nm-ssn']){const c=$('#'+id);if(!c)continue;c.querySelectorAll('#pnbox,#pnfalta').forEach(b=>b.remove());if(h&&(id==='nm-ssn'||NTAB==='emp'))c.insertAdjacentHTML('afterbegin',h)}
  const c=$('#nm-mes');if(c){c.querySelectorAll('#pnbox,#pnfalta').forEach(b=>b.remove());if(h&&NTAB==='mes'&&!nomActivos().length)c.insertAdjacentHTML('afterbegin',h)}
  const E0=$('#nm-emp');if(E0){const o=E0.querySelector('#pnhint');if(o)o.remove();if(!pilaBoxHtml()&&!pilaFaltaHtml()&&!NOM.d.emps.length)E0.insertAdjacentHTML('afterbegin',`<p class="note" id="pnhint" style="padding:6px;border:1px solid #c9d3ee;border-radius:8px">¿Ya pagó la seguridad social del mes? Cargue la planilla PILA en <button class="sm" data-keep="1" data-ntab="ssn">4. Seguridad social</button> y la app crea los empleados por usted. O agréguelos a mano aquí abajo.</p>`)}
  /* empleados pendientes de fecha de ingreso */
  const pend=NOM.d.emps.filter(e=>!e.ing),est=NOM.d.emps.filter(e=>e.pend==='ingEst');const E=$('#nm-emp');if(E){const old=E.querySelector('#pnpend');if(old)old.remove();const o2=E.querySelector('#pnest');if(o2)o2.remove();
    if(pend.length)E.insertAdjacentHTML('afterbegin',`<p class="note dif" id="pnpend" style="padding:6px">Pendiente: ${pend.length} empleado${pend.length===1?'':'s'} sin fecha de ingreso (${pend.map(e=>esc(e.nom)).join(', ')}). Sin ella la app no calcula bien los días de ingreso ni las prestaciones del año.</p>`);
    if(est.length)E.insertAdjacentHTML('afterbegin',`<p class="legend" id="pnest">Fecha de ingreso tomada de la planilla PILA (revísela): ${est.map(e=>esc(e.nom)+' '+esc(e.ing)).join(', ')}.</p>`);
    E.querySelectorAll('[data-nmemp][data-f="ing"]').forEach(i=>{if(!i.value){i.style.outline='2px solid #c0392b';i.title='Falta la fecha de ingreso'}})}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pngo');if(b)pilaBorrador()});
/* al poner la fecha de ingreso se quita la marca de pendiente */
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.dataset||t.dataset.f!=='ing'||t.dataset.nmemp===undefined)return;const x=NOM.d.emps[+t.dataset.nmemp];if(x&&t.value&&x.pend){delete x.pend;await nomSaveD()}},true);

/* Tarea 126: un mes con planilla PILA con detalle manda sobre los días por defecto: si el empleado no está en esa planilla y no tiene días puestos, queda con 0 días. */
function pilaEnMes(m){const per=S.anio+'-'+mm(m),PL=ssRows().filter(x=>String(x.per||'')===per&&x.det&&x.det.length);if(!PL.length)return null;return new Set(PL.flatMap(x=>x.det.map(d=>idN(d.id))))}
setTimeout(()=>{const o=window.nomDiasDef;if(typeof o!=='function')return;window.nomDiasDef=function(e){const d=o(e);try{const en=pilaEnMes(MESV);if(en&&!en.has(idN(e.id)))return 0}catch(x){}return d}},0);
/* primera planilla en la que aparece cada empleado, para revisar la fecha de ingreso */
function pilaPrimera(id){let p='';for(const r of ssRows())if(r.det&&r.det.some(d=>idN(d.id)===idN(id))&&(!p||String(r.per)<p))p=String(r.per);return p}
setTimeout(()=>{const o=window.pilaDecor;if(typeof o!=='function')return;window.pilaDecor=function(){o();try{const E=$('#nm-emp');if(!E)return;const old=E.querySelector('#pnini');if(old)old.remove();
  const L=NOM.d.emps.map(e=>({e,p:pilaPrimera(e.id)})).filter(x=>x.p&&x.e.ing&&x.e.ing.slice(0,7)<x.p&&x.p.slice(0,4)===String(S.anio)&&ssRows().some(r=>r.det&&String(r.per)<x.p&&String(r.per).slice(0,4)===String(S.anio)));
  if(L.length)E.insertAdjacentHTML('afterbegin',`<p class="note dif" id="pnini" style="padding:6px">Revise la fecha de ingreso: ${L.map(x=>`${esc(x.e.nom)} tiene ${esc(x.e.ing)}, pero aparece en las planillas desde ${esc(x.p)}`).join('; ')}. En los meses con planilla en que no aparece, la nómina le queda con 0 días.</p>`)}catch(x){}}},0);

/* Tarea 127: fecha de ingreso estimada con las planillas. Si el empleado aparece por primera vez en una planilla posterior a la primera cargada del año,
   ingresa el día 1 de ese periodo (o, si la planilla marca novedad con menos de 30 días, el día que resulta de los días cotizados). Si aparece desde la primera, queda pendiente. */
function pilaIngEst(id){const a=String(S.anio),R=ssRows().filter(r=>r.det&&r.det.length&&String(r.per||'').slice(0,4)===a).sort((x,y)=>String(x.per).localeCompare(String(y.per)));if(!R.length)return'';
  const r=R.find(r=>r.det.some(d=>idN(d.id)===idN(id)));if(!r||r.per===R[0].per)return'';const d=r.det.find(d=>idN(d.id)===idN(id)),[y,m]=String(r.per).split('-').map(Number),ult=new Date(y,m,0).getDate();
  const dia=d&&d.nov&&+d.dias>0&&+d.dias<30?Math.max(1,Math.min(ult,31-+d.dias)):1;return`${r.per}-${String(dia).padStart(2,'0')}`}
function pilaAjIng(){let n=0;for(const e of NOM.d.emps)if(!e.ing&&e.pend==='ing'){const f=pilaIngEst(e.id);if(f){e.ing=f;e.pend='ingEst';n++}}return n}

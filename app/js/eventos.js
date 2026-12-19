/* Contablemente App · Eventos de pantalla y exportación del SIMPLE a Excel. */
/* ---------- eventos ---------- */
function ask(t){return new Promise(res=>{const d=$('#dlg');$('#dlgt').textContent=t;d.showModal();$('#dlgok').onclick=()=>{d.close();res(true)};$('#dlgno').onclick=()=>{d.close();res(false)}})}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='dxq'){DXQ=t.value;renderDocs();return}if(t.id!=='cvU'&&t.id!=='cvP')return;const u=UVTS[ANIO_ACT].v;
  if(t.id==='cvU'){const v=parseN(t.value,1);$('#cvP').value=v===undefined?'':NF.format(Math.round(v*u));$('#cvR').textContent=v===undefined?'':`${String(v).replace('.',',')} UVT × ${fm(u)} = ${fm(v*u)}`}
  else{const v=parseN(t.value);$('#cvU').value=v===undefined?'':(v/u).toFixed(2).replace('.',',');$('#cvR').textContent=v===undefined?'':`${fm(v)} ÷ ${fm(u)} = ${(v/u).toFixed(2).replace('.',',')} UVT`}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='cvU'||t.id==='cvP')return;
  if(t.dataset.col){const k='c'+t.dataset.k,v=parseN(t.value,t.dataset.pct);
    const o=t.dataset.col==='a260'?S.a260:S.bims[S.bim][t.dataset.col];
    if(v===undefined)delete o[k];else o[k]=t.dataset.pct?v:r(v);persist();render();return}
  if(t.dataset.cfg){const k=t.dataset.cfg,old=S.cfg.ciiu;S.cfg[k]=k==='uvt'?(parseN(t.value)||S.cfg.uvt):k==='rlNum'?t.value.replace(/\D/g,''):t.value.trim();
    if(k==='ciiu'||k==='ciiu2'||k==='ciiu3'||k==='ciiu4')applyGrupo(old);
    if(k==='munCod'){loadMuni(S.cfg.munCod).then(()=>{autoTar();persist();render()});return}
    if(k==='grupo')autoTar();persist();render();return}
  if(t.id==='f2593pdf'){if(t.files.length)read2593([...t.files]);t.value='';return}
  if(t.id==='pilafile'){if(t.files.length)readPILA([...t.files]);t.value='';return}
  if(t.id==='ivqret'||t.id==='ivqinc'){IV().q[t.id==='ivqret'?'ret':'inc']=t.value;persist();render();return}
  if(t.id==='sfarv'){const v=parseN(t.value);if(v===undefined){SF().man=false;SF().v=0}else{SF().man=true;SF().v=r(v)}persist();render();return}
  if(t.id==='sfarb'){SF().b=+t.value;persist();render();return}
  if(t.id==='ivsfa'){IV().sfa=r(parseN(t.value)||0);persist();render();return}
  if(t.dataset.iv){const o=IV()[t.dataset.iv],v=parseN(t.value);if(v===undefined)delete o[t.dataset.b];else o[t.dataset.b]=r(v);persist();render();return}
  if(t.id==='cfgdep'){selDep=t.value;renderCfg();return}
  if(t.id==='cfgmun'){applyCity(t.value);return}
  if(t.id==='uvtg'){S.uvtG=t.value;renderUVT();return}
  if(t.id==='pnEmp'){S.cfg.pnEmp=t.value;persist();render();return}
  if(t.dataset.ss!==undefined){const r2=ssRows()[+t.dataset.ss],f=t.dataset.f;if(['per','pago','tipo','clase'].includes(f))r2[f]=t.value.trim();else{const v=parseN(t.value,f==='pct');if(v===undefined)delete r2[f];else r2[f]=v}persist();render();return}
  if(t.id==='rutpdf'){if(t.files[0])readRUT(t.files[0]);t.value='';return}
  if(t.dataset.act!==undefined){const a=S.cfg.acts[+t.dataset.act],f=t.dataset.f;a[f]=f==='ciiu'?t.value.trim():(parseN(t.value,1)||0);
    if(f==='tar'){a.manual=true}else if(f==='ciiu')autoTar();persist();render();return}
  if(t.dataset.mt){const F=S.cfg,m=MUNI[F.munCod]||(MUNI[F.munCod]={n:F.mun}),y=m[S.anio]||(m[S.anio]={}),v=parseN(t.value,1);if(v===undefined)delete y[t.dataset.mt];else y[t.dataset.mt]=v;autoTar();persist();render();return}
  if(t.dataset.fi){const k=t.dataset.fi,v=t.value.trim();
    if((k==='mail'||k==='mailFE')&&v&&!EMRE.test(v)){$('#fichamsg').textContent='Escriba un correo válido, por ejemplo contabilidad@empresa.com.';return}
    if(k==='mailFE'){S.cfg.mailFE=v.toLowerCase();persist()}else{FICHA[k]=v;saveFicha();if(k==='rlDoc'){S.cfg.rlNum=v.replace(/\D/g,'');persist()}if(k==='rlNom'){S.cfg.rlNombre=v;persist()}}
    $('#fichamsg').textContent='';render();if(k==='regimen')route();return}
  if(t.dataset.eqe){const m=EQ.find(x=>x.uid===t.dataset.eqe);if(!m)return;const s=new Set(m.emps);if(t.checked)s.add(t.value);else s.delete(t.value);m.emps=[...s];
    try{await db.doc('equipo/'+m.uid).set({uid:m.uid,rol:'aux',nombre:m.nombre||'',empresas:JSON.stringify(m.emps),at:Date.now()});$('#eqmsg').textContent='Empresas actualizadas.'}catch(e){$('#eqmsg').textContent='No se pudo guardar. Revise la conexión.'}return}
  if(t.id==='mes'){MESV=+t.value;lsSet('rst-mes',MESV);if(typeof XC!=='undefined'){XC.mes=MESV;renderCodif()}if(typeof RT!=='undefined'){RT.mes=0;renderRet()}if(typeof renderHead==='function'){renderHead();renderResDian()}if(typeof renderAR==='function')renderAR();if(typeof renderLibro==='function')renderLibro();if(typeof renderBanco==='function'){BIMP=null;renderBanco();renderConc()}if(typeof renderBal==='function'){renderBal();renderAux();renderPend()}if(typeof renderCerrar==='function'){renderCerrar();renderEeff()}if(typeof renderNom==='function')renderNom();if(typeof renderCxcp==='function')renderCxcp();if(typeof renderCartera==='function')renderCartera();if(typeof renderActivos==='function')renderActivos();if(typeof renderPpto==='function'){renderPpto();renderIndic()}if(typeof renderIca==='function'){renderIca();renderExo()}if(typeof renderEf2==='function')renderEf2();if(typeof renderConcF==='function'){NIF.k='';renderAjNiif();renderConcF();renderImpDif();if(typeof render110==='function')render110()}if(typeof render350==='function'){render300();render350();renderResImp()}if(typeof renderIvaRev==='function')renderIvaRev();renderPanel();return}
  if(t.id==='anio'){load(S.cfg.nit,+t.value);return}
  if(t.id==='emp'){load(t.value,S.anio);return}
  if(t.id==='empRut'){const f=t.files[0];t.value='';if(!f)return;$('#empMsg').textContent='Leyendo RUT…';
    pdfRUT(f).then(o=>{if(!o.nit){$('#empMsg').textContent='No se pudo leer el NIT. Digítelo a mano.';return}nuevo=o;$('#empNit').value=o.nit;$('#empDv').value=o.dv||'';$('#empRaz').value=o.razon||'';
      $('#empMsg').textContent=(o.pn?'Persona natural':'Persona jurídica')+' · '+(o.mun?o.mun+' ('+o.divipola+')':'municipio no leído')+' · actividades: '+[o.c46,o.c48,o.c50a,o.c50b].filter(Boolean).join(', ')}).catch(()=>$('#empMsg').textContent='No se pudo leer el PDF. Digite los datos a mano.');return}
  if(t.dataset.dx!==undefined){const x=S.dian.docs[+t.dataset.dx];if(x){x.x=t.checked;rebuildDian();persist();render()}return}
  if(t.id==='dxf'){DXF=t.value;renderDocs();return}
  if(t.id==='fuente'){S.fuente=t.value;persist();render();return}
  if(t.id==='file'){readFiles([...t.files]);t.value=''}});
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.bim){S.bim=+t.dataset.bim;persist();render2593();return}
  if(t.dataset.del){S.cfg.acts.splice(+t.dataset.del,1);persist();render();return}
  const id=t.id;
  if(t.dataset.copy!==undefined){try{await navigator.clipboard.writeText(t.dataset.copy);$('#tokmsg').textContent='Copiado: '+t.dataset.copy}catch(e){$('#tokmsg').textContent='No se pudo copiar; el dato es '+t.dataset.copy}return}
  if(id==='tokhoy'){S.cfg.tokFecha=new Date().toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'});persist();renderTok();return}
  if(t.dataset.ssdel!==undefined){ssRows().splice(+t.dataset.ssdel,1);persist();render();return}
  if(t.dataset.unpres){const b=+t.dataset.unpres;if(await ask('¿Quitar los valores presentados del bimestre '+b+'?')){S.bims[b].pres={};delete S.bims[b].presMeta;persist();render()}return}
  if(id==='ivsug'||id==='incsug'){const k=id==='ivsug'?'ret':'inc',o=IV()[k];for(let b=1;b<=6;b++){const D=bimDian(b),v=k==='ret'?D.reti:D.incB;if(o[b]===undefined&&v)o[b]=v}persist();render();return}
  if(id==='ssadd'){ssRows().push({archivo:'Manual',pct:75,tipo:isPN()?'I':'E',pago:S.anio+'-01-01'});persist();render();return}
  if(id==='ssclear'){if(await ask('¿Borrar todas las planillas de '+S.anio+'?')){S.ss=[];persist();render()}return}
  if(id==='munrut'){if(S.cfg.munRut)applyCity(S.cfg.munRut);else $('#munmsg').textContent='Cargue el RUT para tomar la ciudad.';return}
  if(id==='newemp'){openEmp();return}
  if(id==='gateok'){const nom=$('#gatenom').value.trim();if(!nom){$('#gatest').textContent='Escriba su nombre.';return}
    try{await db.doc('solicitudes/'+ME.id).set({uid:ME.id,nombre:nom.slice(0,80),at:Date.now()});$('#gatest').textContent='Solicitud enviada. Cuando el administrador la apruebe, vuelva a abrir la app.';t.disabled=true}
    catch(e){$('#gatest').textContent='No se pudo enviar. Pídale al administrador que le comparta la app con permiso para editar datos.'}return}
  if(id==='eqref'){await loadEq();return}
  if(t.dataset.solok){const u=t.dataset.solok,sx=SOL.find(x=>x.uid===u)||{};try{await db.doc('equipo/'+u).set({uid:u,rol:'aux',nombre:String(sx.nombre||'').slice(0,80),empresas:'[]',at:Date.now()});await db.doc('solicitudes/'+u).delete()}catch(e){$('#eqmsg').textContent='No se pudo aprobar.';return}await loadEq();$('#eqmsg').textContent='Acceso aprobado. Ahora marque sus empresas.';return}
  if(t.dataset.solno){const u=t.dataset.solno;if(!(await ask('¿Rechazar esta solicitud?')))return;try{await db.doc('solicitudes/'+u).delete()}catch(e){}await loadEq();return}
  if(t.dataset.eqdel){const u=t.dataset.eqdel;if(!(await ask('¿Quitarle el acceso a este auxiliar? Deja de ver todas las empresas.')))return;try{await db.doc('equipo/'+u).delete()}catch(e){$('#eqmsg').textContent='No se pudo quitar.';return}await loadEq();$('#eqmsg').textContent='Acceso retirado. Para cerrarlo del todo, quítele también el artefacto desde Compartir.';return}
  if(id==='savemuni'){const r2=await saveMuni(S.cfg.munCod);$('#munimsg').textContent=r2?'Tarifas guardadas para '+S.cfg.mun+' '+S.anio+'.':'Guardadas solo en este navegador.';return}
  if(id==='resettar'){S.cfg.acts.forEach(a=>delete a.manual);autoTar();persist();render();return}
  if(id==='empNo'){$('#dlgemp').close();return}
  if(id==='empOk'){const n=$('#empNit').value.replace(/\D/g,'');if(!EMP.some(e=>e.nit===n)&&!$('#empModo').value){$('#empMsg').textContent='Elija cómo se va a llevar la contabilidad: modo sencillo o completo.';return}if(n.length<5||n.length>15){$('#empMsg').textContent='Digite un NIT válido, sin dígito de verificación.';return}
    $('#dlgemp').close();if(EMP.some(e=>e.nit===n)){load(n,S.anio);return}
    const o=nuevo&&nuevo.nit===n?nuevo:{},cf=Object.assign({},BASE,{nit:n,dv:$('#empDv').value.replace(/\D/g,'').slice(0,1),razon:$('#empRaz').value.trim().toUpperCase(),tipo:o.pn?'PN':'PJ',ciiu:o.c46||'',ciiu2:o.c48||'',ciiu3:o.c50a||'',ciiu4:o.c50b||'',grupo:'g2',mun:o.divipola?(MUNMAP[o.divipola]||o.mun):'',munCod:o.divipola||'',munRut:o.divipola||'',dep:o.dep||'',rlTipo:o.rlTipo||'Cédula de ciudadanía',rlNum:o.rlNum||'',rlNombre:o.rlNombre||''},o.resp&&o.resp.length?{cal:{resp:o.resp.slice(),man:[]}}:{});
    const p0=actEmp(cf)[0],g=grupoCIIU(p0);if(g&&g.g)cf.grupo=g.g;cf.acts=[{ciiu:p0||cf.ciiu,pct:100,tar:0}];EMP.push({nit:n,dv:cf.dv,razon:cf.razon});await load(n,S.anio,cf);FICHA.regimen=$('#empReg').value;FICHA.niif=$('#empNiif').value;FICHA.modo0=$('#empModo').value;xdLis();FICHA.anioAct=String(S.anio);if(o.dir)FICHA.dir=o.dir;if(o.mail)FICHA.mail=o.mail;if(o.tel||o.tel2)FICHA.tel=[o.tel,o.tel2].filter(Boolean).join(' - ');if(o.rlNum){FICHA.rlNom=o.rlNombre||'';FICHA.rlDoc=o.rlNum}const dlk=($('#empDrive').value||'').trim();if(dlk)FICHA.drive=dlk;saveFicha();render();if(dlk&&typeof driveScan==='function'){location.hash='#n'+n+'-docleg';setTimeout(()=>driveScan(),900)}else location.hash='#n'+n+'-empresa';return}
  if(id==='copylink'){const u=ART+'#n'+S.cfg.nit;$('#linkmsg').textContent=u;try{await navigator.clipboard.writeText(u);$('#linkmsg').textContent='Enlace copiado: '+u}catch(e){}return}
  if(id==='rutica'){const F=S.cfg,cs=[...new Set([F.ciiu,F.ciiu2,F.ciiu3,F.ciiu4].filter(Boolean))],tar=(F.acts[0]&&F.acts[0].tar)||0;
    F.acts=cs.map((c,i)=>{const e=F.acts.find(a=>a.ciiu===c);return{ciiu:c,pct:i===0?100:0,tar:e?e.tar:tar}});persist();render();$('#rutmsg').textContent='Actividades ICA actualizadas. Ajuste el % de ingresos y la tarifa por mil de cada una.'}
  if(id==='addact'){S.cfg.acts.push({ciiu:'',pct:0,tar:0});persist();render()}
  if(id==='proj'){const g='c'+GR[S.cfg.grupo].p,w=[1,2,3,4,5,6].filter(b=>bimDian(b).n);if(!w.length){msgDian('No hay bimestres con datos DIAN para promediar.');return}
    const av=k=>r(w.reduce((a,b)=>a+bimDian(b)[k],0)/w.length);let n=0;
    for(let b=1;b<=6;b++)if(!bimDian(b).n&&!has(S.bims[b].pres)){const m=S.bims[b].man;m[g]=av('ing');m.c66=av('iva');m.c67=av('ivac');n++}
    persist();render();$('#savest').textContent=n+' bimestres proyectados'}
  if(id==='copypres'){const b=S.bim,c=R.borr[b],P={};for(const x of rows2593())if(!x.sec&&!x.ro)P['c'+x.k]=x.pct?c[x.k]:c[x.k];
    if(has(S.bims[b].pres)&&!(await ask('El bimestre '+b+' ya tiene valores presentados. ¿Reemplazarlos por el borrador?')))return;
    S.bims[b].pres=P;persist();render()}
  if(id==='clrman'){S.bims[S.bim].man={};persist();render()}
  if(id==='clrpres'){if(await ask('¿Borrar los valores presentados del bimestre '+S.bim+'?')){S.bims[S.bim].pres={};delete S.bims[S.bim].presMeta;persist();render()}}
  if(id==='cleardian'){if(await ask('¿Borrar la información DIAN cargada para '+S.anio+'?')){S.dian={meses:{},keys:[],filas:0,excl:0,fuente:'',docs:[],cargas:[]};persist();render()}}
  if(id==='demo'){if(S.cfg.nit!==BASE.nit){$('#savest').textContent='El ejemplo 2025 es solo para Contablemente';return}if(!(await ask('Se cargará el ejemplo en el año 2025 y reemplazará lo que haya en ese año. ¿Continuar?')))return;demo()}
  if(id==='reset'){if(await ask('¿Borrar los datos del año '+S.anio+' de '+S.cfg.razon+'? La configuración de la empresa se conserva.')){S=DEF(S.anio,S.cfg);persist();render()}}
  if(id==='xls')exportX();if(id==='copy')copyT()});
function msgDian(m){const el=$('#dianmsg');el.textContent=m;el.dataset.keep='1';setTimeout(()=>delete el.dataset.keep,8000)}
async function readFiles(fs0){if(!(await needX())){msgDian('No cargó el lector de Excel. Recargue la página e intente de nuevo.');return}
  /* el portal entrega el listado como ZIP con el Excel adentro: se abre y se leen los Excel que traiga */
  const fs=[],out=[];for(const f of fs0){if(!/\.zip$/i.test(f.name)){fs.push(f);continue}
    if(!window.JSZip){try{await loadJS(JSZIPU)}catch(e){out.push(f.name+': no cargó el lector de ZIP; descomprímalo y suba el Excel.');continue}}
    try{const walk=async(buf,dep)=>{const z=await JSZip.loadAsync(buf);let n=0;for(const x of Object.values(z.files)){if(x.dir)continue;const nm=x.name.toLowerCase();
        if(/\.(xlsx|xls|csv)$/.test(nm)){const b=await x.async('arraybuffer');fs.push({name:f.name+' > '+x.name.split('/').pop(),arrayBuffer:async()=>b});n++}else if(nm.endsWith('.zip')&&dep<2)n+=await walk(await x.async('arraybuffer'),dep+1)}return n};
      if(!(await walk(await f.arrayBuffer(),0)))out.push(f.name+': el ZIP no trae ningún Excel.')}catch(e){out.push(f.name+': no se pudo abrir el ZIP.')}}
  for(const f of fs){try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:false});
    let names=wb.SheetNames.filter(n=>{const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true}).slice(0,40);return rows.some(r=>(r||[]).some(c=>norm(c)==='tipo de documento'))});
    const pref=names.filter(n=>norm(n).includes('dian')&&norm(n).includes(String(S.anio)));if(pref.length)names=pref;
    if(!names.length){out.push(f.name+': ninguna hoja tiene el encabezado "Tipo de documento".');continue}
    for(const n of names)out.push(ingest(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true}),f.name+' / '+n).msg)}catch(e){out.push(f.name+': no se pudo leer.')}}
  msgDian(out.join(' '));persist();render();return out}
function demo(){const a=2025,s=DEF(a,S.cfg);s.cfg.acts=[{ciiu:'7020',pct:100,tar:10,manual:true}];
  const em=[[9809000,1864000,0,0],[10000000,1900000,0,0],[11200000,2128000,0,0],[10700000,2033000,0,0],[2100000,399000,0,0],[14090000,2677000,0,0],[0,0,0,0],[12670000,2407000,0,0],[26470000,5029000,0,0],[11120000,2113000,6900000,1311000],[11120000,2113000,0,0],[24490000,4653000,4900000,931000]];
  const co=[[80218000,15199000,0,0],[4250000,796000,0,0],[4888000,527000,16000,3000],[5319000,642000,9000,2000],[2628000,499000,0,0],[3148000,554000,0,0],[2916000,504000,0,0],[2102000,388000,0,0],[17419000,3310000,0,0],[1439000,222000,0,0],[4342000,825000,0,0],[10475000,1896000,0,0]];
  for(let m=1;m<=12;m++){const e=em[m-1],k=co[m-1];s.dian.meses[m]={iFE:e[0],iND:0,iNC:e[2],vFE:e[1],vND:0,vNC:e[3],cFE:k[0],cNC:k[2],wFE:k[1],wNC:k[3],n:1}}
  s.dian.filas=12;s.dian.fuente='ejemplo resumen 2025';
  [1372200,1525938,1884600,1719480,1713840,1713840].forEach((p,i)=>s.bims[i+1].man.c45=r(p));s.bims[1].man.c52=2396000;
  S=s;persist();render()}
function tableAOA(id){const t=$(id);return [...t.rows].map(rw=>[...rw.cells].map(cl=>{const i=cl.querySelector('input');let s=i?(i.value||i.placeholder):cl.textContent;s=s.trim();
  const n=/^-?\$?[\d.]+$/.test(s.replace(/\s/g,''))?parseN(s):undefined;return n!==undefined&&/\d/.test(s)&&s.includes('$')?n:s}))}
async function exportX(){const m=$('#expmsg');if(!(await needX())){m.textContent='Lector de Excel no disponible.';return}
  const dl=await claude.use('downloads').catch(()=>null);if(!dl){m.textContent='La descarga no está disponible en esta vista; use Copiar tabla.';return}
  const wb=XLSX.utils.book_new(),keep=S.bim;
  for(let b=1;b<=6;b++){S.bim=b;render2593();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#t2593')),'2593 B'+b)}
  S.bim=keep;render2593();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#tcmp')),'DIAN vs presentado');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#t260')),'260');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#diantab')),'Informe DIAN resumen');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ssbim')),'Seguridad social');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ivatab')),'IVA');
  const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});
  try{await dl.save({filename:`Borrador 2593-260 ${S.cfg.nit} AG ${S.anio}.xlsx`,data:new Blob([buf])});m.textContent='Archivo entregado.'}catch(e){m.textContent=e&&e.code==='declined'?'Descarga cancelada.':'No se pudo descargar ('+(e&&e.code||'error')+').'}}
async function copyT(){const v=document.querySelector('section.view.on table');if(!v)return;const tsv=tableAOA('#'+v.id).map(r=>r.join('\t')).join('\n');
  try{await navigator.clipboard.writeText(tsv);$('#expmsg').textContent='Tabla copiada; péguela en Excel.'}catch(e){$('#expmsg').textContent='El navegador no permitió copiar.'}}

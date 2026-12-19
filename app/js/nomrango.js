/* Contablemente App · Tarea 123: crear la nómina de un rango de meses.
   Para cada mes del rango (sin tocar meses cerrados ni novedades ya puestas):
   - si hay planilla PILA del periodo con detalle y se elige usarla: crea los empleados que falten (sin fecha de ingreso) y pone los días de la planilla;
     a los empleados activos que no están en esa planilla les pone 0 días;
   - si no hay planilla: pone los días normales (30, o menos si ingresó o se retiró en el mes) a los empleados con fecha de ingreso;
     los que no tienen fecha de ingreso quedan sin días y se avisan;
   - opcional: pasa cada mes al libro diario (comprobante NM). */
let NRABIERTO=false;
function nrHtml(){const o=MESL.slice(1).map((t,i)=>`<option value="${i+1}">${t}</option>`).join('');
  return`<div class="box" id="nrbox" style="max-width:1100px;margin:8px 0">${NRABIERTO?`<h3 style="margin-top:0">Crear la nómina de varios meses</h3>
    <p class="note">Llena los días de cada mes del rango con la planilla PILA del periodo (si está cargada) o con los días normales de cada empleado. No cambia lo que ya tenga días o novedades, ni los meses cerrados. Las horas extras y deducciones de cada mes se ponen después en el paso 2.</p>
    <div class="row"><label>Desde <select id="nrde">${o}</select></label><label>Hasta <select id="nrha">${o}</select></label>
    <label class="chkl"><input type="checkbox" id="nrpila" checked> Usar la planilla PILA de cada mes (crea los empleados que falten)</label>
    <label class="chkl"><input type="checkbox" id="nrlib"> Pasar cada mes al libro diario</label></div>
    <div class="row"><button class="pri" id="nrgo">Crear nómina del rango</button><button class="sm" data-keep="1" id="nrcerrar">Cerrar</button></div><p class="note" id="nrmsg"></p><div id="nrres"></div>`
    :`<button class="sm" data-keep="1" id="nrabrir">Crear la nómina de varios meses</button>`}</div>`}
function nrPoner(){const v=$('#v-nomina'),ref=$('#nmmsg');if(!v||!ref)return;let b=$('#nrbox');const keep=b&&NRABIERTO&&b.querySelector('#nrgo')&&{de:$('#nrde').value,ha:$('#nrha').value,p:$('#nrpila').checked,l:$('#nrlib').checked,res:$('#nrres').innerHTML,msg:$('#nrmsg').textContent};
  if(b)b.remove();ref.insertAdjacentHTML('beforebegin',nrHtml());
  if(NRABIERTO){$('#nrde').value=keep?keep.de:'1';$('#nrha').value=keep?keep.ha:String(MESV);if(keep){$('#nrpila').checked=keep.p;$('#nrlib').checked=keep.l;$('#nrres').innerHTML=keep.res;$('#nrmsg').textContent=keep.msg}}}
setTimeout(()=>{const o=window.renderNom;if(typeof o!=='function')return;window.renderNom=async function(...a){const r=await o.apply(this,a);try{if(VIEW==='nomina'&&!NRRUN)nrPoner()}catch(e){console.log('nomrango',e)}return r}},0);
let NRRUN=false;
async function nrCrear(){const de=+$('#nrde').value,ha=+$('#nrha').value,usaP=$('#nrpila').checked,lib=$('#nrlib').checked,msg=$('#nrmsg');
  if(de>ha){msg.textContent='El mes inicial debe ser anterior o igual al final.';return}if(!npar()){msg.textContent=`No hay parámetros de nómina para ${S.anio}.`;return}
  if(lib&&!(await ask(`¿Crear la nómina de ${MESL[de]} a ${MESL[ha]} y pasar cada mes al libro diario? Si un mes ya tiene comprobante NM, se actualiza.`)))return;
  NRRUN=true;const mv=MESV,R0=[];let nuevosTot=0;$('#nrgo').disabled=true;
  try{/* primero se crean todos los empleados de las planillas del rango, para que en cada mes queden con 0 días los que no estén en su planilla */
    if(usaP)for(let m=de;m<=ha;m++){MESV=m;await nomLoad();if(typeof mesCerrado==='function'&&mesCerrado(m))continue;const X=pilaPlan();if(!X)continue;
      for(const x of X.L){const d=x.d;if(!NOM.d.emps.some(e=>idN(e.id)===x.id)){NOM.d.emps.push({id:x.id,nom:d.nom,sal:x.sal,ing:'',tipo:'ordinario',cc:'adm',arl:d.clase||1,eps:idN(d.epsNit||''),afp:idN(d.afpNit||''),pend:'ing',origen:'Planilla '+x.pl});nuevosTot++;
        if(typeof terAdd==='function')terAdd(x.id,d.nom,'n')}}}
    if(usaP&&typeof pilaAjIng==='function')pilaAjIng();
    for(let m=de;m<=ha;m++){msg.textContent=`Preparando ${MESL[m]} (${m-de+1} de ${ha-de+1})…`;MESV=m;await nomLoad();
      const fila={m,est:'',dias:0,nuevos:0,cero:0,pend:[],neto:0,lib:''};R0.push(fila);
      if(typeof mesCerrado==='function'&&mesCerrado(m)){fila.est='Mes cerrado: no se tocó';continue}
      const R=NOM.m[m].rows||(NOM.m[m].rows={}),X=usaP?pilaPlan():null;
      if(X){const en=new Set();for(const x of X.L){en.add(x.id);const d=x.d;
          if(false){NOM.d.emps.push({id:x.id,nom:d.nom,sal:x.sal,ing:'',tipo:'ordinario',cc:'adm',arl:d.clase||1,eps:idN(d.epsNit||''),afp:idN(d.afpNit||''),pend:'ing',origen:'Planilla '+x.pl});fila.nuevos++;
            if(typeof terAdd==='function')terAdd(x.id,d.nom,'n')}
          if(!x.tieneDias){R[x.id]=Object.assign(R[x.id]||{},{dias:x.dias});fila.dias++}}
        const arl=X.L.map(x=>x.d.arlNit).find(Boolean),ccf=X.L.map(x=>x.d.ccfNit).find(Boolean);if(arl&&!NOM.d.cfg.arlNit)NOM.d.cfg.arlNit=idN(arl);if(ccf&&!NOM.d.cfg.cajaNit)NOM.d.cfg.cajaNit=idN(ccf);
        for(const e of nomActivos())if(!en.has(idN(e.id))&&R[e.id]===undefined){R[e.id]={dias:0};fila.cero++}
        fila.est='Con la planilla '+X.per}
      else{for(const e of nomActivos()){if(R[e.id]&&R[e.id].dias!==undefined&&R[e.id].dias!=='')continue;if(!e.ing){fila.pend.push(e.nom);continue}
          R[e.id]=Object.assign(R[e.id]||{},{dias:nomDiasDef(e)});fila.dias++}
        fila.est=usaP?'Sin planilla con detalle: días normales':'Días normales'}
      await nomSaveM();
      fila.neto=nomRes().reduce((a,x)=>a+x.neto,0);
      if(lib&&nomRes().some(x=>x.dias>0||x.dev)){await nomLibro();const t=($('#nmmsg')||{}).textContent||'';const k=t.match(/(NM-\d+)/);fila.lib=/Se cre|Se actualiz/.test(t)&&k?k[1]:'No se pasó: '+t}}
    if(nuevosTot)try{if(typeof saveTer==='function')saveTer()}catch(e){}
    await nomSaveD()}
  catch(e){msg.textContent='Se detuvo por un error: '+(e&&e.message||e)}
  finally{MESV=mv;NRRUN=false}
  const pend=[...new Set(R0.flatMap(f=>f.pend))];
  await renderNom();
  $('#nrres').innerHTML=`<div class="scroll" style="max-width:1000px"><table><tr><th>Mes</th><th>Cómo se llenó</th><th class="n">Empleados con días puestos</th><th class="n">Con 0 días (no están en la planilla)</th><th class="n">Neto a pagar del mes</th>${lib?'<th>Libro diario</th>':''}</tr>
    ${R0.map(f=>`<tr><td>${MESL[f.m]}</td><td>${esc(f.est)}${f.pend.length?` <small class="dif">${f.pend.length} sin fecha de ingreso</small>`:''}</td><td class="n">${f.dias}</td><td class="n">${f.cero||''}</td><td class="n">${fm(f.neto)}</td>${lib?`<td>${esc(f.lib)}</td>`:''}</tr>`).join('')}</table></div>`;
  $('#nrmsg').textContent=`Listo: ${R0.length} ${R0.length===1?'mes':'meses'}${nuevosTot?`, ${nuevosTot} empleado${nuevosTot===1?'':'s'} nuevo${nuevosTot===1?'':'s'} desde las planillas (complete su fecha de ingreso)`:''}.${pend.length?` Sin días por falta de fecha de ingreso: ${pend.join(', ')}. Póngala en Empleados y vuelva a crear el rango.`:''} Revise horas extras y novedades mes a mes en el paso 2.`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#nrabrir,#nrcerrar,#nrgo');if(!b)return;
  if(b.id==='nrabrir'){NRABIERTO=true;nrPoner()}else if(b.id==='nrcerrar'){NRABIERTO=false;nrPoner()}else nrCrear()});

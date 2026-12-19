/* Contablemente App · Tarea 191: "Descargar Excel del listado DIAN" (Descargar DIAN, paso 3; se ve en modo completo y en Sencillo).
   Baja al equipo un Excel con las filas del listado DIAN que ya están cargadas en la app para el mes elegido arriba.
   No va a la DIAN, no usa la extensión y no cambia ningún dato: solo lee S.dian.docs. */
function lisXlsBoton(){const b=document.getElementById('extlis');if(!b||document.getElementById('lisxls'))return;
  b.insertAdjacentHTML('afterend','<button type="button" id="lisxls" data-keep="1" data-ic="1">Descargar Excel del listado DIAN</button>')}
async function lisXlsBajar(){const m=document.getElementById('xlismsg')||{},mes=+MESV,a=S.anio,ML=typeof MESL!=='undefined'?MESL:MES;
  const D=((S.dian&&S.dian.docs)||[]).filter(x=>+x.m===mes).sort((p,q)=>String(p.f).localeCompare(String(q.f))||String(p.pf+p.fo).localeCompare(String(q.pf+q.fo)));
  if(!D.length){m.textContent=`No hay listado DIAN cargado para ${ML[mes]} de ${a}. Cárguelo primero (con la extensión o subiendo el archivo).`;return}
  m.textContent='Preparando el Excel…';if(!(await needX())){m.textContent='No se pudo cargar el generador de Excel. Revise la conexión.';return}
  const filas=D.map(x=>({'Tipo de documento':x.t||'','Grupo':x.e?'Emitido':'Recibido','Prefijo':x.pf||'','Folio':x.fo||'','Fecha emisión':x.f?String(x.f).split('-').reverse().join('/'):'',
    'NIT tercero':x.nit||'','Nombre tercero':x.nom||'','Base sin impuestos':+x.b||0,'IVA':+x.iva||0,'ReteIVA':+x.ri||0,'INC':+x.ic||0,'Total':+x.tot||0,
    'Nota crédito':x.neg?'Sí':'','Nota débito':x.deb?'Sí':'','Excluido en la app':x.x?'Sí':'','CUFE (primeros 20)':String(x.k||'').includes('|')?'':String(x.k||'')}));
  const ws=XLSX.utils.json_to_sheet(filas);ws['!cols']=[{wch:28},{wch:10},{wch:8},{wch:10},{wch:12},{wch:14},{wch:36},{wch:16},{wch:14},{wch:12},{wch:12},{wch:16},{wch:11},{wch:11},{wch:14},{wch:24}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Listado '+MES[mes]+' '+a);
  const nom=`listado-dian-${S.cfg.nit}-${a}-${String(mes).padStart(2,'0')}.xlsx`,blob=new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  try{const dl=await claude.use('downloads').catch(()=>null);if(dl){await dl.save({filename:nom,data:blob})}
    else{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=nom;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
    m.textContent=`Excel descargado: ${nom} · ${D.length} documentos (${D.filter(x=>x.e).length} emitidos y ${D.filter(x=>!x.e).length} recibidos).`}
  catch(x){m.textContent=x&&x.code==='declined'?'Descarga cancelada.':'No se pudo descargar ('+(x&&x.code||x&&x.message||'error')+').'}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#lisxls');if(b)lisXlsBajar()});
if(typeof ROID!=='undefined')ROID.add('lisxls');
setInterval(lisXlsBoton,800);

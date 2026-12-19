/* ---------- panel de control y navegación por módulos ----------
   Cada módulo agrupa vistas. Una vista con número de tarea todavía no existe:
   se muestra como "próximamente" con la tarea del backlog que la construye. */
const MODS=[
  {id:'empresa',n:'Configuración',d:'Ficha, documentos legales, RUT, plan de cuentas, terceros y saldos iniciales: se arma una vez y se revisa al iniciar el año',it:[['empresa','Ficha'],['docleg','Documentos legales'],['config','RUT y responsabilidades'],['puc','Plan de cuentas'],['terceros','Terceros'],['saldos','Saldos',0,['cierres']]]},
  {id:'mov',n:'Mes',d:'Los pasos del mes en orden: DIAN, codificar, comprobantes, nómina y seguridad social, bancos y tesorería',it:[['conx','1. Descargar de la DIAN'],['dian','Informe DIAN',0,['resdian']],['xml','2. Codificar',0,['xcod','ret']],['libro','3. Comprobantes'],['nomina','4. Nómina y seguridad social',0,['ss']],['banco','5. Bancos'],['cartera','6. Tesorería',0,['cxcp']],['activos','Activos fijos']]},
  {id:'imp',n:'Impuestos',d:'Borradores de los formularios según el régimen, calendario, presentado frente a DIAN y exógena',it:[['resimp','Borradores',0,['f2593','iva','f260','f300','f350','f110','110','renta','ica','autoret']],['cal','Calendario tributario'],['comparativo','Presentado frente a DIAN',0,['ivarev']],['ivarev','Presentado frente a DIAN'],['exo','Exógena nacional (1001 a 1012)'],['uvt','Consulta UVT']]},
  {id:'cierre',n:'Cierre e informes',d:'Revisión, conciliación, cierre del mes, estados financieros y presupuesto',it:[['pend','Revisión antes del cierre'],['conc','Conciliación bancaria'],['cerrar','Cerrar el mes'],['balance','Balance de prueba'],['aux','Libro auxiliar'],['eeff','Estados financieros'],['eeffx','Patrimonio y flujo de efectivo'],['pptoed','Presupuesto',0,['ppto']],['indic','Indicadores']]},
  {id:'niif',n:'NIIF y fiscal',d:'Ajustes NIIF, conciliación fiscal e impuesto diferido',it:[['ajniif','Ajustes NIIF'],['concf','Conciliación fiscal',0,['2516']],['impdif','Impuesto diferido']]},
  {id:'adm',n:'Administración',d:'Honorarios, contrato, entregas del cliente, equipo y accesos',it:[['cobros','Honorarios y cobros'],['contrato','Contrato del cliente'],['pendcli','Lo que debe entregar el cliente'],['equipo','Equipo y accesos']]}];
const modOf=v=>MODS.find(m=>m.it.some(i=>i[0]===v||(i[3]||[]).includes(v)));
const vis=(m)=>{const it=m.it.filter(i=>!hiddenView(i[0]));return it.filter(i=>!it.some(j=>j!==i&&(j[3]||[]).includes(i[0])))};
const lnk=v=>'#n'+S.cfg.nit+'-'+v;
let MESV=(()=>{const g=lsGet('rst-mes');return g&&g>=1&&g<=12?g:new Date().getMonth()+1})();
function renderMes(){const s=$('#mes');if(!s)return;s.innerHTML=MES.slice(1).map((m,i)=>`<option value="${i+1}"${i+1===MESV?' selected':''}>${m}</option>`).join('')}
/* nombres según el régimen */
const vLbl=(v,t)=>{const simple=(typeof FICHA!=='undefined'&&(FICHA.regimen||'simple')==='simple');if(simple&&v==='f300')return'Declaración anual de IVA (300)';return t};
function renderNav(){const m=VIEW==='inicio'?null:modOf(VIEW);
  $('#modname').textContent=m?m.n:'Panel de control';$('#gohome').hidden=!m;
  $('#subnav').innerHTML=m?vis(m).map(([v,t0,k,al])=>{const t=vLbl(v,t0);return k?`<span class="chip off" title="Se construye en la tarea ${k} del backlog">${esc(t)}</span>`:`<a class="chip${v===VIEW||(al||[]).includes(VIEW)?' on':''}" href="${lnk(v)}">${esc(t)}</a>`}).join('')+(m.id==='imp'?`<button class="chip" id="vertodos" title="Los formularios se muestran según el régimen, el tipo de persona y las responsabilidades del RUT">${lsGet('rst-vertodos')?'Solo los del régimen':'Ver todos'}</button>`:''):''}
function renderPanel(){if(VIEW!=='inicio'||!S||!S.cfg)return;const mes=MESV,mn=MES[mes]+' '+S.anio;
  const xm=XD.docs.filter(d=>d.m===mes),fal=faltantes(mes).length,sin=xm.filter(d=>ctas(d).falta).length,lis=((S.dian&&S.dian.docs)||[]).filter(x=>x.m===mes).length;
  const card=(t,v,n,w)=>`<div class="pc${w?' warn':''}"><span>${esc(t)}</span><b>${esc(v)}</b><small>${esc(n)}</small></div>`;
  $('#pcards').innerHTML=card('Estado de '+mn,typeof mesCerrado==='function'&&mesCerrado(mes)?'Cerrado':'Abierto',typeof mesCerrado==='function'&&mesCerrado(mes)?'Solo se consulta; el administrador lo reabre':'Ciérrelo en Cierre > Cerrar el mes')
    +card('Facturas XML del mes',String(xm.length),lis?`Listado DIAN: ${lis} documentos`:'Sin listado DIAN cargado para el mes')
    +cruceCard()
    +card('Facturas sin codificar',String(sin),sin?'Vea cuáles en Mes › 2. Codificar':'Todas tienen cuenta asignada',sin>0)
    +calCard();cruceAlert();
  $('#pmods').innerHTML=MODS.filter(m=>!m.adm||ME.rol==='admin').map(m=>{const it=vis(m),ok=it.filter(i=>!i[2]);
    return `<a class="pm${ok.length?'':' off'}" href="${ok.length?lnk(ok[0][0]):'#'}"${ok.length?'':' aria-disabled="true"'}><b>${esc(m.n)}</b><span>${esc(m.d)}</span><small>${ok.length?it.map(i=>esc(i[1])+(i[2]?' (pronto)':'')).join(' · '):'Próximamente: '+it.map(i=>esc(i[1])).join(', ')}</small></a>`}).join('')}
function calCard(){const c=(t,v,n,w)=>`<a class="pc${w?' warn':''}" href="${lnk('cal')}"><span>${esc(t)}</span><b>${esc(v)}</b><small>${esc(n)}</small></a>`;
  if(!CALD){loadCal().then(a=>{if(a)renderPanel()});return c('Próximos vencimientos','…','Cargando calendario')}
  const P=proxVenc(),p=P[0],n30=P.filter(i=>faltan(i.f)<=30).length;
  if(!p)return c('Próximos vencimientos','Ninguno','Revise las responsabilidades en el calendario');
  const d=faltan(p.f);return c('Próximo vencimiento',fCorta(p.f),`${p.n} · ${txtDias(d)}${n30>1?` · ${n30} en los próximos 30 días`:''}`,d<=7)}

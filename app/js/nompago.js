/* Contablemente App · Tarea 122: paso 3 "Pago" de Nómina y seguridad social.
   Resumen por empleado de devengos, deducciones y neto a pagar del mes, y soporte de la liquidación en PDF (uno por empleado o todos en un archivo).
   El PDF se arma con jsPDF (cdnjs). No es la nómina electrónica de la DIAN. */
const JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const NPL={hed:'Horas extras diurnas',hen:'Horas extras nocturnas',rn:'Recargo nocturno',rd:'Dominical o festivo diurno',rnd:'Dominical o festivo nocturno',hedd:'Hora extra dominical diurna',hend:'Hora extra dominical nocturna'};
function npDet(x,nv){const dv=[['Salario básico ('+x.dias+' días)',x.bas]];
  for(const k of Object.keys(NPL))if(x.ext[k])dv.push([NPL[k]+' ('+String(+nv[k]||0).replace('.',',')+' h)',x.ext[k]]);
  if(x.otrs)dv.push(['Otros pagos salariales',x.otrs]);if(x.aux)dv.push(['Auxilio de transporte',x.aux]);if(x.otrn)dv.push(['Otros pagos no salariales',x.otrn]);
  const dd=[['Salud (4 %)',x.dSal],['Pensión (4 %)',x.dPen]];if(x.dFsp)dd.push(['Fondo de solidaridad pensional',x.dFsp]);if(x.ret)dd.push(['Retención en la fuente',x.ret]);if(x.ded)dd.push(['Otras deducciones',x.ded]);
  return{dv,dd}}
function npLista(){const P=npar();if(!P)return[];const R=(NOM.m[MESV]&&NOM.m[MESV].rows)||{};return nomActivos().map(e=>{const nv=R[e.id]||{},x=nomLiq(e,nv);return x?Object.assign(x,{nv},npDet(x,nv)):null}).filter(x=>x&&(x.dias>0||x.dev))}
function npPeriodo(){const a=S.anio,u=new Date(a,MESV,0).getDate();return`1 al ${u} de ${MESL[MESV]} de ${a}`}
function npRender(){const c=$('#nm-pago');if(!c)return;const L=npLista(),S2=f=>L.reduce((a,x)=>a+f(x),0);
  if(!L.length){c.innerHTML=`<p class="note dif">${NOM.d.emps.length?`No hay pago para liquidar en ${MESL[MESV]}: revise los días en el paso 2.`:'Primero cree los empleados en el paso 1.'}</p>`;return}
  const tb=(A,tt)=>`<table style="width:100%">${A.map(([t,v])=>`<tr><td>${esc(t)}</td><td class="n">${fm(v)}</td></tr>`).join('')}<tr class="tot"><td>${tt[0]}</td><td class="n">${fm(tt[1])}</td></tr></table>`;
  c.innerHTML=`<p class="note">Liquidación del pago de ${esc(npPeriodo())}: lo que gana cada empleado (devengos), lo que se le descuenta (deducciones) y lo que se le paga. Cambie horas extras o novedades en el paso 2 y aquí se actualiza. El soporte en PDF sirve como comprobante para el empleado; no reemplaza la nómina electrónica de la DIAN.</p>
    <div class="scroll" style="max-width:980px"><table><tr><th>Empleado</th><th class="n">Días</th><th class="n">Devengado</th><th class="n">Deducciones</th><th class="n">Neto a pagar</th><th></th></tr>
    ${L.map((x,i)=>`<tr><td>${esc(x.e.nom)}<small>${esc(x.e.id)}${x.e.cargo?' · '+esc(x.e.cargo):''}</small></td><td class="n">${x.dias}</td><td class="n">${fm(x.dev)}</td><td class="n">${fm(x.tded)}</td><td class="n"><b>${fm(x.neto)}</b></td><td><button class="sm" data-keep="1" data-nppdf="${i}">PDF</button></td></tr>`).join('')}
    <tr class="tot"><td>Total (${L.length})</td><td></td><td class="n">${fm(S2(x=>x.dev))}</td><td class="n">${fm(S2(x=>x.tded))}</td><td class="n">${fm(S2(x=>x.neto))}</td><td></td></tr></table></div>
    <div class="row"><button class="pri" id="nppdfall">Descargar soportes de todos (PDF)</button></div><p class="note" id="npmsg"></p>
    <h3>Detalle por empleado</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(440px,1fr));gap:12px;max-width:1240px">
    ${L.map(x=>`<div class="box" style="margin:0"><b>${esc(x.e.nom)}</b> <small>${esc(x.e.id)} · salario ${fm(x.e.sal)}${x.e.tipo==='integral'?' (integral)':''}</small>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px"><div><h4 style="margin:4px 0">Devengos</h4>${tb(x.dv,['Total devengado',x.dev])}</div><div><h4 style="margin:4px 0">Deducciones</h4>${tb(x.dd,['Total deducciones',x.tded])}</div></div>
      <p style="margin:8px 0 0;text-align:right">Neto a pagar: <b>${fm(x.neto)}</b></p></div>`).join('')}</div>`}
setTimeout(()=>{const o=window.renderNom;if(typeof o!=='function')return;window.renderNom=async function(...a){const r=await o.apply(this,a);try{if(VIEW==='nomina')npRender()}catch(e){console.log('nompago',e)}return r}},0);
/* ---------- PDF ---------- */
function npPagina(doc,x){const W=doc.internal.pageSize.getWidth(),M=16,mon=v=>fm(v);let y=18;
  doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text(String(S.cfg.razon||FICHA.razon||'').toUpperCase(),M,y);
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('NIT '+(S.cfg.nit||'')+(S.cfg.dv?'-'+S.cfg.dv:''),M,y+5);
  doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text('Comprobante de pago de nómina',W-M,y,{align:'right'});
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Periodo: '+npPeriodo(),W-M,y+5,{align:'right'});
  y+=11;doc.setDrawColor(68,86,168);doc.setLineWidth(0.6);doc.line(M,y,W-M,y);y+=7;
  const dato=(t,v,xx,yy)=>{doc.setFont('helvetica','bold');doc.text(t,xx,yy);doc.setFont('helvetica','normal');doc.text(String(v||''),xx+30,yy)};
  doc.setFontSize(9);dato('Empleado',x.e.nom,M,y);dato('Identificación',x.e.id,W/2+4,y);y+=5.5;
  dato('Cargo',x.e.cargo||'',M,y);dato('Salario básico',mon(x.e.sal)+(x.e.tipo==='integral'?' (integral)':''),W/2+4,y);y+=5.5;
  dato('Días liquidados',x.dias,M,y);dato('Fecha de ingreso',x.e.ing||'Pendiente',W/2+4,y);y+=9;
  const col=(tit,A,tot,xx,w)=>{let yy=y;doc.setFillColor(232,236,248);doc.rect(xx,yy-4.5,w,6.5,'F');doc.setFont('helvetica','bold');doc.text(tit,xx+2,yy);doc.text('Valor',xx+w-2,yy,{align:'right'});yy+=6.5;doc.setFont('helvetica','normal');
    for(const [t,v] of A){const ls=doc.splitTextToSize(t,w-34);doc.text(ls,xx+2,yy);doc.text(mon(v),xx+w-2,yy,{align:'right'});yy+=5*ls.length}
    doc.setDrawColor(180);doc.setLineWidth(0.2);doc.line(xx,yy-3,xx+w,yy-3);doc.setFont('helvetica','bold');doc.text(tot[0],xx+2,yy+1.5);doc.text(mon(tot[1]),xx+w-2,yy+1.5,{align:'right'});return yy+1.5};
  const w=(W-2*M-8)/2,y1=col('Devengos',x.dv,['Total devengado',x.dev],M,w),y2=col('Deducciones',x.dd,['Total deducciones',x.tded],M+w+8,w);y=Math.max(y1,y2)+10;
  doc.setFillColor(68,86,168);doc.rect(M,y-6,W-2*M,10,'F');doc.setTextColor(255);doc.setFontSize(11);doc.setFont('helvetica','bold');doc.text('NETO A PAGAR',M+3,y);doc.text(mon(x.neto),W-M-3,y,{align:'right'});doc.setTextColor(0);y+=10;
  doc.setFontSize(8);doc.setFont('helvetica','normal');
  doc.text(doc.splitTextToSize(`Aportes que paga la empresa por este empleado en el mes (no se descuentan): salud ${x.exo?'exonerada (art. 114-1 E.T.)':mon(x.ap.salud)}, pensión ${mon(x.ap.pen)}, ARL ${mon(x.ap.arl)}, caja de compensación ${mon(x.ap.caja)}${x.ap.icbf||x.ap.sena?`, ICBF ${mon(x.ap.icbf)}, SENA ${mon(x.ap.sena)}`:''}. IBC de seguridad social: ${mon(x.ibc)}.`,W-2*M),M,y);y+=22;
  doc.setDrawColor(0);doc.setLineWidth(0.3);doc.line(M,y,M+70,y);doc.line(W-M-70,y,W-M,y);doc.setFontSize(8.5);doc.text('Firma empleador',M,y+4.5);doc.text('Recibí conforme: '+x.e.nom,W-M-70,y+4.5);
  doc.setFontSize(7);doc.setTextColor(120);doc.text('Generado con Contablemente App. Este soporte no reemplaza el documento soporte de pago de nómina electrónica ante la DIAN.',M,doc.internal.pageSize.getHeight()-10);doc.setTextColor(0)}
/* Tarea 192: el PDF se arma y se descarga también en solo lectura (no escribe datos).
   Si la descarga de la app no está o falla, se usa la descarga directa del navegador; si cdnjs no responde, jsPDF se trae de jsDelivr. */
const JSPDF2='https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
function npAviso(t){const m=$('#npmsg');if(m)m.textContent=t;try{st(t)}catch(e){}}
async function npJsPDF(){if(window.jspdf)return true;try{await loadJS(JSPDF)}catch(e){}if(!window.jspdf){try{await loadJS(JSPDF2)}catch(e){}}return!!window.jspdf}
function npBajarDirecto(nombre,blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
async function npPDF(L,nombre){if(!L.length){npAviso('No hay pagos para armar el PDF en este mes.');return}
  try{npAviso('Preparando el PDF…');if(!(await npJsPDF())){npAviso('No se pudo cargar el generador de PDF. Revise la conexión e intente de nuevo.');return}
    const doc=new window.jspdf.jsPDF({unit:'mm',format:'letter'});L.forEach((x,i)=>{if(i)doc.addPage();npPagina(doc,x)});
    const fn=nombre.replace(/[\\/:*?"<>|]/g,'')+'.pdf',blob=doc.output('blob'),ok=`PDF entregado: ${fn} (${L.length} ${L.length===1?'soporte':'soportes'}).`;
    const dl=await claude.use('downloads').catch(()=>null);
    if(dl){try{await dl.save({filename:fn,data:blob});npAviso(ok);return}catch(x){if(x&&x.code==='declined'){npAviso('Descarga cancelada.');return}}}
    npBajarDirecto(fn,blob);npAviso(ok)}
  catch(e){npAviso('No se pudo armar el PDF: '+(e&&e.message||e))}}
setTimeout(()=>{if(typeof ROID!=='undefined')ROID.add('nppdfall');if(typeof ROK!=='undefined'&&!ROK.includes('nppdf'))ROK.push('nppdf')},0);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nppdf],#nppdfall');if(!b)return;const L=npLista(),per=S.anio+'-'+mm(MESV);
  if(b.id==='nppdfall')npPDF(L,`Soportes de pago nómina ${per}`);else{const x=L[+b.dataset.nppdf];if(x)npPDF([x],`Soporte de pago ${per} ${x.e.nom}`)}});

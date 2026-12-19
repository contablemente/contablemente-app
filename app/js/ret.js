/* Contablemente App · Retenciones en compras (tareas 10 y 11).
   Retención en la fuente de renta: concepto por proveedor (o por factura), base mínima en UVT según la fecha de la factura
   y tarifa según persona jurídica o natural y declarante. ReteICA: tarifa por mil de la actividad del proveedor y base mínima
   del municipio del RUT. Solo se calcula si la empresa es agente de retención. Todo se puede corregir a mano por factura.
   Datos: data/retencion.json (UVT, periodos del Decreto 572 de 2025, conceptos, bases municipales, normas y fuentes).
   Reglas guardadas con las de codificación (PUC.rt): ter[dir|nit] = {per,dec,con,ica,no}; doc[k] = {con,rf,ri}. */
let RETD=null,RETP=null;const RT={mes:0};
function loadRet(){if(RETD)return Promise.resolve(RETD);
  if(!RETP)RETP=fetch('data/retencion.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(a=>{RETD=a;return a}).catch(()=>{RETP=null;return null});
  return RETP}
const rtC=()=>{if(!PUC.rt)PUC.rt={ter:{},doc:{}};if(!PUC.rt.ter)PUC.rt.ter={};if(!PUC.rt.doc)PUC.rt.doc={};return PUC.rt};
const retAg=()=>calC().resp.includes('07');
const retIcaAg=()=>!!calC().retica;
const esPJ=nit=>{const n=String(nit||'').replace(/\D/g,'');return n.length===9&&/^[89]/.test(n)};
function uvtDe(f){const y=String(f).slice(0,4),U=RETD.uvt;if(U[y])return U[y].v;const ks=Object.keys(U).sort();return U[y<ks[0]?ks[0]:ks[ks.length-1]].v}
const uvtFalta=f=>!RETD.uvt[String(f).slice(0,4)];
const perDe=f=>RETD.periodos.find(p=>f>=p.de&&f<=p.ha)||RETD.periodos[RETD.periodos.length-1];
const conDe=id=>RETD.conceptos.find(c=>c.id===id);
/* concepto sugerido por la cuenta del gasto o costo con que se codificó la factura */
function conSug(d){const C=ctas(d),s=String(C.modo==='prod'?((C.ls.find(x=>x.s)||{}).s||''):C.s||'');if(!s)return'';const p=s.slice(0,4);
  if(['5110','5210','7210','7310'].includes(p))return'honorarios';
  if(['5120','5220'].includes(p))return'arr_inmuebles';
  if(['5155','5255'].includes(p))return'hotel';
  if(['5135','5235','5145','5245','5150','5250','7235','7335','7345'].includes(p))return'servicios';
  if(/^(14|15|61|62|71)/.test(s)||['5195','5295'].includes(p))return'compras';
  if(['5115','5215','5105','5205','5160','5260','5165','5265','5305','5315'].includes(p))return'na';
  return''}
const terR=d=>rtC().ter[tkey(d)]||{};
function retRow(d){if(!RETD||d.dir!=='c')return null;const T=terR(d),O=rtC().doc[d.k]||{},sg=d.neg?-1:1;
  const per=T.per||(esPJ(d.nit)?'PJ':'PN'),dec=T.dec===undefined?true:!!T.dec,sug=conSug(d),cid=T.no?'na':(O.con||T.con||sug),c=cid?conDe(cid):null;
  const r={d,per,dec,cid,sug,c,base:d.sub,uvt:uvtDe(d.f),pe:perDe(d.f),rf:0,bmin:0,tar:0,falta:!c,ri:0,rimin:0,ica:T.ica,mun:munCal(),man:{rf:O.rf!==undefined&&O.rf!==null,ri:O.ri!==undefined&&O.ri!==null}};
  if(c){r.bmin=(c.b[r.pe.t]||0)*r.uvt;r.tar=c.id==='honorarios'?(per==='PJ'?c.tpj:c.tpn):(dec?c.td:c.tn);r.rf=r.base>=r.bmin&&r.tar?Math.round(r.base*r.tar/100):0}
  const M=RETD.ica[r.mun];r.M=M;
  if(retIcaAg()&&M&&!T.no){const tipo=c?c.tipo:'b';r.rimin=(tipo==='s'?M.bs:M.bc)*r.uvt;if(T.ica===undefined||T.ica===null||T.ica==='')r.rifalta=true;else r.ri=r.base>=r.rimin?Math.round(r.base*(+T.ica)/1000):0}
  if(r.man.rf)r.rf=+O.rf;if(r.man.ri)r.ri=+O.ri;
  if(!retAg()&&!r.man.rf)r.rf=0;if(!retIcaAg()&&!r.man.ri)r.ri=0;r.riv=O.riv!==undefined&&O.riv!==null?+O.riv:0;r.rivs=sg*r.riv;
  r.rfs=sg*r.rf;r.ris=sg*r.ri;return r}
/* líneas para el asiento sugerido de la factura (xml.js) */
function retAsiento(d){if(d.dir!=='c')return[];const O=rtC().doc[d.k]||{},man=['rf','ri','riv'].some(f=>O[f]!==undefined&&O[f]!==null);
  if(!RETD){if(!man)return[];const CT=rcCtas(),L=[];if(+O.rf)L.push({cta:CT.rfc,det:'Retención en la fuente',val:+O.rf});if(+O.ri)L.push({cta:CT.ric,det:'ReteICA',val:+O.ri});if(+O.riv)L.push({cta:CT.rivc,det:'ReteIVA practicada',val:+O.riv});return L}if(!retAg()&&!retIcaAg()&&!man)return[];const r=retRow(d);if(!r)return[];const L=[],CT=rcCtas();
  if(r.rf&&r.c&&r.c.cta)L.push({cta:r.c.cta,det:'Retención en la fuente: '+r.c.n,val:r.rf});
  else if(r.rf)L.push({cta:CT.rfc,det:'Retención en la fuente',val:r.rf});
  if(r.ri)L.push({cta:r.M?r.M.cta:CT.ric,det:'ReteICA'+(r.M?' '+r.M.n:''),val:r.ri});
  if(r.riv)L.push({cta:CT.rivc,det:'ReteIVA practicada',val:r.riv});return L}

function renderRet(){if(VIEW!=='ret'||!S||!S.cfg||!$('#v-ret'))return;
  if(!RETD||!CALD){$('#rethead').textContent='Cargando tablas de retención…';Promise.all([loadRet(),loadCal()]).then(([a,b])=>{if(a&&b)renderRet();else $('#rethead').textContent='No se pudieron cargar las tablas. Revise la conexión y vuelva a abrir esta vista.'});return}
  const mes=RT.mes||MESV,mc=munCal(),M=RETD.ica[mc],ag=retAg(),agi=retIcaAg();
  $('#retmes').innerHTML=MES.slice(1).map((n,i)=>`<option value="${i+1}"${i+1===mes?' selected':''}>${n} ${S.anio}</option>`).join('');
  $('#retform').innerHTML=`<label class="chkl"><input type="checkbox" id="retag"${ag?' checked':''}> Es agente de retención en la fuente (RUT, responsabilidad 07)</label>
    <label class="chkl"><input type="checkbox" id="retica"${agi?' checked':''}${M?'':' disabled'}> Es agente de retención de ICA${M?' en '+esc(M.n):''}</label>`;
  const w=[];if(!ag&&!agi)w.push('La empresa no está marcada como agente de retención: no se calcula ninguna retención. Márquela arriba si lo es.');
  if((FICHA.regimen||'simple')==='simple'&&(ag||agi))w.push('La empresa está en el régimen SIMPLE: según el artículo 911 del ET y el artículo 1.5.8.3.1 del DUR 1625 de 2016, no practica retención en la fuente de renta ni de ICA, salvo en pagos laborales. Revise si de verdad debe retener.');
  if(agi&&!M)w.push('El municipio del RUT no tiene bases de reteICA cargadas: la reteICA no se calcula.');
  if(M&&M.rev&&agi)w.push(`Las bases y tarifas de ${M.n} están por confirmar con la norma oficial.`);
  if(uvtFalta(S.anio+'-01-01'))w.push(`No hay UVT cargada para ${S.anio}: se usa la del año más cercano.`);
  $('#retwarn').textContent=w.join(' ');
  const pe=perDe(`${S.anio}-${String(mes).padStart(2,'0')}-15`);
  $('#rethead').innerHTML=`UVT ${S.anio}: <b>${fm(uvtDe(S.anio+'-06-01'))}</b> · Bases de ${MES[mes]}: ${esc(pe.n)}${(()=>{const p2=perDe(`${S.anio}-${String(mes).padStart(2,'0')}-28`),p1=perDe(`${S.anio}-${String(mes).padStart(2,'0')}-01`);return p1!==p2?'. Ojo: en este mes cambian las bases; cada factura usa las de su fecha.':''})()}`;
  const docs=XD.docs.filter(d=>d.dir==='c'&&d.m===mes),R=docs.map(retRow),ops=sel=>`<option value="">${'Elija el concepto'}</option>`+RETD.conceptos.map(c=>`<option value="${c.id}"${c.id===sel?' selected':''}>${esc(c.n)}</option>`).join('');
  /* proveedores del mes */
  const P=new Map();for(const r of R){const k=tkey(r.d);if(!P.has(k))P.set(k,{k,r,n:0,base:0,rf:0,ri:0,falta:0});const p=P.get(k);p.n++;p.base+=r.d.neg?-r.base:r.base;p.rf+=r.rfs;p.ri+=r.ris;if(r.falta||r.rifalta)p.falta++}
  let h=`<tr><th>NIT</th><th>Proveedor</th><th class="n">Facturas</th><th class="n">Base</th><th>Persona</th><th>Declara renta</th><th>Concepto de retención</th>${agi&&M?'<th>Tarifa ICA (por mil)</th>':''}<th>No retener</th><th class="n">Retención</th>${agi&&M?'<th class="n">ReteICA</th>':''}</tr>`;
  for(const p of [...P.values()].sort((a,b)=>(b.falta>0)-(a.falta>0)||b.base-a.base)){const T=rtC().ter[p.k]||{},r=p.r,k=esc(p.k);
    h+=`<tr><td>${esc(r.d.nit)}</td><td>${esc(r.d.nom)}</td><td class="n">${p.n}</td><td class="n">${fm(p.base)}</td>
      <td><select data-rt="${k}" data-f="per"><option value="PJ"${r.per==='PJ'?' selected':''}>Jurídica</option><option value="PN"${r.per==='PN'?' selected':''}>Natural</option></select></td>
      <td><select data-rt="${k}" data-f="dec"><option value="1"${r.dec?' selected':''}>Sí</option><option value="0"${r.dec?'':' selected'}>No</option></select></td>
      <td class="${T.no||T.con||r.sug?'':'dif'}"><select data-rt="${k}" data-f="con"${T.no?' disabled':''}>${ops(T.con||'')}</select>${!T.con&&r.sug?`<small class="legend" style="display:block">Sugerido por la cuenta: ${esc(conDe(r.sug).n)}</small>`:''}</td>
      ${agi&&M?`<td class="${T.no||(T.ica!==undefined&&T.ica!==null&&T.ica!=='')?'':'dif'}"><input class="v" style="min-width:80px" inputmode="decimal" data-rt="${k}" data-f="ica" value="${T.ica===undefined||T.ica===null?'':esc(String(T.ica).replace('.',','))}" placeholder="Ej. 9,66"${T.no?' disabled':''}></td>`:''}
      <td><input type="checkbox" data-rt="${k}" data-f="no"${T.no?' checked':''} title="Autorretenedor, régimen SIMPLE u otra razón para no retener"></td>
      <td class="n">${fm(p.rf)}</td>${agi&&M?`<td class="n">${fm(p.ri)}</td>`:''}</tr>`}
  if(!P.size)h+=`<tr><td colspan="11" class="legend">No hay facturas de compra cargadas para ${MES[mes]} de ${S.anio}.</td></tr>`;
  $('#retter').innerHTML=h;
  /* facturas del mes */
  let f=`<tr><th>Fecha</th><th>Prefijo-folio</th><th>Proveedor</th><th class="n">Base</th><th>Concepto</th><th class="n">Base mínima</th><th class="n">Tarifa</th><th class="n">Retención</th>${agi&&M?'<th class="n">ReteICA</th>':''}<th class="n">En el XML</th><th></th></tr>`;
  const sum={b:0,rf:0,ri:0,x:0};
  for(const r of R.sort((a,b)=>String(a.d.f).localeCompare(String(b.d.f)))){const d=r.d,O=rtC().doc[d.k]||{},sg=d.neg?-1:1,ed=RT.ed===d.k;sum.b+=sg*r.base;sum.rf+=r.rfs;sum.ri+=r.ris;sum.x+=sg*(d.ret||0);
    const cn=r.c?r.c.n:'Sin concepto',bajo=r.c&&r.base<r.bmin;
    f+=`<tr${ed?' style="background:var(--skybg)"':''}><td>${esc(d.f)}</td><td>${esc(d.pf)}${d.neg?' <small class="legend">(nota crédito)</small>':''}</td><td>${esc(d.nom)}</td><td class="n">${fm(sg*r.base)}</td>
      <td class="${r.falta?'dif':''}">${ed?`<select data-rtd="${esc(d.k)}" data-f="con"><option value="">Como el proveedor</option>${RETD.conceptos.map(c=>`<option value="${c.id}"${c.id===O.con?' selected':''}>${esc(c.n)}</option>`).join('')}</select>`:esc(cn)+(O.con?' <small class="legend">(ajustado)</small>':'')}${r.c&&r.c.nota&&r.rf?`<small class="legend" style="display:block">${esc(r.c.nota)}</small>`:''}</td>
      <td class="n">${r.c?fm(r.bmin):''}</td><td class="n">${r.c?String(r.tar).replace('.',',')+' %':''}</td>
      <td class="n">${ed?`<input class="v" style="min-width:90px" inputmode="numeric" data-rtd="${esc(d.k)}" data-f="rf" value="${O.rf!==undefined&&O.rf!==null?O.rf:''}" placeholder="${r.rf}">`:fm(r.rfs)+(r.man.rf?' <small class="legend">(a mano)</small>':bajo&&ag?' <small class="legend">(bajo la base)</small>':'')}</td>
      ${agi&&M?`<td class="n${r.rifalta&&!r.man.ri?' dif':''}">${ed?`<input class="v" style="min-width:90px" inputmode="numeric" data-rtd="${esc(d.k)}" data-f="ri" value="${O.ri!==undefined&&O.ri!==null?O.ri:''}" placeholder="${r.ri}">`:r.rifalta&&!r.man.ri?'Falta tarifa':fm(r.ris)+(r.man.ri?' <small class="legend">(a mano)</small>':'')}</td>`:''}
      <td class="n">${d.ret?fm(sg*d.ret):''}</td>
      <td>${ed?`<button class="sm" data-rted="">Listo</button>${O.con||r.man.rf||r.man.ri?` <button class="sm" data-rtdel="${esc(d.k)}">Quitar ajuste</button>`:''}`:`<button class="sm" data-rted="${esc(d.k)}">Corregir</button>`}</td></tr>`}
  f+=`<tr class="tot"><td colspan="3">Total (${R.length} facturas)</td><td class="n">${fm(sum.b)}</td><td colspan="3"></td><td class="n">${fm(sum.rf)}</td>${agi&&M?`<td class="n">${fm(sum.ri)}</td>`:''}<td class="n">${fm(sum.x)}</td><td></td></tr>`;
  $('#retdocs').innerHTML=f;
  /* resumen por concepto */
  const G=new Map();for(const r of R){if(!r.rfs&&!r.c)continue;const k=r.c?r.c.id:'';if(!G.has(k))G.set(k,{n:r.c?r.c.n:'Sin concepto',cta:r.c?r.c.cta:'',b:0,rf:0,q:0});const g=G.get(k);if(r.rfs){g.b+=r.d.neg?-r.base:r.base;g.rf+=r.rfs;g.q++}}
  let s=`<tr><th>Concepto</th><th>Cuenta</th><th class="n">Facturas con retención</th><th class="n">Base</th><th class="n">Retención</th></tr>`;
  for(const g of [...G.values()].filter(g=>g.q))s+=`<tr><td>${esc(g.n)}</td><td>${esc(g.cta)} ${esc(pucName(g.cta))}</td><td class="n">${g.q}</td><td class="n">${fm(g.b)}</td><td class="n">${fm(g.rf)}</td></tr>`;
  s+=`<tr class="tot"><td colspan="4">Retención en la fuente del mes</td><td class="n">${fm(sum.rf)}</td></tr>`;
  if(agi&&M)s+=`<tr class="tot"><td colspan="4">ReteICA ${esc(M.n)} del mes</td><td class="n">${fm(sum.ri)}</td></tr>`;
  $('#retres').innerHTML=s;if(typeof renderHead==='function')renderHead();
  const nf=R.filter(r=>r.falta).length,nfi=R.filter(r=>r.rifalta&&!r.man.ri).length;
  $('#retstat').textContent=R.length?(nf||nfi?[nf?`${nf} factura${nf>1?'s':''} sin concepto`:'',nfi?`${nfi} sin tarifa de ICA`:''].filter(Boolean).join(' · ')+'. Complete los proveedores marcados en rosa.':'Todas las facturas del mes tienen concepto'+(agi&&M?' y tarifa de ICA.':'.')):'';
  $('#retsrc').innerHTML=`Tablas verificadas el ${fCorta(RETD.verif)}. UVT ${Object.entries(RETD.uvt).map(([y,u])=>`${y}: ${fm(u.v)} (${esc(u.norma)})`).join('; ')}. Bases y tarifas según la fecha de la factura: ${RETD.periodos.slice(1).map(p=>`del ${fCorta(p.de)}${p.ha<'2099'?' al '+fCorta(p.ha):' en adelante'}, ${esc(p.n)}`).join('; ')}. Fuentes: ${RETD.fuentes.map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.n)}</a>`).join(' · ')}.${M?` ReteICA ${esc(M.n)}: ${esc(M.norma)}. ${esc(M.nota)}${M.fuente?` <a href="${esc(M.fuente)}" target="_blank" rel="noopener noreferrer">Fuente</a>.`:''}`:''} La base es el subtotal antes de IVA. Si una norma cambia, prevalece la norma; corrija la factura a mano.`}
const numIn=v=>{const t=String(v).trim().replace(/\./g,'').replace(',','.');return t===''?null:(isFinite(+t)?+t:null)};
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#v-ret'))return;
  if(t.id==='retmes'){RT.mes=+t.value;renderRet();return}
  if(t.id==='retag'){const C=calC();C.resp=C.resp.filter(x=>x!=='07');if(t.checked){C.resp.push('07');C.resp.sort()}persist();setTimeout(renderRet,0);return}
  if(t.id==='retica'){calC().retica=t.checked;persist();setTimeout(renderRet,0);return}
  if(t.dataset.rt!==undefined){const R=rtC(),T=R.ter[t.dataset.rt]||(R.ter[t.dataset.rt]={}),f=t.dataset.f;
    if(f==='no')T.no=t.checked;else if(f==='dec')T.dec=t.value==='1';else if(f==='ica'){const v=String(t.value).trim().replace(',','.');if(v===''||!isFinite(+v))delete T.ica;else T.ica=+v}else if(t.value)T[f]=t.value;else delete T[f];
    savePuc();setTimeout(renderRet,0);return}
  if(t.dataset.rtd!==undefined){const R=rtC(),O=R.doc[t.dataset.rtd]||(R.doc[t.dataset.rtd]={}),f=t.dataset.f;
    if(f==='con'){if(t.value)O.con=t.value;else delete O.con}else{const v=numIn(t.value);if(v===null)delete O[f];else O[f]=Math.round(v)}
    if(!Object.keys(O).length)delete R.doc[t.dataset.rtd];savePuc();setTimeout(renderRet,0);return}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#v-ret button');if(!b)return;
  if(b.dataset.rted!==undefined){RT.ed=b.dataset.rted||null;renderRet();return}
  if(b.dataset.rtdel!==undefined){delete rtC().doc[b.dataset.rtdel];RT.ed=null;savePuc();setTimeout(renderRet,0);return}});
loadRet();
/* tarea 12: autorretención especial de renta (DUR 1.2.6.6 y 1.2.6.8). Base: ingresos del mes (facturas emitidas, notas
   crédito restan), cada documento con la tabla vigente en su fecha. Tarifa por el CIIU principal del RUT; base y tarifa
   se pueden corregir a mano por mes. Asiento sugerido: débito 135515, crédito 236575. */
let ARD=null,ARP=null;
function loadAR(){if(ARD)return Promise.resolve(ARD);if(!ARP)ARP=fetch('data/autoret.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(a=>{ARD=a;return a}).catch(()=>{ARP=null;return null});return ARP}
const arC=()=>{const F=S.cfg;if(!F.ar)F.ar={on:false,man:{}};if(!F.ar.man)F.ar.man={};return F.ar};
const ciiuP=()=>String(S.cfg.ciiu||'').replace(/\D/g,'').padStart(4,'0').slice(-4);
function arTar(t){const c=ciiuP();const T=ARD&&ARD[t];return T&&T[c]!==undefined?T[c]:null}
function arMes(m){const C=arC(),M=C.man[m]||{},o={m,b:{d572:0,ant:0},src:'',n:0};
  const L=((S.dian&&S.dian.docs)||[]).filter(x=>x.m===m&&!x.x&&x.e);
  if(L.length){o.src='listado';for(const x of L){o.n++;o.b[perDe(x.f).t]+=(x.neg?-1:1)*x.b}}
  else{const X=XD.docs.filter(d=>d.m===m&&d.dir==='v'&&!norm(d.t).includes('soporte'));if(X.length)o.src='xml';for(const d of X){o.n++;o.b[perDe(d.f).t]+=(d.neg?-1:1)*d.sub}}
  const t1=arTar('d572'),t0=arTar('ant');o.base=o.b.d572+o.b.ant;
  o.calc=(t1===null||t0===null)?null:Math.round(o.b.d572*t1/100+o.b.ant*t0/100);
  o.tar=o.b.ant&&!o.b.d572?t0:t1;
  if(M.base!==undefined&&M.base!==null){o.base=M.base;o.calc=o.tar===null?null:Math.round(M.base*o.tar/100);o.mb=1}
  if(M.tar!==undefined&&M.tar!==null){o.tar=M.tar;o.calc=Math.round(o.base*M.tar/100);o.mt=1}
  o.val=o.calc;return o}
function renderAR(){if(VIEW!=='autoret'||!S||!S.cfg||!$('#v-autoret'))return;
  if(!ARD||!RETD){$('#arhead').textContent='Cargando la tabla de tarifas…';Promise.all([loadAR(),loadRet()]).then(([a,b])=>{if(a&&b)renderAR();else $('#arhead').textContent='No se pudo cargar la tabla. Revise la conexión y vuelva a abrir esta vista.'});return}
  const C=arC(),c=ciiuP(),t1=arTar('d572'),t0=arTar('ant');
  $('#arform').innerHTML=`<label class="chkl"><input type="checkbox" id="aron"${C.on?' checked':''}> Es autorretenedora especial de renta</label>`;
  $('#arhead').innerHTML=`Actividad principal del RUT (casilla 46): <b>${S.cfg.ciiu?esc(c):'sin definir'}</b>${t1!==null?` · Tarifa ${String(t1).replace('.',',')} % (Decreto 572 de 2025)${t0!==null&&t0!==t1?` · ${String(t0).replace('.',',')} % entre el 08-may-2026 y el 30-jun-2026`:''}`:S.cfg.ciiu?' · el código no está en la tabla: escriba la tarifa a mano en cada mes':''}`;
  const w=[];if(!C.on)w.push('Marque la casilla si la empresa es autorretenedora: '+ARD.quien);if(!S.cfg.ciiu)w.push('Cargue el RUT en Configuración > RUT y responsabilidades para tomar la actividad principal.');
  $('#arwarn').textContent=w.join(' ');
  let h=`<tr><th>Mes</th><th>Fuente</th><th class="n">Documentos</th><th class="n">Base (ingresos)</th><th class="n">Tarifa</th><th class="n">Autorretención</th><th>Corregir base</th><th>Corregir tarifa (%)</th></tr>`;let tb=0,tv=0;
  for(let m=1;m<=12;m++){const o=arMes(m),M=C.man[m]||{};if(C.on&&o.val){tb+=o.base;tv+=o.val}
    h+=`<tr${m===MESV?' style="background:var(--skybg);font-weight:700"':''}><td>${MES[m]}</td><td class="legend">${o.src==='listado'?'Listado DIAN':o.src==='xml'?'XML cargados':'Sin datos'}</td><td class="n">${o.n||''}</td><td class="n">${fm(o.base)}${o.mb?' <small class="legend">(a mano)</small>':''}</td><td class="n">${o.tar===null?'<span class="dif">Falta</span>':String(o.b.ant&&o.b.d572&&!o.mt?t1+' y '+t0:o.tar).replace(/\./g,',')+' %'}${o.mt?' <small class="legend">(a mano)</small>':''}</td><td class="n">${C.on?(o.val===null?'':fm(o.val)):'<span class="legend">No aplica</span>'}</td>
      <td><input class="v" style="min-width:110px" inputmode="numeric" data-arm="${m}" data-f="base" value="${M.base!==undefined?M.base:''}" placeholder="${Math.round(o.b.d572+o.b.ant)}"></td><td><input class="v" style="min-width:70px" inputmode="decimal" data-arm="${m}" data-f="tar" value="${M.tar!==undefined?String(M.tar).replace('.',','):''}" placeholder="${o.tar===null?'':String(o.tar).replace('.',',')}"></td></tr>`}
  h+=`<tr class="tot"><td colspan="3">Total ${S.anio}</td><td class="n">${fm(tb)}</td><td></td><td class="n">${fm(tv)}</td><td colspan="2"></td></tr>`;
  $('#artab').innerHTML=h;
  const o=arMes(MESV);$('#arasi').innerHTML=C.on&&o.val?`<tr><th>Cuenta</th><th>Detalle</th><th class="n">Débito</th><th class="n">Crédito</th></tr><tr><td>135515 ${esc(pucName('135515'))}</td><td>Autorretención especial de ${MES[MESV]}</td><td class="n">${fm(o.val)}</td><td></td></tr><tr><td>236575 ${esc(pucName('236575'))}</td><td>Autorretención especial de ${MES[MESV]}</td><td></td><td class="n">${fm(o.val)}</td></tr>`:`<tr><td class="legend">Sin autorretención para ${MES[MESV]}.</td></tr>`;
  $('#arsrc').innerHTML=`Tabla verificada el ${fCorta(ARD.verif)}. ${esc(ARD.norma.d572)}; entre el 08-may-2026 y el 30-jun-2026 rigió la tabla anterior (${esc(ARD.norma.ant)}) por la suspensión del Consejo de Estado. Cada documento usa la tabla de su fecha. Fuentes: ${ARD.fuentes.map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.n)}</a>`).join(' · ')}. La base sale del listado DIAN del mes (o de los XML si no hay listado); incluya a mano otros ingresos que no estén facturados.`}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#v-autoret'))return;const C=arC();
  if(t.id==='aron'){C.on=t.checked;persist();setTimeout(renderAR,0);return}
  if(t.dataset.arm){const m=+t.dataset.arm,M=C.man[m]||(C.man[m]={}),f=t.dataset.f,v=f==='tar'?(()=>{const s=String(t.value).trim().replace(',','.');return s===''||!isFinite(+s)?null:+s})():numIn(t.value);
    if(v===null)delete M[f];else M[f]=f==='base'?Math.round(v):v;if(!Object.keys(M).length)delete C.man[m];persist();setTimeout(renderAR,0)}});
loadAR();

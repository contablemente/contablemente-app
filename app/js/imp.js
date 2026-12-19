/* Tareas 39, 40 y 45: borradores del 300 (IVA) y del 350 (retención en la fuente) y resumen de impuestos del periodo.
   Formularios vigentes en 2026: 300 de la Resolución DIAN 000019 de 2020 (compilada en la Resolución 000227 de 2025, art. 1.2.2.18)
   y 350 de la Resolución DIAN 000031 de 2024 (art. 1.2.2.26). Los borradores van por concepto: el contador pasa cada valor
   al renglón del formulario en el portal de la DIAN y revisa. La app no presenta ni paga nada. */
const IMPF={f300:'Formulario 300 de la Resolución DIAN 000019 de 2020, compilado en el art. 1.2.2.18 de la Resolución 000227 de 2025.',f350:'Formulario 350 de la Resolución DIAN 000031 de 2024 (vigente desde el 1 de agosto de 2024), compilado en el art. 1.2.2.26 de la Resolución 000227 de 2025.'};
let IMPV={per:0,mes:0};
const impC=()=>{const F=S.cfg;if(!F.imp)F.imp={sfa:{},aj:{}};if(!F.imp.sfa)F.imp.sfa={};if(!F.imp.aj)F.imp.aj={};return F.imp};
/* periodos del IVA: bimestral (6) o cuatrimestral (3) según el calendario */
const ivaPer=()=>{const C=calC(),s=(FICHA.regimen||'simple')==='simple';if(s)return'a';return C.ivaPer==='c'?'c':'b'};
const perMeses=(p,k)=>p==='a'?[1,2,3,4,5,6,7,8,9,10,11,12]:p==='c'?[4*k-3,4*k-2,4*k-1,4*k]:[2*k-1,2*k];
const perDeMes=(p,m)=>p==='a'?1:p==='c'?Math.ceil(m/4):Math.ceil(m/2);
const ML=m=>(typeof MESL!=='undefined'&&MESL[m])||MES[m];
const perNom=(p,k)=>{if(p==='a')return 'Año '+S.anio;const M=perMeses(p,k);return ML(M[0])+' a '+ML(M[M.length-1])+' de '+S.anio};
/* movimiento del libro por cuenta en varios meses, sin tocar el libro abierto */
async function libMov(ms){const n=S.cfg.nit,a=S.anio,T=new Map();
  for(const m of ms){let d=null;try{d=db?await dget(LDP(n,a,m)):lsGet(LLS(n,a,m))}catch(e){}let C=[];try{C=d&&d.comps?JSON.parse(d.comps):[]}catch(e){}
    for(const c of C){if(c.anu)continue;for(const l of c.l||[]){const k=String(l[0]||'');if(!k)continue;const o=T.get(k)||{d:0,c:0};o.d+=+l[2]||0;o.c+=+l[3]||0;T.set(k,o)}}}
  return T}
const sumPre=(T,pre,lado)=>{let s=0;for(const[k,o]of T)if(pre.some(p=>k.startsWith(p)))s+=lado==='c'?o.c-o.d:o.d-o.c;return rr2(s)};
/* documentos del periodo: listado DIAN si hay, si no las facturas XML */
function ivaDocs(ms){const L=((S.dian&&S.dian.docs)||[]).filter(x=>ms.includes(x.m)&&!x.x);
  const AK=ivaActSet();if(L.length)return{src:'listado DIAN',D:L.map(x=>({v:!!x.e,ds:norm(x.t).includes('soporte'),neg:!!x.neg,b:+x.b||0,iva:+x.iva||0,act:!x.e&&AK.has(String(x.k).slice(0,20))}))};
  const X=XD.docs.filter(d=>d.y===S.anio&&ms.includes(d.m));return{src:X.length?'facturas XML':'',D:X.map(d=>({v:d.dir==='v',ds:norm(d.t).includes('soporte'),neg:!!d.neg,b:+d.sub||0,iva:+d.iva||0,act:ivaActDoc(d)}))}}
/* facturas de compra codificadas a cuentas 15: su IVA no es descontable (va al costo del activo) */
function ivaActSet(){const s=new Set();const all=XD.docs.concat(typeof lisDocs==='function'?(()=>{try{return lisDocs()}catch(e){return[]}})():[]);for(const d of all)if(typeof ivaActDoc==='function'&&ivaActDoc(d))s.add(String(d.k).slice(0,20));return s}
const tarDe=x=>!x.iva||!x.b?0:Math.abs(x.iva/x.b-0.05)<0.02?5:19;
async function calc300(p,k){const ms=perMeses(p,k),{src,D}=ivaDocs(ms),T=await libMov(ms),r={src,ms};
  const S0=f=>rr2(D.filter(f).reduce((a,x)=>a+x.b,0)),I0=f=>rr2(D.filter(f).reduce((a,x)=>a+x.iva,0));
  r.ing19=S0(x=>x.v&&!x.neg&&tarDe(x)===19);r.ing5=S0(x=>x.v&&!x.neg&&tarDe(x)===5);r.ing0=S0(x=>x.v&&!x.neg&&!x.iva);r.dev=S0(x=>x.v&&x.neg);
  r.ingLib=sumPre(T,['41','42'],'c');r.otrosIng=rr2(Math.max(0,r.ingLib-(r.ing19+r.ing5+r.ing0-r.dev)));
  r.gen19=I0(x=>x.v&&!x.neg&&tarDe(x)===19);r.gen5=I0(x=>x.v&&!x.neg&&tarDe(x)===5);r.genDev=I0(x=>x.v&&x.neg);
  r.cmp19=S0(x=>!x.v&&!x.neg&&tarDe(x)===19);r.cmp5=S0(x=>!x.v&&!x.neg&&tarDe(x)===5);r.cmp0=S0(x=>!x.v&&!x.neg&&!x.iva);r.cmpDev=S0(x=>!x.v&&x.neg);
  r.des19=I0(x=>!x.v&&!x.neg&&!x.act&&tarDe(x)===19);r.des5=I0(x=>!x.v&&!x.neg&&!x.act&&tarDe(x)===5);r.desDev=I0(x=>!x.v&&x.neg&&!x.act);r.ivaAct=I0(x=>!x.v&&x.act&&!x.neg)-I0(x=>!x.v&&x.act&&x.neg);
  r.gen=rr2(r.gen19+r.gen5-r.genDev);r.des=rr2(r.des19+r.des5-r.desDev);
  r.retLib=sumPre(T,['135517'],'d');r.libIva=sumPre(T,['2408'],'c');
  const I=impC(),key=p+k;r.retMan=I.aj['retiva'+key];r.retIva=r.retMan!==undefined&&r.retMan!==0?+r.retMan:r.retLib;r.sfa=+I.sfa[key]||0;r.aj=+I.aj['300'+key]||0;
  r.neto=rr2(r.gen-r.des-r.retIva-r.sfa+r.aj);r.prorr=r.ing0>0&&r.des>0;return r}
/* 350: compras con retención (ret.js), nómina, autorretención y lo que hay en el libro */
async function calc350(m){const T=await libMov([m]),r={m,c:new Map(),rows:[]};
  if(typeof loadRet==='function')try{await loadRet()}catch(e){}
  for(const d of XD.docs.filter(x=>x.y===S.anio&&x.m===m&&x.dir==='c')){const R=typeof retRow==='function'?retRow(d):null;if(!R||!R.c||!R.rfs)continue;
    const k=R.c.n,o=r.c.get(k)||{n:k,b:0,v:0,docs:0};o.b+=(d.neg?-1:1)*R.base;o.v+=R.rfs;o.docs++;r.c.set(k,o)}
  let nom=null;try{if(typeof nomLoad==='function'&&typeof MESV!=='undefined'&&m===MESV){await nomLoad();const L=nomRes();const v=L.reduce((a,x)=>a+x.ret,0);if(v)nom={b:L.reduce((a,x)=>a+x.ibc,0),v}}}catch(e){}
  if(nom)r.c.set('Salarios y pagos laborales (nómina)',{n:'Salarios y pagos laborales (nómina)',b:nom.b,v:nom.v,docs:0});
  r.rows=[...r.c.values()].map(o=>({n:o.n,b:rr2(o.b),v:Math.round(o.v),docs:o.docs}));
  let ar=null;try{if(typeof loadAR==='function'&&arC().on){await loadAR();ar=arMes(m)}}catch(e){}
  r.ar=ar&&ar.val?{b:rr2(ar.base),v:Math.round(ar.val),tar:ar.tar}:null;
  r.reti=XD.docs.filter(x=>x.y===S.anio&&x.m===m&&x.dir==='c').reduce((a,d)=>{const R=typeof retRow==='function'?retRow(d):null;return a+(R?R.ris||0:0)},0);
  r.libRenta=sumPre(T,['2365'],'c');r.libIva=sumPre(T,['2367'],'c');r.libIca=sumPre(T,['2368'],'c');
  r.renta=r.rows.reduce((a,x)=>a+x.v,0);const I=impC();r.aj=+I.aj['350'+m]||0;r.retIvaMan=+I.aj['350iva'+m]||0;
  r.total=Math.round(r.renta+(r.ar?r.ar.v:0)+r.retIvaMan+r.aj);return r}
/* ---------- vistas ---------- */
const impRow=(t,v,src,b)=>`<tr${b?' class="tot"':''}><td>${t}</td><td class="n">${fm(v)}</td><td class="legend">${src||''}</td></tr>`;
const impIn=(k,v,ph)=>`<input class="v" data-impaj="${k}" inputmode="decimal" value="${v?esc(String(v)):''}" placeholder="${ph||'0'}" style="width:130px">`;
async function render300(){if(VIEW!=='f300'||!$('#v-f300')||!S||!S.cfg)return;const p=ivaPer(),n=p==='a'?1:p==='c'?3:6;
  if(!IMPV.per||IMPV.per>n)IMPV.per=perDeMes(p,MESV);
  $('#i3per').innerHTML=Array.from({length:n},(_,i)=>`<option value="${i+1}"${i+1===IMPV.per?' selected':''}>${perNom(p,i+1)}</option>`).join('');
  $('#i3tit').textContent=(p==='a'?'Declaración anual consolidada (régimen SIMPLE): todo el año; el IVA se pagó en los anticipos bimestrales':p==='c'?'Cuatrimestral':'Bimestral')+' · '+perNom(p,IMPV.per)+(p!=='a'&&!calC().ivaPer?' (periodicidad sin definir en el calendario: se usa bimestral)':'');
  if(!calC().resp.includes('48')){$('#i3tab').innerHTML='';$('#i3info').textContent='La empresa no tiene la responsabilidad 48 (IVA) en el RUT. Si es responsable, márquela en Configuración › RUT y responsabilidades.';return}
  const r=await calc300(p,IMPV.per);if(VIEW!=='f300')return;const k=p+IMPV.per;
  $('#i3info').textContent=r.src?`Datos de ${r.src} de ${r.ms.map(ML).join(' y ')}, y del libro diario.`:'No hay listado DIAN ni facturas XML en el periodo.';
  $('#i3tab').innerHTML=`<tr><th>Concepto</th><th class="n">Valor</th><th>De dónde sale</th></tr><tr class="h"><td colspan="3">Ingresos</td></tr>`
    +impRow('Ingresos brutos por operaciones gravadas al 19 %',r.ing19,'Facturas emitidas con IVA del 19 %')+impRow('Ingresos brutos por operaciones gravadas al 5 %',r.ing5,'Facturas emitidas con IVA del 5 %')
    +impRow('Ingresos por operaciones sin IVA (exentas, excluidas o no gravadas)',r.ing0,'Facturas emitidas sin IVA: clasifíquelas en el formulario')
    +impRow('Otros ingresos del libro no facturados',r.otrosIng,`Ingresos 41 y 42 del libro (${fm(r.ingLib)}) menos lo facturado. Revise si van en el 300`)
    +impRow('Devoluciones en ventas',r.dev,'Notas crédito emitidas')
    +`<tr class="h"><td colspan="3">Impuesto generado</td></tr>`+impRow('IVA generado al 19 %',r.gen19)+impRow('IVA generado al 5 %',r.gen5)
    +impRow('IVA de devoluciones en ventas (resta)',r.genDev,'IVA de las notas crédito emitidas')+impRow('Total impuesto generado',r.gen,'',1)
    +`<tr class="h"><td colspan="3">Compras e impuesto descontable</td></tr>`+impRow('Compras y servicios gravados al 19 % (base)',r.cmp19)+impRow('Compras y servicios gravados al 5 % (base)',r.cmp5)
    +impRow('Compras sin IVA',r.cmp0)+impRow('Devoluciones en compras (base)',r.cmpDev,'Notas crédito recibidas')
    +impRow('IVA descontable al 19 %',r.des19)+impRow('IVA descontable al 5 %',r.des5)+impRow('IVA de devoluciones en compras (resta)',r.desDev)+impRow('Total impuestos descontables',r.des,'Antes de prorrateo',1)
    +`<tr class="h"><td colspan="3">Liquidación</td></tr>`+`<tr><td>Retenciones de IVA que le practicaron</td><td class="n">${impIn('retiva'+k,r.retMan,fm(r.retLib).replace('$',''))}</td><td class="legend">Escríbalas según los certificados de sus clientes. Si queda vacío se usa la cuenta 135517 del libro (${fm(r.retLib)})</td></tr>`
    +`<tr><td>Saldo a favor del periodo anterior</td><td class="n">${impIn('sfa'+k,r.sfa)}</td><td class="legend">Escríbalo de la declaración anterior</td></tr>`
    +`<tr><td>Ajustes (más o menos)</td><td class="n">${impIn('300'+k,r.aj)}</td><td class="legend">Prorrateo, IVA no descontable u otros</td></tr>`
    +impRow(r.neto>=0?'Saldo a pagar (borrador)':'Saldo a favor (borrador)',Math.abs(r.neto),'Generado − descontable − retenciones − saldo a favor ± ajustes',1);
  const w=[];if(r.prorr)w.push(`Hay ingresos sin IVA (${fm(r.ing0)}) e IVA descontable: revise el prorrateo del art. 490 del Estatuto Tributario antes de declarar.`);
  if(r.libIva!==0&&Math.abs(r.libIva-(r.gen-r.des))>1000)w.push(`El libro muestra en la cuenta 2408 un saldo del periodo de ${fm(r.libIva)}; el borrador da ${fm(r.gen-r.des)} (generado menos descontable). Revise la codificación del IVA.`);
  if(r.otrosIng>0)w.push(`Hay ${fm(r.otrosIng)} de ingresos en el libro sin factura emitida en el periodo.`);
  $('#i3warn').innerHTML=w.map(x=>`<li>${esc(x)}</li>`).join('');$('#i3src').textContent=IMPF.f300+' Borrador para revisar: la declaración se diligencia y presenta en el portal de la DIAN.'}
async function render350(){if(VIEW!=='f350'||!$('#v-f350')||!S||!S.cfg)return;const m=IMPV.mes||MESV;
  $('#i5mes').innerHTML=MES.slice(1).map((x,i)=>`<option value="${i+1}"${i+1===m?' selected':''}>${ML(i+1)} de ${S.anio}</option>`).join('');
  if(!calC().resp.includes('07')&&!arC().on){$('#i5tab').innerHTML='';$('#i5info').textContent='La empresa no tiene la responsabilidad 07 (retención en la fuente) en el RUT ni autorretención activa.';return}
  const r=await calc350(m);if(VIEW!=='f350')return;
  $('#i5info').textContent=`${ML(m)} de ${S.anio}. Retenciones calculadas sobre las facturas de compra cargadas${r.rows.some(x=>x.n.includes('nómina'))?', la nómina del mes':''}${r.ar?' y la autorretención especial':''}.`;
  let h=`<tr><th>Concepto</th><th class="n">Base</th><th class="n">Retención</th><th>Detalle</th></tr><tr class="h"><td colspan="4">Retenciones a título de renta</td></tr>`;
  for(const x of r.rows)h+=`<tr><td>${esc(x.n)}</td><td class="n">${fm(x.b)}</td><td class="n">${fm(x.v)}</td><td class="legend">${x.docs?x.docs+' documentos':'Nómina del mes'}</td></tr>`;
  if(!r.rows.length)h+=`<tr><td colspan="4" class="legend">Sin retenciones de renta calculadas en el mes.</td></tr>`;
  h+=`<tr class="tot"><td>Total retenciones de renta</td><td></td><td class="n">${fm(r.renta)}</td><td></td></tr>`;
  if(r.ar)h+=`<tr class="h"><td colspan="4">Autorretención</td></tr><tr><td>Autorretención especial de renta (tarifa ${String(r.ar.tar).replace('.',',')} %)</td><td class="n">${fm(r.ar.b)}</td><td class="n">${fm(r.ar.v)}</td><td class="legend">Impuestos › Autorretención especial</td></tr>`;
  h+=`<tr class="h"><td colspan="4">Otros</td></tr><tr><td>Retenciones de IVA practicadas</td><td></td><td class="n">${impIn('350iva'+m,r.retIvaMan,fm(r.libIva))}</td><td class="legend">El libro tiene ${fm(r.libIva)} en la cuenta 2367; escríbalo si aplica</td></tr>
    <tr><td>Ajustes (más o menos)</td><td></td><td class="n">${impIn('350'+m,r.aj)}</td><td class="legend">Retenciones manuales, timbre u otras</td></tr>
    <tr class="tot"><td>Total a pagar (borrador)</td><td></td><td class="n">${fm(r.total)}</td><td></td></tr>`;
  $('#i5tab').innerHTML=h;
  const w=[];if(Math.abs(r.libRenta-r.renta)>1000)w.push(`El libro tiene ${fm(r.libRenta)} en las cuentas 2365 del mes y el borrador ${fm(r.renta)}. La diferencia puede ser de comprobantes manuales, de facturas sin pasar al libro o de retenciones cambiadas a mano.`);
  if(r.reti)w.push(`ReteICA del mes: ${fm(r.reti)}. No va en el 350: se declara en el ICA del municipio.`);
  $('#i5warn').innerHTML=w.map(x=>`<li>${esc(x)}</li>`).join('');$('#i5src').textContent=IMPF.f350+' Pase cada concepto al renglón del formulario y verifique las bases antes de presentar.'}
/* resumen del mes (tarea 45) */
async function impResumen(m){const out=[],p=ivaPer(),R=calC().resp;
  if(R.includes('07')||arC().on){const r=await calc350(m);out.push({n:'Retención en la fuente (350)',per:ML(m),v:r.total})}
  if(R.includes('48')){const k=perDeMes(p,m),M=perMeses(p,k);if(m===M[M.length-1]){const r=await calc300(p,k);out.push({n:'IVA (300)',per:perNom(p,k),v:r.neto})}
    else out.push({n:'IVA (300)',per:perNom(p,k),v:null,nota:'El periodo cierra en '+ML(M[M.length-1])})}
  try{const reti=XD.docs.filter(x=>x.y===S.anio&&x.m===m&&x.dir==='c').reduce((a,d)=>{const X=retRow(d);return a+(X?X.ris||0:0)},0);if(reti)out.push({n:'ReteICA practicada',per:ML(m),v:Math.round(reti)})}catch(e){}
  let ven=[];try{if(typeof proxVenc==='function'&&CALD)ven=proxVenc().slice(0,6).map(i=>({n:i.n,f:i.f}))}catch(e){}
  return{items:out,ven}}
async function renderResImp(){if(VIEW!=='resimp'||!$('#v-resimp')||!S||!S.cfg)return;const m=MESV;$('#rimes').textContent=ML(m)+' de '+S.anio;
  if(!CALD&&typeof loadCal==='function')await loadCal().catch(()=>null);const R=await impResumen(m);if(VIEW!=='resimp')return;
  $('#ritab').innerHTML=`<tr><th>Impuesto</th><th>Periodo</th><th class="n">Valor del borrador</th></tr>`+(R.items.length?R.items.map(x=>`<tr><td>${esc(x.n)}</td><td>${esc(x.per)}</td><td class="n">${x.v===null?`<small>${esc(x.nota||'')}</small>`:x.v<0?'A favor '+fm(-x.v):fm(x.v)}</td></tr>`).join(''):'<tr><td colspan="3">La empresa no tiene IVA ni retención en el RUT.</td></tr>')
    +(R.items.some(x=>x.v)?`<tr class="tot"><td>Total a pagar del mes</td><td></td><td class="n">${fm(R.items.reduce((a,x)=>a+(x.v>0?x.v:0),0))}</td></tr>`:'');
  $('#riven').innerHTML=R.ven.length?R.ven.map(v=>`<li><b>${esc(v.f)}</b> · ${esc(v.n)}</li>`).join(''):''}
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='i3per'){IMPV.per=+t.value;render300();return}if(t.id==='i5mes'){IMPV.mes=+t.value;render350();return}
  if(t.dataset&&t.dataset.impaj!==undefined){if(typeof mesCerrado==='function'&&VIEW==='f350'&&mesCerrado(IMPV.mes||MESV)){render350();return}
    const I=impC(),k=t.dataset.impaj,v=+String(t.value).replace(/\./g,'').replace(',','.')||0;if(k.startsWith('sfa'))I.sfa[k.slice(3)]=v;else I.aj[k]=v;persist();if(VIEW==='f300')render300();else if(VIEW==='ivarev'&&typeof renderIvaRev==='function')renderIvaRev();else render350()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='i3xls'||b.id==='i5xls'){const id=b.id==='i3xls'?'#i3tab':'#i5tab';needX().then(ok=>{if(!ok)return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA(id)),b.id==='i3xls'?'Borrador 300':'Borrador 350');
    XLSX.writeFile(wb,`${b.id==='i3xls'?'Borrador 300':'Borrador 350'} ${S.cfg.razon} ${S.anio}.xlsx`)})}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{render300();render350();renderResImp()}catch(e){}return r}}
/* el paquete del mes lleva el resumen al portal */
setTimeout(()=>{const o=window.buildPaq;if(o)window.buildPaq=async function(...a){const P=await o.apply(this,a);try{const R=await impResumen(P.mes);P.resImp=R.items.filter(x=>x.v!==null)}catch(e){}return P}},0);

setTimeout(()=>{if(typeof bimDian!=='function')return;const o=window.bimDian;window.bimDian=function(b){const r=o.apply(this,arguments);try{let s=0;const all=XD.docs.concat(typeof lisDocs==='function'?lisDocs():[]),vis=new Set();
  for(const d of all){const k=String(d.k).slice(0,20);if(vis.has(k)||Math.ceil(+d.m/2)!==b)continue;vis.add(k);if(ivaActDoc(d))s+=(d.neg?-1:1)*(+d.iva||0)}
  if(s){r.ivacAct=Math.round(s);r.ivac=Math.max(0,Math.round(r.ivac-s))}}catch(e){}return r}},0);

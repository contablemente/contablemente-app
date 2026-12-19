/* Tarea 31: activos fijos. Registro con costo, fecha, vida útil y valor residual; depreciación en línea recta por mes
   y su comprobante (CC) en el libro: débito al gasto, crédito a la depreciación acumulada. Las cuentas se proponen buscando
   en el plan de la empresa las subcuentas de 1592 y 5160 con el mismo nombre de la cuenta del activo; siempre se pueden cambiar.
   Base: empresas/{nit}/activos/datos = {json:[activo]}. La depreciación fiscal (art. 137 E.T.) puede diferir: se revisa en el impuesto diferido. */
let AF={k:'',L:[],ok:false};
const AFP=n=>'empresas/'+n+'/activos/datos';
async function afLoad(){const n=S.cfg.nit;if(AF.k===n&&AF.ok)return;AF={k:n,L:[],ok:false};
  if(db){try{const d=await dget(AFP(n));if(d&&d.json)AF.L=JSON.parse(d.json)}catch(e){}}else AF.L=lsGet('rst-af-'+n)||[];AF.ok=true}
async function afSave(){const n=S.cfg.nit;if(!db){lsSet('rst-af-'+n,AF.L);return true}try{await db.doc(AFP(n)).set({json:JSON.stringify(AF.L),at:Date.now()});return true}catch(e){st('No se pudieron guardar los activos en línea');return false}}
/* cuenta de depreciación o de gasto con el mismo nombre que la cuenta del activo */
function afSug(cta,pre){const M=pucMap(),nom=norm((M.get(String(cta).slice(0,4))||M.get(cta)||'')).replace(/[^a-z ]/g,'').trim();if(!nom)return'';
  let best='';for(const[k,v]of M)if(k.startsWith(pre)&&k.length===6&&norm(v).replace(/[^a-z ]/g,'').trim()===nom){best=k;break}
  if(!best)for(const[k,v]of M)if(k.startsWith(pre)&&k.length===6&&nom.split(' ').filter(w=>w.length>3).every(w=>norm(v).includes(w))){best=k;break}
  return best?cxAux(best):''}
const afIdx=(a,m)=>{const d=String(a.desde||a.f||'').slice(0,7);if(!d)return null;const[y,mm2]=d.split('-').map(Number);return (S.anio-y)*12+(m-mm2)};
/* depreciación del mes m del año en curso y acumulada al final de ese mes */
function afDep(a,m){const base=Math.max(0,(+a.costo||0)-(+a.res||0)),vida=+a.vida||0,cuota=vida?base/vida:0,dacIni=+a.dacIni||0;
  const ini=afIdx(a,1);if(ini===null||!vida)return{mes:0,acu:dacIni,cuota};
  /* meses depreciados antes de enero del año en curso según la fecha de inicio */
  const antes=Math.max(0,Math.min(vida,-ini)),acIni=dacIni>0?dacIni:Math.min(base,Math.round(cuota*antes));
  let acu=acIni,mes=0;for(let k=1;k<=m;k++){if(a.baja&&a.baja.slice(0,7)<S.anio+'-'+mm(k))break;const i=afIdx(a,k);if(i<0)continue;const v=Math.min(Math.round(cuota),Math.max(0,base-acu));acu+=v;if(k===m)mes=v}
  return{mes,acu,acIni,cuota,base}}
async function afLibro(){const msg=$('#afmsg'),m=MESV,a=S.anio,n=S.cfg.nit;if(typeof mesCerrado==='function'&&mesCerrado(m)){msg.textContent='El mes está cerrado.';return}
  const lin=[];let falta=0;for(const x of AF.L){const D=afDep(x,m);if(!D.mes)continue;if(!x.gas||!x.dep){falta++;continue}
    lin.push([x.gas,'',D.mes,0,'Depreciación '+x.nom],[x.dep,'',0,D.mes,'Depreciación '+x.nom])}
  if(falta){msg.textContent=`${falta} activos no tienen cuenta de gasto o de depreciación acumulada. Complételas antes de pasar al libro.`;return}
  if(!lin.length){msg.textContent='No hay depreciación en el mes.';return}
  if(LIB.k!==ldK()||!LIB.ok)await loadLibro(n,a,m);const k='DEP|'+a+'-'+mm(m),o=LIB.comps.find(x=>x.k===k&&!x.anu),f=a+'-'+mm(m)+'-'+new Date(a,m,0).getDate();
  if(o){o.l=lin;o.f=f;o.ed=(o.ed||[]).concat({at:Date.now(),por:ME.id||'',af:1})}
  else{let num;try{num=await nextNum('CC')}catch(e){msg.textContent='No se pudo obtener el número del comprobante.';return}
    LIB.comps.push({id:'CC-'+num+'-'+Date.now().toString(36),t:'CC',n:num,f,ter:'',det:`Depreciación de ${MESL[m]} de ${a}`,l:lin,k,src:'activos',por:ME.id||'',at:Date.now()})}
  const T=ldTot({l:lin}),ok=await saveLibro(),x=LIB.comps.find(y=>y.k===k&&!y.anu);msg.textContent=ok?`${o?'Se actualizó':'Se creó'} ${x.t}-${x.n}: depreciación del mes ${fm(T.d)}.`:'No se pudo guardar en el libro.'}
async function renderActivos(){if(VIEW!=='activos'||!$('#v-activos')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderActivos()});return}
  await afLoad();if(VIEW!=='activos')return;const m=MESV,nm=c=>pucMap().get(c)||'';$('#afmes').textContent=MESL[m]+' de '+S.anio;
  const inp=(i,f,v,w,x)=>`<input class="v" style="text-align:left;min-width:${w||90}px" data-af="${i}" data-f="${f}" value="${esc(v??'')}"${x||''}>`;
  let h=`<tr><th>Activo</th><th>Cuenta activo</th><th>Compra</th><th>Deprecia desde</th><th class="n">Costo</th><th class="n">Vida (meses)</th><th class="n">Residual</th><th class="n">Dep. acumulada a 31 dic anterior</th><th>Cuenta depreciación</th><th>Cuenta gasto</th><th>Baja</th><th class="n">Dep. del mes</th><th class="n">Dep. acumulada</th><th class="n">Valor en libros</th><th></th></tr>`;
  let tm=0,ta=0,tl=0;
  AF.L.forEach((a,i)=>{const D=afDep(a,m);tm+=D.mes;ta+=D.acu;tl+=(+a.costo||0)-D.acu;
    h+=`<tr><td>${inp(i,'nom',a.nom,160)}</td><td>${inp(i,'cta',a.cta,100,' list="puclist"')}<small>${esc(nm(a.cta))}</small></td><td>${inp(i,'f',a.f,130,' type="date"')}</td><td>${inp(i,'desde',a.desde||String(a.f||'').slice(0,7),110,' type="month"')}</td>
      <td class="n">${inp(i,'costo',a.costo,110,' inputmode="numeric"')}</td><td class="n">${inp(i,'vida',a.vida,60,' inputmode="numeric"')}</td><td class="n">${inp(i,'res',a.res,90,' inputmode="numeric"')}</td><td class="n">${inp(i,'dacIni',a.dacIni,110,' inputmode="numeric"')}</td>
      <td>${inp(i,'dep',a.dep,100,' list="puclist"')}<small>${esc(nm(a.dep))}</small></td><td>${inp(i,'gas',a.gas,100,' list="puclist"')}<small>${esc(nm(a.gas))}</small></td><td>${inp(i,'baja',a.baja,130,' type="date"')}</td>
      <td class="n">${fm(D.mes)}</td><td class="n">${fm(D.acu)}</td><td class="n">${fm((+a.costo||0)-D.acu)}</td><td><button class="sm" data-afdel="${i}">Quitar</button></td></tr>`});
  if(AF.L.length)h+=`<tr class="tot"><td colspan="11">Total (${AF.L.length})</td><td class="n">${fm(tm)}</td><td class="n">${fm(ta)}</td><td class="n">${fm(tl)}</td><td></td></tr>`;
  $('#aftab').innerHTML=AF.L.length?h:'<tr><td>Todavía no hay activos. Agréguelos abajo o tráigalos de los saldos iniciales.</td></tr>';
  const o=LIB.ok&&LIB.k===ldK()?LIB.comps.find(y=>y.k==='DEP|'+S.anio+'-'+mm(m)&&!y.anu):null;
  $('#afinfo').textContent=o?`La depreciación de ${MESL[m]} ya está en el libro como ${o.t}-${o.n}; si cambia algo, vuelva a pasarla y se actualiza.`:`La depreciación de ${MESL[m]} todavía no está en el libro.`}
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||t.dataset.af===undefined)return;const a=AF.L[+t.dataset.af];if(!a)return;let v=t.value.trim(),f=t.dataset.f;
  if(['costo','vida','res','dacIni'].includes(f))v=+v.replace(/\D/g,'')||0;if(['cta','dep','gas'].includes(f))v=v.replace(/\s.*$/,'');a[f]=v;
  if(f==='cta'){if(!a.dep)a.dep=afSug(v,'1592');if(!a.gas)a.gas=afSug(v,'5160')}if(f==='f'&&!a.desde)a.desde=v.slice(0,7);await afSave();renderActivos()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#v-activos button');if(!b)return;
  if(b.id==='afadd'){const nom=$('#afnom').value.trim(),cta=$('#afcta').value.trim().replace(/\s.*$/,''),costo=+String($('#afcosto').value).replace(/\D/g,''),f=$('#aff').value,vida=+$('#afvida').value||0;
    if(!nom||!cta||!costo||!f||!vida){$('#afmsg').textContent='Escriba nombre, cuenta, fecha, costo y vida útil en meses.';return}
    AF.L.push({id:Date.now().toString(36),nom,cta,f,desde:f.slice(0,7),costo,vida,res:0,dacIni:0,dep:afSug(cta,'1592'),gas:afSug(cta,'5160')});await afSave();$('#afmsg').textContent=`Se agregó ${nom}.`;renderActivos();return}
  if(b.dataset.afdel!==undefined){const i=+b.dataset.afdel;if(!(await ask(`¿Quitar ${AF.L[i].nom}? Para una venta o baja, mejor ponga la fecha de baja.`)))return;AF.L.splice(i,1);await afSave();renderActivos();return}
  if(b.id==='afsal'){/* trae las cuentas 15 (sin 1592) con saldo inicial como activos para completar */const T=new Map();for(const r of (SAL&&SAL.rows)||[]){const c=String(r[0]);if(c.startsWith('15')&&!c.startsWith('1592')&&!/^15(04|08|12)/.test(c)&&(+r[2]||0)>0)T.set(c,(T.get(c)||0)+(+r[2]||0))}
    let k=0;for(const[c,v]of T){if(AF.L.some(x=>x.cta===c))continue;AF.L.push({id:Date.now().toString(36)+k,nom:pucMap().get(c)||c,cta:c,f:'',desde:'',costo:Math.round(v),vida:0,res:0,dacIni:0,dep:afSug(c,'1592'),gas:afSug(c,'5160')});k++}
    await afSave();$('#afmsg').textContent=k?`Se trajeron ${k} cuentas de propiedad, planta y equipo de los saldos iniciales. Complete fecha, vida útil y depreciación acumulada.`:'No hay cuentas 15 nuevas con saldo inicial.';renderActivos();return}
  if(b.id==='aflib'){await afLibro();renderActivos()}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderActivos()}catch(e){}return r}}

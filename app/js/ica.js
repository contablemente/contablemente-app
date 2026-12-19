/* Tarea 41: borrador del ICA del régimen ordinario por municipio, bimestral o anual según el calendario.
   Base: ingresos del libro (41 y 42) del periodo; se restan devoluciones (4175), ingresos fuera del municipio, exportaciones,
   venta de activos fijos, no sujetos y exentos, que se escriben a mano. La tarifa por mil de cada actividad se escribe según
   el acuerdo del municipio (no es la tarifa consolidada del SIMPLE). Avisos y tableros 15 % del ICA si aplica; sobretasa bomberil
   en % del ICA si el municipio la cobra. Se restan las retenciones de ICA que le practicaron (135518) y los anticipos. */
let ICV={per:0};
const icaC=()=>{const F=S.cfg;if(!F.icaO)F.icaO={acts:[],avisos:false,bomb:0,aj:{}};const O=F.icaO;if(!O.aj)O.aj={};
  if(!O.acts.length)O.acts=(F.acts&&F.acts.length?F.acts:[{ciiu:F.ciiu||'',pct:100}]).map(a=>({ciiu:a.ciiu||'',pct:+a.pct||0,tar:0}));return O};
const icaPer=()=>calC().icaPer==='a'?'a':'b';
const icaMeses=(p,k)=>p==='a'?[1,2,3,4,5,6,7,8,9,10,11,12]:[2*k-1,2*k];
const icaNom=(p,k)=>p==='a'?'Año '+S.anio:ML(2*k-1)+' a '+ML(2*k)+' de '+S.anio;
async function calcIca(p,k){const ms=icaMeses(p,k),T=await libMov(ms),O=icaC(),key=p+k,aj=O.aj[key]||{},g=f=>+aj[f]||0;
  const r={ms,ing:sumPre(T,['41','42'],'c')+sumPre(T,['4175'],'d'),dev:sumPre(T,['4175'],'d'),fuera:g('fuera'),exp:g('exp'),af:g('af'),nos:g('nos'),exe:g('exe')};
  r.base=Math.max(0,r.ing-r.dev-r.fuera-r.exp-r.af-r.nos-r.exe);
  r.acts=O.acts.map(a=>{const b=Math.round(r.base*(+a.pct||0)/100);return{...a,b,v:Math.round(b*(+a.tar||0)/1000)}});
  r.ica=r.acts.reduce((s,a)=>s+a.v,0);r.avisos=O.avisos?Math.round(r.ica*0.15):0;r.bomb=Math.round(r.ica*(+O.bomb||0)/100);
  r.cargo=r.ica+r.avisos+r.bomb;r.ret=sumPre(T,['135518'],'d');r.auto=g('auto');r.ant=g('ant');r.antSig=g('antSig');r.otros=g('otros');
  r.neto=Math.round(r.cargo-r.ret-r.auto-r.ant+r.antSig+r.otros);r.pct=O.acts.reduce((s,a)=>s+(+a.pct||0),0);return r}
async function renderIca(){if(VIEW!=='ica'||!$('#v-ica')||!S||!S.cfg)return;const p=icaPer(),n=p==='a'?1:6,F=S.cfg,O=icaC();
  if(!ICV.per||ICV.per>n)ICV.per=p==='a'?1:Math.ceil(MESV/2);
  $('#icper').innerHTML=Array.from({length:n},(_,i)=>`<option value="${i+1}"${i+1===ICV.per?' selected':''}>${icaNom(p,i+1)}</option>`).join('');
  const mun=typeof munCal==='function'&&munCal()?munNom(munCal()):(F.mun||'sin definir');
  $('#ictit').textContent=`${mun} · ${p==='a'?'Anual':'Bimestral'}${calC().icaPer?'':' (periodicidad sin definir en el calendario: se usa bimestral)'}`;
  if((FICHA.regimen||'')==='simple'){$('#ictab').innerHTML='';$('#icinfo').textContent='La empresa está en el régimen SIMPLE: el ICA se paga dentro del SIMPLE (anticipos 2593 y declaración 260). Este borrador es para el régimen ordinario.';return}
  const r=await calcIca(p,ICV.per);if(VIEW!=='ica')return;const key=p+ICV.per,aj=O.aj[key]||{};
  const inp=(f,v)=>`<input class="v" data-icaj="${f}" inputmode="decimal" value="${v?esc(String(v)):''}" placeholder="0" style="width:130px">`;
  $('#icinfo').textContent=`Ingresos del libro diario de ${r.ms.length===12?'todo el año':r.ms.map(ML).join(' y ')}.${r.pct!==100?` Las actividades suman ${r.pct} %: deben sumar 100 %.`:''}`;
  let h=`<tr><th>Renglón</th><th class="n">Valor</th><th>De dónde sale</th></tr>`
    +impRow('Total ingresos ordinarios y extraordinarios del periodo',r.ing,'Cuentas 41 y 42 del libro, antes de devoluciones')
    +impRow('Menos devoluciones, rebajas y descuentos',r.dev,'Cuenta 4175')
    +`<tr><td>Menos ingresos obtenidos fuera del municipio</td><td class="n">${inp('fuera',aj.fuera)}</td><td class="legend">Escríbalo si aplica</td></tr>`
    +`<tr><td>Menos exportaciones</td><td class="n">${inp('exp',aj.exp)}</td><td class="legend"></td></tr>`
    +`<tr><td>Menos ventas de activos fijos</td><td class="n">${inp('af',aj.af)}</td><td class="legend"></td></tr>`
    +`<tr><td>Menos actividades excluidas o no sujetas y otros ingresos no gravados</td><td class="n">${inp('nos',aj.nos)}</td><td class="legend"></td></tr>`
    +`<tr><td>Menos actividades exentas</td><td class="n">${inp('exe',aj.exe)}</td><td class="legend"></td></tr>`
    +impRow('Total ingresos gravables',r.base,'',1)
    +`<tr class="h"><td colspan="3">Actividades gravadas</td></tr>`
    +r.acts.map((a,i)=>`<tr><td>CIIU <input class="v" data-icact="${i}" data-f="ciiu" value="${esc(a.ciiu)}" style="width:70px;text-align:left"> · <input class="v" data-icact="${i}" data-f="pct" value="${a.pct}" style="width:55px"> % de la base · tarifa <input class="v" data-icact="${i}" data-f="tar" value="${a.tar||''}" placeholder="por mil" style="width:70px"> por mil</td><td class="n">${fm(a.v)}</td><td class="legend">Base ${fm(a.b)}</td></tr>`).join('')
    +`<tr><td colspan="3"><button class="sm" id="icadd">Agregar actividad</button></td></tr>`
    +impRow('Impuesto de industria y comercio',r.ica,'',1)
    +`<tr><td><label class="chkl"><input type="checkbox" id="icavi"${O.avisos?' checked':''}> Avisos y tableros (15 % del impuesto)</label></td><td class="n">${fm(r.avisos)}</td><td class="legend">Solo si tiene avisos o tableros en espacio público o visibles</td></tr>`
    +`<tr><td>Sobretasa bomberil <input class="v" id="icbomb" value="${O.bomb||''}" placeholder="0" style="width:55px"> % del impuesto</td><td class="n">${fm(r.bomb)}</td><td class="legend">Según el acuerdo del municipio</td></tr>`
    +impRow('Total impuesto a cargo',r.cargo,'',1)
    +impRow('Menos retenciones de ICA que le practicaron',r.ret,'Cuenta 135518 del libro en el periodo')
    +`<tr><td>Menos autorretenciones</td><td class="n">${inp('auto',aj.auto)}</td><td class="legend"></td></tr>`
    +`<tr><td>Menos anticipo liquidado el año anterior</td><td class="n">${inp('ant',aj.ant)}</td><td class="legend">Solo si el municipio cobra anticipo</td></tr>`
    +`<tr><td>Más anticipo del año siguiente</td><td class="n">${inp('antSig',aj.antSig)}</td><td class="legend">Solo si el municipio cobra anticipo</td></tr>`
    +`<tr><td>Más o menos otros (sanciones, descuentos)</td><td class="n">${inp('otros',aj.otros)}</td><td class="legend"></td></tr>`
    +impRow(r.neto>=0?'Saldo a pagar (borrador)':'Saldo a favor (borrador)',Math.abs(r.neto),'',1);
  $('#ictab').innerHTML=h;$('#icwarn').innerHTML=(r.acts.some(a=>!a.tar)?'<li>Falta la tarifa por mil de alguna actividad: tómela del acuerdo municipal vigente para la actividad.</li>':'')}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#v-ica'))return;const O=icaC(),key=icaPer()+ICV.per;
  if(t.id==='icper'){ICV.per=+t.value;renderIca();return}if(t.id==='icavi'){O.avisos=t.checked}else if(t.id==='icbomb'){O.bomb=+String(t.value).replace(',','.')||0}
  else if(t.dataset.icaj){O.aj[key]=O.aj[key]||{};O.aj[key][t.dataset.icaj]=+String(t.value).replace(/\./g,'').replace(',','.')||0}
  else if(t.dataset.icact!==undefined){const a=O.acts[+t.dataset.icact];a[t.dataset.f]=t.dataset.f==='ciiu'?t.value.trim():+String(t.value).replace(',','.')||0}else return;persist();renderIca()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.id==='icadd'){icaC().acts.push({ciiu:'',pct:0,tar:0});persist();renderIca()}
  if(b.id==='icxls')needX().then(ok=>{if(!ok)return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#ictab')),'Borrador ICA');XLSX.writeFile(wb,`Borrador ICA ${S.cfg.razon} ${S.anio}.xlsx`)})});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderIca()}catch(e){}return r}}

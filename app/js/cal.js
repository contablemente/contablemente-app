/* Contablemente App · Calendario tributario (tareas 7 y 8) y pedido de descarga asistida DIAN (tarea 9).
   Las fechas vienen de data/calendario.json, con la norma, la fuente y la fecha en que se verificaron.
   Lo que la empresa debe presentar sale de su régimen, las responsabilidades del RUT (casilla 53) y unas pocas preguntas. */
let CALD=null,CALP=null,CALVEN=false;
function loadCal(){if(CALD)return Promise.resolve(CALD);
  if(!CALP)CALP=fetch('data/calendario.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(a=>{CALD=a;return a}).catch(()=>{CALP=null;return null});
  return CALP}
const RESP={'05':'Renta régimen ordinario','07':'Retención en la fuente a título de renta','09':'Retención en la fuente en el IVA','10':'Obligado aduanero','13':'Gran contribuyente','14':'Informante de exógena','15':'Autorretenedor','22':'Deberes formales a nombre de terceros','42':'Obligado a llevar contabilidad','47':'Régimen SIMPLE','48':'Responsable de IVA','49':'No responsable de IVA','52':'Facturador electrónico','55':'Informante de beneficiarios finales',
  /* R1b (16-dic-2026): códigos agregados */
  '03':'Impuesto al patrimonio','04':'Impuesto sobre la renta y complementario, régimen tributario especial','16':'Obligación de facturar por ingresos de bienes y/o servicios excluidos','18':'Precios de transferencia','26':'Declaración individual de precios de transferencia','33':'Impuesto nacional al consumo','41':'Declaración anual de activos en el exterior','53':'Persona jurídica no responsable de IVA','59':'Autorretención especial renta',
  /* 16-dic-2026: códigos 06, 62, 63 y 64 */
  '06':'Ingresos y patrimonio','62':'Impuesto nacional sobre productos plásticos de un solo uso','63':'Impuesto a las bebidas ultraprocesadas azucaradas','64':'Impuesto a productos comestibles ultraprocesados industriales'};
/* responsabilidades que se muestran según el régimen; una marcada siempre se ve, para poder corregirla */
function respVis(k){const simple=(FICHA.regimen||'simple')==='simple',C=calC();if(C.resp.includes(k))return true;if(simple)return!['05','13','15'].includes(k);return k!=='47'}
const calC=()=>{const F=S.cfg;if(!F.cal)F.cal={resp:[],man:[]};if(!F.cal.man)F.cal.man=[];if(!F.cal.resp)F.cal.resp=[];return F.cal};
/* el calendario usa el municipio del RUT; el de Configuración tributaria es para calcular el ICA */
const munCal=()=>S.cfg.munRut||calC().mun||'';
const munNom=c=>(typeof MUNMAP!=='undefined'&&MUNMAP[c])||(CALD&&CALD.mun[c]&&CALD.mun[c].n)||c;
const hoy0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const dIso=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d)};
const fCorta=s=>{const d=dIso(s);return `${String(d.getDate()).padStart(2,'0')}-${MES[d.getMonth()+1].slice(0,3).toLowerCase()}-${d.getFullYear()}`};
const faltan=s=>Math.round((dIso(s)-hoy0())/864e5);
const txtDias=n=>n<0?`Vencido hace ${-n} día${n===-1?'':'s'}`:n===0?'Vence hoy':`Faltan ${n} día${n===1?'':'s'}`;
/* qué obligaciones aplican a la empresa abierta */
function calOblig(){const C=calC(),r=C.resp,simple=(FICHA.regimen||'simple')==='simple',o=new Set();
  if(simple)o.add('rst');else if(S.cfg.tipo!=='PN')o.add(r.includes('13')?'renta_gc':'renta_pj');
  if(r.includes('07')||r.includes('09'))o.add('ret');
  if(r.includes('48'))o.add(simple?'iva_rst':C.ivaPer==='c'?'iva_c':C.ivaPer==='b'?'iva_b':'iva_?');
  const M=CALD&&CALD.mun[munCal()];
  if(M){if(!simple){o.add(C.icaPer==='b'?'ica_b':C.icaPer==='a'?'ica_a':'ica_?');if(C.retica)o.add('reteica')}if(C.exoMun!==false)o.add('exo_mun')}
  return o}
function calItems(){if(!CALD)return[];const ob=calOblig(),dg=String(S.cfg.nit||'').replace(/\D/g,'').slice(-1),N=CALD.nac,out=[];
  const has=k=>ob.has(k)||(k.startsWith('iva_')&&ob.has('iva_?'))||((k==='ica_b'||k==='ica_a')&&ob.has('ica_?'));
  for(const i of N.items)if(has(i.o)&&i.v[dg])out.push({f:i.v[dg],n:i.n,per:i.per,fm:i.fm,al:'Nacional (DIAN)',nor:N.corta,nl:N.norma,src:N.fuente,duda:i.o.startsWith('iva_')&&ob.has('iva_?')});
  const M=CALD.mun[munCal()];
  if(M)for(const i of M.items)if(has(i.o))out.push({f:i.f,n:i.n,per:i.per,fm:'',al:M.n,nor:i.nor||M.corta,nl:M.norma,src:M.fuente,nota:[i.rango?'Desde el '+fCorta(i.rango):'',i.nota||'',i.rev?'Fecha por confirmar con la resolución':''].filter(Boolean).join('. '),duda:(i.o==='ica_b'||i.o==='ica_a')&&ob.has('ica_?')});
  for(const[k,m]of calC().man.entries())out.push({f:m.f,n:m.n,per:m.per||'',fm:'',al:'Agregada a mano',nor:'',src:'',man:k});
  return out.sort((a,b)=>a.f.localeCompare(b.f))}
function proxVenc(){return calItems().filter(i=>faltan(i.f)>=0&&!i.duda)}
function renderCal(){if(VIEW!=='cal'||!S||!S.cfg)return;const v=$('#v-cal');if(!v)return;
  if(!CALD){$('#calhead').textContent='Cargando el calendario…';loadCal().then(a=>{if(a)renderCal();else $('#calhead').textContent='No se pudo cargar el calendario. Revise la conexión y vuelva a abrir esta vista.'});return}
  const C=calC(),F=S.cfg,dg=String(F.nit||'').slice(-1),simple=(FICHA.regimen||'simple')==='simple',mc=munCal(),M=CALD.mun[mc];
  $('#calhead').innerHTML=`NIT ${esc(F.nit)} · último dígito <b>${esc(dg)}</b> · ${simple?'Régimen SIMPLE':'Régimen ordinario'} · ${F.tipo==='PN'?'Persona natural':'Persona jurídica'} · Municipio del RUT: ${mc?esc(munNom(mc)):'sin definir'}${mc&&!M?' (sin calendario municipal cargado: use fechas a mano)':''}${F.munCod&&F.munCod!==mc?` · El ICA se calcula con ${esc(F.mun||F.munCod)} (Configuración › RUT y responsabilidades)`:''}`;
  const ck=(k,t)=>`<label class="chkl"><input type="checkbox" data-calr="${k}"${C.resp.includes(k)?' checked':''}> ${k} · ${esc(t)}</label>`;
  const sel=(id,v,ops)=>`<select data-calk="${id}">${ops.map(([k,t])=>`<option value="${k}"${(v||'')===k?' selected':''}>${t}</option>`).join('')}</select>`;
  $('#calresp').innerHTML=Object.entries(RESP).sort((a,b)=>a[0].localeCompare(b[0])).filter(([k])=>respVis(k)).map(([k,t])=>ck(k,t)).join('');
  const opM=[['','Seleccione…'],...Object.entries(CALD.mun).map(([k,v])=>[k,v.n]),['otro','Otro municipio (sin calendario cargado)']];
  $('#calform').innerHTML=(F.munRut?`<label>Municipio del RUT<input value="${esc(munNom(F.munRut))}" readonly></label>`:`<label>Municipio del RUT (aún no se ha cargado el RUT)${sel('mun',C.mun,opM)}</label>`)+`${!C.resp.includes('48')&&C.resp.length?'':simple?'<label>Periodicidad del IVA<input value="Anual consolidada (formulario 300); el IVA se paga en los anticipos" readonly></label>':`<label>Periodicidad del IVA${sel('ivaPer',C.ivaPer||'',[['','Sin responder'],['b','Bimestral'],['c','Cuatrimestral']])}</label>`}
   ${M&&!simple?`<label>Periodicidad del ICA en ${esc(M.n)}${sel('icaPer',C.icaPer,[['','Sin responder'],['b','Bimestral'],['a','Anual']])}</label>
   <label class="chkl"><input type="checkbox" data-calk="retica"${C.retica?' checked':''}> Es agente de retención de ICA en ${esc(M.n)}</label>`:''}
   ${M?`<label class="chkl"><input type="checkbox" data-calk="exoMun"${C.exoMun!==false?' checked':''}> Está obligada a la exógena de ${esc(M.n)}</label>`:''}
   <label class="chkl"><input type="checkbox" id="calven"${CALVEN?' checked':''}> Mostrar vencidos</label>`;
  const w=[];if(!mc)w.push('Cargue el RUT en PDF en Configuración › RUT y responsabilidades (o elija el municipio arriba) para ver el calendario municipal.');if(!C.resp.length)w.push('Marque las responsabilidades de la casilla 53 del RUT, o cargue el RUT en PDF en Configuración tributaria para leerlas solas.');
  if(C.resp.includes('48')&&!C.ivaPer&&!simple)w.push('Elija la periodicidad del IVA; mientras tanto se muestran las dos.');
  if(M&&!simple&&!C.icaPer)w.push('Elija la periodicidad del ICA; mientras tanto se muestran las dos.');
  if(simple&&C.resp.includes('05'))w.push('La ficha dice régimen SIMPLE pero el RUT marca la responsabilidad 05 (renta ordinario). Revise cuál es el vigente.');
  if(!simple&&C.resp.includes('47'))w.push('La ficha dice régimen ordinario pero el RUT marca la responsabilidad 47 (SIMPLE). Revise cuál es el vigente.');
  $('#calwarn').textContent=w.join(' ');
  const all=calItems(),L=CALVEN?all:all.filter(i=>faltan(i.f)>=0);
  let h=`<tr><th>Fecha límite</th><th>Días</th><th>Obligación</th><th>Periodo</th><th>Formulario</th><th>Alcance</th><th>Norma</th><th></th></tr>`;
  for(const i of L){const n=faltan(i.f);
    h+=`<tr class="${n<0?'calpas':n<=7?'calpro':''}"><td>${fCorta(i.f)}</td><td class="${n>=0&&n<=7?'dif':''}">${txtDias(n)}</td><td>${esc(i.n)}${i.duda?' <span class="legend">(si aplica)</span>':''}${i.nota?`<div class="legend">${esc(i.nota)}</div>`:''}</td><td>${esc(i.per)}</td><td>${esc(i.fm||'')}</td><td>${esc(i.al)}</td><td class="legend">${i.src?`<a href="${esc(i.src)}" title="${esc(i.nl||'')}" target="_blank" rel="noopener noreferrer">${esc(i.nor)}</a>`:esc(i.nor)}</td><td>${i.man!==undefined?`<button class="sm" data-calx="${i.man}">Quitar</button>`:''}</td></tr>`}
  if(!L.length)h+=`<tr><td colspan="8" class="legend">No hay vencimientos para mostrar con lo marcado arriba.</td></tr>`;
  $('#caltab').innerHTML=h;
  calVista();if(CALV==='anio')renderCalYear(all);if(typeof renderHead==='function')renderHead();
  $('#calsrc').innerHTML=`Fechas verificadas el ${fCorta(CALD.verif)}. Nacional: ${esc(CALD.nac.norma)}.${M?' '+esc(M.n)+': '+esc(M.norma)+'.':''} IVA bimestral: ingresos brutos del año anterior de 92.000 UVT o más (y régimen SIMPLE); cuatrimestral: por debajo. ${esc(CALD.nac.nota)}${M?' '+esc(M.nota):''} Si una norma cambia una fecha, prevalece la norma.`}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#v-cal'))return;const C=calC();
  if(t.id==='calven'){CALVEN=t.checked;renderCal();return}
  if(t.dataset.calr){const k=t.dataset.calr;C.resp=C.resp.filter(x=>x!==k);if(t.checked)C.resp.push(k);C.resp.sort()}
  else if(t.dataset.calk){const k=t.dataset.calk;if(t.type==='checkbox')C[k]=t.checked;else C[k]=t.value}
  else return;persist();renderCal()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button');if(!t)return;
  if(t.id==='caladd'){const n=$('#calmn').value.trim(),f=$('#calmf').value,p=$('#calmp').value.trim(),m=$('#calmmsg');
    if(!n||!/^\d{4}-\d{2}-\d{2}$/.test(f)){m.textContent='Escriba la obligación y la fecha.';return}
    calC().man.push({n,f,per:p});$('#calmn').value='';$('#calmf').value='';$('#calmp').value='';m.textContent='Fecha agregada.';persist();renderCal();return}
  if(t.dataset.calx!==undefined){calC().man.splice(+t.dataset.calx,1);persist();renderCal();return}
});
/* listado DIAN: siempre del 1 de enero del año abierto hasta la fecha del pedido (o hasta el 31 de diciembre si el año ya pasó) */
function lisRango(){const a=S.anio,hoy=new Date(),p=n=>String(n).padStart(2,'0'),h=`${hoy.getFullYear()}-${p(hoy.getMonth()+1)}-${p(hoy.getDate())}`;return{de:a+'-01-01',ha:h<a+'-12-31'?h:a+'-12-31'}}
/* tarea 52: vista anual. Los 12 meses con los días de vencimiento marcados; al tocar un día se ve el detalle. */
let CALV=(()=>{try{return localStorage.getItem('rst-calv')==='anio'?'anio':'lista'}catch(e){return'lista'}})(),CALSEL='',CALY=0;
const isoD=(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
function calItemHtml(i){const n=faltan(i.f);return `<li><b>${esc(i.n)}</b>${i.per?' · '+esc(i.per):''}${i.fm?' · Formulario '+esc(i.fm):''} · ${esc(i.al)}${i.duda?' <span class="legend">(si aplica)</span>':''}<br><span class="legend">${txtDias(n)}${i.nor?' · '+(i.src?`<a href="${esc(i.src)}" target="_blank" rel="noopener noreferrer">${esc(i.nor)}</a>`:esc(i.nor)):''}${i.nota?' · '+esc(i.nota):''}</span></li>`}
function renderCalYear(all){const yrs=[...new Set(all.map(i=>+i.f.slice(0,4)))].sort();if(!yrs.includes(S.anio))yrs.push(S.anio);yrs.sort();
  if(!CALY||!yrs.includes(CALY))CALY=yrs.includes(new Date().getFullYear())?new Date().getFullYear():S.anio;
  $('#calanio-s').innerHTML=yrs.map(y=>`<option${y===CALY?' selected':''}>${y}</option>`).join('');
  const by={};for(const i of all)(by[i.f]=by[i.f]||[]).push(i);const hoy=isoD(new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate());
  let h='';for(let m=1;m<=12;m++){const dias=new Date(CALY,m,0).getDate(),off=(new Date(CALY,m-1,1).getDay()+6)%7;let nv=0,c=`<tr>${['L','M','M','J','V','S','D'].map(x=>`<th>${x}</th>`).join('')}</tr><tr>`+'<td></td>'.repeat(off);
    for(let d=1;d<=dias;d++){const f=isoD(CALY,m,d),L=by[f]||[],q=faltan(f),cl=[L.length?'v':'',L.length&&q<0?'pas':'',L.length&&q>=0&&q<=7?'pro':'',f===hoy?'hoy':'',f===CALSEL?'sel':''].filter(Boolean).join(' ');nv+=L.length;
      c+=`<td><button${cl?` class="${cl}"`:''}${L.length?` data-cald="${f}" title="${esc(L.map(i=>i.n).join(' · '))}" aria-label="${d} de ${MES[m]}: ${L.length} vencimiento${L.length>1?'s':''}"`:' disabled'}>${d}</button></td>`;if((off+d)%7===0&&d<dias)c+='</tr><tr>'}
    h+=`<div class="calm"><h4><span>${MES[m]}</span><span>${nv?nv+' venc.':''}</span></h4><table>${c}</tr></table></div>`}
  $('#calgrid').innerHTML=`<div class="calley" style="grid-column:1/-1"><span><i style="background:var(--sky)"></i>Con vencimiento</span><span><i style="background:#a3123a"></i>Vence en 7 días o menos</span><span><i style="background:#8d99ab"></i>Ya pasó</span><span><i style="border:1px solid var(--ink)"></i>Hoy</span></div>`+h;
  const L=CALSEL?(by[CALSEL]||[]):[],P=all.filter(i=>faltan(i.f)>=0&&+i.f.slice(0,4)===CALY);
  $('#caldia').innerHTML=CALSEL&&L.length?`<h3 style="margin-top:0">${fCorta(CALSEL)}</h3><ul>${L.map(calItemHtml).join('')}</ul>`:`<p class="note" style="margin:0">Toque un día marcado para ver qué vence. ${P.length?`Próximo en ${CALY}: <b>${fCorta(P[0].f)}</b>, ${esc(P[0].n)}.`:`No quedan vencimientos pendientes en ${CALY} con lo marcado arriba.`}</p>`}
function calVista(){const a=CALV==='anio';$('#callista').hidden=a;$('#calyear').hidden=!a;$('#calanio').hidden=!a;document.querySelectorAll('#calvis button').forEach(b=>b.classList.toggle('pri',b.dataset.calv===CALV))}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.calv){CALV=b.dataset.calv;try{localStorage.setItem('rst-calv',CALV)}catch(_){}renderCal();return}
  if(b.dataset.cald){CALSEL=CALSEL===b.dataset.cald?'':b.dataset.cald;renderCal();return}});
document.addEventListener('change',e=>{if(e.target.id==='calanio-s'){CALY=+e.target.value;CALSEL='';renderCal()}});

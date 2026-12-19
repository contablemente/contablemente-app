/* Contablemente App · Tarea 187: Tablero de avance de las empresas en el Panel de control.
   Solo LEE lo que ya está guardado de cada empresa (periodo, ficha, XML del mes, listado DIAN y estado del cierre); no escribe nada.
   - Documentos recibidos: facturas XML de compras del mes frente al listado DIAN de recibidas del mes.
   - Cierre: si el mes está cerrado en Cierre › Cerrar el mes.
   - Declaraciones del mes: vencimientos del calendario tributario de la empresa que caen en el mes elegido y aún no han pasado.
   - Próximo vencimiento: la fecha más cercana desde hoy. */
(function(){const st=document.createElement('style');st.textContent=`
#pbtab{margin:0 0 24px}
#pbtab .tbh{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin:0 0 12px}
#pbtab .tbh h3{margin:0}#pbtab .tbh .note{margin:0}
#pbtab .tbk{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin:0 0 16px;max-width:1240px}
#pbtab .tbk div{background:var(--surf,#fff);border:1px solid var(--line,#D1D1D6);border-radius:16px;padding:14px 16px}
#pbtab .tbk span{display:block;font-size:13px;color:var(--mut,#6C6C70)}#pbtab .tbk b{display:block;font-size:28px;font-weight:700;color:var(--ink,#000);line-height:1.2}
#pbtab .tbk small{font-size:12px;color:var(--mut,#6C6C70)}
#pbtab .tbl{max-width:1240px;background:var(--surf,#fff);border:1px solid var(--line,#D1D1D6);border-radius:16px;overflow:auto}
#pbtab table{width:100%;border-collapse:collapse;font-size:15px}
#pbtab th{font-size:13px;font-weight:600;color:var(--mut,#6C6C70);text-align:left;padding:10px 14px;border-bottom:1px solid var(--line,#D1D1D6);background:var(--surf,#fff)}
#pbtab td{padding:12px 14px;border-bottom:1px solid #E5E5EA;vertical-align:middle}#pbtab tr:last-child td{border-bottom:0}
#pbtab td b{font-weight:600}#pbtab td small{display:block;font-size:12px;color:var(--mut,#6C6C70)}
#pbtab .dot{display:inline-flex;align-items:center;gap:6px;font-weight:600}#pbtab .dot i{width:10px;height:10px;border-radius:50%;flex:none;background:#8E8E93}
#pbtab .ok i{background:var(--ok,#008932)}#pbtab .wa i{background:var(--warn,#C55300)}#pbtab .er i{background:var(--errt,#DB0004)}
#pbtab .bar{height:6px;border-radius:3px;background:#E5E5EA;overflow:hidden;margin-top:6px;max-width:140px}#pbtab .bar i{display:block;height:100%;background:var(--ok,#008932)!important;border-radius:3px}
#pbtab a.btn{display:inline-flex;align-items:center;min-height:36px;padding:6px 14px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;white-space:nowrap}
@media print{#pbtab .tbh button,#pbtab a.btn{display:none}}`;document.head.appendChild(st)})();
const PBT={k:'',filas:null,cargando:false};
const pbtMm=m=>String(m).padStart(2,'0');
async function pbtGet(p){if(typeof db==='undefined'||!db)return null;try{return await dget(p)}catch(e){return null}}
const pbtJ=t=>{try{return JSON.parse(t)}catch(e){return null}};
/* vencimientos de otra empresa: se calcula con las mismas funciones del calendario, cambiando por un instante la empresa en memoria (sin guardar) */
function pbtVenc(cfg,ficha){if(typeof calItems!=='function'||!CALD||!cfg)return[];const s0=S,f0=FICHA;
  try{S={cfg:JSON.parse(JSON.stringify(cfg)),anio:s0.anio};FICHA=Object.assign({regimen:'simple'},ficha||{});return calItems().filter(i=>!i.duda)}catch(e){return[]}finally{S=s0;FICHA=f0}}
async function pbtEmpresa(e,a,m){const n=e.nit,hayDb=typeof db!=='undefined'&&db;
  let per=null,ficha=null,xml=null,mc=null,dianMes=null;
  if(hayDb){const[d1,d2,d3,d4]=await Promise.all([pbtGet(PD(n,a)),pbtGet(ED(n)),pbtGet('empresas/'+n+'/xml/'+a+'-'+pbtMm(m)),pbtGet(MCP(n))]);
    per=d1&&d1.json?pbtJ(d1.json):null;ficha=d2&&d2.ficha?pbtJ(d2.ficha):null;xml=d3&&d3.json?pbtJ(d3.json):[];mc=d4&&d4.json?pbtJ(d4.json):{};
    if(per&&per.dian&&per.dian.split){const d5=await pbtGet(DSP(n,a,m));dianMes=d5&&d5.json?pbtJ(d5.json):[]}}
  else{per=lsGet(LS(n,a));ficha=lsGet(FD(n));const x=lsGet(XLS(n,a));xml=x&&x.docs?x.docs.filter(d=>d.m===m):[];mc=lsGet('rst-mc-'+n)||{}}
  if(n===S.cfg.nit&&+a===+S.anio){per=S;ficha=FICHA;xml=(XD.docs||[]).filter(d=>d.m===m&&!d.lis);if(MC.ok&&MC.n===n)mc=MC.d}
  if(!dianMes)dianMes=((per&&per.dian&&per.dian.docs)||[]).filter(d=>d.m===m);
  const xc=(xml||[]).filter(d=>d.m===m||d.m===undefined),comp=xc.filter(d=>d.dir==='c').length,vent=xc.filter(d=>d.dir==='v').length;
  const lisRec=(dianMes||[]).filter(d=>!d.e).length;
  const R=(mc||{})[a+'-'+pbtMm(m)]||null,cerrado=!!(R&&R.c);
  const V=pbtVenc(per&&per.cfg,ficha),fin=new Date(a,m,0),hoy=hoy0();
  const delMes=V.filter(i=>{const d=dIso(i.f);return d>=hoy&&d.getFullYear()===+a&&d.getMonth()+1===m});
  const vencidas=V.filter(i=>{const d=dIso(i.f);return d<hoy&&d.getFullYear()===+a&&d.getMonth()+1===m});
  const prox=V.filter(i=>faltan(i.f)>=0)[0]||null;
  return{n,razon:e.razon||(per&&per.cfg&&per.cfg.razon)||n,sinDatos:!per,comp,vent,lisRec,lis:(dianMes||[]).length,cerrado,delMes,vencidas,prox,fin}}
async function pbtCargar(forzar){if(typeof S==='undefined'||!S||!S.cfg)return;const a=+S.anio,m=MESV,k=a+'-'+m+'-'+(EMP||[]).map(e=>e.nit).join(',');
  if(!forzar&&(PBT.k===k&&PBT.filas||PBT.cargando))return;PBT.cargando=true;PBT.k=k;pbtPintar();
  if(typeof loadCal==='function')await loadCal();
  const L=[];for(const e of (EMP||[]).filter(e=>typeof okEmp!=='function'||okEmp(e.nit))){try{L.push(await pbtEmpresa(e,a,m))}catch(x){L.push({n:e.nit,razon:e.razon||e.nit,error:true})}}
  PBT.filas=L;PBT.cargando=false;pbtPintar()}
function pbtDot(c,t){return `<span class="dot ${c}"><i></i>${esc(t)}</span>`}
function pbtPintar(){if(VIEW!=='inicio')return;const v=document.getElementById('v-inicio');if(!v)return;let b=document.getElementById('pbtab');
  if(!b){b=document.createElement('div');b.id='pbtab';const h=v.querySelector('h2');h?h.after(b):v.prepend(b)}
  const ML=typeof MESL!=='undefined'?MESL:MES,mn=ML[MESV]+' de '+S.anio,F=PBT.filas||[];
  const head=`<div class="tbh"><h3>Avance de las empresas · ${esc(mn)}</h3><button class="sm" type="button" id="pbtbact" data-keep="1" data-ic="1">Actualizar</button><span class="note">Solo lectura: se arma con lo guardado de cada empresa. Cambie el mes arriba para ver otro periodo.</span></div>`;
  if(!PBT.filas){b.innerHTML=head+`<p class="note">${PBT.cargando?'Leyendo las empresas…':''}</p>`;return}
  if(!F.length){b.innerHTML=head+`<p class="pbvac">Aún no hay empresas para mostrar.</p>`;return}
  const cer=F.filter(f=>f.cerrado).length,sem=F.filter(f=>f.prox&&faltan(f.prox.f)<=7).length,decl=F.reduce((s,f)=>s+((f.delMes||[]).length),0),sinDoc=F.filter(f=>!f.error&&!f.comp&&!f.vent).length;
  const k=(t,v,s)=>`<div><span>${esc(t)}</span><b>${esc(String(v))}</b><small>${esc(s)}</small></div>`;
  const kpis=`<div class="tbk">${k('Empresas',F.length,'a las que tiene acceso')}${k('Mes cerrado',cer+' de '+F.length,'Cierre › Cerrar el mes')}${k('Declaraciones del mes',decl,'por vencer en '+ML[MESV].toLowerCase())}${k('Vencen en 7 días',sem,'empresas con fecha cercana')}${k('Sin documentos',sinDoc,'empresas sin XML en el mes')}</div>`;
  const filas=F.map(f=>{if(f.error)return `<tr><td><b>${esc(f.razon)}</b><small>NIT ${esc(f.n)}</small></td><td colspan="4">${pbtDot('er','No se pudo leer')}</td><td></td></tr>`;
    const docs=f.comp+f.vent,pct=f.lisRec?Math.min(100,Math.round(f.comp/f.lisRec*100)):0;
    const dc=!docs&&!f.lis?pbtDot('','Sin documentos'):f.lisRec&&f.comp<f.lisRec?pbtDot('wa',`${f.comp} de ${f.lisRec} compras`):pbtDot('ok',`${docs} documentos`);
    const dsub=f.lisRec?`<div class="bar" title="${pct}% de las compras del listado DIAN con XML"><i style="width:${pct}%"></i></div>`:`<small>${f.lis?'':'Sin listado DIAN del mes'}</small>`;
    const ci=f.cerrado?pbtDot('ok','Cerrado'):pbtDot('wa','Abierto');
    const de=(f.vencidas||[]).length?pbtDot('er',`${f.vencidas.length} fecha${f.vencidas.length>1?'s':''} ya pasó`)+'<small>Confirme que se presentó</small>':(f.delMes||[]).length?pbtDot('wa',`${f.delMes.length} por presentar`):pbtDot('ok','Ninguna en el mes');
    const dsm=(f.delMes||[]).slice(0,3).map(i=>esc(i.n)).join(' · ');
    const pv=f.prox?(()=>{const d=faltan(f.prox.f);return pbtDot(d<=7?'er':d<=30?'wa':'ok',fCorta(f.prox.f))+`<small>${esc(f.prox.n)} · ${esc(txtDias(d))}</small>`})():'<small>Sin fechas en el calendario</small>';
    return `<tr><td><b>${esc(f.razon)}</b><small>NIT ${esc(f.n)}${f.sinDatos?' · sin datos del año':''}</small></td><td>${dc}${dsub}</td><td>${ci}</td><td>${de}${dsm?`<small>${dsm}</small>`:''}</td><td>${pv}</td><td><a class="btn" href="#n${esc(f.n)}-${f.cerrado?'pend':'conx'}">Abrir</a></td></tr>`}).join('');
  b.innerHTML=head+kpis+`<div class="tbl"><table><tr><th>Empresa</th><th>Documentos recibidos</th><th>Cierre del mes</th><th>Declaraciones del mes</th><th>Próximo vencimiento</th><th></th></tr>${filas}</table></div>`}
if(typeof ROID!=='undefined')ROID.add('pbtbact');
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#pbtbact');if(!t)return;PBT.filas=null;pbtCargar(true)});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='mes')setTimeout(()=>{PBT.filas=null;pbtCargar(true)},300)});
setTimeout(()=>{const o=window.renderPanel;if(typeof o==='function')window.renderPanel=function(...a){const r=o.apply(this,a);try{pbtPintar();pbtCargar()}catch(x){}return r};
  window.addEventListener('hashchange',()=>setTimeout(()=>{if(VIEW==='inicio'){pbtPintar();pbtCargar()}},60))},0);

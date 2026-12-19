/* Contablemente App · Tarea 146: editar la cuenta de los pagos de nómina, planilla y prestaciones; pago de provisiones.
   1) En el recuadro del pago (3. Pago y 4. Seguridad social), cada pago registrado a mano se puede corregir: cuenta de banco o caja y fecha
      (dentro del mismo mes). Las cuentas por pagar que se debitan se cambian en 6. Cuentas PUC.
   2) En 5. Provisiones, recuadro "Pago de prestaciones": cesantías, intereses de cesantías, prima y vacaciones. Toma lo causado en los
      comprobantes NM del año elegido, resta lo ya pagado y crea el CE (débito a la cuenta por pagar de la prestación por empleado, crédito al banco). */
const NP2T={ces:['Cesantías','pCes'],int:['Intereses de cesantías','pInt'],prima:['Prima de servicios','pPrima'],vac:['Vacaciones','pVac']};
let NP2={tipo:'',anio:0};
async function np2CompsAn(a,m){if(a===S.anio)return npComps(m);const n=S.cfg.nit;let d=null;try{if(db)d=await dget(LDP(n,a,m));else d=lsGet(LLS(n,a,m))}catch(e){}try{return d&&d.comps?JSON.parse(d.comps):[]}catch(e){return[]}}
function np2TipoDef(){return MESV<=2?'ces':MESV===6||MESV===12?'prima':'vac'}
function np2AnioDef(t){return(t==='ces'||t==='int')&&MESV<=2?S.anio-1:S.anio}
/* causado (créditos de la cuenta en los NM) menos pagado (débitos en CE de pago), por empleado */
async function np2Saldos(tipo,a){const C=npCtas(),cta=C[NP2T[tipo][1]],G={},hasta=a===S.anio?MESV:12;
  for(let m=1;m<=hasta;m++)for(const x of await np2CompsAn(a,m)){if(x.anu||!String(x.k||'').startsWith('NOM|'))continue;for(const l of x.l)if(l[0]===cta)G[l[1]]=(G[l[1]]||0)+(+l[3]||0)-(+l[2]||0)}
  const pref='PAG|prov:'+tipo+':'+a+':';
  for(const y of [a,S.anio].filter((v,i,A)=>A.indexOf(v)===i))for(let m=1;m<=12;m++){if(y===S.anio&&m>MESV)break;for(const x of await np2CompsAn(y,m)){if(x.anu||!String(x.k||'').startsWith(pref))continue;for(const l of x.l)if(l[0]===cta)G[l[1]]=(G[l[1]]||0)-(+l[2]||0)}}
  return Object.entries(G).map(([t,v])=>({t,v:rr2(v)})).filter(z=>z.v>=1)}
async function np2ProvHtml(){const tipo=NP2.tipo||np2TipoDef(),a=NP2.anio||np2AnioDef(tipo),C=npCtas(),cta=C[NP2T[tipo][1]];
  const L=await np2Saldos(tipo,a),tot=rr2(L.reduce((s,z)=>s+z.v,0));
  const fec=`${S.anio}-${mm(MESV)}-${String(new Date(S.anio,MESV,0).getDate()).padStart(2,'0')}`;
  const anios=[S.anio-1,S.anio].map(y=>`<option${y===a?' selected':''}>${y}</option>`).join('');
  return`<div class="box" id="np2prov" style="max-width:1100px;margin:12px 0"><b>Pago de prestaciones sociales</b>
  <div class="row" style="margin:6px 0"><label>Prestación <select id="np2tipo">${Object.entries(NP2T).map(([k,v])=>`<option value="${k}"${k===tipo?' selected':''}>${v[0]}</option>`).join('')}</select></label>
  <label>Causadas en el año <select id="np2anio">${anios}</select></label></div>
  <p class="legend" style="margin:4px 0">Saldo por pagar en ${esc(cta)} (causado en los comprobantes NM menos lo ya pagado). Cesantías: consignar al fondo a más tardar el 14 de febrero (Ley 50 de 1990, art. 99); intereses: pagar al trabajador en enero (Ley 52 de 1975); prima: 30 de junio y 20 de diciembre (CST art. 306).</p>
  ${L.length?`<table class="t" style="max-width:700px"><thead><tr><th><input type="checkbox" id="np2all" checked></th><th>Empleado</th><th style="text-align:right">Saldo</th><th style="text-align:right">Valor a pagar</th></tr></thead><tbody>
  ${L.map(z=>`<tr><td><input type="checkbox" class="np2ck" data-t="${esc(z.t)}" checked></td><td><b>${esc(npNombre(z.t)||z.t)}</b><small style="display:block">${esc(z.t)}</small></td><td style="text-align:right">${fm(z.v)}</td><td style="text-align:right"><input class="np2v" data-t="${esc(z.t)}" value="${z.v}" style="width:120px;text-align:right"></td></tr>`).join('')}
  <tr><td></td><td><b>Total</b></td><td style="text-align:right"><b>${fm(tot)}</b></td><td></td></tr></tbody></table>
  <div class="row" style="margin-top:6px"><label>Sale de la cuenta <select id="np2cta">${npBancoOpts()}</select></label>${npTerHtml('np2ter','','','')}<label>Fecha del pago <input type="date" id="np2fec" value="${fec}"></label><button class="pri" id="np2go" data-keep="1">Registrar pago</button></div>`
  :`<p class="note">No hay saldo pendiente de ${esc(NP2T[tipo][0].toLowerCase())} causado en ${a}${a===S.anio?' hasta '+esc(MESL[MESV]):''}.</p>`}
  <p class="note" id="np2msg"></p></div>`}
async function np2Registrar(){const tipo=$('#np2tipo').value,a=+$('#np2anio').value,c=$('#np2cta').value,f=$('#np2fec').value,msg=$('#np2msg'),C=npCtas(),cta=C[NP2T[tipo][1]];const ter=npEsPas(c)?idN(($('#np2ter')||{}).value||''):'';
  const L=[...document.querySelectorAll('.np2ck')].filter(x=>x.checked).map(x=>{const v=rr2(+String((document.querySelector(`.np2v[data-t="${x.dataset.t}"]`)||{}).value||'0').replace(/[^\d.,-]/g,'').replace(/\./g,'').replace(',','.'));return[x.dataset.t,v]}).filter(z=>z[1]>0);
  if(!L.length){msg.textContent='Marque al menos un empleado con valor.';return}if(!c||!f){msg.textContent='Elija la cuenta y la fecha.';return}if(npEsPas(c)&&!ter){msg.textContent='Escriba el NIT del socio o tercero que prestó el dinero.';return}
  if(+f.slice(0,4)!==S.anio){msg.textContent='La fecha debe ser del año '+S.anio+'.';return}const mp=+f.slice(5,7);
  if(typeof mesCerrado==='function'&&mesCerrado(mp)){msg.textContent=`${MESL[mp]} está cerrado.`;return}
  const tot=rr2(L.reduce((s,z)=>s+z[1],0)),n=S.cfg.nit,mv=MESV,det=`Pago ${NP2T[tipo][0].toLowerCase()} ${a}`;let res='';
  try{MESV=mp;await loadLibro(n,S.anio,mp);const num=await nextNum('CE');
    const x={id:'CE-'+num+'-'+Date.now().toString(36),t:'CE',n:num,f,ter:L.length===1?idN(L[0][0]):'',det,l:[...L.map(z=>[cta,idN(z[0]),z[1],0,`${det} ${npNombre(z[0])}`.trim()]),[c,ter,0,tot,det+(ter?' (préstamo)':'')]],
      k:'PAG|prov:'+tipo+':'+a+':'+Date.now().toString(36),src:'nompago',por:ME.id||'',at:Date.now()};
    x.l.sort((a,b)=>String(a[0]).localeCompare(String(b[0]))||String(a[1]).localeCompare(String(b[1])));LIB.comps.push(x);res=(await saveLibro())?`Se creó ${x.t}-${x.n} en ${MESL[mp]} por ${fm(tot)}.`:'No se pudo guardar el libro.'}
  catch(e){res='No se pudo: '+(e&&e.message||e)}finally{MESV=mv;try{await loadLibro(n,S.anio,MESV)}catch(e){}}
  NP2={tipo,anio:a};await renderNom();const z=$('#np2msg');if(z)z.textContent=res}
/* corregir un pago registrado a mano */
async function np2EdHtml(tipo){const per=npPer(MESV);let key;
  if(tipo==='nom')key='nom:'+per+':';else{const r=ssRows().find(x=>String(x.per||'')===per);if(!r)return'';key='pla:'+(r.planilla||r.archivo||r.per)}
  const desde=tipo==='nom'?MESV:Math.max(MESV,npMes((ssRows().find(x=>String(x.per||'')===per)||{}).pago||per));
  const P=(await npBuscarPago(key,desde)).filter(x=>x.man&&x.comp),C=npCtas();
  const cx=tipo==='nom'?C.pagar:[C.pSalud,C.pPen,C.pArl,C.pPara].join(', ');
  return`<div id="np2ed" style="margin-top:6px">${P.map(x=>`<div class="row" style="margin:4px 0;align-items:center"><b>${esc(x.comp)}</b> <span class="legend">${esc(MESL[x.m])}</span>
    <label>Cuenta <select class="np2c" data-comp="${esc(x.comp)}" data-m="${x.m}" data-old="${esc(x.c)}">${npBancoOpts(x.c)}</select></label>${npTerHtml('','np2t',x.ter||'',x.c)}
    <label>Fecha <input type="date" class="np2f" data-comp="${esc(x.comp)}" value="${esc(x.f)}" min="${S.anio}-${mm(x.m)}-01" max="${S.anio}-${mm(x.m)}-${String(new Date(S.anio,x.m,0).getDate()).padStart(2,'0')}"></label>
    <button data-np2ed="${esc(x.comp)}" data-keep="1">Guardar cambio</button></div>`).join('')}
    <p class="legend" style="margin:4px 0">Cuentas por pagar que se debitan: ${esc(cx)} · <a href="#" data-np2cta="1">cambiarlas en 6. Cuentas PUC</a>${P.length?'':' · Los pagos que vienen del extracto toman la cuenta del banco asociada en Bancos.'}</p><p class="note" id="np2edmsg"></p></div>`}
async function np2Editar(b){const comp=b.dataset.np2ed,s=document.querySelector(`.np2c[data-comp="${comp}"]`),fi=document.querySelector(`.np2f[data-comp="${comp}"]`),m=+s.dataset.m,old=s.dataset.old,nc=s.value,nf=fi.value;const te=document.querySelector(`.np2t`)&&s.closest('.row').querySelector('.np2t'),nt=npEsPas(nc)?idN(te&&te.value||''):'';
  const msg=$('#np2edmsg');if(npEsPas(nc)&&!nt){msg.textContent='Escriba el NIT del socio o tercero que prestó el dinero.';return}if(+nf.slice(5,7)!==m||+nf.slice(0,4)!==S.anio){msg.textContent=`La fecha debe quedar en ${MESL[m]}. Para otro mes, anule el comprobante en el libro y regístrelo de nuevo.`;return}
  if(typeof mesCerrado==='function'&&mesCerrado(m)){msg.textContent=`${MESL[m]} está cerrado.`;return}
  const[t,nn]=comp.split('-'),n=S.cfg.nit,mv=MESV;let res='';
  try{MESV=m;await loadLibro(n,S.anio,m);const x=LIB.comps.find(y=>y.t===t&&String(y.n)===nn&&!y.anu&&String(y.k||'').startsWith('PAG|'));
    if(!x)res='No encontré el comprobante.';else{let k=0;for(const l of x.l)if(l[0]===old&&+l[3]>0){l[0]=nc;l[1]=nt;k++}x.f=nf;x.ed=Date.now();x.l.sort((a,b)=>String(a[0]).localeCompare(String(b[0]))||String(a[1]).localeCompare(String(b[1])));res=(await saveLibro())?`${comp} actualizado: cuenta ${nc}, fecha ${nf}.`:'No se pudo guardar el libro.'}}
  catch(e){res='No se pudo: '+(e&&e.message||e)}finally{MESV=mv;try{await loadLibro(n,S.anio,MESV)}catch(e){}}
  await renderNom();const z=$('#np2edmsg');if(z)z.textContent=res}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  const b=t.closest('[data-np2ed]');if(b){b.disabled=true;np2Editar(b).finally(()=>{b.disabled=false});return}
  if(t.closest('#np2go')){const g=t.closest('#np2go');g.disabled=true;np2Registrar().finally(()=>{g.disabled=false});return}
  if(t.closest('[data-np2cta]')){e.preventDefault();NTAB='cta';renderNom();return}
  if(t.id==='np2all')document.querySelectorAll('.np2ck').forEach(x=>x.checked=t.checked)});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='np2tipo'){NP2={tipo:t.value,anio:np2AnioDef(t.value)};renderNom()}else if(t.id==='np2anio'){NP2={tipo:$('#np2tipo').value,anio:+t.value};renderNom()}});
setTimeout(()=>{const o=window.renderNom;if(typeof o!=='function')return;window.renderNom=async function(...a){const r=await o.apply(this,a);
  try{if(VIEW==='nomina'&&(NTAB==='pago'||NTAB==='ssn')){const bx=$('#npbox');if(bx){const h=await np2EdHtml(NTAB==='pago'?'nom':'pla');const b2=$('#npbox');if(b2&&h){const o2=b2.querySelector('#np2ed');if(o2)o2.remove();const m=b2.querySelector('#npmsg');m?m.insertAdjacentHTML('beforebegin',h):b2.insertAdjacentHTML('beforeend',h)}}}
    if(VIEW==='nomina'&&NTAB==='prov'){const c=$('#nm-prov');if(c){const h=await np2ProvHtml();const c2=$('#nm-prov');if(c2&&NTAB==='prov'){const o2=c2.querySelector('#np2prov');if(o2)o2.remove();c2.insertAdjacentHTML('beforeend',h)}}}}catch(x){console.log('nompagos2',x)}return r}},0);

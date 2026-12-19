/* Contablemente App · Retenciones dentro de Codificación (pedido del 11-dic-2026; adelanta la tarea 84).
   Recuadro por factura según el régimen:
   - Ordinario: retención en la fuente (renta), ReteICA y ReteIVA. En compras son las que practica la empresa
     (sugeridas por Retenciones en compras, se pueden corregir); en ventas, las que le practicó el cliente.
   - SIMPLE: solo ReteIVA. El art. 911 E.T. deja al SIMPLE fuera de retenciones de renta e ICA, salvo pagos
     laborales, sin perjuicio de la retención de IVA (num. 9, art. 437-2 E.T.).
   Datos: PUC.rt.doc[k] = {rf, ri, riv} (mismo lugar que las reglas de retención); cuentas en PUC.rt.cta. */
const RC_DEF={rfc:'236540',ric:'236801',rivc:'236705',rfv:'135515',riv:'135518',rivv:'135517'};
const rcSimple=()=>(FICHA.regimen||'simple')==='simple';
const rcCtas=()=>{const R=rtC();if(!R.cta)R.cta={};return Object.assign({},RC_DEF,R.cta)};
const rcCampos=()=>rcSimple()?[['riv','ReteIVA']]:[['rf','Retención en la fuente (renta)'],['ri','ReteICA'],['riv','ReteIVA']];
const rcDoc=d=>rtC().doc[d.k]||{};
const rcHas=v=>v!==undefined&&v!==null&&v!=='';
/* valores de la factura: lo escrito a mano; en compras del ordinario, lo calculado si no hay nada escrito */
const rcTer=k=>{const R=rtC();if(!R.tr)R.tr={};return R.tr[k]||{}};
/* regla del tercero: rf en % del subtotal, ri por mil del subtotal, riv en % del IVA */
const rcRegla=(d,f,T)=>!rcHas(T[f])?null:Math.round((f==='riv'?d.iva:d.sub)*(+T[f])/(f==='ri'?1000:100));
function rcVals(d){const O=rcDoc(d),T=rcTer(tkey(d)),o={},src={};let r=null;if(d.dir==='c'&&!rcSimple()&&typeof retRow==='function'&&RETD){try{r=retRow(d)}catch(e){}}
  for(const[f]of rcCampos()){const g=rcRegla(d,f,T);if(rcHas(O[f])){o[f]=+O[f];src[f]='doc'}else if(g!==null){o[f]=g;src[f]='ter'}else{o[f]=r&&f!=='riv'?(r[f]||0):0;src[f]=o[f]?'calc':''}}
  return{o,r,src,T}}
function retVentas(d){if(d.dir!=='v')return[];const V=rcVals(d).o,CT=rcCtas(),L=[],N={rf:['rfv','Retención en la fuente que le practicó el cliente'],ri:['riv','ReteICA que le practicó el cliente'],riv:['rivv','ReteIVA que le practicó el cliente']};
  for(const[f]of rcCampos())if(V[f])L.push({cta:CT[N[f][0]],det:N[f][1],val:V[f]});return L}
/* compras: lo escrito en la factura, la regla del tercero o lo calculado por Retenciones en compras */
window.retAsiento=function(d){if(d.dir!=='c')return[];const{o,r}=rcVals(d),CT=rcCtas(),L=[];
  if(o.rf)L.push({cta:r&&r.c&&r.c.cta?r.c.cta:CT.rfc,det:'Retención en la fuente'+(r&&r.c?': '+r.c.n:''),val:o.rf});
  if(o.ri)L.push({cta:r&&r.M?r.M.cta:CT.ric,det:'ReteICA'+(r&&r.M?' '+r.M.n:''),val:o.ri});
  if(o.riv)L.push({cta:CT.rivc,det:'ReteIVA practicada',val:o.riv});return L};
function rcCell(d){const{o}=rcVals(d),t=Object.values(o).reduce((a,v)=>a+v,0),sg=d.neg?-1:1;
  return `${t?`<b>${fm(sg*t)}</b><small class="legend" style="display:block">${d.dir==='c'?'Neto a pagar':'Neto a cobrar'}: ${fm(sg*(d.tot-t))}</small>`:''}<button class="sm" data-rcopen="${esc(d.k)}" title="${d.dir==='c'?'Retenciones que practica la empresa':'Retenciones que le practicó el cliente'}">${XC.ret===d.k?'Cerrar':'Retenciones'}</button>`}
function rcBox(d,cols){cols=cols||13;const{o,r,src}=rcVals(d),O=rcDoc(d),CT=rcCtas(),c=d.dir==='c',sim=rcSimple();
  const ctk={rf:c?'rfc':'rfv',ri:c?'ric':'riv',riv:c?'rivc':'rivv'};
  const sug=f=>src[f]==='ter'?`<small class="legend" style="display:block">Por la regla del ${c?'proveedor':'cliente'}: ${fm(o[f])}</small>`:src[f]==='calc'?`<small class="legend" style="display:block">Calculada: ${fm(o[f])}${f==='rf'&&r&&r.c?' · '+esc(r.c.n):''}</small>`:'';
  const cmp=c&&!sim&&r?`Base ${fm(d.sub)} · IVA ${fm(d.iva)}. Las calculadas salen de Retenciones en compras (concepto, base mínima y tarifa); escriba otro valor para corregirlas.`:`Base ${fm(d.sub)} · IVA ${fm(d.iva)}.`;
  const nota=sim?(c?'Régimen SIMPLE: no practica retención de renta ni de ICA (art. 911 E.T.). Escriba la ReteIVA solo si la practicó.':'Régimen SIMPLE: escriba la ReteIVA que le practicó el cliente, según su certificado. Va a la casilla 70 del anticipo 2593.')
    :(c?'Retenciones que la empresa le practicó al proveedor. Van al asiento como cuentas por pagar (2365, 2367 y 2368).':'Retenciones que le practicó el cliente, según su certificado. Van al asiento como anticipo de impuestos (1355) y bajan la cuenta por cobrar.');
  return `<tr class="rcbox"><td colspan="${cols}"><div class="box" style="margin:4px 0"><b>${c?'Retenciones practicadas':'Retenciones que le practicaron'} · ${esc(d.pf)} · ${esc(d.nom)}</b>
    <p class="note">${nota} ${cmp}</p><div class="form">`+rcCampos().map(([f,n])=>`<label>${n}<input class="v" data-rcf="${f}" data-rck="${esc(d.k)}" inputmode="numeric" value="${rcHas(O[f])?NF.format(+O[f]):''}" placeholder="${fm(o[f]).replace('$','')}">${sug(f)}<small class="legend" style="display:block">Cuenta <input class="v" style="width:90px;text-align:left" data-rcc="${ctk[f]}" value="${esc(CT[ctk[f]])}"> ${esc(pucName(CT[ctk[f]])||'')}</small></label>`).join('')+
    `</div><div class="row" style="align-items:end"><label>Tarifa ReteIVA (% del IVA)<input class="v" id="rcpct" inputmode="decimal" value="15" style="width:80px"></label><button class="pri sm" data-rccalc="${esc(d.k)}">Calcular en esta factura</button><button class="pri sm" data-rccalct="${esc(d.k)}">Calcular en todas las facturas de ${esc(d.nom)}</button><button class="sm" data-rcclr="${esc(d.k)}">Quitar valores escritos</button><button class="pri" data-rcok="1" style="margin-left:auto">OK</button></div><p class="legend">La ReteIVA general es el 15% del IVA (art. 437-1 E.T.). Con 15%: ${fm(Math.round(d.iva*0.15))}.</p></div></td></tr>`}
const rcNum=v=>{const s=String(v).trim();if(!s)return null;return +s.replace(/[^\d,-]/g,'').replace(',','.')||0};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.rcf){const R=rtC(),k=t.dataset.rck,o=R.doc[k]||(R.doc[k]={}),v=rcNum(t.value);if(v===null)delete o[t.dataset.rcf];else o[t.dataset.rcf]=v;if(!Object.keys(o).length)delete R.doc[k];persist();rcRender();return}
  if(t.dataset.rcc){const R=rtC();if(!R.cta)R.cta={};const v=t.value.replace(/\D/g,'');if(v&&v.length<6){t.value=rcCtas()[t.dataset.rcc];return}if(v)R.cta[t.dataset.rcc]=v;else delete R.cta[t.dataset.rcc];persist();rcRender()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rcopen],[data-rcclr]');if(!b)return;
  if(b.dataset.rcopen!==undefined){XC.ret=XC.ret===b.dataset.rcopen?'':b.dataset.rcopen;if(!RETD&&typeof loadRet==='function')loadRet().then(rcRender);rcRender();return}
  const R=rtC(),o=R.doc[b.dataset.rcclr];if(o){delete o.rf;delete o.ri;delete o.riv;if(!Object.keys(o).length)delete R.doc[b.dataset.rcclr]}persist();rcRender()});
/* SIMPLE: la ReteIVA de las ventas escrita en Codificación alimenta la sugerida de la casilla 70 */
setTimeout(()=>{if(typeof bimDian!=='function')return;const o=window.bimDian;window.bimDian=function(b){const r=o.apply(this,arguments);try{let s=0,n=0;
  for(const d of rcDocsV()){if(d.dir!=='v'||Math.ceil(+d.m/2)!==b)continue;const v=rcVals(d);if(v.src.riv==='doc'||v.src.riv==='ter'){s+=(d.neg?-1:1)*v.o.riv;n++}}
  if(n){r.retiDian=r.reti;r.reti=Math.round(s)}}catch(e){}return r}},0);

/* Numeral 1 (por proveedor o cliente): regla de retención que se aplica a todas sus facturas, salvo las que tengan valor escrito */
function rcTerCell(t,dir){const T=rcTer(t.k),n=rcCampos().filter(([f])=>rcHas(T[f])).length;
  return `<button class="sm" data-rcter="${esc(t.k)}" title="Tarifas de retención para todas las facturas de este ${dir==='c'?'proveedor':'cliente'}">${XC.rter===t.k?'Cerrar':'Retenciones'}${n?' ('+n+')':''}</button>`}
function rcTerBox(t,dir,cols){const T=rcTer(t.k),c=dir==='c',U={rf:['% del subtotal',100],ri:['por mil del subtotal',1000],riv:['% del IVA',100]};
  const ej=f=>rcHas(T[f])?` <small class="legend">En el periodo: ${fm(Math.round((f==='riv'?t.iva:t.sub)*(+T[f])/U[f][1]))}</small>`:'';
  return `<tr class="rcbox"><td colspan="${cols}" style="background:var(--skybg);border-left:4px solid var(--em);padding:10px 14px"><b>Retenciones de ${esc(t.nom)} · ${esc(t.nit)}</b>
    <p class="note">${c?'Tarifas que la empresa le retiene a este proveedor':'Tarifas que este cliente le retiene a la empresa'}. Se aplican a todas sus facturas; una factura con valor escrito en el numeral 2 manda sobre la regla. ${rcSimple()?'Régimen SIMPLE: solo ReteIVA (art. 911 E.T.).':c&&RETD?'Si deja una casilla vacía, se usa lo calculado en Retenciones en compras.':''}</p><div class="form">`+
    rcCampos().map(([f,n])=>`<label>${n} (${U[f][0]})<input class="v" data-rctf="${f}" data-rctk="${esc(t.k)}" inputmode="decimal" value="${rcHas(T[f])?String(T[f]).replace('.',','):''}" placeholder="${f==='riv'?'15':f==='ri'?'9,66':'2,5'}">${ej(f)}</label>`).join('')+`</div><div class="row"><button class="pri" data-rcok="1" style="margin-left:auto">OK</button></div></td></tr>`}
const rcRender=()=>{try{if(typeof renderCodif==='function')renderCodif()}catch(e){}try{if(typeof renderXml==='function')renderXml()}catch(e){}};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.rctf)return;const R=rtC();if(!R.tr)R.tr={};const k=t.dataset.rctk,o=R.tr[k]||(R.tr[k]={}),s=t.value.trim();
  if(!s)delete o[t.dataset.rctf];else o[t.dataset.rctf]=+s.replace(/[^\d,.]/g,'').replace(',','.')||0;if(!Object.keys(o).length)delete R.tr[k];persist();rcRender()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rcter]');if(!b)return;XC.rter=XC.rter===b.dataset.rcter?'':b.dataset.rcter;if(!RETD&&typeof loadRet==='function')loadRet().then(rcRender);rcRender()});

/* ReteIVA de ventas codificada, por bimestre: va sola a la casilla 70 del 2593 si no hay valor escrito en la hoja IVA */
const rcDocsV=()=>{const D=XD.docs;if(D.some(d=>d.lis)||typeof lisDocs!=='function')return D;try{return D.concat(lisDocs())}catch(e){return D}};
function rcRetBim(b){let s=0,n=0;for(const d of rcDocsV()){if(d.dir!=='v'||Math.ceil(+d.m/2)!==b)continue;const v=rcVals(d);if(v.src.riv==='doc'||v.src.riv==='ter'){s+=(d.neg?-1:1)*v.o.riv;n++}}return{s:Math.round(s),n}}
function rcRetAny(){for(let b=1;b<=6;b++)if(rcRetBim(b).n)return true;return false}

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rccalc],[data-rccalct]');if(!b)return;
  const pct=+String(($('#rcpct')||{}).value||'15').replace(',','.')||0,k=b.dataset.rccalc||b.dataset.rccalct,d=XD.docs.find(x=>x.k===k);if(!d)return;const R=rtC();
  if(b.dataset.rccalc){const o=R.doc[k]||(R.doc[k]={});o.riv=Math.round(d.iva*pct/100)}
  else{if(!R.tr)R.tr={};const t=tkey(d),o=R.tr[t]||(R.tr[t]={});o.riv=pct;if(R.doc[k])delete R.doc[k].riv}
  persist();rcRender()});

/* OK: guarda lo escrito (el cambio ya se guardó al salir de la casilla) y cierra el recuadro */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rcok]');if(!b)return;const a=document.activeElement;if(a&&a.matches&&a.matches('[data-rcf],[data-rctf],[data-rcc]'))a.dispatchEvent(new Event('change',{bubbles:true}));XC.ret='';XC.rter='';rcRender()});

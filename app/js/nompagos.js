/* Contablemente App · Tarea 135 (opción C): pago de la nómina y de la planilla PILA sin duplicar.
   1) En Bancos, los movimientos de salida que coinciden con una planilla cargada (valor total y fecha cercana al pago) o con la nómina de un mes
      (neto de un empleado o total del mes, según el comprobante NM) se codifican solos y se reparten en las cuentas por pagar:
      planilla → salud, pensión, ARL y caja por pagar con los mismos terceros del NM (o los totales de la planilla si no hay NM) + intereses de mora;
      nómina → 250505 salarios por pagar por empleado. Luego salen como CE con "Pasar codificados al libro".
   2) Si el mes del pago no tiene extracto, Nómina ofrece "Registrar pago sin extracto" (banco y fecha) y crea el CE. Cuando después se carga el extracto,
      el movimiento se cruza con ese CE en vez de pasarse otra vez.
   3) Nómina muestra el estado: pagado (de qué banco, cuándo, con qué comprobante) o pendiente. */
const NPMORA='530520';
let NPLC={};
async function npComps(m){const n=S.cfg.nit,a=S.anio,k=n+'|'+a+'|'+m;if(m<1||m>12)return[];
  if(typeof LIB!=='undefined'&&LIB.ok&&LIB.k===k)return LIB.comps;if(NPLC[k])return NPLC[k];let d=null;
  try{if(db)d=await dget(LDP(n,a,m));else d=lsGet(LLS(n,a,m))}catch(e){}let c=[];try{c=d&&d.comps?JSON.parse(d.comps):[]}catch(e){}NPLC[k]=c;return c}
setTimeout(()=>{const o=window.saveLibro;if(typeof o==='function')window.saveLibro=async function(...a){const r=await o.apply(this,a);NPLC={};return r}},0);
const npMes=per=>+String(per).slice(5,7),npPer=m=>S.anio+'-'+mm(m);
async function npNM(per){if(String(per).slice(0,4)!==String(S.anio))return null;return(await npComps(npMes(per))).find(x=>x.k==='NOM|'+per&&!x.anu)||null}
function npCtas(){try{if(typeof nomCtas==='function')nomCtas()}catch(e){}return NOMCTA}
/* reparto del pago de una planilla */
async function npSplitPla(r){const C=npCtas(),T=rr2(+r.total||0);if(!T)return null;const nm=await npNM(r.per),ac=[C.pSalud,C.pPen,C.pArl,C.pPara];let L=[];
  if(nm){const G={};for(const l of nm.l)if(ac.includes(l[0])&&+l[3]>0){const k=l[0]+'|'+l[1];G[k]=(G[k]||0)+(+l[3])}L=Object.entries(G).map(([k,v])=>{const[c,t]=k.split('|');return[c,t,rr2(v),'Pago planilla '+r.per]})}
  let s=rr2(L.reduce((a,l)=>a+l[2],0));
  if(!nm||s-T>=1){L=[];const p=x=>rr2(+x||0);if(p(r.pen))L.push([C.pPen,'',p(r.pen),'Pensión planilla '+r.per]);if(p(r.sal))L.push([C.pSalud,'',p(r.sal),'Salud planilla '+r.per]);
    if(p(r.arl))L.push([C.pArl,idN(NOM.d&&NOM.d.cfg&&NOM.d.cfg.arlNit||''),p(r.arl),'ARL planilla '+r.per]);if(p(r.ccf))L.push([C.pPara,idN(NOM.d&&NOM.d.cfg&&NOM.d.cfg.cajaNit||''),p(r.ccf),'Caja planilla '+r.per]);s=rr2(L.reduce((a,l)=>a+l[2],0))}
  const d=rr2(T-s);if(d>=0.01)L.push([(+r.mora||+r.penInt)||nm?NPMORA:C.pPara,'',d,(+r.mora||+r.penInt)||nm?'Intereses de mora planilla '+r.per:'Parafiscales planilla '+r.per]);
  if(Math.abs(rr2(L.reduce((a,l)=>a+l[2],0))-T)>=0.01||!L.length)return null;return L}
/* netos de la nómina de un periodo, por empleado (líneas crédito de 250505 del NM) */
async function npNetos(per){const nm=await npNM(per);if(!nm)return null;const C=npCtas(),G={};for(const l of nm.l)if(l[0]===C.pagar&&+l[3]>0)G[l[1]]=(G[l[1]]||0)+(+l[3]);
  return Object.entries(G).map(([t,v])=>({t,v:rr2(v)}))}
const npDias=(a,b)=>Math.abs((new Date(a)-new Date(b))/864e5);
function npNombre(t){try{const e=NOM.d.emps.find(x=>idN(x.id)===idN(t));if(e)return e.nom;if(typeof TER!=='undefined'&&TER[t])return TER[t].n||TER[t].nom||''}catch(e){}return''}
/* busca pagos en los movimientos del mes de Bancos */
async function npAutoBanco(m){const D=BANM.m[m];if(!D)return 0;try{await nomLoad()}catch(e){}let n=0;
  const usados=new Set();for(const c in D)for(const x of D[c].mov||[])if(x.auto)usados.add(x.auto);
  const libM=[];for(const pm of [m,m-1,m-2])if(pm>=1)libM.push(...await npComps(pm));
  for(const c in D)for(const x of D[c].mov||[]){if(x.v>=0||x.cx||(x.cta&&!x.rg&&!x.split))continue;if(x.split)continue;const v=rr2(-x.v);
    /* planilla */
    let hecho=false;for(const r of ssRows()){const key='pla:'+(r.planilla||r.archivo||r.per);if(usados.has(key)||Math.abs(v-(+r.total||0))>=1)continue;
      if(r.pago?npDias(r.pago,x.f)>7:npMes(x.f)<npMes(r.per))continue;
      const man=libM.find(y=>y.k==='PAG|'+key&&!y.anu);if(man){const i=man.l.findIndex(l=>l[0]===c);if(i>=0){x.cx=man.id+'#'+i;n++}else x.autoT=`Ya registrado a mano (${man.t}-${man.n}) desde otra cuenta: revise`;usados.add(key);hecho=true;break}
      const L=await npSplitPla(r);if(!L)continue;x.split=L;x.cta=L[0][0];x.ter='';x.auto=key;x.autoT=`Planilla PILA ${r.per}`;delete x.rg;usados.add(key);n++;hecho=true;break}
    if(hecho)continue;
    /* nómina */
    const mf=npMes(x.f);for(const pm of [mf,mf-1,mf-2]){if(pm<1)continue;const per=npPer(pm),N=await npNetos(per);if(!N||!N.length)continue;
      const keyT='nom:'+per+':*',man=libM.find(y=>String(y.k||'').startsWith('PAG|nom:'+per+':')&&!y.anu&&Math.abs(y.l.filter(l=>/^11/.test(l[0])).reduce((a,l)=>a+(+l[3]),0)-v)<1);
      if(man){const i=man.l.findIndex(l=>l[0]===c);if(i>=0){x.cx=man.id+'#'+i;n++}else x.autoT=`Ya registrado a mano (${man.t}-${man.n}) desde otra cuenta: revise`;hecho=true;break}
      const libres=N.filter(z=>!usados.has('nom:'+per+':'+z.t)&&!usados.has(keyT));
      const uno=libres.find(z=>Math.abs(z.v-v)<1);
      if(uno){x.split=[[npCtas().pagar,uno.t,uno.v,`Pago nómina ${per} ${npNombre(uno.t)}`.trim()]];x.cta=npCtas().pagar;x.ter=uno.t;x.auto='nom:'+per+':'+uno.t;x.autoT=`Nómina ${per} · ${npNombre(uno.t)||uno.t}`;delete x.rg;usados.add(x.auto);n++;hecho=true;break}
      const tot=rr2(libres.reduce((a,z)=>a+z.v,0));
      if(libres.length>1&&Math.abs(tot-v)<1&&libres.length===N.length){x.split=libres.map(z=>[npCtas().pagar,z.t,z.v,`Pago nómina ${per} ${npNombre(z.t)}`.trim()]);x.cta=npCtas().pagar;x.ter='';x.auto=keyT;x.autoT=`Nómina ${per} · ${libres.length} empleados`;delete x.rg;usados.add(keyT);n++;hecho=true;break}}}
  return n}
setTimeout(()=>{const o=window.renderBanco;if(typeof o!=='function')return;let NPRUN=0;
  window.renderBanco=function(...a){const r=o.apply(this,a);const go=async()=>{try{if(VIEW!=='banco'||NPRUN||!BANM.m[MESV])return;NPRUN=1;const n=await npAutoBanco(MESV);if(n){await banSave(MESV);NPRUN=0;const m=$('#bnmsg');renderBanco();if(m)m.textContent=`Se reconocieron ${n} pago${n===1?'':'s'} de nómina o planilla y se codificaron solos (revíselos y páselos al libro).`;return}NPRUN=0;npMarcar()}catch(e){NPRUN=0;console.log('nompagos',e)}};
    if(r&&r.then)r.then(go,go);else go();return r}},0);
/* en la tabla de movimientos: nota con el reparto */
function npMarcar(){const D=BANM.m[MESV]||{},E=D[BF.cta];if(!E)return;for(const x of E.mov||[]){if(!x.split)continue;const i=[...document.querySelectorAll('#bntab [data-bnc][data-f="cta"]')].find(z=>z.dataset.bnc===x.id);if(!i)continue;const td=i.closest('td');if(!td||td.querySelector('.npsp'))continue;
    td.insertAdjacentHTML('beforeend',`<small class="npsp" style="display:block;color:#0b6b4c" title="${esc(x.split.map(l=>l[0]+' '+fm(l[2])).join(' · '))}">${esc(x.autoT||'Pago repartido')} · ${x.split.length} línea${x.split.length===1?'':'s'}</small>`)}}
/* ---------- estado y pago sin extracto, en Nómina ---------- */
async function npBuscarPago(prefijo,desde){const out=[];for(let m=desde;m<=Math.min(12,desde+2);m++){let D=null;try{D=await banLoad(m)}catch(e){}const libM=await npComps(m);
    for(const c in (D||{}))for(const x of D[c].mov||[]){if(x.auto&&x.auto.startsWith(prefijo)){const o=libM.find(y=>y.k==='BAN|'+c+'|'+x.id&&!y.anu);out.push({m,c,f:x.f,v:-x.v,comp:o?o.t+'-'+o.n:(String(x.cx||'').startsWith('BGB:')?String(x.cx).slice(4).split('-').slice(0,2).join('-'):''),ext:1})}}
    for(const y of libM)if(String(y.k||'').startsWith('PAG|'+prefijo)&&!y.anu){const cr=y.l.filter(l=>+l[3]>0);out.push({m,c:(cr[0]||[])[0]||'',ter:(cr[0]||[])[1]||'',f:y.f,v:cr.reduce((a,l)=>a+(+l[3]),0),comp:y.t+'-'+y.n,man:1})}}
  return out}
async function npTieneExtracto(m){try{const D=await banLoad(m);return Object.values(D||{}).some(E=>(E.mov||[]).length)}catch(e){return false}}
function npCajaCtas(){const P=planAll().filter(x=>!x.ina&&/^1105/.test(x.c)&&x.c.length>=6);return P.filter(x=>!P.some(y=>y.c!==x.c&&y.c.startsWith(x.c))).map(x=>[x.c,x.n])}
function npOtrasCtas(){const P=planAll().filter(x=>!x.ina&&/^(2355|238095)/.test(x.c)&&x.c.length>=6);return P.filter(x=>!P.some(y=>y.c!==x.c&&y.c.startsWith(x.c))).map(x=>[x.c,x.n])}
function npBancoOpts(sel){const L=(typeof bcLista==='function'?bcLista():[]),pri=L.map(x=>x.cta);const srt=A=>A.slice().sort((a,b)=>a[0].localeCompare(b[0])),B=srt(banCtas());
  const o=([c,n])=>{const b=L.find(x=>x.cta===c);return`<option value="${esc(c)}"${c===sel?' selected':''}>${esc(c)} · ${esc(n)}${b?` (${esc(b.b||'')} ${esc(String(b.num||'').slice(-4))})`:''}</option>`};
  const g=(t,A)=>A.length?`<optgroup label="${t}">${A.map(o).join('')}</optgroup>`:'';
  return g('Caja',srt(npCajaCtas()))+g('Bancos',B)+g('Préstamos de socios u otros por pagar',srt(npOtrasCtas()))}
const npEsPas=c=>/^2/.test(String(c||''));
function npTerHtml(id,cls,val,c){return`<label class="npterl" style="${npEsPas(c)?'':'display:none'}">NIT del socio o tercero <input ${id?`id="${id}"`:''} ${cls?`class="${cls}"`:''} value="${esc(val||'')}" style="width:130px" placeholder="NIT"></label>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('#npcta,#np2cta,.np2c'))return;const r=t.closest('.row');const l=r&&r.querySelector('.npterl');if(l)l.style.display=npEsPas(t.value)?'':'none'});
function npFecDef(tipo,per){const r=tipo==='pla'?ssRows().find(x=>String(x.per||'')===per):null;const p=String(r&&r.pago||'');if(/^\d{4}-\d{2}-\d{2}$/.test(p)&&+p.slice(0,4)===S.anio)return p;return`${S.anio}-${mm(Math.min(12,MESV+(tipo==='pla'?1:0)))}-${tipo==='pla'?'10':String(new Date(S.anio,MESV,0).getDate()).padStart(2,'0')}`}
async function npCajaHtml(tipo){const per=npPer(MESV),pref=tipo==='nom'?'nom:'+per+':':'pla:';let titulo,valor,listo=true,key,falta='';
  if(tipo==='nom'){const N=await npNetos(per);titulo=`Pago de la nómina de ${MESL[MESV]}`;if(!N){return`<div class="box" id="npbox" style="max-width:1100px;margin:8px 0"><b>${titulo}</b><p class="note">Primero pase la nómina al libro (paso 7): el pago se identifica con el comprobante NM.</p></div>`}valor=rr2(N.reduce((a,z)=>a+z.v,0));key='nom:'+per+':*'}
  else{const r=ssRows().find(x=>String(x.per||'')===per);titulo=`Pago de la planilla PILA del periodo ${per}`;if(!r)return'';valor=+r.total||0;key='pla:'+(r.planilla||r.archivo||r.per)}
  const P=await npBuscarPago(tipo==='nom'?pref:key,tipo==='nom'?MESV:Math.max(MESV,npMes((ssRows().find(x=>String(x.per||'')===per)||{}).pago||per)));
  const pag=rr2(P.reduce((a,x)=>a+x.v,0)),pend=rr2(valor-pag);
  const est=P.length?P.map(x=>`${x.ext?'Extracto':'Registrado a mano'} · ${esc(x.c)} · ${esc(x.f)} · ${fm(x.v)}${x.comp?` · <b>${esc(x.comp)}</b>`:x.ext?' · falta pasarlo al libro en Bancos':''}`).join('<br>'):'';
  const mPg=tipo==='pla'?Math.max(MESV,npMes((ssRows().find(x=>String(x.per||'')===per)||{}).pago||per)):MESV;const conExt=(await npTieneExtracto(mPg))||(tipo==='nom'&&await npTieneExtracto(Math.min(12,MESV+1)));const sinExt=true;
  return`<div class="box" id="npbox" style="max-width:1100px;margin:8px 0"><b>${titulo}</b>: ${fm(valor)} · ${pend<1?'<span style="color:#0b6b4c;font-weight:800">Pagado</span>':`<span class="dif" style="font-weight:800">Pendiente ${fm(pend)}</span>`}
    ${est?`<p class="legend" style="margin:4px 0">${est}</p>`:''}
    ${pend>=1?(sinExt?`<div class="row"><label>Sale de la cuenta <select id="npcta">${npBancoOpts()}</select></label>${npTerHtml('npter','','','')}<label>Fecha del pago <input type="date" id="npfec" value="${npFecDef(tipo,per)}"></label><button class="pri" id="npreg" data-keep="1" data-tipo="${tipo}" data-key="${esc(key)}" data-val="${pend}">Registrar pago sin extracto</button></div><p class="legend">Crea el comprobante de egreso. Cuando cargue el extracto, ese movimiento se cruza con este CE y no se duplica.</p>`
      :'')+(conExt?`<p class="legend">Ese mes tiene extracto cargado: si el pago aparece allí, la app lo reconoce sola al cargarlo en Mes › 5. Bancos. Si lo registra aquí, no se duplica.</p>`:''):''}<p class="note" id="npmsg"></p></div>`}
async function npRegistrar(b){const tipo=b.dataset.tipo,key=b.dataset.key,c=$('#npcta').value,f=$('#npfec').value,msg=$('#npmsg');if(!c||!f){msg.textContent='Elija la cuenta y la fecha.';return}const ter=npEsPas(c)?idN(($('#npter')||{}).value||''):'';if(npEsPas(c)&&!ter){msg.textContent='Escriba el NIT del socio o tercero que prestó el dinero.';return}
  const per=npPer(MESV);let L;
  if(tipo==='nom'){const N=await npNetos(per);L=N.map(z=>[npCtas().pagar,z.t,z.v,`Pago nómina ${per} ${npNombre(z.t)}`.trim()])}
  else{const r=ssRows().find(x=>String(x.per||'')===per);L=await npSplitPla(r)}
  if(!L||!L.length){msg.textContent='No se pudo armar el reparto del pago.';return}
  const tot=rr2(L.reduce((a,l)=>a+l[2],0)),mp=+f.slice(5,7),mv=MESV,[n,a]=[S.cfg.nit,S.anio];if(+f.slice(0,4)!==a){msg.textContent='La fecha debe ser del año '+a+'.';return}
  if(typeof mesCerrado==='function'&&mesCerrado(mp)){msg.textContent=`${MESL[mp]} está cerrado.`;return}
  let res='';try{MESV=mp;await loadLibro(n,a,mp);const k='PAG|'+key;if(LIB.comps.some(y=>y.k===k&&!y.anu)){res='Ese pago ya estaba registrado.'}
    else{const num=await nextNum('CE');const x={id:'CE-'+num+'-'+Date.now().toString(36),t:'CE',n:num,f,ter:tipo==='nom'&&L.length===1?L[0][1]:'',det:(tipo==='nom'?'Pago nómina ':'Pago planilla PILA ')+per,
        l:[...L.map(l=>[l[0],idN(l[1]||''),l[2],0,l[3]]),[c,ter,0,tot,(tipo==='nom'?'Pago nómina ':'Pago planilla ')+per+(ter?' (préstamo)':'')]],k,src:'nompago',por:ME.id||'',at:Date.now()};x.l.sort((a,b)=>String(a[0]).localeCompare(String(b[0]))||String(a[1]).localeCompare(String(b[1])));LIB.comps.push(x);
      const ok=await saveLibro();res=ok?`Se creó ${x.t}-${x.n} en ${MESL[mp]} por ${fm(tot)}.`:'No se pudo guardar el libro.'}}
  catch(e){res='No se pudo: '+(e&&e.message||e)}finally{MESV=mv;try{await loadLibro(n,a,MESV)}catch(e){}}
  await renderNom();const z=$('#npmsg');if(z)z.textContent=res}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#npreg');if(b){b.disabled=true;npRegistrar(b).finally(()=>{b.disabled=false})}});
setTimeout(()=>{const o=window.renderNom;if(typeof o!=='function')return;window.renderNom=async function(...a){const r=await o.apply(this,a);
  try{if(VIEW==='nomina'&&(NTAB==='pago'||NTAB==='ssn')){const tipo=NTAB==='pago'?'nom':'pla',c=$('#nm-'+NTAB);const h=await npCajaHtml(tipo);if(VIEW==='nomina'&&c&&(NTAB==='pago'?'nom':'pla')===tipo){const o2=c.querySelector('#npbox');if(o2)o2.remove();if(h)c.insertAdjacentHTML(tipo==='pla'?'beforeend':'afterbegin',h)}}}catch(x){console.log('nompagos',x)}return r}},0);

/* Tarea 137: estado de los pagos del periodo para el check del paso 4 (se calcula aparte y se guarda en PASP; al terminar se redibujan los pasos). */
let PASP={k:'',r:null,run:false};
async function npEstadoPagos(m){const per=npPer(m),out={};
  const N=await npNetos(per);if(N){const v=rr2(N.reduce((a,z)=>a+z.v,0)),P=await npBuscarPago('nom:'+per+':',m);out.nom={v,p:rr2(P.reduce((a,x)=>a+x.v,0))}}
  const r=ssRows().find(x=>String(x.per||'')===per);if(r){const key='pla:'+(r.planilla||r.archivo||r.per),P=await npBuscarPago(key,Math.max(m,npMes(r.pago||per)));out.pla={v:+r.total||0,p:rr2(P.reduce((a,x)=>a+x.v,0))}}
  return out}
function npPasos(m){const k=S.cfg.nit+'|'+S.anio+'|'+m;if(PASP.k===k&&PASP.r)return PASP.r;if(PASP.run&&PASP.k===k)return null;PASP={k,r:null,run:true};
  npEstadoPagos(m).then(r=>{if(PASP.k===k){PASP.r=r;PASP.run=false;try{renderPasos()}catch(e){}}}).catch(()=>{if(PASP.k===k){PASP.r={};PASP.run=false}});return null}
setTimeout(()=>{for(const f of ['saveLibro','banSave']){const o=window[f];if(typeof o==='function')window[f]=async function(...a){const r=await o.apply(this,a);PASP={k:'',r:null,run:false};try{renderPasos()}catch(e){}return r}}
  window.addEventListener('hashchange',()=>{PASP={k:'',r:null,run:false}})},0);

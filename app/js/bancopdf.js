/* Contablemente App · Tarea 130: extractos bancarios en PDF y comprobante de gastos bancarios.
   1) "Cargar extracto" acepta PDF. Formatos leídos directamente: Iris (Estado Cuenta Empresarial) y Davivienda (Informe del mes).
      Otros bancos: la app le pide a Claude que lea los movimientos del texto del PDF. Los movimientos pasan por la misma revisión de columnas del Excel.
   2) Resumen del extracto (cuenta y mes): GMF (4x1000), comisiones y gastos bancarios, IVA de los servicios, intereses o rendimientos y retención.
   3) Comprobante NB (nota bancaria) por extracto, con k = 'BGB|cuenta|año-mm'. Los movimientos que entran en él quedan cruzados (no se vuelven a pasar como RC/CE).
   4) "Revisar extractos del año": tabla por mes y cuenta con el resumen y el estado del comprobante; botón para hacerlo mes a mes o todos los pendientes.
   Cuentas sugeridas (editables, se guardan por empresa en las reglas de bancos, clave '#gb'): GMF 530595, comisiones y gastos 530515, IVA 240810 (si no es responsable de IVA, póngalo como mayor valor del gasto),
   intereses 421005, retención 135515. */
if(typeof TCOMP!=='undefined'&&!TCOMP.NB)TCOMP.NB='Nota bancaria';
const BGC0={gmf:'530595',com:'530515',iva:'240810',int:'421005',ret:'135515'};
const BGN={gmf:'Gravamen a los movimientos financieros (4x1000)',com:'Comisiones y gastos bancarios',iva:'IVA de servicios bancarios',int:'Intereses y rendimientos recibidos',ret:'Retención en la fuente que le practicó el banco'};
function bgCfg(){const r=(BREG&&BREG.r)||{};const g=r['#gb']||(r['#gb']={ctas:{},nit:{}});g.ctas=g.ctas||{};g.nit=g.nit||{};return g}
function bgCta(k){return bgCfg().ctas[k]||BGC0[k]}
function bgClase(d,v){const s=norm(d);
  if(/gravamen|\bgmf\b|4\s*x\s*mil|4x1000|cuatro por mil/.test(s))return v<0?'gmf':'';
  if(/\biva\b/.test(s))return v<0?'iva':'';
  if(/retefuente|retencion|rete\s?fte|retfte/.test(s))return v<0?'ret':'';
  if(/interes(es)?\s*(pagad|abonad|ganad|de ahorro|cuenta)|rendimiento/.test(s))return v>0?'int':'';
  if(v<0&&/comision|cuota\s*(de\s*)?manejo|cuot\s*manejo|^cobro|cargo por|costo transacc|tarifa|chequera|gastos?\s*bancari|servicio(s)?\s*bancari|\bconsulta de saldo/.test(s))return'com';
  return''}
/* ---------- lectura del PDF ---------- */
const bpAcc=s=>s.replace(/(\S)\s([áéíóúñüÁÉÍÓÚÑÜ]{1,3})\s?(?=[^\s$])/g,'$1$2').replace(/\s{2,}/g,' ').trim();
function bpIris(L){const out=[];const rx=/^(\d{2})\/(\d{2})\/(\d{2,4})\s+(\d{4,})\s+(.*?)\s*\$\s?(-?[\d,]+\.\d{2})\s+\$\s?(-?[\d,]+\.\d{2})$/;
  for(let i=0;i<L.length;i++){let s=L[i];if(!/^\d{2}\/\d{2}\/\d{2,4}\s+\d{4,}\s/.test(s))continue;let m=s.match(rx);
    if(!m&&L[i+1]){const j=s+' '+L[i+1];m=j.match(rx);if(m)i++}if(!m)continue;
    const y=+m[3]<100?2000+ +m[3]:+m[3];out.push({f:`${y}-${m[2]}-${m[1]}`,d:m[5],r:m[4],v:banNum(m[6]),sa:banNum(m[7])})}
  const t=L.join('\n'),g=re=>{const x=t.match(re);return x?banNum(x[1]):null};
  const cn=t.match(/Cuenta N\s*°?\s*:?\s*(\d{6,})/i);return{num:cn?cn[1]:'',mov:out,res:{gmf:g(/Total 4xMil GMF\s*\$\s?([\d,.]+)/i),iva:g(/Total IVA\s*\$\s?([\d,.]+)/i),ret:g(/Retefuente\s*\$\s?([\d,.]+)/i),int:g(/Valor Intereses Pagos\s*\$\s?([\d,.]+)/i)},banco:'Iris',saldo:g(/Saldo Actual\s*\$\s?(-?[\d,.]+)/i)}}
function bpDavi(L){const t=L.join('\n'),ym=t.match(/INFORME DEL MES:\s*\n?\s*([A-ZÁÉÍÓÚ]+)\s*\/\s*(\d{4})/i),y=ym?+ym[2]:S.anio;const out=[];
  const rx=/^(\d{2})\s(\d{2})\s\$\s?([\d,]+\.\d{2})\s?([+-])\s(\d{4})\s(.*)$/;
  for(const s of L){const m=s.match(rx);if(!m)continue;const v=banNum(m[3])*(m[4]==='-'?-1:1);out.push({f:`${y}-${m[2]}-${m[1]}`,d:m[6].replace(/\s0000$/,''),r:m[5],v,sa:null})}
  const cn=t.match(/CUENTA DE (?:AHORROS|CORRIENTE)\s*\n?\s*([\d ]{8,})/i);return{num:cn?cn[1].replace(/\D/g,''):'',mov:out,res:{},banco:'Davivienda',saldo:(t.match(/Nuevo Saldo\s*\$\s?(-?[\d,.]+)/i)||[])[1]?banNum(t.match(/Nuevo Saldo\s*\$\s?(-?[\d,.]+)/i)[1]):null,nit:/860\.?034\.?313/.test(t)?'860034313':''}}
async function bpClaude(txt){const sample=await claude.use('sample').catch(()=>null);if(!sample)throw new Error('Claude no está disponible en esta vista para leer el PDF.');
  const r=await sample.json('Este es el texto de un extracto bancario colombiano. Devuelve solo JSON: {"movimientos":[{"fecha":"AAAA-MM-DD","descripcion":"","referencia":"","valor":número con signo (+ entra a la cuenta, - sale),"saldo":número o null}],"nit_banco":"solo dígitos o vacío","saldo_final":número del saldo final o nuevo saldo del periodo o null}. Incluye todos los movimientos, también GMF (4x1000), comisiones, IVA, intereses y retenciones. No inventes: si un dato no se ve, déjalo vacío.\n\nTexto:\n'+txt.slice(0,15000),{modelTier:'quick'});
  const M=(r&&r.movimientos)||[];return{mov:M.map(x=>({f:banFecha(x.fecha,S.anio)||'',d:String(x.descripcion||'').trim(),r:String(x.referencia||''),v:+x.valor||0,sa:x.saldo===null||x.saldo===undefined?null:+x.saldo})).filter(x=>x.f&&x.v),res:{},banco:'Claude',nit:String(r&&r.nit_banco||'').replace(/\D/g,''),saldo:r&&r.saldo_final!==null&&r.saldo_final!==undefined&&r.saldo_final!==''?+r.saldo_final:null}}
async function bpLeer(f){const msg=$('#bnmsg');msg.textContent='Leyendo el PDF…';if(!BASEP)await loadBase();
  try{const L0=await pilaLineas(f),L=L0.map(bpAcc),t=L.join('\n');let P;
    if(/Estado Cuenta (Empresarial|de Inversi)/i.test(t)&&/Gravamen movimientos financieros|Total 4xMil/i.test(t))P=bpIris(L);
    else if(/INFORME DEL MES/i.test(t)&&/Clase de Movimiento/i.test(t))P=bpDavi(L);
    if(!P||!P.mov.length){if(t.replace(/\s/g,'').length<200){msg.textContent='El PDF no trae texto (parece escaneado). Descargue el extracto en Excel o CSV desde la banca en línea.';return}
      msg.textContent='Este formato de banco no lo conozco todavía: Claude está leyendo los movimientos…';P=await bpClaude(t)}
    if(!P.mov.length){msg.textContent='No encontré movimientos en el PDF.';return}
    const cs=banCtas();BIMP={file:f.name,H:['Fecha','Descripción','Referencia','Valor','Saldo'],R:P.mov.map(x=>[x.f,x.d,x.r,x.v,x.sa===null?'':x.sa]),map:{f:0,d:1,r:2,v:3,e:-1,s:-1,sa:4},cta:BF.cta||(cs[0]||[''])[0],inv:false,pdf:{banco:P.banco,res:P.res,nit:P.nit||'',saldo:P.saldo===undefined?null:P.saldo}};bcAsociar(BIMP,P.num||'',P.banco==='Claude'?'':P.banco);
    msg.textContent=`PDF leído (${P.banco==='Claude'?'leído por Claude: revise los valores':P.banco}): ${P.mov.length} movimientos. Revise y guarde.`}
  catch(e){msg.textContent='No se pudo leer el PDF: '+(e&&e.message||e);return}
  renderBanco()}
setTimeout(()=>{const o=window.banLeer;if(typeof o==='function')window.banLeer=function(f,...a){if(f&&(/\.pdf$/i.test(f.name||'')||f.type==='application/pdf'))return bpLeer(f);return o.call(this,f,...a)};
  const g=window.banGuardarImp;if(typeof g==='function')window.banGuardarImp=async function(...a){const B=BIMP,P=B&&B.pdf,c=B&&B.cta;const r=await g.apply(this,a);
    try{if(P&&c&&!BIMP){const D=await banLoad(MESV),E=D[c];if(E){E.pdfRes=Object.assign({},P.res,{banco:P.banco});await banSave(MESV)}if(P.nit&&!bgCfg().nit[c]){bgCfg().nit[c]=P.nit;banRegSave()}}}catch(e){}
    try{bgRender()}catch(e){}return r};
  for(const id of ['bnfile','cofile']){const i=document.getElementById(id);if(i)i.setAttribute('accept','.xlsx,.xls,.csv,.txt,.pdf')}},0);
/* ---------- resumen y comprobante ---------- */
/* Tarea 138: conciliación rápida. Además de los gastos bancarios, el mismo comprobante lleva los pagos ya identificados (nómina y planilla),
   los movimientos codificados a mano que no han pasado al libro y, si está activa la opción rápida, la diferencia de las demás entradas y salidas contra caja (110505),
   para que el banco quede igual al extracto cada mes. Caja es la cuenta de paso del método de la firma: cada mes se ajustan clientes y proveedores y al cierre del año se reclasifica su saldo. */
BGC0.caja='110505';BGN.caja='Demás movimientos del extracto (contra caja)';
const bgRapida=()=>bgCfg().rapida!==false&&bgCfg().modo!=='detallado';
function bgCalc(c,E){const R={gmf:[],com:[],iva:[],int:[],ret:[],pag:[],cod:[],ent:[],sal:[]};let yaRC=0;const rap=bgRapida();
  for(const x of (E&&E.mov)||[]){if(x.cx&&!String(x.cx).startsWith('BGB'))continue;
    const enLib=LIB.ok&&LIB.k===ldK()&&LIB.comps.some(y=>y.k==='BAN|'+c+'|'+x.id&&!y.anu);if(enLib){yaRC++;continue}
    const k=bgClase(x.d,x.v);if(k){R[k].push(x);continue}if(!rap)continue;
    if(x.split&&x.split.length)R.pag.push(x);else if(x.cta&&x.cta!==c&&findC(x.cta))R.cod.push(x);else R[x.v>0?'ent':'sal'].push(x)}
  const T={};for(const k in R)T[k]=rr2(R[k].reduce((a,x)=>a+Math.abs(x.v),0));return{R,T,yaRC}}
const bgK=(c,m)=>'BGB|'+c+'|'+S.anio+'-'+mm(m);
function bgLineas(c,T,R){const ter=idN(bgCfg().nit[c]||''),L=[],add=(cta,t,d,cr,det)=>{if(d||cr)L.push([cta,idN(t||''),rr2(d),rr2(cr),det])};
  for(const k of ['gmf','com','iva','ret'])if(T[k]){add(bgCta(k),ter,T[k],0,BGN[k]);add(c,ter,0,T[k],BGN[k])}
  if(T.int){add(c,ter,T.int,0,BGN.int);add(bgCta('int'),ter,0,T.int,BGN.int)}
  if(R){for(const x of R.pag){const v=rr2(Math.abs(x.v));for(const l of x.split){if(x.v<0)add(l[0],l[1],l[2],0,l[3]);else add(l[0],l[1],0,l[2],l[3])}
      if(x.v<0)add(c,'',0,v,(x.autoT||x.d).slice(0,120));else add(c,'',v,0,(x.autoT||x.d).slice(0,120))}
    for(const x of R.cod){const v=rr2(Math.abs(x.v)),dt=(x.d||'').slice(0,120);if(x.v<0){add(x.cta,x.ter,v,0,dt);add(c,x.ter,0,v,dt)}else{add(c,x.ter,v,0,dt);add(x.cta,x.ter,0,v,dt)}}
    if(T.ent){add(c,'',T.ent,0,'Demás entradas del extracto');add(bgCta('caja'),'',0,T.ent,'Demás entradas del extracto')}
    if(T.sal){add(bgCta('caja'),'',T.sal,0,'Demás salidas del extracto');add(c,'',0,T.sal,'Demás salidas del extracto')}}
  return L}
async function bgHacer(m,c,silencio){const[n,a]=[S.cfg.nit,S.anio],mv=MESV;MESV=m;
  try{if(typeof mesCerrado==='function'&&mesCerrado(m))return{err:'Mes cerrado'};if(LIB.k!==ldK()||!LIB.ok)await loadLibro(n,a,m);BANM.m[m]=null;const D=await banLoad(m),E=D[c];if(!E)return{err:'Sin extracto'};
    const X=bgCalc(c,E),L=bgLineas(c,X.T,X.R);if(!L.length)return{err:'Sin movimientos para el comprobante'};
    for(const k of ['gmf','com','iva','ret','int'])if(X.T[k]&&!findC(bgCta(k)))return{err:`La cuenta ${bgCta(k)} (${BGN[k]}) no está en el plan de cuentas`};
    if((X.T.ent||X.T.sal)&&!findC(bgCta('caja')))return{err:`La cuenta de caja ${bgCta('caja')} no está en el plan de cuentas`};
    for(const l of L)if(!findC(l[0]))return{err:`La cuenta ${l[0]} no está en el plan de cuentas`};
    const k=bgK(c,m),o=LIB.comps.find(y=>y.k===k&&!y.anu),f=`${a}-${mm(m)}-${String(new Date(a,m,0).getDate()).padStart(2,'0')}`,det=`${bgRapida()?'Conciliación rápida':'Gastos bancarios'} ${c} ${MESL[m]} de ${a}`;let x=o;
    if(o){o.l=L;o.f=f;o.ed=(o.ed||[]).concat({at:Date.now(),por:ME.id||'',banco:1})}
    else{const num=await nextNum('NB');x={id:'NB-'+num+'-'+Date.now().toString(36),t:'NB',n:num,f,ter:idN(bgCfg().nit[c]||''),det,l:L,k,src:'banco',por:ME.id||'',at:Date.now()};LIB.comps.push(x)}
    const ok=await saveLibro();if(!ok)return{err:'No se pudo guardar el libro'};
    for(const kk in X.R)for(const mo of X.R[kk])mo.cx='BGB:'+x.id;await banSave(m);
    return{ok:1,t:x.t+'-'+x.n,act:!!o,T:X.T}}
  finally{MESV=mv;if(LIB.k!==ldK())try{await loadLibro(n,a,MESV)}catch(e){}}}
function bgRender(){if(VIEW!=='banco')return;const v=$('#v-banco');if(!v)return;let b=$('#bgbox');if(!b){const ref=$('#bninfo');if(!ref)return;ref.insertAdjacentHTML('afterend','<div class="box" id="bgbox" style="max-width:1240px;margin:10px 0"></div>');b=$('#bgbox')}
  const c=BF.cta,D=BANM.m[MESV]||{},E=D[c];
  const rev=`<button class="sm" data-keep="1" id="bgrev">Revisar extractos del año</button>`;
  if(!c||!E||!(E.mov||[]).length){b.innerHTML=`<h3 style="margin:0 0 6px">Gastos bancarios del extracto</h3><p class="note">Cargue el extracto (Excel, CSV o PDF) de la cuenta para ver el resumen de GMF, comisiones, IVA e intereses del mes.</p><div class="row">${rev}</div><div id="bgrevbox"></div>`;return}
  const X=bgCalc(c,E),o=LIB.ok&&LIB.k===ldK()?LIB.comps.find(y=>y.k===bgK(c,MESV)&&!y.anu):null,P=E.pdfRes||{};
  const fila=k=>{const n=X.R[k].length,ch=P[k]!==undefined&&P[k]!==null?(Math.abs(P[k]-X.T[k])<1?' <small>✓ igual al total del extracto</small>':` <small class="dif">el extracto dice ${fm(P[k])}</small>`):'';
    return`<tr><td>${BGN[k]}</td><td class="n">${n}</td><td class="n">${fm(X.T[k])}${ch}</td><td><input class="v" style="width:90px;text-align:left" data-bgcta="${k}" data-pl="1" autocomplete="off" value="${esc(bgCta(k))}"> <small>${findC(bgCta(k))?esc(findC(bgCta(k)).n):`No está en el plan · <a href="${lnk('puc')}">crearla</a>`}</small></td></tr>`};
  const gastos=X.T.gmf+X.T.com+X.T.iva+X.T.ret;
  b.innerHTML=`<h3 style="margin:0 0 6px">${bgRapida()?'Conciliación rápida':'Gastos bancarios'} del extracto · ${esc(c)} · ${esc(MESL[MESV])}</h3>
    <div class="scroll"><table><tr><th>Concepto</th><th class="n">Movimientos</th><th class="n">Valor del mes</th><th>Cuenta contable</th></tr>${['gmf','com','iva','ret','int'].map(fila).join('')}
    <tr class="tot"><td>Gastos que salen del banco</td><td></td><td class="n">${fm(gastos)}</td><td></td></tr>
    ${bgRapida()?`<tr><td>Pagos de nómina y planilla identificados</td><td class="n">${X.R.pag.length}</td><td class="n">${fm(X.T.pag)}</td><td><small>Cuentas por pagar de la nómina</small></td></tr>
    <tr><td>Movimientos codificados a mano</td><td class="n">${X.R.cod.length}</td><td class="n">${fm(X.T.cod)}</td><td><small>La cuenta de cada movimiento</small></td></tr>
    <tr><td>Demás entradas (contra caja)</td><td class="n">${X.R.ent.length}</td><td class="n">${fm(X.T.ent)}</td><td rowspan="2"><input class="v" style="width:90px;text-align:left" data-bgcta="caja" data-pl="1" autocomplete="off" value="${esc(bgCta('caja'))}"> <small>${findC(bgCta('caja'))?esc(findC(bgCta('caja')).n):'No está en el plan'}</small></td></tr>
    <tr><td>Demás salidas (contra caja)</td><td class="n">${X.R.sal.length}</td><td class="n">${fm(X.T.sal)}</td></tr>
    <tr class="tot"><td>Neto a caja en el mes</td><td></td><td class="n">${fm(X.T.ent-X.T.sal)}</td><td></td></tr>`:''}</table></div>
    <label class="chkl"><input type="checkbox" id="bgrap"${bgRapida()?' checked':''}> Conciliación rápida: el mismo comprobante lleva todo el extracto; lo no identificado va contra caja y el banco queda igual al extracto</label>
    <div class="row"><label>NIT del banco (tercero) <input id="bgnit" value="${esc(bgCfg().nit[c]||'')}" inputmode="numeric" style="width:130px"></label>
    <button class="pri" id="bggo">${o?`Actualizar comprobante ${o.t}-${o.n}`:bgRapida()?'Hacer conciliación rápida del mes':'Hacer comprobante de gastos bancarios'}</button>${rev}</div>
    <p class="legend">El comprobante NB lleva al libro el total del mes por concepto contra la cuenta del banco. Esos movimientos quedan "cruzados" y no se pasan otra vez como RC o CE.${X.yaRC?` ${X.yaRC} movimiento${X.yaRC===1?' ya estaba':'s ya estaban'} en el libro como RC/CE y no se incluye${X.yaRC===1?'':'n'}.`:''} El 50 % del GMF no es deducible en renta (art. 115 E.T.); el IVA va a 240810 solo si la empresa es responsable de IVA.</p>
    <p class="note" id="bgmsg"></p><div id="bgrevbox"></div>`}
async function bgRevisar(){const box=$('#bgrevbox');if(!box)return;box.innerHTML='<p class="note">Revisando los extractos del año…</p>';const mv=MESV,F=[];
  try{for(let m=1;m<=12;m++){MESV=m;const D=await banLoad(m);for(const c in D){const E=D[c];if(!E||!(E.mov||[]).length)continue;
      let est='';try{const[n,a]=[S.cfg.nit,S.anio];if(LIB.k!==ldK()||!LIB.ok)await loadLibro(n,a,m);const o=LIB.comps.find(y=>y.k===bgK(c,m)&&!y.anu);est=o?o.t+'-'+o.n:''}catch(e){}const X=bgCalc(c,E);
      F.push({m,c,T:X.T,n:E.mov.length,est,cer:typeof mesCerrado==='function'&&mesCerrado(m),src:(E.src||[]).join(', ')})}}}
  finally{MESV=mv;const[n,a]=[S.cfg.nit,S.anio];if(LIB.k!==ldK())try{await loadLibro(n,a,MESV)}catch(e){}}
  if(!F.length){box.innerHTML='<p class="note">No hay extractos cargados en el año.</p>';return}
  const pend=F.filter(x=>!x.est&&!x.cer&&(x.T.gmf+x.T.com+x.T.iva+x.T.ret+x.T.int)>0);
  box.innerHTML=`<h3>Extractos de ${S.anio}</h3><div class="scroll"><table><tr><th>Mes</th><th>Cuenta</th><th>Archivo</th><th class="n">Movimientos</th><th class="n">GMF</th><th class="n">Comisiones</th><th class="n">IVA</th><th class="n">Retención</th><th class="n">Intereses</th><th>Comprobante</th><th></th></tr>
    ${F.map(x=>`<tr><td>${MESL[x.m]}</td><td>${esc(x.c)}</td><td><small>${esc(x.src)}</small></td><td class="n">${x.n}</td><td class="n">${fm(x.T.gmf)}</td><td class="n">${fm(x.T.com)}</td><td class="n">${fm(x.T.iva)}</td><td class="n">${fm(x.T.ret)}</td><td class="n">${fm(x.T.int)}</td>
      <td>${x.est?esc(x.est):x.cer?'Mes cerrado':'Pendiente'}</td><td>${x.cer?'':`<button class="sm" data-keep="1" data-bgm="${x.m}|${esc(x.c)}">${x.est?'Actualizar':'Hacer'}</button>`}</td></tr>`).join('')}</table></div>
    <div class="row"><button class="pri" id="bgtodos"${pend.length?'':' disabled'}>Hacer los ${pend.length} comprobantes pendientes</button></div><p class="note" id="bgrevmsg"></p>`}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#bggo,#bgrev,#bgtodos,[data-bgm]');if(!b)return;
  if(b.id==='bgrev'){bgRevisar();return}
  if(b.id==='bggo'){b.disabled=true;const r=await bgHacer(MESV,BF.cta);await renderBanco();bgRender();const m=$('#bgmsg');if(m)m.textContent=r.ok?`${r.act?'Se actualizó':'Se creó'} ${r.t} en el libro diario.`:'No se hizo: '+r.err;return}
  if(b.dataset.bgm){const[m,c]=b.dataset.bgm.split('|');b.disabled=true;const r=await bgHacer(+m,c);await bgRevisar();const z=$('#bgrevmsg');if(z)z.textContent=r.ok?`${MESL[+m]}: ${r.act?'se actualizó':'se creó'} ${r.t}.`:`${MESL[+m]}: ${r.err}.`;return}
  if(b.id==='bgtodos'){b.disabled=true;const ok=[],mal=[];const L=[...document.querySelectorAll('#bgrevbox [data-bgm]')].map(x=>x.dataset.bgm).filter(v=>{const tr=document.querySelector(`[data-bgm="${v}"]`).closest('tr');return /Pendiente/.test(tr.textContent)});
    for(const v of L){const[m,c]=v.split('|');const z=$('#bgrevmsg');if(z)z.textContent=`Haciendo ${MESL[+m]} (${c})…`;const r=await bgHacer(+m,c);(r.ok?ok:mal).push(`${MESL[+m]} ${c}${r.ok?' '+r.t:': '+r.err}`)}
    await bgRevisar();const z=$('#bgrevmsg');if(z)z.textContent=`Hechos: ${ok.join(', ')||'ninguno'}.${mal.length?' Sin hacer: '+mal.join('; ')+'.':''}`}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.closest||!t.closest('#bgbox'))return;
  if(t.dataset.bgcta){const k=t.dataset.bgcta,v=t.value.replace(/\D/g,'');if(v===BGC0[k])delete bgCfg().ctas[k];else if(v)bgCfg().ctas[k]=v;banRegSave();bgRender();return}
  if(t.id==='bgnit'){bgCfg().nit[BF.cta]=idN(t.value);banRegSave();return}
  if(t.id==='bgrap'){bgCfg().rapida=t.checked;banRegSave();bgRender()}});
setTimeout(()=>{const o=window.renderBanco;if(typeof o==='function')window.renderBanco=function(...a){const r=o.apply(this,a);const go=()=>{try{bgRender()}catch(x){console.log('bancopdf',x)}};if(r&&r.then)r.then(go,go);else go();return r}},0);

/* ---------- Tarea 133: cuenta del libro por cada banco ----------
   Se guarda en las reglas de bancos ('#gb'.bancos = [{b: banco, num: número de cuenta, cta: cuenta del libro}]).
   Al cargar un extracto, la app busca el número de cuenta en el PDF o en el nombre del archivo; si ya está asociado, elige sola la cuenta del libro;
   si no, pregunta en la revisión del archivo y la recuerda. */
function bcLista(){const g=bgCfg();g.bancos=g.bancos||[];return g.bancos}
const bcU4=n=>String(n||'').replace(/\D/g,'').slice(-4);
function bcDetectar(file,num,banco){let n=String(num||'').replace(/\D/g,''),b=banco||'';const nm=String(file||'');
  if(!b){const m=nm.match(/^(bancolombia|davivienda|iris|bbva|banco de bogot[aá]|bogot[aá]|occidente|popular|av villas|colpatria|scotiabank|itau|ita[uú]|caja social|falabella|nequi|daviplata|banco agrario|agrario|pichincha|serfinanza|coopcentral|lulo|nu\b)/i);if(m)b=m[1].replace(/^./,c=>c.toUpperCase())}
  if(!n){const d=(nm.match(/\d{4,}/g)||[]).filter(x=>!/^20\d{2}$/.test(x));if(d.length)n=d[0]}return{num:n,banco:b}}
function bcBuscar(num){const u=bcU4(num);if(!u)return null;return bcLista().find(x=>bcU4(x.num)===u)||null}
function bcAsociar(B,num,banco){if(!B)return;const D=bcDetectar(B.file,num,banco);B.asoc={num:D.num,banco:D.banco};const f=bcBuscar(D.num);
  if(f&&f.cta){B.cta=f.cta;B.asoc.ok=1;BF.cta=f.cta}else B.asoc.pend=1}
setTimeout(()=>{const o=window.banLeer;if(typeof o!=='function')return;window.banLeer=async function(f,...a){const r=await o.call(this,f,...a);try{if(BIMP&&!BIMP.asoc){bcAsociar(BIMP,'','');renderBanco()}}catch(e){}return r}},0);
function bcImpHtml(){const B=BIMP;if(!B||!B.asoc)return'';const A=B.asoc,u=bcU4(A.num),cs=banCtas(),nmC=c=>((cs.find(x=>x[0]===c)||[])[1]||'');
  const quien=`${esc(A.banco||'Banco')}${u?' terminada en '+u:''}`;
  if(A.ok)return`<p class="note" id="bcimp" style="margin:4px 0">Cuenta bancaria <b>${quien}</b> → cuenta del libro <b>${esc(B.cta)} ${esc(nmC(B.cta))}</b> (asociada; se cambia en "Cuentas bancarias de la empresa").</p>`;
  return`<div class="box" id="bcimp" style="margin:6px 0;max-width:1100px;background:#fff8e6;border-color:#e8c75a"><b>¿A qué cuenta del libro corresponde la cuenta ${quien}?</b>
    <div class="row"><label>Banco <input id="bcb" value="${esc(A.banco||'')}" style="width:150px"></label><label>Número de cuenta <input id="bcn" value="${esc(A.num||'')}" inputmode="numeric" style="width:170px"></label>
    <label>Cuenta del libro <select id="bcc">${cs.map(([c,n])=>`<option value="${esc(c)}"${c===B.cta?' selected':''}>${esc(c)} · ${esc(n)}</option>`).join('')}</select></label><button class="pri" id="bcok" data-keep="1">Asociar y recordar</button></div>
    <p class="legend">Se recuerda para los próximos extractos de esa cuenta (por los últimos 4 dígitos). ¿No aparece la cuenta? <a href="${lnk('puc')}" data-bcpuc="1"><b>Crearla en el plan de cuentas</b></a> (auxiliar de 1110 bancos o 1120 cuentas de ahorro); al volver a Bancos, el archivo sigue aquí esperando.</p></div>`}
function bcConfHtml(){const L=bcLista(),cs=banCtas();
  return`<details id="bcconf" style="margin:8px 0;max-width:1100px"${L.length?'':' open'}><summary style="cursor:pointer;font-weight:700">Cuentas bancarias de la empresa (${L.length})</summary>
    <div class="scroll"><table><tr><th>Banco</th><th>Número de cuenta</th><th>Cuenta del libro</th><th></th></tr>
    ${L.map((x,i)=>`<tr><td><input class="v" style="width:150px;text-align:left" data-bcf="b" data-bci="${i}" value="${esc(x.b||'')}"></td><td><input class="v" style="width:170px;text-align:left" data-bcf="num" data-bci="${i}" value="${esc(x.num||'')}"></td>
      <td><select data-bcf="cta" data-bci="${i}">${cs.map(([c,n])=>`<option value="${esc(c)}"${c===x.cta?' selected':''}>${esc(c)} · ${esc(n)}</option>`).join('')}</select></td><td><button class="sm" data-keep="1" data-bcdel="${i}">Quitar</button></td></tr>`).join('')}
    <tr><td><input id="bcnb" placeholder="Ej. Iris" style="width:150px"></td><td><input id="bcnn" placeholder="Número o últimos 4" inputmode="numeric" style="width:170px"></td><td><select id="bcnc">${cs.map(([c,n])=>`<option value="${esc(c)}">${esc(c)} · ${esc(n)}</option>`).join('')}</select></td><td><button class="sm" data-keep="1" id="bcadd">Agregar</button></td></tr></table></div>
    <p class="legend">¿Falta la cuenta del banco en el libro? <a href="${lnk('puc')}"><b>Crearla en el plan de cuentas</b></a>. Con esto, cada extracto que cargue (Excel, CSV o PDF) queda en la cuenta del libro correcta. La app reconoce la cuenta por el número que trae el PDF o el nombre del archivo (por ejemplo "Iris 1111 2026-03.pdf").</p></details>`}
function bcRender(){if(VIEW!=='banco')return;const imp=$('#bnimp');if(imp&&!imp.hidden&&BIMP){const o=imp.querySelector('#bcimp');if(o)o.remove();const h=bcImpHtml();if(h)imp.insertAdjacentHTML('afterbegin',h)}
  const ref=$('#bnmsg');if(ref){const o=$('#bcconf');const op=o&&o.open;if(o)o.remove();ref.insertAdjacentHTML('beforebegin',bcConfHtml());if(op)$('#bcconf').open=true}}
setTimeout(()=>{const o=window.renderBanco;if(typeof o==='function')window.renderBanco=function(...a){const r=o.apply(this,a);const go=()=>{try{bcRender()}catch(x){console.log('bancos',x)}};if(r&&r.then)r.then(go,go);else go();return r}},0);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#bcok,#bcadd,[data-bcdel]');if(!b)return;const L=bcLista();
  if(b.id==='bcok'&&BIMP){const num=$('#bcn').value.replace(/\D/g,''),c=$('#bcc').value,bn=$('#bcb').value.trim();if(!num){$('#bcn').focus();return}
    const f=bcBuscar(num);if(f){f.cta=c;if(bn)f.b=bn}else L.push({b:bn,num,cta:c});banRegSave();BIMP.cta=c;BF.cta=c;BIMP.asoc={num,banco:bn,ok:1};renderBanco();return}
  if(b.id==='bcadd'){const num=$('#bcnn').value.replace(/\D/g,''),c=$('#bcnc').value,bn=$('#bcnb').value.trim();if(!num||!c)return;const f=bcBuscar(num);if(f){f.cta=c;f.b=bn||f.b}else L.push({b:bn,num,cta:c});banRegSave();renderBanco();return}
  if(b.dataset.bcdel!==undefined){L.splice(+b.dataset.bcdel,1);banRegSave();renderBanco()}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.bcf===undefined)return;const x=bcLista()[+t.dataset.bci];if(!x)return;x[t.dataset.bcf]=t.dataset.bcf==='num'?t.value.replace(/\D/g,''):t.value.trim();banRegSave()});

/* Tarea 134: la tabla de cuentas bancarias se llena sola con los datos de los extractos (al guardar uno nuevo y con los ya cargados). */
function bcAgregar(b,num,cta){num=String(num||'').replace(/\D/g,'');if(!num||!cta)return false;const f=bcBuscar(num);if(f){let ch=false;if(!f.b&&b){f.b=b;ch=true}if(!f.cta){f.cta=cta;ch=true}if(String(f.num).length<num.length){f.num=num;ch=true}return ch}
  bcLista().push({b:b||'',num,cta});return true}
function bcDesdeCargados(){let ch=false;for(const m in (BANM.m||{})){const D=BANM.m[m];if(!D)continue;for(const c in D){const E=D[c];if(!E||!(E.mov||[]).length)continue;
    for(const f of E.src||[]){const x=bcDetectar(f,'','');if(x.num&&bcAgregar(x.banco,x.num,c))ch=true}}}if(ch)banRegSave();return ch}
setTimeout(()=>{const g=window.banGuardarImp;if(typeof g==='function')window.banGuardarImp=async function(...a){const B=BIMP,A=B&&B.asoc,c=B&&B.cta;const r=await g.apply(this,a);
    try{if(A&&A.num&&c&&!BIMP){if(bcAgregar(A.banco,A.num,c))banRegSave();renderBanco()}}catch(e){}return r};
  const o=window.bcRender;if(typeof o==='function')window.bcRender=function(){try{bcDesdeCargados()}catch(e){}o();try{const A=BIMP&&BIMP.asoc;if(A&&A.pend){const b=$('#bcnb'),n=$('#bcnn'),c=$('#bcnc');if(b&&!b.value)b.value=A.banco||'';if(n&&!n.value)n.value=A.num||'';if(c&&BIMP.cta)c.value=BIMP.cta}}catch(e){}}},0);

/* Tarea 136: cargar varios extractos a la vez (de uno o varios meses y bancos). Cada archivo se lee, se asocia a la cuenta del libro de su banco
   y sus movimientos se guardan en el mes de cada fecha, sin duplicar. Si un banco aún no está asociado, la app se detiene en ese archivo y pregunta. */
let BMRUN=false;
async function bmCargar(files){if(BMRUN)return;BMRUN=true;const msg=$('#bnmsg'),mv=MESV,res=[],pend=[];let guardados=0;
  try{for(let i=0;i<files.length;i++){const f=files[i];msg.textContent=`Leyendo ${i+1} de ${files.length}: ${f.name}…`;BIMP=null;MESV=mv;
      try{await banLeer(f)}catch(e){}if(!BIMP){res.push(`${f.name}: no se pudo leer`);continue}const B=BIMP;
      if(!B.asoc||!B.asoc.ok){pend.push(f);res.push(`${f.name}: falta asociar la cuenta del libro`);continue}
      const ms=[...new Set(B.R.map(r=>{const d=B.map.f>=0?banFecha(r[B.map.f],S.anio):null;return d&&+d.slice(0,4)===S.anio?+d.slice(5,7):0}).filter(Boolean))].sort((a,b)=>a-b);
      if(!ms.length){res.push(`${f.name}: sin movimientos de ${S.anio}`);continue}
      for(const m of ms){MESV=m;BIMP=Object.assign({},B,{asoc:Object.assign({},B.asoc)});await banLoad(m);await banGuardarImp();const t=($('#bnmsg')||{}).textContent||'';const k=t.match(/agreg\w+ (\d+)|agregó 1/);guardados+=k?(+k[1]||1):0;res.push(`${f.name} → ${MESL[m]} (${B.cta}): ${t.replace(/^Se /,'').slice(0,80)}`)}}}
  finally{MESV=mv;BMRUN=false}
  BIMP=null;if(pend.length===1&&files.length>1){await banLeer(pend[0])}
  await renderBanco();const m2=$('#bnmsg');if(m2)m2.innerHTML=`<b>Carga de ${files.length} archivos:</b><br>${res.map(esc).join('<br>')}${pend.length?`<br><b>Pendiente:</b> asocie la cuenta del libro de ${pend.map(x=>esc(x.name)).join(', ')} y vuelva a cargarl${pend.length===1?'o':'os'}.`:''}`}
document.addEventListener('change',e=>{const t=e.target;if(!t||(t.id!=='bnfile'&&t.id!=='cofile')||!t.files||t.files.length<2)return;e.stopImmediatePropagation();const F=[...t.files];t.value='';
  if(t.id==='cofile'){if(CONC.cta)BF.cta=CONC.cta;location.hash=lnk('banco');setTimeout(()=>bmCargar(F),400)}else bmCargar(F)},true);
setTimeout(()=>{for(const id of ['bnfile','cofile']){const i=document.getElementById(id);if(i){i.multiple=true;i.setAttribute('accept','.xlsx,.xls,.csv,.txt,.pdf')}}
  const l=document.querySelector('label:has(#bnfile)');if(l&&l.firstChild&&l.firstChild.nodeType===3)l.firstChild.textContent='Cargar extractos (uno o varios) ';},0);

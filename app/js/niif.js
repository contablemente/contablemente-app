/* Tareas 46, 47 y 48: ajustes NIIF, conciliación fiscal (tipo formato 2516) e impuesto diferido.
   Base: empresas/{nit}/niif/{año} = {json:{aj:[ajuste],pt:[partida],tasa,cta:{a,p,g}}}.
   Ajuste NIIF: asiento de dos cuentas que va al libro como comprobante AN (apertura en enero o cierre en el mes que se elija).
   Si la norma fiscal no lo acepta, la conciliación lo devuelve en la columna fiscal y, si es temporario, genera impuesto diferido.
   Partidas de conciliación: diferencias que no salen de un ajuste (gastos no deducibles, ingresos no gravados, etc.). */
let NIF={k:'',d:{aj:[],pt:[],tasa:35,cta:{a:'171076',p:'272595',g:'540505'}},ok:false},NIFV={tab:'esf'};
const NIFP=(n,a)=>'empresas/'+n+'/niif/'+a;
async function nfLoad(){const n=S.cfg.nit,a=S.anio,k=n+'|'+a;if(NIF.k===k&&NIF.ok)return;NIF={k,d:{aj:[],pt:[],tasa:35,cta:{a:'171076',p:'272595',g:'540505'}},ok:false};
  if(db){try{const x=await dget(NIFP(n,a));if(x&&x.json)Object.assign(NIF.d,JSON.parse(x.json))}catch(e){}}else Object.assign(NIF.d,lsGet('rst-nf-'+n+'-'+a)||{});for(const x of NIF.d.pt)if(NIFLEG[x.r])x.r=NIFLEG[x.r];NIF.ok=true}
async function nfSave(){const n=S.cfg.nit,a=S.anio;if(!db){lsSet('rst-nf-'+n+'-'+a,NIF.d);return true}try{await db.doc(NIFP(n,a)).set({json:JSON.stringify(NIF.d),at:Date.now()});return true}catch(e){st('No se pudo guardar en línea');return false}}
const NIFT=['Deterioro de cartera','Deterioro de inventarios','Valor razonable o revaluación','Provisiones y pasivos estimados','Baja de activos sin beneficio futuro','Depreciación por vida útil NIIF','Reclasificación','Otro'];
/* rubros del estado de situación financiera y del de resultados */
const NIFR=[['11','Efectivo y equivalentes','A'],['12','Inversiones','A'],['13','Cuentas por cobrar','A'],['14','Inventarios','A'],['15','Propiedad, planta y equipo','A'],['16','Intangibles','A'],['17','Diferidos','A'],['18|19','Otros activos','A'],
  ['21','Obligaciones financieras','P'],['22','Proveedores','P'],['23','Cuentas por pagar','P'],['24','Impuestos por pagar','P'],['25','Obligaciones laborales','P'],['26','Pasivos estimados y provisiones','P'],['27','Diferidos','P'],['28|29','Otros pasivos','P'],['3','Patrimonio','T']];
const NIFE=[['41','Ingresos de actividades ordinarias','I'],['4210','Ingresos financieros','I'],['42','Otros ingresos','I'],['6|7','Costos','C'],['51','Gastos de administración','G'],['52','Gastos de ventas','G'],['5305','Gastos financieros','G'],['53','Otros gastos','G'],['54','Impuesto de renta','X']];
const NIFLEG={'4':'41','51|52|53':'51'};
const nfRub=(c,L)=>{for(const[p,n,t]of L)if(p.split('|').some(x=>String(c).startsWith(x)))return p;return''};
/* efecto de los ajustes que la norma fiscal no acepta, por rubro (en sentido natural del rubro) */
function nfEfecto(){const E={},sg=(c,v)=>{const p=nfRub(c,NIFR)||nfRub(c,NIFE);if(!p)return;const t=(NIFR.find(x=>x[0]===p)||NIFE.find(x=>x[0]===p))[2],nat=t==='A'||t==='C'||t==='G'||t==='X'?1:-1;E[p]=(E[p]||0)+nat*v};
  for(const a of NIF.d.aj)if(a.fiscal==='no'){sg(a.db,+a.v||0);sg(a.cr,-(+a.v||0))}return E}
async function nfCalc(){await nfLoad();const R=await infSaldos('acum'),bal=p=>{let s=0;for(const r of R)if(p.split('|').some(x=>String(r.c).startsWith(x)))s+=r.fin;return s};
  const E=nfEfecto(),P=NIF.d.pt,man=(p,tipo)=>P.filter(x=>x.r===p&&(!tipo||x.t===tipo)).reduce((a,x)=>a+(+x.v||0),0);
  const un=-bal('4|5|6|7');
  const esf=NIFR.map(([p,n,t])=>{const nat=t==='A'?1:-1;let c=nat*bal(p);if(t==='T')c+=un;const aj=-(E[p]||0)+man(p);return{p,n,t,c,menor:aj<0?-aj:0,mayor:aj>0?aj:0,f:c+aj}});
  {const sa=t=>esf.filter(x=>x.t===t).reduce((a,x)=>a+x.f,0),pt=esf.find(x=>x.t==='T'),f=sa('A')-sa('P'),aj=f-pt.c;pt.f=f;pt.menor=aj<0?-aj:0;pt.mayor=aj>0?aj:0}
  const balE=p=>{let s=0;for(const r of R)if(nfRub(r.c,NIFE)===p)s+=r.fin;return s};
  const er=NIFE.map(([p,n,t])=>{const nat=t==='I'?-1:1,c=nat*balE(p),aj=-(E[p]||0)+man(p)+(t==='X'?-c:0);return{p,n,t,c,menor:aj<0?-aj:0,mayor:aj>0?aj:0,f:c+aj}});
  const g=k=>({f:er.filter(x=>x.t===k).reduce((a,x)=>a+x.f,0)}),rl=g('I').f-g('C').f-g('G').f,tasa=+NIF.d.tasa||0;
  /* impuesto diferido: diferencias temporarias del balance */
  const dif=esf.filter(x=>x.t!=='T'&&Math.abs(x.c-x.f)>=1&&!P.some(y=>y.r===x.p&&y.perm)).map(x=>{const d=x.c-x.f,imponible=x.t==='A'?d>0:d<0;return{...x,d:Math.abs(d),imponible,id:Math.round(Math.abs(d)*tasa/100)}});
  const ida=dif.filter(x=>!x.imponible).reduce((a,x)=>a+x.id,0),idp=dif.filter(x=>x.imponible).reduce((a,x)=>a+x.id,0);
  const libA=bal(NIF.d.cta.a),libP=-bal(NIF.d.cta.p);
  return{R,esf,er,rl,imp:Math.max(0,Math.round(rl*tasa/100)),tasa,dif,ida,idp,libA,libP}}
/* ---------- 46: ajustes NIIF ---------- */
async function renderAjNiif(){if(VIEW!=='ajniif'||!$('#v-ajniif')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderAjNiif()});return}
  await nfLoad();if(VIEW!=='ajniif')return;const nm=c=>pucMap().get(c)||'';
  $('#najtipo').innerHTML=NIFT.map(t=>`<option>${esc(t)}</option>`).join('');$('#najmes').innerHTML=MES.slice(1).map((x,i)=>`<option value="${i+1}"${i+1===MESV?' selected':''}>${ML(i+1)}</option>`).join('');
  const L=NIF.d.aj;$('#najtab').innerHTML=L.length?`<tr><th>Tipo</th><th>Mes</th><th>Débito</th><th>Crédito</th><th class="n">Valor</th><th>Motivo</th><th>Fiscal</th><th>En el libro</th><th></th></tr>`+L.map((a,i)=>`<tr><td>${esc(a.tipo)}</td><td>${esc(ML(a.m))}</td><td>${esc(a.db)}<small>${esc(nm(a.db))}</small></td><td>${esc(a.cr)}<small>${esc(nm(a.cr))}</small></td><td class="n">${fm(a.v)}</td><td>${esc(a.det||'')}</td>
    <td><select data-najf="${i}"><option value="si"${a.fiscal==='si'?' selected':''}>Lo acepta</option><option value="no"${a.fiscal==='no'?' selected':''}>No lo acepta</option></select></td><td>${a.lib?esc(a.lib):'<small>No</small>'}</td><td><button class="sm" data-najdel="${i}">Quitar</button></td></tr>`).join(''):'<tr><td>Sin ajustes NIIF en el año.</td></tr>'}
async function najLibro(){const msg=$('#najmsg'),n=S.cfg.nit,a=S.anio;let hechos=0,cer=0;const ms=[...new Set(NIF.d.aj.map(x=>x.m))];
  for(const m of ms){if(typeof mesCerrado==='function'&&mesCerrado(m)){cer+=NIF.d.aj.filter(x=>x.m===m).length;continue}await loadLibro(n,a,m);
    for(const x of NIF.d.aj.filter(y=>y.m===m)){const k='NIIF|'+x.id,lin=[[x.db,x.ter||'',+x.v,0,x.tipo],[x.cr,x.ter||'',0,+x.v,x.tipo]],o=LIB.comps.find(c=>c.k===k&&!c.anu),f=a+'-'+mm(m)+'-'+(m===1?'01':new Date(a,m,0).getDate());
      if(o){o.l=lin;o.f=f;o.det=x.tipo+': '+(x.det||'');x.lib=o.t+'-'+o.n}else{const num=await nextNum('AN');LIB.comps.push({id:'AN-'+num+'-'+Date.now().toString(36),t:'AN',n:num,f,ter:x.ter||'',det:x.tipo+': '+(x.det||''),l:lin,k,src:'niif',por:ME.id||'',at:Date.now()});x.lib='AN-'+num}hechos++}
    await saveLibro()}
  await loadLibro(n,a,MESV);await nfSave();msg.textContent=`${hechos} ajustes en el libro como comprobantes AN.${cer?` ${cer} no se pasaron porque su mes está cerrado.`:''}`;renderAjNiif()}
async function najCartera(){const pcts=String($('#najpct').value||'').split(/[;\s]+/).map(x=>+x.replace(',','.')||0);const prev=CAF.dir;CAF.dir='v';const {R}=await caCalc();CAF.dir=prev;
  const b=[0,0,0,0,0];for(const o of R)o.b.forEach((v,i)=>b[i]+=v);const v=Math.round(b.reduce((a,x,i)=>a+x*(pcts[i]||0)/100,0));
  $('#najv').value=v;$('#najtipo').value='Deterioro de cartera';$('#najdb').value=cxAux('519910');$('#najcr').value=cxAux('139905');
  $('#najmsg').textContent=`Cartera por edades: por vencer ${fm(b[0])}, 1-30 ${fm(b[1])}, 31-60 ${fm(b[2])}, 61-90 ${fm(b[3])}, más de 90 ${fm(b[4])}. Deterioro sugerido ${fm(v)}. Revise las cuentas y descuente el deterioro que ya esté registrado.`}
/* ---------- 48: conciliación fiscal ---------- */
async function renderConcF(){if(VIEW!=='concf'||!$('#v-concf')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderConcF()});return}
  const D=await nfCalc();if(VIEW!=='concf')return;document.querySelectorAll('[data-cfv]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cfv===NIFV.tab)));
  $('#cfinfo').textContent=`Año gravable ${S.anio}, con el libro de enero a ${MESL[MESV]}. Contable: libro con ajustes NIIF. Fiscal: contable menos los ajustes que la norma fiscal no acepta, más o menos las partidas de abajo.`;
  const row=x=>`<tr><td>${esc(x.p.replace(/\|/g,', '))} ${esc(x.n)}</td><td class="n">${fm(x.c)}</td><td class="n">${x.menor?fm(x.menor):''}</td><td class="n">${x.mayor?fm(x.mayor):''}</td><td class="n"><b>${fm(x.f)}</b></td></tr>`,hd=`<tr><th>Rubro</th><th class="n">Valor contable</th><th class="n">Menor valor fiscal</th><th class="n">Mayor valor fiscal</th><th class="n">Valor fiscal</th></tr>`;
  const T=(L,t,k)=>L.filter(x=>x.t===t).reduce((a,x)=>a+x[k],0),tr=(n,L,t)=>`<tr class="tot"><td>${n}</td>${['c','menor','mayor','f'].map(k=>`<td class="n">${fm(T(L,t,k))}</td>`).join('')}</tr>`;
  $('#cfesf').innerHTML=hd+`<tr class="h"><td colspan="5">Activos</td></tr>`+D.esf.filter(x=>x.t==='A').map(row).join('')+tr('Total activos',D.esf,'A')+`<tr class="h"><td colspan="5">Pasivos</td></tr>`+D.esf.filter(x=>x.t==='P').map(row).join('')+tr('Total pasivos',D.esf,'P')+D.esf.filter(x=>x.t==='T').map(row).join('')
    +`<tr class="tot"><td>Patrimonio líquido fiscal (activos menos pasivos fiscales)</td><td></td><td></td><td></td><td class="n">${fm(T(D.esf,'A','f')-T(D.esf,'P','f'))}</td></tr>`;
  $('#cfer').innerHTML=hd+D.er.map(row).join('')+`<tr class="tot"><td>Renta líquida (ingresos menos costos y gastos fiscales)</td><td></td><td></td><td></td><td class="n">${fm(D.rl)}</td></tr>`
    +`<tr><td>Tarifa de renta <input class="v" id="cftasa" value="${D.tasa}" style="width:60px"> %</td><td></td><td></td><td></td><td class="n">${fm(D.imp)}</td></tr>`;
  if(document.activeElement!==$('#cfgmfc'))$('#cfgmfc').value=(NIF.d.gmf||[]).join(' ');$('#cfesfbox').hidden=NIFV.tab!=='esf';$('#cferbox').hidden=NIFV.tab!=='er';
  const ops=[...NIFR,...NIFE].map(([p,n])=>`<option value="${p}">${esc(p.replace(/\|/g,', ')+' '+n)}</option>`).join('');$('#cfpr').innerHTML=ops;
  $('#cfpt').innerHTML=NIF.d.pt.length?`<tr><th>Rubro</th><th>Concepto</th><th class="n">Valor (+ mayor fiscal, − menor fiscal)</th><th>Diferencia</th><th></th></tr>`+NIF.d.pt.map((x,i)=>`<tr><td>${esc(x.r.replace(/\|/g,', '))}</td><td>${esc(x.n)}</td><td class="n">${fm(x.v)}</td><td>${x.perm?'Permanente':'Temporaria'}</td><td><button class="sm" data-cfdel="${i}">Quitar</button></td></tr>`).join(''):'<tr><td>Sin partidas manuales.</td></tr>'}
async function cfGmf(){/* 50 % del GMF no es deducible (art. 115 E.T.) */const R=await infSaldos('acum'),L=String($('#cfgmfc').value||'').split(/[\s,;]+/).filter(Boolean);NIF.d.gmf=L;let g=0;
  for(const r of R){const c=String(r.c),n=norm(pucMap().get(c)||'');if(/^5/.test(c)&&(L.some(p=>c.startsWith(p))||n.includes('gravamen')||n.includes('4 x mil')||n.includes('4x1000')))g+=r.fin}
  if(!g){$('#cfmsg').textContent='No encontré saldo de GMF. Escriba la cuenta donde lo registra (por ejemplo 530595) y vuelva a pulsar.';return}
  NIF.d.pt=NIF.d.pt.filter(x=>x.auto!=='gmf');NIF.d.pt.push({r:'5305',n:'50 % del GMF no deducible (art. 115 E.T.)',v:-Math.round(g/2),perm:true,auto:'gmf'});await nfSave();$('#cfmsg').textContent=`Se agregó el 50 % del GMF (${fm(g)}) como menor gasto fiscal.`;renderConcF()}
/* ---------- 47: impuesto diferido ---------- */
async function renderImpDif(){if(VIEW!=='impdif'||!$('#v-impdif')||!S||!S.cfg)return;if(!BASEP){loadBase().then(x=>{if(x)renderImpDif()});return}
  const D=await nfCalc();if(VIEW!=='impdif')return;const C=NIF.d.cta,nm=c=>pucMap().get(c)||'';
  $('#idinfo').textContent=`Tarifa ${D.tasa} % (se cambia en Conciliación fiscal). Diferencias temporarias del balance entre el valor contable y el fiscal; las partidas marcadas como permanentes no generan impuesto diferido.`;
  $('#idtab').innerHTML=D.dif.length?`<tr><th>Rubro</th><th class="n">Contable</th><th class="n">Fiscal</th><th class="n">Diferencia</th><th>Tipo</th><th class="n">Impuesto diferido</th></tr>`+D.dif.map(x=>`<tr><td>${esc(x.n)}</td><td class="n">${fm(x.c)}</td><td class="n">${fm(x.f)}</td><td class="n">${fm(x.d)}</td><td>${x.imponible?'Imponible: pasivo diferido':'Deducible: activo diferido'}</td><td class="n">${fm(x.id)}</td></tr>`).join('')
    +`<tr class="tot"><td colspan="5">Activo por impuesto diferido</td><td class="n">${fm(D.ida)}</td></tr><tr class="tot"><td colspan="5">Pasivo por impuesto diferido</td><td class="n">${fm(D.idp)}</td></tr>`:'<tr><td>No hay diferencias temporarias: el valor contable y el fiscal del balance coinciden.</td></tr>';
  $('#idcta').innerHTML=`<label>Cuenta del activo diferido<input class="v" list="puclist" data-idc="a" value="${esc(C.a)}" style="min-width:130px"><small>${esc(nm(C.a))}</small></label><label>Cuenta del pasivo diferido<input class="v" list="puclist" data-idc="p" value="${esc(C.p)}" style="min-width:130px"><small>${esc(nm(C.p))}</small></label><label>Cuenta de resultado<input class="v" list="puclist" data-idc="g" value="${esc(C.g)}" style="min-width:130px"><small>${esc(nm(C.g))}</small></label>`;
  $('#idres').textContent=`En el libro hoy: activo diferido ${fm(D.libA)} y pasivo diferido ${fm(D.libP)}. Ajuste a registrar: activo ${fm(D.ida-D.libA)}, pasivo ${fm(D.idp-D.libP)}.`}
async function idLibro(){const D=await nfCalc(),C=NIF.d.cta,da=D.ida-D.libA,dp=D.idp-D.libP,m=MESV,n=S.cfg.nit,a=S.anio,msg=$('#idmsg');
  if(typeof mesCerrado==='function'&&mesCerrado(m)){msg.textContent='El mes está cerrado.';return}if(Math.abs(da)<1&&Math.abs(dp)<1){msg.textContent='El libro ya refleja el impuesto diferido calculado.';return}
  const lin=[];if(da>0)lin.push([C.a,'',da,0,'Activo por impuesto diferido'],[C.g,'',0,da,'Impuesto diferido']);if(da<0)lin.push([C.g,'',-da,0,'Impuesto diferido'],[C.a,'',0,-da,'Activo por impuesto diferido']);
  if(dp>0)lin.push([C.g,'',dp,0,'Impuesto diferido'],[C.p,'',0,dp,'Pasivo por impuesto diferido']);if(dp<0)lin.push([C.p,'',-dp,0,'Pasivo por impuesto diferido'],[C.g,'',0,-dp,'Impuesto diferido']);
  await loadLibro(n,a,m);const num=await nextNum('AN');LIB.comps.push({id:'AN-'+num+'-'+Date.now().toString(36),t:'AN',n:num,f:a+'-'+mm(m)+'-'+new Date(a,m,0).getDate(),ter:'',det:'Impuesto diferido '+a,l:lin,k:'IDIF|'+a+'-'+mm(m)+'|'+Date.now(),src:'niif',por:ME.id||'',at:Date.now()});
  const ok=await saveLibro();msg.textContent=ok?`Se creó AN-${num} con el ajuste del impuesto diferido.`:'No se pudo guardar.';INF={k:''};renderImpDif()}
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.najf!==undefined){NIF.d.aj[+t.dataset.najf].fiscal=t.value;await nfSave();renderAjNiif();return}
  if(t.id==='cftasa'){NIF.d.tasa=+String(t.value).replace(',','.')||0;await nfSave();renderConcF();return}
  if(t.dataset.idc){NIF.d.cta[t.dataset.idc]=t.value.trim().replace(/\s.*$/,'');await nfSave();renderImpDif()}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='najadd'){const g=id=>$(id).value.trim().replace(/\s.*$/,''),db=g('#najdb'),cr=g('#najcr'),v=+String($('#najv').value).replace(/\D/g,'')||0,M=pucMap(),okc=c=>/^\d{4,10}$/.test(c);
    if(!okc(db)||!okc(cr)||!v){$('#najmsg').textContent='Escriba la cuenta débito, la cuenta crédito (código numérico) y el valor.';return}
    const falta=[db,cr].filter(c=>!M.has(c));
    NIF.d.aj.push({id:Date.now().toString(36),tipo:$('#najtipo').value,m:+$('#najmes').value,db,cr,v,ter:idN($('#najter').value||''),det:$('#najdet').value.trim(),fiscal:$('#najfis').value});await nfSave();$('#najmsg').textContent='Ajuste agregado. Páselo al libro cuando esté listo.'+(falta.length?` Ojo: ${falta.join(' y ')} no está en el plan de cuentas; créela en Configuración › Plan de cuentas.`:'');renderAjNiif();return}
  if(b.dataset.najdel!==undefined){const x=NIF.d.aj[+b.dataset.najdel];if(x.lib&&!(await ask(`El ajuste ya está en el libro como ${x.lib}. ¿Quitarlo de la lista? El comprobante queda en el libro; anúlelo allá si hace falta.`)))return;NIF.d.aj.splice(+b.dataset.najdel,1);await nfSave();renderAjNiif();return}
  if(b.id==='najlib'){najLibro();return}if(b.id==='najcar'){najCartera();return}
  if(b.dataset.cfv){NIFV.tab=b.dataset.cfv;renderConcF();return}
  if(b.id==='cfadd'){const v=+String($('#cfpv').value).replace(/[^\d-]/g,'')||0,n=$('#cfpn').value.trim();if(!v||!n){$('#cfmsg').textContent='Escriba el concepto y el valor (+ si el fiscal es mayor, − si es menor).';return}
    NIF.d.pt.push({r:$('#cfpr').value,n,v,perm:$('#cfpp').value==='perm'});await nfSave();$('#cfpn').value='';$('#cfpv').value='';renderConcF();return}
  if(b.dataset.cfdel!==undefined){NIF.d.pt.splice(+b.dataset.cfdel,1);await nfSave();renderConcF();return}if(b.id==='cfgmf'){cfGmf();return}
  if(b.id==='cfxls'){await renderConcF();if(!(await needX()))return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#cfesf')),'Patrimonio');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tableAOA('#cfer')),'Resultados');XLSX.writeFile(wb,`Conciliación fiscal ${S.cfg.razon} ${S.anio}.xlsx`);return}
  if(b.id==='idlib'){idLibro()}});
{const o=window.renderNav;window.renderNav=function(...a){const r=o.apply(this,a);try{renderAjNiif();renderConcF();renderImpDif()}catch(e){}return r}}

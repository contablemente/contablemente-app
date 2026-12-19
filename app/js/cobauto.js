/* Tarea 74: Honorarios desde los datos de Contablemente. Toma de la empresa Contablemente (NIT configurable) las facturas
   que emitió a cada cliente (listado DIAN y XML del año) y los pagos registrados en su libro diario (créditos a la 1305
   del cliente). Las facturas pueden reemplazar los cobros calculados por tarifas; los pagos se suman a los manuales. */
let CBS={k:'',d:null};
const cbSrcNit=()=>idN((ADM.app&&ADM.app.fuente&&ADM.app.fuente.nit)||'901115745');
async function cbSrcLoad(a,force){const N=cbSrcNit(),k=N+'|'+a;if(!force&&CBS.k===k&&CBS.d)return CBS.d;const fact=new Map(),pag=[];
  const add=(cli,x)=>{if(!cli)return;const key=cli+'|'+String(x.doc).replace(/[^\dA-Za-z]/g,'').toUpperCase();if(!fact.has(key))fact.set(key,Object.assign({cli},x))};
  const rd=async p=>{try{return db?await dget(p):null}catch(e){return null}};
  const P=await rd(PD(N,a));let S1=null;try{S1=P&&P.json?JSON.parse(P.json):null;if(S1&&typeof dsCargar==='function')await dsCargar(N,a,S1)}catch(e){}try{const S0=S1;for(const x of ((S0&&S0.dian&&S0.dian.docs)||[]))if(x.e&&!x.x){const v=+x.tot||((+x.b||0)+(+x.iva||0));
    add(idN(x.nit),{f:x.f,doc:[x.pf,x.fo].filter(Boolean).join('-')||String(x.k||'').slice(0,12),t:x.t||'Factura',v:x.neg?-Math.abs(v):Math.abs(v),src:'listado'})}}catch(e){}
  for(let m=1;m<=12;m++){const X=await rd('empresas/'+N+'/xml/'+a+'-'+mm(m));let L=[];try{L=X&&X.json?JSON.parse(X.json):[]}catch(e){}
    for(const d of L)if(d.dir==='v')add(idN(d.nit),{f:d.f,doc:d.pf||String(d.k).slice(0,12),t:d.t||'Factura',v:d.neg?-Math.abs(+d.tot||0):Math.abs(+d.tot||0),src:'xml'});
    const B=await rd(LDP(N,a,m));let C=[];try{C=B&&B.comps?JSON.parse(B.comps):[]}catch(e){}
    for(const c of C){if(c.anu)continue;for(const l of c.l||[]){const cta=String(l[0]||''),cr=+l[3]||0,de=+l[2]||0,t=idN(l[1]||c.ter||'');if(/^1305/.test(cta)&&t&&cr-de>0)pag.push({cli:t,id:'L'+(c.id||c.t+c.n)+cta,f:c.f||a+'-'+mm(m)+'-01',v:Math.round(cr-de),n:`${c.t||''}-${c.n||''} ${c.det||''}`.trim()})}}}
  CBS={k,d:{fact:[...fact.values()],pag,at:Date.now(),N}};return CBS.d}
function cbPara(src,cli){const c=idN(cli);return{fact:src.fact.filter(x=>x.cli===c).map(({cli,...x})=>x).sort((x,y)=>String(x.f).localeCompare(String(y.f))),pag:src.pag.filter(x=>x.cli===c).map(({cli,...x})=>x),at:src.at}}
async function cbTraer(force,msg){if(!S||!S.cfg)return;const a=S.anio,m=msg||$('#cbamsg');if(idN(S.cfg.nit)===cbSrcNit()){if(m)m.textContent='Esta es la empresa Contablemente: abra un cliente para ver sus facturas y pagos.';return}
  if(!db){if(m)m.textContent='Disponible solo con los datos en línea.';return}if(m)m.textContent='Buscando facturas y pagos en Contablemente…';
  const src=await cbSrcLoad(a,force);await admLoad();ADM.d.auto=cbPara(src,S.cfg.nit);await admSave();
  if(m)m.textContent=`${ADM.d.auto.fact.length} facturas y ${ADM.d.auto.pag.length} pagos de ${S.anio} encontrados en Contablemente (NIT ${src.N}).`;renderCobros()}
async function cbTodos(){const m=$('#cbamsg');if(!db)return;m.textContent='Actualizando todos los clientes desde Contablemente…';const a=S.anio,src=await cbSrcLoad(a,true);let n=0;
  for(const e of EMP){if(idN(e.nit)===src.N)continue;let D=null;try{const x=await dget('empresas/'+e.nit+'/admin/cobros');D=x&&x.json?JSON.parse(x.json):null}catch(er){}
    const au=cbPara(src,e.nit);if(!D&&!au.fact.length&&!au.pag.length)continue;D=D||{tarifa:{tipo:'smmlv',n:1,valor:0,desde:a+'-01',mesAdic:false,mesAdicMes:4},adic:[],pagos:[]};D.auto=au;
    try{await db.doc('empresas/'+e.nit+'/admin/cobros').set({json:JSON.stringify(D),at:Date.now()});n++}catch(er){}}
  ADM.todos=null;ADM.d=null;m.textContent=`${n} clientes actualizados con las facturas y los pagos de Contablemente.`;renderCobros()}
function renderCbAuto(){const b=$('#cbauto');if(!b||VIEW!=='cobros'||!ADM.d)return;const D=ADM.d,au=D.auto,a=S.anio;
  b.innerHTML=`<h3 style="margin-top:0">Desde Contablemente</h3>
  <div class="row"><label>Cobros del cliente según<select id="cbfuente"><option value="tar"${D.fuenteCobro!=='fact'?' selected':''}>Las tarifas (cálculo de la app)</option><option value="fact"${D.fuenteCobro==='fact'?' selected':''}>Las facturas emitidas por Contablemente</option></select></label>
    <label>NIT de Contablemente<input class="v" id="cbsrcnit" value="${esc(cbSrcNit())}" style="width:130px"></label>
    <button class="sm" id="cbatraer">Actualizar este cliente</button><button class="sm" id="cbatodos">Actualizar todos los clientes</button></div>
  <p class="note" id="cbamsg">${au?`Última actualización ${new Date(au.at).toLocaleString('es-CO')}: ${au.fact.length} facturas y ${au.pag.length} pagos de Contablemente.`:'Aún no se han traído datos de Contablemente para este cliente.'}</p>
  ${au&&au.fact.length?`<div class="scroll"><table style="max-width:800px"><tr><th>Fecha</th><th>Documento</th><th>Tipo</th><th class="n">Total</th></tr>${au.fact.filter(x=>String(x.f).startsWith(String(a))).map(x=>`<tr><td>${esc(x.f)}</td><td>${esc(x.doc)}</td><td>${esc(x.t)}</td><td class="n">${fm(x.v)}</td></tr>`).join('')}<tr class="tot"><td colspan="3">Total facturado ${a}</td><td class="n">${fm(au.fact.filter(x=>String(x.f).startsWith(String(a))).reduce((s,x)=>s+x.v,0))}</td></tr></table></div>`:''}
  <p class="legend">Facturas: listado DIAN y XML emitidos por Contablemente a este NIT. Pagos: créditos a la cuenta 1305 de este cliente en el libro diario de Contablemente (recibos de caja o extractos pasados al libro). Los pagos manuales se siguen sumando.</p>`}
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='cbfuente'){await admLoad();ADM.d.fuenteCobro=t.value;await admSave();if(t.value==='fact'&&!ADM.d.auto)await cbTraer(false);else renderCobros();return}
  if(t.id==='cbsrcnit'){ADM.app.fuente={nit:idN(t.value)};CBS={k:'',d:null};await admSaveApp();renderCbAuto()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#cbatraer,#cbatodos');if(!b)return;if(b.id==='cbatraer')cbTraer(true);else cbTodos()});
{const o=window.renderCobros;if(typeof o==='function')window.renderCobros=async function(...a){await o.apply(this,a);try{if(VIEW!=='cobros'||!ADM.d)return;renderCbAuto();
  const au=ADM.d.auto;if(db&&idN(S.cfg.nit)!==cbSrcNit()&&(!au||Date.now()-au.at>30*60*1000)&&!CBS.run){CBS.run=1;try{await cbTraer(false)}finally{CBS.run=0}}}catch(e){}}}

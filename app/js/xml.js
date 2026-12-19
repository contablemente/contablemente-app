/* Contablemente App · Facturas electrónicas: lector UBL, importación desde ZIP y Gmail, faltantes y codificación PUC. */
/* ---------- lector UBL DIAN ---------- */
const xKids=(el,n)=>{const o=[];if(!el)return o;for(let c=el.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&c.localName===n)o.push(c);return o};
const xKid=(el,n)=>xKids(el,n)[0]||null;
const xPath=(el,...ns)=>{let e=el;for(const n of ns){e=xKid(e,n);if(!e)return null}return e};
const xTx=e=>e?String(e.textContent||'').trim():'';
const xNm=e=>{const v=parseFloat(xTx(e));return isNaN(v)?0:v};
function xBad(x){return !x||!x.documentElement||x.getElementsByTagName('parsererror').length>0}
function parseUBL(text,DP){const dp=new DP();let x=dp.parseFromString(text,'application/xml');if(xBad(x))return{err:'xml'};let root=x.documentElement;
  if(root.localName==='AttachedDocument'){const ds=xPath(root,'Attachment','ExternalReference','Description');if(!ds)return{skip:'AttachedDocument sin factura'};
    x=dp.parseFromString(xTx(ds),'application/xml');if(xBad(x))return{err:'xml'};root=x.documentElement}
  const T=root.localName;if(T!=='Invoice'&&T!=='CreditNote'&&T!=='DebitNote')return{skip:T};
  const party=n=>{const p=xPath(root,n,'Party'),ts=xKid(p,'PartyTaxScheme'),le=xKid(p,'PartyLegalEntity');
    const id=xTx(xKid(ts,'CompanyID'))||xTx(xKid(le,'CompanyID'))||xTx(xPath(p,'PartyIdentification','ID'));
    const nm=xTx(xKid(ts,'RegistrationName'))||xTx(xKid(le,'RegistrationName'))||xTx(xPath(p,'PartyName','Name'));
    return{nit:id.replace(/\D/g,''),nom:nm}};
  const code=xTx(xKid(root,'InvoiceTypeCode'))||xTx(xKid(root,'CreditNoteTypeCode'))||xTx(xKid(root,'DebitNoteTypeCode'));
  const mt=xKid(root,'LegalMonetaryTotal')||xKid(root,'RequestedMonetaryTotal');
  const sumTax=tag=>{const o={};for(const tt of xKids(root,tag)){const subs=xKids(tt,'TaxSubtotal');
      if(subs.length)for(const st of subs){const id=xTx(xPath(st,'TaxCategory','TaxScheme','ID'))||'?';o[id]=(o[id]||0)+xNm(xKid(st,'TaxAmount'))}
      else o['?']=(o['?']||0)+xNm(xKid(tt,'TaxAmount'))}return o};
  const LN={Invoice:['InvoiceLine','InvoicedQuantity'],CreditNote:['CreditNoteLine','CreditedQuantity'],DebitNote:['DebitNoteLine','DebitedQuantity']}[T];
  const lin=xKids(root,LN[0]).map(l=>{const it=xKid(l,'Item');let iv=0,p=0;
    for(const tt of xKids(l,'TaxTotal'))for(const st of xKids(tt,'TaxSubtotal'))if(xTx(xPath(st,'TaxCategory','TaxScheme','ID'))==='01'){iv+=xNm(xKid(st,'TaxAmount'));p=xNm(xPath(st,'TaxCategory','Percent'))||p}
    return{c:xTx(xPath(it,'StandardItemIdentification','ID'))||xTx(xPath(it,'SellersItemIdentification','ID')),d:xTx(xKid(it,'Description')).replace(/\s+/g,' ').slice(0,160),q:xNm(xKid(l,LN[1])),v:xNm(xKid(l,'LineExtensionAmount')),iva:iv,p}});
  return{T,code,ds:code==='05'||code==='95',id:xTx(xKid(root,'ID')),cufe:xTx(xKid(root,'UUID')),date:xTx(xKid(root,'IssueDate')),fp:xTx(xPath(root,'PaymentMeans','ID')),fpv:xTx(xKid(xKid(root,'PaymentMeans'),'PaymentDueDate')),
    sup:party('AccountingSupplierParty'),cus:party('AccountingCustomerParty'),
    sub:xNm(xKid(mt,'LineExtensionAmount')),desc:xNm(xKid(mt,'AllowanceTotalAmount')),carg:xNm(xKid(mt,'ChargeTotalAmount')),antic:xNm(xKid(mt,'PrepaidAmount')),tot:xNm(xKid(mt,'PayableAmount')),
    tax:sumTax('TaxTotal'),ret:sumTax('WithholdingTaxTotal'),lin}}
function ublDoc(o,own,carga){const ds=o.ds;let dir,ter;
  if(ds){dir='c';ter=o.sup}else if(o.sup.nit===own){dir='v';ter=o.cus}else if(o.cus.nit===own){dir='c';ter=o.sup}else return null;
  const f=(o.date||'').match(/^(\d{4})-(\d{2})-(\d{2})/);if(!f)return null;
  const tax=o.tax,iva=tax['01']||0,inc=tax['04']||0,oti=Object.keys(tax).filter(k=>k!=='01'&&k!=='04').reduce((a,k)=>a+tax[k],0);
  const t=o.T==='CreditNote'?(ds?'Nota ajuste DS':'Nota crédito'):o.T==='DebitNote'?'Nota débito':ds?'Documento soporte':'Factura';
  return{k:o.cufe||(o.sup.nit+'|'+o.id),c:carga,f:f[0],y:+f[1],m:+f[2],t,neg:o.T==='CreditNote',dir,pf:o.id,nit:ter.nit,nom:ter.nom,
    sub:o.sub,iva,inc,oti,ret:Object.values(o.ret).reduce((a,v)=>a+v,0),desc:o.desc,carg:o.carg,antic:o.antic,tot:o.tot,lin:o.lin,fp:o.fp==='1'||o.fp==='2'?o.fp:'',fpv:o.fpv||''}}

/* ---------- Documentos XML y codificación PUC ---------- */
const PUCDEF=[['110505','Caja general'],['111005','Bancos: moneda nacional'],['130505','Clientes nacionales'],['133005','Anticipos a proveedores'],
['135515','Retención en la fuente (anticipo)'],['135517','Impuesto a las ventas retenido'],['135518','Impuesto de industria y comercio retenido'],
['1435','Mercancías no fabricadas por la empresa'],['152405','Muebles y enseres'],['152410','Equipo de oficina'],['152805','Equipo de procesamiento de datos'],['152810','Equipo de telecomunicaciones'],
['220505','Proveedores nacionales'],['236515','Retención en la fuente: honorarios'],['236525','Retención en la fuente: servicios'],['236530','Retención en la fuente: arrendamientos'],['236540','Retención en la fuente: compras'],['236570','Retención en la fuente: otras retenciones'],['236575','Autorretenciones'],['2368','Impuesto de industria y comercio retenido'],['233525','Honorarios por pagar'],['233530','Servicios técnicos por pagar'],['233535','Servicios de mantenimiento por pagar'],['233540','Arrendamientos por pagar'],['233545','Transportes, fletes y acarreos por pagar'],['233550','Servicios públicos por pagar'],['233595','Otros costos y gastos por pagar'],
['240805','IVA generado en ventas'],['240810','IVA descontable en compras'],['249595','Otros impuestos por pagar (INC y otros)'],
['4135','Ingresos: comercio al por mayor y al por menor'],['4140','Ingresos: hoteles y restaurantes'],['4145','Ingresos: transporte, almacenamiento y comunicaciones'],['4155','Ingresos: actividades inmobiliarias, empresariales y de alquiler'],['4160','Ingresos: enseñanza'],['4170','Ingresos: otras actividades de servicios'],['4175','Devoluciones en ventas'],
['6135','Costo de ventas: comercio al por mayor y al por menor'],
['510506','Sueldos'],['511010','Honorarios: revisoría fiscal'],['511025','Honorarios: asesoría jurídica'],['511030','Honorarios: asesoría financiera'],['511035','Honorarios: asesoría técnica'],['511095','Honorarios: otros'],
['511505','Impuesto de industria y comercio'],['512010','Arrendamientos: construcciones y edificaciones'],['512020','Arrendamientos: equipo de oficina'],['512025','Arrendamientos: equipo de computación y comunicación'],
['512505','Contribuciones'],['512510','Afiliaciones y sostenimiento'],['513010','Seguros: cumplimiento'],
['513505','Servicios: aseo y vigilancia'],['513510','Servicios: temporales'],['513515','Servicios: asistencia técnica'],['513520','Servicios: procesamiento electrónico de datos'],['513525','Servicios: acueducto y alcantarillado'],['513530','Servicios: energía eléctrica'],['513535','Servicios: teléfono'],['513540','Servicios: correo, portes y telegramas'],['513550','Servicios: transporte, fletes y acarreos'],['513555','Servicios: gas'],['513595','Servicios: otros'],
['514005','Gastos legales: notariales'],['514010','Gastos legales: registro mercantil'],['514015','Gastos legales: trámites y licencias'],
['514510','Mantenimiento: construcciones y edificaciones'],['514520','Mantenimiento: equipo de oficina'],['514525','Mantenimiento: equipo de computación y comunicación'],['514540','Mantenimiento: flota y equipo de transporte'],['515015','Adecuación: reparaciones locativas'],
['515505','Gastos de viaje: alojamiento y manutención'],['515520','Gastos de viaje: pasajes aéreos'],['515525','Gastos de viaje: pasajes terrestres'],
['519510','Diversos: libros y suscripciones'],['519520','Diversos: gastos de representación'],['519525','Diversos: elementos de aseo y cafetería'],['519530','Diversos: útiles, papelería y fotocopias'],['519535','Diversos: combustibles y lubricantes'],['519545','Diversos: taxis y buses'],['519560','Diversos: casino y restaurante'],['519565','Diversos: parqueaderos'],['519595','Diversos: otros'],
['530505','Financieros: gastos bancarios'],['530515','Financieros: comisiones'],['530520','Financieros: intereses'],['539595','Gastos diversos: otros (ajuste al peso)']];
/* cuentas por defecto; cada empresa puede cambiarlas (PUC.def). Compras: total a caja general mientras no haya bancos */
const AJP='539595';const DEFC={c:{i:'240810',t:'110505'},v:{i:'240805',t:'130505'}};
const defc=dir=>Object.assign({},DEFC[dir],((PUC.def||{})[dir])||{});
/* Tarea 199: rango de meses en Codificar (XF.mes = desde, XF.mha = hasta; 0 = solo ese mes) */
const XFMAX=2000,xfMes=d=>!XF.mes||(XF.mha>XF.mes?(d.m>=XF.mes&&d.m<=XF.mha):d.m===XF.mes);
let XD={docs:[],cargas:[]},XDN=null,XDIRTY=new Set(),XT=null,PUC={ter:{},prod:{},cat:[]},PT=null,XF={dir:'c',mes:0,q:'',sel:null};
const XLS=(n,a)=>'rst-xml-'+n+'-'+a,PLS=n=>'rst-puc-'+n;
const mm=m=>String(m).padStart(2,'0');
let PMC={k:null,m:null};
function pucMap(){const pa=BASEP?planAll():null,cat=PUC.cat||[],k=[pa,cat,cat.length];if(PMC.m&&PMC.k[0]===k[0]&&PMC.k[1]===k[1]&&PMC.k[2]===k[2])return PMC.m;
  const m=new Map(PUCDEF);if(pa)for(const a of pa)if(!a.ina&&a.c.length>=4)m.set(a.c,a.n);for(const [c,n] of cat)m.set(String(c),n);PMC={k,m};return m}
const pucName=c=>c?(pucMap().get(String(c))||''):'';
async function loadXml(n,a){XD={docs:[],cargas:[]};XDIRTY.clear();XDN=n+'|'+a;const l=lsGet(XLS(n,a));if(l&&l.docs){XD=l;XD.docs=XD.docs.filter(d=>!d.lis)}
  if(db){try{const q=await tmo(db.collection('empresas/'+n+'/xml').get());const arr=[...((q&&(q.docs||q))||[])].map(d=>typeof d.data==='function'?d.data():d).filter(x=>x&&+x.anio===a&&x.json);
    if(arr.length){const docs=[];let cg=[],gm=[];for(const x of arr){try{docs.push(...JSON.parse(x.json))}catch(e){}if(x.cargas)try{cg=JSON.parse(x.cargas)}catch(e){}if(x.gm)try{gm=gm.concat(JSON.parse(x.gm))}catch(e){}}
      const g0=XD.gm||[];if(docs.length>=XD.docs.length){XD={docs,cargas:cg.length?cg:XD.cargas}}XD.gm=[...new Set([...g0,...gm])]}}catch(e){}}
  XD.docs.sort((p,q)=>p.f.localeCompare(q.f))}
async function loadPuc(n){PUC={ter:{},prod:{},cat:[],doc:{},def:{}};const l=lsGet(PLS(n));if(l)PUC=Object.assign(PUC,l);
  if(db){try{const d=await dget('empresas/'+n+'/puc/reglas');if(d&&d.json)PUC=Object.assign({ter:{},prod:{},cat:[],doc:{},def:{}},JSON.parse(d.json))}catch(e){}}}
function saveXml(months){const n=S.cfg.nit,a=S.anio;if(XDN!==n+'|'+a)return;months.forEach(m=>XDIRTY.add(m));lsSet(XLS(n,a),{docs:XD.docs.filter(d=>!d.lis),cargas:XD.cargas,gm:XD.gm});
  clearTimeout(XT);XT=setTimeout(async()=>{if(!db)return;const ms=[...XDIRTY];XDIRTY.clear();
    for(const m of ms){try{await db.doc('empresas/'+n+'/xml/'+a+'-'+mm(m)).set({anio:a,mes:m,json:JSON.stringify(XD.docs.filter(d=>d.m===m&&!d.lis)),cargas:JSON.stringify(XD.cargas),at:Date.now()})}catch(e){XDIRTY.add(m);st('No se pudieron guardar los XML en línea; quedan en este navegador')}}},1500)}
function savePuc(){const n=S.cfg.nit;lsSet(PLS(n),PUC);clearTimeout(PT);PT=setTimeout(async()=>{if(!db)return;try{await db.doc('empresas/'+n+'/puc/reglas').set({json:JSON.stringify(PUC),at:Date.now()})}catch(e){st('No se pudieron guardar las cuentas en línea; quedan en este navegador')}},1200)}

/* --- token por Gmail --- */
const TOKRE=/https:\/\/catalogo-vpfe\.dian\.gov\.co\/User\/AuthToken\?[^\s"'<>\\)\]]+/;
function findTok(o){const st=[o];while(st.length){const v=st.pop();if(typeof v==='string'){const m=v.replace(/&amp;/g,'&').replace(/\\u0026/g,'&').match(TOKRE);if(m)return m[0]}else if(v&&typeof v==='object')for(const k in v)st.push(v[k])}return null}
function showTok(u,cuando){const a=$('#gtoklink');if(!/^https:\/\/catalogo-vpfe\.dian\.gov\.co\/User\/AuthToken\?/.test(u)){$('#gtokmsg').textContent='El enlace no es del portal de factura electrónica de la DIAN.';a.hidden=true;return}
  a.href=u;a.hidden=false;$('#gtokmsg').textContent='Enlace encontrado'+(cuando?' (correo del '+cuando+')':'')+'. Ábralo pronto: vence al poco tiempo y sirve una sola vez. No se guarda en la herramienta.'}
/* Busca el enlace más reciente entre todos los correos de la DIAN de los últimos dos días (pueden llegar a varias cuentas y en hilos distintos). */
const tokTs=x=>{const t=Date.parse(x.date||'');return isNaN(t)?(+x.internalDate||0):t};
const tokPara=x=>String((x.toRecipients&&x.toRecipients[0])||x.to||'').trim();
/* con un buzón que recibe los tokens de todos los clientes: el correo es del cliente abierto si menciona su NIT, su nombre o uno de los correos de la Ficha */
function tokRk(u){const m=String(u||'').replace(/&amp;/g,'&').match(/[?&]rk=(\d{5,12})/);return m?m[1]:''}
function tokCli(x,u){const rk=tokRk(u);if(rk)return rk===String(S.cfg.nit||'').replace(/\D/g,'')?2:0;const t=norm(JSON.stringify(x)).replace(/\\n/g,' '),nit=String(S.cfg.nit||'').replace(/\D/g,''),raw=JSON.stringify(x).replace(/[.\s]/g,'');
  if(nit&&raw.includes(nit))return 1;const rz=norm(S.cfg.razon||'').replace(/\b(sas|s a s|ltda|sa)\b/g,'').trim();if(rz.length>5&&t.includes(rz))return 1;
  const ml=[FICHA.mail,FICHA.mailFE,S.cfg.mailFE].filter(Boolean).map(v=>String(v).toLowerCase());return ml.some(v=>JSON.stringify(x).toLowerCase().includes(v))?1:0}
async function gmailTok(){const m=$('#gtokmsg'),ot=$('#gtokotros');$('#gtoklink').hidden=true;ot.hidden=true;ot.innerHTML='';m.textContent='Buscando en Gmail…';
  const mcp=await claude.use('mcp').catch(()=>null);
  if(!mcp){m.textContent='La búsqueda en Gmail no está disponible en esta vista (ábrala en claude.ai con su cuenta). Pegue el enlace del correo en el campo de abajo.';return}
  try{const r=await mcp.callTool('Gmail','search_threads',{query:'from:facturacionelectronica@dian.gov.co newer_than:2d',pageSize:10,view:'THREAD_VIEW_IDS_ONLY'},{cache:false});
    const th=(r.payload&&r.payload.threads)||[];
    if(!th.length){m.textContent='No hay correos de la DIAN de los últimos dos días en el Gmail conectado. Si el token llega a otra cuenta, revise que el reenvío a esta cuenta esté activo, o pegue el enlace abajo.';return}
    const L=[];await Promise.all(th.map(async t=>{const g=await mcp.callTool('Gmail','get_thread',{threadId:t.id,messageFormat:'FULL_CONTENT'},{cache:false});
      for(const x of (g.payload&&g.payload.messages)||[]){const u=findTok(x);if(u)L.push({u,ts:tokTs(x),id:String(x.id||''),para:tokPara(x),cli:tokCli(x,u),rk:tokRk(u)})}}));
    if(!L.length){m.textContent='Hay correos recientes de la DIAN, pero ninguno trae el enlace de ingreso. Solicite el token de nuevo en el paso 1.';return}
    L.sort((p,q)=>(q.cli-p.cli)||(q.ts-p.ts)||q.id.localeCompare(p.id));
    const f=x=>x.ts?new Date(x.ts).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'}):'',min=x=>x.ts?Math.round((Date.now()-x.ts)/60000):null;
    const lab=x=>`${f(x)}${x.para?' · '+x.para:''} · ${x.cli?S.cfg.razon:x.rk?'de otra empresa: '+((typeof EMP!=='undefined'&&(EMP.find(e=>String(e.nit)===x.rk)||{}).razon)||'NIT '+x.rk):'empresa sin identificar'}${min(x)!==null&&min(x)>60?` · hace ${min(x)} min: puede estar vencido`:''}`;
    const top=L.slice(0,3),mia=top.filter(x=>x.cli);
    if(mia.length){showTok(mia[0].u,lab(mia[0]))}else{$('#gtoklink').hidden=true;m.textContent=`No encontré un correo de la DIAN que sea de ${S.cfg.razon} (el enlace de la DIAN trae el NIT de la empresa; los de los últimos dos días son de otras empresas). Pida el token de nuevo en el paso 1 y vuelva a buscar en un par de minutos.`}
    const R=top.filter(x=>x!==mia[0]);if(R.length){ot.hidden=false;ot.innerHTML=(mia.length?'Otros enlaces recientes: ':'Enlaces recientes: ')+R.map(x=>/^https:\/\/catalogo-vpfe\.dian\.gov\.co\/User\/AuthToken\?/.test(x.u)?`<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(lab(x))}</a>`:'').filter(Boolean).join(' · ')}
    if(mia.length&&min(mia[0])>60)m.textContent+=' El correo tiene más de 60 minutos: si el portal no lo acepta, pida el token de nuevo.'}
  catch(e){const c=e&&e.code;
    m.textContent=c==='needs_reauth'?'Gmail necesita reconectarse: claude.ai → Configuración → Conectores.':c==='server_not_connected'||c==='selection_required'?'No hay un conector de Gmail disponible: agréguelo en claude.ai → Configuración → Conectores.':c==='not_in_manifest'||c==='approval_required'||c==='consent_required'?'Esta página no tiene permiso para leer su Gmail. Vuelva a dar clic y apruebe el acceso cuando claude.ai lo pida.':c==='blocked_by_policy'?'La política de su organización no permite usar Gmail desde esta página.':'No se pudo consultar Gmail ('+(c||'error')+'). Intente de nuevo o pegue el enlace abajo.'}}

/* --- carga de ZIP y XML --- */
const JSZIPU='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
async function xmlFiles(fs){const m=$('#xmlmsg');m.textContent='Leyendo archivos…';
  if([...fs].some(f=>/\.zip$/i.test(f.name))&&!window.JSZip){try{await loadJS(JSZIPU)}catch(e){m.textContent='No cargó el lector de ZIP. Descomprima y cargue los XML.';return}}
  const own=S.cfg.nit,keys=new Set(XD.docs.map(d=>d.k)),cn=(XD.cargas.length?XD.cargas[XD.cargas.length-1].c:0)+1,st2={add:0,dup:0,otro:0,ajeno:0,ev:0,err:0},months=new Set();
  const one=text=>{const o=parseUBL(text,DOMParser);if(o.err){st2.err++;return}if(o.skip){st2.ev++;return}
    const d=ublDoc(o,own,cn);if(!d){st2.ajeno++;return}if(d.y!==S.anio){st2.otro++;return}if(keys.has(d.k)){st2.dup++;return}keys.add(d.k);XD.docs.push(d);months.add(d.m);st2.add++};
  const walk=async(buf,dep)=>{const z=await JSZip.loadAsync(buf);for(const f of Object.values(z.files)){if(f.dir)continue;const n=f.name.toLowerCase();
    if(n.endsWith('.xml'))one(await f.async('string'));else if(n.endsWith('.zip')&&dep<3)await walk(await f.async('arraybuffer'),dep+1)}};
  let i=0;for(const f of fs){i++;m.textContent=`Leyendo ${i} de ${fs.length}: ${f.name}`;
    try{if(/\.zip$/i.test(f.name))await walk(await f.arrayBuffer(),0);else if(/\.xml$/i.test(f.name))one(await f.text());else st2.err++}catch(e){st2.err++}}
  XD.docs.sort((p,q)=>p.f.localeCompare(q.f));XD.cargas.push({c:cn,en:new Date().toISOString().slice(0,10),archivos:fs.length,add:st2.add,dup:st2.dup});
  m.textContent=`${st2.add} documentos nuevos, ${st2.dup} repetidos omitidos`+(st2.otro?`, ${st2.otro} de otro año (la empresa está abierta en ${S.anio})`:'')+(st2.ajeno?`, ${st2.ajeno} que no son de la empresa ${own}`:'')+(st2.ev?`, ${st2.ev} eventos o acuses (no son facturas)`:'')+(st2.err?`, ${st2.err} archivos que no se pudieron leer`:'')+'.';
  if(st2.add)saveXml([...months]);renderXml()}

/* --- facturas recibidas desde Gmail --- */
/* Tarea 57: la página no puede usar download_gmail_attachment. Se lee el correo completo (get_message en RAW, base64url)
   y se sacan de ahí los adjuntos ZIP o XML, incluidos los que vienen dentro de un correo reenviado como adjunto. */
function rawBin(s){s=String(s).replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,'');while(s.length%4)s+='=';return atob(s)}
function binU8(b){const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)&255;return u}
function dec2047(v){return String(v||'').replace(/(\?=)\s+(=\?)/g,'$1$2').replace(/=\?([^?]+)\?([BQbq])\?([^?]*)\?=/g,(_,cs,e,t)=>{let b;try{b=e.toUpperCase()==='B'?atob(t):t.replace(/_/g,' ').replace(/=([0-9A-F]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)))}catch(x){return t}
  try{return new TextDecoder(cs).decode(binU8(b))}catch(x){return b}})}
function mimeHdr(h){const o={};h.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/).forEach(l=>{const i=l.indexOf(':');if(i>0){const k=l.slice(0,i).trim().toLowerCase();if(!(k in o))o[k]=l.slice(i+1).trim()}});return o}
function mimePar(v,k){const re=new RegExp('(?:^|;)\\s*'+k+'(\\*\\d*\\*?)?\\s*=\\s*(?:"([^"]*)"|([^;]*))','gi');const P=[];let m;
  while(m=re.exec(String(v||'')))P.push([m[1]||'',m[2]!==undefined?m[2]:(m[3]||'').trim()]);if(!P.length)return'';
  if(P.some(p=>p[0])){let x=P.map(p=>p[1]).join('');if(/^[^']*'[^']*'/.test(x)){x=x.replace(/^[^']*'[^']*'/,'');try{return decodeURIComponent(x)}catch(e){return x}}return dec2047(x)}
  return dec2047(P[0][1])}
function qpDec(b){return b.replace(/=\r?\n/g,'').replace(/=([0-9A-F]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)))}
function mimeFiles(bin,out,depth){out=out||[];depth=depth||0;if(depth>6)return out;
  let i=bin.indexOf('\r\n\r\n'),sep=4;const j=bin.indexOf('\n\n');if(i<0||(j>=0&&j<i)){i=j;sep=2}if(i<0)return out;
  const H=mimeHdr(bin.slice(0,i)),body=bin.slice(i+sep),ct=(H['content-type']||'text/plain').toLowerCase(),te=(H['content-transfer-encoding']||'').toLowerCase().trim();
  if(ct.startsWith('multipart/')){const bd=mimePar(H['content-type'],'boundary');if(!bd)return out;const parts=body.split('--'+bd);
    for(let k=1;k<parts.length;k++){let p=parts[k];if(p.startsWith('--'))break;p=p.replace(/^\r?\n/,'');mimeFiles(p,out,depth+1)}return out}
  const dec=()=>te==='base64'?(()=>{try{return atob(body.replace(/[^A-Za-z0-9+/=]/g,''))}catch(e){return''}})():te==='quoted-printable'?qpDec(body):body;
  if(ct.startsWith('message/rfc822')){mimeFiles(dec(),out,depth+1);return out}
  let fn=mimePar(H['content-disposition'],'filename')||mimePar(H['content-type'],'name');
  if(!fn&&/zip/.test(ct))fn='adjunto.zip';if(!fn&&/\/xml/.test(ct)&&/attachment/i.test(H['content-disposition']||''))fn='adjunto.xml';
  if(fn&&/\.(zip|xml)$/i.test(fn)){const b=dec();if(b)out.push({name:fn.replace(/[\\/]/g,'_'),bytes:binU8(b)})}
  return out}
function findRaw(o){const st=[o];while(st.length){const v=st.pop();if(!v||typeof v!=='object')continue;if(typeof v.raw==='string'&&v.raw.length>20)return v.raw;for(const k in v)if(v[k]&&typeof v[k]==='object')st.push(v[k])}return null}
/* adjuntos ZIP o XML de un correo; lanza el error si Gmail no lo entrega (por ejemplo, correo de más de unos 4 MB) */
async function gmMsgFiles(mcp,id){const r=await mcp.callTool('Gmail','get_message',{messageId:id,messageFormat:'RAW'},{cache:false});const raw=findRaw(r);
  if(!raw){const e=new Error('sin raw');e.code='sin_raw';throw e}return mimeFiles(rawBin(raw)).map(f=>new File([f.bytes],f.name))}
const gmGrande=(L)=>L.length?` ${L.length} ${L.length===1?'correo no se pudo leer completo':'correos no se pudieron leer completos'} (seguramente por adjuntos de más de unos 4 MB). Pídamelos en el chat de Claude: ${L.slice(0,8).map(x=>x).join('; ')}${L.length>8?'…':''}.`:'';
let GMSTOP=false,GMRUN=false;
function b64bytes(s){const b=atob(s.replace(/\s/g,''));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function findBlob(o){const st=[o];while(st.length){const v=st.pop();if(!v||typeof v!=='object')continue;
  for(const k of ['blob','base64','data','bytes']){const s=v[k];if(typeof s==='string'&&s.length>40&&/^[A-Za-z0-9+/=\s]+$/.test(s.slice(0,400)))return s}
  for(const k in v)if(v[k]&&typeof v[k]==='object')st.push(v[k])}return null}
function gmQuery(a,mes,mail){const pad=n=>String(n).padStart(2,'0'),f=(y,m,d)=>`${y}/${pad(m)}/${pad(d)}`;
  const d0=mes?f(a,mes,1):f(a,1,1),e=mes?new Date(a,mes,16):new Date(a+1,0,16),d1=f(e.getFullYear(),e.getMonth()+1,e.getDate());
  return `has:attachment (filename:zip OR filename:xml) after:${d0} before:${d1}`+(mail?` {to:${mail} deliveredto:${mail} cc:${mail}}`:'')}
const GMFATAL=['not_in_manifest','approval_required','consent_required','needs_reauth','server_not_connected','selection_required','blocked_by_policy','not_granted','capability_disabled'];
function gmErr(c){return c==='needs_reauth'?'Gmail necesita reconectarse: claude.ai → Configuración → Conectores.':c==='server_not_connected'||c==='selection_required'?'No hay un conector de Gmail disponible: agréguelo en claude.ai → Configuración → Conectores.':c==='not_in_manifest'||c==='approval_required'||c==='consent_required'?'La página no tiene permiso para leer o descargar de su Gmail. Vuelva a dar clic y apruebe el acceso cuando claude.ai lo pida.':c==='blocked_by_policy'?'La política de su organización no permite usar Gmail desde esta página.':'Gmail respondió con un error ('+(c||'desconocido')+').'}
async function gmailImport(){if(GMRUN)return;const m=$('#gmmsg');GMSTOP=false;
  const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){m.textContent='La conexión con Gmail no está disponible en esta vista (ábrala en claude.ai con su cuenta).';return}
  GMRUN=true;$('#gmbtn').disabled=true;const a=S.anio,mes=+$('#gmmes').value,mail=String(S.cfg.mailFE||'').trim().toLowerCase(),q=gmQuery(a,mes,mail);
  const seen=new Set(XD.gm||[]),files=[],done=[],big=[];let pt='',nth=0,nmsg=0,fail=0,code=null,skip=0;
  m.textContent='Buscando correos con facturas adjuntas…';
  try{do{const inp={query:q,pageSize:50,view:'THREAD_VIEW_IDS_ONLY'};if(pt)inp.pageToken=pt;
      const r=await mcp.callTool('Gmail','search_threads',inp,{cache:false});const P=r.payload||{};const th=P.threads||[];pt=P.nextPageToken||'';
      for(const t of th){if(GMSTOP)break;nth++;m.textContent=`Revisando correo ${nth}… ${files.length} adjuntos descargados`;
        let g;try{g=await mcp.callTool('Gmail','get_thread',{threadId:t.id,messageFormat:'PLAIN_TEXT'},{cache:false})}catch(e){if(GMFATAL.includes(e&&e.code))throw e;fail++;continue}
        for(const msg of (g.payload&&g.payload.messages)||[]){if(seen.has(msg.id)){skip++;continue}
          const at=(msg.attachments||[]).filter(x=>/\.(zip|xml)$/i.test(x.filename||''));if(!at.length)continue;nmsg++;
          try{const fs=await gmMsgFiles(mcp,msg.id);files.push(...fs);if(fs.length)done.push(msg.id);else fail++}
          catch(e){if(GMFATAL.includes(e&&e.code))throw e;big.push((msg.subject||at[0].filename||msg.id).slice(0,90))}}}
    }while(pt&&!GMSTOP&&nth<1500)}
  catch(e){code=e&&e.code}
  if(files.length)await xmlFiles(files);
  if(done.length){XD.gm=[...new Set([...(XD.gm||[]),...done])];lsSet(XLS(S.cfg.nit,a),XD);
    if(db){try{await db.doc('empresas/'+S.cfg.nit+'/xml/'+a+'-gm').set({anio:a,mes:0,json:'[]',gm:JSON.stringify(XD.gm),at:Date.now()})}catch(e){}}}
  GMRUN=false;
  m.textContent=(code?gmErr(code)+' ':'')+(GMSTOP?'Detenido. ':'')+`${nth} hilos revisados, ${nmsg} correos con ZIP o XML, ${files.length} adjuntos leídos`+(skip?`, ${skip} correos ya importados antes`:'')+(fail?`, ${fail} correos sin ZIP o XML legible`:'')+'.'+gmGrande(big)+' El resultado de la lectura está en el punto c) Cargar ZIP o XML.'+(nth>=1500?' Se revisó el máximo de 1.500 hilos: elija un mes para seguir.':'');
  renderXml()}

/* --- facturas del listado DIAN que faltan en XML --- */
const numDoc=x=>norm(String(x.pf||'')+String(x.fo||'')).replace(/[^a-z0-9]/g,'');
function faltantes(mes){if(typeof esSencillo==='function'&&mes&&esSencillo(mes))return[];const L=(S.dian&&S.dian.docs)||[],idx=new Map(),XX=XD.docs.filter(d=>!d.lis),hk=XX.map(d=>String(d.k));/* los del listado conservados no cuentan como XML */
  for(const d of XX){const n=norm(d.pf).replace(/[^a-z0-9]/g,'');if(!idx.has(n))idx.set(n,[]);idx.get(n).push(String(d.nit))}
  return L.filter(x=>{if(x.e||x.x||(mes&&x.m!==mes)||norm(x.t).includes('soporte'))return false;
    if(x.k&&!String(x.k).includes('|')&&hk.some(k=>k.startsWith(x.k)))return false;
    const ns=idx.get(numDoc(x))||[],nit=String(x.nit||'').replace(/\D/g,'');return !ns.some(a=>!nit||!a||a.startsWith(nit)||nit.startsWith(a))})}
function renderFalt(){const box=$('#gmfaltbox');if(!box)return;const L=(S.dian&&S.dian.docs)||[],mes=+$('#gmmes').value||0,F=faltantes(mes);
  if(!L.length){$('#gmfaltsum').textContent='Cargue el listado DIAN en el paso 3 para ver qué facturas recibidas faltan en XML.';$('#gmfalt').innerHTML='';return}
  $('#gmfaltsum').textContent=F.length?`Faltan ${F.length} facturas recibidas del listado DIAN sin XML${mes?' en '+MES[mes]:' en '+S.anio} (ver lista)`:`Todas las facturas recibidas del listado DIAN${mes?' de '+MES[mes]:''} tienen su XML.`;
  let h=`<tr><th>Fecha</th><th>Tipo</th><th>Prefijo-folio</th><th>NIT</th><th>Proveedor</th><th class="n">Total</th></tr>`;
  for(const x of F.slice(0,400))h+=`<tr><td>${esc(x.f)}</td><td>${esc(x.t)}</td><td>${esc(x.pf)}${x.pf&&x.fo?'-':''}${esc(x.fo)}</td><td>${esc(x.nit)}</td><td>${esc(x.nom)}</td><td class="n">${fm(x.neg?-x.tot:x.tot)}</td></tr>`;
  $('#gmfalt').innerHTML=F.length?h+(F.length>400?`<tr><td colspan="6" class="legend">Mostrando 400 de ${F.length}. Elija un mes.</td></tr>`:''):''}
async function gmailFaltantes(){if(GMRUN)return;const m=$('#gmmsg');GMSTOP=false;
  if(!((S.dian&&S.dian.docs)||[]).length){m.textContent='Primero cargue el listado DIAN en el paso 3.';return}
  const mes=+$('#gmmes').value||0,F=faltantes(mes);if(!F.length){m.textContent='No falta ninguna factura recibida del listado'+(mes?' en '+MES[mes]:'')+'.';renderFalt();return}
  const mcp=await claude.use('mcp').catch(()=>null);if(!mcp){m.textContent='La conexión con Gmail no está disponible en esta vista (ábrala en claude.ai con su cuenta).';return}
  GMRUN=true;$('#gmbtn').disabled=true;$('#gmfaltbtn').disabled=true;
  const seen=new Set(XD.gm||[]),files=[],done=[],tried=new Set(),big=[];let n=0,hall=0,fail=0,code=null;const lim=Math.min(F.length,300);
  try{for(const x of F.slice(0,lim)){if(GMSTOP)break;n++;m.textContent=`Buscando ${n} de ${lim}: ${x.pf||''}${x.fo||''} · ${x.nom||x.nit}. ${files.length} adjuntos descargados`;
      const num=String((x.pf||'')+(x.fo||'')).replace(/\s/g,''),nit=String(x.nit||'').replace(/\D/g,'');if(!num)continue;
      const q=`has:attachment "${num.replace(/"/g,'')}"`+(num.length<6&&nit?` ${nit}`:'');
      let r;try{r=await mcp.callTool('Gmail','search_threads',{query:q,pageSize:5,view:'THREAD_VIEW_IDS_ONLY'},{cache:false})}catch(e){if(GMFATAL.includes(e&&e.code))throw e;fail++;continue}
      const th=((r.payload&&r.payload.threads)||[]).filter(t=>!tried.has(t.id));if(th.length)hall++;
      for(const t of th){tried.add(t.id);let g;try{g=await mcp.callTool('Gmail','get_thread',{threadId:t.id,messageFormat:'PLAIN_TEXT'},{cache:false})}catch(e){if(GMFATAL.includes(e&&e.code))throw e;fail++;continue}
        for(const msg of (g.payload&&g.payload.messages)||[]){if(seen.has(msg.id))continue;const at=(msg.attachments||[]).filter(a=>/\.(zip|xml)$/i.test(a.filename||''));if(!at.length)continue;
          try{const fs=await gmMsgFiles(mcp,msg.id);files.push(...fs);if(fs.length){done.push(msg.id);seen.add(msg.id)}else fail++}
          catch(e){if(GMFATAL.includes(e&&e.code))throw e;big.push(`${x.pf||''}${x.fo||''} ${x.nom||x.nit||''}`.trim());seen.add(msg.id)}}}}}
  catch(e){code=e&&e.code}
  if(files.length)await xmlFiles(files);
  if(done.length){XD.gm=[...new Set([...(XD.gm||[]),...done])];lsSet(XLS(S.cfg.nit,S.anio),XD);
    if(db){try{await db.doc('empresas/'+S.cfg.nit+'/xml/'+S.anio+'-gm').set({anio:S.anio,mes:0,json:'[]',gm:JSON.stringify(XD.gm),at:Date.now()})}catch(e){}}}
  GMRUN=false;const R2=faltantes(mes).length;
  m.textContent=(code?gmErr(code)+' ':'')+(GMSTOP?'Detenido. ':'')+`Se buscaron ${n} facturas faltantes; ${hall} aparecieron en algún correo y se leyeron ${files.length} adjuntos`+(fail?`, ${fail} búsquedas o correos fallaron`:'')+'.'+gmGrande(big)+` Quedan ${R2} sin XML: pídalas al proveedor o descárguelas del portal (lista abajo).`+(F.length>lim?` Se buscó un máximo de ${lim}; vuelva a dar clic para seguir.`:'');
  renderXml()}

/* --- reglas de cuentas --- */
const tkey=d=>d.dir+'|'+d.nit;
const prodId=l=>(l.c?'c:'+norm(l.c):'d:'+norm(l.d).slice(0,80));
const pkey=(d,l)=>tkey(d)+'|'+prodId(l);
/* cuenta del primer producto que se codificó de este proveedor: la toman sus productos sin cuenta */
function prodDef(k){for(const [pk,P] of Object.entries(PUC.prod))if(P.s&&pk.startsWith(k+'|'))return P.s;return''}
/* ajuste por documento (PUC.doc[k]) manda sobre el tercero y el producto */
function ctas(d){const R0=PUC.ter[tkey(d)]||{},D=defc(d.dir),O=(PUC.doc||{})[d.k]||{},aj=!!(O.s||O.i||O.t),i=O.i||R0.i||D.i,t=O.t||R0.t||(typeof fpDef==='function'&&fpDef(d))||D.t;
  if(R0.modo==='prod'&&!d.lis){const pd=prodDef(tkey(d)),ls=d.lin.map(l=>{const P=PUC.prod[pkey(d,l)]||{};return{l,s:O.s||P.s||pd,i:O.i||P.i||i}});return{modo:'prod',ls,i,t,aj,falta:!ls.length||ls.some(x=>!x.s)||!t}}
  const s=O.s||R0.s||'';return{modo:'prov',s,i,t,aj,falta:!s||!t}}
/* Compras codificadas a cuentas 15 (propiedad, planta y equipo): el IVA se suma al costo del activo y no va a 2408.
   Pedido del 14-dic-2026. El descuento en renta del art. 258-1 E.T. es otra opción que el contador decide aparte. */
const ivaAct15=c=>/^15/.test(String(c||''));
function ivaActDoc(d){if(!d||d.dir!=='c')return false;try{const C=ctas(d);return C.modo==='prod'?C.ls.length>0&&C.ls.every(x=>ivaAct15(x.s)):ivaAct15(C.s)}catch(e){return false}}
function xDifCell(d,ed,O){let r;try{r=asiento(d).find(x=>/^Diferencia/.test(x.det))}catch(e){}if(!r)return'';const v=r.deb||r.cre;
  return`<div style="margin-top:4px"><span class="${r.cta?'':'dif'}">Diferencia ${fm(v)}${r.cta?' → '+esc(r.cta):''}</span>${ed?`<input class="v" style="text-align:left;min-width:100px;display:block" list="puclist" data-xdoc="${esc(d.k)}" data-f="df" value="${esc(O.df||'')}" placeholder="Cuenta de la diferencia">`:r.cta?'':` <button class="sm" data-xed="${esc(d.k)}">Asignar cuenta</button>`}</div>`}
function asiento(d){const C=ctas(d),rows=[],dc=d.dir==='c';
  const add=(cta,det,val,deb)=>{if(!val)return;const dd=d.neg?!deb:deb;rows.push({cta,det,deb:dd?val:0,cre:dd?0:val})};
  if(C.modo==='prod'){for(const x of C.ls)add(x.s,x.l.d||x.l.c,x.l.v,dc);
    const ivs={};let sli=0;for(const x of C.ls)if(x.l.iva){const k=dc&&ivaAct15(x.s)?x.s:x.i;ivs[k]=(ivs[k]||0)+x.l.iva;sli+=x.l.iva}
    if(Math.abs(sli-d.iva)>1){const s0=C.ls[0]&&C.ls[0].s;add(dc&&C.ls.length&&C.ls.every(x=>ivaAct15(x.s))?s0:C.i,'IVA',d.iva,dc)}else for(const k in ivs)add(k,ivaAct15(k)?'IVA mayor valor del activo':'IVA',ivs[k],dc)}
  else if(dc&&ivaAct15(C.s)){add(C.s,'Subtotal más IVA (mayor valor del activo)',d.sub+d.iva,dc)}
  else{add(C.s,'Subtotal',d.sub,dc);add(C.i,'IVA',d.iva,dc)}
  const ot=d.inc+d.oti;if(ot){if(dc)add(C.modo==='prod'?(C.ls[0]?C.ls[0].s:''):C.s,'INC y otros impuestos (mayor valor)',ot,true);else add('249595','INC y otros impuestos por pagar',ot,false)}
  const RL=dc&&typeof retAsiento==='function'?retAsiento(d):[];let rs=0;for(const x of RL){add(x.cta,x.det,x.val,false);rs+=x.val}
  if(!dc&&typeof retVentas==='function')for(const x of retVentas(d)){add(x.cta,x.det,x.val,true);rs+=x.val}
  add(C.t,dc?'Por pagar':'Por cobrar',d.tot-rs,!dc);
  const db2=rows.reduce((a,x)=>a+x.deb,0),cr=rows.reduce((a,x)=>a+x.cre,0),df=Math.round((db2-cr)*100)/100;
  if(Math.abs(df)>=1)rows.push({cta:((PUC.doc||{})[d.k]||{}).df||'',det:((PUC.doc||{})[d.k]||{}).df?'Diferencia (descuento, cargo o anticipo)':'Diferencia por revisar (descuentos, cargos, anticipos o redondeo)',deb:df<0?-df:0,cre:df>0?df:0});
  else if(Math.abs(df)>=0.01)rows.push({cta:AJP,det:'Ajuste al peso',deb:df<0?-df:0,cre:df>0?df:0});
  return rows}
function terceros(dir,mes){const M=new Map();for(const d of XD.docs){if(d.dir!==dir||(mes&&d.m!==mes))continue;const k=tkey(d),sg=d.neg?-1:1;
  let T=M.get(k);if(!T){T={k,nit:d.nit,nom:d.nom,n:0,sub:0,iva:0,tot:0,falta:0,prods:new Map()};M.set(k,T)}
  T.n++;T.sub+=sg*d.sub;T.iva+=sg*d.iva;T.tot+=sg*d.tot;if(ctas(d).falta)T.falta++;
  for(const l of d.lin){const pk=pkey(d,l);let P=T.prods.get(pk);if(!P){P={k:pk,c:l.c,d:l.d,n:0,v:0,iva:0};T.prods.set(pk,P)}P.n++;P.v+=sg*l.v;P.iva+=sg*l.iva}}
  /* primero los que faltan por codificar; los codificados bajan al final */
  return [...M.values()].sort((a,b)=>(b.falta>0)-(a.falta>0)||b.tot-a.tot)}

/* --- vista --- */
function renderXml(){if(!$('#v-xml'))return;if(!BASEP&&typeof loadBase==='function'){loadBase().then(a=>{if(a&&$('#v-xml'))renderXml()})}if(typeof renderCodif==='function')setTimeout(renderCodif,0);
  $('#puclist').innerHTML=[...pucMap()].map(([c,n])=>`<option value="${esc(c)}">${esc(n)}</option>`).join('');
  $('#xcatmsg').textContent=(PUC.cat&&PUC.cat.length?`Catálogo propio cargado: ${PUC.cat.length} cuentas, además de la lista sugerida.`:(BASEP?'Usando el plan de cuentas de la empresa (Configuración > Plan de cuentas). Puede escribir cualquier otra cuenta.':'Usando la lista sugerida del PUC comercial (Decreto 2650). Puede escribir cualquier otra cuenta.'))+' Las cuentas de IVA 240805 y 240810 son subcuentas sugeridas: ajústelas al plan de la empresa.';
  const lis=(S.dian&&S.dian.docs)||[];let h=`<tr><th>Mes</th><th>Fecha inicial</th><th>Fecha final</th><th class="n">Recibidos listado</th><th class="n">Recibidos XML</th><th class="n">Emitidos listado</th><th class="n">Emitidos XML</th></tr>`;
  for(let m=1;m<=12;m++){const last=new Date(S.anio,m,0).getDate(),lc=lis.filter(x=>x.m===m&&!x.e).length,le=lis.filter(x=>x.m===m&&x.e).length,xc=XD.docs.filter(x=>x.m===m&&x.dir==='c').length,xv=XD.docs.filter(x=>x.m===m&&x.dir==='v').length;
    h+=`<tr><td>${MES[m]}</td><td>01/${mm(m)}/${S.anio}</td><td>${last}/${mm(m)}/${S.anio}</td><td class="n">${lc||''}</td><td class="n${lc&&xc<lc?' dif':''}">${xc||''}</td><td class="n">${le||''}</td><td class="n${le&&xv<le?' dif':''}">${xv||''}</td></tr>`}
  {const de=$('#xdlde'),ha=$('#xdlha');if(de&&!de.value){const d=new Date(),y=d.getMonth()?d.getFullYear():d.getFullYear()-1,m=d.getMonth()||12,p=n=>String(n).padStart(2,'0');de.value=`${y}-${p(m)}-01`;ha.value=`${y}-${p(m)}-${p(new Date(y,m,0).getDate())}`}}
  $('#xmes').innerHTML=h+`<tr><td colspan="7" class="legend">"Listado" sale del Excel cargado en el paso 3; en rosa, meses con menos XML que documentos en el listado.</td></tr>`;
  const dir=XF.dir,T=terceros(dir,XF.tmes||0),D=defc(dir),lab=dir==='c'?'Proveedor':'Cliente';
  $('#xdir').value=dir;{const a=$('#xdefi'),b=$('#xdeft');if(document.activeElement!==a)a.value=D.i;if(document.activeElement!==b)b.value=D.t;$('#xdefn').textContent=`${pucName(D.i)} · ${pucName(D.t)}`}
  $('#xtmes').innerHTML=`<option value="0">Todo el año</option>`+[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option value="${m}"${XF.tmes===m?' selected':''}>${MES[m]}</option>`).join('');
  let g=`<tr><th>NIT</th><th>${lab}</th><th class="n">Docs</th><th class="n">Subtotal</th><th class="n">IVA</th><th class="n">Total</th><th>Codificar</th><th>Cuenta subtotal</th><th>Cuenta IVA</th><th>Cuenta total</th><th>Retenciones</th><th>Estado</th></tr>`;
  const inp=(k,f,v,ph)=>`<input class="v" style="text-align:left;min-width:110px" list="puclist" data-xr="${esc(k)}" data-f="${f}" value="${esc(v||'')}" placeholder="${esc(ph||'')}"><small class="legend" style="display:block">${esc(pucName(v||ph))}</small>`;
  for(const t of T){const R0=PUC.ter[t.k]||{},pr=R0.modo==='prod';
    g+=`<tr${XF.sel===t.k?' style="background:var(--skybg)"':''}><td>${esc(t.nit)}</td><td>${esc(t.nom)}</td><td class="n">${t.n}</td><td class="n">${fm(t.sub)}</td><td class="n">${fm(t.iva)}</td><td class="n">${fm(t.tot)}</td>
      <td><select data-xr="${esc(t.k)}" data-f="modo"><option value="prov"${pr?'':' selected'}>Por ${lab.toLowerCase()}</option><option value="prod"${pr?' selected':''}>Por producto</option></select>${pr?`<button class="sm" data-xsel="${esc(t.k)}" style="margin-top:4px">Productos (${t.prods.size})</button>`:''}</td>
      <td>${pr?'<span class="legend">Por producto</span>':inp(t.k,'s',R0.s,'')}</td><td>${inp(t.k,'i',R0.i,D.i)}</td><td>${inp(t.k,'t',R0.t,D.t)}</td><td>${typeof rcTerCell==='function'?rcTerCell(t,dir):''}</td>
      <td class="${t.falta?'dif':''}">${t.falta?t.falta+' sin codificar':'Codificado'}</td></tr>`+(typeof rcTerBox==='function'&&XC.rter===t.k?rcTerBox(t,dir,12):'')+(pr&&XF.sel===t.k?'<!--XPROD-->':'')}
  if(!T.length)g+=`<tr><td colspan="12" class="note">No hay XML de ${dir==='c'?'compras':'ventas'} cargados para ${XF.tmes?MES[XF.tmes]+' de ':''}${S.anio}.</td></tr>`;
  const sel=T.find(t=>t.k===XF.sel&&(PUC.ter[t.k]||{}).modo==='prod');
  if(sel){const R0=PUC.ter[sel.k]||{},PD0=prodDef(sel.k);let p=`<h3>Productos de ${esc(sel.nom)} · ${esc(sel.nit)}</h3><p class="note">Cuenta por producto. Si la cuenta de IVA queda vacía se usa la del ${lab.toLowerCase()} (${esc(R0.i||D.i)}). ${PD0?`Los productos sin cuenta, incluidos los nuevos, toman la del primer producto que codificó: ${esc(PD0)} ${esc(pucName(PD0))}. Puede cambiarla en cada uno.`:'El primer producto que codifique será la cuenta para los demás productos sin cuenta, incluidos los que lleguen después.'}</p><div class="row"><label>Asignar a todos los productos sin cuenta <input class="v" style="text-align:left;min-width:130px" list="puclist" id="xallp"></label><button class="sm" id="xallpok">Aplicar</button><button class="sm" id="xclose">Cerrar</button></div><div class="scroll"><table><tr><th>Código</th><th>Descripción</th><th class="n">Veces</th><th class="n">Valor</th><th class="n">IVA</th><th>Cuenta subtotal</th><th>Cuenta IVA</th></tr>`;
    for(const P of [...sel.prods.values()].sort((a,b)=>b.v-a.v)){const Q=PUC.prod[P.k]||{};const pin=(f,v,ph)=>`<input class="v" style="text-align:left;min-width:110px" list="puclist" data-xp="${esc(P.k)}" data-f="${f}" value="${esc(v||'')}" placeholder="${esc(ph||'')}"><small class="legend" style="display:block">${esc(pucName(v||ph))}</small>`;
      p+=`<tr><td>${esc(P.c)}</td><td>${esc(P.d)}</td><td class="n">${P.n}</td><td class="n">${fm(P.v)}</td><td class="n">${fm(P.iva)}</td><td class="${Q.s||PD0?'':'dif'}">${pin('s',Q.s,PD0)}</td><td>${pin('i',Q.i,R0.i||D.i)}</td></tr>`}
    g=g.replace('<!--XPROD-->',`<tr class="xprodrow"><td colspan="12" style="background:var(--skybg);border-left:4px solid var(--em);padding:10px 14px"><div id="xprodin">${p}</table></div></div></td></tr>`)}
  $('#xter').innerHTML=g;$('#xprod').innerHTML='';
  const q=norm(XF.q),L=XD.docs.filter(d=>d.dir===dir&&xfMes(d)&&(!q||norm([d.nit,d.nom,d.pf,d.t].join(' ')).includes(q)));
  let k=`<tr><th>Fecha</th><th>Tipo</th><th>Prefijo-folio</th><th>NIT</th><th>Nombre</th><th class="n">Subtotal</th><th>Cta</th><th class="n">IVA</th><th>Cta</th><th class="n">INC y otros</th><th class="n">Total</th><th>Cta</th><th>Retenciones</th><th>Estado</th><th></th></tr>`;
  const sum={s:0,i:0,o:0,t:0};
  for(const d of L.slice(0,XFMAX)){const C=ctas(d),sg=d.neg?-1:1;sum.s+=sg*d.sub;sum.i+=sg*d.iva;sum.o+=sg*(d.inc+d.oti);sum.t+=sg*d.tot;
    const cs=C.modo==='prod'?[...new Set(C.ls.map(x=>x.s||'?'))].join(', '):C.s;
    const ed=XF.ed===d.k,O=(PUC.doc||{})[d.k]||{},ce=(f,v)=>ed?`<input class="v" style="text-align:left;min-width:100px" list="puclist" data-xdoc="${esc(d.k)}" data-f="${f}" value="${esc(O[f]||'')}" placeholder="${esc(v||'')}">`:esc(v)+(O[f]?' <small class="legend">(ajustada)</small>':'');
    k+=`<tr${ed?' style="background:var(--skybg)"':''}><td>${esc(d.f)}</td><td>${esc(d.t)}${d.lis?' <small class="legend">(listado)</small>':''}</td><td>${esc(d.pf)}</td><td>${esc(d.nit)}</td><td>${esc(d.nom)}</td><td class="n">${fm(sg*d.sub)}</td><td>${ce('s',cs)}</td><td class="n">${fm(sg*d.iva)}</td><td>${ivaActDoc(d)?`<span class="legend" title="Compra codificada a una cuenta 15: el IVA se suma al costo del activo y no es descontable.">Al activo</span>`:ce('i',C.i)}</td><td class="n">${fm(sg*(d.inc+d.oti))}</td><td class="n">${fm(sg*d.tot)}</td><td>${ce('t',C.t)}</td><td>${typeof rcCell==='function'?rcCell(d):''}</td><td class="${C.falta?'dif':''}">${C.falta?`<button class="sm" data-xfix="${esc(d.k)}" title="Ir a codificar este ${d.dir==='c'?'proveedor':'cliente'}">Falta cuenta: codificar</button>`:'OK'}${xDifCell(d,ed,O)}</td><td>${ed?`<button class="sm" data-xed="">Listo</button>${C.aj?` <button class="sm" data-xdel="${esc(d.k)}">Quitar ajuste</button>`:''}`:`<button class="sm" data-xed="${esc(d.k)}">Editar</button>`}</td></tr>`+(typeof rcBox==='function'&&XC.ret===d.k?rcBox(d,15):'')}
  k+=`<tr class="tot"><td colspan="5">Total (${L.length} documentos)</td><td class="n">${fm(sum.s)}</td><td></td><td class="n">${fm(sum.i)}</td><td></td><td class="n">${fm(sum.o)}</td><td class="n">${fm(sum.t)}</td><td></td><td></td><td></td><td></td></tr>`;
  $('#xdocs').innerHTML=k;$('#xdocinfo').textContent=L.length>XFMAX?`Mostrando ${XFMAX}; use Mes o Buscar para ver el resto. El Excel lleva todos.`:'';
  $('#xmes2').innerHTML=`<option value="0">Todo el año</option>`+[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option value="${m}"${XF.mes===m?' selected':''}>${MES[m]}</option>`).join('');
  {const h=$('#xmes3');if(h){h.disabled=!XF.mes;h.innerHTML=`<option value="0">Solo ese mes</option>`+[1,2,3,4,5,6,7,8,9,10,11,12].filter(m=>XF.mes&&m>XF.mes).map(m=>`<option value="${m}"${XF.mha===m?' selected':''}>${MES[m]}</option>`).join('')}}
  {const gs=$('#gmmes'),gv=gs.value;gs.innerHTML=`<option value="0">Todo ${S.anio}</option>`+[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option value="${m}">${MES[m]} ${S.anio}</option>`).join('');gs.value=gv||String(new Date().getFullYear()===S.anio?new Date().getMonth()+1:0);
    const gi=$('#gmmail');if(gi&&document.activeElement!==gi)gi.value=S.cfg.mailFE||'';renderFalt()}
  if(typeof renderHead==='function')setTimeout(renderHead,0);
  const nf=XD.docs.filter(d=>ctas(d).falta).length;$('#xstat').textContent=XD.docs.length?`${XD.docs.length} documentos XML en ${S.anio} · ${nf?nf+' sin codificar':'todos codificados'}.`:''}

/* --- exportar --- */
async function xmlExcel(){const m=$('#xmlexp');if(!XD.docs.length){m.textContent='No hay XML cargados.';return}if(!(await needX())){m.textContent='Lector de Excel no disponible.';return}
  const dl=await claude.use('downloads').catch(()=>null);if(!dl){m.textContent='La descarga no está disponible en esta vista.';return}
  const docs=XD.docs.filter(d=>xfMes(d)),sgn=d=>d.neg?-1:1,cv=d=>d.dir==='c'?'Compra':'Venta';
  const H1=[['Fecha','Mes','Compra/Venta','Tipo','Prefijo-folio','CUFE/CUDE','NIT','Nombre','Subtotal','IVA','INC','Otros impuestos','Retenciones informadas','Descuentos','Total','Codificación','Cuenta subtotal','Nombre cuenta','Cuenta IVA','Cuenta total','Estado']];
  for(const d of docs){const C=ctas(d),s=sgn(d),cs=C.modo==='prod'?[...new Set(C.ls.map(x=>x.s||'?'))].join(', '):C.s;
    H1.push([d.f,MES[d.m],cv(d),d.t,d.pf,d.k,d.nit,d.nom,s*d.sub,s*d.iva,s*d.inc,s*d.oti,s*d.ret,s*d.desc,s*d.tot,C.modo==='prod'?'Por producto':'Por tercero',cs,C.modo==='prod'?'':pucName(cs),C.i,C.t,C.falta?'Falta cuenta':'OK'])}
  const H2=[['Fecha','Compra/Venta','Prefijo-folio','NIT','Nombre','Código','Descripción','Cantidad','Valor','IVA','% IVA','Cuenta subtotal','Nombre cuenta','Cuenta IVA']];
  for(const d of docs){const C=ctas(d),s=sgn(d);d.lin.forEach((l,i)=>{const cs=C.modo==='prod'?C.ls[i].s:C.s,ci=C.modo==='prod'?C.ls[i].i:C.i;H2.push([d.f,cv(d),d.pf,d.nit,d.nom,l.c,l.d,l.q,s*l.v,s*l.iva,l.p,cs,pucName(cs),ci])})}
  const H3=[['Fecha','Comprobante','Compra/Venta','NIT','Nombre','Cuenta','Nombre cuenta','Detalle','Débito','Crédito']];
  for(const d of docs)for(const x of asiento(d))H3.push([d.f,d.pf,cv(d),d.nit,d.nom,x.cta,pucName(x.cta),x.det,x.deb,x.cre]);
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(H1),'Documentos');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(H2),'Productos');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(H3),'Asiento');
  const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});
  try{await dl.save({filename:`Resumen XML ${S.cfg.nit} ${S.anio}${XF.mes?' '+MES[XF.mes]+(XF.mha>XF.mes?' a '+MES[XF.mha]:''):''}.xlsx`,data:new Blob([buf])});m.textContent='Archivo entregado.'}catch(e){m.textContent=e&&e.code==='declined'?'Descarga cancelada.':'No se pudo descargar ('+(e&&e.code||'error')+').'}}
async function readCat(f){const m=$('#xcatmsg');if(!(await needX())){m.textContent='Lector de Excel no disponible.';return}
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),out=[];for(const n of wb.SheetNames)for(const r2 of XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false})){const c=String((r2||[])[0]??'').replace(/\D/g,''),nm=String((r2||[])[1]??'').trim();if(c.length>=4&&c.length<=10&&nm)out.push([c,nm])}
    if(!out.length){m.textContent='No se encontraron cuentas: la primera columna debe tener el código y la segunda el nombre.';return}
    PUC.cat=out;savePuc();renderXml()}catch(e){m.textContent='No se pudo leer el archivo.'}}

/* --- eventos XML --- */
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='xmlfile'){if(t.files.length)xmlFiles([...t.files]);t.value='';return}
  if(t.id==='gmmes'){renderFalt();return}
  if(t.id==='gmmail'){const v=t.value.trim().toLowerCase();if(v&&!/^[^\s@{}()]+@[^\s@{}()]+\.[^\s@{}()]+$/.test(v)){$('#gmmsg').textContent='Escriba un correo válido, por ejemplo facturas@empresa.com.';return}S.cfg.mailFE=v;persist();return}
  if(t.id==='xcatfile'){if(t.files[0])readCat(t.files[0]);t.value='';return}
  if(t.id==='xdir'){XF.dir=t.value;XF.sel=null;renderXml();return}
  if(t.id==='xtmes'){XF.tmes=+t.value;XF.sel=null;renderXml();return}
  if(t.id==='xmes2'){XF.mes=+t.value;if(!XF.mes||(XF.mha||0)<=XF.mes)XF.mha=0;renderXml();return}
  if(t.id==='xmes3'){XF.mha=+t.value;renderXml();return}
  if(t.id==='gtokpaste'){const u=findTok(t.value.trim());if(u)showTok(u,'');else $('#gtokmsg').textContent='Ese texto no trae un enlace AuthToken del portal de la DIAN.';return}
  if((t.dataset.xdoc!==undefined||t.dataset.xp!==undefined||(t.dataset.xr!==undefined&&t.dataset.f!=='modo'))&&xc6(t))return;
  if(t.dataset.xdoc!==undefined){PUC.doc=PUC.doc||{};const O=PUC.doc[t.dataset.xdoc]||(PUC.doc[t.dataset.xdoc]={}),v=t.value.trim().replace(/\s.*$/,'');if(v)O[t.dataset.f]=v;else delete O[t.dataset.f];if(!O.s&&!O.i&&!O.t&&!O.df)delete PUC.doc[t.dataset.xdoc];savePuc();setTimeout(renderXml,0);return}
  if(t.dataset.xdef!==undefined){PUC.def=PUC.def||{};const D0=PUC.def[XF.dir]||(PUC.def[XF.dir]={}),v=t.value.trim().replace(/\s.*$/,'');if(v)D0[t.dataset.xdef]=v;else delete D0[t.dataset.xdef];savePuc();setTimeout(renderXml,0);return}
  if(t.dataset.xr!==undefined){const R0=PUC.ter[t.dataset.xr]||(PUC.ter[t.dataset.xr]={}),f=t.dataset.f,v=t.value.trim().replace(/\s.*$/,'');
    if(f==='modo'){R0.modo=t.value;if(t.value==='prod')XF.sel=t.dataset.xr}else if(v)R0[f]=v;else delete R0[f];savePuc();setTimeout(renderXml,0);return}
  if(t.dataset.xp!==undefined){const P=PUC.prod[t.dataset.xp]||(PUC.prod[t.dataset.xp]={}),v=t.value.trim().replace(/\s.*$/,'');if(v)P[t.dataset.f]=v;else delete P[t.dataset.f];savePuc();setTimeout(renderXml,0);return}});
document.addEventListener('input',e=>{if(e.target.id==='xq'){XF.q=e.target.value;renderXml()}});
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
  if(t.id==='gtokbtn'){gmailTok();return}
  if(t.id==='gmbtn'){gmailImport();return}
  if(t.id==='gmfaltbtn'){gmailFaltantes();return}
  if(t.id==='gmstop'){GMSTOP=true;$('#gmmsg').textContent='Deteniendo al terminar el correo en curso…';return}
  if(t.dataset.xed!==undefined){XF.ed=t.dataset.xed||null;renderXml();return}
  if(t.dataset.xdel!==undefined){if(PUC.doc)delete PUC.doc[t.dataset.xdel];XF.ed=null;savePuc();renderXml();return}
  if(t.dataset.xfix!==undefined){const d=XD.docs.find(x=>String(x.k)===t.dataset.xfix);if(!d)return;const k=tkey(d),pr=(PUC.ter[k]||{}).modo==='prod';
    XF.dir=d.dir;XF.tmes=d.m;XF.sel=k;renderXml();
    setTimeout(()=>{const box=pr?$('#xprodin'):null,el=pr?[...box.querySelectorAll('input[data-f="s"]')].find(i=>!i.value)||box.querySelector('input'):[...document.querySelectorAll('#xter input[data-f="s"]')].find(i=>i.dataset.xr===k)||[...document.querySelectorAll('#xter select')].find(i=>i.dataset.xr===k);
      if(el){el.scrollIntoView({block:'center'});try{el.focus({preventScroll:true})}catch(e){}}},50);return}
  if(t.dataset.xsel!==undefined){XF.sel=XF.sel===t.dataset.xsel?null:t.dataset.xsel;renderXml();return}
  if(t.id==='xclose'){XF.sel=null;renderXml();return}
  if(t.id==='xallpok'){const v=$('#xallp').value.trim().replace(/\s.*$/,'');if(!v||!XF.sel)return;const T=terceros(XF.dir).find(x=>x.k===XF.sel);if(!T)return;
    for(const P of T.prods.values()){const Q=PUC.prod[P.k]||(PUC.prod[P.k]={});if(!Q.s)Q.s=v}savePuc();renderXml();return}
  if(t.id==='xcatreset'){PUC.cat=[];savePuc();renderXml();return}
  if(t.id==='xmlxls'){xmlExcel();return}
  if(t.id==='xmlclear'){if(await ask('¿Borrar todos los XML cargados de '+S.anio+' para '+S.cfg.razon+'? Las cuentas asignadas se conservan.')){const ms=[...new Set(XD.docs.map(d=>d.m))];XD={docs:[],cargas:[]};saveXml(ms);renderXml()}}});

/* --- buscador de cuentas PUC para las casillas de cuenta (reemplaza la lista nativa del navegador) --- */
/* al codificar XML solo se aceptan subcuentas o auxiliares (6 dígitos o más) */
function xc6(t){const v=t.value.trim().replace(/\s.*$/,'');if(!v||/^\d{6,}$/.test(v))return false;t.value='';t.classList.add('dif');st(`La cuenta ${v} tiene menos de 6 dígitos. Al codificar use una subcuenta o un auxiliar (por ejemplo ${v.padEnd(6,'0').slice(0,4)}05).`);setTimeout(()=>t.classList.remove('dif'),2500);return true}
const PKS='input[list="puclist"],input[data-pl]';let PK={el:null,i:0,L:[]};
function pkBox(){let b=document.getElementById('pucpick');if(!b){b=document.createElement('div');b.id='pucpick';
  b.style.cssText='position:fixed;z-index:9999;background:#fff;border:1px solid #9bb;border-radius:6px;box-shadow:0 6px 18px rgba(0,0,0,.18);max-height:280px;overflow:auto;min-width:320px;max-width:460px;font-size:13px;display:none';
  b.addEventListener('mousedown',e=>{e.preventDefault();const o=e.target.closest('[data-pc]');if(o)pkSet(o.dataset.pc)});document.body.appendChild(b)}return b}
function pkShow(el,todo){PK.el=el;const q=todo?'':el.value.trim().toLowerCase(),cur=el.value.trim(),m=pucMap(),L=[],seis=el.dataset.xr!==undefined||el.dataset.xp!==undefined||el.dataset.xdoc!==undefined;
  for(const [c,n] of m){const s=String(c);if(seis&&s.length<6)continue;if(!q||s.startsWith(q)||String(n).toLowerCase().includes(q))L.push([s,n])}
  L.sort((a,b)=>a[0].localeCompare(b[0]));const lim=q?150:L.length;PK.L=L.slice(0,lim);PK.i=Math.max(0,cur?PK.L.findIndex(x=>x[0]===cur):0);const b=pkBox();
  b.innerHTML=PK.L.length?PK.L.map(([c,n],i)=>`<div data-pc="${esc(c)}" style="padding:5px 9px;cursor:pointer;border-bottom:1px solid #eef;${i===PK.i?'background:#e6f3f8':''}"><b>${esc(c)}</b> ${esc(n)}</div>`).join('')+(L.length>lim?`<div style="padding:5px 9px;color:#777">${L.length-lim} cuentas más: escriba más dígitos o parte del nombre</div>`:''):`<div style="padding:6px 9px;color:#777">Ninguna cuenta coincide con "${esc(el.value)}". Puede dejar el código escrito o crearlo en Configuración › Plan de cuentas.</div>`;
  const r=el.getBoundingClientRect(),abajo=window.innerHeight-r.bottom>200;b.style.left=Math.max(4,Math.min(r.left,window.innerWidth-330))+'px';
  if(abajo){b.style.top=r.bottom+2+'px';b.style.bottom=''}else{b.style.top='';b.style.bottom=(window.innerHeight-r.top+2)+'px'}b.style.display='block';if(todo&&cur)pkMark()}
function pkHide(){const b=document.getElementById('pucpick');if(b)b.style.display='none';PK.el=null}
function pkMark(){const b=pkBox();[...b.querySelectorAll('[data-pc]')].forEach((d,i)=>{d.style.background=i===PK.i?'#e6f3f8':'';if(i===PK.i)d.scrollIntoView({block:'nearest'})})}
function pkSet(c){const el=PK.el;if(!el)return;el.value=c;pkHide();el.dispatchEvent(new Event('change',{bubbles:true}))}
document.addEventListener('focusin',e=>{const t=e.target;if(!t.matches||!t.matches(PKS))return;if(t.getAttribute('list')==='puclist'){t.removeAttribute('list');t.dataset.pl='1';t.setAttribute('autocomplete','off')}pkShow(t,true);try{t.select()}catch(x){}});
document.addEventListener('click',e=>{const t=e.target;if(t.matches&&t.matches(PKS)&&PK.el!==t)pkShow(t,true)});
document.addEventListener('input',e=>{const t=e.target;if(t.matches&&t.matches(PKS))pkShow(t)});
document.addEventListener('focusout',e=>{if(e.target===PK.el)setTimeout(()=>{if(document.activeElement!==PK.el)pkHide()},120)});
document.addEventListener('keydown',e=>{if(!PK.el||e.target!==PK.el)return;const b=document.getElementById('pucpick');if(!b||b.style.display==='none')return;
  if(e.key==='ArrowDown'){PK.i=Math.min(PK.i+1,PK.L.length-1);pkMark();e.preventDefault()}else if(e.key==='ArrowUp'){PK.i=Math.max(PK.i-1,0);pkMark();e.preventDefault()}
  else if(e.key==='Enter'&&PK.L[PK.i]&&PK.el.value.trim()&&PK.el.value.trim()!==PK.L[PK.i][0]){pkSet(PK.L[PK.i][0]);e.preventDefault()}else if(e.key==='Escape')pkHide()});
window.addEventListener('scroll',e=>{if(PK.el&&!(e.target&&e.target.id==='pucpick'))pkHide()},true);

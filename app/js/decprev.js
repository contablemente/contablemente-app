/* Saldos a favor del año anterior tomados del formulario presentado en PDF (pedido del 14-dic-2026; tarea 93).
   IVA: formulario 300 del año anterior, casilla 89 "Total saldo a favor" (formulario prescrito por la Res. DIAN 000019 de 2020) → casilla 68 del 2593, bimestre 1.
   SIMPLE: formulario 260 del año anterior, casilla 64 → casilla 52 del 2593 en el bimestre elegido.
   Los valores no se escriben a mano: solo se toman del PDF cargado. */
const PREVF={iva:{form:'300',cas:89,nom:'Declaración de IVA (300)',campo:'casilla 68 del 2593, bimestre 1'},rst:{form:'260',cas:64,nom:'Declaración anual SIMPLE (260)',campo:'casilla 52 del 2593'}};
async function pdfItems(f){if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}
  const d=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,P=[];
  for(let p=1;p<=Math.min(d.numPages,2);p++)P.push((await (await d.getPage(p)).getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],y:i.transform[5],w:i.width})));return P}
/* valor de una casilla: el número a la derecha del número de casilla, en la misma línea */
function casillaVal(P,n){const esNum=s=>/^-?[\d.,]+$/.test(s)&&/\d/.test(s),N=s=>+String(s).replace(/[.,](?=\d{3}(\D|$))/g,'').replace(',','.')||0;
  for(const L of P)for(const it of L){if(it.s!==String(n))continue;
    const c=L.filter(o=>o!==it&&esNum(o.s)&&Math.abs(o.y-it.y)<=4&&o.x>it.x&&o.x-it.x<330).sort((a,b)=>a.x-b.x);
    if(c.length)return N(c[c.length>1&&c[0].s.length<=3&&/^\d{1,3}$/.test(c[0].s)&&+c[0].s!==0?1:0].s)}
  return null}
function prevMeta(k){return k==='iva'?IV().sfaMeta:SF().meta}
async function prevCargar(k,f){const D=PREVF[k],m=$(k==='iva'?'#ivprevmsg':'#sfaprevmsg')||{};m.textContent='Leyendo el formulario…';let P;
  try{P=await pdfItems(f)}catch(e){m.textContent='No se pudo leer el PDF.';return}
  const txt=P.flat().map(i=>i.s).join(' '),dig=txt.replace(/\D/g,' ');
  if(!P.flat().length){m.textContent='El PDF no tiene texto (¿está escaneado?). Descargue el formulario desde la DIAN en PDF.';return}
  if(!new RegExp('\\b'+D.form+'\\b').test(txt)){m.textContent=`El archivo no parece un formulario ${D.form}.`;return}
  if(S.cfg.nit&&!dig.includes(String(S.cfg.nit))){m.textContent=`El formulario no es del NIT de la empresa abierta (${S.cfg.nit}).`;return}
  const v=casillaVal(P,D.cas);if(v===null){m.textContent=`No encontré la casilla ${D.cas} en el formulario. Revise que sea el ${D.form} presentado, descargado en PDF desde la DIAN.`;return}
  const anioOk=new RegExp('\\b'+(S.anio-1)+'\\b').test(txt),meta={archivo:f.name,en:new Date().toISOString().slice(0,10),anio:S.anio-1};
  if(k==='iva'){IV().sfa=r(v);IV().sfaMeta=meta}else{const o=SF();o.v=r(v);o.man=true;o.meta=meta}
  persist();render();(($(k==='iva'?'#ivprevmsg':'#sfaprevmsg'))||{}).textContent=`Casilla ${D.cas} del ${D.form}: ${fm(v)}. Va a la ${D.campo}.${anioOk?'':` Revise: no encontré el año ${S.anio-1} en el formulario.`}`}
function prevBox(k){const D=PREVF[k],M=prevMeta(k),v=k==='iva'?+IV().sfa||0:+SF().v||0,id=k==='iva'?'ivprev':'sfaprev';
  return `<div class="prevbox"><b>Saldo a favor ${k==='iva'?'de IVA':'del SIMPLE'} ${S.anio-1}</b><small>${D.nom} del año anterior, casilla ${D.cas}. Va a la ${esc(D.campo)}.</small>
    <div class="row" style="align-items:center;margin-top:6px"><span class="prevval">${M?fm(v):'Sin formulario'}</span><label class="sm" style="font-weight:700">${M?'Reemplazar':'Cargar'} ${D.form} ${S.anio-1} en PDF <input type="file" id="${id}pdf" accept=".pdf"></label>${M?`<button class="sm" data-prevdel="${k}">Quitar</button>`:''}</div>
    <small id="${id}msg">${M?`Leído de ${esc(M.archivo)} el ${esc(M.en.split('-').reverse().join('/'))}.`:''}</small></div>`}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ivprevpdf'||t.id==='sfaprevpdf'){const f=t.files&&t.files[0];if(f)prevCargar(t.id==='ivprevpdf'?'iva':'rst',f);t.value=''}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-prevdel]');if(!b)return;if(typeof ask==='function'&&!(await ask('¿Quitar el saldo a favor tomado del formulario?')))return;
  if(b.dataset.prevdel==='iva'){IV().sfa=0;delete IV().sfaMeta}else{const o=SF();o.v=0;o.man=false;delete o.meta}persist();render()});
/* 260, patrimonio (casillas 162 a 170 y 29): del estado de situación financiera al 31 de diciembre (saldos iniciales más el libro de enero a diciembre).
   Grupos del PUC: 11 efectivo; 12 inversiones; 13 cuentas por cobrar; 14 inventarios; 16 intangibles; 15 propiedades, planta y equipo;
   17 y 18 otros activos (sin 19 valorizaciones, que no son patrimonio fiscal); 2 pasivos. Activos biológicos y patrimonio en el exterior quedan en 0:
   se ajustan a mano. Son saldos contables; las diferencias fiscales (art. 261 y siguientes E.T.) se ajustan en la columna manual. */
let PAT260={k:'',v:null,at:0,n:0};
const PATMAP=[[162,['11']],[163,['12']],[164,['13']],[165,['14']],[166,['16']],[168,['15']],[169,['17','18']]];
async function pat260Calc(){const n=S.cfg.nit,a=S.anio,k=n+'|'+a;if(typeof ldComps!=='function')return;const sal={};let nc=0;
  const add=(c,v)=>{c=String(c);sal[c]=(sal[c]||0)+v};
  for(const r0 of (typeof SAL!=='undefined'&&SAL&&SAL.rows)||[])add(r0[0],+r0[2]||0);
  for(let m=1;m<=12;m++){let C=[];try{C=await ldComps(n,a,m)||[]}catch(e){}for(const o of C){if(o.anu)continue;nc++;for(const l of o.l)add(l[0],(+l[2]||0)-(+l[3]||0))}}
  const sum=pre=>Object.entries(sal).filter(([c])=>pre.some(p=>c.startsWith(p))).reduce((t,[,v])=>t+v,0),v={};
  for(const [cas,pre] of PATMAP)v[cas]=Math.max(0,sum(pre));v[29]=Math.max(0,-sum(['2']));
  PAT260={k,v,at:Date.now(),n:nc+(((typeof SAL!=='undefined'&&SAL&&SAL.rows)||[]).length)}}
{const o=window.render260;if(typeof o==='function')window.render260=function(...a){const r=o.apply(this,a);try{const k=S.cfg.nit+'|'+S.anio;
  if(PAT260.k!==k||Date.now()-PAT260.at>60000){PAT260.k=k;PAT260.at=Date.now();pat260Calc().then(()=>{try{R=calcAll();A=calc260(R);o.apply(this,a);pat260Nota()}catch(e){}})}else pat260Nota()}catch(e){}return r}}
function pat260Nota(){const t=document.querySelector('#v-f260 .pat260n')||(()=>{const sec=[...document.querySelectorAll('#v-f260 tr.sec td')].find(td=>/Patrimonio/.test(td.textContent));if(!sec)return null;sec.insertAdjacentHTML('beforeend','<small class="pat260n" style="display:block;font-weight:500"></small>');return sec.querySelector('.pat260n')})();
  if(t)t.textContent=PAT260.n?`Tomado del estado de situación financiera al 31 de diciembre de ${S.anio} (saldos iniciales y libro de enero a diciembre). Ajuste en la columna manual las diferencias fiscales, los activos biológicos y el patrimonio en el exterior.`:`Sin contabilidad en la app para ${S.anio}: cargue saldos iniciales y comprobantes, o escriba los valores en la columna manual.`}

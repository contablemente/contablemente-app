/* Contablemente App · Tarea 190: guardado seguro del periodo (documento empresas/{nit}/periodos/{año}, campo json).
   Misma protección que la ficha (js/ficha.js):
   1) Solo lo editado: se comparan las partes del periodo (claves de primer nivel de S: cfg, nómina, bancos, etc.) con lo que
      estaba guardado al cargar (PBASE). Solo esas partes se escriben encima de lo guardado: leer, fusionar y update.
      Nunca un .set() del documento completo, salvo cuando el periodo aún no existe (empresa o año nuevo).
   2) Conflicto: al cargar se guarda "at" en AT_PER. Antes de escribir se vuelve a leer; si "at" cambió, no se guarda,
      se avisa y se recarga la empresa. Después de guardar, AT_PER toma el nuevo "at".
   3) No vaciar: si una parte que tenía datos quedaría vacía, se pide confirmación una por una; si dice que no, vuelve lo guardado.
   4) Historial local "rst-hist-per-<nit>-<año>" con máximo 10 versiones. Como un periodo puede pesar más de 100 KB,
      cada versión guarda los valores ANTERIORES de las partes que cambiaron (con eso se puede volver atrás) y no el documento entero. */
let AT_PER=null,PBASE=null;const PEDIT=new Set();
const PNOM={cfg:'Datos de la empresa',dian:'Listado DIAN',bims:'Bimestres de anticipos SIMPLE',a260:'Declaración SIMPLE (260)',ss:'Planillas de seguridad social',iva:'IVA',fuente:'Fuente de ingresos',bim:'Bimestre',uvtG:'UVT',sfaRst:'Saldo a favor',act:'Actividad'};
const pjc=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const pjs=v=>JSON.stringify(v===undefined?null:v);
function pVacio(v){if(v===undefined||v===null)return true;if(typeof v==='string')return v.trim()==='';if(Array.isArray(v))return!v.length;if(typeof v==='object')return!Object.keys(v).length;return false}
/* forma en que el periodo se guarda en línea (el listado DIAN va aparte, por mes) */
const perForma=s=>s&&s.dian?Object.assign({},s,{dian:Object.assign({},s.dian,{docs:[],split:1})}):s;
/* lo guardado al cargar (lo llama load) */
function perBase(d){AT_PER=d&&d.at!=null?d.at:null;let j=null;try{j=d&&d.json?JSON.parse(d.json):null}catch(e){}PBASE=j?pjc(j):null;PEDIT.clear()}
function perEditados(S2){if(!PBASE)return Object.keys(S2||{});const k=new Set([...Object.keys(S2||{}),...Object.keys(PBASE)]);
  const L=[...k].filter(x=>pjs((S2||{})[x])!==pjs(PBASE[x]));L.forEach(x=>PEDIT.add(x));return L}
/* antes de escribir: conflicto y vaciado. Devuelve {d,pe,rj,S2} | 'conflicto' */
async function perPrevia(n,a){const d=await dget(PD(n,a));const atR=d&&d.at!=null?d.at:null;if(atR!==AT_PER)return'conflicto';
  let rj={};try{rj=d&&d.json?JSON.parse(d.json):{}}catch(e){}
  let S2=perForma(S),pe=perEditados(S2);
  for(const k of pe.filter(k=>!pVacio(rj[k])&&pVacio(S2[k]))){
    const ok=await ask(`"${PNOM[k]||k}" tenía datos guardados en este periodo y quedaría vacío. ¿Guardarlo vacío?`);
    if(!ok){S[k]=pjc(rj[k]);if(k==='dian'&&S.dian&&!S.dian.docs)S.dian.docs=[];lsSet(LS(n,a),S);pe=pe.filter(x=>x!==k);try{if(typeof render==='function')render()}catch(e){}}}
  return{d,pe,rj,S2:perForma(S)}}
function perHist(n,a,d,pe,rj){if(!d)return;const k='rst-hist-per-'+n+'-'+a;let L=[];try{L=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}
  const campos={};for(const x of pe)campos[x]=rj[x]===undefined?null:rj[x];
  L.push({guardadoAntesDe:Date.now(),at:d.at??null,campos});while(L.length>10)L.shift();
  for(;;){try{localStorage.setItem(k,JSON.stringify(L));break}catch(e){if(L.length<=1)break;L.shift()}}}
/* escribe solo lo editado, fusionado con lo guardado */
async function perGuardarLinea(n,a,P){const at=Date.now();
  if(!P.d){await db.doc(PD(n,a)).set({json:JSON.stringify(P.S2),at});AT_PER=at;PBASE=pjc(P.S2);return}
  if(!P.pe.length)return;
  perHist(n,a,P.d,P.pe,P.rj);
  const m=Object.assign({},P.rj);for(const k of P.pe){if(P.S2[k]===undefined)delete m[k];else m[k]=pjc(P.S2[k])}
  await db.doc(PD(n,a)).update({json:JSON.stringify(m),at});AT_PER=at;PBASE=pjc(m)}

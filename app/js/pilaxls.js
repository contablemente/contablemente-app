/* Contablemente App · Tarea 200: planillas PILA también en Excel (.xlsx, .xls), CSV, ODS y TXT.
   1) Si el archivo trae el mismo texto que el PDF (exportado del operador), se lee con el mismo lector de PDF (parsePILA).
   2) Si es una tabla con encabezados (una fila por cotizante), se buscan las columnas por nombre: documento, nombre, días, IBC,
      aportes de pensión, salud, ARL y caja. Los totales de la planilla son la suma de los aportes por cotizante.
   3) Periodo, fecha de pago y número de planilla se buscan en las celdas; si falta el periodo se usa el del mes en pantalla y se avisa.
   Una planilla ya cargada (mismo número) no se duplica. Los PDF siguen igual. */
const PXEXT=/\.(xlsx|xlsm|xls|csv|ods|txt)$/i;
const pxN=v=>{if(typeof v==='number')return v;const s=String(v??'').replace(/[$\s]/g,'');if(!s)return 0;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))return +s.replace(/\./g,'').replace(',','.')||0;
  if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))return +s.replace(/,/g,'')||0;return +s.replace(',','.')||0};
const pxNorm=s=>norm(s).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function pxFecha(v){if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+mm(d.getUTCMonth()+1)+'-'+String(d.getUTCDate()).padStart(2,'0')}
  const s=String(v??'');let m=s.match(/(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);if(m)return m[1]+'-'+mm(+m[2])+'-'+String(+m[3]).padStart(2,'0');
  m=s.match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);if(m)return m[3]+'-'+mm(+m[2])+'-'+String(+m[1]).padStart(2,'0');return''}
async function pxFilas(file){if(!(await needX()))throw new Error('No cargó el lector de Excel');
  const buf=await file.arrayBuffer(),wb=/\.(csv|txt)$/i.test(file.name)?XLSX.read(new TextDecoder('utf-8').decode(buf),{type:'string',raw:true}):XLSX.read(buf,{type:'array',cellDates:false});
  const H=[];for(const n of wb.SheetNames)H.push(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}));return H}
/* columnas por nombre del encabezado */
function pxCols(row){const h=row.map(pxNorm),f=(ok,no)=>h.findIndex(x=>x&&ok.test(x)&&!(no&&no.test(x)));
  const C={id:f(/^(numero (de )?(documento|identificacion)|no (de )?(documento|identificacion)|documento|identificacion|cedula|numero id)/,/tipo/),
    td:f(/^tipo (de )?(documento|identificacion|id)$/),nom:f(/nombre|apellido/,/administradora|aportante|empresa|razon/),
    dias:f(/^dias|dias cotizados|dias (de )?pension/),ibc:f(/^ibc|ingreso base/),
    pen:f(/(aporte|cotizacion|valor|total).*pension|pension.*(aporte|cotizacion|valor)/,/ibc|dias|tarifa|administradora|codigo|nit|solidaridad|subsistencia/),
    fsp:f(/solidaridad|subsistencia|fsp/,/tarifa|ibc/),
    sal:f(/(aporte|cotizacion|valor|total).*salud|salud.*(aporte|cotizacion|valor)/,/ibc|dias|tarifa|administradora|codigo|nit/),
    arl:f(/(aporte|cotizacion|valor|total).*(arl|riesgos)|(arl|riesgos).*(aporte|cotizacion|valor)/,/ibc|dias|tarifa|administradora|codigo|nit|clase/),
    ccf:f(/(aporte|cotizacion|valor|total).*(ccf|caja)|(ccf|caja).*(aporte|cotizacion|valor)/,/ibc|dias|tarifa|administradora|codigo|nit/),
    clase:f(/clase.*riesgo|^clase/),afp:f(/(administradora|codigo|afp).*pension|^afp/,/aporte|valor|ibc|dias|tarifa|nit/),eps:f(/(administradora|codigo|eps).*salud|^eps/,/aporte|valor|ibc|dias|tarifa|nit/),
    ccfa:f(/(administradora|codigo).*(ccf|caja)/,/aporte|valor|nit/),arla:f(/(administradora|codigo).*(arl|riesgos)/,/aporte|valor|nit|clase/)};
  const n=['pen','sal','arl','ccf'].filter(k=>C[k]>=0).length;return C.id>=0&&n>=1?C:null}
/* Formato "Planilla Resumen" en Excel (operador tipo Aportes en Línea): datos generales, "LIQUIDACIÓN DETALLADA DE APORTES"
   (una fila por empleado con secciones PENSIÓN, SALUD, CCF y RIESGOS) y "RESUMEN DE PAGO" (totales por subsistema con NIT). */
function pxResumen(hojas){const celdas=hojas.flat().map(r=>r.map(v=>String(v??'').trim()));
  if(!celdas.some(r=>r.some(v=>/LIQUIDACI[OÓ]N DETALLADA DE APORTES|RESUMEN DE PAGO/i.test(v))))return null;
  const o={det:[],pen:0,sal:0,arl:0,ccf:0,penInt:0,mora:0,fmt:'R-x'},NIT={};
  /* datos generales: fila con periodo pensión, periodo salud, pin, tipo, fecha límite, fecha pago, banco, días mora, valor */
  for(const r of celdas){const v=r.filter(Boolean);if(v.length>=6&&/^\d{4}-\d{2}$/.test(v[0])&&/^\d{4}-\d{2}$/.test(v[1])){
      o.per=v[0];const pin=v.find((x,i)=>i>1&&/^\d{6,}$/.test(x));if(pin)o.planilla=pin;const t=v.find((x,i)=>i>1&&/^[A-Z]$/.test(x));if(t)o.tipo=t;
      const F=v.filter(x=>/^\d{4}\/\d{2}\/\d{2}$/.test(x)).map(x=>x.replace(/\//g,'-'));o.pago=F[1]||F[0]||'';
      const k=v.indexOf(F.length?v.find(x=>/^\d{4}\/\d{2}\/\d{2}$/.test(x)):'');const nums=v.slice(k+1).filter(x=>/^\d+$/.test(x));
      if(nums.length>=2){o.mora=+nums[0]||0;o.total=+nums[nums.length-1]||0}else if(nums.length)o.total=+nums[0];break}}
  const ap=celdas.flat().find(x=>/^(NI|NIT)\s+\d{6,}$/.test(x));if(ap)o.aportante=ap.replace(/\D/g,'');
  /* resumen de pago */
  let sec='';for(const r of celdas){const v=r.filter(Boolean);if(!v.length)continue;const m=v[0].match(/^(AFP|EPS|ARP|ARL|CCF)\s*\(ADMINISTRADORAS/i);
    if(m){sec=m[1].toUpperCase();const n=v.slice(1).map(x=>+String(x).replace(/[^\d.-]/g,'')||0);const liq=n[1]||0,int=n[2]||0;
      if(sec==='AFP'){o.pen=liq;o.penInt=int;o.afil=n[0]||0}else if(sec==='EPS')o.sal=liq;else if(sec==='CCF')o.ccf=liq;else o.arl=liq;continue}
    if(/^TOTAL$/i.test(v[0])){sec='';continue}
    if(sec&&v.length>=3&&/^\d{6,}$/.test(v[2]))NIT[v[1]]=v[2]}
  /* detalle por empleado, por posición de columnas */
  for(const R of hojas){const C=R.map(r=>r.map(v=>String(v??'').trim()));
    const hi=C.findIndex(r=>r.some(v=>/^No\.?$/i.test(v))&&r.some(v=>/^Identificaci[oó]n$/i.test(v)));if(hi<1)continue;
    const H=C[hi],G=C[hi-1],ini=k=>G.findIndex(v=>new RegExp('^'+k,'i').test(v)),orden=[['afp',ini('PENSI')],['eps',ini('SALUD')],['ccf',ini('CCF')],['arl',ini('RIESGO')]].filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);
    const S2={};orden.forEach(([k,c],i)=>{const fin=i+1<orden.length?orden[i+1][1]:H.length,col=re=>{for(let j=c;j<fin;j++)if(re.test(H[j]))return j;return -1};
      S2[k]={cod:col(/^C[oó]digo$/i),dias:col(/^D[ií]as$/i),ibc:col(/^IBC$/i),ap:col(/^Aporte$/i)}});
    const cId=H.findIndex(v=>/^Identificaci[oó]n$/i.test(v)),cNom=H.findIndex(v=>/^Nombre$/i.test(v)),cNov=G.findIndex(v=>/^NOVEDADES$/i.test(v)),cFinNov=orden.length?orden[0][1]:H.length;
    const seen=new Set();
    for(let i=hi+1;i<C.length;i++){const r=C[i];if(!/^\d{1,4}$/.test(r[0]))continue;
      let td='CC',id='';for(let j=cId;j<(cNom>0?cNom:cId+4);j++){const x=r[j];if(!x)continue;if(/^[A-Z]{2}$/.test(x))td=x;else if(/^\d{4,15}$/.test(x)){id=x;break}}
      id=idN(id);if(!id||seen.has(id))continue;seen.add(id);
      const g=(k,f)=>S2[k]&&S2[k][f]>=0?r[S2[k][f]]:'',num=x=>+String(x||'').replace(/[^\d.-]/g,'')||0;
      const ibc=num(g('afp','ibc'))||num(g('eps','ibc'))||num(g('arl','ibc')),ia=num(g('arl','ibc')),ap2=num(g('arl','ap'));
      let nov=false;if(cNov>=0)for(let j=cNov;j<cFinNov;j++)if(/^X$/i.test(r[j]))nov=true;
      const d={td,id,nom:(r[cNom]||'').replace(/\s+/g,' ').trim(),nov,afp:g('afp','cod'),eps:g('eps','cod'),ccf:g('ccf','cod'),arlc:g('arl','cod'),
        dias:num(g('afp','dias'))||num(g('eps','dias'))||num(g('arl','dias')),ibc,clase:ia&&ap2?pilaClase(ap2/ia):0};
      d.afpNit=NIT[d.afp]||'';d.epsNit=NIT[d.eps]||'';d.arlNit=NIT[d.arlc]||'';d.ccfNit=NIT[d.ccf]||'';o.det.push(d)}}
  if(!o.per&&!o.pen&&!o.det.length)return null;if(!o.total)o.total=o.pen+o.sal+o.arl+o.ccf+o.penInt;return o}
function pxTabla(hojas,nomArch){const txt=[],o={det:[],pen:0,sal:0,arl:0,ccf:0,penInt:0,mora:0,fmt:'X'};
  try{const z=pxResumen(hojas);if(z)return z}catch(e){console.log('pxResumen',e)}
  for(const R of hojas)for(const r of R){const s=r.map(v=>String(v??'').trim()).filter(Boolean);if(s.length)txt.push(s.join(' '))}
  /* 1) mismo texto que el PDF */
  try{const p=parsePILA(txt);if(p&&(p.per||p.pen))return Object.assign(p,{fmt:(p.fmt||'')+'-x'})}catch(e){}
  /* 2) tabla con encabezados */
  let hallada=false;
  for(const R of hojas){let C=null,i0=-1;for(let i=0;i<Math.min(R.length,40);i++){C=pxCols(R[i]);if(C){i0=i;break}}if(!C)continue;hallada=true;
    const g=(r,k)=>C[k]>=0?r[C[k]]:'',seen=new Set(o.det.map(d=>d.id));
    for(let i=i0+1;i<R.length;i++){const r=R[i],id=idN(String(g(r,'id')).replace(/\D/g,''));if(!id||id.length<4)continue;
      const pen=pxN(g(r,'pen'))+pxN(g(r,'fsp')),sal=pxN(g(r,'sal')),arl=pxN(g(r,'arl')),ccf=pxN(g(r,'ccf'));
      o.pen+=pen;o.sal+=sal;o.arl+=arl;o.ccf+=ccf;
      if(!seen.has(id)){seen.add(id);o.det.push({td:String(g(r,'td')||'CC').trim().toUpperCase().slice(0,2)||'CC',id,nom:String(g(r,'nom')||'').replace(/\s+/g,' ').trim().toUpperCase(),
        nov:false,dias:+pxN(g(r,'dias'))||0,ibc:pxN(g(r,'ibc')),afp:String(g(r,'afp')||''),eps:String(g(r,'eps')||''),ccf:String(g(r,'ccfa')||''),arlc:String(g(r,'arla')||''),clase:+pxN(g(r,'clase'))||0,afpNit:'',epsNit:'',arlNit:'',ccfNit:''})}}}
  if(!hallada)return null;
  for(const k of ['pen','sal','arl','ccf'])o[k]=Math.round(o[k]);o.total=o.pen+o.sal+o.arl+o.ccf;o.afil=o.det.length;
  /* datos de la planilla en las celdas */
  const T=txt.join('\n');let m=T.match(/periodo[^\n\d]{0,40}(\d{4})[-\/ ](\d{1,2})\b/i)||T.match(/periodo[^\n\d]{0,40}(\d{1,2})[-\/](\d{4})\b/i);
  if(m)o.per=m[1].length===4?m[1]+'-'+mm(+m[2]):m[2]+'-'+mm(+m[1]);
  m=T.match(/fecha (de )?pago[^\n\d]{0,20}([\d\-\/]{8,10})/i);if(m)o.pago=pxFecha(m[2]);
  if(!o.pago)for(const R of hojas)for(const r of R)r.forEach((v,j)=>{if(!o.pago&&/fecha (de )?pago/i.test(String(v))){const w=r[j+1];const x=pxFecha(w);if(x)o.pago=x}});
  m=T.match(/(?:numero (?:de )?)?planilla[^\n\d]{0,15}(\d{7,})/i);if(m)o.planilla=m[1];
  m=T.match(/\bNIT[^\n\d]{0,5}(\d{6,})/i);if(m)o.aportante=m[1];
  m=T.match(/tipo (?:de )?planilla[^\n A-Z]{0,5}([A-Z])\b/);if(m)o.tipo=m[1];
  return o}
let PXOK=[];
async function pxLeer(files){PXOK=[];const out=[],per0=S.anio+'-'+mm(MESV);
  for(const f of files){try{const o=pxTabla(await pxFilas(f),f.name);
      if(!o||(!o.per&&!o.pen&&!(o.det&&o.det.length))){out.push(f.name+': no encontré columnas de una planilla PILA (documento y aportes de pensión, salud, ARL o caja). Envíe el archivo para ajustar el lector o agregue la fila a mano.');continue}
      let aviso='';if(!o.per){o.per=per0;aviso=` No traía el periodo: se tomó ${per0}; corríjalo en la tabla si no es.`}
      if(!o.planilla)o.planilla='X-'+(o.aportante||S.cfg.nit)+'-'+o.per+'-'+(o.tipo||'')+'-'+o.total;
      if(ssRows().some(x=>x.planilla===o.planilla)){const ya=ssRows().find(x=>x.planilla===o.planilla);
        const vac=!(+ya.pen||+ya.sal||+ya.arl||+ya.ccf)&&(o.pen||o.sal||o.arl||o.ccf),sinDet=o.det&&o.det.length&&!(ya.det&&ya.det.length);
        if(vac)for(const k of ['pen','sal','arl','ccf','penInt','total','mora','pago','tipo','afil'])if(o[k]!==undefined&&o[k]!=='')ya[k]=o[k];if(sinDet)ya.det=o.det;
        out.push(f.name+(vac||sinDet?`: planilla ya estaba cargada; se completaron ${[vac?'los valores':'',sinDet?'el detalle por empleado':''].filter(Boolean).join(' y ')} (no se duplicó).`:': esa planilla ya estaba cargada.'));PXOK.push(o.planilla);continue}
      if(o.aportante&&o.aportante!==S.cfg.nit)out.push(f.name+': el aportante ('+o.aportante+') no es el NIT de la empresa; revise.');
      ssRows().push(Object.assign({archivo:f.name,pct:75},o));PXOK.push(o.planilla);
      out.push(f.name+`: periodo ${o.per}, pagada ${o.pago||'(sin fecha: escríbala en la tabla)'}`+(o.det&&o.det.length?`, ${o.det.length} cotizante${o.det.length===1?'':'s'}`:'')+'.'+aviso)}
    catch(e){out.push(f.name+': no se pudo leer'+(e&&e.message?' ('+e.message+')':'')+'.')}}
  return out}
setTimeout(()=>{const o=window.readPILA;if(typeof o!=='function')return;
  window.readPILA=async function(files){const X=[...files].filter(f=>PXEXT.test(f.name)),P=[...files].filter(f=>!PXEXT.test(f.name));
    if(!X.length)return o.call(this,files);const m=$('#ssmsg');if(m)m.textContent='Leyendo planillas…';const out=await pxLeer(X);
    if(P.length){await o.call(this,P);const t=m?m.textContent:'';if(m)m.textContent=out.join(' ')+' '+t;return}
    ssRows().sort((a,b)=>String(a.pago||'').localeCompare(String(b.pago||'')));if(m)m.textContent=out.join(' ');persist();render();pxVerificar()}},0);
/* si la empresa se recargó antes de guardar (otra sesión guardó cambios), las planillas leídas se pierden: se avisa */
function pxVerificar(){const L=[...PXOK],n=S.cfg.nit;if(!L.length)return;setTimeout(()=>{if(S.cfg.nit!==n)return;const ya=new Set(ssRows().map(x=>x.planilla)),f=L.filter(x=>!ya.has(x));
  if(f.length){const t=`${f.length} planilla${f.length===1?'':'s'} no ${f.length===1?'quedó guardada':'quedaron guardadas'}: la empresa se recargó porque otra sesión guardó cambios. Cierre las otras pestañas de esta empresa y vuelva a cargar los archivos.`;const m=$('#ssmsg');if(m)m.textContent=t;st(t)}},8000)}

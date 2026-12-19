/* Contablemente App · Régimen SIMPLE: listado DIAN, motores del 2593 y el 260, filas de los formularios y vistas. */
/* ---------- SIMPLE: lectores de 2593 y PILA, IVA, seguridad social y UVT ---------- */
function parsePILA(lines){const t=lines.join('\n'),o={};const num=s=>+String(s||'0').replace(/[$\s.,]/g,'')||0;const dmy=s=>{const p=s.split('/');return p[2]+'-'+p[1]+'-'+p[0]};
  let m=t.match(/(\d{4}-\d{2})\s+(\d{4}-\d{2})\s+(\d{6,})\s+(\d{6,})\s+([A-Z])\s+(\d{4}\/\d{2}\/\d{2})\s+(\d{4}\/\d{2}\/\d{2})\s+(.+?)\s+(\d+)\s+\$\s?([\d.,]+)/);
  if(m){o.per=m[1];o.planilla=m[4];o.tipo=m[5];o.pago=m[7].replace(/\//g,'-');o.mora=+m[9];o.total=num(m[10]);
    const sec=k=>{const r=t.match(new RegExp(k+'\\s*\\(ADMINISTRADORAS:\\s*\\d+\\)\\s+(\\d+)\\s+\\$\\s?([\\d.,]+)\\s+\\$\\s?([\\d.,]+)'));return r?{af:+r[1],liq:num(r[2]),int:num(r[3])}:null};
    const afp=sec('AFP'),eps=sec('EPS'),arl=sec('ARL'),ccf=sec('CCF');
    if(afp){o.pen=afp.liq;o.penInt=afp.int;o.afil=afp.af}o.sal=eps?eps.liq:0;o.arl=arl?arl.liq:0;o.ccf=ccf?ccf.liq:0;
    const ap=t.match(/\b(NIT|CC|CE)\s+(\d{6,})/);if(ap)o.aportante=ap[2];o.fmt='A';return o}
  m=t.match(/(\d{4}-\d{2})\s+(\d{4}-\d{2})\s+([A-Z])\s+\$\s?[\d.,]+\s+\$\s?([\d.,]+)/);
  if(m&&/PLANILLA INTEGRADA/i.test(t)){o.per=m[2];o.tipo=m[3];o.total=num(m[4]);
    const f=t.match(/(\d{7,})\s+(\d{2}\/\d{2}\/\d{4})/)||t.match(/()(\d{2}\/\d{2}\/\d{4})/);if(f){o.planilla=f[1]||'';o.pago=dmy(f[2])}else{const g=t.match(/(\d{4})\/(\d{2})\/(\d{2})/);if(g)o.pago=g[1]+'-'+g[2]+'-'+g[3]}
    if(!o.planilla){const q=t.match(/PARAFISCALES Y\s+(\d{7,})/);if(q)o.planilla=q[1]}
    const st=k=>{const r=t.match(new RegExp('\\b'+k+'\\s+(\\d+)\\s+([\\d.,]+)\\s+([\\d.,]+)'));return r?{af:+r[1],liq:num(r[2]),tot:num(r[3])}:null};
    const p=st('Pensi[oó]n'),s=st('Salud'),a=st('Riesgos Laborales'),c=st('CCF');
    if(p){o.pen=p.liq;o.penInt=Math.max(0,p.tot-p.liq)}const ce=t.match(/EMPLEADOS UPC[\s\S]{0,400}?\s(\d{1,4})\s+(\d{1,4})\s*\n/);o.sal=s?s.liq:0;o.arl=a?a.liq:0;o.ccf=c?c.liq:0;
    const ap=t.match(/\b(NI|CC|CE)\s+(\d{6,})/);if(ap)o.aportante=ap[2];o.mora=0;o.fmt='B';return o}
  return o}

function IV(){return S.iva||(S.iva={q:{},ret:{},inc:{},sfa:0})}
function ivB(b){const I=IV(),q=I.q,man=I.ret[b]!==undefined&&I.ret[b]!==null&&I.ret[b]!=='',cod=typeof rcRetBim==='function'?rcRetBim(b):{n:0,s:0};return{ret:man&&(q.ret==='si'||cod.n)?r(+I.ret[b]||0):cod.n?r(cod.s):q.ret!=='no'?r(bimDian(b).reti||0):0,inc:q.inc==='si'?r(+I.inc[b]||0):0,sfa:r(+I.sfa||0)}}
function renderUVT(){const a=ANIO_ACT,o=UVTS[a],u=o.v,g=S.cfg.grupo;
  $('#uvthead').innerHTML=`<div class="kpis" style="max-width:760px;width:100%"><div class="kpi"><span>UVT año en curso (${a})</span><b>${fm(u)}</b></div><div class="kpi"><span>Fuente</span><span style="font-size:14px;font-weight:700">${esc(o.src)}</span></div></div>`+
   (S.cfg.uvt!==u?`<p class="note dif" style="padding:6px;width:100%">La empresa abierta (año ${S.anio}) calcula con UVT ${fm(S.cfg.uvt)}, distinta a la del año en curso. Revise Configuración.</p>`:'');
  $('#uvthist').innerHTML=`<tr><th>Año</th><th class="n">UVT</th><th class="n">Variación</th><th>Norma</th></tr>`+Object.keys(UVTS).map((y,i,arr)=>{const v=UVTS[y].v,pv=i?UVTS[arr[i-1]].v:null;return `<tr${+y===a?' style="font-weight:800"':''}><td>${y}${+y===a?' (en curso)':''}</td><td class="n">${fm(v)}</td><td class="n">${pv?((v/pv-1)*100).toFixed(2).replace('.',',')+' %':''}</td><td>${esc(UVTS[y].src)}</td></tr>`}).join('')+`<tr><td>${a+1}</td><td class="n">Pendiente</td><td></td><td>La DIAN la fija por resolución antes del 1 de enero de ${a+1}</td></tr>`;
  const G=S.uvtG&&GR[S.uvtG]?S.uvtG:g,T=GR[G].t,mxT=Math.max(...T);
  $('#uvtg').innerHTML=Object.keys(GR).map(k=>`<option value="${k}"${k===G?' selected':''}>${esc(GR[k].n)}${k===g?' · grupo de la empresa':''}</option>`).join('');
  const ingA=A?A.c[43]:0,ingB=R?R.borr[S.bim][39]:0,pos=(v,R0)=>{const x=v/u;for(let i=0;i<4;i++)if(x<R0[i])return i;return 3};
  const pa=G===g&&ingA>0?pos(ingA,RA):-1,pb=G===g&&ingB>0?pos(ingB,RB):-1;
  $('#uvtpos').innerHTML=G===g&&(ingA||ingB)?`Empresa abierta: ingresos del año ${fm(ingA)} (rango ${pa+1} anual) · bimestre ${S.bim}: ${fm(ingB)} (rango ${pb+1} bimestral). Los rangos de la empresa se resaltan.`:(G!==g?`Está consultando un grupo distinto al de la empresa (${esc(GR[g].n)}).`:'');
  const tab=(R0,here)=>`<tr><th>Rango</th><th class="n">UVT</th><th class="n">Pesos ${a}</th><th class="n">Tarifa</th></tr>`+[0,1,2,3].map(i=>{const d=i?R0[i-1]:0,h=R0[i];
     return `<tr${i===here?' class="here"':''}><td>${i+1}${i===here?' <span class="chip">empresa</span>':''}</td><td class="n">${NF.format(d)} a ${NF.format(h)}</td><td class="n">${fm(d*u)}<br>a ${fm(h*u)}</td><td class="n tar">${fp(T[i])}<i class="meter" style="width:${(T[i]/mxT*100).toFixed(0)}%;margin-left:auto"></i></td></tr>`}).join('');
  $('#uvtanual').innerHTML=tab(RA,pa);$('#uvtbim').innerHTML=tab(RB,pb);
  $('#uvtall').innerHTML=`<tr><th>Grupo</th><th class="n">Rango 1</th><th class="n">Rango 2</th><th class="n">Rango 3</th><th class="n">Rango 4</th></tr>`+Object.keys(GR).map(k=>`<tr${k===G?' style="font-weight:800"':''}><td>${esc(GR[k].n)}</td>${GR[k].t.map(t=>`<td class="n">${fp(t)}</td>`).join('')}</tr>`).join('')+`<tr><td colspan="5" class="legend">Rangos anuales: 0 a 6.000, 6.000 a 15.000, 15.000 a 30.000 y 30.000 a 100.000 UVT. Bimestrales: 0 a 1.000, 1.000 a 2.500, 2.500 a 5.000 y 5.000 a 16.666 UVT.</td></tr>`;
  $('#uvttopes').innerHTML=`<tr><th>Concepto</th><th class="n">UVT</th><th class="n">Pesos ${a}</th><th>Norma</th></tr>`+[['Ingresos brutos máximos del año anterior para pertenecer al SIMPLE',100000,'Art. 905 E.T.'],['Rango 1 anual (tarifa más baja)',6000,'Art. 908 E.T.'],['Rango 1 bimestral',1000,'Par. 4 art. 908 E.T.']].map(x=>`<tr><td>${x[0]}</td><td class="n">${NF.format(x[1])}</td><td class="n">${fm(x[1]*u)}</td><td>${x[2]}</td></tr>`).join('')}
function renderIVA(){const I=IV(),q0=I.q,q=Object.assign({},q0,{ret:q0.ret==='si'||(typeof rcRetAny==='function'&&rcRetAny())?'si':q0.ret}),yn=(id,v,txt)=>`<label>${txt}<select id="${id}"><option value=""${!v?' selected':''}>Sin responder</option><option value="si"${v==='si'?' selected':''}>Sí</option><option value="no"${v==='no'?' selected':''}>No</option></select></label>`;
  $('#ivq').innerHTML=`<div class="form">${yn('ivqret',q.ret,'¿Le practicaron retenciones de IVA en el año?')}${yn('ivqinc',q.inc,'¿Tiene ingresos gravados con impuesto al consumo (expendio de comidas y bebidas)?')}${typeof prevBox==='function'?prevBox('iva'):''}</div>`+
    ((!q.ret||!q.inc)?`<p class="note dif" style="padding:6px">Responda las dos preguntas para completar las casillas 70 y 58 del 2593.</p>`:'')+(q.inc==='si'&&S.cfg.grupo!=='g3'?`<p class="note dif" style="padding:6px">El impuesto al consumo en el SIMPLE aplica a expendio de comidas y bebidas (grupo 3). Verifique la actividad.</p>`:'');
  let h=`<tr><th>Bimestre</th><th class="n">IVA generado (66)</th><th class="n">IVA descontable (67)</th>${q.ret==='si'?'<th class="n">Sugerido DIAN</th><th class="n">Retenciones IVA (70)</th>':''}<th class="n">Saldo (71)</th><th class="n">A pagar (74)</th><th class="n">Excedente (75)</th></tr>`,T=[0,0,0,0,0];
  for(let b=1;b<=6;b++){const c=R.borr[b],D=bimDian(b);T[0]+=c[66];T[1]+=c[67];T[2]+=c[70];T[3]+=c[74];
    h+=`<tr><td>Bimestre ${b} (${MES[2*b-1]}–${MES[2*b]})</td><td class="n">${fm(c[66])}</td><td class="n">${fm(c[67])}</td>${q.ret==='si'?`<td class="n">${fm(D.reti)}</td><td><input class="v" data-iv="ret" data-b="${b}" value="${I.ret[b]!==undefined?NF.format(I.ret[b]):''}" placeholder="${(()=>{const c=typeof rcRetBim==='function'?rcRetBim(b):{n:0};return c.n?NF.format(c.s)+' (codificación)':'$0'})()}"></td>`:''}<td class="n">${fm(c[71])}</td><td class="n">${fm(c[74])}</td><td class="n">${fm(c[75])}</td></tr>`}
  h+=`<tr class="tot"><td>Total año</td><td class="n">${fm(T[0])}</td><td class="n">${fm(T[1])}</td>${q.ret==='si'?`<td></td><td class="n">${fm(T[2])}</td>`:''}<td></td><td class="n">${fm(T[3])}</td><td></td></tr>`;
  if(q.ret==='si')h+=`<tr><td colspan="8"><button class="sm" id="ivsug">Usar Rete IVA sugerida de Informe DIAN en los bimestres vacíos</button></td></tr>`;
  $('#ivatab').innerHTML=h;
  if(q.inc!=='si'){$('#inctab').innerHTML=`<tr><td class="note">${q.inc==='no'?'Sin ingresos gravados con impuesto al consumo: casillas 58 a 65 en cero.':'Responda la pregunta sobre impuesto al consumo.'}</td></tr>`;return}
  let g=`<tr><th>Bimestre</th><th class="n">INC facturado (DIAN)</th><th class="n">Base sugerida DIAN</th><th class="n">Ingresos gravados INC (58)</th><th class="n">Impuesto 8% (59)</th><th class="n">A pagar (64)</th></tr>`,t58=0,t59=0;
  for(let b=1;b<=6;b++){const c=R.borr[b],D=bimDian(b);t58+=c[58];t59+=c[59];
    g+=`<tr><td>Bimestre ${b}</td><td class="n">${fm(D.incF)}</td><td class="n">${fm(D.incB)}</td><td><input class="v" data-iv="inc" data-b="${b}" value="${I.inc[b]!==undefined?NF.format(I.inc[b]):''}" placeholder="$0"></td><td class="n">${fm(c[59])}</td><td class="n">${fm(c[64])}</td></tr>`}
  g+=`<tr class="tot"><td>Total año</td><td></td><td></td><td class="n">${fm(t58)}</td><td class="n">${fm(t59)}</td><td></td></tr><tr><td colspan="6"><button class="sm" id="incsug">Usar base sugerida de Informe DIAN en los bimestres vacíos</button></td></tr>`;
  $('#inctab').innerHTML=g}
function parse2593(P){const p1=P[0]||[],p2=P[1]||[],o={c:{},acts:[]};
  const isN=s=>/^-?[\d][\d,.]*$/.test(s.trim()),N=s=>+String(s).replace(/,/g,'')||0,lab=(it,re)=>it.find(i=>re.test(i.s));
  const fn=p1.find(i=>/^2593\d{8,}$/.test(i.s.replace(/\s/g,'')));if(fn)o.numero=fn.s.replace(/\s/g,'');
  const La=lab(p1,/^1\.\s*Año/),Lp=lab(p1,/^3\.\s*Per[ií]odo/);
  if(La){const row=p1.filter(i=>Math.abs(i.y-La.y)<=3&&/^\d+$/.test(i.s.replace(/\s/g,''))).sort((a,b)=>a.x-b.x);
    o.anio=+row.filter(i=>!Lp||i.x<Lp.x).map(i=>i.s.replace(/\s/g,'')).join('').slice(0,4);
    if(Lp){const pr=row.filter(i=>i.x>Lp.x).map(i=>i.s.replace(/\s/g,'')).join('');if(pr)o.periodo=+pr}}
  const L5=lab(p1,/^5\.\s*No/),L6=lab(p1,/^6\.\s*DV/);
  if(L5&&L6){o.nit=p1.filter(i=>i.y<L5.y-2&&i.y>L5.y-24&&i.x>=L5.x-60&&i.x<L6.x&&/^[\d ]+$/.test(i.s)).sort((a,b)=>a.x-b.x).map(i=>i.s.replace(/\s/g,'')).join('')}
  const Lg=lab(p1,/^Grupo 1$/);
  if(Lg){const below=p1.filter(i=>i.y<Lg.y-3&&i.y>Lg.y-30&&isN(i.s));const ys=[...new Set(below.map(i=>i.y))].sort((a,b)=>b-a);
    const rows=[];for(const y of ys){if(rows.length&&Math.abs(rows[rows.length-1][0]-y)<=2)continue;rows.push([y,below.filter(i=>Math.abs(i.y-y)<=2).sort((a,b)=>a.x-b.x)])}
    if(rows[0]&&rows[0][1].length===5)rows[0][1].forEach((it,j)=>o.c[26+2*j]=N(it.s));
    if(rows[1]&&rows[1][1].length===5)rows[1][1].forEach((it,j)=>o.c[27+2*j]=N(it.s))}
  const L36=lab(p1,/^36\.\s*Tarifa/),L37=lab(p1,/^37\./),L38=lab(p1,/^38\./);
  if(L36&&L37&&L38){const row=p1.filter(i=>Math.abs(i.y-L36.y)<=4&&isN(i.s));
    const t=row.find(i=>i.x<L37.x);if(t)o.c[36]=parseFloat(t.s.replace(',','.'));
    const g37=row.find(i=>i.x>L37.x&&i.x<L38.x);if(g37)o.c[37]=N(g37.s);const g38=row.find(i=>i.x>L38.x);if(g38)o.c[38]=N(g38.s)}
  const yTop=Lg?Lg.y-30:9999,col=p1.filter(i=>isN(i.s)&&i.x+i.w>=575&&i.y<yTop&&i.y>35).sort((a,b)=>b.y-a.y);
  const anchors={};for(const i of p1)if(/^\d{2}$/.test(i.s)&&i.x>430&&i.x<460){const v=col.find(c=>Math.abs(c.y-i.y)<=2);if(v)anchors[+i.s]=N(v.s)}
  if(col.length===41){col.forEach((it,j)=>o.c[39+j]=N(it.s));o.ok1=Object.entries(anchors).every(([k,v])=>o.c[k]===v)}
  else{Object.assign(o.c,anchors);o.ok1=false}
  // page 2
  if(p2.length){const L82=lab(p2,/^82\./),acts=p2.filter(i=>/^Actividad \d+/.test(i.s));
    const yA=acts.length?[Math.min(...acts.map(a=>a.y))-4,Math.max(...acts.map(a=>a.y))+4]:[0,0];
    const col2=p2.filter(i=>isN(i.s)&&i.x+i.w>=575&&i.y<(L82?L82.y-15:9999)&&i.y>60).sort((a,b)=>b.y-a.y);
    const pre=col2.filter(i=>i.y>yA[1]),post=col2.filter(i=>i.y<yA[0]);
    pre.slice(0,7).forEach((it,j)=>o.c[84+j]=N(it.s));post.slice(0,12).forEach((it,j)=>o.c[95+j]=N(it.s));o.ok2=pre.length===7&&post.length>=12;
    for(const a of acts){const row=p2.filter(i=>Math.abs(i.y-a.y)<=3&&i!==a);const ci=row.find(i=>/^\d{4}$/.test(i.s)&&i.x>150&&i.x<280);if(!ci)continue;
      const nums=row.filter(i=>isN(i.s)&&i!==ci).sort((p,q)=>p.x-q.x);const imp=nums.find(i=>i.x+i.w>=575),rest=nums.filter(i=>i!==imp);
      o.acts.push({ciiu:ci.s,ing:rest[0]?N(rest[0].s):0,tar:rest[1]?parseFloat(rest[1].s.replace(',','.')):0,imp:imp?N(imp.s):0})}}
  return o}

async function read2593(files){const m=$('#p2593msg'),out=[];m.textContent='Leyendo formularios…';
  try{if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}}catch(e){m.textContent='No cargó el lector de PDF.';return}
  for(const f of files){try{const d=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,P=[];
    for(let p=1;p<=Math.min(d.numPages,2);p++)P.push((await (await d.getPage(p)).getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str.trim(),x:Math.round(i.transform[4]),y:Math.round(i.transform[5]),w:Math.round(i.width)})));
    const o=parse2593(P);
    if(!o.anio||!o.periodo){out.push(f.name+': no tiene texto legible (¿escaneado?) o no es un 2593.');continue}
    if(o.nit&&o.nit!==S.cfg.nit){out.push(f.name+': es del NIT '+o.nit+', no de la empresa abierta ('+S.cfg.nit+'). No se cargó.');continue}
    if(o.anio!==S.anio){out.push(f.name+': es del año '+o.anio+'; la empresa está abierta en '+S.anio+'. No se cargó.');continue}
    const b=o.periodo;if(b<1||b>6){out.push(f.name+': período '+b+' no válido.');continue}
    const pres={};for(const k in o.c)pres['c'+k]=o.c[k];const miss=[];
    o.acts.forEach(a=>{const i=S.cfg.acts.findIndex(x=>x.ciiu===a.ciiu);if(i<0){miss.push(a.ciiu);return}pres['a'+i+'_92']=a.ing;pres['a'+i+'_94']=a.imp});
    const prev=has(S.bims[b].pres);S.bims[b].pres=pres;S.bims[b].presMeta={archivo:f.name,numero:o.numero||'',ok:!!(o.ok1&&o.ok2),en:new Date().toISOString().slice(0,10)};
    out.push(`${f.name}: bimestre ${b} cargado${prev?' (reemplazó lo anterior)':''}${o.ok1&&o.ok2?'':', revise: la lectura no fue completa'}${miss.length?', actividad ICA '+miss.join(', ')+' no está en Configuración':''}.`)}
  catch(e){out.push(f.name+': no se pudo leer.')}}
  m.textContent=out.join(' ');persist();render()}
function renderPresList(){let h=`<tr><th>Bimestre</th><th>Archivo</th><th>Número de formulario</th><th>Lectura</th><th class="n">Total a pagar (490)</th><th></th></tr>`,n=0;
  for(let b=1;b<=6;b++){const B=S.bims[b],M=B.presMeta;if(!has(B.pres))continue;n++;
    h+=`<tr><td>Bimestre ${b} · ${MES[2*b-1]}–${MES[2*b]}</td><td>${esc(M?M.archivo:'Digitado a mano')}</td><td>${esc(M&&M.numero||'')}</td><td class="${M&&!M.ok?'dif':''}">${M?(M.ok?'Completa':'Revisar casillas'):'Manual'}</td><td class="n">${fm(R.pres[b]?R.pres[b].tot:0)}</td><td><button class="sm" data-unpres="${b}">Quitar</button></td></tr>`}
  if(!n)h+=`<tr><td colspan="6" class="note">Aún no hay formularios presentados cargados para ${S.anio}.</td></tr>`;
  $('#presList').innerHTML=h}
const isPN=()=>S.cfg.tipo==='PN';
function ssRows(){return S.ss||(S.ss=[])}
function ssCalc(r){const pn=isPN(),cl=pn&&S.cfg.pnEmp!=='si'?'propia':(r.clase||(r.tipo==='E'?'emp':'propia'));
  const c45=cl==='emp'?Math.round((+r.pen||0)*(r.pct??75)/100):0,c40=pn&&cl==='propia'?(+r.pen||0)+(+r.sal||0):0;
  const m=(r.pago||'').match(/^(\d{4})-(\d{2})/),b=m&&+m[1]===S.anio?Math.ceil(+m[2]/2):0;return{cl,c40,c45,b}}
function ssBim(b){let c40=0,c45=0,n=0;for(const r of ssRows()){const x=ssCalc(r);if(x.b===b){c40+=x.c40;c45+=x.c45;n++}}return{ss40:r(c40),ss45:r(c45),n}}
async function readPILA(files){const m=$('#ssmsg');m.textContent='Leyendo planillas…';const out=[];
  try{if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}}catch(e){m.textContent='No cargó el lector de PDF.';return}
  for(const f of files){try{const d=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;let L=[];
    for(let p=1;p<=Math.min(d.numPages,6);p++){const it=(await (await d.getPage(p)).getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5]}));L=L.concat(linesOf(it))}
    const o=parsePILA(L);if(!o.per&&!o.pen){out.push(f.name+': no parece una planilla PILA (¿comprobante de pago?). Agregue la fila a mano.');continue}
    if(o.planilla&&ssRows().some(x=>x.planilla===o.planilla)){const ya=ssRows().find(x=>x.planilla===o.planilla);if(o.det&&o.det.length&&!(ya.det&&ya.det.length)){ya.det=o.det;out.push(f.name+': planilla '+o.planilla+' ya estaba cargada; se completó el detalle por empleado (no se duplicó).')}else out.push(f.name+': planilla '+o.planilla+' ya estaba cargada.');continue}
    if(o.aportante&&o.aportante!==S.cfg.nit)out.push(f.name+': el aportante ('+o.aportante+') no es el NIT de la empresa; revise.');
    ssRows().push(Object.assign({archivo:f.name,pct:75},o));out.push(f.name+': periodo '+(o.per||'?')+', pagada '+(o.pago||'?')+'.')}
  catch(e){out.push(f.name+': no se pudo leer.')}}
  ssRows().sort((a,b)=>String(a.pago||'').localeCompare(String(b.pago||'')));m.textContent=out.join(' ');persist();render()}
function renderSS(){const pn=isPN(),F=S.cfg;
  $('#ssq').innerHTML=pn?`<div class="form" style="max-width:520px"><label>¿La persona natural tiene empleados?<select id="pnEmp"><option value=""${!F.pnEmp?' selected':''}>Sin responder</option><option value="si"${F.pnEmp==='si'?' selected':''}>Sí, tiene empleados</option><option value="no"${F.pnEmp==='no'?' selected':''}>No tiene empleados</option></select></label></div>`+
    (F.pnEmp?`<p class="note">${F.pnEmp==='si'?'Clasifique cada planilla: "Propia" va a la casilla 40 (pensión y salud del titular); "Empleados" va a la casilla 45 (parte del empleador en pensión).':'Todas las planillas se toman como aportes propios: pensión y salud obligatorios van a la casilla 40.'}</p>`:`<p class="note dif" style="padding:6px">Responda si tiene empleados para clasificar los aportes.</p>`)
    :`<p class="note" style="margin:0">Persona jurídica: la parte del empleador en pensión (por defecto 75% de la cotización del 16%, es decir 12%) va a la casilla 45. Ajuste el % si algún afiliado tiene otra tarifa.</p>`;
  const R2=ssRows(),cls=pn&&F.pnEmp==='si';
  let h=`<tr><th>Archivo</th><th>Periodo</th><th>Fecha pago</th><th class="n">Bim.</th><th>Tipo</th>${cls?'<th>Clase</th>':''}<th class="n">Pensión</th><th class="n">Salud</th><th class="n">ARL</th><th class="n">CCF</th><th class="n">Int. mora</th><th class="n">Total pagado</th>${pn&&!cls?'':'<th class="n">% empleador</th>'}${pn?'<th class="n">Cas. 40</th>':''}${!pn||cls?'<th class="n">Cas. 45</th>':''}<th></th></tr>`;
  const inp=(i,f,v,w)=>`<input class="v" data-ss="${i}" data-f="${f}" value="${v===undefined||v===null||v===''?'':esc(typeof v==='number'?NF.format(v):v)}" style="min-width:${w||110}px${typeof v==='string'||f==='per'||f==='pago'||f==='tipo'?';text-align:left':''}">`;
  R2.forEach((x,i)=>{const c=ssCalc(x);h+=`<tr><td>${esc(x.archivo||'Manual')}</td><td>${inp(i,'per',x.per||'',90)}</td><td>${inp(i,'pago',x.pago||'',110)}</td><td class="n">${c.b||'<span class="dif">otro año</span>'}</td><td>${inp(i,'tipo',x.tipo||'',50)}</td>
    ${cls?`<td><select data-ss="${i}" data-f="clase"><option value="propia"${c.cl==='propia'?' selected':''}>Propia</option><option value="emp"${c.cl==='emp'?' selected':''}>Empleados</option></select></td>`:''}
    ${['pen','sal','arl','ccf','penInt','total'].map(f=>`<td>${inp(i,f,x[f])}</td>`).join('')}${pn&&!cls?'':`<td>${inp(i,'pct',x.pct??75,70)}</td>`}${pn?`<td class="n">${fm(c.c40)}</td>`:''}${!pn||cls?`<td class="n">${fm(c.c45)}</td>`:''}<td><button class="sm" data-ssdel="${i}">Quitar</button></td></tr>`});
  if(!R2.length)h+=`<tr><td colspan="16" class="note">Sin planillas cargadas para ${S.anio}.</td></tr>`;
  $('#sstab').innerHTML=h;
  let b2=`<tr><th>Bimestre</th><th class="n">Planillas</th>${pn?'<th class="n">Casilla 40</th>':''}${!pn||cls?'<th class="n">Casilla 45</th>':''}</tr>`,t40=0,t45=0;
  for(let b=1;b<=6;b++){const x=ssBim(b);t40+=x.ss40;t45+=x.ss45;b2+=`<tr><td>Bimestre ${b} (${MES[2*b-1]}–${MES[2*b]})</td><td class="n">${x.n}</td>${pn?`<td class="n">${fm(x.ss40)}</td>`:''}${!pn||cls?`<td class="n">${fm(x.ss45)}</td>`:''}</tr>`}
  b2+=`<tr class="tot"><td>Total año</td><td class="n">${R2.length}</td>${pn?`<td class="n">${fm(t40)}</td>`:''}${!pn||cls?`<td class="n">${fm(t45)}</td>`:''}</tr>`;$('#ssbim').innerHTML=b2}
function tarifa(g,ing,uvt,bim){const R=bim?RB:RA,u=ing/uvt;for(let i=0;i<4;i++)if(u<R[i])return GR[g].t[i];return GR[g].t[3]}

/* ---------- DIAN ---------- */
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const TAXC=['iva','ica','ic','inc','timbre','inc bolsas','in carbono','in combustibles','ic datos','icl','inpp','ibua','icui'];
function parseDate(v){if(v instanceof Date)return{y:v.getFullYear(),m:v.getMonth()+1,d:v.getDate()};
  if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()}}
  const s=String(v??'');let m=s.match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);if(m)return{y:+m[3],m:+m[2],d:+m[1]};
  m=s.match(/(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);if(m)return{y:+m[1],m:+m[2],d:+m[3]};return null}
const ZM=()=>({iFE:0,iND:0,iNC:0,vFE:0,vND:0,vNC:0,cFE:0,cNC:0,wFE:0,wNC:0,n:0,rIV:0,incF:0,incB:0});
function applyDoc(M,d,sg){M.n+=sg;
  if(d.e){const t=d.neg?-1:1;M.rIV=(M.rIV||0)+sg*t*(d.ri||0);M.incF=(M.incF||0)+sg*t*(d.ic||0);M.incB=(M.incB||0)+sg*(d.ic?t*d.b:0);
    if(d.neg){M.iNC+=sg*d.b;M.vNC+=sg*d.iva}else if(d.deb){M.iND+=sg*d.b;M.vND+=sg*d.iva}else{M.iFE+=sg*d.b;M.vFE+=sg*d.iva}}
  else{if(d.neg){M.cNC+=sg*d.b;M.wNC+=sg*d.iva}else{M.cFE+=sg*d.b;M.wFE+=sg*d.iva}}}
function DX(){const d=S.dian;if(!d.docs){d.docs=[];d.cargas=[];if(d.filas){d.legacy=JSON.parse(JSON.stringify(d.meses));d.legKeys=[...d.keys]}}
  if(!d.dsFix){let ch=0;for(const x of d.docs)if(x.e&&norm(x.t).includes('soporte')){x.e=false;x.ri=0;x.ic=0;ch++}d.dsFix=1;if(ch)rebuildDian()}return d}
function rebuildDian(){const d=DX(),M={};
  if(d.legacy)for(const m in d.legacy)M[m]=Object.assign(ZM(),d.legacy[m]);
  for(const x of d.docs){if(x.x)continue;applyDoc(M[x.m]||(M[x.m]=ZM()),x,1)}
  d.meses=M}
function ingest(rows,src){const d=DX();
  let h=-1;for(let i=0;i<Math.min(rows.length,40);i++){if((rows[i]||[]).some(c=>norm(c)==='tipo de documento')){h=i;break}}
  if(h<0)return{ok:false,msg:'No se encontró la fila de encabezados con "Tipo de documento".'};
  const H=rows[h].map(norm),ix=n=>H.indexOf(n);
  const iT=ix('tipo de documento'),iC=ix('cufe/cude'),iF=ix('folio'),iP=ix('prefijo'),iD=ix('fecha emision'),iNE=ix('nit emisor'),iNN=ix('nombre emisor'),iNR=ix('nit receptor'),iRN=ix('nombre receptor'),iG=ix('grupo'),iE=ix('estado'),iTot=ix('total');
  if(iD<0||iTot<0)return{ok:false,msg:'Faltan columnas "Fecha Emisión" o "Total".'};
  const tx=TAXC.map(ix).filter(i=>i>=0),iIva=ix('iva'),iRI=ix('rete iva'),iINC=ix('inc');
  /* el listado debe ser de esta empresa: se omiten filas donde la empresa no es emisor ni receptor */
  const nitE=String(S.cfg.nit||'').replace(/\D/g,''),deEmp=row=>iNE<0||iNR<0||String(row[iNE]??'').replace(/\D/g,'')===nitE||String(row[iNR]??'').replace(/\D/g,'')===nitE;
  {const R=rows.slice(h+1).filter(r=>r&&r[iT]),aj=R.filter(r=>!deEmp(r));if(R.length&&aj.length>R.length/2){const o=String((aj[0][iNR]??'')).replace(/\D/g,'');return{ok:false,msg:`Este listado no es de ${S.cfg.razon} (NIT ${nitE}): ${aj.length} de ${R.length} documentos son de otro NIT${o?' (receptor '+o+')':''}. No se cargó.`}}}
  const keys=new Set(d.keys),leg=new Set(d.legKeys||[]),cn=(d.cargas.length?d.cargas[d.cargas.length-1].c:0)+1;let add=0,dup=0,ex=0,rec=0;
  for(const row of rows.slice(h+1)){if(!row||!row[iT])continue;if(!deEmp(row)){ex++;continue}
    const tipo=norm(row[iT]);if(tipo.includes('application')||tipo.includes('evento'))continue;
    const est=iE>=0?norm(row[iE]):'';if(est.includes('rechaz')){ex++;continue}
    const f=parseDate(row[iD]);if(!f||f.y!==S.anio){ex++;continue}
    const k=(iC>=0&&row[iC]?String(row[iC]).slice(0,20):'')||[tipo,iP>=0?row[iP]:'',iF>=0?row[iF]:'',iNE>=0?row[iNE]:''].join('|');
    const isLeg=leg.has(k);if(keys.has(k)&&!isLeg){dup++;continue}
    const tot=numDian(row[iTot]),iva=iIva>=0?numDian(row[iIva]):0,imp=tx.reduce((a,i)=>a+numDian(row[i]),0),base=tot-imp;
    const ds=tipo.includes('soporte');
    const grp=iG>=0?norm(row[iG]):'';
    const emit=!ds&&(grp?grp.includes('emitid'):(String(row[iNE]??'').replace(/\D/g,'')===S.cfg.nit));
    const neg=tipo.includes('credito')||tipo.includes('nota de ajuste'),deb=tipo.includes('debito');const own=emit||String(row[iNE]??'').replace(/\D/g,'')===S.cfg.nit;
    const doc={k,c:cn,m:f.m,f:`${f.y}-${String(f.m).padStart(2,'0')}-${String(f.d||1).padStart(2,'0')}`,t:String(row[iT]).trim(),pf:iP>=0?String(row[iP]??'').trim():'',fo:iF>=0?String(row[iF]??'').trim():'',
      nit:String((own?(iNR>=0?row[iNR]:''):(iNE>=0?row[iNE]:''))??'').trim(),nom:String((own?(iRN>=0?row[iRN]:''):(iNN>=0?row[iNN]:''))??'').trim(),
      e:emit,neg,deb,b:base,iva,tot,ri:emit&&iRI>=0?numDian(row[iRI]):0,ic:emit&&iINC>=0?numDian(row[iINC]):0,x:false};
    if(isLeg){leg.delete(k);rec++;doc.c=0;if(d.legacy&&d.legacy[f.m])applyDoc(d.legacy[f.m],doc,-1)}else{keys.add(k);add++}
    d.docs.push(doc)}
  if(d.legacy&&rec&&!leg.size){delete d.legacy;delete d.legKeys}else if(d.legacy)d.legKeys=[...leg];
  d.keys=[...keys];d.filas=d.docs.length+(d.legKeys?d.legKeys.length:0);d.excl+=ex;d.fuente=src;
  d.cargas.push({c:cn,en:new Date().toISOString().slice(0,10),fuente:src,add,dup});rebuildDian();
  return{ok:true,msg:`${src}: ${add} documentos nuevos agregados al final, ${dup} repetidos omitidos, ${ex} excluidos (rechazados u otro año)${rec?', '+rec+' anteriores con detalle recuperado':''}.`}}
let DXF='c',DXQ='';
function renderDocs(){const d=DX(),last=d.cargas.length?d.cargas[d.cargas.length-1].c:-1,q=norm(DXQ);
  const L=d.docs.map((x,i)=>[x,i]).filter(([x])=>(DXF==='t'||(DXF==='c'&&!x.e)||(DXF==='v'&&x.e)||(DXF==='x'&&x.x)||(DXF==='n'&&x.c===last))&&(!q||norm([x.nit,x.nom,x.pf,x.fo,x.t].join(' ')).includes(q)));
  let h=`<tr><th>#</th><th>Carga</th><th>Fecha</th><th>Tipo</th><th>Prefijo-Folio</th><th>NIT</th><th>Nombre</th><th class="n">Base</th><th class="n">IVA</th><th class="n">Total</th><th>Excluir</th></tr>`;
  for(const [x,i] of L.slice(0,800))h+=`<tr${x.x?' style="opacity:.5;text-decoration:line-through"':x.c===last&&d.cargas.length>1?' style="background:#eef8fe"':''}><td>${i+1}</td><td>${x.c||'ant.'}</td><td>${x.f}</td><td><span class="dpill ${/cr[eé]dito/i.test(x.t)?'dpc':/soporte/i.test(x.t)?'dps':/d[eé]bito/i.test(x.t)?'dpd':'dpf'}">${esc(x.t)}</span> <span class="dlado ${x.e?'ci':'cg'}">${x.e?'Venta':'Compra'}</span></td><td>${esc(x.pf)}${x.pf&&x.fo?'-':''}${esc(x.fo)}</td><td>${esc(x.nit)}</td><td>${esc(x.nom)}</td><td class="n">${fm(x.neg?-x.b:x.b)}</td><td class="n">${fm(x.neg?-x.iva:x.iva)}</td><td class="n">${fm(x.neg?-x.tot:x.tot)}</td><td><input type="checkbox" data-dx="${i}"${x.x?' checked':''}></td></tr>`;
  $('#dxtab').innerHTML=h;$('#dxtab').classList.add('idian');const nx=d.docs.filter(x=>x.x).length;
  $('#dxinfo').textContent=`${L.length} de ${d.docs.length} documentos · ${nx} excluidos${L.length>800?' · mostrando 800, use Buscar':''}`;
  $('#dxcargas').textContent=(d.cargas.length?'Cargas: '+d.cargas.map(c=>`${c.c}) ${c.en} ${c.fuente}: ${c.add} nuevos, ${c.dup} repetidos`).join(' · '):'')+(d.legKeys&&d.legKeys.length?` · ${d.legKeys.length} documentos de cargas anteriores sin detalle: vuelva a cargar el archivo para verlos aquí y poder excluirlos.`:'')}
function bimDian(b){let o={ing:0,iva:0,ivac:0,comp:0,n:0,reti:0,incB:0,incF:0};for(const m of [2*b-1,2*b]){const M=S.dian.meses[m];if(!M)continue;
  o.ing+=M.iFE+M.iND-M.iNC;o.iva+=M.vFE+M.vND-M.vNC;o.ivac+=M.wFE-M.wNC;o.comp+=M.cFE-M.cNC;o.n+=M.n;o.reti+=M.rIV||0;o.incB+=M.incB||0;o.incF+=M.incF||0}
  for(const k of ['ing','iva','ivac','comp','reti','incB','incF'])o[k]=r(o[k]);return o}

/* ---------- motor 2593 ---------- */
function calc2593(b,mode,prev){
  const B=S.bims[b],ov=mode==='borr'?B.man:mode==='dian'?{}:B.pres;if(mode==='pres'&&!has(ov))return null;
  const D=mode!=='pres'?bimDian(b):{ing:0,iva:0,ivac:0},g=GR[S.cfg.grupo],c={};
  const v=(k,x)=>{const o=mode==='borr'&&isRO(k)?undefined:ov['c'+k];const val=(o!==undefined&&o!==null)?o:x;c[k]=val;return val};
  for(let k=26;k<=35;k++)v(k,k===g.p?D.ing:0);
  v(106,mode==='pres'?0:r(+((S.bims[b].go||{}).pais)||0));v(37,c[106]);v(38,mode==='pres'?0:r(+((S.bims[b].go||{}).ext)||0));
  v(39,[26,27,28,29,30,31,32,33,34,35].reduce((a,k)=>a+c[k],0));
  v(36,tarifa(S.cfg.grupo,c[39],S.cfg.uvt,true));
  v(40,mode==='borr'?ssBim(b).ss40:0);v(41,c[39]-c[40]);v(42,r(c[41]*c[36]/100));
  v(84,c[39]+c[37]);for(let k=85;k<=89;k++)v(k,0);v(90,mx(c[84]-c[85]-c[86]-c[87]-c[88]-c[89]));
  let s95=0;S.cfg.acts.forEach((a,i)=>{const g92=v('a'+i+'_92',r(c[90]*(+a.pct||0)/100));s95+=v('a'+i+'_94',r(g92*(+a.tar||0)/1000))});
  v(95,s95);v(96,0);v(97,mx(c[95]-c[96]));v(98,0);v(99,mx(c[97]-c[98]));v(100,0);v(101,c[99]-c[100]);v(102,0);v(103,0);
  v(104,mx(c[99]+c[102]-c[100]-c[103]));v(105,mx(c[100]+c[103]-c[99]-c[102]));
  v(43,c[99]);v(44,mx(c[42]-c[43]));
  v(45,mode==='borr'?ssBim(b).ss45:0);v(46,prev?prev[48]:0);v(47,Math.min(c[45]+c[46],c[44]));v(48,c[45]+c[46]-c[47]);v(49,c[44]-c[47]);
  v(50,0);v(51,prev?prev[57]:0);v(52,mode!=='pres'&&b===(+SF().b||1)?sfaVal():0);v(53,c[49]-c[50]-c[51]-c[52]);v(54,0);v(55,0);
  v(56,mx(c[49]+c[54]-c[50]-c[51]-c[52]-c[55]));v(57,mx(c[50]+c[51]+c[52]+c[55]-c[49]-c[54]));
  v(58,mode==='borr'?ivB(b).inc:0);v(59,r(c[58]*0.08));v(60,prev?prev[65]:0);v(61,c[59]-c[60]);v(62,0);v(63,0);
  v(64,mx(c[59]+c[62]-c[60]-c[63]));v(65,mx(c[60]+c[63]-c[59]-c[62]));
  v(66,D.iva);v(67,D.ivac);v(68,mode==='borr'&&b===1?ivB(b).sfa:0);v(69,prev?prev[75]:0);v(70,mode!=='pres'?ivB(b).ret:0);v(71,c[66]-c[67]-c[68]-c[69]-c[70]);v(72,0);v(73,0);
  v(74,mx(c[66]+c[72]-c[67]-c[68]-c[69]-c[70]-c[73]));v(75,mx(c[67]+c[68]+c[69]+c[70]+c[73]-c[66]-c[72]));
  v(76,c[104]);v(77,c[56]);v(78,c[64]);v(79,c[74]);c.tot=c[76]+c[77]+c[78]+c[79];
  return c}
function calcAll(){const borr={},pres={},dian={};let prev=null,pd=null;
  for(let b=1;b<=6;b++){borr[b]=calc2593(b,'borr',prev);const p=calc2593(b,'pres',prev);pres[b]=p;prev=p||borr[b];dian[b]=calc2593(b,'dian',pd);pd=dian[b]}
  return{borr,pres,dian}}

/* ---------- motor 260 ---------- */
function calc260(R){
  const src={},used={};for(let b=1;b<=6;b++){const p=R.pres[b];
    if(S.fuente==='borrador'){src[b]=R.borr[b];used[b]='borrador'}
    else if(S.fuente==='presentado'){src[b]=p||{};used[b]=p?'presentado':'sin dato'}
    else{src[b]=p||R.borr[b];used[b]=p?'presentado':'borrador'}}
  const ov=S.a260,c={},v=(k,x)=>{const o=isRO260(k)?undefined:ov['c'+k];const val=(o!==undefined&&o!==null)?o:x;c[k]=val;return val};
  const sum=k=>{let t=0;for(let b=1;b<=6;b++)t+=+(src[b][k]||0);return t};
  const PT=(typeof PAT260!=='undefined'&&PAT260.k===S.cfg.nit+'|'+S.anio&&PAT260.v)||{};for(let k=162;k<=170;k++)v(k,r(PT[k]||0));let t28=0;for(let k=162;k<=170;k++)t28+=c[k];v(28,t28);v(29,r(PT[29]||0));v(30,c[28]-c[29]);
  for(let k=26;k<=35;k++)v(k+7,sum(k));
  v(43,[33,34,35,36,37,38,39,40,41,42].reduce((a,k)=>a+c[k],0));v(44,sum(40));v(45,mx(c[43]-c[44]));
  v(27,tarifa(S.cfg.grupo,c[43],S.cfg.uvt,false));v(46,r(c[45]*c[27]/100));
  /* hoja 2 */
  v(124,sum(84));for(let k=125;k<=129;k++)v(k,sum(k-40));v(130,mx(c[124]-c[125]-c[126]-c[127]-c[128]-c[129]));
  S.cfg.acts.forEach((a,i)=>{v('a'+i+'_132',sum('a'+i+'_92'));v('a'+i+'_134',sum('a'+i+'_94'))});
  v(135,sum(95));v(136,sum(96));v(137,mx(c[135]-c[136]));v(138,sum(98));v(139,mx(c[137]-c[138]));v(140,+(src[1][100]||0));
  for(let b=1;b<=6;b++)v(149+b,+(src[b][104]||0));v(141,[150,151,152,153,154,155].reduce((a,k)=>a+c[k],0));v(142,0);
  v(143,mx(c[139]-c[140]-c[141]+c[142]));v(144,0);v(145,0);v(146,0);v(147,c[144]+c[145]+c[146]);
  v(148,mx(c[139]+c[142]+c[147]-c[140]-c[141]));v(149,mx(c[140]+c[141]-c[139]-c[142]-c[147]));
  for(let b=1;b<=6;b++){const p=R.pres[b],q=R.borr[b];v(155+b,p?mx(q[104]-p[104]):0);v(107+b,p?mx(q[56]-p[56]):0);v(113+b,p?mx(q[64]-p[64]):0)}
  /* hoja 1 */
  v(47,c[139]);v(48,mx(c[46]-c[47]));v(49,sum(45));v(50,0);v(51,0);v(52,Math.min(c[49]+Math.max(c[50],c[51]),c[48]));v(53,mx(c[48]-c[52]));
  v(54,+(src[1][50]||0));v(55,0);for(let b=1;b<=6;b++)v(95+b,+(src[b][77]||0));v(56,[96,97,98,99,100,101].reduce((a,k)=>a+c[k],0));
  v(57,sfaVal()||sum(52));v(58,mx(c[53]-c[54]-c[55]-c[56]-c[57]));v(59,0);v(60,0);v(61,0);v(62,c[59]+c[60]+c[61]);
  v(63,mx(c[53]+c[62]-c[54]-c[55]-c[56]-c[57]));v(64,mx(c[54]+c[55]+c[56]+c[57]-c[53]-c[62]));
  v(65,0);v(66,0);v(67,0);v(68,c[65]+c[66]+c[67]);
  v(69,sum(58));v(70,sum(59));for(let b=1;b<=6;b++)v(101+b,+(src[b][78]||0));v(71,[102,103,104,105,106,107].reduce((a,k)=>a+c[k],0));
  v(73,mx(c[70]-c[71]));v(74,0);v(75,0);v(76,0);v(77,c[74]+c[75]+c[76]);v(78,mx(c[70]+c[77]-c[71]));v(79,mx(c[71]-c[70]-c[77]));
  v(80,0);v(81,0);v(82,0);v(83,mx(c[80]-c[81]-c[82]));v(84,r(c[83]*0.15));v(85,0);v(86,mx(c[84]-c[85]));v(87,0);v(88,0);
  v(89,mx(c[86]-c[87]-c[88]));v(90,0);v(91,0);v(92,0);v(93,c[90]+c[91]+c[92]);v(94,mx(c[86]+c[93]-c[87]-c[88]));v(95,mx(c[87]+c[88]-c[86]-c[93]));
  c.pagar=c[63]+c[78]+c[94]+c[148];
  return{c,used}}

/* ---------- filas ---------- */
const sec=t=>({sec:t});
const RO2593=new Set([36,39,41,42,43,44,46,47,48,49,51,53,56,57,59,60,61,64,65,69,71,74,75,76,77,78,79,84,90,95,97,99,101,104,105,'tot']);
const isRO=k=>RO2593.has(k)||RO2593.has(+k)||/^a\d+_9[24]$/.test(String(k));
const RO260=new Set([27,28,30,43,45,46,47,48,52,53,56,57,58,62,63,64,68,71,73,77,78,79,83,86,93,94,95,108,109,110,111,112,113,130,135,137,139,141,143,147,148,149,'pagar']);
const isRO260=k=>RO260.has(k)||RO260.has(+k)||/^a\d+_13[24]$/.test(String(k));
const FX2593={36:'Tabla art. 908 en UVT',39:'26 a 35',41:'39 − 40',42:'36 × 41',43:'= 99',44:'42 − 43',46:'48 bim. anterior',47:'45 + 46 (máx. 44)',48:'45 + 46 − 47',49:'44 − 47',
51:'57 bim. anterior',53:'49 − 50 − 51 − 52',56:'49 + 54 − 50 − 51 − 52 − 55',57:'50 + 51 + 52 + 55 − 49 − 54',59:'58 × 8%',60:'65 bim. anterior',61:'59 − 60',
64:'59 + 62 − 60 − 63',65:'60 + 63 − 59 − 62',69:'75 bim. anterior',71:'66 − 67 − 68 − 69 − 70',74:'66 + 72 − 67 − 68 − 69 − 70 − 73',75:'67 + 68 + 69 + 70 + 73 − 66 − 72',
76:'= 104',77:'= 56',78:'= 64',79:'= 74',tot:'76 + 77 + 78 + 79',84:'39 + 37',90:'84 − 85 − 86 − 87 − 88 − 89',95:'Suma 94',97:'95 − 96',99:'97 − 98',101:'99 − 100',
104:'99 + 102 − 100 − 103',105:'100 + 103 − 99 − 102'};
const fx2593=k=>FX2593[k]||(/_92$/.test(String(k))?'90 × % actividad':/_94$/.test(String(k))?'92 × tarifa por mil':'');
function rows2593(){const g=GR[S.cfg.grupo];const a=[
 sec('Ingresos del bimestre'),
 {k:g.p,l:'Ingresos brutos bimestrales en todo el país (sin GO) · '+g.n,d:'ing'},
 {k:g.e,l:'Ingresos brutos bimestrales en el exterior (sin GO)'},
 {k:36,l:'Tarifa SIMPLE consolidada (rango bimestral en UVT)',pct:1},
 {k:37,l:'Ganancias ocasionales en el país (casilla 106)'},{k:38,l:'Ganancias ocasionales en el exterior'},
 sec('Liquidación anticipo bimestral componente SIMPLE nacional'),
 {k:39,l:'Ingresos brutos bimestrales (26 a 35)'},{k:40,l:'Ingresos no constitutivos de renta (persona natural: aportes propios pensión y salud)',d:'ss40'},{k:41,l:'Total ingresos netos bimestrales (39 − 40)'},
 {k:42,l:'Anticipo SIMPLE (36 × 41)'},{k:43,l:'ICA consolidado liquidado durante el bimestre (casilla 99)'},{k:44,l:'Valor del anticipo componente SIMPLE nacional (42 − 43)'},
 sec('Descuentos'),
 {k:45,l:'Aportes a pensión a cargo del empleador pagados en el bimestre',d:'ss45'},{k:46,l:'Excedente de aportes no solicitado en el bimestre anterior'},
 {k:47,l:'Aportes limitados (45 + 46, máximo 44)'},{k:48,l:'Exceso de aportes (45 + 46 − 47)'},{k:49,l:'Anticipo neto impuesto unificado SIMPLE (44 − 47)'},
 sec('Valor a pagar o excedente anticipo SIMPLE'),
 {k:50,l:'Retenciones y autorretenciones de renta antes de pertenecer al SIMPLE'},{k:51,l:'Excedente anticipo SIMPLE del bimestre anterior'},
 {k:52,l:'Saldo a favor SIMPLE declaración año anterior'},{k:53,l:'Saldo anticipo SIMPLE (49 − 50 − 51 − 52)'},{k:54,l:'Intereses art. 804 E.T.'},
 {k:55,l:'Pagos anteriores anticipo SIMPLE por este período'},{k:56,l:'Total a pagar anticipo impuesto SIMPLE'},{k:57,l:'Excedente anticipo impuesto SIMPLE'},
 sec('Impuesto nacional al consumo de comidas y bebidas'),
 {k:58,l:'Ingresos brutos gravados con impuesto al consumo (hoja IVA e INC)'},{k:59,l:'Impuesto nacional al consumo 8%'},{k:60,l:'Excedente bimestre anterior'},
 {k:61,l:'Saldo impuesto al consumo (59 − 60)'},{k:64,l:'Total a pagar impuesto al consumo'},{k:65,l:'Excedente impuesto al consumo'},
 sec('Impuesto sobre las ventas'),
 {k:66,l:'IVA generado en el bimestre',d:'iva'},{k:67,l:'Impuestos descontables del bimestre',d:'ivac'},{k:68,l:'Saldo a favor IVA año gravable anterior'},
 {k:69,l:'Excedente IVA bimestre anterior'},{k:70,l:'Retenciones por IVA practicadas en el bimestre (codificación, hoja IVA o Informe DIAN)',d:'reti'},{k:71,l:'Saldo impuesto sobre las ventas'},
 {k:74,l:'Total a pagar IVA bimestral'},{k:75,l:'Excedente IVA bimestral'},
 sec('Hoja 2 · ICA consolidado bimestral · '+S.cfg.mun),
 {k:84,l:'Ingresos brutos bimestrales en el municipio (39 + 37)'},{k:85,l:'Devoluciones, rebajas y descuentos'},{k:86,l:'Exportaciones'},
 {k:87,l:'Venta de activos fijos'},{k:88,l:'Actividades excluidas, no sujetas y otros no gravados'},{k:89,l:'Otras actividades exentas'},
 {k:90,l:'Total ingresos gravables bimestrales en el municipio'}];
 S.cfg.acts.forEach((x,i)=>{a.push({k:'a'+i+'_92',cas:'92',l:`Act. ${i+1} · CIIU ${x.ciiu} · ingresos gravados (${x.pct}%)`},{k:'a'+i+'_94',cas:'94',l:`Act. ${i+1} · impuesto (${String(x.tar).replace('.',',')} x mil)`})});
 a.push({k:95,l:'Total impuesto de industria y comercio consolidado bimestral'},{k:96,l:'Exención o exoneración'},{k:97,l:'Total saldo a cargo ICA (95 − 96)'},
 {k:98,l:'Otros beneficios e incentivos'},{k:99,l:'Total componente ICA consolidado bimestral'},{k:100,l:'Retenciones ICA antes del SIMPLE'},
 {k:104,l:'Saldo a pagar componente ICA territorial'},{k:105,l:'Saldo a favor a solicitar en el municipio'},{k:106,l:'Ganancias ocasionales en el municipio (incluidas en 84)'},
 sec('Valores a pagar'),{k:76,l:'ICA municipios o distritos (casilla 104)'},{k:77,l:'Anticipo SIMPLE (casilla 56)'},{k:78,l:'Impuesto nacional al consumo (casilla 64)'},
 {k:79,l:'Impuesto sobre las ventas (casilla 74)'},{k:'tot',cas:'',l:'Total a pagar formulario 490',tot:1,ro:1});
 return a}
function rows260(){const a=[sec('Patrimonio'),{k:28,l:'Total patrimonio bruto (162 a 170)'},{k:29,l:'Pasivos en el país y en el exterior'},{k:30,l:'Total patrimonio líquido (28 − 29)'},
 sec('Ingresos por grupo')];
 const gn={33:'Grupo 1 país',34:'Grupo 1 exterior',35:'Grupo 2 país',36:'Grupo 2 exterior',37:'Grupo 3 país',38:'Grupo 3 exterior',39:'Grupo 3 país',40:'Grupo 3 exterior',41:'Grupo 6 país',42:'Grupo 6 exterior'};
 const g=GR[S.cfg.grupo];for(let k=33;k<=42;k++){if(k===g.p+7||k===g.e+7||S.a260['c'+k]!==undefined)a.push({k,l:'Ingresos brutos anuales · '+gn[k]})}
 a.push(sec('Liquidación impuesto SIMPLE'),{k:27,l:'Tarifa SIMPLE consolidada (rango anual en UVT)',pct:1},{k:43,l:'Total ingresos brutos sin ganancias ocasionales'},{k:44,l:'Ingresos no constitutivos de renta'},
 {k:45,l:'Total ingresos gravables (43 − 44)'},{k:46,l:'Impuesto SIMPLE (45 × 27)'},{k:47,l:'Componente ICA territorial anual'},{k:48,l:'Valor componente SIMPLE nacional (46 − 47)'},
 {k:49,l:'Aportes a pensión a cargo del empleador'},{k:50,l:'0,5% ingresos con medios de pago electrónicos'},{k:51,l:'Gravamen a los movimientos financieros'},
 {k:52,l:'Total descuentos (49 + mayor entre 50 y 51, máximo 48)'},{k:53,l:'Impuesto neto SIMPLE (48 − 52)'},{k:54,l:'Retenciones de renta antes del SIMPLE'},
 {k:55,l:'Anticipo de renta liquidado en el año anterior'},{k:56,l:'Anticipos SIMPLE efectivamente pagados (96 a 101)'},{k:57,l:'Saldo a favor SIMPLE declaración año anterior'},
 {k:58,l:'Saldo a pagar impuesto SIMPLE'},{k:59,l:'Sanción extemporaneidad SIMPLE'},{k:60,l:'Sanción corrección SIMPLE'},{k:61,l:'Otras sanciones SIMPLE'},
 {k:62,l:'Total sanciones SIMPLE'},{k:63,l:'Total saldo a pagar impuesto SIMPLE',tot:1},{k:64,l:'Total saldo a favor impuesto SIMPLE',tot:1},
 {k:65,l:'Sanción extemporaneidad ICA'},{k:66,l:'Sanción corrección ICA'},{k:67,l:'Otras sanciones ICA'},{k:68,l:'Total sanciones ICA'},
 sec('Impuesto nacional al consumo'),{k:69,l:'Ingresos gravados con impuesto al consumo'},{k:70,l:'Impuesto nacional al consumo'},{k:71,l:'Impuesto al consumo efectivamente pagado (102 a 107)'},
 {k:73,l:'Saldo a pagar (70 − 71)'},{k:77,l:'Total sanciones impuesto al consumo'},{k:78,l:'Total saldo a pagar impuesto al consumo'},{k:79,l:'Total saldo a favor impuesto al consumo'},
 sec('Ganancia ocasional'),{k:80,l:'Ingresos por ganancias ocasionales'},{k:81,l:'Costos por ganancias ocasionales'},{k:82,l:'GO no gravadas y exentas'},{k:83,l:'GO gravables (80 − 81 − 82)'},
 {k:84,l:'Impuesto GO (15% persona jurídica, ajustar si hay loterías 20%)'},{k:85,l:'Descuento impuestos pagados en el exterior'},{k:86,l:'Impuesto neto GO'},{k:87,l:'Saldo a favor GO año anterior'},
 {k:88,l:'Retenciones GO'},{k:93,l:'Total sanciones GO'},{k:94,l:'Total saldo a pagar GO'},{k:95,l:'Total saldo a favor GO'},
 sec('Anticipos SIMPLE pagados por bimestre'));
 for(let b=1;b<=6;b++)a.push({k:95+b,l:'Bimestre '+b});
 a.push(sec('Ajustes mayores anticipos SIMPLE (borrador − presentado)'));for(let b=1;b<=6;b++)a.push({k:107+b,l:'Bimestre '+b});
 a.push(sec('Hoja 2 · ICA anual · '+S.cfg.mun),{k:124,l:'Ingresos brutos anuales en el municipio'},{k:125,l:'Devoluciones, rebajas y descuentos'},{k:126,l:'Exportaciones'},{k:127,l:'Venta de activos fijos'},
 {k:128,l:'Excluidas, no sujetas y otros no gravados'},{k:129,l:'Otras actividades exentas'},{k:130,l:'Total ingresos gravables anuales en el municipio'});
 S.cfg.acts.forEach((x,i)=>a.push({k:'a'+i+'_132',cas:'132',l:`Act. ${i+1} · CIIU ${x.ciiu} · ingresos gravados`},{k:'a'+i+'_134',cas:'134',l:`Act. ${i+1} · impuesto (${String(x.tar).replace('.',',')} x mil)`}));
 a.push({k:135,l:'Total ICA consolidado anual'},{k:136,l:'Exención o exoneración'},{k:137,l:'Total saldo a cargo ICA (135 − 136)'},{k:138,l:'Otros beneficios'},{k:139,l:'Total componente ICA territorial anual'},
 {k:140,l:'Retenciones ICA antes del SIMPLE'},{k:141,l:'Anticipos ICA efectivamente pagados (150 a 155)'},{k:142,l:'Saldo a favor solicitado en el municipio'},{k:143,l:'Saldo a pagar componente ICA territorial'},
 {k:147,l:'Total sanciones ICA municipio'},{k:148,l:'Total saldo a pagar en el municipio',tot:1},{k:149,l:'Total saldo a favor a solicitar en el municipio',tot:1});
 for(let b=1;b<=6;b++)a.push({k:149+b,l:'Anticipo ICA pagado bimestre '+b});
 a.push(sec('Hoja 3 · Patrimonio bruto'),{k:162,l:'Efectivo y equivalentes'},{k:163,l:'Inversiones e instrumentos financieros'},{k:164,l:'Cuentas por cobrar'},{k:165,l:'Inventarios'},
 {k:166,l:'Intangibles'},{k:167,l:'Activos biológicos'},{k:168,l:'Propiedades, planta y equipo, PI y ANCMV'},{k:169,l:'Otros activos'},{k:170,l:'Patrimonio bruto en el exterior'},
 sec('Resumen'),{k:'pagar',cas:'',l:'Total estimado a pagar (63 + 78 + 94 + 148)',tot:1,ro:1});
 return a}

/* ---------- render ---------- */
let R,A;
function cell(val,ov,k,col,pct,ph){const sh=ov!==undefined&&ov!==null;return `<input class="v${sh?' ov':''}" inputmode="decimal" data-k="${esc(k)}" data-col="${col}"${pct?' data-pct="1"':''} value="${sh?esc(pct?String(ov).replace('.',','):NF.format(ov)):''}" placeholder="${esc(ph??'')}" aria-label="Casilla ${esc(k)} ${col}">`}
function render(){
  R=calcAll();A=calc260(R);const c=A.c;
  $('#ttl').textContent='Contablemente App';
  const ORD=FICHA.regimen==='ordinario';$('#ent').textContent=`${S.cfg.razon} · NIT ${S.cfg.nit}-${S.cfg.dv} · ${ORD?'Régimen ordinario':'SIMPLE '+GR[S.cfg.grupo].n} · ${NIIF[FICHA.niif]||'Grupo NIIF sin definir'} · Año ${S.anio}`;
  const saldo=c[63]>0?['Saldo a pagar SIMPLE (63)',c[63]]:['Saldo a favor SIMPLE (64)',c[64]];
  if(typeof renderHead==='function')renderHead();
  applyTabs();if(hiddenView(VIEW)){try{history.replaceState(null,'','#n'+S.cfg.nit+'-inicio')}catch(e){}route()}renderNav();renderMes();renderPanel();renderPuc();renderEmp();renderFicha();renderCfg();renderDian();renderXml();renderSS();renderIVA();renderUVT();renderPresList();render2593();renderCmp();render260();if(typeof renderRet==='function')renderRet();}
function SF(){const o=S.sfaRst||(S.sfaRst={v:0,b:1});if(o.man===undefined)o.man=+o.v>0;return o}
let PREV=null;
function sfaVal(){const o=SF();if(o.man||!PREV||PREV.nit!==S.cfg.nit||PREV.anio!==S.anio-1)return r(+o.v||0);return PREV.sfa}
async function loadPrev(n,a){PREV=null;let s=null;
  if(db){try{const d=await dget(PD(n,a-1));if(d&&d.json){s=JSON.parse(d.json);await dsCargar(n,a-1,s)}}catch(e){}
    if(!s&&n===BASE.nit){try{const d=await dget('periodos/'+(a-1));if(d&&d.json)s=JSON.parse(d.json)}catch(e){}}}
  if(!s)s=lsGet(LS(n,a-1));if(!s||s.v!==1)return;
  const cur=S;try{S=s;S.anio=a-1;const RR=calcAll(),AA=calc260(RR);PREV={nit:n,anio:a-1,sfa:r(AA.c[64]||0),pagar:r(AA.c[63]||0)}}catch(e){PREV=null}finally{S=cur}}
function renderSfa(){const o=SF(),au=PREV&&PREV.nit===S.cfg.nit&&PREV.anio===S.anio-1;
  $('#sfamsg').textContent=o.meta?`Tomado del 260 ${S.anio-1} cargado (${o.meta.archivo}), casilla 64: ${fm(o.v)}.`:o.man?`Valor anterior escrito a mano (${fm(o.v)}). Cargue el PDF del 260 ${S.anio-1} para tomarlo del formulario.`:au?`Automático: casilla 64 del 260 ${S.anio-1} calculado en esta herramienta = ${fm(PREV.sfa)}. Cargue el PDF del 260 presentado para tomar el valor del formulario.`:`No hay datos de ${S.anio-1} en la herramienta. Cargue el PDF del 260 ${S.anio-1} presentado.`;
  $('#sfaform').innerHTML=`${typeof prevBox==='function'?prevBox('rst'):''}<label>Bimestre donde se imputa (casilla 52)<select id="sfarb">${[1,2,3,4,5,6].map(i=>`<option value="${i}"${+o.b===i?' selected':''}>Bimestre ${i} · ${MES[2*i-1]}–${MES[2*i]}</option>`).join('')}</select></label>`}
function renderCfg(){const f=S.cfg;renderSfa();
  $('#cfgform').innerHTML=`<label>UVT del año<input data-cfg="uvt" value="${NF.format(f.uvt)}" inputmode="numeric"></label>
  <label>Grupo SIMPLE (automático por la actividad principal, se puede cambiar)<select data-cfg="grupo">${Object.keys(GR).map(k=>`<option value="${k}"${k===f.grupo?' selected':''}>${esc(GR[k].n)}</option>`).join('')}</select></label>
  <label>Departamento ICA<select id="cfgdep">${Object.entries(DEPS).sort((x,y)=>x[1].localeCompare(y[1])).map(([c,n])=>`<option value="${c}"${c===(selDep||String(f.munCod||'').slice(0,2))?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
  <label>Municipio ICA (código DIVIPOLA)<select id="cfgmun"><option value="">Seleccione…</option>${MUNS.filter(m=>m[0].slice(0,2)===(selDep||String(f.munCod||'').slice(0,2))).sort((x,y)=>x[1].localeCompare(y[1])).map(m=>`<option value="${m[0]}"${m[0]===f.munCod?' selected':''}>${esc(m[1])} · ${m[0]}</option>`).join('')}</select></label>
  <label>Ciudad según el RUT<input value="${esc(f.munRut?(MUNMAP[f.munRut]||f.munRut)+' · '+f.munRut:'Sin RUT cargado')}" readonly></label>`;
  const CI=[['46','Principal',f.ciiu],['48','Secundaria',f.ciiu2],['50','Otra (1)',f.ciiu3],['50','Otra (2)',f.ciiu4]].filter(x=>x[2]);
  const gp=grupoCIIU(actEmp(f)[0]);let warn=[];
  $('#ciiutab').innerHTML=`<tr><th>RUT</th><th>Actividad</th><th>CIIU</th><th>Grupo SIMPLE</th><th class="n">Tarifa 0 a 6.000 UVT</th><th>Fuente</th></tr>`+CI.map(x=>{const g=grupoCIIU(x[2]),ok=g&&g.g;
    if(ok&&gp&&gp.g&&x[2]!==actEmp(f)[0]&&GR[g.g].t[0]>GR[gp.g].t[0])warn.push(`La actividad ${x[2]} (${GR[g.g].n}) tiene tarifa mayor que la principal. Si genera ingresos se aplica la tarifa consolidada más alta (par. 5 art. 908 E.T.).`);
    return `<tr><td class="cas">${x[0]}</td><td>${x[1]}</td><td>${esc(x[2])}</td><td>${ok?esc(GR[g.g].n):(g?'No aplica':'Código no válido')}</td><td class="n">${ok?fp(GR[g.g].t[0]):''}</td><td class="${g&&(g.w||g.esp)?'dif':''}">${g?esc(g.f):''}</td></tr>`}).join('');
  if(gp&&gp.g&&gp.g!==f.grupo)warn.push(`El grupo seleccionado (${GR[f.grupo].n}) no coincide con el de la actividad ${actEmp(f)[0]} (${GR[gp.g].n}).`);
  if(f.ciiu&&(grupoCIIU(f.ciiu)||{}).esp)warn.push(`La casilla 46 tiene un código especial (${ESP[f.ciiu.padStart(4,'0')]}). El grupo se toma de la siguiente actividad empresarial del RUT${actEmp(f)[0]?' ('+actEmp(f)[0]+')':': no hay ninguna registrada'}.`);
  if(warn.length)$('#ciiutab').innerHTML+=`<tr><td colspan="6" class="dif">${warn.map(esc).join('<br>')}</td></tr>`;
  const off=ICAT[f.munCod]&&ICAT[f.munCod][S.anio],us=(MUNI[f.munCod]&&MUNI[f.munCod][S.anio])||{};
  $('#munitab').innerHTML=`<tr><th>Numeral art. 908</th><th class="n">Tarifa ICAC por mil · ${esc(f.mun||'')} (${esc(f.munCod||'')}) · ${S.anio}</th></tr>`+Object.keys(GR).map(k=>`<tr${k===f.grupo?' style="font-weight:800"':''}><td>${esc(GR[k].n)}</td><td>${off?`<div class="n">${String(off[k]).replace('.',',')}</div>`:`<input class="v" data-mt="${k}" value="${us[k]!==undefined&&us[k]!==''?esc(String(us[k]).replace('.',',')):''}" placeholder="Sin dato">`}</td></tr>`).join('')
   +`<tr><td colspan="2" class="legend">${off?'Fuente oficial: '+esc(off.src)+'.':'No hay tarifa oficial cargada para este municipio y año. Digítela según el acuerdo municipal (la que el municipio reportó a la DIAN en el formulario 2634) y guárdela: quedará disponible para todas las empresas de este municipio.'}</td></tr>`;
  $('#savemuni').style.display=off?'none':'';
  const tp=f.acts.reduce((a,x)=>a+(+x.pct||0),0);
  $('#acts').innerHTML=`<tr><th>Actividad</th><th>CIIU</th><th class="n">% del ingreso</th><th class="n">Tarifa por mil</th><th>Fuente de la tarifa</th><th></th></tr>`+f.acts.map((a,i)=>`<tr><td>${i===0?'Principal':'Actividad '+(i+1)}</td><td><input class="v" style="text-align:left" data-act="${i}" data-f="ciiu" value="${esc(a.ciiu)}"></td><td><input class="v" data-act="${i}" data-f="pct" value="${esc(String(a.pct).replace('.',','))}"></td><td><input class="v${a.manual?' ov':''}" data-act="${i}" data-f="tar" value="${esc(String(a.tar).replace('.',','))}"></td><td class="${!a.manual&&!a.src?'dif':''}">${a.manual?'Manual':esc(a.src||'Sin tarifa del municipio: digítela')}</td><td>${i>0?`<button class="sm" data-del="${i}">Quitar</button>`:''}</td></tr>`).join('')+`<tr class="tot"><td colspan="2">Total</td><td class="n${Math.abs(tp-100)>0.01?' dif':''}">${String(tp).replace('.',',')} %</td><td colspan="3"></td></tr>`;
  $('#tartab').innerHTML=`<tr><th>Grupo</th><th class="n">0 a 6.000 UVT</th><th class="n">6.000 a 15.000</th><th class="n">15.000 a 30.000</th><th class="n">30.000 a 100.000</th></tr>`+Object.keys(GR).map(k=>`<tr${k===f.grupo?' style="font-weight:800"':''}><td>${esc(GR[k].n)}</td>${GR[k].t.map(t=>`<td class="n">${fp(t)}</td>`).join('')}</tr>`).join('')+`<tr><td colspan="5" class="legend">Anticipo bimestral: mismos porcentajes con rangos de 0 a 1.000, 1.000 a 2.500, 2.500 a 5.000 y 5.000 a 16.666 UVT.</td></tr>`}
const MES=['','Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const TIPOSL=['Cédula de ciudadanía','Cédula de extranjería','Pasaporte','Tarjeta de extranjería','Tarjeta de identidad','PEP','PPT','NIT','Documento de identificación extranjero'];
/* el token toma los datos de la empresa: RUT (hoja 3) y ficha se mantienen iguales */
const DIANTIPO={'Registro civil':'10910092','Tarjeta de identidad':'10910093','Cédula de ciudadanía':'10910094','Tarjeta de extranjería':'10910095','Cédula de extranjería':'10910096','NIT':'10910097','Pasaporte':'10910098','Documento de identificación extranjero':'10910394','PEP':'10930954','PPT':'10930955'};
/* R1a: el representante legal ya no se copia ni se sobrescribe solo entre cfg y la ficha; las pantallas lo leen con rlDe() (cfg primero, luego la ficha) */
function syncRL(){}
function renderTok(){syncRL();const F=S.cfg,RL=rlDe(F),modo=F.tokModo||(F.tipo==='PN'?'persona':'empresa'),emp=modo==='empresa';
  const sel=(k,v)=>`<select data-cfg="${k}">${TIPOSL.map(t=>`<option${t===(v||'Cédula de ciudadanía')?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  $('#tokform').innerHTML=`<label>Ingresar como<select data-cfg="tokModo"><option value="empresa"${emp?' selected':''}>Empresa · Representante legal</option><option value="persona"${emp?'':' selected'}>Persona natural</option></select></label>`+
   (emp?`<label>Tipo de identificación del representante${sel('rlTipo',RL.tipo)}</label><label>Número del representante legal<input data-cfg="rlNum" inputmode="numeric" value="${esc(RL.num||'')}" placeholder="Cédula sin puntos"></label>
   <label>Nombre del representante<input data-cfg="rlNombre" value="${esc(RL.nombre||'')}"></label><label>NIT empresa (sin DV)<input value="${esc(F.nit)}" readonly></label>`
   :`<label>Tipo de identificación${sel('pnTipo',F.pnTipo)}</label><label>Cédula del contribuyente<input value="${esc(F.nit)}" readonly></label>`);
  const falta=emp&&!RL.num,tp=DIANTIPO[(emp?RL.tipo:F.pnTipo)||'Cédula de ciudadanía']||'10910094';
  const url='https://catalogo-vpfe.dian.gov.co/User/'+(emp?'CompanyLogin':'PersonLogin')+'#'+new URLSearchParams(emp?{t:tp,u:RL.num||'',c:F.nit}:{t:tp,p:F.nit}).toString();
  $('#tokorig').textContent=falta?'Falta la cédula del representante legal: cargue el RUT (hoja 3) en Configuración › RUT y responsabilidades o escríbala aquí o en la Ficha.':`Datos tomados de la empresa (RUT y Ficha). Si cambia uno aquí, se actualiza también en la Ficha.`;
  $('#tokbtns').innerHTML=`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Abrir portal DIAN (${emp?'Empresa':'Persona'})</a>`+
   (emp?`<button class="sm" data-copy="${esc(RL.num||'')}"${falta?' disabled':''}>Copiar cédula representante</button><button class="sm" data-copy="${esc(F.nit)}">Copiar NIT empresa</button>`:`<button class="sm" data-copy="${esc(F.nit)}">Copiar cédula</button>`)+
   `<button class="sm" id="tokhoy">Registrar solicitud de hoy</button><span class="legend" id="tokmsg">${F.tokFecha?'Última solicitud registrada: '+esc(F.tokFecha):''}</span>`;
  $('#toksteps').innerHTML=[`Pulse "Abrir portal DIAN".`,`Con la extensión Contablemente DIAN instalada (Facturas, punto 4 b) el formulario se llena solo. Sin ella, use los botones Copiar y pegue los datos${emp?` (elija Empresa, luego "Representante legal", ${esc(RL.tipo||'Cédula de ciudadanía')} ${RL.num?esc(RL.num):'(falta la cédula)'} y el NIT ${esc(F.nit)})`:` (${esc(F.pnTipo||'Cédula de ciudadanía')} ${esc(F.nit)})`}.`,`Complete la verificación de Cloudflare y dé Entrar.`,`Cuando llegue el correo con el enlace (token), siga con el paso 2.`].map(x=>`<li>${x}</li>`).join('')}
function renderDian(){renderTok();renderDocs();const d=S.dian;const KC={fe:'ci',nd:'ci',nc:'ci',in:'ci',iv:'ci',cp:'cg sep',ic:'cg'};$('#diantab').classList.add('idian');let h=`<tr><th></th><th></th><th class="hi" colspan="5">Ingresos (ventas)</th><th class="hg sep" colspan="2">Gastos (compras)</th></tr><tr><th>Mes</th><th class="n">Docs</th><th class="n">Facturas</th><th class="n">Notas débito</th><th class="n">Notas crédito</th><th class="n">Ingreso neto</th><th class="n">IVA generado</th><th class="n sep">Compras neto</th><th class="n">IVA descontable</th></tr>`;
  const T={n:0,fe:0,nd:0,nc:0,in:0,iv:0,cp:0,ic:0};
  for(let b=1;b<=6;b++){const B={n:0,fe:0,nd:0,nc:0,in:0,iv:0,cp:0,ic:0};
    for(const m of [2*b-1,2*b]){const M=d.meses[m]||{iFE:0,iND:0,iNC:0,vFE:0,vND:0,vNC:0,cFE:0,cNC:0,wFE:0,wNC:0,n:0};
      const x={n:M.n,fe:M.iFE,nd:M.iND,nc:M.iNC,in:M.iFE+M.iND-M.iNC,iv:M.vFE+M.vND-M.vNC,cp:M.cFE-M.cNC,ic:M.wFE-M.wNC};
      for(const k in B)B[k]+=x[k];
      h+=`<tr><td>${MES[m]}</td><td class="n">${x.n}</td>${['fe','nd','nc','in','iv','cp','ic'].map(k=>`<td class="n ${KC[k]}">${fm(x[k])}</td>`).join('')}</tr>`}
    for(const k in T)T[k]+=B[k];
    h+=`<tr class="tot"><td>Bimestre ${b}</td><td class="n">${B.n}</td>${['fe','nd','nc','in','iv','cp','ic'].map(k=>`<td class="n ${KC[k]}">${fm(B[k])}</td>`).join('')}</tr>`}
  h+=`<tr class="tot"><td>Total año</td><td class="n">${T.n}</td>${['fe','nd','nc','in','iv','cp','ic'].map(k=>`<td class="n ${KC[k]}">${fm(T[k])}</td>`).join('')}</tr>`;
  $('#diantab').innerHTML=h;
  if(!$('#dianmsg').dataset.keep)$('#dianmsg').textContent=d.filas?`Última carga (${d.fuente}): ${d.filas} documentos del ${S.anio}${d.docs&&d.docs.some(x=>x.x)?', '+d.docs.filter(x=>x.x).length+' excluidos a mano':''}.`:'Sin información DIAN cargada para este año.'}
function bimTag(b){const t=[];if(bimDian(b).n)t.push('DIAN');const m=S.bims[b].man;if(m['c'+GR[S.cfg.grupo].p]!==undefined)t.push('Proyectado');if(has(S.bims[b].pres))t.push('Presentado');return t}
function render2593(){const b=S.bim,B=S.bims[b],c=R.borr[b],p=R.pres[b],D=bimDian(b),SB=ssBim(b);
  $('#bims').innerHTML=[1,2,3,4,5,6].map(i=>`<button data-bim="${i}" class="${i===b?'on':''}"><span class="bt">Bimestre ${i} · ${MES[2*i-1]}–${MES[2*i]}</span><span class="bv">Ingresos ${fm(R.borr[i][39])}</span><span class="bg">${bimTag(i).map(t=>`<span class="chip${/presentado/i.test(t)?' pres':/proyect/i.test(t)?' proy':''}">${t}</span>`).join('')||'<span class="chip">Sin datos</span>'}</span></button>`).join('');
  const PB=[1,2,3,4,5,6].filter(i=>i<=b&&R.pres[i]),AB=[1,2,3,4,5,6].filter(i=>i<=b);
  const acu=(L,src,k)=>L.reduce((t,i)=>t+(+((src[i]||{})[k])||0),0);
  const NOAC=new Set([36,46,51,53,60,69,'tot']);
  let h=`<tr><th rowspan="2">Cas.</th><th rowspan="2">Concepto<small class="legend">Mouse sobre la fila: detalle</small></th><th colspan="3" class="grp">Bimestre ${b} · ${MES[2*b-1]}–${MES[2*b]}</th><th colspan="3" class="grp alt">Acumulado bimestres 1 a ${b}</th><th rowspan="2" class="n" title="Escriba aquí un valor para reemplazar el calculado (proyección o corrección).">Ajuste manual</th></tr>
    <tr><th class="n" title="Informe DIAN (facturas), ReteIVA codificada, PILA, saldos a favor, ingresos con impoconsumo y ajustes manuales.">INFO DIAN</th><th class="n" title="Formulario 2593 presentado (PDF cargado o digitado).">Presentado DIAN</th><th class="n" title="Presentado DIAN menos INFO DIAN. En rosa si pasa de $1.000.">Variación</th>
    <th class="n alt" title="Suma de la INFO DIAN de los bimestres 1 al ${b}.">INFO DIAN</th><th class="n alt" title="Suma de los formularios presentados hasta el bimestre ${b} (${PB.length} presentados).">Presentado DIAN</th><th class="n alt" title="Presentado menos INFO DIAN, solo de los bimestres presentados.">Variación</th></tr>`;
  const HS=s2593H(),SOLO=s2593Solo();let hid=false,nv=0,nh=0,nva=0;const SIEMPRE=new Set([37,38,58,70,40,45,52,...(b===1?[68]:[])]);
  const I=IV(),cod=typeof rcRetBim==='function'?rcRetBim(b):{n:0};
  const fuente=k=>({39:'Informe DIAN',66:'Informe DIAN',67:'Informe DIAN',40:'PILA',45:'PILA',52:'Declaración anual anterior',68:I.sfaMeta?'300 del año anterior (PDF)':'Cargue el 300 del año anterior en la hoja IVA',70:cod.n?`Codificación (${cod.n} fact.)`:'Informe DIAN o hoja IVA',58:'Escriba los ingresos con INC',37:'Escriba las ganancias ocasionales del bimestre',38:'Escriba las ganancias ocasionales del exterior'})[k]||'';
  for(const x of rows2593()){if(!x.sec&&isRO(x.k))x.ro=1;if(x.sec){hid=HS.includes(x.sec);h+=`<tr class="sec"><td colspan="9" title="${esc(EXS2593[x.sec.split(' · ')[0]]||'')}"><button class="sm" data-s2593="${esc(x.sec)}" title="${hid?'Ver':'Ocultar'} los renglones" style="margin-right:8px">${hid?'▸ Ver':'▾ Ocultar'}</button>${esc(x.sec)}</td></tr>`;continue}
    const k=x.k,cv=c[k],pv=p?p[k]:undefined,dv=x.d?(x.d.startsWith('ss')?SB[x.d]:D[x.d]):undefined,df=p&&!x.pct?pv-cv:null,bad=df!==null&&Math.abs(df)>=1000;if(bad)nv++;
    const ac=!x.pct&&!NOAC.has(k),aI=ac?acu(AB,R.borr,k):0,aP=ac?acu(PB,R.pres,k):0,aIP=ac?acu(PB,R.borr,k):0,aD=ac&&PB.length?aP-aIP:null,badA=aD!==null&&Math.abs(aD)>=1000;if(badA)nva++;
    if(hid)continue;
    if(SOLO&&!x.tot&&!bad&&!badA&&!SIEMPRE.has(k)&&!(+cv)&&!(+pv)&&!aI&&!(B.man['c'+k]!==undefined&&B.man['c'+k]!==null)){nh++;continue}
    const f=x.pct?fp:fm,man=B.man['c'+k]!==undefined&&B.man['c'+k]!==null,ex=ex2593(x,dv,man),fu=fuente(k);
    const goIn=(f,t)=>`<input class="v" data-go="${f}" data-b="${b}" value="${(S.bims[b].go||{})[f]?NF.format(S.bims[b].go[f]):''}" placeholder="$0" style="width:130px" title="${t}">`;
    const info=k===37?goIn('pais','Ganancias ocasionales obtenidas en el país en el bimestre (también van a la casilla 106 del ICA)'):k===38?goIn('ext','Ganancias ocasionales obtenidas en el exterior en el bimestre'):k===58?`<input class="v" data-iv="inc" data-b="${b}" data-incq="1" value="${I.inc[b]!==undefined?NF.format(I.inc[b]):''}" placeholder="$0" style="width:130px" title="Ingresos brutos gravados con impuesto al consumo del bimestre">`
      :`<b>${f(cv)}</b>`;
    h+=`<tr${x.tot?' class="tot"':''} title="${esc((x.cas??k)+' · '+x.l+'. '+ex)}"><td class="cas">${esc(x.cas??k)}</td><td class="c2593">${esc(cort2593(x))}</td><td class="n">${info}${man?`<small class="legend" style="display:block">ajustado a mano · <a href="#" data-unman="${esc(String(k))}" title="Borra el ajuste manual y vuelve al valor automático">volver a automático</a></small>`:fu?`<small class="legend" style="display:block">${esc(fu)}</small>`:''}</td>
    <td class="n" title="Valor leído del PDF del formulario presentado">${p?f(pv):''}</td><td class="n${bad?' dif':''}">${df===null?'':fm(df)}</td>
    <td class="n alt">${ac?fm(aI):''}</td><td class="n alt">${ac&&PB.length?fm(aP):''}</td><td class="n${badA?' dif':' alt'}">${aD===null?'':fm(aD)}</td>
    <td>${x.ro?`<div class="n legend" title="${esc(fx2593(k))}">${esc(fx2593(k)||'Calculada')}</div>`:cell(cv,B.man['c'+k],k,'man',x.pct,'')}</td></tr>`}
  $('#t2593').innerHTML=`<tr><td colspan="9" style="border:0;padding:0 0 6px"><button class="sm" data-s2593all="1">Ocultar todos los títulos</button> <button class="sm" data-s2593all="0">Ver todos los renglones</button> <button class="sm${SOLO?' pri':''}" data-s2593solo="1">${SOLO?'Ver todas las casillas':'Ver solo casillas con valor o variación'}</button> <span id="v2593res" class="note" style="margin-left:10px"></span></td></tr>`+h+(nh?`<tr><td colspan="9" class="legend">${nh} casillas en $0 ocultas.</td></tr>`:'');
  res2593(b,c,p,PB);
  const vb2=$('#v2593res');if(vb2)vb2.innerHTML=(!p?'Bimestre sin formulario presentado: cargue el PDF para ver la variación del bimestre. ':nv?`<b class="dif">${nv} casillas con variación en el bimestre.</b> `:'<b>Bimestre sin variaciones.</b> ')+(PB.length?(nva?`<b class="dif">${nva} con variación en el acumulado</b> (${PB.length} bimestres presentados).`:`Acumulado sin variaciones (${PB.length} bimestres presentados).`):'')}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.incq){const v=parseN(t.value);if(v!==undefined&&v&&IV().q.inc!=='si'){IV().q.inc='si';persist();render()}return}
  if(t.dataset.ivsfa2593){const v=parseN(t.value);IV().sfa=v===undefined?0:r(v);persist();render()}});
function s2593H(){try{return JSON.parse(localStorage.getItem('rst-2593h')||'[]')}catch(e){return[]}}
function s2593Set(a){try{localStorage.setItem('rst-2593h',JSON.stringify(a))}catch(e){}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-s2593solo]');if(!t)return;try{localStorage.setItem('rst-2593solo',s2593Solo()?'':'1')}catch(x){}render2593()});
function s2593Solo(){try{return localStorage.getItem('rst-2593solo')!==''}catch(e){return true}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-s2593],[data-s2593all]');if(!b)return;
  if(b.dataset.s2593all!==undefined)s2593Set(b.dataset.s2593all==='1'?rows2593().filter(x=>x.sec).map(x=>x.sec):[]);
  else{const a=s2593H(),k=b.dataset.s2593,i=a.indexOf(k);if(i<0)a.push(k);else a.splice(i,1);s2593Set(a)}render2593()});
/* Acumulado del borrador: el ICA se calcula sobre los ingresos netos acumulados, como en el 260 */
function acuBorr(bims){const o={},sum=k=>bims.reduce((a,b)=>a+(+R.dian[b][k]||0),0);
  const keys=new Set();bims.forEach(b=>Object.keys(R.dian[b]).forEach(k=>keys.add(k)));keys.forEach(k=>o[k]=sum(k));
  if(!bims.length)return o;
  const base=mx(sum(84)-sum(85)-sum(86)-sum(87)-sum(88)-sum(89));o[90]=base;let ica=0;
  S.cfg.acts.forEach((a,i)=>{const g=r(base*(+a.pct||0)/100);o['a'+i+'_92']=g;const t=r(g*(+a.tar||0)/1000);o['a'+i+'_94']=t;ica+=t});
  o[95]=ica;o[97]=mx(ica-o[96]);o[99]=mx(o[97]-o[98]);o[101]=o[99]-o[100];o[104]=mx(o[99]+o[102]-o[100]-o[103]);o[105]=mx(o[100]+o[103]-o[99]-o[102]);
  o[43]=o[99];o[44]=mx(o[42]-o[43]);o[49]=o[44]-o[47];o[53]=o[49]-o[50]-o[51]-o[52];
  o[56]=mx(o[49]+o[54]-o[50]-o[51]-o[52]-o[55]);o[57]=mx(o[50]+o[51]+o[52]+o[55]-o[49]-o[54]);
  o[76]=o[104];o[77]=o[56];o.tot=o[76]+o[77]+o[78]+o[79];return o}
function renderCmp(){const L=[['Ingresos (39)',b=>bimDian(b).ing,39],['IVA generado (66)',b=>bimDian(b).iva,66],['IVA descontable (67)',b=>bimDian(b).ivac,67],['Anticipo SIMPLE (42)',b=>R.dian[b][42],42],['ICA (99)',b=>R.dian[b][99],99],['Pensión (45)',b=>R.dian[b][45],45],['Total pagado 490',b=>R.dian[b].tot,'tot']];
  const al=[];let maxv=1;const BB=[1,2,3,4,5,6];
  for(const b of BB){const p=R.pres[b];maxv=Math.max(maxv,bimDian(b).ing,p?p[39]:0)}
  let h=`<tr><th rowspan="2" class="stk">Cas.</th><th rowspan="2" class="stk2">Concepto (formulario 2593)</th>${BB.map(b=>`<th colspan="3" class="grp${b%2?' alt':''}">Bimestre ${b} · ${MES[2*b-1]}–${MES[2*b]}${R.pres[b]?'':' <small>(sin presentar)</small>'}</th>`).join('')}<th colspan="3" class="grp acu">Acumulado</th></tr>
  <tr>${[1,2,3,4,5,6,7].map(b=>{const c=b===7?' acu':b%2?' alt':'';return `<th class="n g0${c}">Presentado</th><th class="n${c}">DIAN</th><th class="n${c}">Dif.</th>`}).join('')}</tr>`;
  const AT=acuBorr(BB),AP=acuBorr(BB.filter(b=>R.pres[b]));
  for(const x of rows2593()){if(x.sec){h+=`<tr class="sec"><td class="stk">&nbsp;</td><td class="stk2">${esc(x.sec)}</td><td colspan="21"></td></tr>`;continue}
    const k=x.k,f=x.pct?fp:fm;let sp=0,sd=0,sdp=0,np=0;
    h+=`<tr${x.tot?' class="tot"':''}><td class="cas stk">${esc(x.cas??k)}</td><td class="stk2">${esc(x.l)}</td>`;
    for(const b of BB){const p=R.pres[b],a=R.dian[b][k],q=p?p[k]:null,d=q===null||x.pct?null:q-a,bad=d!==null&&Math.abs(d)>=1000,c=b%2?' alt':'';
      if(!x.pct){sd+=a;if(q!==null){sp+=q;sdp+=a;np++}}
      if(bad)al.push(`Bimestre ${b} · casilla ${x.cas??k} ${x.l}: presentado ${fm(q)} frente a DIAN ${fm(a)} (diferencia ${fm(d)}).`);
      h+=`<td class="n g0${c}">${q===null?'—':f(q)}</td><td class="n${c}">${f(a)}</td><td class="n${bad?' dif':c}">${d===null?'':fm(d)}</td>`}
    if(!x.pct){sd=AT[k]??sd;sdp=AP[k]??sdp}
    const dA=np&&!x.pct?sp-sdp:null,badA=dA!==null&&Math.abs(dA)>=1000;
    h+=x.pct?`<td class="n g0 acu"></td><td class="n acu"></td><td class="n acu"></td></tr>`:`<td class="n g0 acu"><b>${np?fm(sp):'—'}</b></td><td class="n acu"><b>${fm(sd)}</b></td><td class="n${badA?' dif':' acu'}"><b>${dA===null?'':fm(dA)}</b></td></tr>`}
  h+=`<tr><td colspan="23" class="legend">Dif. = Presentado − DIAN. DIAN es el borrador calculado con Informe DIAN, seguridad social, IVA e INC y los ajustes manuales. La diferencia acumulada compara solo los bimestres presentados. En el Acumulado, el ICA del borrador se calcula sobre los ingresos netos acumulados (como en el 260), sin el piso en cero de cada bimestre.</td></tr>`;
  $('#tcmp').innerHTML=h;
  const npres=[1,2,3,4,5,6].filter(b=>R.pres[b]).length;
  $('#alerts').innerHTML=npres?(al.length?`<div class="box pink"><b>${al.length} diferencias encontradas</b><ul>${al.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:`<div class="box"><b>Sin diferencias</b> entre Informe DIAN y los bimestres presentados.</div>`):`<div class="box">Aún no hay bimestres con valores presentados. Digítelos en la pestaña Formulario 2593, columna Presentado.</div>`;
  $('#bars').innerHTML=[1,2,3,4,5,6].map(b=>{const a=bimDian(b).ing,p=R.pres[b]?R.pres[b][39]:0;return `<div class="bar"><span>Bim. ${b}</span><span><i style="width:${(a/maxv*100).toFixed(1)}%"></i><i class="p" style="width:${(p/maxv*100).toFixed(1)}%;margin-top:3px"></i></span><span class="n">${fm(a)}<br>${R.pres[b]?fm(p):'—'}</span></div>`}).join('');
  let g=0,d=0,e=0;for(let b=1;b<=6;b++){const s=R.pres[b]||R.borr[b];g+=s[66];d+=s[67];}
  $('#tiva').innerHTML=`<tr><th>Concepto</th><th class="n">Valor</th></tr><tr><td>IVA generado del año (66)</td><td class="n">${fm(g)}</td></tr><tr><td>IVA descontable del año (67)</td><td class="n">${fm(d)}</td></tr><tr class="tot"><td>${g-d>=0?'Saldo a pagar estimado':'Saldo a favor estimado'}</td><td class="n">${fm(Math.abs(g-d))}</td></tr>`}
function render260(){const c=A.c;$('#fuente').value=S.fuente;
  $('#fuentes').textContent='Bimestres usados: '+[1,2,3,4,5,6].map(b=>`B${b} ${A.used[b]}`).join(' · ');
  let h=`<tr><th>Cas.</th><th>Concepto</th><th class="n">Valor</th></tr>`;
  for(const x of rows260()){if(!x.sec&&isRO260(x.k))x.ro=1;if(x.sec){h+=`<tr class="sec"><td colspan="3">${esc(x.sec)}</td></tr>`;continue}
    const k=x.k;h+=`<tr${x.tot?' class="tot"':''}><td class="cas">${esc(x.cas??k)}</td><td>${esc(x.l)}</td><td>${x.ro?`<div class="n"><b>${(x.pct?fp:fm)(c[k])}</b></div>`:cell(c[k],S.a260['c'+k],k,'a260',x.pct,x.pct?fp(c[k]):fm(c[k]))}</td></tr>`}
  $('#t260').innerHTML=h}

/* Explicaciones del 2593 al pasar el mouse por el concepto (art. 908 y 910 E.T.; formulario 2593 DIAN) */
const EXS2593={'Ingresos del bimestre':'Ingresos brutos ordinarios y extraordinarios del bimestre, sin ganancias ocasionales. Definen el rango y la tarifa del anticipo.',
 'Liquidación anticipo bimestral componente SIMPLE nacional':'Anticipo del impuesto unificado: ingresos netos por la tarifa del grupo, menos el ICA consolidado que se paga en el mismo formulario.',
 'Descuentos':'Aportes a pensión del empleador que se descuentan del anticipo (par. 4 art. 903 E.T.). No pueden superar el anticipo del componente nacional.',
 'Valor a pagar o excedente anticipo SIMPLE':'Lo que queda por pagar del anticipo después de retenciones previas, excedentes y saldo a favor del año anterior.',
 'Impuesto nacional al consumo de comidas y bebidas':'Solo para expendio de comidas y bebidas (grupo 3): 8% de los ingresos gravados con INC, que se paga en el anticipo.',
 'Impuesto sobre las ventas':'El IVA del SIMPLE se paga en cada anticipo bimestral y se consolida en la declaración anual de IVA (formulario 300).',
 'Hoja 2':'ICA consolidado del municipio: ingresos gravables por la tarifa por mil de cada actividad. Se paga dentro del SIMPLE.',
 'Valores a pagar':'Resumen de lo que se paga con el recibo 490: ICA, anticipo SIMPLE, INC e IVA.'};
const EX2593={36:'Tarifa consolidada del grupo según el rango de ingresos brutos bimestrales en UVT (art. 908 E.T.).',37:'Ganancias ocasionales en el país: no suman a los ingresos del anticipo.',
 39:'Suma de los ingresos brutos del bimestre (casillas 26 a 35).',40:'Persona natural: aportes propios a pensión y salud, ingresos no constitutivos de renta. Salen de la PILA.',41:'Ingresos brutos menos ingresos no constitutivos.',
 42:'Anticipo bruto: tarifa (36) por ingresos netos (41).',43:'ICA consolidado del bimestre (casilla 99), que se resta porque se paga aparte en la hoja 2.',44:'Anticipo del componente nacional: 42 menos 43.',
 45:'Aportes a pensión a cargo del empleador pagados en el bimestre (PILA). Se descuentan del anticipo.',46:'Exceso de aportes del bimestre anterior que no se pudo descontar.',47:'Aportes que sí se descuentan: hasta el valor de la casilla 44.',
 48:'Aportes que no se alcanzaron a descontar; pasan al bimestre siguiente.',49:'Anticipo neto: 44 menos 47.',52:'Saldo a favor de la declaración anual SIMPLE del año anterior que se imputa.',
 56:'Valor a pagar del anticipo SIMPLE en este bimestre.',57:'Excedente del anticipo que pasa al bimestre siguiente.',
 66:'IVA de las facturas de venta del bimestre, menos notas crédito (Informe DIAN).',67:'IVA de las compras con factura electrónica que da derecho a descuento (Informe DIAN).',
 68:'Saldo a favor de IVA de la declaración anual del año anterior. Solo en el bimestre 1.',69:'Excedente de IVA del bimestre anterior (casilla 75).',
 70:'ReteIVA que le practicaron los clientes en el bimestre. Sale de Codificar facturas (tarifa o valor por factura), de la hoja IVA o del Informe DIAN. Confírmela con los certificados.',
 71:'Saldo de IVA: generado menos descontables, saldos a favor y retenciones.',74:'IVA a pagar en este anticipo.',75:'Excedente de IVA que pasa al bimestre siguiente.',
 84:'Ingresos del bimestre en el municipio, base del ICA.',90:'Ingresos gravables en el municipio después de devoluciones, exportaciones y exclusiones.',95:'Suma del ICA de todas las actividades.',
 99:'ICA consolidado del bimestre que se resta en la casilla 43.',104:'ICA a pagar al municipio en este bimestre.','tot':'Total que se paga con el recibo oficial de pago 490.'};
function ex2593(x,dv,man){const k=x.k,b=[EX2593[k]||EX2593[x.cas]||''];const fx=fx2593(k);if(fx)b.push('Cálculo: '+fx+'.');
  if(dv!==undefined)b.push('Valor tomado de la información DIAN o PILA: '+fm(dv)+'.');if(man)b.push('Tiene ajuste manual: la INFO DIAN muestra el valor escrito.');
  return b.filter(Boolean).join(' ')||x.l}

/* Resumen arriba del 2593: lo que se paga con el recibo 490, INFO DIAN frente a lo presentado */
function res2593(b,c,p,PB){const el=$('#r2593');if(!el)return;const it=[['Anticipo SIMPLE',56],['IVA',74],['ICA',104],['Impuesto al consumo',64]];
  const card=(n,v,pv,tot)=>{const d=p?pv-v:null,bad=d!==null&&Math.abs(d)>=1000;return `<div class="rc${tot?' tot':''}"><small>${n}</small><b>${fm(v)}</b><span>${p?`Presentado ${fm(pv)} · <span class="${bad?'dif':''}" style="display:inline">variación ${fm(d)}</span>`:'Sin presentado cargado'}</span></div>`};
  let tv=0,tp=0;const h=it.map(([n,k])=>{const v=+c[k]||0,pv=p?+p[k]||0:0;tv+=v;tp+=pv;return card(n,v,pv)}).join('');
  if(c.tot!==undefined)tv=+c.tot||0;if(p&&p.tot!==undefined)tp=+p.tot||0;let acc='';if(PB&&PB.length){let aI=0,aP=0;for(const i of PB){aI+=+(R.borr[i].tot||0);aP+=+(R.pres[i].tot||0)}const d=aP-aI,bad=Math.abs(d)>=1000;
    acc=`<div class="rc tot"><small>Variación acumulada · ${PB.length} bimestres presentados</small><b class="${bad?'dif':''}">${fm(d)}</b><span>Presentado ${fm(aP)} · INFO DIAN ${fm(aI)}</span></div>`}
  el.innerHTML=card(`Total recibo 490 · bimestre ${b}`,tv,tp,1)+acc+h}
/* nombres cortos de las filas; el nombre completo sale al pasar el mouse */
const CORTO2593={36:'Tarifa SIMPLE',37:'Ganancias ocasionales país',38:'Ganancias ocasionales exterior',39:'Ingresos brutos',40:'Ingresos no constitutivos (PN)',41:'Ingresos netos',
 42:'Anticipo SIMPLE bruto',43:'ICA consolidado',44:'Anticipo componente nacional',45:'Pensión empleador',46:'Excedente aportes anterior',47:'Aportes descontables',48:'Exceso de aportes',
 49:'Anticipo neto',50:'Retenciones antes del SIMPLE',51:'Excedente anticipo anterior',52:'Saldo a favor año anterior',53:'Saldo anticipo',54:'Intereses de mora',55:'Pagos anteriores',
 56:'A pagar anticipo SIMPLE',57:'Excedente anticipo',58:'Ingresos con INC',59:'INC 8%',60:'Excedente INC anterior',61:'Saldo INC',64:'A pagar INC',65:'Excedente INC',
 66:'IVA generado',67:'IVA descontable',68:'Saldo a favor IVA año anterior',69:'Excedente IVA anterior',70:'ReteIVA practicada',71:'Saldo IVA',74:'A pagar IVA',75:'Excedente IVA',
 84:'Ingresos en el municipio',85:'Devoluciones y descuentos',86:'Exportaciones',87:'Venta de activos fijos',88:'Excluidos y no sujetos',89:'Otros exentos',90:'Ingresos gravables ICA',
 95:'ICA total',96:'Exención ICA',97:'Saldo a cargo ICA',98:'Otros beneficios ICA',99:'Componente ICA',100:'Retenciones ICA previas',104:'A pagar ICA',105:'Saldo a favor ICA',106:'Ganancias ocasionales municipio',
 76:'Pago ICA',77:'Pago anticipo SIMPLE',78:'Pago INC',79:'Pago IVA',tot:'Total a pagar (490)'};
function cort2593(x){const k=x.k;if(CORTO2593[k])return CORTO2593[k];const g=GR[S.cfg.grupo];if(g&&k===g.p)return'Ingresos país';if(g&&k===g.e)return'Ingresos exterior';
  const m=String(k).match(/^a(\d+)_(92|94)$/);if(m){const a=S.cfg.acts[+m[1]];return`Act. ${+m[1]+1} · ${m[2]==='92'?'ingresos':'ICA'}${a?' · '+a.ciiu:''}`}return x.l}

document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-unman]');if(!a)return;e.preventDefault();const B=S.bims[S.bim];if(B&&B.man){delete B.man['c'+a.dataset.unman];persist();render()}});

document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.go)return;const B=S.bims[+t.dataset.b];if(!B)return;const v=parseN(t.value),g=B.go||(B.go={});if(v===undefined||!v)delete g[t.dataset.go];else g[t.dataset.go]=r(v);persist();render()});

/* quitar una carga del listado (por ejemplo, un listado de otro NIT cargado por error) */
function quitarCarga(c){const d=DX(),n0=d.docs.length;d.docs=d.docs.filter(x=>x.c!==c);d.keys=d.docs.map(x=>x.k).concat(d.legKeys||[]);d.cargas=d.cargas.filter(x=>x.c!==c);d.filas=d.docs.length+(d.legKeys?d.legKeys.length:0);rebuildDian();return n0-d.docs.length}
function renderCargas(){const v=$('#v-dian');if(!v||VIEW!=='dian'||!S||!S.dian)return;const d=DX();let b=$('#cargbox');if(!b){v.insertAdjacentHTML('beforeend','<div class="box" id="cargbox" style="max-width:1100px;margin-top:16px"></div>');b=$('#cargbox')}
  const L=(d.cargas||[]).map(c=>({c,n:d.docs.filter(x=>x.c===c.c).length})).filter(x=>x.n);
  b.innerHTML=`<h3 style="margin-top:0">Cargas del listado DIAN</h3><p class="note">Si cargó por error un listado de otra empresa o persona, quítelo aquí: se borran solo los documentos de esa carga.</p>`+(L.length?`<div class="scroll"><table><tr><th>Carga</th><th>Fecha</th><th>Archivo</th><th class="n">Documentos</th><th></th></tr>${L.map(x=>`<tr><td>${x.c.c}</td><td>${esc(x.c.en)}</td><td>${esc(x.c.fuente)}</td><td class="n">${x.n}</td><td><button class="sm" data-qcarga="${x.c.c}">Quitar</button></td></tr>`).join('')}</table></div>`:'<p class="legend">No hay cargas.</p>')+'<p class="note" id="cargmsg"></p>'}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-qcarga]');if(!b)return;const c=+b.dataset.qcarga,d=DX(),n=d.docs.filter(x=>x.c===c).length;
  if(!(await ask(`¿Quitar la carga ${c} del listado DIAN (${n} documentos)? Los XML ya cargados no se borran.`)))return;const q=quitarCarga(c);persist();render();renderCargas();const m=$('#cargmsg');if(m)m.textContent=`Se quitaron ${q} documentos de la carga ${c}.`});
setTimeout(()=>{const o=window.renderNav;if(typeof o==='function')window.renderNav=function(...a){const r=o.apply(this,a);try{renderCargas()}catch(e){}return r}},0);

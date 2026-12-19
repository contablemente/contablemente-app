/* Tarea 67: certificado de existencia y representación legal (Cámara de Comercio).
   Se lee el PDF, se guardan los datos en la Ficha (FICHA.ccb) y el archivo en la carpeta del cliente en Drive.
   Vigencia del certificado: días desde la expedición (30 por defecto, el plazo que suelen exigir bancos y entidades;
   se puede cambiar). Renovación de la matrícula: dentro de los tres primeros meses de cada año (art. 33 Código de Comercio). */
const CCBMES={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
function ccbFecha(s){s=String(s||'').toLowerCase();let m;const iso=(y,mo,d)=>(+y>1990&&+mo>=1&&+mo<=12&&+d>=1&&+d<=31)?`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`:'';
  if((m=s.match(/(\d{1,2})\s+de\s+([a-z]+)\s+(?:de|del)\s+(\d{4})/))&&CCBMES[m[2]])return iso(m[3],CCBMES[m[2]],m[1]);
  if((m=s.match(/([a-z]+)\s+(\d{1,2})\s+(?:de|del)\s+(\d{4})/))&&CCBMES[m[1]])return iso(m[3],CCBMES[m[1]],m[2]);
  if(m=s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/))return iso(m[1],m[2],m[3]);
  if(m=s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))return iso(m[3],m[2],m[1]);return''}
function ccbParse(t){const T=String(t||'').replace(/\s+/g,' '),o={};let m;
  const tras=(re,n)=>{const r=T.match(re);return r?T.slice(r.index+r[0].length,r.index+r[0].length+(n||60)):''};
  o.exp=ccbFecha(tras(/fecha\s*(?:de\s*)?expedici[oó]n\s*:?/i))||ccbFecha(tras(/expedido\s*(?:el|en)?\s*:?/i));
  if(m=T.match(/(?:[uú]ltimo\s+a[ñn]o\s+renovado|a[ñn]o\s+(?:de\s+)?renovaci[oó]n|a[ñn]o\s+renovado)\s*:?\s*(\d{4})/i))o.renov=+m[1];
  else{const f=ccbFecha(tras(/fecha\s*(?:de\s*)?renovaci[oó]n\s*:?/i));if(f)o.renov=+f.slice(0,4)}
  if(m=T.match(/matr[ií]cula\s*(?:mercantil)?\s*(?:no\.?|n[uú]mero|nro\.?)?\s*:?\s*([\d.\-]{3,})/i))o.mat=m[1].replace(/\D/g,'');
  if(m=T.match(/nit\s*(?:no\.?|n[uú]mero)?\s*:?\s*([\d.]{6,})/i))o.nit=m[1].replace(/\D/g,'');
  if(m=T.match(/(c[aá]mara de comercio de [a-záéíóúñ ]{3,40}?)(?=\s+(?:certifica|el secretario|la secretaria|fecha|c[oó]digo|nombre|raz[oó]n|nit|matr|\d|$))/i))o.camara=m[1].replace(/\s+/g,' ').trim();
  if(/cancelad[ao]/i.test(T)&&/matr[ií]cula\s+cancelada|estado\s*:?\s*cancelad/i.test(T))o.cancelada=1;
  return o}
async function ccbTexto(f){if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}
  const d=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;let t='';for(let p=1;p<=Math.min(d.numPages,6);p++)t+=' '+(await (await d.getPage(p)).getTextContent()).items.map(i=>i.str).join(' ');return t}
const ccbDias=()=>+((FICHA.ccb&&FICHA.ccb.dias)||30);
function ccbEstado(){const C=FICHA.ccb,hoy=new Date(),y=hoy.getFullYear();if(!C||!C.exp){const pn=S&&S.cfg&&S.cfg.tipo==='PN';return{ok:false,t:'Sin certificado',n:pn?'Persona natural: aplica solo si está matriculada como comerciante':'Cárguelo en Configuración › Documentos legales',w:!pn,sin:true}}
  const dias=Math.floor((hoy-new Date(C.exp+'T00:00:00'))/864e5),vig=dias<=ccbDias(),venceRen=hoy>new Date(y,2,31,23,59),sinRen=C.renov&&C.renov<y&&venceRen;
  const n=[`Expedido el ${C.exp.split('-').reverse().join('/')} (hace ${dias} ${dias===1?'día':'días'})`];if(C.renov)n.push(`renovado ${C.renov}`);if(sinRen)n.push(`matrícula sin renovar ${y}`);if(C.cancelada)n.push('matrícula cancelada');
  return{ok:vig&&!sinRen&&!C.cancelada,t:C.cancelada?'Matrícula cancelada':!vig?'Certificado vencido':sinRen?'Falta renovar':'Vigente',n:n.join(' · '),w:!vig||!!sinRen||!!C.cancelada,dias}}
function renderCcb(){const b=$('#ccbbox');if(!b||!S||!S.cfg)return;const C=FICHA.ccb||{},E=ccbEstado();
  b.innerHTML=`<h3 style="margin-top:0">Certificado de Cámara de Comercio</h3>
  <p class="note">Cargue el certificado de existencia y representación legal (o de matrícula mercantil) en PDF. La app lee la fecha de expedición y el último año renovado, y avisa en el panel de control si está vigente.</p>
  <div class="row"><label class="sm" style="font-weight:700">Cargar certificado en PDF <input type="file" id="ccbpdf" accept=".pdf"></label>${C.url?`<a class="btn" href="${esc(C.url)}" target="_blank" rel="noopener">Abrir en Drive</a>`:''}${C.exp?'<button class="sm" id="ccbdel">Quitar certificado</button>':''}</div>
  <div class="form" style="max-width:1100px;margin-top:10px"><label>Fecha de expedición<input type="date" data-ccb="exp" value="${esc(C.exp||'')}"></label><label>Último año renovado<input data-ccb="renov" inputmode="numeric" value="${esc(C.renov||'')}" placeholder="${new Date().getFullYear()}"></label>
    <label>Matrícula mercantil<input data-ccb="mat" value="${esc(C.mat||'')}"></label><label>Vigencia del certificado (días)<input data-ccb="dias" inputmode="numeric" value="${esc(ccbDias())}"></label></div>
  <p class="note${E.w?' dif':''}" id="ccbmsg">${esc(E.sin?'Aún no hay certificado cargado.':E.t+': '+E.n+'.')}${C.archivo?' Archivo: '+esc(C.archivo)+'.':''}</p>`}
async function ccbSubir(f){const m=$('#ccbmsg');m.textContent='Leyendo el certificado…';let o={};
  try{o=ccbParse(await ccbTexto(f))}catch(e){m.textContent='No se pudo leer el PDF (si está escaneado, escriba la fecha de expedición y el año renovado a mano).'}
  if(o.nit&&S.cfg.nit&&!o.nit.startsWith(String(S.cfg.nit))&&!String(S.cfg.nit).startsWith(o.nit.slice(0,9))){m.textContent=`Este certificado es del NIT ${o.nit}, no de la empresa abierta (${S.cfg.nit}).`;return}
  const C=FICHA.ccb=Object.assign({},FICHA.ccb||{},{exp:o.exp||'',renov:o.renov||'',mat:o.mat||(FICHA.ccb||{}).mat||'',camara:o.camara||'',cancelada:o.cancelada||0,archivo:f.name,at:Date.now()});saveFicha();
  let drive='';try{const mcp=await claude.use('mcp');if(mcp){m.textContent='Guardando el PDF en la carpeta del cliente en Drive…';let cli=driveId(FICHA.drive);
      if(!cli){const raiz=await driveCarpeta(mcp,'Empresas Contablemente');cli=await driveCarpeta(mcp,S.cfg.razon,raiz);FICHA.drive='https://drive.google.com/drive/folders/'+cli}
      const sub=await driveCarpeta(mcp,'Documentos legales',cli),b64=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(f)});
      const r=await mcp.callTool('Google Drive','create_file',{title:`Cámara de Comercio ${S.cfg.razon} ${C.exp||new Date().toISOString().slice(0,10)}.pdf`,parentId:sub,contentMimeType:'application/pdf',base64Content:b64,disableConversionToGoogleType:true},{cache:false});
      const p=r.payload||{};if(/^https:\/\//.test(p.viewUrl||''))C.url=p.viewUrl;drive=' Guardado en Drive (Documentos legales).';saveFicha()}}catch(e){drive=' No se pudo guardar en Drive; los datos sí quedaron en la ficha.'}
  renderCcb();const E=ccbEstado();$('#ccbmsg').textContent=(C.exp?`${E.t}: ${E.n}.`:'No encontré la fecha de expedición: escríbala a mano.')+drive;if(typeof renderPanel==='function')renderPanel()}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ccbpdf'){if(t.files[0])ccbSubir(t.files[0]);t.value='';return}
  if(t.dataset&&t.dataset.ccb){const C=FICHA.ccb||(FICHA.ccb={}),k=t.dataset.ccb,v=t.value.trim();C[k]=k==='renov'||k==='dias'?(+v.replace(/\D/g,'')||''):v;saveFicha();renderCcb()}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#ccbdel');if(!b)return;if(typeof ask==='function'&&!(await ask('¿Quitar los datos del certificado de la ficha? El PDF en Drive no se borra.')))return;delete FICHA.ccb;saveFicha();renderCcb()});
{const o=window.renderFicha;if(typeof o==='function')window.renderFicha=function(...a){const r=o.apply(this,a);try{renderCcb()}catch(e){}return r}}
/* tarjeta del panel de control */
{const o=window.renderPanel;if(typeof o==='function')window.renderPanel=function(...a){const r=o.apply(this,a);try{const pc=$('#pcards');if(pc&&VIEW==='inicio'&&!pc.querySelector('.ccbcard')){const E=ccbEstado();
  pc.insertAdjacentHTML('beforeend',`<a class="pc ccbcard${E.w?' warn':''}" href="${lnk('docleg')}"><span>Cámara de Comercio</span><b>${esc(E.t)}</b><small>${esc(E.n)}</small></a>`)}}catch(e){}return r}}

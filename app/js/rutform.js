/* Contablemente App · R1a (16-dic-2026): crear empresa desde el RUT (formulario 001 de la DIAN) con confirmación.
   - Lee el RUT con la lectura que ya existía en base.js (reparada): texto del PDF con posiciones, por número de casilla.
     Si el PDF no tiene texto (escaneado), lo lee Claude a partir de imágenes de las hojas. Siempre muestra la confirmación.
   - Nunca guarda solo: el formulario muestra cada campo, su casilla y el valor leído, editable. Guarda al pulsar "Confirmar y crear".
   - Correo de facturación electrónica (cfg.mailFE) obligatorio al crear.
   - Si el NIT ya existe: no crea otra empresa; muestra las diferencias campo por campo y cambia solo lo confirmado.
   - ficha.rutF: campos tomados del RUT; ficha.rutMan: campos del RUT cambiados a mano.
   - Representante legal en un solo par (cfg.rlNombre, cfg.rlNum, cfg.rlTipo). Al guardar también se escriben ficha.rlNom y ficha.rlDoc. */
const RUTC=[
  {k:'nit',cas:'5',lbl:'NIT (sin DV)',v:o=>o.nit,num:1},
  {k:'dv',cas:'6',lbl:'DV',v:o=>o.dv,num:1},
  {k:'tipo',cas:'24',lbl:'Tipo de contribuyente',v:o=>o.tipo?(o.pn?'PN':'PJ'):'',sel:()=>[['PJ','Persona jurídica'],['PN','Persona natural']]},
  {k:'razon',cas:'35 (natural: 31 a 34)',lbl:'Razón social o nombre',v:o=>o.razon?String(o.razon).toUpperCase():''},
  {k:'munCod',cas:'39 y 40',lbl:'Ciudad o municipio (código DANE)',v:o=>o.divipola||'',mun:1},
  {k:'dir',cas:'41',lbl:'Dirección principal',v:o=>o.dir,fi:1},
  {k:'mail',cas:'42',lbl:'Correo electrónico',v:o=>o.mail,fi:1,mail:1},
  {k:'tel',cas:'44 (o 45)',lbl:'Teléfono',v:o=>o.tel||o.tel2,fi:1},
  {k:'ciiu',cas:'46',lbl:'Actividad principal',v:o=>o.c46,num:1},
  {k:'ciiu2',cas:'48',lbl:'Actividad secundaria',v:o=>o.c48,num:1},
  {k:'ciiu3',cas:'50 (1)',lbl:'Otra actividad 1',v:o=>o.c50a,num:1},
  {k:'ciiu4',cas:'50 (2)',lbl:'Otra actividad 2',v:o=>o.c50b,num:1},
  {k:'rlTipo',cas:'100',lbl:'Representante legal: tipo de documento',v:o=>o.rlNum?o.rlTipo:'',sel:()=>Object.values(TIPOS).map(t=>[t,t])},
  {k:'rlNum',cas:'101',lbl:'Representante legal: número',v:o=>o.rlNum,num:1},
  {k:'rlNombre',cas:'104 a 107',lbl:'Representante legal: nombre',v:o=>o.rlNombre?String(o.rlNombre).toUpperCase():''}];
/* clave de la marca en la Ficha (data-cfg / data-fi del formulario de la Ficha) */
const RUTMK={rlNombre:'rlNom',rlNum:'rlDoc'};
const rcMk=k=>RUTMK[k]||k;
const rcN=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
const rcIgual=(c,a,b)=>c.num?String(a??'').replace(/\D/g,'')===String(b??'').replace(/\D/g,''):rcN(a)===rcN(b);
const rcEmailOk=v=>/^[^\s@{}()]+@[^\s@{}()]+\.[^\s@{}()]+$/.test(String(v||'').trim());
const rcMunNom=c=>c?((typeof MUNMAP!=='undefined'&&MUNMAP[c])||'')+(c?` (${c})`:''):'';
let RC={o:null,leido:{},fuente:'',estado:'',dif:null};
/* R1b: códigos retirados de la casilla 53 y su equivalente vigente ('' = sin equivalente) */
const RUTRET={'11':'48','12':'49','24':'26','37':'52','38':'52','34':''};
/* qué mostrar y qué marcar: leídos del RUT (marcados), guardados antes (marcados), retirados (sin marcar, con su equivalente propuesto sin marcar) */
function rcRespPlan(leidos,actuales,completa){const L=Object.keys(typeof RESP!=='undefined'?RESP:{}),leid=[...new Set((leidos||[]).map(String))],act=new Set((actuales||[]).map(String)),M=new Map();
  const add=(c,x)=>{const o=M.get(c)||{c,nom:(typeof RESP!=='undefined'&&RESP[c])||'',marcado:false,aviso:'',tipo:''};Object.assign(o,x);M.set(c,o);return o};
  if(completa)for(const c of L)add(c,{marcado:act.has(c)});
  for(const c of act)add(c,{marcado:true,aviso:L.includes(c)||RUTRET.hasOwnProperty(c)?'':`Código ${c} no está en la lista`,tipo:L.includes(c)?'':'nolista'});
  for(const c of leid){if(RUTRET.hasOwnProperty(c)){const eq=RUTRET[c];add(c,{marcado:act.has(c),aviso:eq?`Código ${c} retirado; equivale a ${eq}`:`Código ${c} retirado, sin equivalente`,tipo:'retirado'});
      if(eq){const e=M.get(eq);add(eq,{marcado:act.has(eq)||leid.includes(eq)&&!RUTRET.hasOwnProperty(eq),prop:(e&&e.prop?e.prop+', ':'')+c})}}
    else add(c,{marcado:true,aviso:L.includes(c)?'':`Código ${c} no está en la lista`,tipo:L.includes(c)?'leido':'nolista',leido:1})}
  return[...M.values()].sort((a,b)=>a.c.localeCompare(b.c))}
function rcRespHtml(plan,attr){return `<div class="rcresp">${plan.map(i=>`<label><input type="checkbox" ${attr}="${i.c}"${i.marcado?' checked':''}> ${i.c} ${esc(i.nom||'')}${i.aviso?` <span class="rctag m">${esc(i.aviso)}</span>`:''}${i.prop?` <span class="rctag v">propuesto por el ${esc(i.prop)}; confirme si aplica</span>`:''}</label>`).join('')}</div>`}
/* R1b: régimen frente a la responsabilidad 47 */
function rcRegMsg(tiene47,tiene05,reg,nueva){const r=reg==='simple'?'SIMPLE':reg==='ordinario'?'régimen ordinario':'';
  if(tiene47&&tiene05)return`El RUT indica Régimen Simple (47), pero también trae la 05 (renta régimen ordinario)${r&&!nueva?'; la empresa está como '+r:''}. Elija el régimen.`;
  if(tiene47&&reg&&reg!=='simple')return`El RUT indica Régimen Simple (47), pero la empresa está como ${r}.`;
  if(!tiene47&&reg==='simple')return`El RUT no trae la responsabilidad 47 (Régimen Simple), pero la empresa está como SIMPLE.`;return''}

(()=>{const st=document.createElement('style');st.id='rutformcss';st.textContent=`
dialog.rcdlg{border:0!important;border-radius:16px!important;padding:20px!important;width:min(920px,calc(100vw - 24px))!important;max-width:none!important;max-height:calc(100vh - 32px);background:#fff!important;color:#000!important;box-shadow:0 10px 40px rgba(0,0,0,.25)}
dialog.rcdlg::backdrop{background:rgba(0,0,0,.3)}
.rcdlg h3{margin:0 0 8px!important}.rcdlg .rcnota{color:#6C6C70;font-size:13px;margin:4px 0 10px}
.rcdlg table{width:100%;border-collapse:collapse;font-size:14px}.rcdlg th{text-align:left;font-size:12px;color:#6C6C70;font-weight:600;border-bottom:1px solid #D1D1D6;padding:6px}
.rcdlg td{border-bottom:1px solid #E5E5EA;padding:5px 6px;vertical-align:middle}
.rcdlg input:not([type=checkbox]):not([type=file]),.rcdlg select{width:100%;min-height:40px;border:1px solid #D1D1D6!important;border-radius:8px!important;padding:6px 8px;font-size:14px;background:#fff!important;color:#000!important}
.rcdlg .rccas{white-space:nowrap;color:#6C6C70;font-size:12px}.rcdlg .rctag{font-size:11px;font-weight:700;border-radius:999px;padding:1px 7px;white-space:nowrap}
.rcdlg .rctag.l{background:#E6F4EA;color:#0B6B3A}.rcdlg .rctag.v{background:#F2F2F7;color:#6C6C70}.rcdlg .rctag.m{background:#FFF1E6;color:#C55300}
.rcdlg .rcaviso{background:#FFEFEF;color:#DB0004;border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;margin:8px 0}
.rcdlg .rcinfo{background:#EAF1FE;color:#0C61EF;border-radius:8px;padding:8px 12px;font-size:13px;margin:8px 0}
.rcdlg .rcgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:10px 0}
.rcdlg .rcgrid label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#6C6C70;font-weight:500}
.rcdlg .rcbtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}.rcdlg button{min-height:44px;border-radius:8px!important}
.rcdlg .rcresp{display:flex;flex-wrap:wrap;gap:4px 14px}.rcdlg .rcresp label{display:flex;gap:6px;align-items:center;font-size:13px}
.rcdlg .rcchk{display:flex;gap:8px;align-items:flex-start;font-size:13px;margin:6px 0}
.rcdlg .rcold{color:#6C6C70}.rcdlg .rcnew{font-weight:600}
@media(max-width:640px){.rcdlg table,.rcdlg tbody,.rcdlg tr,.rcdlg td{display:block;width:100%}.rcdlg thead{display:none}.rcdlg td{border:0;padding:2px 0}.rcdlg tr{border-bottom:1px solid #D1D1D6;padding:6px 0}}
.rlconf{background:#FFEFEF;color:#DB0004;border-radius:12px;padding:10px 14px;margin:10px 0;max-width:1100px;font-size:14px}
.rlconf b{display:block;margin-bottom:4px}.rlconf .row{margin:6px 0 0}`;document.head.appendChild(st)})();

function rcArmar(){if(document.getElementById('rutdlg'))return;
  document.body.insertAdjacentHTML('beforeend',`<dialog class="rcdlg" id="rutdlg" aria-labelledby="rcT"><h3 id="rcT">Crear empresa</h3>
    <p class="rcnota">Suba el RUT en PDF (formulario 001 de la DIAN) para llenar los datos, o escríbalos a mano. Nada se guarda hasta pulsar "Confirmar y crear".</p>
    <div class="rcgrid" style="grid-template-columns:1fr"><label>Subir RUT (PDF)<input type="file" id="rcFile" accept=".pdf,application/pdf"></label></div>
    <div id="rcMsg" role="status"></div><div id="rcTabla"></div>
    <h4 style="margin:14px 0 4px">Datos para crear la empresa</h4>
    <div class="rcgrid">
      <label>Correo de facturación electrónica (obligatorio)<input id="rcMailFE" type="email" inputmode="email" autocomplete="off" placeholder="facturas@empresa.com"></label>
      <label>Régimen (obligatorio)<select id="rcReg"><option value="">Elija…</option><option value="simple">SIMPLE</option><option value="ordinario">Ordinario</option></select></label>
      <label>Mes de inicio en la app (obligatorio)<span id="rcIniBox"></span></label>
      <label>Grupo NIIF<select id="rcNiif"><option value="">Sin definir</option><option value="1">Grupo 1 · NIIF plenas</option><option value="2">Grupo 2 · NIIF para pymes</option><option value="3">Grupo 3 · Microempresas</option></select></label>
      <label>Modo de contabilidad (obligatorio)<select id="rcModo"><option value="">Elija…</option><option value="completo">Completo: listado DIAN y XML</option><option value="sencillo">Sencillo: solo el listado DIAN</option></select></label>
      <label>Carpeta del cliente en Drive (opcional)<input id="rcDrive" autocomplete="off" placeholder="https://drive.google.com/drive/folders/…"></label></div>
    <div id="rcFalta" class="rcnota" role="status"></div>
    <div class="rcbtns"><button id="rcNo">Cancelar</button><button class="pri" id="rcOk" disabled>Confirmar y crear</button></div></dialog>
  <dialog class="rcdlg" id="rutdif" aria-labelledby="rdT"><h3 id="rdT">Diferencias con el RUT</h3><div id="rdMsg"></div><div id="rdTabla"></div>
    <div class="rcbtns"><button id="rdNo">Cancelar</button><button id="rdTodo">Marcar todos</button><button class="pri" id="rdOk">Cambiar solo lo marcado</button></div></dialog>`)}

/* ---------- lectura: PDF con texto, o con Claude si es escaneado ---------- */
async function rutLeerArchivo(f){if(!f||!(/pdf$/i.test(f.type||'')||/\.pdf$/i.test(f.name||'')))return{ok:false,msg:'El archivo no parece un RUT: suba el PDF del formulario 001 de la DIAN. No se llenó nada.'};
  let o;try{o=await pdfRUT(f)}catch(e){return{ok:false,msg:'No se pudo abrir el PDF. Llene los datos a mano.'}}
  if(o.sinTexto){const R=await rutClaude(f);if(!R.ok)return R;o=R.o}
  else if(!o.esRut)return{ok:false,msg:'El archivo no parece un RUT (formulario 001 de la DIAN). No se llenó nada.'};
  o.nit=String(o.nit||'').replace(/\D/g,'');o.dv=String(o.dv||'').replace(/\D/g,'').slice(0,1);o.dvCalc=dvNit(o.nit);o.dvOk=!o.nit||!o.dv||o.dv===o.dvCalc;
  return{ok:true,o}}
async function rutImagenes(f){if(!window.pdfjsLib){await loadJS(PDFJS+'pdf.min.js');await loadJS(PDFJS+'pdf.worker.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}
  const d=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,out=[];
  for(let p=1;p<=Math.min(d.numPages,3);p++){const pg=await d.getPage(p),vp=pg.getViewport({scale:2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;out.push(await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.85)))}return out}
async function rutClaude(f){let sample=null;try{sample=await claude.use('sample')}catch(e){}
  if(!sample)return{ok:false,msg:'El PDF no tiene texto (parece escaneado) y Claude no está disponible en esta vista para leerlo. Llene los datos a mano.'};
  try{const L=await sample.limits().catch(()=>null);if(L&&L.images===false)return{ok:false,msg:'El PDF está escaneado y su plan no permite que la app le envíe imágenes a Claude. Llene los datos a mano.'};
    const imgs=await rutImagenes(f);
    const r=await sample.json('Estas imágenes son las hojas de un PDF. Si es el RUT de Colombia (formulario 001 de la DIAN, "Registro Único Tributario"), lee las casillas y responde SOLO JSON con estas claves (texto vacío si no se ve; no adivines): '+
      '{"es_rut":true|false,"nit":"casilla 5, solo dígitos","dv":"casilla 6","tipo_contribuyente":"casilla 24","razon_social":"casilla 35","apellidos_nombres":"casillas 31 a 34 si es persona natural, en orden nombres y apellidos","departamento_codigo":"casilla 39, código","departamento":"casilla 39, nombre","municipio_codigo":"casilla 40, código de 3 dígitos","municipio":"casilla 40, nombre","direccion":"casilla 41","correo":"casilla 42","telefono1":"casilla 44","telefono2":"casilla 45","ciiu_principal":"casilla 46","ciiu_secundaria":"casilla 48","ciiu_otra1":"casilla 50, primera","ciiu_otra2":"casilla 50, segunda","responsabilidades":["códigos de 2 dígitos de la casilla 53"],"rl_tipo_documento":"casilla 100 del representante legal principal","rl_numero":"casilla 101 (no la 102 DV)","rl_nombre":"casillas 106, 107, 104 y 105"}',{images:imgs,modelTier:'quick'});
    if(!r||r.es_rut!==true)return{ok:false,msg:'El archivo no parece un RUT (formulario 001 de la DIAN). No se llenó nada.'};
    const d=v=>String(v||'').replace(/\D/g,''),t=v=>String(v||'').trim(),pn=/natural/i.test(t(r.tipo_contribuyente)),dc=d(r.departamento_codigo),mc=d(r.municipio_codigo);
    const o={fuente:'claude',esRut:true,nit:d(r.nit),dv:d(r.dv).slice(0,1),tipo:t(r.tipo_contribuyente),pn,razon:pn?t(r.apellidos_nombres)||t(r.razon_social):t(r.razon_social),dep:t(r.departamento),mun:t(r.municipio),
      divipola:dc&&mc?dc.padStart(2,'0')+mc.padStart(3,'0'):'',dir:t(r.direccion),mail:t(r.correo).toLowerCase(),tel:d(r.telefono1)||d(r.telefono2),tel2:d(r.telefono2),
      c46:d(r.ciiu_principal).slice(0,4),c48:d(r.ciiu_secundaria).slice(0,4),c50a:d(r.ciiu_otra1).slice(0,4),c50b:d(r.ciiu_otra2).slice(0,4),
      respTodos:(Array.isArray(r.responsabilidades)?r.responsabilidades:[]).map(x=>d(x).padStart(2,'0')).filter(x=>x.length===2)};
    o.resp=o.respTodos.slice();const rn=d(r.rl_numero);if(rn){o.rlNum=rn;o.rlTipo=rutTipoDoc('',t(r.rl_tipo_documento));o.rlNombre=t(r.rl_nombre)}
    if(pn&&!o.rlNum&&o.nit){o.rlNum=o.nit;o.rlTipo='Cédula de ciudadanía';o.rlNombre=o.razon}
    return{ok:true,o}}
  catch(e){return{ok:false,msg:e&&e.code==='not_granted'?'Falta aprobar que la app use Claude para leer el RUT escaneado. Llene los datos a mano o vuelva a intentar.':e&&e.code==='rate_limited'?'Claude está ocupado; intente en un minuto o llene los datos a mano.':'No se pudo leer el RUT escaneado ('+(e&&(e.code||e.message)||'error')+'). Llene los datos a mano.'}}}

/* ---------- formulario "Crear empresa" ---------- */
function rcMunOpts(sel){const L=(typeof MUNS!=='undefined'?MUNS:[]).map(([c,n])=>{const dp=(typeof DEPS!=='undefined'&&DEPS[c.slice(0,2)])||'';return[c,`${n}${dp&&dp!==n?' · '+dp:''} (${c})`]}).sort((a,b)=>a[1].localeCompare(b[1],'es'));
  return '<option value="">Sin ciudad</option>'+L.map(([c,t])=>`<option value="${c}"${c===sel?' selected':''}>${esc(t)}</option>`).join('')}
function rcCampo(c,val){const id='rc_'+c.k;
  if(c.sel)return `<select id="${id}" data-rk="${c.k}"><option value="">—</option>${c.sel().map(([v,t])=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  if(c.mun)return `<select id="${id}" data-rk="${c.k}">${rcMunOpts(val)}</select>`;
  return `<input id="${id}" data-rk="${c.k}" value="${esc(val||'')}"${c.num?' inputmode="numeric"':''}${c.mail?' inputmode="email"':''} autocomplete="off">`}
function rcPintar(){const o=RC.o||{},L=RC.leido,tr=[];
  for(const c of RUTC){const v=L[c.k]||'';tr.push(`<tr><td>${esc(c.lbl)}</td><td class="rccas">Casilla ${esc(c.cas)}</td><td>${rcCampo(c,v)}</td><td>${v?'<span class="rctag l">Leído del RUT</span>':'<span class="rctag v">Vacío</span>'}</td></tr>`)}
  const plan=rcRespPlan(RC.o?(o.resp||[]):[],[],true);RC.respPlan=plan;
  tr.push(`<tr><td>Responsabilidades${RC.o&&(o.resp||[]).length?' <span class="rctag l">Leídas del RUT</span>':''}</td><td class="rccas">Casilla 53</td><td colspan="2">${rcRespHtml(plan,'data-rresp')}<div class="rcnota">Las marcadas se guardan al confirmar. Los códigos retirados y sus equivalentes no se marcan solos.</div></td></tr>`);
  $('#rcTabla').innerHTML=`<table><thead><tr><th>Campo</th><th>Origen</th><th>Valor (editable)</th><th></th></tr></thead><tbody>${tr.join('')}</tbody></table>`;rcValidar()}
function rcFormVals(){const v={};for(const c of RUTC){const el=document.getElementById('rc_'+c.k);v[c.k]=el?String(el.value||'').trim():''}
  v.nit=v.nit.replace(/\D/g,'');v.dv=v.dv.replace(/\D/g,'').slice(0,1);v.resp=[...document.querySelectorAll('#rcTabla [data-rresp]:checked')].map(x=>x.dataset.rresp).sort();return v}
function rcValidar(){const v=rcFormVals(),ok=$('#rcOk'),f=[],aviso=$('#rcAvisos')||null;
  const existe=v.nit&&(typeof EMP!=='undefined')&&EMP.some(e=>String(e.nit)===v.nit);
  if(v.nit.length<5||v.nit.length>15)f.push('el NIT (de 5 a 15 dígitos, sin DV)');
  if(!v.razon)f.push('la razón social o el nombre');
  if(!$('#rcModo').value)f.push('el modo de contabilidad');
  const faltaIni=!iniValido(iniLeer('rc'));
  const reg=$('#rcReg').value,t47=v.resp.includes('47'),t05=v.resp.includes('05');if(!reg)f.push('el régimen');
  const rm=RC.o?rcRegMsg(t47,t05,reg,true):'',rb=$('#rcRegAviso');
  if(rm){if(!rb)$('#rcMsg').insertAdjacentHTML('beforeend','<div id="rcRegAviso" class="rcaviso"></div>');$('#rcRegAviso').textContent=rm+(reg?' Revise antes de confirmar: se guardará el régimen que esté elegido.':'')}
  else if(rb)rb.remove();
  let rp=$('#rcRegProp');if(RC.o&&t47&&!t05&&reg==='simple'){if(!rp)$('#rcMsg').insertAdjacentHTML('beforeend','<div id="rcRegProp" class="rcinfo">Régimen SIMPLE propuesto por la responsabilidad 47 de la casilla 53. Se guarda al confirmar.</div>')}else if(rp)rp.remove();
  const fe=$('#rcMailFE').value.trim();if(!fe)f.push('el correo de facturación electrónica');else if(!rcEmailOk(fe))f.push('un correo de facturación electrónica válido (texto, @ y dominio con punto)');
  const dvMal=v.nit&&v.dv&&dvNit(v.nit)!==v.dv,dvBox=$('#rcDvOkBox');
  if(dvMal){if(!dvBox)$('#rcMsg').insertAdjacentHTML('beforeend',`<div id="rcDvOkBox" class="rcaviso"><span id="rcDvTxt"></span><label class="rcchk"><input type="checkbox" id="rcDvOk"> Confirmo que el DV es correcto aunque no corresponda al cálculo.</label></div>`);
    $('#rcDvTxt').textContent=`El DV ${v.dv} no corresponde al NIT ${v.nit}: según el cálculo de la DIAN debería ser ${dvNit(v.nit)}. Revíselo.`;if(!$('#rcDvOk').checked)f.push('confirmar el DV')}
  else if(dvBox)dvBox.remove();
  let ex=$('#rcExiste');if(existe){if(!ex){$('#rcMsg').insertAdjacentHTML('beforeend',`<div id="rcExiste" class="rcinfo">Ese NIT ya existe en la app: no se crea otra empresa. ${RC.o?'<button class="sm" id="rcVerDif">Ver diferencias con la empresa existente</button>':'<button class="sm" id="rcAbrir">Abrir esa empresa</button>'}</div>`)}f.unshift('usar un NIT que no exista')}
  else if(ex)ex.remove();
  ok.disabled=f.length>0||faltaIni;$('#rcFalta').textContent=(faltaIni?'Falta el mes de inicio en la app. ':'')+(f.length?(faltaIni?'También falta: ':'Para crear falta: ')+f.join(', ')+'.':faltaIni?'':'Listo para crear.');return!f.length&&!faltaIni}
function rcAbrirDlg(){rcArmar();RC={o:null,leido:{},fuente:'',dif:null};$('#rcMsg').innerHTML='';$('#rcFile').value='';for(const id of ['#rcMailFE','#rcDrive'])$(id).value='';$('#rcModo').value='';$('#rcReg').value='';$('#rcIniBox').innerHTML=iniSelects('rc','');$('#rcNiif').value='';
  rcPintar();const d=$('#rutdlg');if(!d.open)d.showModal()}
async function rcLeer(f){$('#rcMsg').innerHTML='<div class="rcinfo">Leyendo el RUT…</div>';
  const R=await rutLeerArchivo(f);if(!R.ok){RC.o=null;RC.leido={};$('#rcMsg').innerHTML=`<div class="rcaviso">${esc(R.msg)}</div>`;rcPintar();return}
  const o=R.o;RC.o=o;RC.leido={};for(const c of RUTC){const v=c.v(o);if(v)RC.leido[c.k]=String(v)}
  const t47=(o.resp||[]).includes('47'),t05=(o.resp||[]).includes('05');$('#rcReg').value=t47&&!t05?'simple':!t47&&t05?'ordinario':'';
  $('#rcMsg').innerHTML=`<div class="rcinfo">RUT leído ${o.fuente==='claude'?'por Claude (el PDF no tenía texto)':'del texto del PDF'}. Revise cada campo antes de confirmar.</div>`;rcPintar()}
/* crea la empresa como lo hacía "Crear o abrir", con lo confirmado */
async function rcCrear(){if(!rcValidar())return;const v=rcFormVals(),ok=$('#rcOk');ok.disabled=true;
  try{const n=v.nit,mc=v.munCod;
    const cf=Object.assign({},BASE,{nit:n,dv:v.dv,razon:v.razon.toUpperCase(),tipo:v.tipo==='PN'?'PN':'PJ',ciiu:v.ciiu,ciiu2:v.ciiu2,ciiu3:v.ciiu3,ciiu4:v.ciiu4,grupo:'g2',
      mun:mc?(MUNMAP[mc]||''):'',munCod:mc||'',munRut:mc||'',dep:mc?(DEPS[mc.slice(0,2)]||''):'',rlTipo:v.rlTipo||'Cédula de ciudadanía',rlNum:v.rlNum.replace(/\D/g,''),rlNombre:v.rlNombre,
      mailFE:$('#rcMailFE').value.trim().toLowerCase()},v.resp.length?{cal:{resp:v.resp.slice(),man:[]}}:{});
    const p0=actEmp(cf)[0],g=grupoCIIU(p0);if(g&&g.g)cf.grupo=g.g;cf.acts=[{ciiu:p0||cf.ciiu,pct:100,tar:0}];
    EMP.push({nit:n,dv:cf.dv,razon:cf.razon});$('#rutdlg').close();await load(n,S.anio,cf);
    FICHA.regimen=$('#rcReg').value;FICHA.niif=$('#rcNiif').value;const ini=iniLeer('rc');if(iniValido(ini))FICHA.inicio=ini;FICHA.modo0=$('#rcModo').value;if(typeof xdLis==='function')xdLis();FICHA.anioAct=String(S.anio);
    if(v.dir)FICHA.dir=v.dir;if(v.mail)FICHA.mail=v.mail.toLowerCase();if(v.tel)FICHA.tel=v.tel;
    if(cf.rlNum||cf.rlNombre){FICHA.rlNom=cf.rlNombre;FICHA.rlDoc=cf.rlNum}
    /* marcas: rutF = tomados del RUT; rutMan = los del RUT que se cambiaron en el formulario */
    const F=[],M=[];for(const c of RUTC){if(c.k==='nit')continue;const l=RC.leido[c.k];if(!l)continue;F.push(rcMk(c.k));if(!rcIgual(c,l,v[c.k]))M.push(rcMk(c.k))}
    if(RC.o&&(RC.o.resp||[]).length){F.push('resp');const prop=(RC.respPlan||[]).filter(i=>i.marcado).map(i=>i.c).sort();if(JSON.stringify(prop)!==JSON.stringify(v.resp))M.push('resp')}
    if(F.length){FICHA.rutF=F;FICHA.rutMan=M}
    const dlk=$('#rcDrive').value.trim();if(dlk)FICHA.drive=dlk;saveFicha();render();
    if(dlk&&typeof driveScan==='function'){location.hash='#n'+n+'-docleg';setTimeout(()=>driveScan(),900)}else location.hash='#n'+n+'-empresa'}
  catch(e){ok.disabled=false;$('#rcFalta').textContent='No se pudo crear la empresa: '+(e&&(e.message||e.code)||e)}}

/* ---------- diferencias con una empresa existente: solo cambia lo confirmado ---------- */
function rcActual(c){const F=S.cfg,Fi=FICHA||{};if(c.k==='munCod')return F.munCod||'';if(c.fi)return Fi[c.k]||'';
  if(c.k==='rlNum'||c.k==='rlNombre'||c.k==='rlTipo'){const R=rlDe(F);return c.k==='rlNum'?R.num:c.k==='rlNombre'?R.nombre:(F.rlTipo||'')}
  return F[c.k]??''}
const rcVer=(c,v)=>c.mun?rcMunNom(v):c.sel&&c.k==='tipo'?(v==='PN'?'Persona natural':v==='PJ'?'Persona jurídica':''):String(v??'');
function rutDiferencias(o){rcArmar();return new Promise(res=>{const F=S.cfg,rows=[],R=rlDe(F);
    for(const c of RUTC){if(c.k==='nit')continue;const nuevo=c.v(o);if(!nuevo)continue;
      if((c.k==='rlNum'||c.k==='rlNombre')&&R.conflicto)continue;
      const act=rcActual(c);if(rcIgual(c,act,nuevo))continue;rows.push({c,act,nuevo})}
    const rAct=((F.cal&&F.cal.resp)||[]).map(String).sort(),plan=rcRespPlan(o.resp||[],rAct,false),propR=plan.filter(i=>i.marcado).map(i=>i.c).sort(),
      verResp=(o.resp||[]).length&&(JSON.stringify(propR)!==JSON.stringify(rAct)||plan.some(i=>i.aviso||i.prop));
    const regAct=(FICHA&&FICHA.regimen)||'simple',t47=(o.resp||[]).includes('47'),t05=(o.resp||[]).includes('05'),regMsg=(o.resp||[]).length?rcRegMsg(t47,t05,regAct,false):'';
    const conf=R.conflicto;
    const fila=(k,lbl,cas,act,nuevo)=>`<tr><td>${esc(lbl)}</td><td class="rcold">${esc(act||'(vacío)')}</td><td class="rcnew">${esc(nuevo)}</td><td class="rccas">Casilla ${esc(cas)}</td><td><label class="rcchk"><input type="checkbox" data-rdk="${k}"> Cambiar</label></td></tr>`;
    let h=rows.map(r=>fila(r.c.k,r.c.lbl,r.c.cas,rcVer(r.c,r.act),rcVer(r.c,r.nuevo))).join('');

    const nRut=o.rlNum?`${o.rlNombre||''} · ${o.rlNum}`:'';
    let ch='';if(conf)ch=`<div class="rcaviso">Representante legal distinto en la Ficha y en la configuración.
      <div class="rcgrid" style="grid-template-columns:1fr"><label>Elija cuál dejar<select id="rdRl"><option value="">Dejar como está (sin elegir)</option>
      <option value="cfg">Configuración: ${esc(R.cfg.nombre||'(sin nombre)')} · ${esc(R.cfg.num||'(sin número)')}</option>
      <option value="ficha">Ficha: ${esc(R.ficha.nombre||'(sin nombre)')} · ${esc(R.ficha.num||'(sin número)')}</option>
      ${nRut?`<option value="rut">RUT (casillas 101 y 104 a 107): ${esc(nRut)}</option>`:''}</select></label></div>Los campos de la Ficha no se borran.</div>`;
    const dvMal=o.dv&&o.dvCalc&&o.dv!==o.dvCalc;
    $('#rdMsg').innerHTML=(o.fuente==='claude'?'<div class="rcinfo">RUT leído por Claude (el PDF no tenía texto).</div>':'')+(dvMal?`<div class="rcaviso">El DV ${esc(o.dv)} del RUT no corresponde al NIT ${esc(o.nit)} (según la DIAN debería ser ${esc(o.dvCalc)}).</div>`:'')+
      `<p class="rcnota">Empresa ${esc(F.razon)} · NIT ${esc(F.nit)}. Marque cada cambio que quiera tomar del RUT; lo que no marque queda como está.</p>`+ch;
    const extra=(verResp?`<h4 style="margin:12px 0 4px">Responsabilidades (casilla 53)</h4><p class="rcnota">Guardadas hoy: ${esc(rAct.join(', ')||'ninguna')}. Quedan marcadas las guardadas y las leídas del RUT; desmarque las que no apliquen. Nada se borra si no lo desmarca.</p>${rcRespHtml(plan,'data-rdresp')}`:'')+
      (regMsg?`<div class="rcaviso" id="rdRegAviso">${esc(regMsg)}<div class="rcgrid" style="grid-template-columns:1fr"><label>Régimen<select id="rdReg"><option value="">Dejar como está (${regAct==='simple'?'SIMPLE':'ordinario'})</option><option value="simple">Cambiar a SIMPLE</option><option value="ordinario">Cambiar a ordinario</option></select></label></div></div>`:'');
    $('#rdTabla').innerHTML=(h?`<table><thead><tr><th>Campo</th><th>Valor actual</th><th>Valor del RUT</th><th>Origen</th><th></th></tr></thead><tbody>${h}</tbody></table>`:(extra?'':'<p class="rcnota">El RUT coincide con los datos de la empresa: no hay cambios.</p>'))+extra;
    const d=$('#rutdif'),fin=r=>{d.close();d.onclose=null;res(r)};
    $('#rdTodo').hidden=!h;$('#rdTodo').onclick=()=>document.querySelectorAll('#rdTabla [data-rdk]').forEach(x=>x.checked=true);
    $('#rdNo').onclick=()=>fin({msg:'No se aplicaron cambios del RUT.'});
    d.onclose=()=>res({msg:'No se aplicaron cambios del RUT.'});
    $('#rdOk').onclick=async()=>{if(typeof RO!=='undefined'&&RO){$('#rdMsg').insertAdjacentHTML('afterbegin','<div class="rcaviso">La empresa está en modo consulta porque otra sesión la tiene abierta: no se puede cambiar nada. Toque "Editar aquí" en la franja rosada y vuelva a subir el RUT.</div>');return}const sel=[...document.querySelectorAll('#rdTabla [data-rdk]:checked')].map(x=>x.dataset.rdk),rl=conf?($('#rdRl')||{}).value:'';
      const hechos=[],Fi=FICHA,mk=new Set(Fi.rutF||[]),mm=new Set(Fi.rutMan||[]),old=F.ciiu;
      for(const k of sel){const r=rows.find(x=>x.c.k===k);
        if(!r)continue;const c=r.c,v=String(r.nuevo);
        if(c.k==='munCod'){F.munCod=v;F.munRut=v;F.mun=MUNMAP[v]||o.mun||'';F.dep=DEPS[v.slice(0,2)]||o.dep||'';(F.acts||[]).forEach(a=>delete a.manual);try{await loadMuni(v)}catch(e){}}
        else if(c.fi)Fi[c.k]=c.mail?v.toLowerCase():v;
        else if(c.k==='rlNum'){F.rlNum=v.replace(/\D/g,'');Fi.rlDoc=F.rlNum}
        else if(c.k==='rlNombre'){F.rlNombre=v;Fi.rlNom=v}
        else if(c.k==='tipo')F.tipo=v==='PN'?'PN':'PJ';
        else if(c.k==='razon')F.razon=v.toUpperCase();
        else F[c.k]=v;
        hechos.push(c.lbl.toLowerCase());mk.add(rcMk(c.k));mm.delete(rcMk(c.k))}
      if(rl){const src=rl==='cfg'?R.cfg:rl==='ficha'?R.ficha:{num:o.rlNum,nombre:o.rlNombre};F.rlNum=String(src.num||'').replace(/\D/g,'');F.rlNombre=src.nombre||'';Fi.rlDoc=F.rlNum;Fi.rlNom=F.rlNombre;
        if(rl==='rut'){if(o.rlTipo)F.rlTipo=o.rlTipo;mk.add('rlNom');mk.add('rlDoc');mm.delete('rlNom');mm.delete('rlDoc')}hechos.push('representante legal ('+({cfg:'el de la configuración',ficha:'el de la Ficha',rut:'el del RUT'})[rl]+')')}
      if(verResp){const nuevo=[...document.querySelectorAll('#rdTabla [data-rdresp]:checked')].map(x=>x.dataset.rdresp).sort();
        if(JSON.stringify(nuevo)!==JSON.stringify(rAct)){F.cal=F.cal||{man:[]};if(!F.cal.man)F.cal.man=[];F.cal.resp=nuevo;hechos.push('responsabilidades');mk.add('resp');if(JSON.stringify(nuevo)!==JSON.stringify(propR))mm.add('resp');else mm.delete('resp')}}
      const rg=regMsg?($('#rdReg')||{}).value:'';if(rg&&rg!==regAct){Fi.regimen=rg;hechos.push('régimen ('+(rg==='simple'?'SIMPLE':'ordinario')+')')}
      if(!hechos.length){fin({msg:'No se marcó ningún cambio: la empresa queda igual.'});return}
      if(sel.some(k=>k.startsWith('ciiu'))&&typeof applyGrupo==='function')applyGrupo(old);
      Fi.rutF=[...mk];Fi.rutMan=[...mm];if(typeof autoTar==='function')try{autoTar()}catch(e){}
      persist();saveFicha();render();if(rg&&rg!==regAct&&typeof route==='function')route();fin({msg:'RUT aplicado. Cambió: '+hechos.join(', ')+'.'})};
    if(!d.open)d.showModal()})}

/* ---------- Ficha: aviso si el representante legal es distinto en la Ficha y en la configuración ---------- */
function rlConfAviso(){const box=$('#fichaform');if(!box||!S||!S.cfg)return;let a=$('#rlconf');const R=rlDe(S.cfg);
  if(!R.conflicto){if(a)a.remove();return}
  const h=`<b>Representante legal distinto en la Ficha y en la configuración</b>Configuración: ${esc(R.cfg.nombre||'(sin nombre)')} · ${esc(R.cfg.num||'(sin número)')} &nbsp;|&nbsp; Ficha: ${esc(R.ficha.nombre||'(sin nombre)')} · ${esc(R.ficha.num||'(sin número)')}. Las pantallas usan el de la configuración mientras no elija.
    <div class="row"><button class="sm" data-rlelige="cfg">Usar el de la configuración</button><button class="sm" data-rlelige="ficha">Usar el de la Ficha</button></div>`;
  if(!a){box.insertAdjacentHTML('beforebegin',`<div class="rlconf" id="rlconf" role="alert"></div>`);a=$('#rlconf')}a.innerHTML=h}
{const o=window.renderFicha;if(typeof o==='function')window.renderFicha=function(...a){const r=o.apply(this,a);try{rlConfAviso()}catch(e){}return r}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rlelige]');if(!b)return;const R=rlDe(S.cfg),src=b.dataset.rlelige==='ficha'?R.ficha:R.cfg;
  S.cfg.rlNum=String(src.num||'').replace(/\D/g,'');S.cfg.rlNombre=src.nombre||'';FICHA.rlDoc=S.cfg.rlNum;FICHA.rlNom=S.cfg.rlNombre;persist();saveFicha();render();if(typeof renderFicha==='function')renderFicha();
  const m=$('#fichamsg');if(m)m.textContent='Representante legal: se dejó '+(b.dataset.rlelige==='ficha'?'el de la Ficha':'el de la configuración')+' en los dos lugares.'});

/* ---------- eventos del formulario ---------- */
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  if(t.closest('#newemp')){e.preventDefault();e.stopImmediatePropagation();rcAbrirDlg();return}
  if(t.closest('#rcNo')){$('#rutdlg').close();return}
  if(t.closest('#rcOk')){rcCrear();return}
  if(t.closest('#rcAbrir')){const n=rcFormVals().nit;$('#rutdlg').close();load(n,S.anio);return}
  if(t.closest('#rcVerDif')){const o=RC.o,n=rcFormVals().nit;$('#rutdlg').close();(async()=>{if(String(S.cfg.nit)!==n)await load(n,S.anio);const r=await rutDiferencias(o);const m=$('#fichamsg');if(m)m.textContent=r.msg;location.hash='#n'+n+'-empresa'})()}},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.closest||!t.closest('#rutdlg'))return;if(t.id==='rcFile'){if(t.files[0])rcLeer(t.files[0]);return}rcValidar()});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.closest&&t.closest('#rutdlg'))rcValidar()});

/* R1b: en "Responsabilidades del RUT (Casilla 53)" se ven también los códigos guardados que no están en la lista (no se pierden de vista) */
{const o=window.renderRutResp;if(typeof o==='function')window.renderRutResp=function(...a){const r=o.apply(this,a);try{const box=$('#rutresp');if(box&&VIEW==='config'&&typeof calC==='function'){const C=calC();
  const ex=C.resp.filter(k=>!(typeof RESP!=='undefined'&&RESP[k]));if(ex.length)box.insertAdjacentHTML('beforeend',ex.sort().map(k=>`<label class="chkl"><input type="checkbox" data-rutr="${esc(k)}" checked> ${esc(k)} · ${RUTRET.hasOwnProperty(k)?'código retirado'+(RUTRET[k]?'; equivale a '+RUTRET[k]:', sin equivalente'):'no está en la lista'}</label>`).join(''))}}catch(e){}return r}}

/* R2 (16-dic-2026): "Mes de inicio en la app" con dos selectores (mes y año). Se guarda una sola vez, cuando los dos están elegidos
   y el valor AAAA-MM es válido (año 2000 a 2100, mes 01 a 12). Antes, el campo type="month" disparaba "change" con cada dígito del año
   (por ejemplo 0002-01) y la app guardaba y volvía a dibujar la Ficha a mitad de camino. Un valor ya guardado no se cambia solo. */
const INI_MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function iniValido(v){const m=String(v||'').match(/^(\d{4})-(\d{2})$/);return!!m&&+m[1]>=2000&&+m[1]<=2100&&+m[2]>=1&&+m[2]<=12}
const iniVer=v=>iniValido(v)?v.slice(5,7)+'/'+v.slice(0,4):'';
function iniSelects(pre,val){const ok=iniValido(val),y=ok?val.slice(0,4):'',m=ok?val.slice(5,7):'',anios=[];for(let a=2100;a>=2000;a--)anios.push(a);
  return `<span class="iniSel" style="display:flex;gap:8px;flex-wrap:wrap"><select id="${pre}IniM" data-ini="${pre}" aria-label="Mes de inicio"><option value="">Mes…</option>${INI_MESES.map((n,i)=>{const v=String(i+1).padStart(2,'0');return`<option value="${v}"${v===m?' selected':''}>${v} · ${n}</option>`}).join('')}</select>
    <select id="${pre}IniA" data-ini="${pre}" aria-label="Año de inicio"><option value="">Año…</option>${anios.map(a=>`<option${String(a)===y?' selected':''}>${a}</option>`).join('')}</select></span>
    <small id="${pre}IniVer" style="display:block">${ok?'Guardado: '+iniVer(val):val?'Valor guardado no válido ('+esc(val)+'): elija mes y año':'Sin mes de inicio'}</small>`}
function iniLeer(pre){const m=($('#'+pre+'IniM')||{}).value||'',a=($('#'+pre+'IniA')||{}).value||'';return m&&a?a+'-'+m:''}
/* Ficha: guarda solo cuando mes y año están elegidos y el valor es válido; nunca en "input" */
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.ini!=='fi')return;e.stopImmediatePropagation();
  const v=iniLeer('fi'),ver=$('#fiIniVer');if(!v){if(ver)ver.textContent='Elija el mes y el año para guardar.';return}
  if(!iniValido(v)){if(ver)ver.textContent='Valor no válido: el año debe estar entre 2000 y 2100 y el mes entre 01 y 12.';return}
  if(FICHA.inicio===v)return;FICHA.inicio=v;saveFicha();if(ver)ver.textContent='Guardado: '+iniVer(v);const m=$('#fichamsg');if(m)m.textContent=''},true);

/* Contablemente App · Tarea 16: saldos de cierre de cada mes del año anterior (para los comparativos).
   Se cargan del balance de prueba por tercero de cada mes, columna "Saldo final".
   Base: empresas/{nit}/cierres/{año}-{mm} = {anio, mes, json: [[cuenta, tercero, saldo]], src, at}
   El saldo va con signo: positivo débito, negativo crédito. */
let CIE={k:'',m:{},ok:false},CIEP=null;
const MESL=['','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const CID=(n,a,m)=>'empresas/'+n+'/cierres/'+a+'-'+mm(m),CLS2=(n,a)=>'rst-cie-'+n+'-'+a;
async function loadCie(n,a){const k=n+'|'+a;if(CIE.k===k&&CIE.ok)return;CIE={k,m:{},ok:false};
  if(db){await Promise.all([...Array(12)].map(async(_,i)=>{try{const d=await dget(CID(n,a,i+1));if(d&&d.json)CIE.m[i+1]={rows:JSON.parse(d.json),src:d.src||'',at:+d.at||0}}catch(e){}}))}
  else CIE.m=lsGet(CLS2(n,a))||{};
  if(CIE.k===k)CIE.ok=true}
/* saldos de cierre de un mes del año anterior (para los comparativos); null si no están */
function cieSaldos(m){return CIE.ok&&CIE.m[m]?CIE.m[m].rows:null}
function cieRes(rows){const cl={};for(const [c,,s] of rows)cl[c[0]]=(cl[c[0]]||0)+s;const g=k=>cl[k]||0;
  return{act:g('1'),pas:-g('2'),pat:-g('3'),res:-(g('4')+g('5')+g('6')+g('7')),n:rows.length,ctas:new Set(rows.map(r=>r[0])).size,ters:new Set(rows.map(r=>r[1]).filter(Boolean)).size}}
/* periodo del archivo: busca la última fecha o el último mes escrito en el encabezado */
function ciePer(txt){let m=null,y=null,r;const re1=/\b(\d{1,2})[\/.-](\d{1,2})[\/.-]((?:19|20)\d{2})\b/g,re2=/\b((?:19|20)\d{2})[\/.-](\d{1,2})[\/.-](\d{1,2})\b/g;
  while(r=re1.exec(txt)){m=+r[2];y=+r[3]}if(!m)while(r=re2.exec(txt)){m=+r[2];y=+r[1]}
  if(!m){const t=norm(txt),re3=/(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\D{0,8}((?:19|20)\d{2})?/g;while(r=re3.exec(t)){m=r[1]==='setiembre'?9:MESL.indexOf(r[1]);if(r[2])y=+r[2]}}
  if(!y){const ys=txt.match(/\b(19|20)\d{2}\b/g);if(ys)y=+ys[ys.length-1]}
  return{m:m>=1&&m<=12?m:null,y}}
async function cieLeer(files){const msg=$('#ciemsg');msg.textContent='Leyendo…';if(!(await needX())){msg.textContent='No cargó el lector de Excel. Revise la conexión.';return}if(!BASEP)await loadBase();
  const a=S.anio-1,out=[],fm0=+$('#ciemes').value||0;
  for(const f of files){const x={file:f.name,err:'',filas:[],ctas:new Map()};out.push(x);
    try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),R=XLSX.utils.sheet_to_json(hoja(wb.Sheets[wb.SheetNames[0]]),{header:1,raw:true});let h=-1,H=[];
      for(let i=0;i<Math.min(R.length,40);i++){const r=(R[i]||[]).map(norm);if(hcol(r,'codigo cuenta','cuenta','codigo')>=0&&hcol(r,'saldo final')>=0){h=i;H=r;break}}
      if(h<0){x.err='No tiene la columna "Saldo final" junto a "Código cuenta contable".';continue}
      const cc=hcol(H,'codigo cuenta','codigo','cuenta'),cn=hcol(H,'nombre cuenta'),ci=hcol(H,'identificacion','nit','documento'),ct=hcol(H,'nombre tercero','tercero'),cs=hcol(H,'saldo final'),cx=hcol(H,'transaccional');
      const top=R.slice(0,h).map(r=>(r||[]).map(v=>typeof v==='number'&&v>20000&&v<80000?XLSX.SSF.format('dd/mm/yyyy',v):v).filter(v=>v!==null&&v!==undefined&&v!=='').join(' ')).filter(Boolean).join(' ');
      x.nitF=(top.match(/\b(\d{6,10})-?\d?\b/)||[])[1]||'';const p=ciePer(top);x.m=p.m||(files.length===1?fm0:null);x.y=p.y||(p.m?null:a);
      const num=v=>typeof v==='number'?v:+String(v??'').replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.')||0;
      for(const r of R.slice(h+1)){if(!r)continue;const c=String(r[cc]??'').replace(/\D/g,'');if(!c)continue;
        const tr=cx>=0?norm(r[cx]):'';if(cx>=0&&!(tr==='si'||tr==='sí'))continue;if(cx<0&&ci>=0&&!r[ci])continue;
        if(!x.ctas.has(c))x.ctas.set(c,String(cn>=0?r[cn]??'':'').trim());const s=rr2(num(r[cs]));if(!s)continue;x.filas.push([c,idN(ci>=0?r[ci]:''),s,String(ct>=0?r[ct]??'':'').trim()])}
      if(!x.m)x.err='No encontré el mes en el encabezado del archivo. Cárguelo solo y elija el mes en la lista.';
      else if(x.y&&x.y!==a)x.err=`El archivo es de ${x.y}; aquí van los cierres de ${a}.`;
      else if(x.nitF&&x.nitF!==String(S.cfg.nit))x.err=`El NIT del archivo (${x.nitF}) no es el de la empresa abierta.`;
      else if(!x.filas.length)x.err='No trae saldos finales distintos de cero.';
      else{let d=0,c=0;for(const [,,s] of x.filas)s>0?d+=s:c-=s;x.d=d;x.c=c;if(Math.abs(d-c)>=1)x.err=`No cuadra: débitos ${fm(d)} y créditos ${fm(c)}.`}}
    catch(e){x.err='No se pudo leer: '+(e&&e.message||e)}}
  const vis=new Set();for(const x of out){if(!x.err&&vis.has(x.m))x.err='Hay otro archivo del mismo mes en esta carga.';if(!x.err)vis.add(x.m)}
  CIEP=out;msg.textContent='';renderCie()}
async function cieGuardar(){const P=(CIEP||[]).filter(x=>!x.err),n=S.cfg.nit,a=S.anio-1,msg=$('#ciemsg');if(!P.length)return;let nc=0,nt=0,ok=0;
  for(const x of P){const fal=salFaltan({filas:x.filas});for(const c of fal){const nm=x.ctas.get(c)||('CUENTA '+c);if(!validaC(c,nm)){addC(c,nm);nc++}}
    for(const [,id,,nom] of x.filas)if(id&&terAdd(id,nom,'s'))nt++;
    const rows=x.filas.map(r=>[r[0],r[1],r[2]]);CIE.m[x.m]={rows,src:x.file,at:Date.now()};
    if(db){try{await db.doc(CID(n,a,x.m)).set({anio:a,mes:x.m,json:JSON.stringify(rows),src:x.file,at:Date.now()});ok++}catch(e){}}else ok++}
  if(!db)lsSet(CLS2(n,a),CIE.m);if(nc)savePlan();if(nt)saveTer();CIEP=null;renderCie();
  msg.textContent=`Se ${ok===1?'guardó':'guardaron'} ${ok} de ${P.length} ${P.length===1?'mes':'meses'} de ${a}.${nc?` Se ${nc===1?'creó 1 cuenta':'crearon '+nc+' cuentas'} en el plan.`:''}${nt?` Se ${nt===1?'agregó 1 tercero':'agregaron '+nt.toLocaleString('es-CO')+' terceros'}.`:''}${ok<P.length?' Algunos meses no se pudieron guardar en línea; intente de nuevo.':''}`}
async function cieQuitar(m){const n=S.cfg.nit,a=S.anio-1;if(!(await ask(`¿Quitar los saldos de cierre de ${MESL[m]} de ${a}?`)))return;
  if(db){try{await db.doc(CID(n,a,m)).delete()}catch(e){$('#ciemsg').textContent='No se pudo quitar en línea.';return}}
  delete CIE.m[m];if(!db)lsSet(CLS2(n,a),CIE.m);renderCie()}
function renderCie(){if(VIEW!=='cierres'||!$('#v-cierres'))return;const n=S.cfg.nit,a=S.anio-1;
  if(!BASEP){loadBase().then(x=>{if(x)renderCie()});return}
  if(CIE.k!==n+'|'+a||!CIE.ok){$('#cieinfo').textContent='Cargando…';loadCie(n,a).then(renderCie);return}
  $('#cieanio').textContent=a;
  const box=$('#cieprev');
  if(CIEP){const ok=CIEP.filter(x=>!x.err);box.hidden=false;
    box.innerHTML=`<h3 style="margin-top:0">Revise antes de guardar</h3><div class="scroll"><table><tr><th>Archivo</th><th>Mes</th><th class="n">Saldos</th><th class="n">Débitos</th><th class="n">Créditos</th><th>Estado</th></tr>${CIEP.sort((p,q)=>(p.m||13)-(q.m||13)).map(x=>`<tr><td>${esc(x.file)}</td><td>${x.m?esc(MESL[x.m]):''}</td><td class="n">${x.filas.length.toLocaleString('es-CO')}</td><td class="n">${x.d!==undefined?fm(x.d):''}</td><td class="n">${x.c!==undefined?fm(x.c):''}</td><td${x.err?' class="dif"':''}>${x.err?esc(x.err):(CIE.m[x.m]?'Cuadra · reemplaza el que ya está':'Cuadra')}</td></tr>`).join('')}</table></div>
      <div class="row"><button class="pri" id="cieok"${ok.length?'':' disabled'}>Guardar ${ok.length} ${ok.length===1?'mes':'meses'}</button><button id="cieno">Cancelar</button></div>`}
  else{box.hidden=true;box.innerHTML=''}
  const ms=Object.keys(CIE.m).length;$('#cieinfo').textContent=`${ms} de 12 meses de ${a} cargados.`;
  let h=`<tr><th>Mes de ${a}</th><th class="n">Cuentas</th><th class="n">Terceros</th><th class="n">Activo</th><th class="n">Pasivo</th><th class="n">Patrimonio</th><th class="n">Resultado del año</th><th>Ecuación</th><th>Archivo</th><th></th></tr>`;
  for(let m=1;m<=12;m++){const x=CIE.m[m];if(!x){h+=`<tr><td>${esc(MESL[m])}</td><td colspan="8" class="legend">Sin cargar</td><td></td></tr>`;continue}
    const R=cieRes(x.rows),dif=rr2(R.act-R.pas-R.pat-R.res);
    h+=`<tr><td>${esc(MESL[m])}</td><td class="n">${R.ctas}</td><td class="n">${R.ters.toLocaleString('es-CO')}</td><td class="n">${fm(R.act)}</td><td class="n">${fm(R.pas)}</td><td class="n">${fm(R.pat)}</td><td class="n">${fm(R.res)}</td><td${Math.abs(dif)<1?'':' class="dif"'}>${Math.abs(dif)<1?'Cuadra':'Diferencia '+fm(dif)}</td><td>${esc(x.src)}</td><td><button class="sm" data-ciedel="${m}">Quitar</button></td></tr>`}
  $('#cietab').innerHTML=h}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ciefile'&&t.files.length){cieLeer([...t.files]);t.value=''}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='cieok'){cieGuardar();return}if(b.id==='cieno'){CIEP=null;renderCie();return}
  if(b.dataset.ciedel){cieQuitar(+b.dataset.ciedel)}});

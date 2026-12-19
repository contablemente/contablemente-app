/* Contablemente App · Tarea 54: cruce del listado DIAN (Excel) con las facturas XML descargadas, por mes.
   Cada documento del listado se busca entre los XML por el CUFE (primeros 20 caracteres) o, si no, por prefijo y folio con el NIT.
   Diferencias: del listado sin XML, XML que no están en el listado, y documentos con valor total distinto. */
function cruceMes(m){const L=((S.dian&&S.dian.docs)||[]).filter(x=>x.m===m&&!x.x),X=XD.docs.filter(d=>d.m===m),usados=new Set(),o={m,hayL:L.length>0,falta:[],sobra:[],dif:[],c:{lc:0,lv:0,xc:0,xv:0,lvc:0,lvv:0,xvc:0,xvv:0}};
  const byK=new Map(),byN=new Map();for(const d of X){byK.set(String(d.k).slice(0,20),d);const n=norm(d.pf).replace(/[^a-z0-9]/g,'');if(!byN.has(n))byN.set(n,[]);byN.get(n).push(d)}
  for(const x of L){const dir=x.e?'v':'c',sg=x.neg?-1:1;if(dir==='c'){o.c.lc++;o.c.lvc+=sg*x.tot}else{o.c.lv++;o.c.lvv+=sg*x.tot}
    let d=x.k&&!String(x.k).includes('|')?byK.get(String(x.k).slice(0,20)):null;
    if(!d){const nit=String(x.nit||'').replace(/\D/g,'');d=(byN.get(numDoc(x))||[]).find(z=>!usados.has(z.k)&&(!nit||String(z.nit).startsWith(nit)||nit.startsWith(String(z.nit))))}
    if(!d){o.falta.push({dir,t:x.t,pf:(x.pf||'')+(x.fo||''),nit:x.nit,nom:x.nom,f:x.f,vl:sg*x.tot,vx:null});continue}
    usados.add(d.k);if(Math.abs(Math.abs(d.tot)-Math.abs(x.tot))>1)o.dif.push({dir,t:x.t,pf:d.pf,nit:d.nit,nom:d.nom,f:d.f,vl:sg*x.tot,vx:(d.neg?-1:1)*d.tot})}
  for(const d of X){const sg=d.neg?-1:1;if(d.dir==='c'){o.c.xc++;o.c.xvc+=sg*d.tot}else{o.c.xv++;o.c.xvv+=sg*d.tot}
    if(o.hayL&&!usados.has(d.k))o.sobra.push({dir:d.dir,t:d.t,pf:d.pf,nit:d.nit,nom:d.nom,f:d.f,vl:null,vx:sg*d.tot})}
  o.n=o.falta.length+o.sobra.length+o.dif.length;return o}
function cruceCard(){const m=MESV,o=cruceMes(m),c=o.c,mn=MES[m]+' '+S.anio;
  const det=`Recibidas: listado ${c.lc} / XML ${c.xc} · Emitidas: listado ${c.lv} / XML ${c.xv}`;
  if(!o.hayL)return `<a class="pc" href="${lnk('conx')}"><span>Listado DIAN frente a XML</span><b>Sin listado</b><small>Cargue el listado DIAN de ${esc(mn)} (Mes › 1. Descargar de la DIAN, paso 3) para comparar</small></a>`;
  return `<a class="pc${o.n?' warn':''}" href="#palert" onclick="var a=document.getElementById('palert');if(a){a.scrollIntoView({behavior:'smooth'});return false}"><span>Listado DIAN frente a XML</span><b>${o.n?o.n+' diferencia'+(o.n>1?'s':''):'Cuadra'}</b><small>${esc(det)}</small></a>`}
function cruceAlert(){const box=$('#palert');if(!box)return;const o=cruceMes(MESV);
  if(!o.hayL||!o.n){box.hidden=true;box.innerHTML='';return}box.hidden=false;
  const c=o.c,fil=[...o.falta.map(x=>['Falta el XML',x]),...o.dif.map(x=>['Valor distinto',x]),...o.sobra.map(x=>['XML que no está en el listado',x])];
  const grp=(t,l,x)=>`<tr><td>${t}</td><td class="n">${l}</td><td class="n">${x}</td><td class="n${l!==x?' dif':''}">${l===x?'Cuadra':(x>l?'+':'')+(x-l)}</td></tr>`;
  box.innerHTML=`<h3 style="margin-top:0">Alerta: el listado DIAN y las facturas XML de ${MES[MESV]} ${S.anio} no coinciden</h3>
   <div class="scroll" style="max-width:760px"><table><tr><th></th><th class="n">Listado DIAN</th><th class="n">XML cargados</th><th class="n">Diferencia</th></tr>
   ${grp('Recibidas (cantidad)',c.lc,c.xc)}<tr><td>Recibidas (valor total)</td><td class="n">${fm(c.lvc)}</td><td class="n">${fm(c.xvc)}</td><td class="n${Math.abs(c.xvc-c.lvc)>1?' dif':''}">${Math.abs(c.xvc-c.lvc)>1?fm(c.xvc-c.lvc):'Cuadra'}</td></tr>
   ${grp('Emitidas (cantidad)',c.lv,c.xv)}<tr><td>Emitidas (valor total)</td><td class="n">${fm(c.lvv)}</td><td class="n">${fm(c.xvv)}</td><td class="n${Math.abs(c.xvv-c.lvv)>1?' dif':''}">${Math.abs(c.xvv-c.lvv)>1?fm(c.xvv-c.lvv):'Cuadra'}</td></tr></table></div>
   <h3>Documentos con diferencia (${fil.length})</h3>
   <div class="scroll" style="max-height:380px"><table><tr><th>Diferencia</th><th>Recibida o emitida</th><th>Fecha</th><th>Tipo</th><th>Prefijo-folio</th><th>NIT</th><th>Tercero</th><th class="n">Valor listado</th><th class="n">Valor XML</th></tr>
   ${fil.slice(0,200).map(([t,x])=>`<tr><td class="dif">${t}</td><td>${x.dir==='c'?'Recibida':'Emitida'}</td><td>${esc(x.f||'')}</td><td>${esc(x.t||'')}</td><td>${esc(x.pf||'')}</td><td>${esc(x.nit||'')}</td><td>${esc(x.nom||'')}</td><td class="n">${x.vl===null?'':fm(x.vl)}</td><td class="n">${x.vx===null?'':fm(x.vx)}</td></tr>`).join('')}</table></div>
   <div class="row"><a class="chip on" href="${lnk('conx')}">Ir a Mes › 1. Descargar de la DIAN para buscar las que faltan</a><a class="chip" href="${lnk('xcod')}">Ver Estado de codificación</a></div>
   <p class="legend">"Falta el XML": está en el listado y no se ha descargado. "XML que no está en el listado": puede ser de otro periodo o faltar en el Excel; vuelva a descargar el listado. "Valor distinto": el total del XML no es igual al del listado.</p>`}

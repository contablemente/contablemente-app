/* Página principal (opción B sin cifras): el encabezado queda solo con empresa, año y mes; el panel muestra en dos columnas
   el estado del mes como lista de tareas (con su botón para resolver) y los próximos vencimientos. Las cifras están en Mi Contablemente. */
function homeArma(){const pc=$('#pcards');if(!pc||VIEW!=='inicio'||pc.dataset.home==='1')return;const cards=[...pc.querySelectorAll('.pc')];if(!cards.length)return;
  const rows=[];for(const c of cards){const t=(c.querySelector('span')||{}).textContent||'',v=((c.querySelector('b')||{}).textContent||'').trim(),n=((c.querySelector('small')||{}).textContent||'').trim(),w=c.classList.contains('warn'),h=c.getAttribute('href')||'';
    if(/^Pr[oó]ximo/.test(t))continue;if(typeof pasEstados==='function'&&(/^Estado de|^Facturas XML|^Listado DIAN|sin codificar/i.test(t)))continue;let txt=`${t}: ${v}`,tag='',estado=w?'r':'b';
    if(/^Estado de/.test(t)){const ab=/abierto/i.test(v);txt=`${t.replace('Estado de ','')}: mes ${v.toLowerCase()}`;estado=ab?'b':'g';tag=ab?['Cerrar',lnk('cerrar')]:''}
    else if(/^Facturas XML/.test(t)){txt=`${v} facturas XML del mes`;if(n)txt+=` · ${n}`}
    else if(/^Listado DIAN/.test(t)){txt=`Listado DIAN y XML: ${v.toLowerCase()}`;estado=w?'r':/cuadra/i.test(v)?'g':'b';if(w)tag=['Revisar',h]}
    else if(/sin codificar/i.test(t)){const k=+v.replace(/\D/g,'')||0;txt=k?`${v} facturas sin codificar`:'Todas las facturas codificadas';estado=k?'r':'g';if(k)tag=['Codificar',lnk('xml')]}
    else if(/C[aá]mara/.test(t)){txt=`Cámara de Comercio: ${v.toLowerCase()}`;estado=/vigente/i.test(v)?'g':w?'r':'b';if(w||/sin cert/i.test(v))tag=[/sin cert/i.test(v)?'Cargar':'Actualizar',lnk('empresa')]}
    else if(/Pendientes del cliente|debe entregar el cliente/.test(t)){const k=+v||0;txt=k?`El cliente debe entregar ${k} ${k===1?'cosa':'cosas'}`:'El cliente no tiene entregas pendientes';estado=k?(w?'r':'b'):'g';if(k)tag=['Ver',lnk('pendcli')]}
    else if(h)tag=['Ver',h];
    rows.push({txt,tag,estado,n:/^Estado de|Facturas XML/.test(t)?'':n,h})}
  const col={r:'#D4537E',g:'#1D9E75',b:'#3fafe7'},mes=MESL?MESL[MESV]:'';
  let PS='',ph=0;if(typeof pasEstados==='function'){try{const P=pasEstados();ph=P.filter(x=>x.st==='g').length;
    PS=P.map((x,i)=>`<div class="hrow"><span class="hpaso ${x.st}">${x.st==='g'?'✓':i+1}</span><span class="htx">${esc(x.n)}<small>${esc(x.t)}</small></span><a class="htag${x.st==='r'?' r':''}" href="${esc(lnk(x.v))}">${x.st==='g'?'Ver':x.st==='r'?'Resolver':'Ir'}</a></div>`).join('')}catch(e){}}
  const L=rows.map(r=>`<div class="hrow"><span class="hdot" style="background:${col[r.estado]}"></span><span class="htx">${esc(r.txt)}${r.n&&r.estado==='r'?`<small>${esc(r.n)}</small>`:''}</span>${r.tag?`<a class="htag${r.estado==='r'?' r':''}" href="${esc(r.tag[1])}">${esc(r.tag[0])}</a>`:''}</div>`).join('');
  let V='<div class="hrow"><span class="htx">Cargando el calendario…</span></div>';
  if(typeof proxVenc==='function'&&typeof CALD!=='undefined'&&CALD){const P=proxVenc().slice(0,6);V=P.length?P.map(i=>{const d=faltan(i.f);return`<a class="hrow hv" href="${lnk('cal')}"><span class="hfe">${esc(fCorta(i.f).slice(0,6))}</span><span class="htx">${esc(i.n)}${i.per?`<small>${esc(i.per)}</small>`:''}</span><span class="htag${d<=7?' r':''}">${d===0?'Hoy':d+' d'}</span></a>`}).join(''):`<div class="hrow"><span class="htx">Sin vencimientos próximos. Revise las responsabilidades en el calendario.</span></div>`}
  else if(typeof loadCal==='function')loadCal().then(a=>{if(a){pc.dataset.home='';renderPanel()}});
  pc.dataset.home='1';pc.className='hgrid';
  pc.innerHTML=`<div class="hcol"><div class="hcap"><svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO.checklist||''}</svg>Pasos de ${esc(mes)}${PS?` · ${ph} de ${typeof pasEstados==='function'?pasEstados().length:8}`:''}</div>${PS}${L?`<div class="hsep">Avisos</div>${L}`:''}</div>
    <div class="hcol"><div class="hcap"><svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO.calendar||''}</svg>Próximos vencimientos<a class="hmas" href="${lnk('cal')}">Ver calendario</a></div>${V}</div>`}
{const o=window.renderPanel;if(typeof o==='function')window.renderPanel=function(...a){const pc=$('#pcards');if(pc){pc.dataset.home='';pc.className='pcards'}const r=o.apply(this,a);try{homeArma()}catch(e){}return r}}
{const o=window.renderHead;if(typeof o==='function')window.renderHead=function(...a){try{const k=$('#kpis'),v=$('#kvenc');if(k){k.hidden=true;k.innerHTML=''}if(v){v.hidden=true;v.innerHTML=''}}catch(e){}return}}
setTimeout(()=>{const k=$('#kpis'),v=$('#kvenc');if(k)k.hidden=true;if(v)v.hidden=true;if(typeof renderPanel==='function')renderPanel()},0);

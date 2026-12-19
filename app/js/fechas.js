/* Contablemente App · Tarea 185 (rediseño, paso 4): fechas en dd/mm/aaaa y botones de archivo en español. Solo presentación:
   - Cada <input type="date"> queda oculto (sigue guardando aaaa-mm-dd, como siempre) y a su lado aparece un campo de texto dd/mm/aaaa
     con un botón de calendario. Al escribir o elegir una fecha se copia al campo original en aaaa-mm-dd y se avisa con los mismos
     eventos input/change, así la lógica de la app no cambia.
   - Las fechas aaaa-mm-dd que la app escribe como texto en pantalla se muestran como dd/mm/aaaa (no se tocan campos ni datos).
   - <input type="file">: botón "Seleccionar archivo" y "Ningún archivo seleccionado" / nombre del archivo. */
(()=>{document.documentElement.lang='es-CO';
const iso2co=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?`${m[3]}/${m[2]}/${m[1]}`:''};
const co2iso=t=>{const m=/^\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\s*$/.exec(t||'');if(!m)return null;const d=+m[1],mo=+m[2],y=+m[3];
  const x=new Date(y,mo-1,d);if(x.getFullYear()!==y||x.getMonth()!==mo-1||x.getDate()!==d)return null;return`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`};
const hide='position:absolute!important;opacity:0!important;width:1px!important;height:1px!important;min-height:0!important;padding:0!important;border:0!important;pointer-events:none';
function fecha(inp){if(inp.dataset.pbf)return;inp.dataset.pbf='1';
  const w=document.createElement('span');w.className='pbfw';w.style.cssText='display:inline-flex;align-items:center;gap:4px;position:relative;max-width:100%';
  const t=document.createElement('input');t.type='text';t.inputMode='numeric';t.placeholder='dd/mm/aaaa';t.autocomplete='off';t.className='v pbft';
  t.style.cssText=(inp.getAttribute('style')||'')+';min-width:120px;width:130px;text-align:left';t.value=iso2co(inp.value);t.disabled=inp.disabled;if(inp.title)t.title=inp.title;
  const b=document.createElement('button');b.type='button';b.className='pbfb';b.dataset.keep='1';b.title='Abrir calendario';b.setAttribute('aria-label','Abrir calendario');b.textContent='📅';
  b.style.cssText='min-height:44px;min-width:44px;padding:0 8px';
  inp.parentNode.insertBefore(w,inp);w.appendChild(t);w.appendChild(b);w.appendChild(inp);inp.setAttribute('style',(inp.getAttribute('style')||'')+';'+hide);inp.tabIndex=-1;
  const set=iso=>{if(inp.value===iso)return;inp.value=iso;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))};
  t.addEventListener('change',e=>{e.stopPropagation();const v=t.value.trim();if(!v){t.style.borderColor='';set('');return}const iso=co2iso(v);
    if(!iso||(inp.min&&iso<inp.min)||(inp.max&&iso>inp.max)){t.style.borderColor='#FF383C';t.title='Escriba la fecha como dd/mm/aaaa'+(inp.min||inp.max?` (entre ${iso2co(inp.min)||'…'} y ${iso2co(inp.max)||'…'})`:'');return}
    t.style.borderColor='';t.value=iso2co(iso);set(iso)});
  t.addEventListener('input',e=>e.stopPropagation());
  t.addEventListener('keydown',e=>{if(e.key==='Enter'){t.dispatchEvent(new Event('change'));if(inp.form==null)inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}});
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(t.disabled)return;cal(b,t,inp,set)});
  inp.addEventListener('change',()=>{const v=iso2co(inp.value);if(t.value!==v)t.value=v});
  inp.addEventListener('input',()=>{const v=iso2co(inp.value);if(t.value!==v&&document.activeElement!==t)t.value=v})}

/* Calendario propio (tarea 202): dentro del artefacto el navegador no deja abrir el calendario nativo (showPicker se bloquea en iframes),
   así que el botón abre este. Elegir un día escribe la fecha igual que si se tecleara. Respeta min y max del campo. */
const MESC=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
let CAL=null;function calCerrar(){if(CAL){CAL.remove();CAL=null;document.removeEventListener('mousedown',calFuera,true);document.removeEventListener('keydown',calEsc,true)}}
function calFuera(e){if(CAL&&!CAL.contains(e.target)&&!e.target.closest('.pbfb'))calCerrar()}function calEsc(e){if(e.key==='Escape')calCerrar()}
function cal(btn,t,inp,set){if(CAL&&CAL.__b===btn){calCerrar();return}calCerrar();
  const hoy=new Date(),ini=co2iso(t.value)||inp.value||'';let y=ini?+ini.slice(0,4):hoy.getFullYear(),m=ini?+ini.slice(5,7)-1:hoy.getMonth();
  const c=document.createElement('div');c.className='pbcal';c.__b=btn;c.setAttribute('role','dialog');c.setAttribute('aria-label','Calendario');
  c.style.cssText='position:fixed;z-index:9999;background:var(--bg,#fff);color:inherit;border:1px solid #d1d1d6;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:10px;width:292px;font-size:14px';
  const iso=(Y,M,D)=>`${Y}-${String(M+1).padStart(2,'0')}-${String(D).padStart(2,'0')}`,bt='min-height:34px;min-width:34px;padding:0 6px;border-radius:8px;border:0;cursor:pointer;';
  const dibujar=()=>{const p1=(new Date(y,m,1).getDay()+6)%7,nd=new Date(y,m+1,0).getDate(),sel=co2iso(t.value)||inp.value,hoyI=iso(hoy.getFullYear(),hoy.getMonth(),hoy.getDate());
    const y0=Math.min(y,hoy.getFullYear())-60,y1=Math.max(y,hoy.getFullYear())+10;let h=`<div style="display:flex;gap:4px;align-items:center;justify-content:space-between;margin-bottom:6px">
      <button type="button" data-c="prev" aria-label="Mes anterior" style="${bt}">‹</button>
      <select data-c="mes" aria-label="Mes" style="min-height:34px">${MESC.map((n,i)=>`<option value="${i}"${i===m?' selected':''}>${n}</option>`).join('')}</select>
      <select data-c="anio" aria-label="Año" style="min-height:34px">${Array.from({length:y1-y0+1},(_,i)=>y1-i).map(a=>`<option${a===y?' selected':''}>${a}</option>`).join('')}</select>
      <button type="button" data-c="next" aria-label="Mes siguiente" style="${bt}">›</button></div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center">${['L','M','M','J','V','S','D'].map(d=>`<div style="font-size:12px;opacity:.6;padding:2px 0">${d}</div>`).join('')}`;
    for(let i=0;i<p1;i++)h+='<div></div>';
    for(let d=1;d<=nd;d++){const v=iso(y,m,d),fuera=(inp.min&&v<inp.min)||(inp.max&&v>inp.max),es=v===sel;
      h+=`<button type="button" data-d="${v}"${fuera?' disabled':''} aria-label="${d} de ${MESC[m]} de ${y}" style="${bt}${es?'background:#1C1C1E;color:#fff;':v===hoyI?'outline:1px solid #1E6EF4;background:transparent;':'background:transparent;'}${fuera?'opacity:.3;cursor:default;':''}">${d}</button>`}
    h+=`</div><div style="display:flex;justify-content:space-between;margin-top:8px"><button type="button" data-c="hoy" style="${bt}background:#E5E5EA">Hoy</button><button type="button" data-c="borrar" style="${bt}background:#E5E5EA">Borrar</button></div>`;c.innerHTML=h};
  const elegir=v=>{t.style.borderColor='';t.value=v?iso2co(v):'';set(v||'');calCerrar();t.focus()};
  c.addEventListener('click',e=>{const x=e.target.closest('button');if(!x)return;e.preventDefault();e.stopPropagation();
    if(x.dataset.d){elegir(x.dataset.d);return}const k=x.dataset.c;if(k==='prev'){m--;if(m<0){m=11;y--}}else if(k==='next'){m++;if(m>11){m=0;y++}}
    else if(k==='hoy'){elegir(iso(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()));return}else if(k==='borrar'){elegir('');return}dibujar()});
  c.addEventListener('change',e=>{e.stopPropagation();const k=e.target.dataset.c;if(k==='mes')m=+e.target.value;if(k==='anio')y=+e.target.value;dibujar()});
  c.addEventListener('input',e=>e.stopPropagation());
  dibujar();document.body.appendChild(c);CAL=c;const r=btn.getBoundingClientRect(),H=c.offsetHeight,W=c.offsetWidth;
  let top=r.bottom+4;if(top+H>innerHeight-8)top=Math.max(8,r.top-H-4);let left=Math.min(r.right-W,innerWidth-W-8);if(left<8)left=8;c.style.top=top+'px';c.style.left=left+'px';
  setTimeout(()=>{document.addEventListener('mousedown',calFuera,true);document.addEventListener('keydown',calEsc,true)},0);addEventListener('scroll',calCerrar,{once:true,capture:true})}
function archivo(inp){if(inp.dataset.pbf)return;inp.dataset.pbf='1';const w=document.createElement('span');w.className='pbaw';w.style.cssText='display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;position:relative';
  const b=document.createElement('button');b.type='button';b.dataset.keep='1';b.className='pbab';b.textContent='Seleccionar archivo';b.disabled=inp.disabled;
  const s=document.createElement('span');s.className='pbas legend';s.textContent='Ningún archivo seleccionado';
  inp.parentNode.insertBefore(w,inp);w.appendChild(b);w.appendChild(s);w.appendChild(inp);inp.setAttribute('style',(inp.getAttribute('style')||'')+';'+hide);inp.tabIndex=-1;
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();inp.click()});
  const upd=()=>{const f=inp.files;s.textContent=!f||!f.length?'Ningún archivo seleccionado':f.length===1?f[0].name:`${f.length} archivos seleccionados`};
  inp.addEventListener('change',()=>setTimeout(upd,0))}
/* fechas escritas como texto en pantalla: aaaa-mm-dd → dd/mm/aaaa */
const RX=/\b(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g,SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','SELECT','OPTION','CODE','PRE']);
function textos(root){const it=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentNode;if(!p||SKIP.has(p.nodeName)||p.isContentEditable)return NodeFilter.FILTER_REJECT;RX.lastIndex=0;return RX.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}});
  const L=[];while(it.nextNode())L.push(it.currentNode);for(const n of L){const v=n.nodeValue.replace(RX,'$3/$2/$1');if(v!==n.nodeValue)n.nodeValue=v}}
function attrs(root){root.querySelectorAll&&root.querySelectorAll('[title]').forEach(e=>{const v=e.title;RX.lastIndex=0;if(RX.test(v))e.title=v.replace(RX,'$3/$2/$1')})}
let T=null;const todo=()=>{T=null;document.querySelectorAll('input[type=date]:not([data-pbf])').forEach(fecha);document.querySelectorAll('input[type=file]:not([data-pbf])').forEach(archivo);
  const m=document.querySelector('main')||document.body;textos(document.body);attrs(m)};
const pronto=()=>{if(!T)T=setTimeout(todo,30)};
/* valores que la app pone por código (sin evento): mantener el texto al día */
setInterval(()=>{document.querySelectorAll('.pbfw').forEach(w=>{const t=w.querySelector('.pbft'),i=w.querySelector('input[type=date]');if(!t||!i||document.activeElement===t)return;const v=iso2co(i.value);if(t.value!==v&&!t.style.borderColor)t.value=v;t.disabled=i.disabled})},700);
document.addEventListener('DOMContentLoaded',()=>{todo();try{new MutationObserver(pronto).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}})})();

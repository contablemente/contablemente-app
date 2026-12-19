const $=id=>document.getElementById(id);
function pinta(j){$('est').textContent=!j?'Sin trabajo activo.':`${j.estado==='run'?'Descargando':j.estado==='pausa'?'En pausa':'Terminado'} · NIT ${j.nit||'—'}\n${j.de} a ${j.ha}\nListado: ${j.lis?(j.n.lis?'bajado':'pendiente'):'no'} · Recibidas: ${j.n.c} · Emitidas: ${j.n.v}${j.msg?'\n'+j.msg:''}`}
chrome.storage.local.get('job',x=>pinta(x.job));chrome.storage.onChanged.addListener(c=>{if(c.job)pinta(c.job.newValue)});
const upd=f=>chrome.storage.local.get('job',x=>{if(!x.job)return;f(x.job);chrome.storage.local.set({job:x.job})});
$('pau').onclick=()=>upd(j=>{j.estado='pausa';j.msg='En pausa.'});
$('seg').onclick=()=>upd(j=>{j.estado='run';j.msg='Sigue la descarga…'});
$('can').onclick=()=>chrome.storage.local.set({job:null});
const hoy=new Date().toISOString().slice(0,10);$('ha').value=hoy;$('de').value=hoy.slice(0,8)+'01';
$('go').onclick=async()=>{const[t]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!t||!/^https:\/\/catalogo-vpfe\.dian\.gov\.co\//.test(t.url||'')){$('est').textContent='Abra primero el portal de la DIAN (con el enlace del token) en esta pestaña.';return}
  const de=$('de').value,ha=$('ha').value;if(!de||!ha||de>ha){$('est').textContent='Revise las fechas.';return}
  const tipos=$('tipo').value,xml=$('xml').checked,lis=$('lis').checked?{de:ha.slice(0,4)+'-01-01',ha}:null,fases=[];if(lis)fases.push('lis');if(xml&&tipos.includes('c'))fases.push('c');if(xml&&tipos.includes('v'))fases.push('v');
  if(!fases.length){$('est').textContent='Marque el listado o los XML.';return}
  const job={id:Date.now(),nit:$('nit').value.replace(/\D/g,''),de,ha,tipos,lis,xml,only:null,fases,fase:fases[0],estado:'run',buscado:{},hechos:[],n:{lis:0,c:0,v:0},lisPrev:'',lisTries:0,pace:Math.max(5,+$('pace').value||7),msg:'Empezando…'};
  chrome.storage.local.set({job},()=>chrome.tabs.sendMessage(t.id,{cmd:'arrancar'}).catch(()=>{}))};

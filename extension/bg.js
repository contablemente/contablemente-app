/* Ordena las descargas del portal DIAN en Descargas/Contablemente DIAN/<NIT>/ mientras hay un trabajo activo. */
chrome.downloads.onDeterminingFilename.addListener((item,suggest)=>{
  const u=(item.referrer||'')+' '+(item.url||'')+' '+(item.finalUrl||'');
  if(!/dian\.gov\.co/i.test(u)&&!/^blob:https:\/\/catalogo-vpfe\.dian\.gov\.co/i.test(item.url||'')){suggest();return}
  chrome.storage.local.get('job',({job})=>{const nit=job&&job.nit?String(job.nit).replace(/\D/g,''):'sin-nit';
    const name=(item.filename||'documento').split(/[\\/]/).pop();suggest({filename:'Contablemente DIAN/'+nit+'/'+name,conflictAction:'uniquify'})});
  return true});

/* 1.2.8: al terminar el listado pedido desde Contablemente App, vuelve a la pestaña de la app (la que abrió el portal). */
chrome.runtime.onMessage.addListener((m,sender)=>{
  if(!m||m.cmd!=='cm-volver-app'||!sender.tab||sender.tab.openerTabId==null)return;
  try{chrome.tabs.update(sender.tab.openerTabId,{active:true},t=>{if(chrome.runtime.lastError||!t)return;try{chrome.windows.update(t.windowId,{focused:true})}catch(e){}})}catch(e){}
});

/* 1.2.9: el portal y la app no siempre pueden hablarse directo. El listado va del portal a la app por la extensión:
   portal (cs.js) -> aquí -> marco de la app (puente.js). El resultado del cargue vuelve por el mismo camino. */
const ses=chrome.storage.session||chrome.storage.local;
chrome.runtime.onMessage.addListener((m,sender,responder)=>{
  if(!m)return;
  if(m.cmd==='cm-listado'&&sender.tab){
    ses.set({['cmdian_'+m.tk]:sender.tab.id});
    chrome.tabs.query({},tabs=>{for(const t of tabs){if(t.id===sender.tab.id)continue;try{chrome.tabs.sendMessage(t.id,m,()=>void chrome.runtime.lastError)}catch(e){}}});
    responder({ok:true});return;
  }
  if((m.cmd==='cm-dian-recibido'||m.cmd==='cm-dian-cargue')&&sender.tab){
    try{chrome.tabs.update(sender.tab.id,{active:true},t=>{if(chrome.runtime.lastError||!t)return;try{chrome.windows.update(t.windowId,{focused:true})}catch(e){}})}catch(e){}
    if(m.cmd==='cm-dian-cargue')ses.get('cmdian_'+m.tk,x=>{const id=x&&x['cmdian_'+m.tk];if(id!=null)try{chrome.tabs.sendMessage(id,{cmd:'cm-resultado',tk:m.tk,estado:m.estado,mensaje:m.mensaje},()=>void chrome.runtime.lastError)}catch(e){}});
  }
});

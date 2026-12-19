/* La bandeja (descarga DIAN pedida al chat) se retiró el 11-dic-2026 (tarea 86): la descarga la hace la extensión
   Contablemente DIAN. Quedan funciones vacías para no romper las llamadas de otras partes de la app. */
let BANDRUN=false,BANDMSG='';
async function procBandeja(){}
function renderBand(){const b=$('#bandmsg');if(b){b.textContent='';b.hidden=true}}

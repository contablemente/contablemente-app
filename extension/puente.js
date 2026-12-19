/* 1.2.9: puente con Contablemente App. Corre solo dentro del marco de la app (frame.claudeusercontent.com) y solo actúa
   si la página es Contablemente App (tiene el botón "Bajar listado con la extensión").
   Entrega a la app el listado que bajó la extensión y le devuelve a la extensión el resultado del cargue. No envía datos a servidores. */
(() => {
  if (window.__cmPuente) return; window.__cmPuente = true;
  const esApp = () => !!document.getElementById('extlis');
  chrome.runtime.onMessage.addListener((m, _s, responder) => {
    if (!m || m.cmd !== 'cm-listado' || !esApp()) return;
    let buf = null;
    if (m.b64) { const bin = atob(m.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); buf = u.buffer }
    const d = { fuente: 'contablemente-dian', tipo: 'cm-dian-listado', via: 'puente', nit: m.nit, tk: m.tk, estado: m.estado, mensaje: m.mensaje || '', nombre: m.nombre || '' };
    if (buf) { d.buf = buf; window.postMessage(d, location.origin, [buf]) } else window.postMessage(d, location.origin);
    responder({ ok: true });
  });
  window.addEventListener('message', e => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object' || d.fuente !== 'contablemente-app') return;
    if (d.tipo !== 'cm-dian-cargue' && d.tipo !== 'cm-dian-recibido') return;
    try { chrome.runtime.sendMessage({ cmd: d.tipo, tk: String(d.tk || ''), estado: d.estado, mensaje: String(d.mensaje || '').slice(0, 300) }) } catch (x) {}
  });
})();

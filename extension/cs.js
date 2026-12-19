/* Contablemente DIAN · corre en catalogo-vpfe.dian.gov.co
   1) En el ingreso por token llena el formulario con los datos que la app pone después de # (t, u, c, p). No pulsa "Entrar".
   2) Con un trabajo de la app (#cmj=...) o del botón de la extensión: exporta el listado y baja los XML, uno por uno y a ritmo pausado.
   Nunca resuelve ni salta la verificación "Soy humano": si la DIAN la pide, se detiene y avisa. No guarda contraseñas ni envía datos a ningún servidor. */
(() => {
  if (window.__cmDian) return; window.__cmDian = true;
  const P = location.pathname.toLowerCase();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const tx = e => (e && (e.innerText || e.textContent)) || '';
  const slash = d => String(d || '').replace(/-/g, '/');
  /* si la extensión se actualizó con esta pestaña abierta, este script queda huérfano: se detiene en silencio */
  const extOk = () => { try { return !!(chrome.runtime && chrome.runtime.id) } catch (e) { return false } };
  const get = () => new Promise(r => { if (!extOk()) return r(null); try { chrome.storage.local.get(['job'], x => r((x && x.job) || null)) } catch (e) { r(null) } });
  const put = job => new Promise(r => { if (!extOk() || !job) return r(); try { chrome.storage.local.set({ job }, r) } catch (e) { r() } });
  let JOB = null, RUN = false;

  /* ---------- panel en la página ---------- */
  /* el aviso se puede mover arrastrando el título; la posición se recuerda */
  function arrastrable(host, handle) {
    try { const p = JSON.parse(localStorage.getItem('cdian-pos') || 'null'); if (p && p.x >= 0 && p.y >= 0 && p.x < innerWidth - 40 && p.y < innerHeight - 30) Object.assign(host.style, { left: p.x + 'px', top: p.y + 'px', right: 'auto', bottom: 'auto' }) } catch (e) {}
    handle.style.cursor = 'move'; handle.title = 'Arrastre para mover el aviso';
    handle.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return; ev.preventDefault(); const r = host.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top;
      const mv = e => { const x = Math.min(Math.max(0, e.clientX - dx), innerWidth - 60), y = Math.min(Math.max(0, e.clientY - dy), innerHeight - 30); Object.assign(host.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' }) };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); try { const b = host.getBoundingClientRect(); localStorage.setItem('cdian-pos', JSON.stringify({ x: Math.round(b.left), y: Math.round(b.top) })) } catch (e) {} };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
  }
  let host, root;
  function panel(txt, botones) {
    if (!host) {
      host = document.createElement('div'); host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647';
      root = host.attachShadow({ mode: 'open' }); document.documentElement.appendChild(host);
    }
    root.innerHTML = `<style>.b{font:14px/1.45 system-ui,Segoe UI,Arial;background:#06222e;color:#fff;border-radius:12px;padding:12px 14px;max-width:360px;box-shadow:0 6px 24px rgba(0,0,0,.25)}
      .t{font-weight:700;color:#ff6fa3;margin-bottom:4px}.r{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}button{font:inherit;border:0;border-radius:8px;padding:6px 10px;cursor:pointer;background:#ff2e7e;color:#fff}button.g{background:#2b4b57}</style>
      <div class="b"><div class="t">Contablemente DIAN</div><div id="m"></div><div class="r" id="r"></div></div>`;
    root.getElementById('m').textContent = txt; arrastrable(host, root.querySelector('.t'));
    root.querySelector('.t').insertAdjacentHTML('beforeend', '<span style="float:right;font-weight:400;color:#9fb3bb;font-size:12px">⠿ mover</span>');
    const r = root.getElementById('r');
    for (const [l, fn, g] of (botones || [])) { const b = document.createElement('button'); b.textContent = l; if (g) b.className = 'g'; b.onclick = fn; r.appendChild(b) }
  }
  const resumen = j => `NIT ${j.nit || '—'} · ${j.de} a ${j.ha}. Listado: ${j.lis ? (j.n.lis ? 'bajado' : 'pendiente') : 'no'} · Recibidas: ${j.n.c} · Emitidas: ${j.n.v}`;
  async function aviso(msg, pausar) {
    JOB = await get(); if (!JOB) return;
    JOB.msg = msg; if (pausar) JOB.estado = 'pausa'; await put(JOB); pintar();
  }
  function pintar() {
    const j = JOB; if (!j) return;
    const b = j.estado === 'run' ? [['Pausar', pausa, 1], ['Cancelar', cancelar, 1]] : j.estado === 'pausa' ? [['Seguir', seguir], ['Cancelar', cancelar, 1]] : [['Cerrar', () => { host.remove(); host = null }, 1]];
    panel((j.msg ? j.msg + '\n' : '') + resumen(j), b);
  }
  async function pausa() { JOB = await get(); if (!JOB) return; JOB.estado = 'pausa'; JOB.msg = 'En pausa.'; await put(JOB); pintar() }
  async function seguir() { JOB = await get(); if (!JOB) return; JOB.estado = 'run'; JOB.msg = 'Sigue la descarga…'; await put(JOB); pintar(); arrancar() }
  async function cancelar() { await put(null); JOB = null; panel('Trabajo cancelado. Lo descargado quedó en Descargas › Contablemente DIAN.', [['Cerrar', () => { host.remove(); host = null }, 1]]) }
  chrome.storage.onChanged.addListener(ch => { if (ch.job) { JOB = ch.job.newValue || null; if (JOB) pintar(); if (JOB && JOB.estado === 'run' && !RUN) arrancar() } });
  chrome.runtime.onMessage.addListener(m => { if (m && m.cmd === 'arrancar') { get().then(j => { JOB = j; pintar(); arrancar() }) } });

  /* ---------- 1. ingreso por token ---------- */
  function llenarIngreso() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.get('t')) return false;
    const set = (el, v) => { if (!el || !v) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) };
    if (P.includes('companylogin')) {
      const b = document.getElementById('legalRepresentative') || [...document.querySelectorAll('button,a')].find(x => /representante legal/i.test(x.textContent)); if (b) b.click();
      setTimeout(() => {
        const s = document.getElementById('CompanyIdentificationType'), f = s && s.closest('form');
        if (!f) { panel('No encontré el formulario de Representante legal. Llénelo a mano.'); return }
        set(s, h.get('t')); set(f.querySelector('[name="UserCode"]'), h.get('u')); set(f.querySelector('[name="CompanyCode"]'), h.get('c'));
        panel('Datos listos: NIT ' + h.get('c') + ' y documento del representante. Resuelva la verificación "Soy humano" y pulse Entrar. Después busque el correo del token desde Contablemente App.');
      }, 400);
    } else if (P.includes('personlogin')) {
      const f = document.getElementById('PersonCode') ? document.getElementById('PersonCode').closest('form') : null;
      set(document.getElementById('PersonIdentificationType'), h.get('t')); set(document.getElementById('PersonCode'), h.get('p'));
      panel(f ? 'Datos listos. Resuelva la verificación "Soy humano" y pulse Entrar.' : 'No encontré el formulario de Persona. Llénelo a mano.');
    }
    return true;
  }

  /* ---------- 2. trabajo de descarga ---------- */
  function leerTrabajo() {
    const m = location.hash.match(/cmj=([^&]+)/); if (!m) return null;
    try { const t = decodeURIComponent(escape(atob(decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/')))); return JSON.parse(t) } catch (e) { return null }
  }
  function nuevoTrabajo(o) {
    const tipos = o.tipo || 'cv', xml = o.xml !== false;
    const fases = []; if (o.lis) fases.push('lis'); if (xml && tipos.includes('c')) fases.push('c'); if (xml && tipos.includes('v')) fases.push('v');
    return { id: Date.now(), nit: String(o.nit || '').replace(/\D/g, ''), razon: o.razon || '', de: o.de, ha: o.ha, tipos, lis: o.lis || null, xml, only: o.only || null,
      fases, fase: fases[0] || 'fin', estado: 'run', buscado: {}, hechos: [], n: { lis: 0, c: 0, v: 0 }, lisPrev: '', lisTries: 0, pace: o.pace || 7, msg: 'Empezando…',
      /* 1.2.7: si el trabajo viene de "Bajar listado con la extensión", el listado se le entrega también a la pestaña de la app */
      envio: o.envio === 'app' ? 'app' : '', tk: String(o.tk || '').slice(0, 64), orig: /^https:\/\/[\w.-]+(:\d+)?$/.test(String(o.orig || '')) ? String(o.orig) : '' };
  }
  const RUTA = { lis: '/Document/Export', c: '/Document/Received', v: '/Document/Sent' };
  const enLogin = () => /\/user\/(companylogin|personlogin|login|authtoken)/.test(P) || !!document.getElementById('CompanyIdentificationType');
  async function avanzar() { JOB = await get(); const i = JOB.fases.indexOf(JOB.fase); JOB.fase = JOB.fases[i + 1] || 'fin'; JOB.lisTries = 0; await put(JOB); }
  const vivo = async () => { JOB = await get(); return JOB && JOB.estado === 'run' };

  async function rango(sel, de, ha) {
    return new Promise(r => {
      const h = e => { if (e.source === window && e.data && e.data.cmd === 'cm-range-ok' && e.data.sel === sel) { window.removeEventListener('message', h); r(e.data.ok) } };
      window.addEventListener('message', h); window.postMessage({ cmd: 'cm-range', sel, de, ha }, '*'); setTimeout(() => r(false), 2500);
    });
  }
  async function rangoFmt(sel, de, ha, fmt) {
    return new Promise(r => {
      const h = e => { if (e.source === window && e.data && e.data.cmd === 'cm-range-ok' && e.data.sel === sel) { window.removeEventListener('message', h); r(e.data.ok) } };
      window.addEventListener('message', h); window.postMessage({ cmd: 'cm-range', sel, de, ha, fmt }, '*'); setTimeout(() => r(false), 2500);
    });
  }
  const setv = (el, v) => { if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) };
  const boton = re => [...document.querySelectorAll('button,a,input[type=submit],input[type=button]')].find(b => vis(b) && re.test((tx(b) || b.value || b.title || '').trim()));
  /* verificación de la DIAN: si hay casilla de Cloudflare y aún no tiene respuesta, se espera a que la persona la resuelva */
  const tsOk = () => { const t = [...document.querySelectorAll('[name="cf-turnstile-response"]')]; return !t.length || t.some(x => x.value && x.value.length > 10) };
  async function esperarVerificacion() {
    for (let i = 0; i < 90; i++) { if (tsOk()) return true; if (!(await vivo())) return false; await sleep(1000) }
    await aviso('La DIAN pide la verificación "Soy humano" (o frenó las descargas). Resuélvala en la página y pulse Seguir.', true); return false;
  }

  function hrefFila(r) { const a = r && r.querySelector('a[href]:not([href="#"]),a .fa-download'); const x = a && (a.closest ? a.closest('a') : a); return x ? x.getAttribute('href') || '' : '' }
  /* 1.2.7: entrega el listado a la pestaña de Contablemente App que abrió el portal (window.opener). No lo envía a ningún servidor. */
  function enviarApp(datos) {
    try {
      if (!JOB || JOB.envio !== 'app' || !window.opener) return false;
      const m = Object.assign({ fuente: 'contablemente-dian', tipo: 'cm-dian-listado', nit: JOB.nit, tk: JOB.tk }, datos);
      if (datos.buf) window.opener.postMessage(m, JOB.orig || '*', [datos.buf]); else window.opener.postMessage(m, JOB.orig || '*');
      return true;
    } catch (e) { return false }
  }
  /* lee el archivo del listado desde la DIAN (misma sesión) para entregarlo a la app */
  async function leerListado(href) {
    if (!href || href === '#' || /^javascript:/i.test(href)) return { ok: false, motivo: 'no encontré el enlace del archivo' };
    try {
      const r = await fetch(new URL(href, location.href).href, { credentials: 'include' });
      if (!r.ok) return { ok: false, http: true, motivo: 'la DIAN respondió ' + r.status };
      const buf = await r.arrayBuffer();
      if (!buf.byteLength) return { ok: false, motivo: 'el archivo llegó vacío' };
      if (buf.byteLength > 50 * 1024 * 1024) return { ok: false, motivo: 'el archivo pesa más de 50 MB' };
      const cd = r.headers.get('content-disposition') || '', mm = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)/i);
      let nombre = mm ? decodeURIComponent(mm[1]) : 'listado-dian-' + (JOB.nit || '') + '.zip';
      const u8 = new Uint8Array(buf, 0, 2); if (!/\.(zip|xlsx|xls|csv)$/i.test(nombre)) nombre += (u8[0] === 0x50 && u8[1] === 0x4b ? '.zip' : '.xlsx');
      return { ok: true, buf, nombre };
    } catch (e) { return { ok: false, motivo: String(e && e.message || e) } }
  }
  /* 1.2.8: vuelve a la pestaña de la app y muestra aquí el resultado del cargue que la app responde */
  function volverApp() { try { chrome.runtime.sendMessage({ cmd: 'cm-volver-app' }) } catch (e) {} }
  window.addEventListener('message', async e => {
    const d = e.data; if (!d || typeof d !== 'object' || d.fuente !== 'contablemente-app' || d.tipo !== 'cm-dian-cargue') return;
    if (!window.opener || e.source !== window.opener) return;
    const J = await get(); if (!J || J.tk !== d.tk) return;
    J.envioMsg = 'Contablemente App: ' + String(d.mensaje || '').slice(0, 300); J.msg = J.estado === 'fin' ? 'Terminado. ' + J.envioMsg : J.envioMsg; await put(J); JOB = J; pintar();
  });
  /* 1.2.9: además de window.opener, el listado viaja por la extensión hasta el marco de la app (puente.js) */
  function enviarPorExtension(L) {
    try {
      const m = { cmd: 'cm-listado', nit: JOB.nit, tk: JOB.tk, estado: L.ok ? 'ok' : 'error', nombre: L.nombre || '' };
      if (L.ok) { const u = new Uint8Array(L.buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); m.b64 = btoa(s) }
      else m.mensaje = (L.http ? 'La DIAN no entregó el listado (' : 'La extensión no pudo leer el listado (') + L.motivo + ').';
      chrome.runtime.sendMessage(m); return true;
    } catch (e) { return false }
  }
  chrome.runtime.onMessage.addListener(async m => {
    if (!m || m.cmd !== 'cm-resultado') return; const J = await get(); if (!J || J.tk !== m.tk) return;
    J.envioMsg = 'Contablemente App: ' + String(m.mensaje || '').slice(0, 300); J.msg = J.estado === 'fin' ? 'Terminado. ' + J.envioMsg : J.envioMsg; await put(J); JOB = J; pintar();
  });
  function mandarListado(L) {
    const aMano = 'Súbalo a mano desde Descargas › Contablemente DIAN › ' + (JOB.nit || 'sin-nit') + '.';
    const porExt = enviarPorExtension(L);
    if (!window.opener) return porExt ? (L.ok ? 'Listado bajado y enviado a Contablemente App. Esperando el resultado del cargue…' : 'La DIAN no entregó el listado.') : 'Listado bajado, pero no pude comunicarme con Contablemente App. ' + aMano;
    if (L.ok) return enviarApp({ estado: 'ok', nombre: L.nombre, buf: L.buf.slice(0) }) || porExt ? 'Listado bajado y enviado a Contablemente App. Esperando el resultado del cargue…' : 'Listado bajado; no lo pude enviar a la app. ' + aMano;
    enviarApp({ estado: 'error', mensaje: (L.http ? 'La DIAN no entregó el listado (' : 'La extensión no pudo leer el listado (') + L.motivo + '). ' + (L.http ? 'Bájelo de la tabla de exportaciones de la DIAN y súbalo a mano.' : aMano) });
    return L.http ? 'La DIAN no entregó el listado (' + L.motivo + '). Bájelo de la tabla de exportaciones.' : 'Listado bajado; no lo pude enviar a la app.';
  }

  async function faseListado() {
    if (!P.includes('/document/export')) { location.href = RUTA.lis; return }
    const filas = () => [...document.querySelectorAll('table tbody tr')].filter(vis);
    if (JOB.fase === 'lis' && !JOB.lisAt) {
      JOB.lisPrev = tx(filas()[0]); JOB.lisPrevH = hrefFila(filas()[0]); JOB.lisPrevN = filas().length; await put(JOB);
      await rango('#export-range', JOB.lis.de, JOB.lis.ha);
      setv(document.getElementById('StartDate'), slash(JOB.lis.de)); setv(document.getElementById('EndDate'), slash(JOB.lis.ha));
      const g = document.getElementById('filter-groups'); if (g) setv(g, '0');
      const ex = boton(/exportar/i); if (!ex) { await aviso('No encontré el botón Exportar del listado. Expórtelo a mano y pulse Seguir.', true); await avanzar(); return }
      if (!(await esperarVerificacion())) return;
      ex.click(); await sleep(1500);
      const si = [...document.querySelectorAll('.modal.show button,.modal.in button,.swal2-popup button,.bootbox button,button')].find(b => vis(b) && /^(s[ií]|aceptar|confirmar)$/i.test(tx(b).trim()));
      if (si) si.click();
      JOB = await get(); JOB.lisAt = Date.now(); JOB.msg = 'Listado pedido a la DIAN. Espero a que esté listo para bajarlo…'; await put(JOB); pintar();
      await sleep(20000); if (await vivo()) location.reload(); return;
    }
    /* esperando el archivo */
    const f0 = filas()[0];
    /* 1.2.6: las filas de dos exportaciones del mismo rango tienen el mismo texto; la nueva se reconoce por su enlace de descarga o porque hay más filas */
    const nueva = f0 && (JOB.lisPrevH !== undefined ? (hrefFila(f0) && hrefFila(f0) !== JOB.lisPrevH) || filas().length > (JOB.lisPrevN || 0) : tx(f0) !== JOB.lisPrev);
    const dl = nueva ? f0.querySelector('a[href*="ownload"],button[title*="escarg" i],a[title*="escarg" i],.fa-download,.download,a[href$=".zip"]') : null;
    if (dl) { const el = dl.closest('a,button') || dl, href = (el.getAttribute && el.getAttribute('href')) || hrefFila(f0);
      /* 1.2.7: primero lee el archivo para la app; si la DIAN responde con error no se pulsa el enlace (evita quedar en una página de error) */
      const L = JOB.envio === 'app' ? await leerListado(href) : null;
      if (!(L && L.http)) el.click();
      JOB = await get(); JOB.n.lis = L && L.http ? 0 : 1; JOB.msg = 'Listado bajado.';
      if (L) { JOB.msg = mandarListado(L); JOB.envioMsg = JOB.msg }
      await put(JOB); pintar();
      await sleep(4000); await avanzar(); setTimeout(arrancar, 800); return }
    JOB = await get(); JOB.lisTries = (JOB.lisTries || 0) + 1;
    if (JOB.lisTries > 30) { JOB.msg = 'El listado no estuvo listo en 15 minutos: bájelo usted de la tabla de exportaciones. Sigo con los XML.'; await put(JOB); enviarApp({ estado: 'error', mensaje: 'El listado no estuvo listo en la DIAN en 15 minutos. Bájelo de la tabla de exportaciones y súbalo a mano.' }); await avanzar(); setTimeout(arrancar, 800); return }
    await put(JOB); pintar(); await sleep(30000); if (await vivo()) location.reload();
  }

  /* botón de descarga de cada fila de resultados: la DIAN ha cambiado la clase del ícono, así que se busca por varias señales */
  function botonesDescarga() {
    const sel = '.download-document,[class*="download" i],[title*="escarg" i],[aria-label*="escarg" i],[href*="ownload" i],.fa-download,.mdi-download';
    const out = [];
    for (const tr of document.querySelectorAll('table tbody tr')) {
      if (!vis(tr)) continue;
      let b = tr.querySelector(sel);
      if (!b) { const c = tr.querySelector('td'); b = c && c.querySelector('a,button,i,svg,span[role=button]') }
      if (b) out.push(b.closest('a,button') || b);
    }
    return out;
  }
  function coincide(tr) {
    if (!JOB.only || !JOB.only.length) return true;
    const h = tr.innerHTML.toLowerCase(), t = norm(tx(tr));
    const hx = (h.match(/[0-9a-f]{40,}/g) || []), sin = t.replace(/\s+/g, ''), nitOk = o => !o.nit || sin.includes(String(o.nit).replace(/\D/g, ''));
    return JOB.only.some(o => {
      const k = String(o.k || '').toLowerCase();
      if (k && (h.includes(k) || hx.some(x => x.startsWith(k)))) return true;
      const raw = String(tx(tr) || '').toLowerCase(), fo = String(o.fo || '').replace(/\D/g, ''), pf = String(o.pf || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (fo && new RegExp('(^|[^0-9])' + (pf ? pf + '[^a-z0-9]{0,3}' : '') + fo + '([^0-9]|$)').test(raw.replace(/[^a-z0-9]+/g, m => m.length > 3 ? '    ' : m)) && nitOk(o)) return true;
      if (fo && pf && new RegExp('(^|[^a-z0-9])' + pf + '([^a-z0-9]|$)').test(raw) && new RegExp('(^|[^0-9])' + fo + '([^0-9]|$)').test(raw) && nitOk(o)) return true;
      return !fo && !!(o.n && sin.includes(norm(o.n)) && nitOk(o));
    });
  }
  /* siguiente página de resultados: botón "siguiente" o el número que sigue al de la página activa */
  function siguientePagina() {
    const ok = x => x && vis(x) && !x.disabled && !x.closest('.disabled') && x.getAttribute('aria-disabled') !== 'true';
    const c = [...document.querySelectorAll('.paginate_button.next a,a.paginate_button.next,li.next a,a[aria-label="Next"],a[aria-label*="iguiente" i],button[aria-label*="iguiente" i],button[aria-label="Next"],.page-item.next a,.pagination a,.pagination button,a,button')]
      .find(x => ok(x) && (/next|siguiente/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.className || '') + ' ' + ((x.parentElement && x.parentElement.className) || '')) || /^(siguiente|›|»|>|>>)$/i.test(tx(x).trim())) && !/prev|anterior/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.className || '')));
    if (c) return c;
    const act = document.querySelector('.pagination .active,.paginate_button.current,.page-item.active,[aria-current="page"]');
    const sig = act && (act.nextElementSibling || (act.parentElement && act.parentElement.nextElementSibling));
    const a = sig && (sig.matches('a,button') ? sig : sig.querySelector('a,button'));
    return ok(a) && /^\d+$/.test(tx(a).trim()) ? a : null;
  }
  async function faseXml(f) {
    const ruta = RUTA[f].toLowerCase(); if (!P.includes(ruta)) { location.href = RUTA[f]; return }
    if (!JOB.buscado[f]) {
      await rangoFmt('#dashboard-report-range', JOB.de, JOB.ha, 'YYYY/MM/DD');
      setv(document.getElementById('startDate'), slash(JOB.de)); setv(document.getElementById('endDate'), slash(JOB.ha));
      const dr = document.getElementById('dashboard-report-range'); if (dr) dr.value = slash(JOB.de) + ' - ' + slash(JOB.ha);
      /* la DIAN no responde la búsqueda sin la verificación de Cloudflare: se espera a que esté lista (o a que la persona la resuelva) */
      JOB = await get(); JOB.msg = (f === 'c' ? 'Recibidas' : 'Emitidas') + ': esperando la verificación de la DIAN para buscar…'; await put(JOB); pintar();
      if (!(await esperarVerificacion())) return;
      JOB = await get(); JOB.buscado[f] = true; JOB.msg = (f === 'c' ? 'Recibidas' : 'Emitidas') + ': buscando documentos del ' + JOB.de + ' al ' + JOB.ha + '…'; await put(JOB); pintar();
      const b = boton(/^buscar$/i) || document.querySelector('#btnSearch,#search,button[type=submit]'); if (b) b.click();
      await sleep(5000);
    }
    const len = document.querySelector('select[name$="_length"]'); if (len && len.options.length) { const mx = [...len.options].map(o => o.value).sort((a, b) => (+b || 0) - (+a || 0))[0]; if (len.value !== mx) { setv(len, mx); await sleep(2500) } }
    for (let pag = 0; pag < 500; pag++) {
      let btns = botonesDescarga();
      for (let w = 0; !btns.length && w < 40; w++) { await sleep(1000); btns = botonesDescarga() }
      for (const b of btns) {
        if (!(await vivo())) return;
        const tr = b.closest('tr') || b.parentElement, key = (tr.innerHTML.match(/[0-9a-f]{96}/i) || [])[0] || norm(tx(tr)).slice(0, 160);
        JOB.filas = (JOB.filas || 0) + 1;
        if (JOB.hechos.includes(key) || !coincide(tr)) continue;
        if (!(await esperarVerificacion())) return;
        if (typeof b.click === "function") b.click(); else b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        JOB = await get(); JOB.hechos.push(key); JOB.n[f]++; JOB.msg = `${f === 'c' ? 'Recibidas' : 'Emitidas'}: descargando, ${JOB.n[f]} van.`; await put(JOB); pintar();
        await sleep((JOB.pace || 7) * 1000 + Math.random() * 3000);
      }
      const nx = siguientePagina();
      if (!nx) break;
      const antes = tx(document.querySelector('table tbody tr') || document.body).slice(0, 200);
      nx.click();
      let cambio = false; for (let w = 0; w < 20 && !cambio; w++) { await sleep(1000); cambio = tx(document.querySelector('table tbody tr') || document.body).slice(0, 200) !== antes }
      if (!cambio) break;
    }
    JOB = await get(); JOB.msg = `${f === 'c' ? 'Recibidas' : 'Emitidas'} terminadas: ${JOB.n[f]} descargadas${JOB.only && JOB.only.length ? ` de ${JOB.only.length} que faltaban (${JOB.filas || 0} filas revisadas en el portal${!JOB.filas ? '; la búsqueda no mostró documentos: revise el rango de fechas y pulse Buscar en el portal' : ''})` : ''}.`; await put(JOB); await avanzar(); setTimeout(arrancar, 800);
  }

  async function arrancar() {
    if (RUN) return; RUN = true;
    try {
      JOB = await get(); if (!JOB || JOB.estado !== 'run') return;
      if (enLogin()) { await aviso('No hay sesión abierta en la DIAN. Abra el enlace del token y pulse Seguir.', true); return }
      pintar();
      if (JOB.fase === 'lis') await faseListado();
      else if (JOB.fase === 'c' || JOB.fase === 'v') await faseXml(JOB.fase);
      else if (JOB.fase === 'fin') { JOB.estado = 'fin';
        if (JOB.envio === 'app') { JOB.msg = 'Terminado. ' + (JOB.envioMsg || 'No se pudo enviar el listado a Contablemente App.') + ' El archivo también quedó en Descargas › Contablemente DIAN › ' + (JOB.nit || 'sin-nit') + '.'; await put(JOB); pintar(); volverApp() }
        else { JOB.msg = 'Terminado. Los archivos están en Descargas › Contablemente DIAN › ' + (JOB.nit || 'sin-nit') + '. Arrástrelos a Contablemente App.'; await put(JOB); pintar() } }
    } finally { RUN = false }
  }

  (async () => {
    if (llenarIngreso()) return;
    const t = leerTrabajo();
    if (t) { history.replaceState(null, '', location.pathname + location.search); JOB = nuevoTrabajo(t); await put(JOB); }
    else JOB = await get();
    if (JOB) { pintar(); if (JOB.estado === 'run') setTimeout(arrancar, 1500) }
  })();
})();

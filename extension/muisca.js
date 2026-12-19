/* Contablemente DIAN · corre en muisca.dian.gov.co/WebIdentidadLogin
   Llena el ingreso a los servicios en línea de la DIAN con los datos que la app pone después de #cml= (NIT de la empresa,
   tipo y número de documento de quien ingresa). Nunca escribe la contraseña, no marca la aceptación del tratamiento de datos
   y no pulsa "Ingresar": eso lo hace la persona. No guarda datos ni los envía a ningún servidor. */
(() => {
  if (window.__cmMuisca) return; window.__cmMuisca = true;
  const m = /[#&]cml=([^&]+)/.exec(location.hash || ''); if (!m) return;
  let D; try { let v = m[1]; for (let i = 0; i < 3 && /%[0-9a-f]{2}/i.test(v); i++) v = decodeURIComponent(v); v = v.replace(/-/g, '+').replace(/_/g, '/'); D = JSON.parse(decodeURIComponent(escape(atob(v)))) } catch (e) { return }
  history.replaceState(null, '', location.pathname + location.search); /* la cédula no queda en la barra de direcciones */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const tx = e => (e && (e.innerText || e.textContent)) || '';
  const espera = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const x = f(); if (x) return x; await sleep(250) } return null };
  const setv = (el, v) => { el.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('blur', { bubbles: true })) };
  const clic = el => ['mousedown', 'mouseup', 'click'].forEach(t => el.dispatchEvent(new MouseEvent(t, { bubbles: true })));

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
  function panel(txt, ok) {
    if (!host) { host = document.createElement('div'); host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647'; root = host.attachShadow({ mode: 'open' }); document.documentElement.appendChild(host) }
    root.innerHTML = `<div style="font:14px/1.45 system-ui,sans-serif;max-width:340px;background:#fff;color:#111;border:2px solid ${ok ? '#0a7d4f' : '#b45309'};padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.18)"><b>Contablemente DIAN</b><div style="margin-top:6px;white-space:pre-line"></div><button style="margin-top:8px;font:inherit;padding:4px 10px;cursor:pointer">Cerrar</button></div>`;
    root.querySelector('div div').textContent = txt; root.querySelector('button').onclick = () => host.remove();
    const hd = root.querySelector('b'); hd.style.display = 'block'; hd.insertAdjacentHTML('beforeend', '<span style="float:right;font-weight:400;color:#6b7280;font-size:12px">⠿ mover</span>'); arrastrable(host, hd);
  }
  (async () => {
    const quien = D.modo === 'propio' ? /nombre propio/i : /nombre de un tercero/i;
    const op = await espera(() => [...document.querySelectorAll('button')].find(b => vis(b) && quien.test(tx(b))));
    if (!op) { panel('No encontré las opciones de ingreso de la DIAN. Recargue la página o llene los datos a mano.'); return }
    clic(op); await sleep(800);
    if (D.modo !== 'propio') {
      const org = await espera(() => { const e = document.querySelector('input[name=numDocumentoOrg]'); return vis(e) && e });
      if (!org) { panel('No apareció la casilla del NIT del tercero. Llene los datos a mano.'); return }
      setv(org, String(D.nit || '').replace(/\D/g, ''));
    }
    const ms = await espera(() => { const e = document.querySelector('mat-select[name=tipoDocumento],mat-select'); return vis(e) && e });
    let tipoOk = false;
    if (ms) {
      clic(ms.querySelector('.mat-select-trigger') || ms);
      const os = await espera(() => { const l = [...document.querySelectorAll('mat-option')]; return l.length ? l : null }, 4000);
      const want = norm(D.tipo || 'Cédula de ciudadanía');
      const o = os && (os.find(x => norm(tx(x)) === want) || os.find(x => norm(tx(x)).includes(want)));
      if (o) { clic(o.querySelector('.mat-option-text') || o); tipoOk = true } else document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await sleep(400);
    }
    const doc = await espera(() => { const e = document.querySelector('input[name=numDocumento]'); return vis(e) && e });
    if (doc) setv(doc, String(D.doc || '').replace(/\D/g, ''));
    const pw = document.querySelector('input[name=password]'); if (pw) pw.focus();
    panel(`${D.razon ? D.razon + '\n' : ''}${D.modo === 'propio' ? 'Ingreso a nombre propio' : 'NIT ' + D.nit + ' · ' + (D.quien || 'representante legal')}${tipoOk ? '' : '\nRevise el tipo de documento: no lo pude elegir.'}\n\nAhora escriba la contraseña, acepte el tratamiento de datos y pulse "Ingresar". Si la DIAN pide verificación, resuélvala usted.`, tipoOk && !!doc);
  })();
})();

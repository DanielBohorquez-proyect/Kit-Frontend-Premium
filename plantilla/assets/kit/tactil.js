/* ============================================================
   BASE TÁCTIL Y DE SCROLL (skill landing-escena-3d) · vanilla, sin build. Se carga ANTES que portatil-3d y foto-viva.
     <script src="assets/kit/tactil.js"></script>
   Qué resuelve:
   - El scroll es siempre del dedo: ninguna escena lo retiene ni lo corrige (en iOS vibra). La escena persigue al scroll,
     con un tiempo mínimo al bajar para que cada gesto se vea aunque se baje de golpe.
   - KIT_TACTIL.alto(): alto de la pantalla que NO cambia al esconderse la barra del navegador (100svh). Usarlo siempre
     en vez de innerHeight. En ordenador, innerHeight.
   - KIT_TACTIL.quieta(ms): ni se toca ni se mueve la página desde hace ms.
   - Giro de pantalla sin perder el sitio: se vuelve al mismo bloque y a la misma altura dentro de él. Solo mira los hijos
     directos de <main>. Se quita con <main data-sin-ancla>.
   - KIT_TACTIL.recorrido(seccion, pinta, { segundos }): motor común de las escenas con scroll. Llama a pinta(p, estado)
     solo cuando algo cambia y solo con la sección cerca; p va de 0 a 1. Enciende los textos [data-desde][data-hasta] de la
     sección (clase is-activo). Devuelve estado: p, meta, sucio (ponlo a true para repintar).
   - Al final de la dirección, #diagnostico: panel con tamaño, fps, tirones y errores del dispositivo real.
   ============================================================ */
(() => {
  if (window.KIT_TACTIL) return;
  const html = document.documentElement, tactil = matchMedia('(pointer: coarse)').matches; html.classList.toggle('tactil', tactil);
  const vara = document.createElement('x-r'); vara.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none'; document.body.append(vara);
  let alto = 0; const mide = () => { alto = (tactil && vara.offsetHeight) || innerHeight; }; mide(); addEventListener('resize', mide);

  let dedo = false, tMov = -1e9; const ahora = () => performance.now();
  for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, (e) => { dedo = e.touches.length > 0; tMov = ahora(); }, { passive: true });
  addEventListener('scroll', () => { tMov = ahora(); }, { passive: true });
  const quieta = (ms) => !dedo && ahora() - tMov > ms;

  // Un enlace interno o las teclas de salto cruzan las escenas sin tiempos mínimos, hasta que la página se para o la mano la mueve
  let salto = false; const finSalto = () => { salto = false; };
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[href^="#"]')) { salto = true; tMov = ahora(); } });
  addEventListener('keydown', (e) => { if (['Home', 'End', 'Tab'].includes(e.key)) { salto = true; tMov = ahora(); } });
  for (const n of ['wheel', 'touchmove']) addEventListener(n, finSalto, { passive: true });

  // ---------- girar la pantalla sin perder el sitio ----------
  const main = document.querySelector('main'), LINEA = 90; let ancla = null, ancho = innerWidth, girando = 0;
  const util = (r) => (r.height > alto * 1.5 ? r.height - alto : r.height); // en una escena larga cuenta lo que se recorre, no su alto
  const guarda = () => {
    if (!main || girando || innerWidth !== ancho) return; let mejor = null;
    for (const e of main.children) { const r = e.getBoundingClientRect(); if (r.height > 1 && r.top <= LINEA && r.bottom > LINEA) mejor = { e, f: (LINEA - r.top) / util(r) }; } // si se solapan, la última que llegó arriba
    ancla = mejor;
  };
  const vuelve = () => { if (!ancla || dedo) return; const r = ancla.e.getBoundingClientRect(), y = scrollY + r.top + ancla.f * util(r) - LINEA; if (Math.abs(y - scrollY) > 2) scrollTo({ top: Math.max(0, y), behavior: 'instant' }); };
  if (main && !main.hasAttribute('data-sin-ancla')) {
    let t = 0; addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(guarda, 100); }, { passive: true }); setTimeout(guarda, 600);
    addEventListener('resize', () => { if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(girando); // varias veces: el navegador recoloca la página por su cuenta mientras gira
      for (const ms of [0, 120, 350, 700]) setTimeout(vuelve, ms); girando = setTimeout(() => { girando = 0; guarda(); }, 900); });
  }

  // ---------- el motor de las escenas con scroll ----------
  const recorrido = (el, pinta, { segundos = 1.1 } = {}) => {
    const st = { p: 0, meta: 0, sucio: true, visible: false }, pasos = [...el.querySelectorAll('[data-desde]')]; let antes = 0, primera = true, w = 0, raf = 0;
    const paso = (ms) => {
      raf = st.visible ? requestAnimationFrame(paso) : 0; const dt = Math.min(0.25, (ms - antes) / 1000); antes = ms; if (document.hidden) return;
      const r = el.getBoundingClientRect(); st.meta = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - alto)));
      if (salto && quieta(160)) salto = false;
      let p = st.p + (st.meta - st.p) * (1 - Math.exp(-dt * 9)); // por tiempo: igual a 60 que a 120 Hz
      if (primera || innerWidth !== w || girando) { p = st.meta; st.sucio = true; } // al cargar a medias o al girar, directa a su sitio
      else if (!salto && p > st.p) p = Math.min(p, st.p + dt / segundos);
      if (Math.abs(st.meta - p) < 4e-4) p = st.meta;
      primera = false; w = innerWidth; if (p === st.p && !st.sucio) return; st.p = p; st.sucio = false;
      for (const x of pasos) { const a = +x.dataset.desde, b = +(x.dataset.hasta || 1); x.classList.toggle('is-activo', p >= a && (p < b || b >= 1)); }
      pinta(p, st);
    };
    new IntersectionObserver(([e]) => { st.visible = e.isIntersecting; if (st.visible && !raf) { antes = performance.now(); raf = requestAnimationFrame(paso); } }, { rootMargin: '60% 0px' }).observe(el);
    addEventListener('resize', () => { st.sucio = true; }); document.addEventListener('visibilitychange', () => { st.sucio = true; });
    return st;
  };

  window.KIT_TACTIL = { tactil, alto: () => alto, quieta, recorrido };

  // ---------- diagnóstico en el dispositivo real ----------
  if (location.hash !== '#diagnostico') return;
  const caja = document.createElement('pre'); caja.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99999;margin:0;padding:8px 10px;max-width:100%;box-sizing:border-box;background:rgba(0,0,0,.82);color:#fff;font:11px/1.35 ui-monospace,monospace;white-space:pre-wrap;pointer-events:none'; document.body.append(caja);
  let n = 0, ms = 0, lentos = 0, peor = 0, a = 0, error = ''; addEventListener('error', (e) => { error = e.message; }); addEventListener('unhandledrejection', (e) => { error = String(e.reason); });
  requestAnimationFrame(function va(t) { requestAnimationFrame(va); const d = t - a; a = t; if (d > 2000) return; n++; ms += d; if (d > 34) lentos++; peor = Math.max(peor, d); });
  setInterval(() => { caja.textContent = [`${innerWidth}×${innerHeight} (fijo ${alto}) ×${devicePixelRatio} · táctil ${tactil ? 'sí' : 'no'} · y ${Math.round(scrollY)}`, `${Math.round(1000 * n / ms)} fps · lentos ${Math.round(100 * lentos / n)} % · peor ${Math.round(peor)} ms`,
    `lienzos ${[...document.querySelectorAll('canvas')].map((c) => (c.width * c.height / 1e6).toFixed(1)).join(' + ')} Mpx`, error && 'ERROR ' + error].filter(Boolean).join('\n'); }, 500);
})();

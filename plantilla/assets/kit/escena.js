/* ============================================================
   ESCENA DE PORTADA CON SCROLL (skill landing-escena-portada) · vanilla, sin build.
   La portada (.ph--escena) se fija ≈65 % de pantalla de scroll mientras la escena cuenta su historia (p = 0→1).
   Atributos que mueve el motor (los escribe plantilla/generador/escena.mjs):
     data-t="a b"                    tramo del scroll (0→1) en el que actúa el elemento
     data-mov="x y s r k|x y s r k"  transform de → a (s = escala, r = giro, k = escala horizontal extra)
     data-op / data-sale             aparece / desaparece · data-traza   se dibuja (con pathLength="1" y class="d")
     data-luz                        se enciende (.on) al pasar el inicio del tramo · data-flota="px"   flota hasta que se mueve
     data-gira="grados/s cx cy"      gira sin parar · data-prof="0…1"   capa que sigue al ratón (solo puntero fino)
   Escena con movimiento propio: window.KIT_ESCENAS = { nombre: (svg) => (p, t) => {…} } antes de este script.
   Requiere GSAP + ScrollTrigger. Sin ellos o con movimiento reducido: la historia ya contada (p = 1).
   Estado para las pruebas en el elemento: el.__escena = { p, fijada }.
   ============================================================ */
(() => {
  const g = window.gsap, ST = window.ScrollTrigger;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ratonFino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const suave = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const tramo = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a || 1)));

  const generica = (svg) => {
    const nz = (v) => [v[0], v[1], v[2] ?? 1, v[3] ?? 0, v[4] ?? 1];
    const els = [...svg.querySelectorAll('[data-t]')].map((el, i) => { const d = el.dataset, [a, b] = d.t.split(' ').map(Number);
      return { el, a, b, i, mv: d.mov && d.mov.split('|').map((x) => nz(x.split(' ').map(Number))), op: 'op' in d, sale: 'sale' in d, traza: 'traza' in d, luz: 'luz' in d, flota: +d.flota || 0 }; });
    const giran = [...svg.querySelectorAll('[data-gira]')].map((el) => ({ el, v: el.dataset.gira.split(' ').map(Number) }));
    const firmas = svg.querySelectorAll('.firma');
    return (p, t) => {
      firmas.forEach((el) => el.classList.toggle('on', p > 0.96));
      for (const e of els) {
        const k = suave(tramo(p, e.a, e.b));
        if (e.mv) { const [A, B] = e.mv, v = A.map((n, j) => n + (B[j] - n) * k), y = v[1] + Math.sin(t * 0.9 + e.i * 1.3) * e.flota * (1 - k);
          e.el.setAttribute('transform', `translate(${v[0].toFixed(1)} ${y.toFixed(1)}) rotate(${v[3].toFixed(1)}) scale(${(v[2] * v[4]).toFixed(3)} ${v[2].toFixed(3)})`); }
        if (e.op) e.el.style.opacity = k.toFixed(3);
        if (e.sale) e.el.style.opacity = (1 - k).toFixed(3);
        if (e.traza) e.el.style.strokeDashoffset = (1.2 * (1 - k)).toFixed(3);
        if (e.luz) e.el.classList.toggle('on', p >= e.a);
      }
      for (const { el, v: [vel, cx, cy] } of giran) el.setAttribute('transform', `rotate(${((t * vel) % 360).toFixed(1)} ${cx} ${cy})`);
    };
  };

  document.querySelectorAll('.escena[data-escena]').forEach((caja) => {
    const svg = caja.querySelector('svg'), ph = caja.closest('.ph--escena') || caja.parentElement;
    const pinta = (window.KIT_ESCENAS?.[caja.dataset.escena] || generica)(svg);
    const estado = { p: 0, fijada: false };
    caja.__escena = estado;
    if (reducido || !g || !ST) { estado.p = 1; pinta(1, 99); return; }
    g.registerPlugin(ST);
    let p = 0; const t0 = g.ticker.time;
    // Más alta que la pantalla (móvil): se fija cuando su borde inferior llega abajo, con la escena ya entera a la vista
    ST.create({ trigger: ph, start: () => (ph.offsetHeight > innerHeight ? 'bottom bottom' : 'top top'), end: () => '+=' + Math.round(innerHeight * 0.65),
      pin: true, refreshPriority: 1, invalidateOnRefresh: true, onUpdate: (s) => { p = s.progress; }, onToggle: (s) => { estado.fijada = s.isActive; } });
    g.ticker.add(() => {
      if (ph.getBoundingClientRect().bottom < 0) return; // fuera de la pantalla no se pinta
      estado.p += (p - estado.p) * 0.12; pinta(estado.p, g.ticker.time - t0);
    });
    if (ratonFino) { // capas con data-prof: más profundidad = más desplazamiento
      const capas = [...svg.querySelectorAll('[data-prof]')].map((c) => ({ k: +c.dataset.prof, x: g.quickTo(c, 'x', { duration: 1.2, ease: 'power3' }), y: g.quickTo(c, 'y', { duration: 1.2, ease: 'power3' }) }));
      ph.addEventListener('pointermove', (e) => { const r = ph.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5; capas.forEach((c) => { c.x(dx * 40 * c.k); c.y(dy * 28 * c.k); }); });
      ph.addEventListener('pointerleave', () => capas.forEach((c) => { c.x(0); c.y(0); }));
    }
  });
})();

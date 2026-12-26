/* ============================================================
   MOTION SYSTEM DEL KIT (skill landing-motion-system) · vanilla, sin build.
   Requiere GSAP 3.15.1 + ScrollTrigger (SplitText opcional). Tokens en motion.css.
   Patrón del kit: las apariciones SOLO se animan al bajar
     onEnter → anima · onEnterBack → coloca sin animar · onLeaveBack → rearma.
   Efectos (por atributo):
     data-reveal[="fade"|"clip"]  aparición (sube, solo opacidad o cortinilla de imagen)
     data-split                   titular por líneas con máscara (SplitText)
     data-parallax="0.15"         desplazamiento suave con el scroll (intensidad 0.05–0.3)
     data-contador="1250"         cuenta hasta la cifra (solo cifras reales; data-decimales="1")
     data-magnetico[="0.3"]       botón que sigue al ratón (solo puntero fino)
     data-vt="nombre"             view-transition-name para transiciones entre páginas
   ============================================================ */
(() => {
  document.documentElement.classList.add('con-motion'); // apaga el respaldo de motion.css
  const g = window.gsap, ST = window.ScrollTrigger;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s) => [...document.querySelectorAll(s)];
  const css = getComputedStyle(document.body);
  const num = (v, d) => { const s = css.getPropertyValue(v).trim(); const n = parseFloat(s); return Number.isNaN(n) ? d : s.endsWith('ms') ? n / 1000 : n; };
  const T = {
    durS: num('--m-dur-s', 0.45), durM: num('--m-dur-m', 0.9), durL: num('--m-dur-l', 1.25),
    dist: num('--m-dist', 28), stagger: num('--m-stagger', 0.08),
    ease: css.getPropertyValue('--m-ease-gsap').trim() || 'expo.out',
  };
  const fmt = (v, dec) => v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  $$('[data-vt]').forEach((el) => { el.style.viewTransitionName = el.dataset.vt; });

  // Contadores: ancho fijado al valor final (no empuja el texto al contar)
  $$('[data-contador]').forEach((el) => {
    const dec = +(el.dataset.decimales || 0);
    el.style.minWidth = `${fmt(+el.dataset.contador, dec).length * 0.62}em`;
  });

  // Sin GSAP o con movimiento reducido: todo visible y en su estado final
  if (!g || !ST || reducido) {
    $$('[data-reveal]').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; el.style.clipPath = 'none'; el.classList.add('is-revelado'); });
    $$('[data-contador]').forEach((el) => { el.textContent = fmt(+el.dataset.contador, +(el.dataset.decimales || 0)); });
    window.KIT_MOTION = { T, reducido, activo: false };
    return;
  }
  g.registerPlugin(ST, ...(window.SplitText ? [window.SplitText] : []));

  // Inicio «top <pct> del viewport», sin pasar del scroll máximo: lo pegado al final de la página también aparece
  // (con «top 90%» a secas nunca llega; con clamp() tampoco, y además deja sin revelar lo que ya se ve al cargar)
  // Margen: la distancia del reveal (al subir a su sitio, el elemento deja de alargar la página y el scroll máximo baja
  // eso; sin margen se rearma en bucle) + 24 px (Lenis y el navegador se paran unos píxeles antes del máximo teórico)
  const inicio = (pct) => (self) => Math.min(ST.maxScroll(window) - T.dist - 24, self.trigger.getBoundingClientRect().top + scrollY - innerHeight * pct);

  // Utilidad para componentes propios: mismo patrón de apariciones
  const alBajar = (trigger, { animar, colocar, rearmar, start = inicio(0.88), ...extra }) =>
    ST.create({ trigger, start, onEnter: animar, onEnterBack: colocar, onLeaveBack: rearmar, ...extra });

  // 1. Reveals (en lote: los que entran juntos se escalonan). Clase is-revelado = estado comprobable por e2e.mjs
  const yIni = (i, el) => (el.dataset.reveal === 'fade' ? 0 : T.dist);
  const marca = (els, si) => els.forEach((e) => e.classList.toggle('is-revelado', si));
  ST.batch('[data-reveal]:not([data-reveal="clip"])', {
    start: inicio(0.9),
    onEnter: (els) => { marca(els, true); g.to(els, { opacity: 1, y: 0, duration: T.durM, ease: T.ease, stagger: T.stagger, overwrite: true }); },
    onEnterBack: (els) => { marca(els, true); g.set(els, { opacity: 1, y: 0, overwrite: true }); },
    onLeaveBack: (els) => { marca(els, false); g.set(els, { opacity: 0, y: yIni, overwrite: true }); },
  });
  ST.batch('[data-reveal="clip"]', {
    start: inicio(0.85),
    onEnter: (els) => { marca(els, true); g.to(els, { clipPath: 'inset(0% 0 0 0)', duration: T.durL, ease: T.ease, stagger: T.stagger, overwrite: true }); },
    onEnterBack: (els) => { marca(els, true); g.set(els, { clipPath: 'inset(0% 0 0 0)', overwrite: true }); },
    onLeaveBack: (els) => { marca(els, false); g.set(els, { clipPath: 'inset(100% 0 0 0)', overwrite: true }); },
  });

  // 2. Titulares por líneas con máscara (se rehace al cambiar el ancho o cargar las fuentes)
  if (window.SplitText) $$('[data-split]').forEach((el) => {
    let st;
    window.SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'sl', autoSplit: true,
      onSplit: (s) => {
        st?.kill();
        const pasado = el.getBoundingClientRect().bottom < 0; // recarga a mitad de página
        g.set(s.lines, { yPercent: pasado ? 0 : 110 });
        st = alBajar(el, {
          animar: () => g.to(s.lines, { yPercent: 0, duration: T.durL, ease: T.ease, stagger: T.stagger, overwrite: true }),
          colocar: () => g.set(s.lines, { yPercent: 0, overwrite: true }),
          rearmar: () => g.set(s.lines, { yPercent: 110, overwrite: true }),
        });
      },
    });
  });

  // 3. Parallax (scrub: aquí sí va en ambos sentidos, es movimiento ligado al scroll)
  $$('[data-parallax]').forEach((el) => {
    const v = Math.min(0.3, Math.max(0.05, +el.dataset.parallax || 0.15)) * 100;
    g.fromTo(el, { yPercent: -v / 2 }, { yPercent: v / 2, ease: 'none',
      scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // 4. Contadores (refreshPriority -1: se calculan después de los pins)
  $$('[data-contador]').forEach((el) => {
    const fin = +el.dataset.contador, dec = +(el.dataset.decimales || 0), o = { v: 0 };
    const pinta = () => { el.textContent = fmt(o.v, dec); };
    pinta();
    alBajar(el, {
      start: inicio(0.9), refreshPriority: -1,
      animar: () => g.to(o, { v: fin, duration: T.durL * 1.6, ease: 'power2.out', onUpdate: pinta, overwrite: true }),
      colocar: () => { g.killTweensOf(o); o.v = fin; pinta(); },
      rearmar: () => { g.killTweensOf(o); o.v = 0; pinta(); },
    });
  });

  // 5. Magnético (solo ratón; en táctil no hace nada)
  if (matchMedia('(pointer:fine)').matches) $$('[data-magnetico]').forEach((el) => {
    const f = +el.dataset.magnetico || 0.3;
    const x = g.quickTo(el, 'x', { duration: T.durS, ease: 'power3.out' }), y = g.quickTo(el, 'y', { duration: T.durS, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * f); y((e.clientY - r.top - r.height / 2) * f); });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });

  window.KIT_MOTION = { T, reducido, activo: true, alBajar, inicio };
})();

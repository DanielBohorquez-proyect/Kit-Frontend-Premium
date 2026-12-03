/* ============================================================
   LOGO ANIMADO (skill landing-logo-animado) · vanilla, sin build.
   Requiere GSAP 3.15.1 + DrawSVGPlugin (+ MorphSVGPlugin para hover con morph, SplitText para el nombre,
   ScrollTrigger para el modo scroll). Solo con el SVG REAL del cliente (vectorial).
     <a class="logo-anim" data-logo-anim="intro|hover|scroll" href="#inicio" aria-label="Nombre — inicio">
       <svg viewBox="…" role="img" aria-hidden="true">…formas del logo…</svg>
       <span class="la-nombre">Nombre</span>            (opcional; en intro se revela por letras)
     </a>
   Opciones: data-grosor="1.5" (px del trazo) · data-trazo="#hex" (color del trazo; por defecto, el del relleno)
             data-logo-trigger="#seccion" (modo scroll) · en hover: <path data-morph="#destino"> y el destino
             con data-morph-destino (oculto).
   Formas con data-logo-fijo no se animan (p. ej. un fondo).
   ============================================================ */
(() => {
  const g = window.gsap;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = window.KIT_MOTION?.T || { durS: 0.45, durL: 1.25, ease: 'expo.out', stagger: 0.08 };
  const visibles = (el) => el.querySelectorAll('svg, .la-nombre').forEach((n) => { n.style.visibility = 'visible'; });
  const logos = [...document.querySelectorAll('[data-logo-anim]')];
  if (!g || !window.DrawSVGPlugin || reducido) { logos.forEach(visibles); return; }
  g.registerPlugin(window.DrawSVGPlugin, ...[window.MorphSVGPlugin, window.ScrollTrigger, window.SplitText].filter(Boolean));

  logos.forEach((el) => {
    const modo = el.dataset.logoAnim;
    const svg = el.querySelector('svg');
    if (!svg) return;
    const formas = [...svg.querySelectorAll('path, circle, rect, ellipse, polygon, polyline, line')]
      .filter((f) => !f.closest('[data-logo-fijo], [data-morph-destino], defs, clipPath, mask'));
    const grosor = +(el.dataset.grosor || 1.5);

    // Prepara el trazo: mismo color que el relleno (o data-trazo), grosor constante en px
    const preparar = () => formas.forEach((f) => {
      const cs = getComputedStyle(f);
      const relleno = cs.fill && cs.fill !== 'none' ? cs.fill : null;
      f.dataset.laRelleno = relleno ? '1' : '0';
      f.style.stroke = el.dataset.trazo || (relleno || cs.stroke);
      if (relleno || !parseFloat(cs.strokeWidth)) f.style.strokeWidth = grosor;
      f.setAttribute('vector-effect', 'non-scaling-stroke');
    });
    const conRelleno = () => formas.filter((f) => f.dataset.laRelleno === '1');
    const lineaTiempo = (opts) => {
      const tl = g.timeline(opts);
      tl.fromTo(formas, { drawSVG: '0%' }, { drawSVG: '100%', duration: T.durL, ease: 'power2.inOut', stagger: T.stagger })
        .fromTo(conRelleno(), { fillOpacity: 0 }, { fillOpacity: 1, duration: T.durS, ease: 'none' }, '-=0.35')
        .to(conRelleno(), { strokeOpacity: 0, duration: T.durS, ease: 'none' }, '<');
      return tl;
    };

    if (modo === 'intro') {
      preparar();
      const tl = lineaTiempo({ delay: 0.15 });
      const nombre = el.querySelector('.la-nombre');
      if (nombre && window.SplitText) {
        const s = window.SplitText.create(nombre, { type: 'chars', mask: 'chars' });
        tl.from(s.chars, { yPercent: 110, duration: T.durS * 1.6, ease: T.ease, stagger: 0.03 }, 0.35);
      }
      visibles(el);
      el.__logo = tl;
    }

    if (modo === 'scroll' && window.ScrollTrigger) {
      preparar();
      const trigger = el.dataset.logoTrigger ? document.querySelector(el.dataset.logoTrigger) : el;
      el.__logo = lineaTiempo({ scrollTrigger: { trigger: trigger || el, start: 'clamp(top 85%)', end: 'clamp(top 35%)', scrub: 0.6 } }); // clamp: termina aunque sea el pie
    }

    if (modo === 'hover' && matchMedia('(pointer:fine)').matches) {
      const morfos = window.MorphSVGPlugin ? [...svg.querySelectorAll('[data-morph]')] : [];
      let tl;
      const entra = () => {
        if (morfos.length) return morfos.forEach((m) => g.to(m, { morphSVG: m.dataset.morph, duration: T.durS, ease: T.ease, overwrite: true }));
        if (!tl) { preparar(); tl = lineaTiempo({ paused: true }); }
        tl.timeScale(2).restart();
      };
      const sale = () => morfos.forEach((m) => g.to(m, { morphSVG: m, duration: T.durS, ease: T.ease, overwrite: true }));
      el.addEventListener('pointerenter', entra);
      el.addEventListener('pointerleave', sale);
      el.addEventListener('focus', entra);
      el.addEventListener('blur', sale);
    }
  });
})();

/* HOJAS DE INFORME (marcado y ajustes, en hojas.css) · vanilla, sin build. Ratón: pasar por encima. Dedo o teclado: tocar o Intro acerca, otra vez o Esc aleja. */
(() => {
  document.querySelectorAll('[data-hojas]').forEach((el) => {
    const mesa = el.querySelector('.hj__mesa');
    const hojas = [...mesa.querySelectorAll('.hj__hoja')], lineas = el.id ? [...document.querySelectorAll(`[data-hojas-lista="#${el.id}"] li`)] : [], raton = matchMedia('(hover:hover) and (pointer:fine)').matches; let cual = -1;
    const acerca = (n) => { cual = n; for (const l of [hojas, lineas]) l.forEach((x, k) => x.classList.toggle('is-cerca', k === n)); hojas.forEach((h, k) => h.setAttribute('aria-pressed', String(k === n))); };
    hojas.forEach((h, n) => {
      h.tabIndex = 0; h.setAttribute('role', 'button');
      if (raton) { h.addEventListener('pointerenter', () => acerca(n)); h.addEventListener('pointerleave', () => acerca(-1)); } else h.addEventListener('click', () => acerca(cual === n ? -1 : n));
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acerca(cual === n ? -1 : n); } else if (e.key === 'Escape') acerca(-1); }); h.addEventListener('blur', () => { if (!raton) acerca(-1); });
    });
    lineas.forEach((l, n) => { if (raton) { l.addEventListener('pointerenter', () => acerca(n)); l.addEventListener('pointerleave', () => acerca(-1)); } else l.addEventListener('click', () => acerca(cual === n ? -1 : n)); });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || el.getBoundingClientRect().bottom < 0) return;
    el.classList.add('hj--espera'); // se abren al llegar, una vez
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); el.classList.add('is-abierta', 'is-entrando'); setTimeout(() => el.classList.remove('is-entrando'), 1500); }, { threshold: 0.35 }); io.observe(mesa);
  });
})();

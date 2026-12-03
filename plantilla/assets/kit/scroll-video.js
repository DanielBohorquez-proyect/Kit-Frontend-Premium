/* ============================================================
   VÍDEO QUE AVANZA CON EL SCROLL (skill landing-scroll-video) · vanilla, sin build.
   Secuencia de fotogramas WebP (optimizar-media.mjs --secuencia=…) dibujada en un <canvas>.
   No usa video.currentTime (va a saltos, sobre todo en iPhone).
   <section class="sv" data-scroll-video
            data-frames="assets/optimizado/x-frames/f_{n}.webp" data-total="120"
            data-frames-movil="assets/optimizado/x-frames-movil/f_{n}.webp" data-total-movil="60"
            [data-ajuste="contain"] style="--sv-alto:300">
     <div class="sv__escena">
       <img class="sv__poster" src="assets/optimizado/x-frames/f_0001.webp" alt="…" width="1440" height="810">
       <canvas class="sv__lienzo" aria-hidden="true"></canvas>
       <div class="sv__pasos"><div class="sv__paso" data-desde="0" data-hasta=".35">…</div></div>
     </div>
   </section>
   Requiere GSAP + ScrollTrigger. Estado para las pruebas en el elemento: el.__sv.
   ============================================================ */
(() => {
  const g = window.gsap, ST = window.ScrollTrigger;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const movil = matchMedia('(max-width: 767px)').matches;

  document.querySelectorAll('[data-scroll-video]').forEach((el) => {
    const escena = el.querySelector('.sv__escena'), lienzo = el.querySelector('.sv__lienzo');
    const pasos = [...el.querySelectorAll('.sv__paso')];
    const usarMovil = movil && el.dataset.framesMovil;
    const patron = usarMovil ? el.dataset.framesMovil : el.dataset.frames;
    const total = +(usarMovil ? el.dataset.totalMovil : el.dataset.total) || 0;
    const estado = { progreso: 0, frame: 0, cargados: 0, total, dibujados: 0 };
    el.__sv = estado;
    if (!g || !ST || reducido || !patron || !total || !lienzo?.getContext) { el.classList.add('sv--estatico'); return; }
    g.registerPlugin(ST);

    const ctx = lienzo.getContext('2d');
    const url = (i) => patron.replace('{n}', String(i + 1).padStart(4, '0'));
    const imgs = new Array(total), listos = new Uint8Array(total);
    const contain = el.dataset.ajuste === 'contain';

    // Dibuja el fotograma más cercano ya cargado (cover o contain, nítido en pantallas retina)
    const dibuja = () => {
      let i = Math.round(estado.frame), d = 0;
      while (d < total && !listos[i + d] && !listos[i - d]) d++;
      const img = imgs[listos[i + d] ? i + d : i - d];
      if (!img) return;
      const W = lienzo.width, H = lienzo.height, r = img.naturalWidth / img.naturalHeight;
      const ancho = (contain ? W / H < r : W / H > r) ? W : H * r, alto = ancho / r;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, (W - ancho) / 2, (H - alto) / 2, ancho, alto);
      estado.dibujados++;
    };
    const medir = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = escena.getBoundingClientRect();
      lienzo.width = Math.round(r.width * dpr); lienzo.height = Math.round(r.height * dpr); dibuja();
    };
    new ResizeObserver(medir).observe(escena);

    // Carga progresiva: 1.º, luego cada 8, cada 4, cada 2 y el resto (se puede hacer scroll desde el principio)
    const orden = [], visto = new Set();
    for (const paso of [total, 8, 4, 2, 1]) for (let i = 0; i < total; i += paso) if (!visto.has(i)) { visto.add(i); orden.push(i); }
    const cargar = async () => {
      let sig = 0;
      const hilo = async () => {
        while (sig < orden.length) {
          const i = orden[sig++], img = new Image();
          img.decoding = 'async'; img.src = url(i);
          try { await img.decode(); imgs[i] = img; listos[i] = 1; estado.cargados++; } catch { /* fotograma ausente: se usa el vecino */ }
          if (i === 0 || Math.abs(i - estado.frame) < 8) { el.classList.add('is-listo'); dibuja(); }
        }
      };
      await Promise.all([hilo(), hilo(), hilo(), hilo()]);
    };
    // Empieza a cargar cuando la sección está a una pantalla de distancia (no compite con el hero)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); cargar(); } }, { rootMargin: '100% 0px' });
    io.observe(el);

    const pintaPasos = () => pasos.forEach((p) => {
      const desde = +(p.dataset.desde || 0), hasta = +(p.dataset.hasta || 1);
      p.classList.toggle('is-activo', estado.progreso >= desde && (estado.progreso < hasta || hasta >= 1));
    });
    g.to(estado, {
      frame: total - 1, ease: 'none', snap: { frame: 1 },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5,
        onUpdate: (st) => { estado.progreso = st.progress; pintaPasos(); } },
      onUpdate: dibuja,
    });
    pintaPasos(); // el poster sigue debajo del lienzo: es la imagen accesible (su alt) y el respaldo si falla la carga
  });
})();

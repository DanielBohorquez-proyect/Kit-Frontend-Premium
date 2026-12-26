/* ============================================================
   VÍDEO QUE AVANZA CON EL SCROLL (skill landing-scroll-video) · vanilla, sin build.
   Secuencia de fotogramas WebP (optimizar-media.mjs --secuencia=…) dibujada en un <canvas>.
   No usa video.currentTime (va a saltos, sobre todo en iPhone).
   <section class="sv" data-scroll-video
            data-frames="assets/optimizado/x-frames/f_{n}.webp" data-total="120"
            data-frames-movil="assets/optimizado/x-frames-movil/f_{n}.webp" data-total-movil="60"
            [data-frames-vertical="…-frames-vertical/f_{n}.webp" data-total-vertical="90"]  (iPad en vertical)
            [data-ajuste="contain"] [data-fin=".3"] style="--sv-alto:300">
   data-fin: los fotogramas (y los pasos) acaban a esa fracción de la sección y el resto se queda en el último, para
   encadenar otra escena en el mismo escenario fijo (un hermano de .sv__escena, sticky y con margin-top:-100svh).
   data-reducido="ignorar": con «Reducir movimiento» también avanza con el scroll (lo decide la dirección de arte; si no,
   queda la imagen fija).
   data-mezcla: funde cada fotograma con el siguiente según el scroll (sin saltos entre fotogramas; el.__sv.frame deja de
   ir a enteros, útil para capas 3D encima que siguen a la cámara; quieto, se asienta en el entero más cercano).
   data-movimiento="…/movimiento.json" [data-movimiento-movil="…"] (con data-mezcla): cuánto se amplía y se desplaza cada
   fotograma (hacia el punto de fuga) para parecerse al siguiente: { centro: [x, y] en fracción, pasos: [[escala, dx, dy],
   …] }. El fundido avanza con la cámara en vez de dejar una imagen doble: al bajar despacio ya no va «a fotogramas».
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
  const vertical = matchMedia('(orientation: portrait)').matches;

  document.querySelectorAll('[data-scroll-video]').forEach((el) => {
    const escena = el.querySelector('.sv__escena'), lienzo = el.querySelector('.sv__lienzo');
    const pasos = [...el.querySelectorAll('.sv__paso')];
    // Tres juegos opcionales: escritorio, móvil (< 768 px) y vertical de tableta (iPad en vertical: 3:4)
    const usarVertical = !movil && vertical && el.dataset.framesVertical;
    const usarMovil = movil && el.dataset.framesMovil;
    const patron = usarVertical ? el.dataset.framesVertical : usarMovil ? el.dataset.framesMovil : el.dataset.frames;
    const total = +(usarVertical ? el.dataset.totalVertical : usarMovil ? el.dataset.totalMovil : el.dataset.total) || 0;
    const estado = { progreso: 0, frame: 0, cargados: 0, total, dibujados: 0 };
    el.__sv = estado;
    if (!g || !ST || (reducido && el.dataset.reducido !== 'ignorar') || !patron || !total || !lienzo?.getContext) { el.classList.add('sv--estatico'); return; }
    el.classList.add('sv--viva'); // apaga el respaldo de scroll-video.css
    g.registerPlugin(ST);

    const ctx = lienzo.getContext('2d');
    const url = (i) => patron.replace('{n}', String(i + 1).padStart(4, '0'));
    const imgs = new Array(total), listos = new Uint8Array(total);
    const contain = el.dataset.ajuste === 'contain', mezcla = el.hasAttribute('data-mezcla');
    let mov = null; // pasos de cámara entre fotogramas (data-movimiento)
    const urlMov = usarVertical || usarMovil ? el.dataset.movimientoMovil : el.dataset.movimiento;
    if (mezcla && urlMov) fetch(urlMov).then((r) => r.json()).then((j) => { if (j.pasos?.length >= total - 1) { mov = j; dibuja(); } }).catch(() => {});

    // Dibuja el fotograma más cercano ya cargado (cover o contain, nítido en pantallas retina); con data-mezcla, encima
    // el siguiente con la fracción que falta
    let px = 0.5, py = 0.5; // object-position del lienzo, en %: el mismo recorte que el póster
    const dibuja = () => {
      const f = estado.frame, i = mezcla ? Math.floor(f) : Math.round(f), fr = f - i;
      let d = 0;
      while (d < total && !listos[i + d] && !listos[i - d]) d++;
      const img = imgs[listos[i + d] ? i + d : i - d];
      if (!img) return;
      const W = lienzo.width, H = lienzo.height, r = img.naturalWidth / img.naturalHeight;
      const ancho = (contain ? W / H < r : W / H > r) ? W : H * r, alto = ancho / r;
      const x0 = (W - ancho) * px, y0 = (H - alto) * py;
      // z: ampliación hacia el punto de fuga; dx, dy: desplazamiento (en fracción del fotograma)
      const pinta = (im, z = 1, dx = 0, dy = 0) => {
        if (z === 1 && !dx && !dy) return ctx.drawImage(im, x0, y0, ancho, alto);
        const cx = x0 + mov.centro[0] * ancho, cy = y0 + mov.centro[1] * alto;
        ctx.drawImage(im, cx + (x0 - cx) * z + dx * ancho, cy + (y0 - cy) * z + dy * alto, ancho * z, alto * z);
      };
      ctx.clearRect(0, 0, W, H);
      const sigue = mezcla && !d && fr > 0.01 && listos[i + 1], m = sigue && mov ? mov.pasos[i] : null;
      if (m) { // los dos fotogramas, llevados hacia donde está la cámara: coinciden y el fundido no deja imagen doble
        pinta(img, Math.pow(m[0], fr), m[1] * fr, m[2] * fr);
        ctx.globalAlpha = fr; pinta(imgs[i + 1], Math.pow(m[0], fr - 1), m[1] * (fr - 1), m[2] * (fr - 1)); ctx.globalAlpha = 1;
      } else {
        pinta(img);
        if (sigue) { ctx.globalAlpha = fr; pinta(imgs[i + 1]); ctx.globalAlpha = 1; }
      }
      estado.dibujados++;
    };
    // Resolución del lienzo: la de la pantalla, pero sin pasar de la que da el fotograma («cover»): más sería ampliar
    // para nada; con un tope fijo de 2, en un móvil de densidad 3 lo ampliaba el navegador (más blando)
    const medir = () => {
      [px, py] = getComputedStyle(lienzo).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const r = lienzo.getBoundingClientRect(), im = imgs.find(Boolean) || escena.querySelector('.sv__poster');
      const iw = im?.naturalWidth || 0, ih = im?.naturalHeight || 0;
      const util = iw && ih ? (contain ? Math.max(iw / r.width, ih / r.height) : Math.min(iw / r.width, ih / r.height)) : 2;
      const dpr = Math.max(1, Math.min(devicePixelRatio || 1, 3, util));
      lienzo.width = Math.round(r.width * dpr); lienzo.height = Math.round(r.height * dpr); dibuja();
    };
    new ResizeObserver(medir).observe(lienzo); // el lienzo puede ocupar solo una parte de la escena (portada partida)

    // Carga progresiva: 1.º, luego cada 8, cada 4, cada 2 y el resto (se puede hacer scroll desde el principio)
    const orden = [0, total - 1], visto = new Set(orden); // el último, enseguida: es el que queda debajo de lo que sigue (si falta, asoma el principio)
    for (const paso of [total, 8, 4, 2, 1]) for (let i = 0; i < total; i += paso) if (!visto.has(i)) { visto.add(i); orden.push(i); }
    // En móviles y tabletas se descargan todos, pero solo se tienen abiertos los ~15 de alrededor (y unos pocos fijos): todos
    // abiertos son 1-3 GB. En Chrome y Android se abren con createImageBitmap: una <img>, aunque se haga decode(), se vuelve a
    // descomprimir al pintarla (35 ms por fotograma en un móvil lento). En Safari basta decode().
    let ventana = () => {};
    const cargarTactil = async () => {
      const CHROME = /Chrome\//.test(navigator.userAgent), blobs = new Array(total), abriendo = new Set(), fijo = total > 150 ? 16 : 8; let sig = 0, fA = 0, ida = 1;
      const suelta = (i) => { const im = imgs[i]; listos[i] = 0; imgs[i] = undefined; if (im?.close) im.close(); else if (im) { const u = im.src; im.removeAttribute('src'); URL.revokeObjectURL(u); } };
      const abre = async (i) => {
        abriendo.add(i); let im;
        try {
          if (CHROME) { im = await createImageBitmap(blobs[i]); im.naturalWidth = im.width; im.naturalHeight = im.height; }
          else { im = new Image(); im.decoding = 'async'; im.src = URL.createObjectURL(blobs[i]); await im.decode(); }
          imgs[i] = im; listos[i] = 1; if (!estado.abiertos) medir();
          if (Math.abs(i - estado.frame) < 2 || !el.classList.contains('is-listo')) { el.classList.add('is-listo'); dibuja(); }
        } catch { blobs[i] = undefined; if (im?.src) URL.revokeObjectURL(im.src); } // fotograma roto: se usa el vecino
        abriendo.delete(i); ventana();
      };
      ventana = () => {
        const f = estado.frame, c = Math.round(f); if (Math.abs(f - fA) > 0.01) ida = f > fA ? 1 : -1; fA = f;
        const quiere = (i) => i === 0 || i === total - 1 || i % fijo === 0 || ((i - c) * ida >= -4 && (i - c) * ida <= 10);
        const faltan = []; let n = 0;
        for (let i = 0; i < total; i++) if (listos[i]) { if (quiere(i)) n++; else suelta(i); } else if (blobs[i] && !abriendo.has(i) && quiere(i)) faltan.push(i);
        estado.abiertos = n; faltan.sort((a, b) => Math.abs(a - f) - Math.abs(b - f)); while (abriendo.size < 3 && faltan.length) abre(faltan.shift());
      };
      const hilo = async () => {
        while (sig < orden.length) {
          const i = orden[sig++]; for (let n = 0; n < 3 && !blobs[i]; n++) try { const r = await fetch(url(i)); if (!r.ok) throw 0; blobs[i] = await r.blob(); } catch { await new Promise((r) => setTimeout(r, 500)); }
          if (blobs[i]) estado.cargados++; ventana();
        }
      };
      await Promise.all(Array.from({ length: 6 }, hilo));
    };
    const cargar = matchMedia('(pointer: coarse)').matches && location.protocol !== 'file:' ? cargarTactil : async () => {
      let sig = 0;
      const hilo = async () => {
        while (sig < orden.length) {
          const i = orden[sig++], img = new Image();
          img.decoding = 'async'; img.src = url(i);
          try { await img.decode(); imgs[i] = img; listos[i] = 1; if (++estado.cargados === 1) medir(); } catch { /* fotograma ausente: se usa el vecino */ }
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
    // Con data-mezcla, en reposo se asienta en el fotograma entero más cercano (0,22 s): quieto entre dos, se veía la
    // mezcla de los dos, ~25 % menos nítida (medido)
    let tQuieto = 0, rafAsienta = 0;
    const asienta = () => {
      const de = estado.frame, a = Math.round(de), t0 = performance.now();
      if (Math.abs(a - de) < 0.01) return;
      const paso = (t) => { const k = Math.min(1, (t - t0) / 220); estado.frame = de + (a - de) * k * k * (3 - 2 * k); dibuja(); if (k < 1) rafAsienta = requestAnimationFrame(paso); };
      rafAsienta = requestAnimationFrame(paso);
    };
    const fin = Math.min(1, Math.max(0.05, +el.dataset.fin || 1));
    g.to(estado, {
      frame: total - 1, ease: 'none', ...(mezcla ? {} : { snap: { frame: 1 } }),
      scrollTrigger: { trigger: el, start: 'top top', scrub: 0.5, invalidateOnRefresh: true,
        end: fin < 1 ? () => '+=' + (el.offsetHeight - innerHeight) * fin : 'bottom bottom',
        onUpdate: (st) => { estado.progreso = st.progress; pintaPasos(); } },
      onUpdate: () => { cancelAnimationFrame(rafAsienta); ventana(); dibuja(); if (mezcla) { clearTimeout(tQuieto); tQuieto = setTimeout(asienta, 160); } },
    });
    pintaPasos(); // el poster sigue debajo del lienzo: es la imagen accesible (su alt) y el respaldo si falla la carga
  });
})();

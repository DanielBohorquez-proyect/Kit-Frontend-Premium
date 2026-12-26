/* ============================================================
   FOTO VIVA: la cámara entra en una foto con el scroll y cambia la hora del día (skill landing-escena-3d)
   Vanilla, sin librerías ni build. Requiere tactil.js antes.
     <section class="fv" data-foto-viva data-foco="50,40" data-zoom="2.6" style="--fv-alto:320">
       <div class="fv__escena">
         <div class="fv__capas">
           <img data-capa="lejos" src="ciudad-noche.webp" alt="Lo que se ve, descrito" width="2400" height="1350">
           <img data-capa="cerca" src="sala-noche.webp" alt="" width="2400" height="1350">
           <img data-capa="lejos" data-hora="2" hidden src="ciudad-dia.webp" alt="" width="2400" height="1350">
           <img data-capa="cerca" data-hora="2" hidden src="sala-dia.webp" alt="" width="2400" height="1350">
         </div>
         <div class="fv__pasos"><div data-desde="0" data-hasta=".4"><h2>…</h2></div><div data-desde=".4">…</div></div>
       </div>
     </section>
   Fotos: todas del MISMO tamaño y encuadre.
   - Lo mínimo: una foto, como «cerca» (solo se entra en ella). Con dos horas: la misma foto de noche y de día.
   - Con profundidad: «lejos» = lo que hay tras la ventana o la puerta, y «cerca» = la sala, en WebP con ese hueco
     transparente. Lejos se amplía menos que cerca: por eso parece que se entra de verdad.
   Se cambia: las fotos, los textos y sus tramos, y:
   - --fv-alto: cuánto scroll dura, en svh.   - data-foco="x,y": hacia dónde va la cámara, en % de la foto.
   - data-zoom (1,4 a 3) y data-zoom-lejos (por defecto, un tercio): cuánto se entra. Más de lo que da la foto se ve blando:
     ancho de la foto ≥ ancho de la pantalla × zoom.
   - data-tramo-hora=".2,.75": cuándo cambia la hora.   - data-brillo="50,36,#ffd9a0": sol o lámpara que se enciende con ella.
   - data-funde="#fff6e9": al final se funde a ese color, el de la sección siguiente (así no se nota el corte).
   - data-reducido="ignorar" · data-carga: como en portatil-3d.
   Sin JS, con «Reducir movimiento» o si falla una foto: las imágenes quietas, una encima de otra.
   Estado para pruebas: el.__fv = { p, hora, listo }.
   ============================================================ */
(() => {
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), s = (a, b, x) => { const t = cl((x - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, num = (v, d) => (v ? v.split(',').map(Number) : d);
  const CHROME = /Chrome\//.test(navigator.userAgent), reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-foto-viva]').forEach((el) => {
    const st = el.__fv = { p: 0, hora: 0, listo: false }, d = el.dataset, capas = el.querySelector('.fv__capas'), fotos = [...capas.querySelectorAll('img[data-capa]')];
    if (!window.KIT_TACTIL || !fotos.length || (reducido && d.reducido !== 'ignorar')) return;
    const lienzo = Object.assign(document.createElement('canvas'), { className: 'fv__lienzo' }), c = lienzo.getContext('2d'); if (!c) return; lienzo.setAttribute('aria-hidden', 'true');
    capas.after(lienzo); el.classList.add('fv--viva');
    const [fx, fy] = num(d.foco, [50, 50]), zoom = +d.zoom || 2.2, zoomL = +d.zoomLejos || 1 + (zoom - 1) / 3, [h0, h1] = num(d.tramoHora, [0.2, 0.75]), [bx, by, bc] = d.brillo ? d.brillo.split(',') : [];
    const im = {}; let motor, W0 = 0, H0 = 0;

    const carga = async () => { // abiertas del todo antes de enseñarlas: sin tirón la primera vez que se pintan
      await Promise.all(fotos.map(async (f) => { f.loading = 'eager'; await f.decode(); im[f.dataset.capa + (d.hora, f.dataset.hora || 1)] = CHROME ? await createImageBitmap(f) : f; }));
      W0 = fotos[0].naturalWidth; H0 = fotos[0].naturalHeight; st.listo = true; if (motor) motor.sucio = true; pinta(motor?.p || 0); el.classList.add('is-listo');
    };
    const pinta = (p) => {
      if (!st.listo) return; const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1700 / Math.max(w, h))), A = Math.round(w * dpr), B = Math.round(h * dpr); if (lienzo.width !== A || lienzo.height !== B) { lienzo.width = A; lienzo.height = B; }
      const v = s(0, 1, p), hora = st.hora = im.cerca2 || im.lejos2 ? s(h0, h1, p) : v, s0 = Math.max(w / W0, h / H0); st.p = p;
      // en línea recta hacia el foco: la escala, en logaritmo; el centro, con 1/escala. Sin salirse nunca de la foto
      const encuadre = (z) => { const e = s0 * Math.pow(z, v), t = z > 1 ? (Math.pow(z, -v) - 1 / z) / (1 - 1 / z) : 1, lim = (a, m) => cl(a, m, Math.max(m, 1e9)), F = [fx / 100 * W0, fy / 100 * H0], mw = w / 2 / e, mh = h / 2 / e;
        const i0 = [cl(F[0], w / 2 / s0, W0 - w / 2 / s0), cl(F[1], h / 2 / s0, H0 - h / 2 / s0)]; // en vertical se parte ya del foco: es lo que hay que ver
        return [e, cl(mix(F[0], i0[0], t), lim(mw, 0), W0 - mw), cl(mix(F[1], i0[1], t), lim(mh, 0), H0 - mh)]; };
      const capa = (n, z) => { const a = im[n + 1], b = im[n + 2]; if (!a) return; const [e, x, y] = encuadre(z); c.setTransform(e * dpr, 0, 0, e * dpr, (w / 2 - x * e) * dpr, (h / 2 - y * e) * dpr); if (hora < 1 || !b) c.drawImage(a, 0, 0, W0, H0); if (b && hora > 0) { c.globalAlpha = hora; c.drawImage(b, 0, 0, W0, H0); c.globalAlpha = 1; } };
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, A, B); capa('lejos', im.cerca1 ? zoomL : zoom);
      if (bc && hora > 0) { const [e, x, y] = encuadre(im.cerca1 && im.lejos1 ? zoomL : zoom), cx = (w / 2 + (bx / 100 * W0 - x) * e) * dpr, cy = (h / 2 + (by / 100 * H0 - y) * e) * dpr, r = Math.max(A, B) * (0.2 + 0.35 * hora), g = c.createRadialGradient(cx, cy, 0, cx, cy, r); // entre la ciudad y la sala: solo se ve por la ventana
        g.addColorStop(0, bc); g.addColorStop(1, bc + '00'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.6 * hora; c.fillStyle = g; c.fillRect(0, 0, A, B); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      capa('cerca', zoom);
      if (d.funde) { const k = s(0.86, 0.985, p); if (k > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = k; c.fillStyle = d.funde; c.fillRect(0, 0, A, B); c.globalAlpha = 1; } }
    };
    const arranca = () => carga().catch((e) => { console.warn('foto-viva:', e?.message || e); el.classList.remove('fv--viva'); lienzo.remove(); });
    if (d.carga !== undefined) window.KIT_CARGA ? KIT_CARGA.espera(arranca()) : arranca();
    else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); arranca(); } }, { rootMargin: '200% 0px' }); io.observe(el); }
    motor = KIT_TACTIL.recorrido(el, pinta, { segundos: 1.6 });
    new ResizeObserver(() => { motor.sucio = true; }).observe(lienzo);
  });
})();

/* ============================================================
   PANTALLA DE CARGA CON TOPE (skill landing-escena-3d) · vanilla, sin build. Solo si la primera pantalla lo necesita (3D o
   fotogramas): una web normal no lleva pantalla de carga.
     <div class="cg" data-cargador [data-tope="3500"] [data-una-vez]><div class="cg__marca">Marca</div><span class="cg__n" aria-hidden="true">0</span></div>
     (es lo primero del <body>; el script, en el <head> o justo detrás de la pantalla)
   - Espera a las fuentes, a las imágenes con data-critica y a lo que añada cada escena:
       window.KIT_CARGA?.espera(promesa)   (portatil-3d y foto-viva se apuntan solas si llevan data-carga)
   - data-tope (ms): se va aunque falte algo. Máximo real, 5 s: nunca retiene a nadie por una foto lenta.
   - data-una-vez: solo la primera vez de la sesión (?intro la fuerza).
   - Si el JS no llega, la quita el CSS a los 7 s (carga.css). Al irse: <html class="cargada"> y el evento «kit:cargada»
     (las animaciones con tiempos empiezan ahí, no al cargar).
   ============================================================ */
(() => {
  const promesas = [], html = document.documentElement; let hechas = 0;
  window.KIT_CARGA = { espera: (p) => { promesas.push(p); Promise.resolve(p).catch(() => {}).then(() => { hechas++; }); return p; } };
  const empieza = () => {
    const caja = document.querySelector('[data-cargador]'), fin = () => { html.classList.add('cargada'); dispatchEvent(new Event('kit:cargada')); };
    if (!caja) return fin();
    let vista = false; try { vista = caja.hasAttribute('data-una-vez') && sessionStorage.getItem('kit-carga') && !new URLSearchParams(location.search).has('intro'); sessionStorage.setItem('kit-carga', '1'); } catch { /* almacenamiento bloqueado (Instagram): sale siempre */ }
    if (vista) { caja.remove(); return fin(); }
    const n = caja.querySelector('.cg__n'), tope = Math.min(5000, +caja.dataset.tope || 3500), t0 = performance.now(); let v = 0, a = t0;
    KIT_CARGA.espera(document.fonts?.ready); document.querySelectorAll('img[data-critica]').forEach((i) => KIT_CARGA.espera(i.decode()));
    const va = (t) => {
      const dt = Math.min(100, t - a) / 1000; a = t; const agotado = t - t0 > tope, meta = agotado || hechas >= promesas.length ? 1 : 0.9 * hechas / promesas.length;
      v = Math.min(meta, v + dt * (meta === 1 ? 2.6 : 0.8)); if (n) n.textContent = Math.round(v * 100); caja.style.setProperty('--cg', v.toFixed(3)); // por tiempo, no por fotograma
      if (v < 1) return requestAnimationFrame(va);
      caja.classList.add('is-fuera'); fin(); setTimeout(() => caja.remove(), 650);
    };
    requestAnimationFrame(va);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(empieza)); else setTimeout(empieza); // tras los demás scripts: ya se han apuntado
})();

/* ============================================================
   DIAGNÓSTICO EN UN MÓVIL O UNA TABLETA DE VERDAD · vanilla, sin build. Lo carga una línea del <head> en TODAS las páginas del kit
   (cópiala de plantilla/base.html), solo si se pide: con un <script src> normal, si este archivo tardaba, la página salía en blanco.
   Se abre la web con #diagnostico al final de la dirección, se hace una captura y se manda. Dice qué aparato es, la pantalla,
   si cada vídeo está en marcha y, si no, por qué, los tirones y los errores. No envía nada a ningún sitio: solo lo escribe
   en la pantalla. Sin #diagnostico ni se descarga. Va el primero para apuntar también los errores del arranque.
   ============================================================ */
(() => {
  addEventListener('hashchange', () => { if (location.hash === '#diagnostico') location.reload(); }); // añadido con la página ya abierta
  if (location.hash !== '#diagnostico') return;
  const ua = navigator.userAgent, corto = (u) => String(u || '').split(/[?#]/)[0].split('/').pop() || '(sin nombre)', reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const errores = [], apunta = (t) => { t = t.slice(0, 110); if (!errores.includes(t)) errores.push(t); };
  addEventListener('error', (e) => apunta(e.target instanceof Element ? `no carga ${corto(e.target.src || e.target.href)}` : `${e.message} (${corto(e.filename)}:${e.lineno})`), true); // true: también imágenes, vídeos y scripts
  addEventListener('unhandledrejection', (e) => apunta(String(e.reason?.message || e.reason)));

  // El motivo de un vídeo parado solo lo da el rechazo de play(): se apunta sin cambiar lo que recibe la página
  const rechazo = new WeakMap(), antes = new WeakMap(), play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { const r = play.call(this); r?.then(() => rechazo.delete(this), (e) => rechazo.set(this, e.name)); return r; };
  const porque = (v) => {
    const r = rechazo.get(v), c = v.getBoundingClientRect();
    if (v.error || v.networkState === 3) return 'el archivo no carga o no vale para este aparato';
    if (r === 'NotAllowedError') return 'el aparato no lo deja arrancar solo (¿bajo consumo?)';
    if (c.bottom < 0 || c.top > innerHeight) return 'está fuera de la pantalla';
    if (reducir) return '«Reducir movimiento» está activado';
    if (v.readyState < 3) return 'todavía está cargando (¿poca cobertura?)';
    return r ? `se cortó al arrancar (${r})` : 'la página no lo ha puesto en marcha';
  };
  const video = (v) => {
    const t = v.currentTime, avanza = t !== antes.get(v); antes.set(v, t);
    return `Vídeo ${corto(v.currentSrc)}: ${v.paused ? `PARADO, ${porque(v)}` : avanza ? 'en marcha' : `NO AVANZA, ${porque(v)}`}`;
  };

  let aparato = ua.match(/iP(?:hone|ad)\d+,\d+/)?.[0] || (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : 'Ordenador'); // el modelo exacto de un iPhone solo lo dice Instagram
  navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).then((d) => { if (d.model) aparato = `${d.model} · Android ${d.platformVersion}`; }, () => {});
  const app = /Instagram/.test(ua) ? 'dentro de Instagram' : /FBAN|FBAV/.test(ua) ? 'dentro de Facebook' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : 'Safari';

  let n = 0, ms = 0, lentos = 0, peor = 0, a = 0; // tirón = más de 50 ms: en bajo consumo iOS baja a 30 por segundo y eso no lo es
  requestAnimationFrame(function va(t) { requestAnimationFrame(va); const d = t - a; a = t; if (d > 2000) return; n++; ms += d; if (d > 50) lentos++; peor = Math.max(peor, d); });

  const caja = document.createElement('div'); caja.id = 'kit-diagnostico';
  caja.style.cssText = 'position:fixed;inset:auto 0 0;z-index:2147483647;box-sizing:border-box;max-height:100%;overflow:hidden;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(0,0,0,.88);color:#fff;font:13px/1.4 system-ui,sans-serif;letter-spacing:0;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none';
  setInterval(() => {
    if (!document.body) return; if (!caja.isConnected) document.body.append(caja);
    const videos = [...document.querySelectorAll('video')].filter((v) => v.getClientRects().length), lienzos = [...document.querySelectorAll('canvas')].reduce((s, c) => s + c.width * c.height / 1e6, 0);
    caja.textContent = [
      'DIAGNÓSTICO · haz una captura y envíala',
      `${aparato} · ${app} · ${new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}`,
      `Página ${corto(location.pathname)} · a ${Math.round(scrollY)} px del principio`,
      `Pantalla ${screen.width}×${screen.height} ×${+devicePixelRatio.toFixed(2)} · se ve ${innerWidth}×${innerHeight}${window.KIT_TACTIL ? ` (fijo ${KIT_TACTIL.alto()})` : ''} · ${innerWidth > innerHeight ? 'horizontal' : 'vertical'}`,
      `Reducir movimiento: ${reducir ? 'SÍ' : 'no'} · letra ${parseFloat(getComputedStyle(document.documentElement).fontSize)} px`,
      ...(videos.length ? videos.slice(0, 3).map(video) : ['Sin vídeos en esta página']), videos.length > 3 && `… y ${videos.length - 3} vídeos más`,
      `Fluidez: ${Math.round(1000 * n / ms) || 0} imágenes por segundo · tirones ${Math.round(100 * lentos / n) || 0} % · el peor, ${Math.round(peor)} ms${lienzos ? ` · lienzos ${lienzos.toFixed(1)} Mpx` : ''}`,
      errores.length ? `ERRORES (${errores.length}): ${errores.slice(0, 3).join(' · ')}` : 'Errores: ninguno',
      ua.replace(/^Mozilla\/5\.0 /, ''),
    ].filter(Boolean).join('\n');
  }, 500);
})();

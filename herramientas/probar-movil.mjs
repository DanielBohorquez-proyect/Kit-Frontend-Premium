#!/usr/bin/env node
// Pruebas de móvil y iPad que no salen en una captura: bajar de golpe con el dedo, girar la pantalla, un móvil lento, el vídeo de
// fondo en modo de bajo consumo y la portada cuando el JS no llega.
// Uso: node herramientas/probar-movil.mjs <pagina.html> [--raiz=carpeta-a-servir] [--puerto=4187] [--solo=video] [--webkit]
//      (por defecto sirve la carpeta de la página; --solo=video: solo vídeo y sin JS, ~15 s; --webkit: eso mismo con el motor de Safari)
//      Ej.: node herramientas/probar-movil.mjs plantilla/galeria/portatil.html --raiz=plantilla
// Falla (código 1) si la página retrocede sola mientras se baja, si al girar se pierde el sitio, si la pantalla de carga pasa de
// 6 s en el móvil lento, si el vídeo parado se ve (ahí pinta iOS su botón de play), si no arranca al primer toque, si al girar se queda
// con el archivo del otro formato, si sin JS no se lee la portada o si hay errores de JavaScript. Los tirones solo se informan: dependen de este ordenador.
// Emula en Chromium: no sustituye a un iPhone o un iPad de verdad (en él, abre la web con #diagnostico).
import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pagina = process.argv[2]; if (!pagina || pagina.startsWith('--')) { console.error('Uso: node herramientas/probar-movil.mjs <pagina.html> [--raiz=carpeta]'); process.exit(1); }
const raiz = resolve(process.argv.find((a) => a.startsWith('--raiz='))?.slice(7) || dirname(resolve(pagina))), PUERTO = +(process.argv.find((a) => a.startsWith('--puerto='))?.slice(9) || 4187);
const srv = spawn(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'servir.mjs'), raiz, `--puerto=${PUERTO}`], { stdio: 'pipe' });
await new Promise((ok, mal) => { srv.stdout.once('data', ok); srv.once('exit', () => mal(new Error(`el puerto ${PUERTO} está ocupado`))); });
const URL_P = `http://localhost:${PUERTO}/${relative(raiz, resolve(pagina)).replaceAll('\\', '/')}`, MOVIL = [390, 780, 3], IPAD = [820, 1180, 2];
let fallos = 0; const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fallos++; };
const enWebkit = process.argv.includes('--webkit'), soloVideo = enWebkit || process.argv.includes('--solo=video');
const nav = enWebkit ? await webkit.launch() : await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }).catch(() => chromium.launch());

const abre = async ([width, height, deviceScaleFactor], lento) => {
  const ctx = await nav.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: true, isMobile: true }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errores = []; p.on('pageerror', (e) => errores.push(e.message));
  if (lento) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 12e6 / 8, uploadThroughput: 3e6 / 8 }); }
  const t = Date.now(); await p.goto(URL_P, { waitUntil: lento ? 'commit' : 'load' }); await p.waitForFunction(() => document.body && !document.querySelector('[data-cargador]') && document.readyState !== 'loading', null, { timeout: 15000 }).catch(() => {});
  return { ctx, p, cdp, errores, carga: Date.now() - t };
};
// baja con golpes de dedo de verdad (con inercia) y apunta cada fotograma: posición y tiempo
const baja = async ({ p, cdp }, golpes) => {
  await p.evaluate(() => { window.__m = []; let a = 0; requestAnimationFrame(function va(t) { if (a) window.__m.push([scrollY, t - a]); a = t; requestAnimationFrame(va); }); });
  const { width, height } = p.viewportSize();
  const dedo = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: width * 0.9, y, id: 1 }] });
  for (let i = 0; i < golpes; i++) { let y = height * 0.8; await dedo('touchStart', y); for (let k = 0; k < 6; k++) { y -= height * 0.11; await dedo('touchMove', y); await p.waitForTimeout(12); } await dedo('touchEnd'); await p.waitForTimeout(90); }
  await p.waitForTimeout(900); const m = await p.evaluate(() => window.__m), ms = m.map((x) => x[1]).sort((a, b) => a - b); let atras = 0; for (let i = 1; i < m.length; i++) atras = Math.max(atras, m[i - 1][0] - m[i][0]);
  return { y: m.at(-1)[0], fin: await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), atras, p95: Math.round(ms[Math.floor(ms.length * 0.95)]), peor: Math.round(ms.at(-1)), lentos: Math.round(100 * ms.filter((x) => x > 34).length / ms.length) };
};
const sitio = (p) => p.evaluate(() => { let r = null; for (const [i, e] of [...(document.querySelector('main') || document.body).children].entries()) { const c = e.getBoundingClientRect(); if (c.height > 1 && c.top <= 91 && c.bottom > 91) r = { i, f: +((91 - c.top) / Math.max(1, c.height > innerHeight * 1.5 ? c.height - innerHeight : c.height)).toFixed(3) }; } return r; });

// ---------- vídeo de fondo en bajo consumo y portada sin JS ----------
// Como iOS: play() se rechaza si no viene de un toque, y el atributo autoplay no arranca (pararlo nada más entrar le quita ese permiso)
const bajoConsumo = () => {
  const P = HTMLMediaElement.prototype, { play, load, pause } = P; let toque = -1e9; // no vale navigator.userActivation: Playwright cuenta cada evaluate como un gesto
  for (const e of ['touchend', 'click']) addEventListener(e, (x) => { if (x.isTrusted) toque = performance.now(); }, true);
  P.play = function () { return performance.now() - toque < 500 ? play.call(this) : Promise.reject(new DOMException('bajo consumo (simulado)', 'NotAllowedError')); };
  P.load = function () { load.call(this); pause.call(this); };
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) for (const v of n.matches('video') ? [n] : n.querySelectorAll('video')) pause.call(v); }).observe(document, { childList: true, subtree: true });
};
const FONDO = 'video:not([controls])'; // con controles, el botón está a propósito
// Cuánto se ve de un vídeo (0 a 1): se pinta de magenta y luego de verde, y lo que cambia es lo que vería una persona. Chrome no dibuja el
// botón de iOS, pero iOS lo pinta encima del propio vídeo: si no se ve el vídeo, no se ve el botón. Vale para cualquier arreglo
const seVe = async (p, i) => {
  const clip = await p.evaluate(([s, i]) => { const v = [...document.querySelectorAll(s)][i], r = v.getBoundingClientRect(), x = Math.max(0, r.left), y = Math.max(0, r.top); return { x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y }; }, [FONDO, i]);
  if (clip.width < 2 || clip.height < 2) return 0;
  const fotos = []; for (const c of ['#f0f', '#0f0']) { const st = await p.addStyleTag({ content: `video{object-position:-9999px 0!important;background:${c}!important}` }); await p.waitForTimeout(120); fotos.push((await p.screenshot({ clip })).toString('base64')); await st.evaluate((e) => e.remove()); }
  return p.evaluate(async (fotos) => { const [a, b] = await Promise.all(fotos.map(async (f) => { const m = new Image(); m.src = 'data:image/png;base64,' + f; await m.decode(); const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const x = c.getContext('2d'); x.drawImage(m, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }));
    let n = 0; for (let k = 0; k < a.length; k += 4) if (a[k] - b[k] > 25 && b[k + 1] - a[k + 1] > 25 && a[k + 2] - b[k + 2] > 25) n++; return n / (a.length / 4); }, fotos);
};
const pct = (x) => `${Math.round(x * 100)} %`, salida = join(dirname(fileURLToPath(import.meta.url)), 'salida', '_movil', basename(raiz));
const videoParado = async (n, [width, height], reducido) => {
  const ctx = await nav.newContext({ viewport: { width, height }, hasTouch: true, isMobile: !enWebkit, reducedMotion: reducido ? 'reduce' : 'no-preference' }), p = await ctx.newPage(), res = []; if (!reducido) await p.addInitScript(bajoConsumo);
  await p.goto(URL_P, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => !document.querySelector('[data-cargador]'), null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(3500); // lo que la página reintente sola
  const cuantos = await p.evaluate((s) => [...document.querySelectorAll(s)].filter((v) => v.getClientRects().length).length, FONDO);
  for (let i = 0; i < Math.min(cuantos, 4); i++) {
    await p.evaluate(([s, i]) => document.querySelectorAll(s)[i].scrollIntoView({ block: 'center', behavior: 'instant' }), [FONDO, i]); await p.waitForTimeout(900);
    const parado = await p.evaluate(([s, i]) => document.querySelectorAll(s)[i].paused, [FONDO, i]); if (reducido && !parado) continue;
    const ve = await seVe(p, i); res.push([ve < 0.005, `${n}: vídeo ${i + 1} parado, ${ve < 0.005 ? 'tapado por su foto' : `se ve el ${pct(ve)}: en un iPhone se vería el botón de play`}`]);
  }
  if (cuantos && !reducido) {
    await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), FONDO); await p.waitForTimeout(700); await mkdir(salida, { recursive: true }); await p.screenshot({ path: join(salida, `${basename(pagina, '.html')}-${width}x${height}-bajo-consumo${enWebkit ? '-webkit' : ''}.png`) });
    const xy = await p.evaluate(() => { for (let y = innerHeight * 0.3; y < innerHeight; y += 40) for (let x = 20; x < innerWidth; x += 40) { const e = document.elementFromPoint(x, y); if (e && !e.closest('a, button, input, select, textarea, label, summary')) return [x, y]; } });
    const va = (ms) => p.waitForFunction((s) => { const v = document.querySelector(s); return !v.paused && v.currentTime > 0.2; }, FONDO, { timeout: ms }).then(() => true, () => false);
    if (xy) { await p.touchscreen.tap(...xy); const arranca = await va(4000); await p.waitForTimeout(900); const ve = arranca ? await seVe(p, 0) : 0; res.push([arranca && ve > 0.05, `${n}: al primer toque ${!arranca ? 'NO arranca (primer toque sin efecto)' : ve > 0.05 ? 'arranca y se ve' : 'arranca, pero su foto lo sigue tapando (primer toque)'}`]); }
    // <source media> solo se elige al cargar: al girar, el vídeo tiene que ser el del formato nuevo
    const mal = async () => p.evaluate((s) => [...document.querySelectorAll(s)].filter((v) => v.querySelector('source[media]') && v.getClientRects().length).map((v) => { const b = [...v.querySelectorAll('source')].find((x) => (!x.media || matchMedia(x.media).matches) && (!x.type || v.canPlayType(x.type))); return b && v.currentSrc && b.src !== v.currentSrc ? v.currentSrc.split('/').pop() : ''; }).filter(Boolean), FONDO);
    if (await p.evaluate((s) => [...document.querySelectorAll(s)].some((v) => v.querySelector('source[media]')), FONDO)) {
      const malos = []; for (const viewport of [{ width: height, height: width }, { width, height }]) { await p.setViewportSize(viewport); await p.waitForTimeout(1500); malos.push(...await mal()); }
      res.push([!malos.length, `${n}: al girar y volver, el vídeo ${malos.length ? `se queda con el archivo del otro formato (${malos.join(', ')})` : 'es el de cada formato'}`]);
    }
  }
  await ctx.close(); return { cuantos, res };
};
// Los textos de la primera pantalla y si se leen. La clave (el texto y qué repetición es) sirve para comparar dos cargas de la página
const textos = () => {
  const veces = {}, seLee = (e, r) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o > 0.5 && getComputedStyle(e).visibility === 'visible' && !document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)))?.closest('[data-cargador]'); };
  return [...document.querySelectorAll('h1, main p, main .btn')].map((e) => {
    const t = e.textContent.replace(/\s+/g, ''), r = e.getBoundingClientRect(), aparte = !!e.closest('[aria-hidden="true"], [hidden], .sr-only'); veces[t] = (veces[t] || 0) + 1;
    return t && r.width > 2 && r.height > 2 && r.top < innerHeight && r.bottom > 0 && { clave: `${t}#${veces[t]}`, texto: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), aparte, lee: !aparte && seLee(e, r) };
  }).filter(Boolean);
};
// De los que no se leen sin JS, los de una escena posterior, la marque como la marque la web: con JS tampoco se leen arriba, y aparecen al bajar
const deOtraEscena = async ([width, height], claves) => {
  const ctx = await nav.newContext({ viewport: { width, height }, hasTouch: true, isMobile: !enWebkit }), p = await ctx.newPage(), otra = new Set();
  await p.goto(URL_P); await p.waitForFunction(() => !document.querySelector('[data-cargador]'), null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(3500); // que acabe la entrada
  const arriba = await p.evaluate(textos), faltan = new Set(claves.filter((c) => arriba.some((x) => x.clave === c && !x.lee))), fin = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; faltan.size && y < fin;) {
    y = Math.min(fin, y + height / 4); await p.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y); await p.waitForTimeout(150);
    for (const x of await p.evaluate(textos)) if (x.lee && faltan.delete(x.clave)) otra.add(x.clave);
  }
  await ctx.close(); return otra;
};
// Mala cobertura: si el JS no llega, a los 8 s la primera pantalla se lee igual (ni textos a opacidad 0 ni pantalla de carga)
const sinJS = async ([width, height]) => {
  const ctx = await nav.newContext({ viewport: { width, height }, hasTouch: true, isMobile: !enWebkit }), p = await ctx.newPage(); await ctx.route('**/*', (r) => (r.request().resourceType() === 'script' ? r.abort() : /\.(mp4|webm|mov)(\?|$)/.test(r.request().url()) ? r.abort() : r.continue()));
  await p.goto(URL_P, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(8000);
  const vistos = (await p.evaluate(textos)).filter((x) => !x.aparte); await ctx.close(); let ocultos = vistos.filter((x) => !x.lee);
  if (ocultos.length) { const otra = await deOtraEscena([width, height], ocultos.map((x) => x.clave)); ocultos = ocultos.filter((x) => !otra.has(x.clave)); }
  return [[!ocultos.length, `sin el JS (mala cobertura), la portada ${ocultos.length ? `no enseña ${ocultos.slice(0, 4).map((x) => `«${x.texto}»`).join(', ')}` : `se lee (${vistos.filter((x) => x.lee).length} textos)`}`]];
};
const videoYSinJS = async () => {
  const [a, b, c, d] = await Promise.all([videoParado('móvil', MOVIL), videoParado('iPad vertical', IPAD), videoParado('con «Reducir movimiento»', MOVIL, true), sinJS(MOVIL)]);
  console.log(`\n■ vídeo de fondo en bajo consumo${a.cuantos ? ` (capturas en ${salida})` : ': no hay ninguno, no aplica'}`); for (const [bien, m] of [...a.res, ...b.res, ...c.res]) ok(bien, m); console.log('\n■ mala cobertura'); for (const [bien, m] of d) ok(bien, m);
};

try {
  if (soloVideo) await videoYSinJS(); else {
  const sueltas = []; // cada dispositivo escribe lo suyo junto
  await Promise.all([['móvil', MOVIL], ['iPad', IPAD]].map(async ([n, v]) => {
    const s = await abre(v), r = await baja(s, 6); await s.p.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.4)); await s.p.waitForTimeout(700); const a = await sitio(s.p);
    await s.p.setViewportSize({ width: v[1], height: v[0] }); await s.p.waitForTimeout(1300); const b = await sitio(s.p); await s.p.setViewportSize({ width: v[0], height: v[1] }); await s.p.waitForTimeout(1300); const c = await sitio(s.p);
    sueltas.push(() => { console.log(`\n■ ${n}`); ok(r.y > Math.min(v[1], r.fin) - 2, `baja con el dedo (${Math.round(r.y)} px)`); ok(r.atras <= 2, `la página no retrocede sola al bajar (máx. ${r.atras.toFixed(1)} px)`); console.log(`    fotogramas de más de 34 ms: ${r.lentos} % · peor ${r.peor} ms`);
      const igual = (x) => a && x && x.i === a.i && Math.abs(x.f - a.f) < 0.06; ok(igual(b) && igual(c), `al girar y volver sigue en el mismo sitio (bloque ${a?.i}: ${a?.f} → ${b?.i}: ${b?.f} → ${c?.i}: ${c?.f})`); ok(!s.errores.length, `sin errores de JavaScript ${s.errores.join(' · ')}`); }); await s.ctx.close(); }));
  sueltas.forEach((f) => f());
  const l = await abre(MOVIL, true), r = await baja(l, 5); console.log('\n■ móvil lento (procesador ÷4, 12 Mb/s)'); // solo: con otra página abierta, la medida no valdría
  ok(l.carga < 6500, `se puede usar en ${(l.carga / 1000).toFixed(1)} s`); ok(r.atras <= 2, `la página no retrocede sola (máx. ${r.atras.toFixed(1)} px)`); console.log(`    fotogramas de más de 34 ms: ${r.lentos} % · 95 % por debajo de ${r.p95} ms · peor ${r.peor} ms`); ok(!l.errores.length, `sin errores de JavaScript ${l.errores.join(' · ')}`);
  await videoYSinJS(); }
} finally { await nav.close(); srv.kill(); }
console.log(fallos ? `\n✗ ${fallos} fallo(s)` : '\n✓ Todo bien'); process.exit(fallos ? 1 : 0);

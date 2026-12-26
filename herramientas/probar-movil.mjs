#!/usr/bin/env node
// Pruebas de móvil y iPad que no salen en una captura: bajar de golpe con el dedo, girar la pantalla y un móvil lento.
// Uso: node herramientas/probar-movil.mjs <pagina.html> [--raiz=carpeta-a-servir] [--puerto=4187]   (por defecto, la carpeta de la página)
//      Ej.: node herramientas/probar-movil.mjs plantilla/galeria/portatil.html --raiz=plantilla
// Falla (código 1) si la página retrocede sola mientras se baja, si al girar se pierde el sitio, si la pantalla de carga pasa de
// 6 s en el móvil lento o si hay errores de JavaScript. Los tirones solo se informan: dependen de este ordenador.
// Emula en Chromium: no sustituye a un iPhone o un iPad de verdad (en él, abre la web con #diagnostico).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pagina = process.argv[2]; if (!pagina || pagina.startsWith('--')) { console.error('Uso: node herramientas/probar-movil.mjs <pagina.html> [--raiz=carpeta]'); process.exit(1); }
const raiz = resolve(process.argv.find((a) => a.startsWith('--raiz='))?.slice(7) || dirname(resolve(pagina))), PUERTO = +(process.argv.find((a) => a.startsWith('--puerto='))?.slice(9) || 4187);
const srv = spawn(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'servir.mjs'), raiz, `--puerto=${PUERTO}`], { stdio: 'pipe' });
await new Promise((ok, mal) => { srv.stdout.once('data', ok); srv.once('exit', () => mal(new Error(`el puerto ${PUERTO} está ocupado`))); });
const URL_P = `http://localhost:${PUERTO}/${relative(raiz, resolve(pagina)).replaceAll('\\', '/')}`, MOVIL = [390, 780, 3], IPAD = [820, 1180, 2];
let fallos = 0; const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fallos++; };
const nav = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }).catch(() => chromium.launch());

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

try {
  const sueltas = []; // cada dispositivo escribe lo suyo junto
  await Promise.all([['móvil', MOVIL], ['iPad', IPAD]].map(async ([n, v]) => {
    const s = await abre(v), r = await baja(s, 6); await s.p.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.4)); await s.p.waitForTimeout(700); const a = await sitio(s.p);
    await s.p.setViewportSize({ width: v[1], height: v[0] }); await s.p.waitForTimeout(1300); const b = await sitio(s.p); await s.p.setViewportSize({ width: v[0], height: v[1] }); await s.p.waitForTimeout(1300); const c = await sitio(s.p);
    sueltas.push(() => { console.log(`\n■ ${n}`); ok(r.y > Math.min(v[1], r.fin) - 2, `baja con el dedo (${Math.round(r.y)} px)`); ok(r.atras <= 2, `la página no retrocede sola al bajar (máx. ${r.atras.toFixed(1)} px)`); console.log(`    fotogramas de más de 34 ms: ${r.lentos} % · peor ${r.peor} ms`);
      const igual = (x) => a && x && x.i === a.i && Math.abs(x.f - a.f) < 0.06; ok(igual(b) && igual(c), `al girar y volver sigue en el mismo sitio (bloque ${a?.i}: ${a?.f} → ${b?.i}: ${b?.f} → ${c?.i}: ${c?.f})`); ok(!s.errores.length, `sin errores de JavaScript ${s.errores.join(' · ')}`); }); await s.ctx.close(); }));
  sueltas.forEach((f) => f());
  const l = await abre(MOVIL, true), r = await baja(l, 5); console.log('\n■ móvil lento (procesador ÷4, 12 Mb/s)'); // solo: con otra página abierta, la medida no valdría
  ok(l.carga < 6500, `se puede usar en ${(l.carga / 1000).toFixed(1)} s`); ok(r.atras <= 2, `la página no retrocede sola (máx. ${r.atras.toFixed(1)} px)`); console.log(`    fotogramas de más de 34 ms: ${r.lentos} % · 95 % por debajo de ${r.p95} ms · peor ${r.peor} ms`); ok(!l.errores.length, `sin errores de JavaScript ${l.errores.join(' · ')}`);
} finally { await nav.close(); srv.kill(); }
console.log(fallos ? `\n✗ ${fallos} fallo(s)` : '\n✓ Todo bien'); process.exit(fallos ? 1 : 0);

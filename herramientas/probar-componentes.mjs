#!/usr/bin/env node
// Prueba de los componentes de movimiento del kit (plantilla/assets/kit/: motion, scroll-video, logo-animado)
// con la demo ficticia plantilla/componentes/demo.html, en Chromium y WebKit, móvil y escritorio,
// y con movimiento reducido. Genera su propia secuencia de prueba (ffmpeg testsrc2 → optimizar-media).
// Uso: node herramientas/probar-componentes.mjs [--solo=chromium|webkit]
// Salida: herramientas/salida/_componentes/ (página servida + capturas en capturas/)
import { chromium, webkit, devices } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, cpSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ffmpegPath from 'ffmpeg-static';

const HERR = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(HERR, '..');
const DIR = join(HERR, 'salida', '_componentes');
const CAPS = join(DIR, 'capturas');
const PUERTO = 4185; // WebKit bloquea algunos puertos (p. ej. 4190)
const solo = process.argv.find((a) => a.startsWith('--solo='))?.split('=')[1];

// 1. Montar la página de prueba con una secuencia generada (nada de material de clientes)
rmSync(DIR, { recursive: true, force: true });
mkdirSync(join(DIR, 'assets', 'originales'), { recursive: true }); mkdirSync(CAPS, { recursive: true });
const r = spawnSync(ffmpegPath, ['-hide_banner', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30', '-t', '3', '-pix_fmt', 'yuv420p', join(DIR, 'assets', 'originales', 'demo.mp4')]);
if (r.status !== 0) { console.error('✗ ffmpeg no pudo generar el vídeo de prueba'); process.exit(1); }
const om = spawnSync(process.execPath, [join(HERR, 'optimizar-media.mjs'), DIR, '--solo=demo.mp4', '--secuencia=demo.mp4', '--frames=48'], { encoding: 'utf8' });
if (om.status !== 0) { console.error(om.stderr || om.stdout); process.exit(1); }
console.log(om.stdout.split('\n').filter((l) => /Secuencia/.test(l)).join('\n'));
cpSync(join(RAIZ, 'plantilla', 'assets', 'kit'), join(DIR, 'assets', 'kit'), { recursive: true });
copyFileSync(join(RAIZ, 'plantilla', 'componentes', 'demo.html'), join(DIR, 'demo.html'));
// Núcleo JS real de plantilla/base.html (vídeo, formularios), extraído igual que en nuevo-cliente.mjs --multipagina
const nucleo = readFileSync(join(RAIZ, 'plantilla', 'base.html'), 'utf8').match(/<script>(\s*\/\* =+\s*NÚCLEO JS DEL KIT[\s\S]*?)<\/script>/)?.[1];
if (!nucleo) { console.error('✗ No se encuentra el NÚCLEO JS DEL KIT en plantilla/base.html'); process.exit(1); }
mkdirSync(join(DIR, 'assets', 'web'), { recursive: true }); writeFileSync(join(DIR, 'assets', 'web', 'nucleo.js'), nucleo);
const { paginaEscena } = await import(pathToFileURL(join(RAIZ, 'plantilla', 'componentes', 'escena-demo.mjs')).href);
writeFileSync(join(DIR, 'escena.html'), paginaEscena());

// 2. Servir (http: el canvas se puede leer y las fuentes/transiciones van como en producción)
const srv = spawn(process.execPath, [join(HERR, 'servir.mjs'), DIR, `--puerto=${PUERTO}`], { stdio: 'pipe' });
await new Promise((ok) => srv.stdout.once('data', ok));
const URL_DEMO = `http://localhost:${PUERTO}/demo.html`;

let fallos = 0;
const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fallos++; };
const espera = (p, ms) => p.waitForTimeout(ms);

async function probar(tipo, nombre, opts, reducido = false) {
  const nav = await tipo.launch();
  const ctx = await nav.newContext({ ...opts, ...(reducido ? { reducedMotion: 'reduce' } : {}) });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/no-existe\./.test(m.location().url || '')) errores.push(m.text()); }); // los no-existe.* son 404 a propósito
  console.log(`\n■ ${tipo.name()} · ${nombre}${reducido ? ' · movimiento reducido' : ''}`);
  await p.goto(URL_DEMO, { waitUntil: 'load' }); await espera(p, 2600);
  const ir = async (sel, frac = 0) => { await p.evaluate(([s, f]) => { const el = document.querySelector(s); const y = el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * f; window.scrollTo(0, Math.max(0, y)); }, [sel, frac]); await espera(p, 1300); };
  const op = (sel) => p.$eval(sel, (e) => +getComputedStyle(e).opacity);

  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin scroll horizontal');
  ok(await p.$eval('#logo-intro svg', (e) => getComputedStyle(e).visibility === 'visible'), 'logo de entrada visible');

  if (reducido) {
    ok(await p.$eval('#scroll-video', (e) => e.classList.contains('sv--estatico')), 'vídeo con scroll → imagen fija y textos apilados');
    ok(await op('#tarjeta-1') === 1, 'reveals visibles sin animar');
    ok((await p.textContent('#contador')).trim() === '1250', 'contador en su valor final'); // es-ES no agrupa 4 cifras
  } else {
    ok(await p.$eval('#logo-intro', (e) => e.__logo?.progress() === 1), 'entrada del logo completada');
    ok(await p.$eval('#logo-intro circle', (e) => +getComputedStyle(e).fillOpacity > 0.95), 'logo con relleno al terminar');
    ok(await p.$$eval('h1 .sl', (l) => l.length > 0 && l.every((x) => Math.abs(new DOMMatrix(getComputedStyle(x).transform).m42) < 1)), 'titular por líneas revelado');
    ok(await op('.hero [data-reveal]') > 0.95, 'texto del hero visible sin hacer scroll');
    ok(await op('#tarjeta-1') < 0.05, 'tarjeta oculta antes de llegar');

    // Vídeo (núcleo de base.html): un formato roto no lo oculta; si fallan todos, se oculta sin cambiar el hueco
    await ir('#videos', -0.2); await espera(p, 800);
    const visible = (s) => p.$eval(s, (v) => getComputedStyle(v).visibility === 'visible' && v.getBoundingClientRect().height > 50).catch(() => false);
    const mp4 = await p.evaluate(() => !!document.createElement('video').canPlayType('video/mp4'));
    ok(!mp4 || await visible('#video-bueno'), `vídeo con un formato roto sigue visible${mp4 ? '' : ' (este navegador no reproduce MP4: no aplica)'}`);
    // WebKit de Playwright en Windows se queda «cargando» ante un 404 de vídeo (networkState 2) y nunca da error: ahí no aplica
    const cargando = await p.$eval('#video-roto', (v) => v.networkState === HTMLMediaElement.NETWORK_LOADING).catch(() => false);
    ok((cargando && tipo.name() === 'webkit') || await p.$eval('#video-roto', (v) => getComputedStyle(v).visibility === 'hidden' && v.getBoundingClientRect().height > 50).catch(() => false),
      `vídeo con todos los formatos rotos se oculta y conserva su hueco${cargando && tipo.name() === 'webkit' ? ' (WebKit no da error ante el 404: no aplica)' : ''}`);

    // Vídeo con scroll: avanza, se dibuja y los pasos cambian
    const movil = (opts.viewport?.width || 1440) < 768;
    ok(await p.$eval('#scroll-video', (e) => e.__sv.total) === (movil ? 24 : 48), `usa la secuencia ${movil ? 'móvil (24)' : 'de escritorio (48)'}`);
    const pix = () => p.$eval('#scroll-video canvas', (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4000) s += d[i] + d[i + 1] * 3 + d[i + 2] * 7; return s; });
    await ir('#scroll-video', 0.1);
    const a = await p.$eval('#scroll-video', (e) => ({ ...e.__sv })); const pa = await pix();
    ok(await p.$eval('.sv__paso:nth-child(1)', (e) => e.classList.contains('is-activo')), 'paso 1 activo al principio');
    await p.screenshot({ path: join(CAPS, `${tipo.name()}-${nombre}-sv-inicio.png`) });
    await ir('#scroll-video', 0.9);
    const b = await p.$eval('#scroll-video', (e) => ({ ...e.__sv })); const pb = await pix();
    await p.screenshot({ path: join(CAPS, `${tipo.name()}-${nombre}-sv-final.png`) });
    ok(b.frame > a.frame + b.total * 0.5, `el fotograma avanza con el scroll (${Math.round(a.frame)} → ${Math.round(b.frame)})`);
    ok(b.cargados >= b.total * 0.9 && b.dibujados > 0, `fotogramas cargados y dibujados (${b.cargados}/${b.total})`);
    ok(pa !== pb, 'el lienzo cambia de imagen');
    ok(await p.$eval('.sv__paso:nth-child(3)', (e) => e.classList.contains('is-activo')), 'paso 3 activo al final');
    ok(await p.$eval('#scroll-video .sv__escena', (e) => Math.abs(e.getBoundingClientRect().top) < 2), 'la escena se queda fija durante el recorrido');
    await ir('#scroll-video', 0.1);
    ok(await p.$eval('#scroll-video', (e) => e.__sv.frame) < b.frame * 0.4, 'al subir, el vídeo retrocede');

    // Reveals: solo al bajar; al volver arriba se rearman (tarjeta centrada: dentro de su recorrido, no pasada de largo)
    await p.$eval('#tarjeta-1', (e) => e.scrollIntoView({ block: 'center' })); await espera(p, 1900);
    ok(await op('#tarjeta-1') > 0.95, 'tarjeta aparece al bajar');
    await p.evaluate(() => window.scrollTo(0, 0)); await espera(p, 1200);
    ok(await op('#tarjeta-1') < 0.05, 'tarjeta se rearma al volver arriba');

    // Contador (formato español) y logo ligado al scroll en el pie
    await ir('#cifras', -0.2); await espera(p, 2600);
    ok((await p.textContent('#contador')).trim() === '1250', 'contador llega a 1250');
    ok(await p.$eval('[data-decimales]', (e) => e.textContent.trim()) === '4,8', 'contador con decimales en formato español (4,8)');
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await espera(p, 1800);
    ok(await p.$eval('#logo-scroll', (e) => e.__logo?.scrollTrigger?.progress > 0.95), 'logo del pie se dibuja con el scroll');
    ok(await op('#nota-final') > 0.95, 'lo que está pegado al final de la página también aparece');
    await p.screenshot({ path: join(CAPS, `${tipo.name()}-${nombre}-pie.png`) });
  }

  // Formulario (núcleo de base.html) en local = modo pruebas: RGPD, validación, nada sale y se registra en __kitEnvios
  await ir('#form-demo', -0.2);
  ok(await p.$eval('#form-demo [type=submit]', (b) => b.disabled), 'formulario: botón deshabilitado sin RGPD');
  await p.$eval('#form-demo [name=rgpd]', (c) => c.click()); await p.$eval('#form-demo [type=submit]', (b) => b.click()); await espera(p, 300);
  ok(await p.$eval('#form-demo .campo', (c) => c.classList.contains('is-error')), 'formulario: exige el email');
  await p.fill('#f-email', 'ficticio@example.com'); await p.$eval('#form-demo [type=submit]', (b) => b.click()); await espera(p, 1200);
  ok(await p.evaluate(() => (window.__kitEnvios || []).length === 1 && location.hash === '#enviado'), 'formulario: modo pruebas en local (no envía) y va a la página de gracias');
  ok(errores.length === 0, `sin errores de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await nav.close();
}

const escritorio = { viewport: { width: 1440, height: 900 } };
const movil = { ...devices['iPhone 13'] }; delete movil.defaultBrowserType;
const ipadApaisado = { ...devices['iPad (gen 7) landscape'] }; delete ipadApaisado.defaultBrowserType;

// Escena de portada con scroll (escena.css/js + generador/escena.mjs) en plantilla/componentes/escena-demo.mjs
async function probarEscena(tipo, nombre, opts, reducido = false) {
  const nav = await tipo.launch();
  const p = await (await nav.newContext({ ...opts, ...(reducido ? { reducedMotion: 'reduce' } : {}) })).newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  console.log(`\n■ ${tipo.name()} · escena · ${nombre}${reducido ? ' · movimiento reducido' : ''}`);
  await p.goto(URL_DEMO.replace('demo.html', 'escena.html'), { waitUntil: 'load' }); await espera(p, 2600);
  const e = () => p.$eval('.escena', (x) => ({ ...x.__escena }));
  const opEstrella = () => p.$eval('.escena .estrella', (x) => +getComputedStyle(x.closest('[data-op]')).opacity);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin scroll horizontal');
  ok(await p.$eval('[data-qa="cta"]', (b) => b.getBoundingClientRect().bottom <= innerHeight), 'CTA visible sin hacer scroll');
  // El dibujo nunca pisa el texto: a los lados (ordenador / apaisado) o debajo de los botones (móvil)
  const solape = await p.evaluate(() => { const es = document.querySelector('.escena').getBoundingClientRect();
    const tx = ['#ph-titulo', '#lead', '#acciones'].map((s) => document.querySelector(s).getBoundingClientRect());
    const lado = getComputedStyle(document.querySelector('.escena')).position === 'absolute';
    return { lado, ok: tx.every((r) => (lado ? r.right <= es.left + 1 : r.bottom <= es.top + 1)) }; });
  ok(solape.ok, `la escena no pisa el texto (${solape.lado ? 'a los lados' : 'debajo de los botones'})`);
  await p.screenshot({ path: join(CAPS, `${tipo.name()}-escena-${nombre}${reducido ? '-reducido' : ''}-inicio.png`) });
  if (reducido) {
    ok((await e()).p === 1 && await opEstrella() === 1, 'movimiento reducido: la historia ya contada');
  } else {
    ok((await e()).p < 0.05, 'al cargar, la historia empieza en 0');
    const inicio = await p.$eval('#portada', (ph) => Math.max(0, ph.offsetHeight - innerHeight));
    await p.evaluate((y) => window.scrollTo(0, y), inicio + Math.round(opts.viewport.height * 0.3)); await espera(p, 1500);
    const mitad = await e();
    ok(mitad.fijada && await p.$eval('#portada', (ph) => Math.abs(ph.getBoundingClientRect().bottom - Math.min(innerHeight, ph.offsetHeight)) < 3 || Math.abs(ph.getBoundingClientRect().top) < 3), 'la portada se queda fija mientras se cuenta la historia');
    ok(mitad.p > 0.25 && mitad.p < 0.75, `a mitad de recorrido, historia a medias (${mitad.p.toFixed(2)})`);
    await p.evaluate((y) => window.scrollTo(0, y), inicio + Math.round(opts.viewport.height * 0.7)); await espera(p, 2000);
    ok((await e()).p > 0.95 && await opEstrella() > 0.95 && await p.$eval('.escena .firma', (x) => x.classList.contains('on')), 'al final: historia completa y la firma brilla');
    await p.screenshot({ path: join(CAPS, `${tipo.name()}-escena-${nombre}-final.png`) });
    await p.evaluate(() => window.scrollTo(0, 0)); await espera(p, 2000);
    ok((await e()).p < 0.05 && await opEstrella() < 0.05, 'al volver arriba, la historia retrocede');
  }
  ok(errores.length === 0, `sin errores de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await nav.close();
}
try {
  for (const tipo of [chromium, webkit].filter((t) => !solo || t.name() === solo)) {
    await probar(tipo, 'escritorio', escritorio);
    await probar(tipo, 'movil', movil);
    for (const [nombre, opts] of [['escritorio', escritorio], ['ipad-apaisado', ipadApaisado], ['movil', movil]]) await probarEscena(tipo, nombre, opts);
  }
  if (!solo || solo === 'chromium') { await probar(chromium, 'movil', movil, true); await probarEscena(chromium, 'movil', movil, true); }
  if (!solo || solo === 'chromium') await publicadaSinEndpoint();
} finally { srv.kill(); }

// Web publicada (dominio ≠ localhost) sin base del API: debe avisar del error, nunca fingir el envío
async function publicadaSinEndpoint() {
  console.log('\n■ chromium · publicada en un dominio, sin endpoint');
  const nav = await chromium.launch({ args: ['--host-resolver-rules=MAP demo.prueba 127.0.0.1'] });
  const p = await nav.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(URL_DEMO.replace('localhost', 'demo.prueba'), { waitUntil: 'load' }); await espera(p, 1500);
  await p.$eval('#form-demo [name=rgpd]', (c) => c.click()); await p.fill('#f-email', 'ficticio@example.com');
  await p.$eval('#form-demo [type=submit]', (b) => b.click()); await espera(p, 800);
  ok(await p.evaluate(() => location.hash !== '#enviado' && !(window.__kitEnvios || []).length && /No se ha podido enviar/.test(document.querySelector('#form-demo .form__estado').textContent)), 'sin endpoint: avisa del error y no va a gracias (no se pierden leads en silencio)');
  await nav.close();
}
console.log(`\n${fallos ? `✗ ${fallos} fallos` : '✓ Todos los componentes pasan'} · capturas en ${CAPS}`);
process.exit(fallos ? 1 : 0);

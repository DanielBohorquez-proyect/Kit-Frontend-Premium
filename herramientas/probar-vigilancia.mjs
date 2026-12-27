#!/usr/bin/env node
// Prueba de las pruebas: monta una web ficticia con plantilla/base.html, le pone a propósito cada fallo que ya nos pasó y
// comprueba que la herramienta que lo vigila lo caza, y que sin el fallo no se queja. Pásala al tocar una vigilancia o el
// núcleo de base.html (~1 min). Un fallo visual que aparece por segunda vez se añade aquí (skill landing-auditoria-visual).
// Uso: node herramientas/probar-vigilancia.mjs [--solo=caso,caso] [--webkit]   (--webkit: solo los casos de vídeo y sin JS, con el motor de Safari)
// Salida: herramientas/salida/_vigilancia-<caso>/
import { chromium } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const HERR = dirname(fileURLToPath(import.meta.url)), PLANTILLA = resolve(HERR, '..', 'plantilla'), SALIDA = join(HERR, 'salida');
const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7).split(','), enWebkit = process.argv.includes('--webkit');
const cambia = (texto, de, a) => { if (!texto.includes(de)) throw new Error(`el fallo ya no se puede poner: no encuentro «${de.slice(0, 70)}»`); return texto.replace(de, () => a); };

// ---------- la web sana ----------
const medios = join(SALIDA, '_vigilancia-medios'); mkdirSync(medios, { recursive: true });
for (const [n, t] of [['horizontal', '1280x720'], ['vertical', '720x1280']]) {
  const v = join(medios, `${n}.mp4`), f = join(medios, `${n}.jpg`); if (existsSync(f)) continue;
  const r = spawnSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', `gradients=s=${t}:c0=0x14213D:c1=0x2A9D8F:c2=0xE9C46A:n=3:speed=0.03:rate=25`, '-t', '3', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', v]);
  if (r.status || spawnSync(ffmpeg, ['-y', '-i', v, '-frames:v', '1', f]).status) { console.error('✗ ffmpeg no pudo generar el vídeo de prueba'); process.exit(1); }
}
const BASE = readFileSync(join(PLANTILLA, 'base.html'), 'utf8').replace(/<link href="https:\/\/fonts\.googleapis[^>]+>/, '');
const PANEL = BASE.match(/^.*diagnostico\.js.*$/m)[0]; // la línea que carga el diagnóstico
const pagina = (main) => BASE
  .replace('<!-- {{SECCIONES desde plantilla/componentes/}} -->', () => main)
  .replace('<!-- COMPONENTE: footer-legal -->', '<footer class="pie contenedor"><p>Estudio Demo, marca ficticia</p><p><a class="btn btn--linea" href="legal.html">Aviso legal</a></p></footer>')
  .replace('/* {{CSS DE COMPONENTES AQUÍ}} */', '.portada{position:relative;min-height:100svh;display:grid;align-items:end;color:#fff;background:#14213D}.portada .media-video{position:absolute;inset:0}.portada .contenedor{position:relative;padding-block:3rem}.portada .lead{color:#fff}.portada .btn{border-color:#fff}.portada h1{font-size:clamp(2.2rem,6vw,4.5rem)}.pie{position:relative;padding-block:4rem}')
  .replaceAll('{{assets/optimizado/og.jpg}}', 'assets/horizontal.jpg').replaceAll('{{URL_FINAL}}', 'https://example.com/').replace(/\{\{([^}]*)\}\}/g, 'Demo');
const PORTADA = `<section class="portada"><div class="media-video"><video data-video autoplay muted loop playsinline preload="auto" poster="assets/horizontal.jpg" data-poster-movil="assets/vertical.jpg" aria-hidden="true">
  <source src="assets/vertical.mp4" type="video/mp4" media="(orientation: portrait)"><source src="assets/horizontal.mp4" type="video/mp4"></video></div>
  <div class="contenedor"><h1>Portada ficticia con vídeo</h1><p class="lead" data-reveal>Texto de prueba de la vigilancia del kit.</p><a class="btn btn--primario" data-qa="cta" href="#mas">Ver más</a></div></section>
<section class="seccion contenedor" id="mas" style="min-height:100svh"><h2>Otra sección</h2><p data-reveal>Más texto de prueba, sin datos de nadie.</p><p><a class="btn btn--linea" href="legal.html">Ir a otra página</a></p></section>`;
const crea = (caso, fallo = {}) => {
  const dir = join(SALIDA, `_vigilancia-${caso}`); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  cpSync(join(PLANTILLA, 'assets', 'kit'), join(dir, 'assets', 'kit'), { recursive: true }); cpSync(medios, join(dir, 'assets'), { recursive: true });
  const web = { 'index.html': pagina(PORTADA), 'legal.html': pagina('<section class="seccion contenedor"><h1>Aviso legal</h1><p>Texto ficticio.</p></section>') };
  for (const a of Object.keys(web)) writeFileSync(join(dir, a), web[a]);
  for (const [a, f] of Object.entries(fallo)) writeFileSync(join(dir, a), f(readFileSync(join(dir, a), 'utf8')));
  return dir;
};

// ---------- las herramientas ----------
let puerto = enWebkit ? 4185 : 4200;
const lanza = (args) => new Promise((ok) => { let t = ''; const p = spawn(process.execPath, args); p.stdout.on('data', (d) => { t += d; }); p.stderr.on('data', (d) => { t += d; }); p.on('close', (codigo) => ok({ codigo, t })); });
const movil = (dir) => lanza([join(HERR, 'probar-movil.mjs'), join(dir, 'index.html'), '--solo=video', `--puerto=${enWebkit ? puerto : puerto++}`, ...(enWebkit ? ['--webkit'] : [])]);
const auditoria = (dir) => lanza([join(HERR, 'auditoria-visual.mjs'), dir, '--paginas=index.html', '--tamanos=820x1180']); // el tamaño que pasa por todas las pruebas, giro incluido
// El panel de #diagnostico: entero en una captura de móvil, explica el vídeo parado, apunta los errores del arranque y no envía nada. Sin pedirlo, ni se descarga ni retrasa la página
const diagnostico = async (dir) => {
  const mio = puerto++, srv = spawn(process.execPath, [join(HERR, 'servir.mjs'), dir, `--puerto=${mio}`]); await new Promise((ok) => srv.stdout.once('data', ok));
  const nav = await chromium.launch(), mal = [], pide = async (hash) => {
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(), red = new Set(); p.on('request', (r) => red.add(r.url().split('#')[0]));
    await p.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('simulado', 'NotAllowedError')); addEventListener('play', (e) => e.target.pause(), true); addEventListener('DOMContentLoaded', () => { for (const n of [1, 2, 3, 4]) setTimeout(() => { throw new Error(`fallo de prueba ${n} con un mensaje bastante largo para ver que el panel no crece sin límite en la pantalla`); }); }); });
    await p.route(/index\.html/, async (r) => { const h = await r.fetch(); await r.fulfill({ response: h, body: (await h.text()).replace('</head>', () => '<script>throw new Error("fallo del arranque")</script></head>') }); });
    await p.goto(`http://localhost:${mio}/index.html${hash}`); await p.waitForTimeout(2500); return { p, red };
  };
  const lenta = await nav.newPage(); await lenta.route('**/diagnostico.js', async (r) => { await new Promise((ok) => setTimeout(ok, 10000)); await r.continue().catch(() => {}); });
  await lenta.goto(`http://localhost:${mio}/index.html`, { waitUntil: 'commit' });
  if (!(await lenta.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length && document.querySelector('h1')?.getClientRects().length, null, { timeout: 8000, polling: 100 }).catch(() => null))) mal.push('la portada espera a diagnostico.js: con el archivo retrasado 10 s, a los 8 s no se ve nada');
  await lenta.close();
  const a = await pide(''), b = await pide('#diagnostico'), caja = b.p.locator('#kit-diagnostico');
  if (await a.p.locator('#kit-diagnostico').count()) mal.push('el panel sale sin pedirlo');
  if ([...a.red].some((u) => u.endsWith('/diagnostico.js'))) mal.push('diagnostico.js se descarga sin pedirlo');
  if (!(await caja.count())) mal.push('no sale el panel');
  else {
    const r = await caja.boundingBox(), t = await caja.innerText(); await b.p.screenshot({ path: join(dir, 'diagnostico.png') });
    if (r.y < 0 || r.y + r.height > 844.5 || await caja.evaluate((e) => e.scrollHeight > e.clientHeight + 1)) mal.push(`el panel no cabe en una captura (${Math.round(r.height)} px)`);
    for (const x of [/390×844/, /PARADO.*bajo consumo/, /por segundo/, /fallo del arranque/, /fallo de prueba/]) if (!x.test(t)) mal.push(`el panel no dice ${x}`);
    const de_mas = [...b.red].filter((u) => !a.red.has(u) && !u.endsWith('/diagnostico.js')); if (de_mas.length) mal.push(`pide algo a la red: ${de_mas}`);
    await a.p.evaluate(() => { location.hash = '#diagnostico'; }); if (!(await a.p.waitForSelector('#kit-diagnostico', { timeout: 5000 }).catch(() => null))) mal.push('no sale el panel al añadir #diagnostico con la página abierta');
  }
  await nav.close(); srv.kill(); return { codigo: mal.length ? 1 : 0, t: mal.join('\n') };
};
// La lista para un iPhone o iPad de verdad: sale al preparar la vista previa, corta y con todo lo que solo falla allí
const lista = async (dir) => {
  const r = await lanza([join(HERR, 'empaquetar.mjs'), join(dir, 'index.html'), `--vista-previa=${join(dir, 'PARA-NETLIFY', 'web')}`, '--enlace=https://demo-ficticia.netlify.app']);
  const f = join(dir, 'PARA-NETLIFY', 'lista-apple.txt'), t = existsSync(f) ? readFileSync(f, 'utf8') : '', mal = r.codigo ? [r.t] : [];
  const pasos = t.match(/^\d+\. /gm)?.length || 0; if (!pasos || pasos > 8) mal.push(`la lista tiene ${pasos} pasos`);
  for (const x of [/bajo consumo/i, /girar/i, /vertical.*recargar|recargar.*vertical/i, /Instagram/, /https:\/\/demo-ficticia\.netlify\.app/, /#diagnostico/]) if (!x.test(t)) mal.push(`la lista no dice ${x}`);
  if (!existsSync(join(dir, 'PARA-NETLIFY', 'web', 'assets', 'kit', 'diagnostico.js'))) mal.push('la vista previa no lleva diagnostico.js');
  if (t.length > 900) mal.push(`la lista tiene ${t.length} caracteres: no cabe en una pantalla`);
  return { codigo: mal.length ? 1 : 0, t: mal.join('\n') };
};

// ---------- los fallos: [caso, qué se estropea, herramienta, lo que tiene que decir] ----------
const tapon = '<div style="position:absolute;inset:0;z-index:5"></div>', html = (de, a) => ({ 'index.html': (t) => cambia(t, de, a) });
// una escena posterior marcada a la manera de esa web, no con data-desde: se lee al bajar
const ESCENA = `<p data-tl-de="0.4" style="position:absolute;top:-6rem;opacity:0">Texto de la segunda escena</p><script>addEventListener('scroll', () => { document.querySelector('[data-tl-de]').style.opacity = scrollY > 250 ? 1 : 0; });</script>`, H1 = '<div class="contenedor"><h1>';
const CASOS = [
  ['sana', {}, movil, null], ['sana', {}, auditoria, null], ['sana', {}, diagnostico, null], ['sana', {}, lista, null],
  ['sin-foto', html('if (cont) v.after(foto);', ''), movil, /✗ .*se vería el botón de play/],
  ['foto-detras', html('object-fit:cover;pointer-events:none;transition', 'z-index:-1;object-fit:cover;pointer-events:none;transition'), auditoria, /ERROR · video-boton-play/],
  ['sin-ancla', html('<main id="contenido">', '<main id="contenido" data-sin-ancla>'), auditoria, /ERROR · giro-pierde-sitio/],
  ['sin-toque', html("['touchend', 'click', 'pageshow']", "['pageshow']"), movil, /✗ .*primer toque/],
  ['fuente-fija', html('v.load(); jugar();', ''), movil, /✗ .*al girar/],
  ['sin-respaldo', { 'assets/kit/motion.css': (t) => cambia(t, 'animation:m-sin-js', 'x:') }, movil, /✗ .*sin el JS/],
  ['boton-tapado', html('<p>Estudio Demo, marca ficticia</p>', tapon), auditoria, /ERROR · boton-tapado/],
  ['sin-panel', html(PANEL, ''), diagnostico, /no sale el panel/],
  ['panel-bloquea', html(PANEL, '<script src="assets/kit/diagnostico.js"></script>'), diagnostico, /la portada espera a diagnostico/],
  ['otra-escena', html(H1, `<div class="contenedor">${ESCENA}<h1>`), movil, null],
  ['portada-oculta', html(H1, `<div class="contenedor">${ESCENA}<h1 style="opacity:0">`), movil, /✗ .*sin el JS.*no enseña «Portada ficticia con vídeo»\s*$/m],
].filter(([c, , h]) => (!solo || solo.includes(c)) && (!enWebkit || h === movil));
let fallos = 0; const dirs = {}, cola = [...CASOS].sort((a, b) => (b[2] === auditoria) - (a[2] === auditoria)); // lo más largo, primero
for (const [c, f] of CASOS) try { dirs[c] ??= crea(c, f); } catch (e) { dirs[c] = e; }
await Promise.all(Array.from({ length: enWebkit ? 1 : 4 }, async () => {
  while (cola.length) {
    const [c, , h, espera] = cola.shift(), r = dirs[c] instanceof Error ? { codigo: 1, t: dirs[c].message } : await h(dirs[c]), bien = espera ? r.codigo !== 0 && espera.test(r.t) : r.codigo === 0;
    console.log(`${bien ? '✓' : '✗'} ${c} · ${h.name}: ${espera ? (bien ? 'lo caza' : 'NO lo caza') : (bien ? 'sin quejas' : 'se queja sin motivo')}`); if (!bien) { fallos++; console.log(r.t.split('\n').slice(-25).map((l) => '    ' + l).join('\n')); }
  }
}));
console.log(fallos ? `\n✗ ${fallos} fallo(s)` : '\n✓ Cada vigilancia caza su fallo y no se queja sin él'); process.exit(fallos ? 1 : 0);

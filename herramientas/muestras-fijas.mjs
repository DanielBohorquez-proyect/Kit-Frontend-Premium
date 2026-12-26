#!/usr/bin/env node
// Muestra fija antes de animar: fotografía 2 o 3 versiones QUIETAS de una portada, escena 3D o efecto firma, con el texto real, en
// ordenador y móvil, y las junta en una hoja para que el usuario elija. Solo se anima la elegida (skill landing-direccion-arte, paso 5b).
// Entrada: clientes/<c>/_muestras/*.html (una por versión; <title> = su nombre). Las que empiezan por «_» no se cuentan.
//   Si la escena sale de una plantilla con scroll, <meta name="muestra-scroll" content="0.4"> la fotografía a ese punto del recorrido.
// Uso: node herramientas/muestras-fijas.mjs clientes/<c> [--formatos=ordenador,movil]
// Salida: clientes/<c>/_muestras/index.html (para enseñar) · hoja.png y <versión>-<formato>.png en herramientas/salida/<c>/muestras/
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FORMATOS, abrirFuente, opcion, titulo } from './medir-referencia.mjs';

const args = process.argv.slice(2), dirC = resolve(args.find((a) => !a.startsWith('--')) || ''), dir = join(dirC, '_muestras'), formatos = opcion(args, 'formatos')?.split(',') || ['ordenador', 'movil'];
const lista = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html') && f !== 'index.html' && !f.startsWith('_')).sort() : [];
if (lista.length < 2 || lista.length > 3 || formatos.some((f) => !FORMATOS[f])) { console.error(`Uso: node herramientas/muestras-fijas.mjs clientes/<c>  · hacen falta 2 o 3 muestras en ${dir} (hay ${lista.length})`); process.exit(1); }
const caps = join(dirname(fileURLToPath(import.meta.url)), 'salida', basename(dirC), 'muestras'); mkdirSync(caps, { recursive: true });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const srv = await abrirFuente(join(dir, lista[0]), dirC, 4194), nav = await chromium.launch(), res = lista.map((f) => ({ f, id: basename(f, '.html'), avisos: new Set() }));
try {
  await Promise.all(formatos.flatMap((fo) => res.map(async (m) => {
    const [width, height] = FORMATOS[fo], tactil = fo !== 'ordenador', ctx = await nav.newContext({ viewport: { width, height }, deviceScaleFactor: tactil ? 2 : 1, isMobile: tactil, hasTouch: tactil }), p = await ctx.newPage();
    p.on('requestfailed', (r) => m.avisos.add(`no carga ${r.url().split('/').at(-1)}`)); p.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) m.avisos.add(`no carga ${r.url().split('/').at(-1)}`); });
    await p.goto(new URL(m.f, srv.url).href, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready.then(() => {}));
    await p.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * (+document.querySelector('meta[name="muestra-scroll"]')?.content || 0))); await p.waitForTimeout(1500);
    const a = await p.screenshot({ path: join(caps, `${m.id}-${fo}.png`) }); await p.waitForTimeout(500);
    if (!a.equals(await p.screenshot())) m.avisos.add(`se mueve en ${titulo(fo)}: la muestra tiene que ser fija`);
    const d = await p.evaluate(() => ({ nombre: document.title, h1: (document.querySelector('h1')?.textContent || '').replace(/\s+/g, ' ').trim(), falta: /\[FALTA|lorem ipsum/i.test(document.body.innerText), ancho: document.documentElement.scrollWidth > innerWidth + 1, cta: [...document.querySelectorAll('[data-qa="cta"]')].some((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 0; }) }));
    Object.assign(m, { nombre: d.nombre || m.id, h1: d.h1 });
    if (!d.h1) m.avisos.add('sin <h1>: falta el titular real'); if (d.falta) m.avisos.add('lleva [FALTA] o texto de relleno: pon el texto real'); if (d.ancho) m.avisos.add(`se sale por los lados en ${titulo(fo)}`); if (!d.cta) m.avisos.add(`el botón principal (data-qa="cta") no se ve en ${titulo(fo)}`);
    await ctx.close();
  })));
  if (new Set(res.map((m) => m.h1)).size > 1) res.forEach((m) => m.avisos.add('el titular no es el mismo en todas: así se elige el texto y no la imagen'));
  const foto = (m, fo) => relative(dir, join(caps, `${m.id}-${fo}.png`)).replaceAll('\\', '/'), html = join(dir, 'index.html');
  writeFileSync(html, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Muestras fijas</title><style>
*{box-sizing:border-box}body{margin:0;padding:1.5rem;background:#e9e9ec;color:#17181b;font:1rem/1.5 system-ui,sans-serif}h1{font-size:1.4rem;margin:0}p{margin:.2rem 0 1.4rem}section{margin:0 0 2.2rem}h2{font-size:1.15rem;margin:0 0 .6rem}
.f{display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start}figure{margin:0;flex:1 1 280px}figure img{display:block;width:100%;border:1px solid #c5c5cb}figcaption{font-size:.9rem;color:#50525a;margin-top:.3rem}</style></head><body><h1>¿Cuál animamos?</h1><p>Son imágenes fijas. Se anima solo la que elijas.</p>
${res.map((m, i) => `<section><h2>${i + 1}. ${esc(m.nombre)}</h2><div class="f">${formatos.map((fo) => `<figure style="flex-grow:${(FORMATOS[fo][0] / FORMATOS[fo][1]).toFixed(2)};flex-basis:${FORMATOS[fo][0] > FORMATOS[fo][1] ? 320 : 150}px"><img src="${esc(foto(m, fo))}" alt="${esc(m.nombre)} en ${titulo(fo)}"><figcaption>${titulo(fo)}</figcaption></figure>`).join('')}</div></section>`).join('')}</body></html>\n`);
  const p = await nav.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto(pathToFileURL(html).href, { waitUntil: 'load' }); await p.screenshot({ path: join(caps, 'hoja.png'), fullPage: true });
} finally { await nav.close(); srv.cerrar(); }
let malos = 0; for (const m of res) { malos += m.avisos.size; console.log(`${m.avisos.size ? '!' : '✓'} ${m.nombre}${[...m.avisos].map((a) => `\n    ${a}`).join('')}`); }
console.log(`\nHoja: ${join(caps, 'hoja.png')}\nPara el usuario: ${join(dir, 'index.html')}${malos ? `\n✗ ${malos} aviso(s): corrígelos antes de enseñarla.` : ''}`); process.exit(malos ? 1 : 0);

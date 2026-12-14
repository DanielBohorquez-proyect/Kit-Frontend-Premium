#!/usr/bin/env node
// QA visual y técnico de una landing con Playwright (Chromium; con --webkit, el motor de Safari/iPhone).
// Uso: node herramientas/qa.mjs clientes/<cliente>/<pagina>.html [--solo=movil|desktop] [--sin-capturas-completas] [--webkit]
// Salida: herramientas/salida/<cliente>/<pagina>[-webkit]/  (capturas PNG + informe.json + informe.html)
// Código de salida 1 si hay errores bloqueantes.
import { chromium, webkit, devices } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname, basename, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const pagina = args.find((a) => !a.startsWith('--'));
if (!pagina) { console.error('Uso: node herramientas/qa.mjs clientes/<cliente>/<pagina>.html'); process.exit(1); }
const archivo = resolve(pagina);
const dirSitio = dirname(archivo);
const solo = args.find((a) => a.startsWith('--solo='))?.split('=')[1];
const completas = !args.includes('--sin-capturas-completas');
const enWebkit = args.includes('--webkit');

const VIEWPORTS = [
  { id: 'movil-375', tipo: 'movil', ...devices['iPhone 13 Mini'], viewport: { width: 375, height: 812 } },
  { id: 'movil-390', tipo: 'movil', ...devices['iPhone 13'], viewport: { width: 390, height: 844 } },
  { id: 'tablet-768', tipo: 'tablet', viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { id: 'tablet-1024h', tipo: 'tablet', viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { id: 'desktop-1440', tipo: 'desktop', viewport: { width: 1440, height: 900 } },
].filter((v) => !solo || (solo === 'movil' ? v.tipo !== 'desktop' : v.tipo === 'desktop'));
// Chromium no reproduce H.264 con el userAgent de Safari en algunos builds: forzamos chromium real
VIEWPORTS.forEach((v) => { delete v.defaultBrowserType; });

// ---------- Servidor estático (simula el hosting real y detecta 404) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const servidor = createServer(async (req, res) => {
  try {
    const ruta = resolve(dirSitio, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!ruta.startsWith(dirSitio)) { res.writeHead(403).end(); return; }
    const st = await stat(ruta);
    const tipo = MIME[extname(ruta).toLowerCase()] || 'application/octet-stream';
    const datos = await readFile(ruta);
    const rango = req.headers.range;
    if (rango) { // los vídeos necesitan Range para hacer seek
      const [ini, fin] = rango.replace('bytes=', '').split('-').map((n) => (n ? +n : undefined));
      const a = ini ?? 0, b = fin ?? st.size - 1;
      res.writeHead(206, { 'Content-Type': tipo, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
      res.end(datos.subarray(a, b + 1));
    } else {
      res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
      res.end(datos);
    }
  } catch { res.writeHead(404).end('404'); }
});
await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${servidor.address().port}/${encodeURIComponent(basename(archivo))}`;

// En un proyecto exportado (Clientes APPS/<cliente>/frontend/) el cliente es la carpeta padre
const cliente = basename(dirSitio).toLowerCase() === 'frontend' ? basename(dirname(dirSitio)) : basename(dirSitio);
const dirSalida = join(RAIZ_KIT, 'herramientas', 'salida', cliente, basename(archivo, '.html') + (enWebkit ? '-webkit' : ''));
await mkdir(dirSalida, { recursive: true });

// ---------- Comprobaciones dentro de la página ----------
async function inspeccionar(page, tipo) {
  return page.evaluate((tipo) => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && !el.closest('.sr-only, [hidden], dialog:not([open])') && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
    const desc = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    const res = {};

    // Desbordamiento horizontal
    res.scrollWidth = document.documentElement.scrollWidth;
    res.desborde = res.scrollWidth > vw + 1;
    res.culpablesDesborde = [];
    if (res.desborde) {
      document.querySelectorAll('body *').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > vw + 2 && r.width > 0 && getComputedStyle(el).position !== 'fixed') res.culpablesDesborde.push(`${desc(el)} (right=${Math.round(r.right)})`);
      });
      res.culpablesDesborde = res.culpablesDesborde.slice(0, 8);
    }

    // Vídeos
    res.videos = [...document.querySelectorAll('video')].map((v) => ({
      el: desc(v), src: v.currentSrc ? v.currentSrc.split('/').pop() : '(sin src)', poster: !!v.getAttribute('poster'),
      readyState: v.readyState, ancho: v.videoWidth, alto: v.videoHeight, pausado: v.paused, visible: visible(v),
      error: v.error ? v.error.code : null,
    }));

    // Imágenes rotas / sin alt
    res.imgRotas = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.getAttribute('src'));
    res.imgSinAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.getAttribute('src')).slice(0, 10);

    // Táctil: objetivos < 44px (solo móvil/tablet)
    res.tactilPequenos = [];
    if (tipo !== 'desktop') {
      document.querySelectorAll('a, button, input:not([type=hidden]), select, textarea, [role=button]').forEach((el) => {
        if (!visible(el)) return;
        if (el.closest('p, li') && el.tagName === 'A' && !el.className) return; // enlaces en línea de texto
        const r = el.getBoundingClientRect();
        if (el.type === 'checkbox' || el.type === 'radio') { const lab = el.closest('label'); if (lab && lab.getBoundingClientRect().height >= 32) return; }
        if (r.height < 44 && r.width < 44 || r.height < 32) res.tactilPequenos.push(`${desc(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      });
      res.tactilPequenos = res.tactilPequenos.slice(0, 12);
    }

    // Texto < 14px (en móvil); se ignoran textos legales/notas marcados con data-qa-ignorar
    res.textoPequeno = [];
    if (tipo !== 'desktop') {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const vistos = new Set();
      while (walker.nextNode()) {
        const n = walker.currentNode; const el = n.parentElement;
        if (!el || vistos.has(el) || !n.textContent.trim() || n.textContent.trim().length < 3) continue;
        vistos.add(el);
        if (el.closest('[data-qa-ignorar], script, style, noscript, [aria-hidden=true]') || !visible(el)) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 13.5) res.textoPequeno.push(`${desc(el)} ${fs}px "${n.textContent.trim().slice(0, 30)}"`);
      }
      res.textoPequeno = res.textoPequeno.slice(0, 12);
    }

    // CTA principal visible sin scroll
    const cta = document.querySelector('[data-qa="cta"]');
    // Opacidad efectiva: un padre a opacity 0 (p. ej. animación de entrada que no se dispara) también lo oculta
    const opacidadReal = (el) => { let o = 1; for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
    if (cta) { const r = cta.getBoundingClientRect(); res.ctaSinScroll = r.top >= 0 && r.bottom <= vh && visible(cta) && opacidadReal(cta) > 0.5; }
    else res.ctaSinScroll = null;

    // Títulos que se salen de su contenedor
    res.titulosCortados = [...document.querySelectorAll('h1, h2, h3')].filter((h) => h.scrollWidth > h.clientWidth + 2 && visible(h)).map((h) => `${desc(h)} "${h.textContent.trim().slice(0, 30)}"`);

    res.h1 = document.querySelectorAll('h1').length;
    res.title = document.title;
    res.metaDescription = !!document.querySelector('meta[name=description]');
    return res;
  }, tipo);
}

async function recorrer(page) {
  // Bajar poco a poco para disparar ScrollTrigger / lazy-load, luego volver arriba
  await page.evaluate(async () => {
    const paso = Math.round(window.innerHeight * 0.6);
    const alto = () => document.documentElement.scrollHeight;
    for (let y = 0; y < alto(); y += paso) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, alto()); await new Promise((r) => setTimeout(r, 400));
  });
}

// Contraste REAL mientras se hace scroll (fondos que cambian de color con ScrollTrigger):
// en cada parada mide el texto visible contra el primer fondo opaco de sus contenedores (o el del body).
// < 3:1 = error (casi invisible) · < 4,5:1 en texto normal = aviso (WCAG AA).
async function contraste(page) {
  return page.evaluate(async () => {
    const parse = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); return { r, g, b, a: c.startsWith('rgba') || m.length === 4 ? a : 1 }; };
    const mezcla = (arriba, abajo) => ({ r: arriba.r * arriba.a + abajo.r * (1 - arriba.a), g: arriba.g * arriba.a + abajo.g * (1 - arriba.a), b: arriba.b * arriba.a + abajo.b * (1 - arriba.a), a: 1 });
    const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const fondoDe = (el) => {
      const capas = [];
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.backgroundImage !== 'none' || ['IMG', 'VIDEO', 'PICTURE'].includes(n.tagName)) return null; // degradados, imágenes, vídeo: no medible
        const c = parse(cs.backgroundColor); if (c && c.a > 0) { capas.push(c); if (c.a >= 0.99) break; }
      }
      let fondo = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = capas.length - 1; i >= 0; i--) fondo = capas[i].a >= 0.99 ? capas[i] : mezcla(capas[i], fondo);
      return fondo;
    };
    const opacidad = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
    const malos = new Map();
    const paso = Math.round(innerHeight * 0.3);
    const alto = document.documentElement.scrollHeight;
    for (let y = 0; y <= alto; y += paso) {
      scrollTo(0, y); await new Promise((r) => setTimeout(r, 750));
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (t) => t.textContent.trim().length > 1 ? 1 : 2 });
      while (w.nextNode()) {
        const el = w.currentNode.parentElement;
        if (!el || el.closest('.hero, [aria-hidden="true"], .sr-only, .hp, dialog:not([open]), .menu, .cookies, [hidden], svg, .barra-movil')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.bottom < 70 || r.top > innerHeight - 10) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || opacidad(el) < 0.6) continue;
        const fondo = fondoDe(el); if (!fondo) continue;
        const col = parse(cs.color); if (!col) continue;
        const txt = col.a < 1 ? mezcla(col, fondo) : col;
        const k = ratio(txt, fondo);
        const grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
        const minimo = grande ? 3 : 4.5;
        if (k < minimo) {
          const id = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''} "${w.currentNode.textContent.trim().slice(0, 30)}"`;
          const prev = malos.get(id); if (!prev || k < prev.k) malos.set(id, { k: Math.round(k * 100) / 100, grave: k < 3, y });
        }
      }
    }
    scrollTo(0, 0);
    return [...malos.entries()].map(([id, v]) => ({ id, ...v }));
  });
}

const navegador = await (enWebkit ? webkit : chromium).launch();
if (enWebkit) console.log('WebKit (motor de Safari): los vídeos no se reproducen en esta prueba; revísalos con Chromium y en un iPhone real.');
const informe = { pagina: relative(RAIZ_KIT, archivo), fecha: new Date().toISOString(), resultados: [] };
let bloqueantes = 0;

for (const vp of VIEWPORTS) {
  const { id, tipo, ...opts } = vp;
  const ctx = await navegador.newContext({ ...opts, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  // WebKit de Playwright en Windows se cuelga con <video> (ni load ni capturas): ahí la página se prueba sin las fuentes del vídeo
  // (queda el poster). El vídeo se comprueba con Chromium y en un iPhone real.
  if (enWebkit) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('video').forEach((v) => {
    v.removeAttribute('autoplay'); v.querySelectorAll('source').forEach((s) => s.remove()); v.removeAttribute('src'); v.load();
  }), { capture: true }));
  const consola = [], fallos = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/Access to font at 'file:/.test(m.text())) consola.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consola.push('JS: ' + e.message.slice(0, 200)));
  page.on('requestfailed', (r) => fallos.push(`${r.failure()?.errorText} ${r.url().slice(-90)}`));
  page.on('response', (r) => { if (r.status() >= 400) fallos.push(`${r.status()} ${decodeURIComponent(r.url()).slice(-90)}`); });

  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  const tLoad = Date.now() - t0;
  await page.waitForSelector('[data-cargador]', { state: 'detached', timeout: 8000 }).catch(() => {}); // pantalla de carga (si la hay)
  await page.waitForTimeout(2800); // animaciones de entrada
  await page.screenshot({ path: join(dirSalida, `${id}-pliegue.png`) });
  const pliegue = await inspeccionar(page, tipo);

  await recorrer(page);
  await page.waitForTimeout(600);
  const tras = await inspeccionar(page, tipo);
  if (args.includes('--secciones') && (id === 'movil-375' || id === 'desktop-1440')) {
    const secs = await page.$$('main > section, footer');
    for (let i = 0; i < secs.length; i++) {
      try {
        await secs[i].scrollIntoViewIfNeeded(); await page.waitForTimeout(1700); // deja terminar las apariciones (se repiten al volver)
        await secs[i].screenshot({ path: join(dirSalida, `${id}-sec${String(i + 1).padStart(2, '0')}.png`) });
      } catch {}
    }
  }
  if (completas) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(dirSalida, `${id}-completa.png`), fullPage: true });
  }

  const r = { viewport: id, tipo, tLoadMs: tLoad, errores: [], avisos: [] };
  if (id === 'movil-375' || id === 'desktop-1440') {
    const cts = await contraste(page);
    const graves = cts.filter((c) => c.grave), leves = cts.filter((c) => !c.grave);
    if (graves.length) r.errores.push('Contraste < 3:1 (casi invisible): ' + graves.slice(0, 12).map((c) => `${c.id} ${c.k}:1 @${c.y}px`).join(' | '));
    if (leves.length) r.avisos.push('Contraste < 4,5:1: ' + leves.slice(0, 12).map((c) => `${c.id} ${c.k}:1`).join(' | '));
  }
  if (tras.desborde) r.errores.push(`Scroll horizontal: ancho ${tras.scrollWidth}px. Culpables: ${tras.culpablesDesborde.join(', ')}`);
  consola.forEach((c) => r.errores.push('Consola: ' + c));
  // ERR_ABORTED = la propia página canceló la descarga (p. ej. el póster que un script cambia al de móvil); un recurso roto da 404 o «not found»
  [...new Set(fallos)].forEach((f) => (/^net::ERR_ABORTED /.test(f) ? r.avisos : r.errores).push('Recurso fallido: ' + f));
  tras.videos.forEach((v) => {
    if (enWebkit) { if (!v.poster) r.errores.push(`Vídeo sin poster: ${v.el}`); return; } // en WebKit se prueba sin vídeo (ver arriba)
    if (v.error) r.errores.push(`Vídeo con error ${v.error}: ${v.src}`);
    else if (v.visible && v.readyState < 2) r.errores.push(`Vídeo visible sin cargar (readyState ${v.readyState}): ${v.src}`);
    if (!v.poster) r.errores.push(`Vídeo sin poster: ${v.el}`);
  });
  pliegue.videos.forEach((v) => { if (v.visible && v.pausado && v.readyState >= 2) r.avisos.push(`Vídeo del primer pantallazo pausado: ${v.src}`); });
  tras.imgRotas.forEach((s) => r.errores.push('Imagen rota: ' + s));
  if (tras.imgSinAlt.length) r.avisos.push('Imágenes sin alt: ' + tras.imgSinAlt.join(', '));
  if (tras.tactilPequenos.length) r.avisos.push('Objetivos táctiles < 44px: ' + tras.tactilPequenos.join(' | '));
  if (tras.textoPequeno.length) r.avisos.push('Texto < 14px: ' + tras.textoPequeno.join(' | '));
  if (tras.titulosCortados.length) r.errores.push('Títulos desbordados: ' + tras.titulosCortados.join(' | '));
  if (pliegue.ctaSinScroll === false) r.errores.push('El CTA principal [data-qa="cta"] no se ve sin hacer scroll');
  if (pliegue.ctaSinScroll === null) r.avisos.push('No hay elemento [data-qa="cta"] para comprobar el CTA principal');
  if (tras.h1 !== 1) r.avisos.push(`Hay ${tras.h1} <h1> (debe haber 1)`);
  if (!tras.metaDescription) r.avisos.push('Falta meta description');
  if (tLoad > 4000) r.avisos.push(`Carga lenta en local: ${tLoad} ms`);

  bloqueantes += r.errores.length;
  informe.resultados.push(r);
  console.log(`\n■ ${id}  (load ${tLoad} ms)`);
  r.errores.forEach((e) => console.log('  ✗ ' + e));
  r.avisos.forEach((a) => console.log('  ! ' + a));
  if (!r.errores.length && !r.avisos.length) console.log('  ✓ Sin incidencias');
  await ctx.close();
}

await navegador.close();
servidor.close();

// ---------- Informe HTML ----------
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA · ${esc(informe.pagina)}</title>
<style>body{font:15px/1.5 system-ui;margin:0;padding:2rem;background:#111;color:#eee}h1{font-size:1.3rem}section{margin:2rem 0;padding:1.5rem;background:#1b1b1b;border-radius:12px}
.e{color:#ff7b72}.a{color:#e3b341}.ok{color:#56d364}.caps{display:flex;gap:1rem;overflow-x:auto;align-items:flex-start}.caps figure{margin:0}.caps img{max-height:560px;border:1px solid #333;border-radius:8px}figcaption{font-size:12px;color:#999}</style>
<h1>QA · ${esc(informe.pagina)} <small style="color:#888">${informe.fecha}</small></h1>
<p>${bloqueantes ? `<span class="e">✗ ${bloqueantes} errores bloqueantes</span>` : '<span class="ok">✓ Sin errores bloqueantes</span>'}</p>
${informe.resultados.map((r) => `<section><h2>${r.viewport} <small>${r.tLoadMs} ms</small></h2>
<ul>${r.errores.map((e) => `<li class="e">✗ ${esc(e)}</li>`).join('')}${r.avisos.map((a) => `<li class="a">! ${esc(a)}</li>`).join('')}${!r.errores.length && !r.avisos.length ? '<li class="ok">✓ Sin incidencias</li>' : ''}</ul>
<div class="caps"><figure><img src="${r.viewport}-pliegue.png" alt=""><figcaption>Primer pantallazo</figcaption></figure>${completas ? `<figure><img src="${r.viewport}-completa.png" alt=""><figcaption>Página completa</figcaption></figure>` : ''}</div></section>`).join('')}`;
await writeFile(join(dirSalida, 'informe.json'), JSON.stringify(informe, null, 2));
await writeFile(join(dirSalida, 'informe.html'), html);
console.log(`\n${bloqueantes ? '✗' : '✓'} ${bloqueantes} errores bloqueantes · Informe: ${join(dirSalida, 'informe.html')}`);
process.exit(bloqueantes ? 1 : 0);

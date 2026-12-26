#!/usr/bin/env node
// Pruebas de interacción reales (Playwright) sobre una página del kit. Cada prueba solo se ejecuta si
// el elemento existe, así sirve para cualquier landing.
// Pruebas propias de un cliente: <carpeta de la página>/_fuentes/e2e-cliente.mjs (se cargan solas si existe):
//   export async function porVista({ p, nombre, url, ok, hay, pulsar })  → en móvil y desktop
//   export async function alFinal({ navegador, url, ok, carga })         → una vez, al terminar (p.goto(url, carga))
//   export const formularioGenerico = false                              → si el cliente prueba sus formularios él mismo
// Uso: node herramientas/e2e.mjs clientes/<cliente>/<pagina>.html [--webkit]   (--webkit: motor de Safari/iPhone)
import { chromium, webkit, devices } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pagina = process.argv[2];
if (!pagina) { console.error('Uso: node herramientas/e2e.mjs clientes/<cliente>/<pagina>.html [--webkit]'); process.exit(1); }
const enWebkit = process.argv.includes('--webkit');
let url = pathToFileURL(resolve(pagina)).href;
// WebKit bloquea fuentes y vídeo con file://, y Chromium bloquea los módulos ES y fetch: en esos casos la carpeta
// se sirve por http (servir.mjs; WebKit admite el 4185)
const conModulos = /<script[^>]+type=["']?module/i.test(readFileSync(resolve(pagina), 'utf8'));
if (enWebkit || conModulos) {
  const servidor = spawn(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'servir.mjs'), dirname(resolve(pagina)), '--puerto=4185']);
  process.on('exit', () => servidor.kill());
  await new Promise((ok, mal) => { servidor.stdout.once('data', ok); servidor.once('exit', () => mal(new Error('servir.mjs no arranca en el puerto 4185 (¿ya está ocupado?)'))); });
  url = `http://127.0.0.1:4185/${encodeURIComponent(basename(pagina))}`;
}
// WebKit de Playwright en Windows deja el vídeo «cargando» y el evento load no llega: ahí basta con el DOM
const carga = { waitUntil: enWebkit ? 'domcontentloaded' : 'load' };
let fallos = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fallos++; };
const extra = join(dirname(resolve(pagina)), '_fuentes', 'e2e-cliente.mjs');
const cliente = existsSync(extra) ? await import(pathToFileURL(extra).href) : {};
if (existsSync(extra)) console.log(`(+ pruebas del cliente: ${extra})`);

const navegador = await (enWebkit ? webkit : chromium).launch();
for (const [nombre, opts] of [['movil', { ...devices['iPhone 13'] }], ['desktop', { viewport: { width: 1440, height: 900 } }]]) {
  delete opts.defaultBrowserType;
  const ctx = await navegador.newContext(opts);
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|net::|Access to font at 'file:/.test(m.text())) errores.push(m.text()); });
  await p.goto(url, carga);
  // Pantalla de carga (convención del kit: [data-cargador]): nunca debe retener la página más de 6 s
  if (await p.$('[data-cargador]')) ok(await p.waitForSelector('[data-cargador]', { state: 'detached', timeout: 6000 }).then(() => true, () => false), `${nombre}: la pantalla de carga se retira sola (< 6 s)`);
  await p.waitForTimeout(1500);
  const hay =async (sel) => (await p.$(sel)) !== null;
  // Centra el elemento antes de pulsar (evita que el header fijo o la barra móvil intercepten el clic)
  // Comprueba que el elemento es el que recibe el toque en su centro (no tapado) y lo pulsa
  const pulsar = async (sel) => {
    await p.$eval(sel, (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
    const libre = await p.$eval(sel, (e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === top || e.contains(top); });
    ok(libre, `${sel} no está tapado por otro elemento`);
    await p.$eval(sel, (e) => e.click());
  };
  console.log(`\n■ ${nombre}`);

  // Cookies: GA4 no se carga sin consentimiento
  if (await hay('#cookies')) {
    await p.waitForTimeout(800);
    ok(await p.evaluate(() => typeof window.gtag === 'undefined'), 'GA4 no carga sin consentimiento');
    await p.click('[data-cookies="rechazar"]').catch(() => {});
  }

  // Menú
  if (await p.isVisible('.menu-btn')) { // en ordenador puede ocultarse si la navegación va entera en la cabecera
    await p.click('.menu-btn'); await p.waitForTimeout(1100);
    ok(await p.evaluate(() => document.body.classList.contains('menu-abierto') && !document.getElementById('menu').hasAttribute('inert')), 'menú se abre');
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !document.body.classList.contains('menu-abierto')), 'Esc cierra el menú');
  }

  // CTA principal → ancla interna
  if (await hay('[data-qa="cta"][href^="#"]')) {
    const destino = await p.getAttribute('[data-qa="cta"]', 'href');
    await p.click('[data-qa="cta"]'); await p.waitForTimeout(2200);
    ok(await p.evaluate((d) => { const r = document.querySelector(d).getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > 0; }, destino), `CTA principal lleva a ${destino}`);
  }

  // Slider
  if (await hay('[data-slider] [data-dir="1"]')) {
    const pista = p.locator('[data-slider] .slider__pista');
    await pista.scrollIntoViewIfNeeded(); const x0 = await pista.evaluate((e) => e.scrollLeft);
    await pulsar('[data-slider] [data-dir="1"]'); await p.waitForTimeout(900);
    ok((await pista.evaluate((e) => e.scrollLeft)) > x0, 'slider avanza con la flecha');
  }

  // WhatsApp con mensaje predefinido
  if (await hay('a[href*="wa.me"]')) ok(await p.evaluate(() => [...document.querySelectorAll('a[href*="wa.me"]')].every((a) => /[?&]text=/.test(a.href))), 'WhatsApp lleva mensaje predefinido');

  // Barra móvil: no debe tapar el formulario
  if (nombre === 'movil' && await hay('.barra-movil') && await hay('form[data-gracias]')) {
    await p.$eval('form[data-gracias]', (f) => f.scrollIntoView({ block: 'center' })); await p.waitForTimeout(900);
    ok(await p.evaluate(() => !document.querySelector('.barra-movil').classList.contains('is-visible')), 'la barra móvil se oculta sobre el formulario');
  }

  // Formulario de la plantilla: RGPD, validación en cliente, envío en modo pruebas (window.__kitEnvios) y redirección
  const generico = 'form[data-endpoint]';
  if (cliente.formularioGenerico !== false && await hay(generico) && await p.locator(generico).first().isVisible()) {
    const f = p.locator(generico).first();
    await f.scrollIntoViewIfNeeded();
    ok(await f.locator('[type=submit]').isDisabled(), 'formulario: botón deshabilitado sin RGPD');
    await f.locator('[name=rgpd]').check(); await f.locator('[type=submit]').click(); await p.waitForTimeout(300);
    const obligatorios = await f.locator('[required]').count();
    ok(obligatorios === 0 || await f.locator('.is-error').count() > 0, `formulario: valida los ${obligatorios} campos obligatorios en el cliente`);
    for (const c of await f.locator('[required]').all()) {
      const t = await c.evaluate((e) => (e.tagName === 'SELECT' ? 'select' : e.type));
      if (t === 'select') await c.selectOption({ index: 1 }); else if (t === 'checkbox') await c.check();
      else await c.fill(t === 'email' ? 'ficticio@example.com' : t === 'tel' ? '600000000' : 'Prueba Ficticia');
    }
    const tipo = await f.getAttribute('data-endpoint');
    // El payload se registra antes de redirigir: se lee ANTES de que la página navegue (si no, el contexto se destruye)
    const antes = p.url();
    await f.locator('[type=submit]').click(); await p.waitForTimeout(250);
    const enviado = await p.evaluate((t) => (window.__kitEnvios || []).some((e) => e.tipo === t), tipo).catch(() => false);
    await p.waitForURL((u) => u.href !== antes, { timeout: 6000 }).catch(() => {});
    await p.waitForLoadState('load').catch(() => {});
    ok(enviado && p.url() !== antes, `formulario «${tipo}»: modo pruebas (no sale nada) y redirige (${p.url().split('/').pop()})`);
    await p.goBack().catch(() => {}); await p.waitForTimeout(800);
  }

  if (cliente.porVista) await cliente.porVista({ p, nombre, url, ok, hay, pulsar });

  // Animaciones de aparición: se repiten al volver a la sección (bajar → subir → bajar)
  if (await hay('main section:nth-of-type(n+3) [data-reveal]')) {
    const sel = 'main section:nth-of-type(n+3) [data-reveal]';
    const estado = () => p.$eval(sel, (e) => e.classList.contains('is-revelado'));
    await p.$eval(sel, (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(3000);
    const a = await estado();
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(900);
    const b = await estado();
    await p.$eval(sel, (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(3000);
    const c = await estado();
    ok(a && !b && c, `al bajar de nuevo se vuelve a animar (${a}/${b}/${c})`);
    // Al SUBIR no hay animación: el contenido ya está colocado al instante
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(900);
    await p.$eval(sel, (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(150);
    ok(await p.$eval(sel, (e) => e.classList.contains('is-revelado') && +getComputedStyle(e).opacity > 0.95), 'al subir el contenido aparece ya colocado (sin animación)');
  }

  // Menú: se puede desplazar con la rueda del ratón y con el dedo
  if (await hay('#menu') && await p.isVisible('.menu-btn')) {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('.menu-btn'); await p.waitForTimeout(1100);
    const desborda = await p.$eval('#menu', (m) => m.scrollHeight > m.clientHeight + 10);
    if (desborda && !(enWebkit && nombre === 'movil')) { // WebKit móvil no tiene rueda de ratón (Playwright no la simula)
      const box = await p.$eval('#menu', (m) => { const r = m.getBoundingClientRect(); return { x: r.width / 2, y: r.height / 2 }; });
      await p.mouse.move(box.x, box.y); await p.mouse.wheel(0, 600); await p.waitForTimeout(600);
      ok(await p.$eval('#menu', (m) => m.scrollTop > 50), 'el menú baja con la rueda del ratón');
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
  }

  ok(errores.length === 0, `sin errores de JS ${errores.length ? '→ ' + errores.join(' | ') : ''}`);
  await ctx.close();
}

// Aviso al salir (desktop)
{
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(url, carga);
  if (await p.$('#salida')) {
    await p.evaluate(() => { const t = Date.now; Date.now = () => t() + 20000; });
    await p.mouse.move(700, 400); await p.mouse.move(700, 2); await p.mouse.move(700, -5);
    await p.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: 0, bubbles: true })));
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.getElementById('salida').open), 'aviso al salir aparece (desktop)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('salida').open), 'Esc cierra el aviso');
  }
  await ctx.close();
}
if (cliente.alFinal) await cliente.alFinal({ navegador, url, ok, carga });
await navegador.close();
console.log(`\n${fallos ? '✗' : '✓'} ${fallos} fallos`);
process.exit(fallos ? 1 : 0);

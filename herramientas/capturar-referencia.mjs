#!/usr/bin/env node
// Captura cómo se MUEVE una web de referencia: recorre la página con la rueda (como una persona, para que
// Lenis/ScrollTrigger reaccionen), guarda una captura por tramo y un vídeo del recorrido.
// Sirve para analizar efectos de scroll de un ejemplo que enseña el usuario (skill landing-brief).
// SOLO URLs públicas que el usuario aporta; sin iniciar sesión ni rellenar formularios.
// Uso: node herramientas/capturar-referencia.mjs <url> [--movil] [--pasos=10] [--nombre=ref] [--webgl]
// --webgl: webs que son un lienzo con scroll virtual (scrollY no cambia): espera 20 s a que carguen, WebGL por
// software, sigue con la rueda aunque scrollY no cambie y lista los recursos 3D/audio que descarga.
// Salida: herramientas/salida/referencias/<nombre|dominio>[-movil]/paso-01.png… + recorrido.webm
import { chromium, devices } from 'playwright';
import { mkdirSync, rmSync, readdirSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const url = args.find((a) => /^https?:\/\//.test(a));
if (!url) { console.error('Uso: node herramientas/capturar-referencia.mjs <https://…> [--movil] [--pasos=10] [--nombre=ref]'); process.exit(1); }
const movil = args.includes('--movil');
const webgl = args.includes('--webgl');
const pasos = +(args.find((a) => a.startsWith('--pasos='))?.split('=')[1] || 10);
const nombre = (args.find((a) => a.startsWith('--nombre='))?.split('=')[1] || new URL(url).hostname.replace(/^www\./, '')).replace(/[^a-z0-9.-]+/gi, '-') + (movil ? '-movil' : '');
const dir = join(dirname(fileURLToPath(import.meta.url)), 'salida', 'referencias', nombre);
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });

const opts = movil ? { ...devices['iPhone 13'] } : { viewport: { width: 1440, height: 900 } };
delete opts.defaultBrowserType;
const nav = await chromium.launch(webgl ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
if (webgl && !opts.userAgent) { // algunas webs WebGL rechazan el navegador sin interfaz
  const t = await nav.newPage(); opts.userAgent = (await t.evaluate(() => navigator.userAgent)).replace('HeadlessChrome', 'Chrome'); await t.close();
}
const ctx = await nav.newContext({ ...opts, recordVideo: { dir, size: opts.viewport } });
const p = await ctx.newPage();
const recursos = new Set();
if (webgl) p.on('response', (r) => { if (/\.(glb|gltf|drc|ktx2|basis|hdr|exr|mp3|ogg|wav|m4a)(\?|$)/i.test(r.url())) recursos.add(r.url().split('?')[0]); });
await p.goto(url, { waitUntil: webgl ? 'load' : 'networkidle', timeout: 45000 }).catch(() => p.waitForLoadState('load'));
await p.waitForTimeout(webgl ? 20000 : 2000);

const alto = () => p.evaluate(() => innerHeight);
const y = () => p.evaluate(() => scrollY);
let n = 0, anterior = -1;
await p.screenshot({ path: join(dir, `paso-${String(++n).padStart(2, '0')}.png`) });
while (n < pasos) {
  const antes = await y(), h = await alto();
  await p.mouse.move(opts.viewport.width / 2, h / 2);
  for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, (h * 0.8) / 8); await p.waitForTimeout(60); }
  await p.waitForTimeout(1100);
  if ((await y()) === antes) { await p.evaluate((d) => window.scrollBy(0, d), h * 0.8); await p.waitForTimeout(1100); } // táctil sin rueda
  const ahora = await y();
  if (!webgl && (ahora === anterior || ahora === antes)) break; // final de la página (con --webgl el scroll es virtual)
  anterior = ahora;
  await p.screenshot({ path: join(dir, `paso-${String(++n).padStart(2, '0')}.png`) });
}
if (webgl) console.log(`three.js r${await p.evaluate(() => window.__THREE__ || '?')} · recursos 3D/audio (${recursos.size}):\n  ${[...recursos].slice(0, 40).join('\n  ')}`);
await ctx.close(); await nav.close();
const video = readdirSync(dir).find((f) => f.endsWith('.webm'));
if (video) renameSync(join(dir, video), join(dir, 'recorrido.webm'));
console.log(`✓ ${n} capturas${video ? ' + recorrido.webm' : ''} en ${dir}`);

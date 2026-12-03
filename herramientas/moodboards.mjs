#!/usr/bin/env node
// Moodboards de dirección de arte (skill landing-direccion-arte): convierte 2-3 direcciones candidatas en
// páginas-muestra reales (tipografía, paleta con contraste medido, CTA y movimiento con assets/kit/motion)
// y saca capturas de móvil y escritorio para que el usuario elija ANTES de programar la landing.
// Entrada: clientes/<c>/_fuentes/direcciones.json  (ver plantilla/direcciones.ejemplo.json)
// Uso:    node herramientas/moodboards.mjs clientes/<c>
// Salida: clientes/<c>/_moodboards/<direccion>.html + index.html · capturas en herramientas/salida/<c>/moodboards/
import { chromium, devices } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, basename, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const dirC = resolve(process.argv[2] || '');
const fuente = join(dirC, '_fuentes', 'direcciones.json');
if (!existsSync(fuente)) { console.error('Uso: node herramientas/moodboards.mjs clientes/<c>  (falta _fuentes/direcciones.json; copia plantilla/direcciones.ejemplo.json)'); process.exit(1); }
const cfg = JSON.parse(readFileSync(fuente, 'utf8'));
const out = join(dirC, '_moodboards');
const caps = join(dirname(fileURLToPath(import.meta.url)), 'salida', basename(dirC), 'moodboards');
mkdirSync(out, { recursive: true }); mkdirSync(caps, { recursive: true });

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
const familia = (spec) => spec.split(':')[0].replace(/\+/g, ' ');
const lum = (hex) => { const v = hex.replace('#', '').match(/../g).map((x) => { const c = parseInt(x, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const PROHIBIDAS = /^(Inter|Poppins|Montserrat)$/i;
let problemas = 0;

const fichas = cfg.direcciones.map((d) => {
  const rol = (r) => d.paleta.find((c) => c.rol === r)?.hex;
  const fondo = rol('fondo'), texto = rol('texto'), acento = rol('acento'), textoAcento = rol('texto-acento') || fondo;
  if (!fondo || !texto || !acento) throw new Error(`«${d.nombre}»: la paleta necesita roles fondo, texto y acento`);
  const avisos = [];
  if (PROHIBIDAS.test(familia(d.fuentes.display))) avisos.push(`${familia(d.fuentes.display)} prohibida como display (CLAUDE.md)`);
  const cT = contraste(texto, fondo), cA = contraste(textoAcento, acento);
  if (cT < 4.5) avisos.push(`texto/fondo ${cT.toFixed(1)}:1 < 4,5`);
  if (cA < 4.5) avisos.push(`botón ${cA.toFixed(1)}:1 < 4,5`);
  problemas += avisos.length;
  const fam = [d.fuentes.display, d.fuentes.texto].filter((v, i, a) => a.indexOf(v) === i).map((f) => `family=${f.trim().replace(/ /g, '+')}`).join('&');
  const archivo = `${slug(d.nombre)}.html`;
  writeFileSync(join(out, archivo), `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moodboard · ${esc(d.nombre)}</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${fam}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/kit/motion.css">
<style>
:root{--fondo:${fondo};--texto:${texto};--acento:${acento};--t-acento:${textoAcento};--d:"${familia(d.fuentes.display)}",serif;--x:"${familia(d.fuentes.texto)}",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--texto);font:400 1.0625rem/1.6 var(--x)}
.mb{min-height:100svh;display:grid;gap:clamp(2rem,5vw,4rem);padding:clamp(1.5rem,6vw,5rem);align-content:center}
.mb__nom{font-size:.875rem;opacity:.7;margin:0}
h1{font:400 clamp(2.4rem,8vw,6.5rem)/1 var(--d);letter-spacing:-.025em;margin:0;max-width:16ch;text-wrap:balance}
.mb__frase{font-size:clamp(1.1rem,1.6vw,1.35rem);max-width:40ch;margin:0}
.mb__cta{display:inline-flex;align-items:center;min-height:52px;padding:0 1.6em;border-radius:999px;background:var(--acento);color:var(--t-acento);font-weight:600;text-decoration:none;width:max-content}
.mb__paleta{display:flex;flex-wrap:wrap;gap:.75rem;list-style:none;padding:0;margin:0}
.mb__paleta li{display:grid;gap:.3rem;font-size:.8125rem}.mb__paleta span{width:72px;height:72px;border:1px solid color-mix(in srgb,var(--texto) 20%,transparent)}
.mb__meta{display:grid;gap:.4rem;font-size:.9375rem;max-width:60ch}.mb__meta p{margin:0}
.mb__aviso{color:#B3261E;background:#fff;padding:.5rem .75rem;font-weight:600}
</style><script>document.documentElement.classList.add('js')</script></head>
<body data-motion="${esc(d.motion || 'editorial')}">
<main class="mb">
  <p class="mb__nom">Dirección: ${esc(d.nombre)} · movimiento «${esc(d.motion || 'editorial')}»</p>
  <h1 data-split>${esc(cfg.titular)}</h1>
  <p class="mb__frase" data-reveal>${esc(cfg.frase)}</p>
  <a class="mb__cta" href="#" data-reveal data-magnetico>${esc(cfg.cta)}</a>
  <ul class="mb__paleta" data-reveal>${d.paleta.filter((c, i, a) => a.findIndex((x) => x.hex.toLowerCase() === c.hex.toLowerCase()) === i).map((c) => `<li><span style="background:${c.hex}"></span>${esc(c.nombre)}<br>${c.hex}</li>`).join('')}</ul>
  <div class="mb__meta" data-reveal>
    <p><strong>Tipografía:</strong> ${esc(familia(d.fuentes.display))} (display) + ${esc(familia(d.fuentes.texto))} (texto)</p>
    <p><strong>Efecto firma:</strong> ${esc(d.firma)}</p>
    <p><strong>Por qué encaja:</strong> ${esc(d.porque)}</p>
    <p><strong>Contraste:</strong> texto ${cT.toFixed(1)}:1 · botón ${cA.toFixed(1)}:1</p>
    ${avisos.map((a) => `<p class="mb__aviso">⚠ ${esc(a)}</p>`).join('')}
  </div>
</main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/ScrollTrigger.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/SplitText.min.js"></script>
<script src="../assets/kit/motion.js"></script>
</body></html>
`);
  console.log(`${avisos.length ? '!' : '✓'} ${d.nombre} → _moodboards/${archivo}${avisos.length ? ' · ' + avisos.join(' · ') : ''}`);
  return { ...d, archivo };
});

writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Moodboards</title><meta name="robots" content="noindex">
<style>body{margin:0;font:1rem/1.5 system-ui;background:#eee}h1{padding:1rem 1.5rem;margin:0;font-size:1.25rem}.r{display:grid;gap:1rem;padding:0 1rem 1rem}@media(min-width:1000px){.r{grid-template-columns:repeat(${fichas.length},1fr)}}iframe{width:100%;height:80vh;border:0;background:#fff}a{display:block;padding:.4rem 0}</style></head>
<body><h1>Direcciones de arte candidatas</h1><div class="r">${fichas.map((f) => `<div><a href="${f.archivo}">${esc(f.nombre)}</a><iframe src="${f.archivo}" title="${esc(f.nombre)}"></iframe></div>`).join('')}</div></body></html>
`);

// Capturas para el usuario y el subagente director-arte
const nav = await chromium.launch();
for (const [vista, opts] of [['movil', { ...devices['iPhone 13'] }], ['escritorio', { viewport: { width: 1440, height: 900 } }]]) {
  delete opts.defaultBrowserType;
  const ctx = await nav.newContext(opts); const p = await ctx.newPage();
  for (const f of fichas) {
    await p.goto(pathToFileURL(join(out, f.archivo)).href, { waitUntil: 'networkidle' }).catch(() => {});
    await p.waitForTimeout(2200);
    await p.screenshot({ path: join(caps, `${slug(f.nombre)}-${vista}.png`), fullPage: vista === 'movil' });
  }
  await ctx.close();
}
await nav.close();
console.log(`\nCapturas en ${caps}\nAbre ${join(out, 'index.html')} para compararlas.${problemas ? `\n! ${problemas} avisos que corregir antes de proponerlas.` : ''}`);

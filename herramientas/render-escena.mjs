#!/usr/bin/env node
// Render realista sin instalar nada: abre la escena 3D en Chrome (con la gráfica del equipo), acumula cientos de pasadas de luz
// (render/motor.js) y guarda la imagen. No es para la web: a la web va el resultado, como foto o como fotogramas de scroll-video.
// Uso: node herramientas/render-escena.mjs <escena.js> <salida.png> [--acabado=realista|estilizado] [--ancho=1440 --alto=1800] [--pasadas=600]
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), KIT = resolve(AQUI, '..'), MAT = join(AQUI, 'salida', '_materiales');
const args = process.argv.slice(2), [escena, salida] = args.filter((a) => !a.startsWith('--'));
const op = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
if (!escena || !salida || !existsSync(escena)) { console.error('Uso: node herramientas/render-escena.mjs <escena.js> <salida.png> [--acabado=…] [--ancho=] [--alto=] [--pasadas=]'); process.exit(1); }

async function bajar(destino, url) {
  const f = join(MAT, destino); if (existsSync(f)) return f;
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} al bajar ${url}`);
  mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log('bajado', destino); return f;
}
for (const l of readFileSync(join(AQUI, 'render', 'materiales.txt'), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#'))) {
  const [destino, url] = l.split(' '), f = await bajar(destino, url);
  if (!destino.endsWith('.gltf')) continue;
  const id = url.split('/').at(-2), inc = await incluidos(f, id);
  for (const [r, u] of inc) await bajar(join(dirname(destino), r), u);
}
async function incluidos(f, id) { // texturas y .bin de un modelo: los da la API de Poly Haven
  const g = JSON.parse(readFileSync(f, 'utf8')), falta = [...g.buffers, ...g.images].some((x) => !existsSync(join(dirname(f), decodeURIComponent(x.uri))));
  if (!falta) return [];
  const j = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
  return Object.entries(j.gltf['2k'].gltf.include).map(([r, v]) => [r, v.url]);
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gltf': 'model/gltf+json' };
const srv = createServer((req, res) => {
  const f = resolve(join(KIT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!f.startsWith(KIT + sep) || !existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok));
const nav = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=-2400,0', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] }); // con ventana: sin ella, Chrome no usa la gráfica
try {
  const p = await nav.newPage(); p.setDefaultTimeout(0);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) ? console.error('[chrome]', m.text().slice(0, 1500)) : console.log(m.text())); p.on('pageerror', (e) => console.error('[chrome]', e.message));
  const ruta = '/' + resolve(escena).slice(KIT.length + 1).split(sep).join('/');
  await p.goto(`http://127.0.0.1:${srv.address().port}/herramientas/render/render.html`);
  const t = Date.now();
  const datos = await p.evaluate(async ([ruta, op]) => (await import('./motor.js')).renderizar((await import(ruta)).default, op),
    [ruta, { acabado: 'realista', ancho: 1440, alto: 1800, pasadas: 600, ...op }]);
  mkdirSync(dirname(resolve(salida)), { recursive: true }); writeFileSync(salida, Buffer.from(datos.split(',')[1], 'base64'));
  console.log(`${salida} · ${((Date.now() - t) / 1000).toFixed(0)} s`);
} finally { await nav.close(); srv.close(); }

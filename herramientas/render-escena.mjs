#!/usr/bin/env node
// Render realista sin instalar nada: abre la escena 3D en Chrome (con la gráfica del equipo), acumula cientos de pasadas de luz
// (render/motor.js) y guarda la imagen o la secuencia. A la web va el resultado: una foto o los fotogramas de scroll-video.
// Guía (escena nueva, guion, tiempos y hasta dónde llega): .claude/referencias/03-3d/render-realista.md
// Imagen:    node herramientas/render-escena.mjs <escena.js> <salida.png> [--t=0.5] [--acabado=…]
// Prueba:    node herramientas/render-escena.mjs <escena.js> <carpeta> --prueba        (24 fotogramas pequeños + recorrido.mp4, ~1 min)
// Secuencia: node herramientas/render-escena.mjs <escena.js> <carpeta> --secuencia=120 [--web=<carpeta de la web>/<nombre>]
//            Si se corta, repite la orden: sigue donde iba (si la escena, el motor o las opciones cambian, empieza de cero).
//            --web deja <nombre>/ y <nombre>-movil/ con f_0001.webp… [--calidad=80] [--frames-movil=60] [--ancho-movil=720]
// Opciones:  --ancho= --alto= --pasadas= --grano= --acabado=realista|estilizado
import { chromium } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), KIT = resolve(AQUI, '..'), MAT = join(AQUI, 'salida', '_materiales');
const args = process.argv.slice(2), [escena, salida] = args.filter((a) => !a.startsWith('--'));
const dadas = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? '1']; }));
if (!escena || !salida || !existsSync(escena) || !resolve(escena).startsWith(KIT + sep)) { console.error('Uso: node herramientas/render-escena.mjs <escena.js, dentro del kit> <salida.png | carpeta> [--t=0.5 | --prueba | --secuencia=120] [--web=carpeta/nombre] [--acabado=…]'); process.exit(1); }
const total = dadas.prueba ? +(dadas.secuencia || 24) : +(dadas.secuencia || 0);
const op = { acabado: 'realista', ...(dadas.prueba ? { ancho: 360, alto: 450, pasadas: 96 } : total ? { ancho: 1080, alto: 1350, pasadas: 320, grano: .006 } : { ancho: 1440, alto: 1800, pasadas: 600 }), ...dadas };
const ff = (...a) => { const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); };
const num = (i) => String(i + 1).padStart(4, '0');

// ---- materiales que faltan
async function bajar(destino, url) {
  const f = join(MAT, destino); if (existsSync(f)) return f;
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} al bajar ${url}`);
  mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log('bajado', destino); return f;
}
for (const l of readFileSync(join(AQUI, 'render', 'materiales.txt'), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#'))) {
  const [destino, url] = l.split(' '), f = await bajar(destino, url); if (!destino.endsWith('.gltf')) continue;
  const g = JSON.parse(readFileSync(f, 'utf8')); if ([...g.buffers, ...g.images].every((x) => existsSync(join(dirname(f), decodeURIComponent(x.uri))))) continue;
  const j = await (await fetch(`https://api.polyhaven.com/files/${url.split('/').at(-2)}`)).json(); // las texturas y el .bin de un modelo los da la API de Poly Haven
  for (const [r, v] of Object.entries(j.gltf['2k'].gltf.include)) await bajar(join(dirname(destino), r), v.url);
}

// ---- Chrome con la escena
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
  p.on('console', (m) => (['error', 'warning'].includes(m.type()) ? console.error('[chrome]', m.text().slice(0, 1500)) : console.log(m.text()))); p.on('pageerror', (e) => console.error('[chrome]', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/herramientas/render/render.html`);
  await p.evaluate(async ([ruta, op]) => { const crear = (await import(ruta)).default, { preparar } = await import('./motor.js'); window.revelar = await preparar(crear, op); }, ['/' + resolve(escena).slice(KIT.length + 1).split(sep).join('/'), op]);
  const revelar = async (ts) => (await p.evaluate((ts) => window.revelar(ts), ts)).map((d) => Buffer.from(d.split(',')[1], 'base64')), t0 = Date.now(), seg = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;

  if (!total) {
    mkdirSync(dirname(resolve(salida)), { recursive: true }); writeFileSync(salida, (await revelar([+(op.t ?? 0.5)]))[0]); console.log(`${salida} · ${seg()}`);
  } else {
    // Originales en WebP de alta calidad (1/10 de un PNG); de ahí salen el vídeo de repaso y los de la web, sin volver a renderizar
    const originales = join(salida, 'originales'), huella = join(salida, 'huella.txt'), firma = createHash('sha1').update(['render/motor.js', 'render/taller.js'].map((f) => readFileSync(join(AQUI, f))).concat(readFileSync(escena)).join('') + JSON.stringify([op.acabado, op.ancho, op.alto, op.pasadas, op.grano, total])).digest('hex');
    if (!existsSync(huella) || readFileSync(huella, 'utf8') !== firma) rmSync(originales, { recursive: true, force: true });
    mkdirSync(originales, { recursive: true }); writeFileSync(huella, firma);
    const faltan = Array.from({ length: total }, (_, i) => i).filter((i) => !existsSync(join(originales, `f_${num(i)}.webp`))), LOTE = Math.max(1, Math.min(10, Math.floor(16e6 / (op.ancho * op.alto)))); // lo que cabe en memoria de una vez
    for (let a = 0; a < faltan.length; a += LOTE) {
      const lote = faltan.slice(a, a + LOTE), pngs = await revelar(lote.map((i) => i / (total - 1)));
      lote.forEach((i, j) => { const tmp = join(salida, '_tmp.png'); writeFileSync(tmp, pngs[j]); ff('-i', tmp, '-c:v', 'libwebp', '-quality', '95', join(originales, `f_${num(i)}.webp`)); rmSync(tmp); });
      const hechos = a + lote.length; console.log(`${total - faltan.length + hechos}/${total} · ${seg()} · quedan ~${Math.ceil((Date.now() - t0) / hechos * (faltan.length - hechos) / 60000)} min`);
    }
    const lee = ['-framerate', '24', '-i', join(originales, 'f_%04d.webp')];
    ff(...lee, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', join(salida, 'recorrido.mp4')); console.log(join(salida, 'recorrido.mp4'));
    if (op.web) for (const [suf, n, ancho] of [['', total, op.ancho], ['-movil', +(op['frames-movil'] || Math.min(60, total)), +(op['ancho-movil'] || 720)]]) {
      const d = op.web + suf; rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
      for (let i = 0; i < n; i++) ff('-i', join(originales, `f_${num(Math.round(i * (total - 1) / (n - 1)))}.webp`), '-vf', `scale=${ancho}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', String(op.calidad || 80), '-compression_level', '6', join(d, `f_${num(i)}.webp`));
      console.log(`${d}: ${n} fotogramas · ${(readdirSync(d).reduce((s, f) => s + statSync(join(d, f)).size, 0) / 1048576).toFixed(1)} MB`);
    }
  }
} finally { await nav.close(); srv.close(); }

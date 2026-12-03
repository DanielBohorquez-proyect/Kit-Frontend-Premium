#!/usr/bin/env node
// Genera la portada (página 1) de cada PDF de la Biblioteca como WebP, con pdf.js dentro de Playwright
// (no necesita poppler). Uso: node herramientas/portadas-pdf.mjs clientes/<c> [--ancho=480] [--forzar]
// Lee  clientes/<c>/_fuentes/biblioteca.json (publicaciones[].pdf = ruta local, la deja descargar-pdfs.mjs)
// Escribe clientes/<c>/assets/optimizado/portadas/<slug>.webp y el campo "portada" en el JSON.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = resolve(process.argv[2] || '');
const ancho = +(process.argv.find((a) => a.startsWith('--ancho='))?.split('=')[1] || 480);
const forzar = process.argv.includes('--forzar');
const jsonPath = join(dir, '_fuentes', 'biblioteca.json');
const datos = JSON.parse(await readFile(jsonPath, 'utf8'));
const pdfjs = join(dirname(fileURLToPath(import.meta.url)), 'node_modules', 'pdfjs-dist', 'build');
const salida = join(dir, 'assets', 'optimizado', 'portadas');
await mkdir(salida, { recursive: true });
const existe = async (p) => { try { return (await stat(p)).size > 0; } catch { return false; } };
const slug = (pdf) => basename(decodeURIComponent(pdf), '.pdf').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);

const nav = await chromium.launch();
const page = await nav.newPage();
// Origen ficticio http://local/ servido desde disco (los módulos ES no funcionan con file://)
await page.route('http://local/**', async (route) => {
  const ruta = decodeURIComponent(new URL(route.request().url()).pathname);
  if (ruta === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' });
  const archivo = ruta.startsWith('/pdfjs/') ? join(pdfjs, ruta.slice(7)) : join(dir, ruta.slice(1));
  try { route.fulfill({ body: await readFile(archivo), contentType: archivo.endsWith('.mjs') ? 'text/javascript' : 'application/pdf' }); }
  catch { route.fulfill({ status: 404, body: '' }); }
});
await page.goto('http://local/');
await page.evaluate(async () => {
  const m = await import('http://local/pdfjs/pdf.min.mjs');
  m.GlobalWorkerOptions.workerSrc = 'http://local/pdfjs/pdf.worker.min.mjs';
  window.pdfjsLib = m;
});

let hechas = 0, saltadas = 0; const fallos = [];
for (const p of datos.publicaciones) {
  if (!p.pdf) { delete p.portada; continue; }
  const nombre = slug(p.pdf) + '.webp';
  const destino = join(salida, nombre);
  if (!forzar && (await existe(destino))) { p.portada = `assets/optimizado/portadas/${nombre}`; saltadas++; continue; }
  try {
    const b64 = await page.evaluate(async ({ url, ancho }) => {
      const doc = await window.pdfjsLib.getDocument({ url, disableAutoFetch: true, disableStream: false }).promise;
      const pag = await doc.getPage(1);
      const v1 = pag.getViewport({ scale: 1 });
      const vp = pag.getViewport({ scale: ancho / v1.width });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await pag.render({ canvasContext: ctx, viewport: vp }).promise;
      await doc.destroy();
      return c.toDataURL('image/webp', 0.8).split(',')[1];
    }, { url: 'http://local/' + p.pdf, ancho });
    await writeFile(destino, Buffer.from(b64, 'base64'));
    p.portada = `assets/optimizado/portadas/${nombre}`; hechas++;
    process.stdout.write('.');
  } catch (e) { fallos.push(`${p.t}: ${e.message.split('\n')[0]}`); delete p.portada; }
}
await nav.close();
await writeFile(jsonPath, JSON.stringify(datos, null, 2) + '\n');
console.log(`\n✓ Portadas: ${hechas} nuevas · ${saltadas} ya existían · ${fallos.length} fallos`);
fallos.forEach((f) => console.log('  ✗', f));

#!/usr/bin/env node
// Servidor local para revisar una web como se verá publicada (fuentes locales y transiciones entre páginas
// no funcionan abriendo el archivo con file://). Solo escucha en 127.0.0.1.
// Uso: node herramientas/servir.mjs clientes/<c> [--puerto=4173]   → http://localhost:4173/ (o /<pagina>.html)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';

const raiz = resolve(process.argv[2] || '.');
const puerto = +(process.argv.find((a) => a.startsWith('--puerto='))?.split('=')[1] || 4173);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain' };

createServer(async (req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (ruta.endsWith('/')) ruta += (await stat(join(raiz, ruta, 'index.html')).catch(() => null)) ? 'index.html' : 'landing.html';
  const archivo = resolve(join(raiz, ruta));
  if (!archivo.startsWith(raiz + sep)) { res.writeHead(403).end(); return; }
  try {
    const st = await stat(archivo); if (!st.isFile()) throw 0;
    const tipo = TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream';
    // Peticiones parciales (Range): Safari/iPhone las exige para reproducir vídeo, igual que hace Apache
    const rango = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (rango) {
      const ini = rango[1] ? +rango[1] : st.size - +rango[2]; const fin = rango[1] && rango[2] ? Math.min(+rango[2], st.size - 1) : st.size - 1;
      const datos = (await readFile(archivo)).subarray(ini, fin + 1);
      res.writeHead(206, { 'content-type': tipo, 'accept-ranges': 'bytes', 'content-range': `bytes ${ini}-${fin}/${st.size}`, 'content-length': datos.length });
      res.end(datos); return;
    }
    res.writeHead(200, { 'content-type': tipo, 'accept-ranges': 'bytes', 'content-length': st.size });
    res.end(await readFile(archivo));
  } catch {
    const p404 = join(raiz, '404.html');
    try { res.writeHead(404, { 'content-type': TIPOS['.html'] }); res.end(await readFile(p404)); } catch { res.end('404'); }
  }
}).listen(puerto, '127.0.0.1', () => console.log(`Sirviendo ${raiz}\n→ http://localhost:${puerto}/  (index.html o, si no hay, landing.html · Ctrl+C para parar)`));

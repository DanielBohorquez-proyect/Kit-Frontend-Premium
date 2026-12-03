#!/usr/bin/env node
// Copia a la web nueva los PDF públicos de un WordPress que se va a sustituir,
// en la MISMA ruta (/wp-content/uploads/...), para que los enlaces antiguos sigan vivos.
// Uso: node herramientas/descargar-pdfs.mjs clientes/<c> [--forzar]
// Lee  clientes/<c>/_fuentes/biblioteca.json  (publicaciones[].u = PDF o entrada del blog; sueltos[] = PDF extra)
// Escribe pdf/estado/kb en el JSON y un informe en _fuentes/docs/informe-pdfs.md.
// Solo hace descargas GET públicas; no envía ningún dato.
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const dir = resolve(process.argv[2] || '');
const forzar = process.argv.includes('--forzar');
const jsonPath = join(dir, '_fuentes', 'biblioteca.json');
const datos = JSON.parse(await readFile(jsonPath, 'utf8'));
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; migracion-web/1.0)' };

const esPdf = (u) => /\/wp-content\/uploads\/.+\.pdf(\?|$)/i.test(u);
const limpia = (u) => u.split('?')[0].split('#')[0];
const rutaLocal = (u) => new URL(limpia(u)).pathname.replace(/^\//, ''); // codificada, tal cual la URL
const existe = async (p) => { try { return (await stat(p)).size > 0; } catch { return false; } };

async function pdfDeEntrada(url) {
  const r = await fetch(url, { headers: UA, redirect: 'follow' });
  if (!r.ok) return { error: `HTTP ${r.status}` };
  const html = await r.text();
  const hrefs = [...html.matchAll(/href="([^"]+\.pdf[^"]*)"/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
  const buenos = hrefs.filter((h) => esPdf(h) && !/Informacion-legal/i.test(h));
  return buenos.length ? { pdf: limpia(buenos[0]) } : { error: 'sin PDF en la entrada' };
}

async function descargar(url) {
  const local = join(dir, decodeURIComponent(rutaLocal(url)));
  if (!forzar && (await existe(local))) return { ok: true, kb: Math.round((await stat(local)).size / 1024), cache: true };
  const r = await fetch(limpia(url), { headers: UA, redirect: 'follow' });
  if (!r.ok) return { ok: false, error: `HTTP ${r.status}` };
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length === 0 || buf.subarray(0, 4).toString() !== '%PDF') return { ok: false, error: `no es PDF (${r.headers.get('content-type')})` };
  await mkdir(dirname(local), { recursive: true });
  await writeFile(local, buf);
  return { ok: true, kb: Math.round(buf.length / 1024) };
}

async function enLotes(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

const fallos = [];
await enLotes(datos.publicaciones, 4, async (p) => {
  delete p.error;
  if (p.externo) { p.estado = 'externo'; return; }
  let pdf = esPdf(p.u) ? limpia(p.u) : null;
  if (!pdf) {
    const r = await pdfDeEntrada(p.u).catch((e) => ({ error: e.message }));
    if (r.error) { p.estado = 'sin-pdf'; p.error = r.error; delete p.pdf; return; }
    pdf = r.pdf;
  }
  const d = await descargar(pdf).catch((e) => ({ ok: false, error: e.message }));
  if (!d.ok) { p.estado = 'fallido'; p.error = d.error; fallos.push([p.t, pdf, d.error]); return; }
  p.pdf = rutaLocal(pdf); p.kb = d.kb; p.estado = 'ok';
});
const sueltos = await enLotes(datos.sueltos || [], 3, async (u) => ({ u, ...(await descargar(u).catch((e) => ({ ok: false, error: e.message }))) }));
sueltos.filter((s) => !s.ok).forEach((s) => fallos.push(['(suelto)', s.u, s.error]));

await writeFile(jsonPath, JSON.stringify(datos, null, 2) + '\n');

const pubs = datos.publicaciones;
const n = (e) => pubs.filter((p) => p.estado === e).length;
const kb = pubs.reduce((a, p) => a + (p.kb || 0), 0) + sueltos.reduce((a, s) => a + (s.kb || 0), 0);
const md = [
  '# Informe de PDFs de la biblioteca', '',
  `Generado: ${new Date().toISOString().slice(0, 10)} · ${pubs.length} publicaciones · OK ${n('ok')} · sin PDF ${n('sin-pdf')} · externas ${n('externo')} · fallidas ${n('fallido')} · ${Math.round(kb / 1024)} MB copiados`, '',
  '## Sin PDF (entradas de blog: el cliente decide si las convierte a PDF)', '',
  ...pubs.filter((p) => p.estado === 'sin-pdf').map((p) => `- ${p.f} · ${p.t} — ${p.u} (${p.error})`), '',
  '## Externas', '', ...pubs.filter((p) => p.estado === 'externo').map((p) => `- ${p.t} — ${p.u}`), '',
  '## Fallidas (revisar a mano)', '', ...(fallos.length ? fallos.map(([t, u, e]) => `- ${t} — ${u} (${e})`) : ['- Ninguna']), '',
  '## Documentos sueltos', '', ...sueltos.map((s) => `- ${s.ok ? 'OK' : 'FALLO'} ${s.kb || 0} KB — ${limpia(s.u)}`), '',
];
await writeFile(join(dir, '_fuentes', 'docs', 'informe-pdfs.md'), md.join('\n'));
console.log(md[2]);
if (fallos.length) { console.log('Fallos:'); fallos.forEach((f) => console.log(' -', f.join(' | '))); }

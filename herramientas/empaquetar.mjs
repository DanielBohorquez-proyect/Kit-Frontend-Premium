#!/usr/bin/env node
// Empaqueta una landing para subir por FTP: copia SOLO los archivos que usa.
// Uso: node herramientas/empaquetar.mjs clientes/<cliente>/<pagina>.html [--index]
//   --index  publica la página como index.html (y reescribe los enlaces a ella)
//   --vista-previa=<carpeta>  copia para enseñar al cliente (Netlify Drop): implica --index, añade noindex
//            a todas las páginas y robots.txt que bloquea buscadores; sin sitemap ni .htaccess. Deja al lado
//            lista-apple.txt: 2 minutos de prueba en un iPhone o iPad de verdad, para pegar en WhatsApp.
//   --enlace=https://…  el de la vista previa, para esa lista (la siguiente vez lo recuerda)
// Salida: dist/<cliente>/  → sube el CONTENIDO de esa carpeta a public_html (o subcarpeta).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, basename, join, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const entrada = args.find((a) => !a.startsWith('--'));
if (!entrada || !existsSync(entrada)) { console.error('Uso: node herramientas/empaquetar.mjs clientes/<cliente>/<pagina>.html [--index]'); process.exit(1); }
const vistaPrevia = args.find((a) => a.startsWith('--vista-previa='))?.split('=')[1];
const comoIndex = args.includes('--index') || !!vistaPrevia;
const pagina = resolve(entrada);
const dirSitio = dirname(pagina);
const destino = vistaPrevia ? resolve(vistaPrevia) : join(RAIZ, 'dist', basename(dirSitio));
// La carpeta de destino se BORRA entera: solo se admite dentro de <cliente>/PARA-NETLIFY/ (nunca assets/ ni otro cliente)
if (vistaPrevia && !/^PARA-NETLIFY[\\/]./.test(relative(dirSitio, destino))) { console.error('--vista-previa debe ser una carpeta dentro de clientes/<c>/PARA-NETLIFY/ (p. ej. PARA-NETLIFY/web)'); process.exit(1); }
rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });

const nombreFinal = (f) => (comoIndex && f === pagina ? 'index.html' : relative(dirSitio, f));
const pendientes = [pagina];
// La página 404 propia no la enlaza nadie: se añade a mano si existe
if (existsSync(join(dirSitio, '404.html'))) pendientes.push(join(dirSitio, '404.html'));
const copiados = new Set(), mapa = {}; // mapa: el importmap de las páginas (módulos «three», «three/addons/»…)
let totalKB = 0;

function refs(html) {
  const out = new Set();
  for (const m of html.matchAll(/\b(?:src|href|poster|data-src|data-frames|data-gracias|data-poster-movil|data-poster-vertical)\s*=\s*["']([^"'#?]+)/gi)) out.add(m[1]);
  for (const m of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) m[1].split(',').forEach((p) => out.add(p.trim().split(/\s+/)[0]));
  for (const m of html.matchAll(/url\(\s*["']?([^"')#]+)["']?\s*\)/gi)) out.add(m[1]);
  // rutas que solo usa el JS: data-*="assets/…" (archivo, carpeta o patrón de fotogramas con {n})
  for (const m of html.matchAll(/\bdata-[\w-]+\s*=\s*["'](assets\/[^"'#?]*)/gi)) out.add(m[1]);
  return [...out].filter((r) => r && !/^(https?:|data:|mailto:|tel:|javascript:|\/\/|%23|\$\{)/i.test(r));
}
// lo que carga el JS por su cuenta: una carpeta se copia entera; «f_{n}.webp», todos los fotogramas de su carpeta
function anade(abs, r, en) {
  if (/\{\w+\}/.test(basename(abs))) {
    const dir = dirname(abs), patron = new RegExp('^' + basename(abs).replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{\w+\\?\}/g, '\\d+') + '$');
    const fotos = existsSync(dir) ? readdirSync(dir).filter((n) => patron.test(n)) : [];
    if (!fotos.length) console.warn(`✗ Referencia rota: ${r} (en ${en})`);
    for (const n of fotos) pendientes.push(join(dir, n));
  } else if (!existsSync(abs)) console.warn(`✗ Referencia rota: ${r} (en ${en})`);
  else if (statSync(abs).isDirectory()) for (const n of readdirSync(abs, { recursive: true })) { const p = join(abs, n); if (statSync(p).isFile()) pendientes.push(p); }
  else pendientes.push(abs);
}

while (pendientes.length) {
  const f = pendientes.pop();
  if (copiados.has(f)) continue;
  copiados.add(f);
  const dst = join(destino, nombreFinal(f));
  mkdirSync(dirname(dst), { recursive: true });
  if (extname(f) === '.html') {
    let html = readFileSync(f, 'utf8');
    const im = html.match(/<script type="importmap">([\s\S]*?)<\/script>/i);
    if (im) { const imp = JSON.parse(im[1]).imports || {}; Object.assign(mapa, imp); for (const v of Object.values(imp)) if (!v.endsWith('/')) anade(resolve(dirname(f), v), v, basename(f)); }
    for (const r of refs(html)) {
      let ruta; try { ruta = decodeURIComponent(r); } catch { ruta = r; }
      const abs = resolve(dirname(f), ruta);
      if (!abs.startsWith(dirSitio + sep)) { console.warn(`! Fuera de la carpeta del cliente, no se copia: ${r}`); continue; }
      if (vistaPrevia && relative(dirSitio, abs).startsWith('wp-content')) continue; // PDF: los sirve _redirects
      anade(abs, r, basename(f));
    }
    // Nombre completo de la página, no dentro de otro (p. ej. «a.html» en «plantilla.html»)
    if (comoIndex && f !== pagina) html = html.replace(new RegExp(`(?<![\\w.-])${basename(pagina).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g'), 'index.html');
    if (comoIndex && f === pagina) html = html.replaceAll(`href="${basename(pagina)}`, 'href="index.html');
    if (vistaPrevia && !/name="robots"/.test(html)) html = html.replace(/<head>/i, '<head>\n<meta name="robots" content="noindex,nofollow">');
    // Sin WordPress detrás: modo pruebas (se recorre todo, no se envía ni guarda nada, Calendly simulado, sin Analytics)
    if (vistaPrevia) html = html.replace(/<head>/i, '<head><script>window.APP_PRUEBAS=true</script>');
    writeFileSync(dst, html);
  } else {
    // CSS: sigue sus url() (fuentes locales, imágenes de fondo)
    if (extname(f) === '.css') for (const r of refs(readFileSync(f, 'utf8'))) { const abs = resolve(dirname(f), r); if (abs.startsWith(dirSitio + sep) && existsSync(abs)) pendientes.push(abs); }
    // JS: páginas que solo se abren desde el código (p. ej. el diagnóstico): ruta('x.html')
    if (extname(f) === '.js') for (const m of readFileSync(f, 'utf8').matchAll(/\bruta\('([\w-]+\.html)'\)/g)) { const abs = join(dirSitio, m[1]); if (existsSync(abs)) pendientes.push(abs); else console.warn(`✗ Referencia rota: ${m[1]} (en ${basename(f)})`); }
    // JS: rutas escritas en el código ('assets/…'), relativas a la página
    if (extname(f) === '.js') for (const m of readFileSync(f, 'utf8').matchAll(/['"`](assets\/[\w./-]+\.\w+)['"`]/g)) { const abs = join(dirSitio, m[1]); if (abs !== f && existsSync(abs)) anade(abs, m[1], basename(f)); } // sin aviso: también hay ejemplos en comentarios
    // módulos: import … from './x.js' (relativo al archivo) o 'three/…' (por el importmap de la página)
    if (/\.m?js$/.test(f)) for (const m of readFileSync(f, 'utf8').matchAll(/(?:\bfrom|^\s*import|\bimport\s*\()\s*['"]([^'"]+\.m?js|[^'"./][^'"]*)['"]/gm)) {
      const e = m[1], pref = Object.keys(mapa).filter((k) => k === e || (k.endsWith('/') && e.startsWith(k))).sort((a, b) => b.length - a.length)[0];
      const abs = /^\.{1,2}\//.test(e) ? resolve(dirname(f), e) : pref ? resolve(dirSitio, mapa[pref] + e.slice(pref.length)) : null;
      if (!abs) continue; // otra cosa (una URL): ya la avisa validar-html
      if (existsSync(abs)) pendientes.push(abs); else console.warn(`✗ Referencia rota: ${e} (import en ${basename(f)})`);
    }
    copyFileSync(f, dst);
  }
  totalKB += Math.round(readFileSync(dst).length / 1024);
}

// SEO de migración: sitemap.xml, robots.txt y .htaccess (redirecciones 301 + .html)
const htmlFinal = readFileSync(join(destino, nombreFinal(pagina)), 'utf8');
const base = (htmlFinal.match(/<link rel="canonical" href="(https?:\/\/[^/]+\/)/) || [])[1];
// Web que sustituye a un WordPress: se publican TODOS los archivos copiados de wp-content/ (misma ruta → enlaces antiguos vivos)
// En la vista previa los PDF NO se copian (≈200 MB): Netlify los redirige a la web actual, que los sirve en la misma ruta
if (!vistaPrevia && existsSync(join(dirSitio, 'wp-content'))) { cpSync(join(dirSitio, 'wp-content'), join(destino, 'wp-content'), { recursive: true }); console.log('✓ wp-content/ copiado completo (PDF de la web anterior)'); }

if (vistaPrevia) {
  writeFileSync(join(destino, 'robots.txt'), 'User-agent: facebookexternalhit\nAllow: /\n\nUser-agent: *\nDisallow: /\n'); // el primero, para que Instagram, Facebook y WhatsApp enseñen la tarjeta al compartir el enlace
  // Netlify pregunta por cada archivo en cada visita: las carpetas de assets/ que solo tienen imágenes, vídeo o fuentes se guardan una hora (y siete días mientras se renuevan). El código, siempre al día
  const rutas = [...copiados].map((f) => nombreFinal(f).split(sep)).filter((r) => r[0] === 'assets' && r.length > 2), medio = (r) => /\.(webp|avif|jpe?g|png|svg|woff2?|mp4|webm|mp3)$/i.test(r.at(-1));
  const carpetas = [...new Set(rutas.map((r) => r[1]))].filter((c) => rutas.every((r) => r[1] !== c || medio(r)));
  writeFileSync(join(destino, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n' + carpetas.map((c) => `/assets/${c}/*\n  Cache-Control: public, max-age=3600, stale-while-revalidate=604800\n`).join(''));
  if (base && existsSync(join(dirSitio, 'wp-content'))) { writeFileSync(join(destino, '_redirects'), `/wp-content/*  ${base}wp-content/:splat  302\n`); console.log(`✓ _redirects: los PDF se abren desde ${base}wp-content/`); }
  console.log('✓ Vista previa: noindex en todas las páginas, robots.txt bloqueado y _headers (Netlify)');
  // Lo que solo falla en un aparato de verdad, para quien no es técnico. En la carpeta de al lado: no se publica
  const fLista = join(dirname(destino), 'lista-apple.txt'), previa = existsSync(fLista) ? readFileSync(fLista, 'utf8').match(/https:\/\/\S+/)?.[0] : '';
  const enlace = (args.find((a) => a.startsWith('--enlace='))?.slice(9) || previa || '[PEGA AQUÍ EL ENLACE]').replace(/\/$/, ''), hayVideo = /<video\b/.test(htmlFinal);
  const pasos = ['En Ajustes › Batería, activar el modo de bajo consumo.', `Abrir el enlace. La portada se ve bien${hayVideo ? ', sin un botón ▶ en medio' : ''}.`, hayVideo && 'Tocar la pantalla: el vídeo arranca.', 'Bajar despacio hasta el final: nada se corta ni da saltos.',
    'A media página, girar a horizontal y volver a vertical: sigue en el mismo sitio.', 'En vertical, recargar la página: se ve igual.', 'Mandarse el enlace por Instagram y abrirlo desde el mensaje: se ve igual.', 'Quitar el modo de bajo consumo.'].filter(Boolean);
  writeFileSync(fLista, `*Prueba de 2 minutos en iPhone o iPad*\n${enlace}\n\n${pasos.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n*¿Algo falla?* Parar ahí y mandar una captura con el número del paso${/diagnostico\.js/.test(htmlFinal) ? `, y otra de esta dirección:\n${enlace}/#diagnostico` : '.'}\n`);
  console.log(`✓ Lista para probar en un iPhone o iPad de verdad: ${fLista}${enlace[0] === '[' ? ' (falta el enlace: --enlace=https://…)' : ''}`);
} else if (base) {
  const paginas = [...copiados].filter((f) => extname(f) === '.html').map((f) => nombreFinal(f))
    .filter((n) => !/noindex/.test(readFileSync(join(destino, n), 'utf8')));
  writeFileSync(join(destino, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.map((n) => `  <url><loc>${base}${n === 'index.html' ? '' : n}</loc></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(destino, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`);
  const fRed = join(dirSitio, '_fuentes', 'redirecciones.txt');
  const reglas = existsSync(fRed) ? readFileSync(fRed, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/)) : [];
  writeFileSync(join(destino, '.htaccess'), `# Generado por herramientas/empaquetar.mjs\nOptions -Indexes\nDirectoryIndex index.html\nErrorDocument 404 /${existsSync(join(dirSitio, "404.html")) ? "404.html" : "index.html"}\n\n# Redirecciones 301 desde la web anterior (WordPress)\n${reglas.map(([de, a]) => `${de.startsWith("^") ? "RedirectMatch 301" : "Redirect 301"} ${de} /${comoIndex && a === basename(pagina) ? '' : a}`).join('\n')}\n\n# Caché de recursos estáticos\n<IfModule mod_expires.c>\n  ExpiresActive On\n  ExpiresByType video/mp4 "access plus 1 month"\n  ExpiresByType video/webm "access plus 1 month"\n  ExpiresByType image/webp "access plus 1 month"\n  ExpiresByType image/jpeg "access plus 1 month"\n  ExpiresByType text/css "access plus 1 week"\n  ExpiresByType application/javascript "access plus 1 week"\n</IfModule>\n`);
  console.log(`✓ sitemap.xml (${paginas.length} URLs), robots.txt y .htaccess (${reglas.length} redirecciones 301)`);
}
console.log(`✓ ${copiados.size} archivos · ${(totalKB / 1024).toFixed(1)} MB → ${destino}`);
console.log('  Sube el CONTENIDO de esa carpeta por FTP (p. ej. a public_html/ o public_html/landing/).');

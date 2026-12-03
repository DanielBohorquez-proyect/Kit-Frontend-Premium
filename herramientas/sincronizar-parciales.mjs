#!/usr/bin/env node
// Sincroniza bloques compartidos (header, menú, footer…) en todas las páginas de un cliente.
// Fuente: clientes/<c>/_parciales/<nombre>.html
// Destino: cada página HTML con los marcadores  <!-- parcial:nombre -->  …  <!-- /parcial:nombre -->
// Marca aria-current="page" en los enlaces que apuntan a la página actual.
// Uso: node herramientas/sincronizar-parciales.mjs clientes/<c>
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const dir = process.argv[2];
if (!dir || !existsSync(join(dir, '_parciales'))) { console.error('Uso: node herramientas/sincronizar-parciales.mjs clientes/<c>  (requiere _parciales/)'); process.exit(1); }
const parciales = Object.fromEntries(readdirSync(join(dir, '_parciales')).filter((f) => f.endsWith('.html'))
  .map((f) => [basename(f, '.html'), readFileSync(join(dir, '_parciales', f), 'utf8').trim()]));
const EXCLUIR = new Set(['client-original.html', 'landing.html', 'gracias.html']);

let total = 0;
for (const pagina of readdirSync(dir).filter((f) => f.endsWith('.html') && !EXCLUIR.has(f))) {
  const ruta = join(dir, pagina);
  let html = readFileSync(ruta, 'utf8');
  let cambios = 0;
  for (const [nombre, contenido] of Object.entries(parciales)) {
    const re = new RegExp(`(<!-- parcial:${nombre} -->)[\\s\\S]*?(<!-- /parcial:${nombre} -->)`, 'g');
    if (!re.test(html)) continue;
    // aria-current: enlace a la propia página, o enlace de sección con data-activo-en="prefijo" (p. ej. Servicios en servicio-*.html)
    const marcado = contenido.replace(/<a ([^>]*?)href="([^"#]+)(#[^"]*)?"([^>]*)>/g, (m, attrs, href, hash, resto) => {
      const prefijo = /data-activo-en="([^"]+)"/.exec(attrs + resto)?.[1];
      const activo = !hash && (href === pagina || (prefijo && pagina.startsWith(prefijo)));
      return activo && !/aria-current/.test(attrs + resto) ? `<a ${attrs}aria-current="${href === pagina ? 'page' : 'true'}" href="${href}"${resto}>` : m;
    });
    html = html.replace(re, (_, ini, fin) => `${ini}\n${marcado}\n${fin}`); // función: un «$» del parcial (precios, «$&») no se interpreta
    cambios++;
  }
  if (cambios) { writeFileSync(ruta, html); total++; console.log(`✓ ${pagina}: ${cambios} parcial(es)`); }
}
console.log(`\n${total} página(s) sincronizadas.`);

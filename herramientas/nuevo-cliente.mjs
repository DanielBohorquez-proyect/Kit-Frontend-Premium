#!/usr/bin/env node
// Crea la carpeta de un cliente nuevo con la estructura del kit.
// Uso: node herramientas/nuevo-cliente.mjs NOMBRE [--multipagina]
import { mkdirSync, writeFileSync, existsSync, copyFileSync, cpSync, readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const nombre = (process.argv[2] || '').trim().toUpperCase().replace(/[^A-Z0-9-]+/g, '-');
if (!nombre) { console.error('Uso: node herramientas/nuevo-cliente.mjs NOMBRE'); process.exit(1); }
const dir = join(RAIZ, 'clientes', `landing-${nombre}`);
if (existsSync(dir)) { console.error(`Ya existe: ${dir}`); process.exit(1); }
for (const d of ['assets', 'assets/fotos']) mkdirSync(join(dir, d), { recursive: true });
writeFileSync(join(dir, 'brief.md'), `# Brief — ${nombre}\n\n> Lo rellena la skill landing-brief. No inventar datos.\n\n## Negocio\n## Objetivo y tráfico\n## Cliente ideal (dolor, deseo, objeciones)\n## Oferta y diferenciación\n## Prueba social (solo real)\n## Marca (colores, tipografías, tono, tú/usted)\n## Referencia y parecido (URL, ficha, inspiración / estilo fiel / réplica adaptada, qué gusta y qué no; «no hay» si no la hay)\n## Acabado de cada escena (realista / 3D estilizado / ilustrado, y la vía: foto real, render propio, IA, tiempo real o SVG)\n## Dirección de arte elegida\n## Muestra elegida (la fija que se anima)\n## Medios disponibles y plan de vídeo\n## Conversión (CTA, campos del formulario, qué ve el usuario tras enviar, WhatsApp, píxeles; el destino de los leads lo define el backend en API_CONTRACT.md)\n## SEO y localización\n## Decisiones y cambios\n`);
writeFileSync(join(dir, 'ESTADO-CLIENTE.md'), `# ${nombre} · estado del cliente\n\n_Última actualización: ${new Date().toISOString().slice(0, 10)}_\n\n**Para Claude:** léelo al empezar cualquier chat sobre este cliente, junto con \`brief.md\`. Actualízalo al terminar cada bloque de trabajo, reemplazando lo obsoleto. Tope: 12.000 caracteres; las rondas anteriores, al final de \`archivo/historial-estado.md\`.\n\n## 1. Dónde estamos\n- Cliente creado. Siguiente paso: skill \`landing-brief\`.\n\n## 2. Plan acordado con el usuario\n\n## 3. Cómo hacer cambios sin errores\n- Qué se edita, qué se genera y con qué comando, y qué pruebas pasar después de cada tipo de cambio.\n\n## 4. Decisiones vigentes (no cambiarlas sin preguntar)\n\n## 5. Pendientes\n\n## 6. Última ronda\n`);
copyFileSync(join(RAIZ, 'plantilla', 'HANDOFF.md'), join(dir, 'HANDOFF.md')); // relevo con Backend y n8n (API_CONTRACT.md lo crea el backend)
cpSync(join(RAIZ, 'plantilla', 'assets', 'kit'), join(dir, 'assets', 'kit'), { recursive: true }); // componentes de movimiento probados
console.log(`✓ Creado ${dir} (brief.md, ESTADO-CLIENTE.md, HANDOFF.md, assets/kit/)\n  Pon dentro: client-original.html (opcional), assets/logo.*, fotos y vídeos.`);

// --multipagina: web completa con páginas interiores generadas (motor genérico) y CSS/JS compartidos
if (process.argv.includes('--multipagina')) {
  const G = join(RAIZ, 'plantilla', 'generador');
  const base = readFileSync(join(RAIZ, 'plantilla', 'base.html'), 'utf8');
  const css = base.match(/<style>([\s\S]*?)<\/style>/)[1];
  const nucleo = base.match(/<script>(\s*\/\* =+\s*NÚCLEO JS DEL KIT[\s\S]*?)<\/script>/)[1];
  for (const d of ['_fuentes', 'assets/web']) mkdirSync(join(dir, d), { recursive: true });
  // CSS y JS de la web = los de plantilla/base.html (una sola fuente) + las secciones de las interiores
  writeFileSync(join(dir, 'assets', 'web', 'sitio.css'), `/* Generado desde plantilla/base.html + plantilla/generador/secciones.css. A partir de aquí se edita a mano. */\n${css.trim()}\n\n${readFileSync(join(G, 'secciones.css'), 'utf8')}`);
  writeFileSync(join(dir, 'assets', 'web', 'sitio.js'), `/* Núcleo JS del kit (desde plantilla/base.html): header, menú, vídeo, formularios → endpoint interno, legales. */\n${nucleo.trim()}\n`);
  // Portada: base.html con el CSS/JS compartidos y los marcadores de parciales (se rellenan con sincronizar-parciales)
  writeFileSync(join(dir, 'index.html'), base
    .replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="assets/web/sitio.css">')
    .replace(/<script>\s*\/\* =+\s*NÚCLEO JS DEL KIT[\s\S]*?<\/script>/, '<script src="assets/web/sitio.js"></script>')
    .replace(/<!-- COMPONENTE: header[^>]*-->\s*<!-- COMPONENTE: menú overlay -->/, '<!-- parcial:header -->\n<!-- /parcial:header -->\n\n<!-- parcial:menu -->\n<!-- /parcial:menu -->')
    .replace('<!-- COMPONENTE: footer-legal -->', '<!-- parcial:footer -->\n<!-- /parcial:footer -->'));
  copyFileSync(join(G, 'motor-paginas.mjs'), join(dir, '_fuentes', 'motor-paginas.mjs'));
  copyFileSync(join(G, 'escena.mjs'), join(dir, '_fuentes', 'escena.mjs')); // piezas para dibujar escenas de portada (opcional)
  writeFileSync(join(dir, '_fuentes', 'generar-paginas.mjs'), readFileSync(join(G, 'generar-paginas.mjs'), 'utf8')
    .replaceAll('{{NOMBRE}}', nombre).replaceAll('{{CARPETA}}', `landing-${nombre}`));
  console.log(`✓ Multipágina: index.html (portada), assets/web/sitio.{css,js}, _fuentes/generar-paginas.mjs + motor-paginas.mjs
  Siguiente: edita _fuentes/generar-paginas.mjs con datos reales y ejecuta
  node clientes/landing-${nombre}/_fuentes/generar-paginas.mjs && node herramientas/sincronizar-parciales.mjs clientes/landing-${nombre}`);
}

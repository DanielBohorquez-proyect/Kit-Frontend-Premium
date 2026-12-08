#!/usr/bin/env node
// CIERRE de un cliente: SOLO cuando el usuario confirma que la web está APROBADA AL 100 % por el cliente.
// Crea (una sola vez) el repositorio de producción en «Clientes APPS\<cliente>\» con /frontend y /backend separados.
// Uso:
//   node herramientas/exportar-proyecto.mjs clientes/<c> --seco      → muestra qué iría a cada sitio, no escribe nada
//   node herramientas/exportar-proyecto.mjs clientes/<c>             → copia y crea el repo (rama main + feat/frontend-inicial)
//   node herramientas/exportar-proyecto.mjs clientes/<c> --mover     → además borra la carpeta del kit si TODO se copió bien y deja MOVIDO.md
//   [--destino=<carpeta base>]  (por defecto, la de guardia-frontend.mjs: «Clientes APPS», junto a la carpeta del kit)
// Después, el frontend SOLO escribe en /frontend y HANDOFF.md (lo impone el hook guardia-frontend.mjs).
import { existsSync, readdirSync, statSync, mkdirSync, copyFileSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { resolve, join, relative, basename, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BASE_CLIENTES } from './hooks/guardia-frontend.mjs';

const args = process.argv.slice(2);
const origen = resolve(args.find((a) => !a.startsWith('--')) || '');
const seco = args.includes('--seco'); const mover = args.includes('--mover');
const base = (args.find((a) => a.startsWith('--destino=')) || '').slice(10) || BASE_CLIENTES;
if (!existsSync(join(origen, 'brief.md'))) { console.error('Uso: node herramientas/exportar-proyecto.mjs clientes/<cliente> [--seco|--mover] [--destino=<base>]  (la carpeta debe tener brief.md)'); process.exit(1); }
const nombre = basename(origen);
const destino = join(base, nombre);
if (existsSync(destino) && readdirSync(destino).length) { console.error(`✗ ${destino} ya existe y no está vacía. La exportación se hace UNA sola vez; a partir de ahí se trabaja en su /frontend.`); process.exit(1); }

// Qué es de backend (pasa a /backend), qué va a la raíz y qué no se copia (se regenera o es de la vista previa)
// .env (claves reales) va a /backend: --mover borra el origen, así que no puede quedarse sin copia (el .gitignore lo deja fuera de git)
// El plugin generado (wp-export) y el paquete de n8n (PARA-N8N*, carpeta y .zip) también van a /backend: --mover borra el origen
const BACKEND = [/^_wp(\/|$)/, /^_fuentes\/n8n(\/|$)/, /^_fuentes\/generar-emails\.mjs$/, /^emails-html(\/|$)/, /^assets\/email(\/|$)/, /^\.env(\..+)?$/, /^wp-export(\/|$)/, /^PARA-N8N[^/]*(\/|$)/];
const RAIZ = new Set(['HANDOFF.md', 'API_CONTRACT.md']);
const NO_COPIAR = [/^PARA-NETLIFY(\/|$)/, /(^|\/)(Thumbs\.db|desktop\.ini|\.DS_Store)$/];
const archivos = [];
const recorrer = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? recorrer(p) : archivos.push(relative(origen, p).replace(/\\/g, '/')); } };
recorrer(origen);
const plan = { frontend: [], backend: [], raiz: [], omitidos: [] };
for (const r of archivos) {
  if (NO_COPIAR.some((re) => re.test(r))) plan.omitidos.push(r);
  else if (RAIZ.has(r)) plan.raiz.push(r);
  else if (BACKEND.some((re) => re.test(r))) plan.backend.push(r);
  else plan.frontend.push(r);
}
const resumen = (k, l) => { const tops = [...new Set(l.map((r) => r.split('/')[0]))]; console.log(`  ${k}: ${l.length} archivos → ${tops.slice(0, 12).join(', ')}${tops.length > 12 ? '…' : ''}`); };
console.log(`Exportar ${nombre}\n  de: ${origen}\n  a:  ${destino}`);
Object.entries(plan).forEach(([k, l]) => resumen(k, l));
if (!plan.raiz.includes('HANDOFF.md')) console.log('  ! Falta HANDOFF.md: se creará desde plantilla/HANDOFF.md');
if (!plan.raiz.includes('API_CONTRACT.md')) console.log('  ! Falta API_CONTRACT.md: lo define el Agente de Backend (hasta entonces, los formularios no envían: modo pruebas en local, error si se publica)');
if (seco) { console.log('\n(--seco) No se ha escrito nada.'); process.exit(0); }

const copiar = (r, sub) => { const d = join(destino, sub, r); mkdirSync(dirname(d), { recursive: true }); copyFileSync(join(origen, r), d); };
plan.frontend.forEach((r) => copiar(r, 'frontend'));
plan.backend.forEach((r) => copiar(r, 'backend'));
plan.raiz.forEach((r) => copiar(r, ''));
const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!plan.raiz.includes('HANDOFF.md')) copyFileSync(join(KIT, 'plantilla', 'HANDOFF.md'), join(destino, 'HANDOFF.md'));
mkdirSync(join(destino, 'backend'), { recursive: true });
if (!plan.backend.length) writeFileSync(join(destino, 'backend', 'LEEME.md'), '# Backend\n\nCarpeta del Agente de Backend Core y Seguridad. El frontend no escribe aquí.\n');

writeFileSync(join(destino, '.gitignore'), `# Secretos
.env
.env.*
!.env.example
# Dependencias y salidas
node_modules/
.venv/
dist/
salida/
# Originales pesados (en la web solo van los optimizados)
frontend/assets/originales/*.mp4
frontend/assets/originales/*.mov
frontend/assets/originales/*.gif
# PDF copiados de la web antigua (viven en el WordPress)
frontend/wp-content/
# Generados (los regenera el backend o la CI)
*.zip
backend/wp-export/
# Sistema
Thumbs.db
desktop.ini
.DS_Store
`);
writeFileSync(join(destino, 'README.md'), `# ${nombre}

Repositorio de producción. **La rama \`main\` despliega automáticamente en WordPress**: nadie hace push directo a \`main\`; todo entra por Pull Request.

| Carpeta / archivo | Dueño | Qué es |
|---|---|---|
| \`frontend/\` | Agente de Frontend (kit de landings) | Páginas, CSS/JS, parciales, fuentes y medios optimizados |
| \`backend/\` | Agente de Backend Core y Seguridad | Plugin de WordPress (PHP), endpoint interno, integración con n8n, correos |
| \`backend/PARA-N8N*\`, \`backend/wp-export/\` | Backend / n8n | Paquete que lee el agente de n8n y plugin generado (si existen; se regeneran desde esta versión) |
| \`API_CONTRACT.md\` | Backend | Endpoints internos y campos que consume el frontend |
| \`HANDOFF.md\` | Ambos | Relevo: qué se cambió, riesgos, impacto en Backend/n8n y siguiente paso |
| \`.github/\` | Backend | Despliegue |

Ramas: \`feat/frontend-*\`, \`fix/frontend-*\` (frontend) · las del backend las define el backend.
`);

const git = (...a) => execFileSync('git', ['-C', destino, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
git('init', '-b', 'main');
git('add', '-A');
git('commit', '-q', '-m', `Importación inicial de ${nombre} desde el kit de landings (web aprobada por el cliente)`);
git('switch', '-q', '-c', 'feat/frontend-inicial');
console.log(`\n✓ Repositorio creado: ${destino}\n  ${git('log', '--oneline', '-1')}\n  rama actual: ${git('rev-parse', '--abbrev-ref', 'HEAD')}\n  versionados: ${git('ls-files').split('\n').length} archivos`);

// Verificación: cada archivo copiado existe con el mismo tamaño
const fallos = [];
for (const [lista, sub] of [[plan.frontend, 'frontend'], [plan.backend, 'backend'], [plan.raiz, '']]) {
  for (const r of lista) { const d = join(destino, sub, r); if (!existsSync(d) || statSync(d).size !== statSync(join(origen, r)).size) fallos.push(r); }
}
if (fallos.length) { console.error(`✗ ${fallos.length} archivos no se copiaron bien (no se borra nada): ${fallos.slice(0, 10).join(', ')}`); process.exit(1); }
console.log(`✓ Verificado: ${plan.frontend.length + plan.backend.length + plan.raiz.length} archivos copiados con el mismo tamaño`);

if (mover) {
  rmSync(origen, { recursive: true, force: true });
  mkdirSync(origen, { recursive: true });
  writeFileSync(join(origen, 'MOVIDO.md'), `# ${nombre} se ha movido\n\nFecha: ${new Date().toISOString().slice(0, 10)}\nAhora vive en: \`${destino}\` (repo con /frontend y /backend).\nEl frontend solo escribe en \`frontend/\` y \`HANDOFF.md\`, en ramas feat/frontend-* o fix/frontend-*.\n`);
  console.log(`✓ Carpeta del kit sustituida por ${join(origen, 'MOVIDO.md')}`);
}

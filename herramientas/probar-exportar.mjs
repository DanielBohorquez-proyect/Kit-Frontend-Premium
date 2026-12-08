#!/usr/bin/env node
// Prueba de exportar-proyecto.mjs con un cliente FICTICIO en herramientas/salida/_exportar/ (nunca toca clientes/ ni «Clientes APPS»).
// Comprueba: --seco no escribe; cada archivo va a su sitio; el .env pasa a /backend y queda fuera de git;
// --mover deja MOVIDO.md; una segunda exportación al mismo destino se niega.
// Uso: node herramientas/probar-exportar.mjs
import { mkdirSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERR = dirname(fileURLToPath(import.meta.url));
const BASE = join(HERR, 'salida', '_exportar');
const ORIGEN = join(BASE, 'clientes', 'landing-PRUEBA');
const APPS = join(BASE, 'APPS');
const DESTINO = join(APPS, 'landing-PRUEBA');
let fallos = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fallos++; };
const exportar = (...a) => spawnSync(process.execPath, [join(HERR, 'exportar-proyecto.mjs'), ORIGEN, `--destino=${APPS}`, ...a], { encoding: 'utf8' });

rmSync(BASE, { recursive: true, force: true });
const archivo = (r, txt = 'ficticio') => { const f = join(ORIGEN, r); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, txt); };
for (const r of ['brief.md', 'landing.html', 'assets/optimizado/foto.webp', 'HANDOFF.md', '_wp/plugin.php', 'PARA-NETLIFY/web/index.html', 'PARA-N8N/correos/x.html', 'PARA-N8N (2).zip', 'wp-export/plugin/x.php']) archivo(r);
archivo('.env', 'CLAVE_FICTICIA=no-es-real\n');

const seco = exportar('--seco');
ok(seco.status === 0 && !existsSync(DESTINO), '--seco: muestra el plan y no escribe nada');

const r = exportar('--mover');
ok(r.status === 0, `exporta sin errores${r.status ? ': ' + (r.stderr || r.stdout).slice(0, 300) : ''}`);
const hay = (p) => existsSync(join(DESTINO, p));
ok(hay('frontend/landing.html') && hay('frontend/assets/optimizado/foto.webp') && hay('frontend/brief.md'), 'web y medios → /frontend');
ok(hay('backend/_wp/plugin.php'), 'backend del cliente → /backend');
ok(hay('HANDOFF.md') && hay('README.md') && hay('.gitignore'), 'HANDOFF.md, README.md y .gitignore en la raíz');
ok(hay('backend/.env'), 'el .env se conserva en /backend (no se pierde al mover)');
ok(hay('backend/PARA-N8N/correos/x.html') && hay('backend/PARA-N8N (2).zip') && hay('backend/wp-export/plugin/x.php') && !hay('frontend/PARA-N8N (2).zip'), 'paquete de n8n y plugin generado → /backend (no se pierden al mover)');
ok(!hay('frontend/PARA-NETLIFY'), 'la vista previa (PARA-NETLIFY) no se copia');
const versionados = execFileSync('git', ['-C', DESTINO, 'ls-files'], { encoding: 'utf8' });
ok(!/(^|\/)\.env$/m.test(versionados) && /frontend\/landing\.html/.test(versionados), 'git versiona la web pero NO el .env');
ok(execFileSync('git', ['-C', DESTINO, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim() === 'feat/frontend-inicial', 'queda en la rama feat/frontend-inicial');
ok(readdirSync(ORIGEN).join() === 'MOVIDO.md', '--mover: en el kit solo queda MOVIDO.md');
ok(exportar().status !== 0, 'una segunda exportación al mismo destino se niega');

rmSync(BASE, { recursive: true, force: true });
console.log(`\n${fallos ? '✗' : '✓'} ${fallos} fallos`);
process.exit(fallos ? 1 : 0);

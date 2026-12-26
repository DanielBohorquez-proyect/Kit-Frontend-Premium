#!/usr/bin/env node
// Hook PreToolUse del Agente de FRONTEND (registrado en .claude/settings.json del kit).
// Libre, pregunta (ventana) o bloquea (exit 2 + motivo en stderr):
//  · Edit/Write fuera de lo permitido: en «Clientes APPS\<proyecto>\» solo /frontend/** y HANDOFF.md de la raíz;
//    en cualquier sitio, /backend/, /.github/ y *.php; en el kit, el backend de los clientes y _traspaso-backend/.
//  · git push que no vaya a una rama explícita feat|fix|chore/frontend-*; push a main/master; --force, --mirror, --all, --delete.
//  · commit/merge/rebase/cherry-pick/revert/am estando en main o master.
//  · gh: PR solo en borrador; fusionar, secretos, despliegues y escrituras por API, prohibidos. Crear un repositorio pregunta.
//  · Otros agentes y las propias barreras (hooks, ajustes, permisos): pregunta.
//  · Comandos de shell que escriben en rutas de backend (best effort: la garantía real es la protección de rama en GitHub).
// Única excepción: `node herramientas/exportar-proyecto.mjs …` (crea la estructura inicial del repo de producción, una sola vez).
// Pruebas: node herramientas/hooks/probar-guardia.mjs
import { resolve, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { esPregunta, AVISO_BARRERA, AVISO_OTRO, RAMA_PROTEGIDA, norm, partirArgs, absoluta, destinos, escribe, esBarrera, esMemoria, esOtroAgente, tocaMemoria, desviaHooks, motivoGh, motivoPush, atender } from './comun-guardia.mjs';

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BASE_CLIENTES = process.env.FRONTEND_BASE_CLIENTES || resolve(KIT, '..', 'Clientes APPS'); // carpeta hermana del kit
// Dónde puede vivir un proyecto exportado: la carpeta hermana del kit (destino de exportar-proyecto) y C:\Dev, adonde el Backend
// los mueve fuera de OneDrive. Otras: FRONTEND_OTRAS_BASES="ruta1;ruta2".
const BASES = [BASE_CLIENTES, 'C:/Dev/Clientes APPS', ...(process.env.FRONTEND_OTRAS_BASES || '').split(';').filter(Boolean)].map(norm);
const baseDe = (p) => BASES.find((b) => p.startsWith(b + '/'));
const RAIZ_KIT = norm(KIT);
const COORDINADOR = existsSync(resolve(KIT, '..', '01-TOOLS')) ? norm(resolve(KIT, '..')) : null; // si el kit vive dentro de uno
const RAMA_OK = /^(?:refs\/heads\/)?(?:feat|fix|chore)\/frontend-[\w.\-/]+$/i;
const KIT_PROTEGIDO = [
  /^clientes\/[^/]+\/(?:_wp|wp-export|para-n8n|emails-html)(?:\/|$)/,
  /^clientes\/[^/]+\/_fuentes\/n8n(?:\/|$)/,
  /^clientes\/[^/]+\/_fuentes\/generar-emails\.mjs$/,
  /^clientes\/[^/]+\/api_contract\.md$/,
  /^_traspaso-backend(?:\/|$)/,
];

/** Respuesta a escribir en `ruta`: null, «PREGUNTA: …» o motivo de bloqueo. */
export function motivoRuta(ruta, cwd = process.cwd()) {
  const p = norm(isAbsolute(ruta) ? ruta : resolve(cwd, ruta));
  if (esMemoria(p)) return 'La memoria de permisos solo la escribe la guardia.';
  if (/\.php$/.test(p)) return 'Los archivos PHP (plugins de WordPress) son del Agente de Backend.';
  const base = baseDe(p);
  if (base) {
    const [, ...resto] = p.slice(base.length + 1).split('/');
    if (resto.length === 1 && resto[0] === 'handoff.md') return null;
    if (resto[0] === 'frontend' && resto.length > 1 && !resto.includes('.github')) return null;
    return 'En los proyectos de «Clientes APPS» solo puedo escribir en /frontend y en HANDOFF.md (backend, .github, API_CONTRACT.md y la configuración de despliegue no son míos).';
  }
  if (esBarrera(p, RAIZ_KIT)) return AVISO_BARRERA;
  if (esOtroAgente(p, RAIZ_KIT, COORDINADOR)) return AVISO_OTRO;
  if (/(?:^|\/)(?:backend|\.github)\//.test(p)) return '/backend y .github/ son del Agente de Backend.';
  if (p.startsWith(RAIZ_KIT + '/')) {
    const rel = p.slice(RAIZ_KIT.length + 1);
    if (KIT_PROTEGIDO.some((re) => re.test(rel))) return 'Backend del cliente o traspaso: solo lectura para el frontend. Anota lo que haga falta en HANDOFF.md (impacto en Backend o n8n).';
  }
  return null;
}

const ramaDe = (dir) => { try { return execFileSync('git', ['-C', dir, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
// Los textos de los mensajes de commit (-m "…" o here-string de PowerShell) no son órdenes
const sinMensajes = (c) => c.replace(/\s-m\s*(?:@'[\s\S]*?'@|@"[\s\S]*?"@|"[^"]*"|'[^']*')/g, ' ');

/** Respuesta a un comando de shell: null, «PREGUNTA: …» o motivo de bloqueo. Un bloqueo manda sobre una pregunta. */
export function motivoComando(cmd, cwd = process.cwd()) {
  if (/^\s*node\s+(?:"[^"]*[\\/])?(?:[^\s"]*[\\/])?herramientas[\\/]exportar-proyecto\.mjs\b[^;&|\n]*$/i.test(cmd)) return null;
  const texto = sinMensajes(cmd);
  if (tocaMemoria(texto)) return 'La memoria de permisos solo la escribe la guardia.';
  let aqui = cwd; let pregunta = null;
  for (const tramo of texto.split(/&&|\|\||;|\n|\|/)) {
    const cd = tramo.match(/^\s*(?:cd|set-location|sl|chdir|pushd|push-location)\s+(?:-(?:literal)?path\s+)?(.+?)\s*$/i);
    if (cd) { aqui = absoluta(cd[1].replace(/^["']|["']$/g, ''), aqui); continue; }
    const deGh = motivoGh(tramo);
    if (deGh && !esPregunta(deGh)) return deGh;
    pregunta ||= deGh || destinos(tramo, aqui).map((r) => motivoRuta(r, aqui)).find(esPregunta);
    const g = tramo.replace(/(?:^|\s)\d*>>?\s*\S+/g, ' ').match(/\bgit\b(.*)$/i); if (!g) continue; // sin redirecciones (2>&1, > log)
    const args = partirArgs(g[1]);
    let dir = aqui; const resto = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-C') { dir = resolve(aqui, args[++i] || '.'); continue; }
      if (args[i] === '-c') { i++; continue; }
      resto.push(args[i]);
    }
    const sub = resto[0]?.toLowerCase();
    // Los hooks de Git del repo son la barrera firme: ni se saltan ni se desvían (consultarlos sí).
    if (desviaHooks(tramo)) return 'Los hooks de Git no se cambian ni se desvían.';
    if (resto.includes('--no-verify') || (sub === 'commit' && resto.some((o) => /^-[a-z]*n[a-z]*$/.test(o)))) return 'Prohibido saltarse los hooks (--no-verify): arregla lo que frenan.';
    if (sub === 'push') {
      const m = motivoPush(resto, ramaDe(dir));
      if (m) return m;
      const refspecs = resto.slice(1).filter((o) => !o.startsWith('-')).slice(1);
      if (!refspecs.length) return 'git push sin rama explícita: usa `git push -u origin feat/frontend-…` (o fix/ / chore/).';
      for (const r of refspecs) {
        const dest = r.split(':').at(-1);
        if (!RAMA_OK.test(dest)) return `git push solo a ramas feat/frontend-*, fix/frontend-* o chore/frontend-* (recibido: ${r}).`;
      }
    }
    if (['commit', 'merge', 'rebase', 'cherry-pick', 'revert', 'am'].includes(sub)) {
      const rama = ramaDe(dir);
      if (RAMA_PROTEGIDA.test(rama)) return `Estás en ${rama}: crea o usa una rama propia antes (git switch -c feat/frontend-… o fix/frontend-…).`;
    }
  }
  // Escrituras de shell sobre rutas de backend (best effort)
  const c = texto.replace(/\\/g, '/').toLowerCase();
  if (escribe(texto) || /\bgit\s+(?:rm|mv|restore|checkout\s+--)\s/.test(c)) {
    const enProyecto = BASES.some((b) => c.includes(b)) || !!baseDe(norm(cwd));
    if (enProyecto && /(?:^|[\s"'/=])(?:backend|\.github)(?:[/\s"']|$)/.test(c)) return 'Comando que escribe en /backend o .github/ de un proyecto de cliente: no es mío.';
    if (/\.php\b/.test(c)) return 'Comando que escribe en archivos PHP: no es mío.';
    if (/clientes\/[^\s"'/]+\/(?:_wp|wp-export|para-n8n|emails-html|_fuentes\/n8n)\b|_traspaso-backend/.test(c)) return 'Comando que escribe en el backend de un cliente o en el traspaso: solo lectura para el frontend.';
  }
  return pregunta;
}

// --- Ejecución como hook (directa, o con `node -e "import(...)"` desde settings.json, donde no hay argv[1]) ---
if (!process.argv[1] || norm(process.argv[1]) === norm(fileURLToPath(import.meta.url))) {
  await atender('guardia-frontend', (e) => {
    const cwd = e.cwd || process.cwd(); const t = e.tool_input || {}; const f = t.file_path || t.notebook_path;
    if (/^(?:Edit|Write|MultiEdit|NotebookEdit)$/.test(e.tool_name)) return f ? motivoRuta(f, cwd) : null;
    return /^(?:Bash|PowerShell)$/.test(e.tool_name) && t.command ? motivoComando(t.command, cwd) : null;
  });
}

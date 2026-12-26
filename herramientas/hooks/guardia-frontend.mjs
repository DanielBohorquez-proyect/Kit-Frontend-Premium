#!/usr/bin/env node
// Hook PreToolUse del Agente de FRONTEND (registrado en .claude/settings.json del kit).
// Bloquea (exit 2 + motivo en stderr):
//  · Edit/Write fuera de lo permitido: en «Clientes APPS\<proyecto>\» solo /frontend/** y HANDOFF.md de la raíz;
//    en cualquier sitio, /backend/, /.github/ y *.php; en el kit, el backend de los clientes y _traspaso-backend/.
//  · git push que no vaya a una rama explícita feat|fix|chore/frontend-*; push a main/master; --force, --mirror, --all, --delete.
//  · commit/merge/rebase/cherry-pick/revert/am estando en main o master.
//  · Comandos de shell que escriben en rutas de backend (best effort: la garantía real es la protección de rama en GitHub).
// Única excepción: `node herramientas/exportar-proyecto.mjs …` (crea la estructura inicial del repo de producción, una sola vez).
// Pruebas: node herramientas/hooks/probar-guardia.mjs
import { resolve, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BASE_CLIENTES = process.env.FRONTEND_BASE_CLIENTES || resolve(KIT, '..', 'Clientes APPS'); // carpeta hermana del kit
const norm = (p) => resolve(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
// Dónde puede vivir un proyecto exportado: la carpeta hermana del kit (destino de exportar-proyecto) y C:\Dev, adonde el Backend
// los mueve fuera de OneDrive. Otras: FRONTEND_OTRAS_BASES="ruta1;ruta2".
const BASES = [BASE_CLIENTES, 'C:/Dev/Clientes APPS', ...(process.env.FRONTEND_OTRAS_BASES || '').split(';').filter(Boolean)].map(norm);
const baseDe = (p) => BASES.find((b) => p.startsWith(b + '/'));
const RAIZ_KIT = norm(KIT);
const RAMA_OK = /^(?:refs\/heads\/)?(?:feat|fix|chore)\/frontend-[\w.\-/]+$/i;
const RAMA_PROTEGIDA = /^(?:refs\/heads\/)?(?:main|master)$/i;
const KIT_PROTEGIDO = [
  /^clientes\/[^/]+\/(?:_wp|wp-export|para-n8n|emails-html)(?:\/|$)/,
  /^clientes\/[^/]+\/_fuentes\/n8n(?:\/|$)/,
  /^clientes\/[^/]+\/_fuentes\/generar-emails\.mjs$/,
  /^clientes\/[^/]+\/api_contract\.md$/,
  /^_traspaso-backend(?:\/|$)/,
];

/** Motivo de bloqueo para escribir en `ruta`, o null si está permitido. */
export function motivoRuta(ruta, cwd = process.cwd()) {
  const p = norm(isAbsolute(ruta) ? ruta : resolve(cwd, ruta));
  if (/\.php$/.test(p)) return 'Los archivos PHP (plugins de WordPress) son del Agente de Backend.';
  const base = baseDe(p);
  if (base) {
    const [, ...resto] = p.slice(base.length + 1).split('/');
    if (resto.length === 1 && resto[0] === 'handoff.md') return null;
    if (resto[0] === 'frontend' && resto.length > 1 && !resto.includes('.github')) return null;
    return 'En los proyectos de «Clientes APPS» solo puedo escribir en /frontend y en HANDOFF.md (backend, .github, API_CONTRACT.md y la configuración de despliegue no son míos).';
  }
  if (/(?:^|\/)(?:backend|\.github)\//.test(p)) return '/backend y .github/ son del Agente de Backend.';
  if (p.startsWith(RAIZ_KIT + '/')) {
    const rel = p.slice(RAIZ_KIT.length + 1);
    if (KIT_PROTEGIDO.some((re) => re.test(rel))) return 'Backend del cliente o traspaso: solo lectura para el frontend. Anota lo que haga falta en HANDOFF.md (impacto en Backend o n8n).';
  }
  return null;
}

const partirArgs = (s) => (s.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((t) => t.replace(/^["']|["']$/g, ''));

/** Motivo de bloqueo de un comando de shell, o null. */
export function motivoComando(cmd, cwd = process.cwd()) {
  if (/^\s*node\s+(?:"[^"]*[\\/])?(?:[^\s"]*[\\/])?herramientas[\\/]exportar-proyecto\.mjs\b[^;&|\n]*$/i.test(cmd)) return null;
  for (const tramo of cmd.split(/&&|\|\||;|\n|\|/)) {
    const g = tramo.replace(/(?:^|\s)\d*>>?\s*\S+/g, ' ').match(/\bgit\b(.*)$/i); if (!g) continue; // sin redirecciones (2>&1, > log)
    const args = partirArgs(g[1]);
    let dir = cwd; const resto = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-C') { dir = resolve(cwd, args[++i] || '.'); continue; }
      if (args[i] === '-c') { i++; continue; }
      resto.push(args[i]);
    }
    const sub = resto[0]?.toLowerCase();
    // Los hooks de Git del repo son la barrera firme: ni se saltan ni se desvían (consultarlos sí).
    if (/core\.hookspath/i.test(tramo) && !(sub === 'config' && resto.includes('--get'))) return 'Los hooks de Git no se cambian ni se desvían.';
    if (resto.includes('--no-verify') || (sub === 'commit' && resto.some((o) => /^-[a-z]*n[a-z]*$/.test(o)))) return 'Prohibido saltarse los hooks (--no-verify): arregla lo que frenan.';
    if (sub === 'push') {
      const ops = resto.slice(1);
      if (ops.some((o) => /^(?:-f|--force(?:-with-lease)?(?:=.*)?|--mirror|--all|--delete|-d|--prune)$/i.test(o))) return 'git push forzado, --mirror, --all o --delete está prohibido.';
      const posicionales = ops.filter((o) => !o.startsWith('-'));
      const refspecs = posicionales.slice(1);
      if (!refspecs.length) return 'git push sin rama explícita: usa `git push -u origin feat/frontend-…` (o fix/ / chore/).';
      for (const r of refspecs) {
        if (r.startsWith('+')) return 'git push con «+» (forzado) está prohibido.';
        const [orig, dest = orig] = r.split(':');
        if (RAMA_PROTEGIDA.test(dest) || RAMA_PROTEGIDA.test(orig)) return 'PROHIBIDO hacer push a main/master: main despliega en WordPress. Sube tu rama y abre un Pull Request.';
        if (!RAMA_OK.test(dest)) return `git push solo a ramas feat/frontend-*, fix/frontend-* o chore/frontend-* (recibido: ${r}).`;
      }
    }
    if (['commit', 'merge', 'rebase', 'cherry-pick', 'revert', 'am'].includes(sub)) {
      let rama = '';
      try { rama = execFileSync('git', ['-C', dir, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch {}
      if (RAMA_PROTEGIDA.test(rama)) return `Estás en ${rama}: crea o usa una rama propia antes (git switch -c feat/frontend-… o fix/frontend-…).`;
    }
  }
  // Escrituras de shell sobre rutas de backend (best effort). Redirección = «>»/«>>» tras espacio o descriptor y seguida de un archivo
  // (no el «>» de un email en un mensaje de commit, ni 2>&1, 2>$null o >/dev/null)
  // sin el texto de los mensajes de commit (-m "…" o here-string de PowerShell): «del», «copy»… en un mensaje no escriben nada
  const c = cmd.replace(/\s-m\s*(?:@'[\s\S]*?'@|@"[\s\S]*?"@|"[^"]*"|'[^']*')/g, ' ').replace(/\\/g, '/').toLowerCase();
  const escribe = /\b(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|rename-item|clear-content|rm|rmdir|del|cp|mv|copy|move|tee|touch|mkdir)\b|sed\s+-i|(?:^|[\s\d])>>?[ \t]*(?![&$]|\/dev\/null)["']?[^\s&|;]|\bgit\s+(?:rm|mv|restore|checkout\s+--)\b/.test(c);
  if (escribe) {
    const enProyecto = BASES.some((b) => c.includes(b)) || !!baseDe(norm(cwd));
    if (enProyecto && /(?:^|[\s"'/=])(?:backend|\.github)(?:[/\s"']|$)/.test(c)) return 'Comando que escribe en /backend o .github/ de un proyecto de cliente: no es mío.';
    if (/\.php\b/.test(c)) return 'Comando que escribe en archivos PHP: no es mío.';
    if (/clientes\/[^\s"'/]+\/(?:_wp|wp-export|para-n8n|emails-html|_fuentes\/n8n)\b|_traspaso-backend/.test(c)) return 'Comando que escribe en el backend de un cliente o en el traspaso: solo lectura para el frontend.';
  }
  return null;
}

// --- Ejecución como hook (directa, o con `node -e "import(...)"` desde settings.json, donde no hay argv[1]) ---
if (!process.argv[1] || norm(process.argv[1]) === norm(fileURLToPath(import.meta.url))) {
  let raw = '';
  for await (const ch of process.stdin) raw += ch;
  let e; try { e = JSON.parse(raw.replace(/^﻿/, '')); } catch { process.exit(0); } // PowerShell 5.1 antepone BOM
  const cwd = e.cwd || process.cwd(); const t = e.tool_input || {};
  let motivo = null;
  if (/^(?:Edit|Write|MultiEdit|NotebookEdit)$/.test(e.tool_name)) { const f = t.file_path || t.notebook_path; if (f) motivo = motivoRuta(f, cwd); }
  else if (/^(?:Bash|PowerShell)$/.test(e.tool_name) && t.command) motivo = motivoComando(t.command, cwd);
  if (motivo) { console.error(`[guardia-frontend] BLOQUEADO: ${motivo}`); process.exit(2); }
  process.exit(0);
}

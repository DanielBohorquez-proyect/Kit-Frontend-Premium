// Piezas comunes de las guardias. El mismo archivo, idéntico, en cada agente: así cada uno funciona solo.
// Una guardia responde: null (libre) · «PREGUNTA: …» (abre una ventana) · cualquier otro texto (bloquea).
// Los patrones de terminal son una ayuda contra errores y atajos, no una garantía.
import { readFileSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const PREGUNTA = 'PREGUNTA: ';
export const esPregunta = (m) => !!m && m.startsWith(PREGUNTA);
export const norm = (p) => resolve(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
export const dentro = (p, d) => p === d || p.startsWith(d + '/');
export const partirArgs = (s) => (s.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((t) => t.replace(/^["']|["']$/g, ''));

// --- Rutas (siempre pasadas antes por `norm`) ---
const MEMORIA = 'arnes-aceptados-';
const GLOBAL = norm(join(homedir(), '.claude'));
export const esMemoria = (p) => p.includes(`/${MEMORIA}`);
/** Archivos que deciden lo que el asistente puede hacer: hooks, ajustes, permisos y conexiones. */
export function esBarrera(p, raiz, propias = /^herramientas\/hooks(?:\/|$)/) {
  if (dentro(p, `${GLOBAL}/hooks`) || p.startsWith(`${GLOBAL}/settings`)) return true;
  if (!p.startsWith(raiz + '/')) return false;
  const r = p.slice(raiz.length + 1);
  return propias.test(r) || /^(?:\.claude\/(?:settings[\w.]*\.json$|hooks(?:\/|$))|\.mcp\.json$|\.gitleaks|\.git(?:\/|$))/.test(r);
}
/** Otra carpeta «Agente …», esté donde esté, o el coordinador que contiene a este agente. */
export const esOtroAgente = (p, raiz, coordinador = null) => !dentro(p, raiz) && ((!!coordinador && dentro(p, coordinador)) || /\/agente[ -][^/]*(?:\/|$)/.test(p));
export const AVISO_BARRERA = `${PREGUNTA}cambia las propias barreras, ajustes o permisos del asistente. Acepta solo si lo has pedido o aprobado.`;
export const AVISO_OTRO = `${PREGUNTA}escribe en la carpeta de otro agente. Lo normal es encargárselo; acepta solo si lo has pedido.`;

// --- Terminal ---
// Las órdenes de nombre corto solo cuentan donde empieza una orden: «antes-del-cambio» o «copy» en un texto no escriben nada.
const INICIO = String.raw`(?:^|[\n;&|({` + '`' + String.raw`]|\b(?:xargs|sudo|command|then|do|else)\s(?:-\S+\s+)*|\s-(?:l?c|command|exec)\s+["']?)\s*(?:\w+=\S*\s+)*(?:[^\s"']*[\\/])?`;
const CORTAS = '(?:rm|rmdir|rd|ri|del|erase|unlink|cp|cpi|mv|mi|copy|move|tee|touch|mkdir|ln)(?=\\s|$)';
const LARGAS = '\\b(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|rename-item|clear-content)\\b|\\bsed\\s+(?:-\\S+\\s+)*-\\w*i';
const ORDEN = new RegExp(`${LARGAS}|${INICIO}${CORTAS}`, 'i');
const REDIRIGE = /(?:^|[\s\d&])>>?[ \t]*(?![&]|\$null\b|\/dev\/null)("[^"]*"|'[^']*'|[^\s&|;>]+)/gi;
export const escribe = (t) => ORDEN.test(t) || t.search(REDIRIGE) >= 0;

const esCarpeta = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };
/** Ruta absoluta: entiende «/c/Users», «~», «$HOME» y «$env:TEMP». */
export function absoluta(ruta, cwd) {
  const r = String(ruta).replace(/^~(?=[\\/]|$)/, homedir()).replace(/^\$(?:env:)?\{?(\w+)\}?/i, (m, v) => process.env[v] ?? m).replace(/^\/([a-z])(?=\/|$)/i, '$1:/');
  return resolve(cwd, r);
}
// Una orden metida en otra: `bash -c "…"`, `powershell -Command …`, `cmd /c …`. Solo al empezar la orden: citada en un texto no cuenta.
const ENVUELTA = /^\s*(?:(?:&|sudo|xargs|command|exec|env|nohup|timeout|then|do|else|[({])\s*(?:-\S+\s+|\d+\w*\s+)*|\w+=\S*\s+)*(?:"[^"]*[\\/]|[^\s"']*[\\/])?(?:(?:ba|z)?sh|powershell|pwsh|cmd)(?:\.exe)?["']?\s+(?:[-/]\w+\s+(?:(?![-/"'])\w+\s+)?)*?(?:-[a-z]*c|-command|\/c)\s+([\s\S]+)$/i;
const sinComillas = (t) => t.replace(/^["']|["']$/g, '');

/** Rutas absolutas que escribe un tramo: el destino de una copia o redirección, el archivo de un Set-Content y, en el resto, todo lo que nombra. */
export function destinos(tramo, cwd) {
  const salida = [...tramo.matchAll(REDIRIGE)].map((m) => sinComillas(m[1]));
  // «a, b» es una sola lista y «-Path:a» es «-Path a»
  const orden = tramo.replace(REDIRIGE, ' ').replace(/\s*,\s*/g, ',').replace(/\s-(literalpath|path|filepath|destination):/gi, ' -$1 ');
  if (ORDEN.test(orden)) {
    const todos = (orden.match(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g) || []).map(sinComillas);
    const i = todos.findIndex((x) => /^(?:.*[\\/])?(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|rename-item|clear-content|sed|rm|rmdir|rd|ri|del|erase|unlink|cp|cpi|mv|mi|copy|move|tee|touch|mkdir|ln)$/i.test(x));
    const verbo = (todos[i] || '').toLowerCase().replace(/^.*[\\/]/, ''); const a = todos.slice(i + 1);
    const nombrado = a.findIndex((x) => (/^(?:cp|cpi|copy|copy-item)$/.test(verbo) ? /^-destination$/i : /^-(?:literalpath|path|filepath)$/i).test(x));
    const sueltos = a.filter((x) => !x.startsWith('-'));
    if (nombrado >= 0 && !/^(?:mv|mi|move|move-item)$/.test(verbo)) salida.push(a[nombrado + 1] || '.');
    else if (/^(?:cp|cpi|copy|copy-item|ln)$/.test(verbo)) salida.push(sueltos.at(-1) || '.');
    else if (/-content$|^out-file$/.test(verbo)) salida.push(a.find((x, n) => !x.startsWith('-') && !/^-(?:encoding|value|width)$/i.test(a[n - 1] || '')) || '.');
    else salida.push(...(verbo === 'sed' && sueltos.length > 1 ? sueltos.slice(1) : sueltos.length ? sueltos : ['.']));
  }
  // Copiar «a una carpeta» es escribir dentro de ella
  const rutas = salida.flatMap((x) => x.split(',').map(sinComillas).filter(Boolean))
    .map((r) => { const p = absoluta(r, cwd); return /[\\/]$/.test(r) || (esCarpeta(p) && !/\b(?:mkdir|new-item)\b/i.test(orden)) ? join(p, 'x') : p; });
  // Lo de dentro se suma a lo de fuera: nunca quita protección
  const dentroDe = tramo.match(ENVUELTA)?.[1];
  if (!dentroDe) return rutas;
  return [...rutas, ...destinos(dentroDe.match(/^(["'])([\s\S]*?)\1/)?.[2] ?? dentroDe.replace(/^["']/, ''), cwd)];
}
export const tocaMemoria = (t) => t.includes(MEMORIA) && (escribe(t) || /\b(?:node|python3?|powershell|pwsh)\b/i.test(t));

/** Los hooks de Git son la barrera firme: ni se desvían ni se apagan. Consultarlos sí se puede. */
export function desviaHooks(tramo) {
  if (!/\bgit\b/i.test(tramo) || !/core\.hookspath/i.test(tramo)) return false;
  if (/(?:\s-c\s*["']?|--config-env[=\s]["']?)core\.hookspath/i.test(tramo)) return true;
  const t = tramo.replace(/\s\d*>\S*/g, ' ').trim();
  return /\bconfig\b/i.test(t) && !/\bconfig\s+(?:--(?:local|global|system|worktree|show-origin|show-scope|get|get-all)\s+|get\s+)*["']?core\.hookspath["']?$/i.test(t);
}

/** Reglas de `gh` para todos: PR solo en borrador, fusionar lo hace el usuario, nada de tocar repos ni secretos. */
export function motivoGh(tramo) {
  const gh = tramo.match(/(?:^|[\s&"'\\/])gh(?:\.exe)?["']?\s+(.*)$/i);
  if (!gh) return null;
  const a = partirArgs(gh[1]); const [s1 = '', s2 = ''] = a.map((x) => x.toLowerCase());
  if (s1 === 'pr' && s2 === 'create' && !a.some((x) => x === '--draft' || x === '-d')) return 'gh pr create solo en borrador: añade --draft (el merge lo hace el usuario en GitHub).';
  if (s1 === 'pr' && ['merge', 'ready'].includes(s2)) return `gh pr ${s2} está prohibido: el usuario revisa y mergea el PR en GitHub.`;
  if (s1 === 'repo' && ['create', 'fork'].includes(s2)) return `${PREGUNTA}crea un repositorio en GitHub. Comprueba si será público antes de aceptar.`;
  if (s1 === 'repo' && ['delete', 'edit', 'archive', 'rename', 'transfer'].includes(s2)) return `gh repo ${s2} está prohibido.`;
  if (['secret', 'variable', 'release', 'ruleset'].includes(s1) || (s1 === 'workflow' && s2 === 'run') || (s1 === 'auth' && s2 === 'token')) return `gh ${s1} ${s2} está prohibido (secretos, despliegues o configuración del repo).`;
  if (s1 === 'api') {
    const m = a.findIndex((x) => /^(-X|--method)$/i.test(x));
    const metodo = m >= 0 ? (a[m + 1] || '').toUpperCase() : (a.find((x) => /^(?:--method=|-X\w)/i.test(x)) || '').replace(/^(?:--method=|-X)/i, '').toUpperCase();
    if ((metodo && metodo !== 'GET') || a.some((x) => /^(?:-f|-F|--field|--raw-field|--input)(?:=|$)/.test(x))) return 'gh api con escritura está prohibido; solo consultas GET.';
  }
  return null;
}

export const RAMA_PROTEGIDA = /^(?:refs\/heads\/)?(?:main|master)$/i;
/** Un push nunca fuerza, borra ni va a main. `resto`: argumentos desde «push»; `rama`: la actual, para HEAD o un push sin rama. */
export function motivoPush(resto, rama = '') {
  const ops = resto.slice(1);
  if (ops.some((o) => /^(?:-f|--force(?:-with-lease|-if-includes)?(?:=.*)?|--mirror|--all|--delete|-d|--prune)$/i.test(o))) return 'git push forzado, --mirror, --all o --delete está prohibido.';
  const refs = ops.filter((o) => !o.startsWith('-')).slice(1);
  if (refs.some((r) => r.startsWith('+'))) return 'git push con «+» (forzado) está prohibido.';
  for (const r of refs.length ? refs : [rama]) {
    const [orig, dest = orig] = r.split(':').map((x) => (x === 'HEAD' ? rama : x));
    if (RAMA_PROTEGIDA.test(dest) || RAMA_PROTEGIDA.test(orig)) return 'PROHIBIDO hacer push a main/master. Sube tu rama y abre un PR en borrador.';
  }
  return null;
}

/**
 * Lee la entrada del hook y responde. Al editar, la ventana sale una vez por archivo y sesión: lo apunta PostToolUse,
 * que solo se ejecuta si el usuario aceptó. En la terminal pregunta siempre. Si algo falla, bloquea.
 */
export async function atender(nombre, motivoDe, anotar = () => {}) {
  let raw = ''; for await (const ch of process.stdin) raw += ch;
  let e = {}; let motivo;
  try { e = JSON.parse(raw.replace(/^\uFEFF/, '')); motivo = motivoDe(e); } // PowerShell 5.1 antepone BOM
  catch (err) { motivo = `la guardia ha fallado (${err.message}); sin revisar no dejo pasar.`; }
  const ruta = e.tool_input?.file_path || e.tool_input?.notebook_path;
  const recuerda = esPregunta(motivo) && ruta && e.session_id;
  const lista = join(tmpdir(), `${MEMORIA}${String(e.session_id).replace(/[^\w-]/g, '')}.json`);
  const vistos = () => { try { return JSON.parse(readFileSync(lista, 'utf8')); } catch { return []; } };
  const clave = recuerda && norm(absoluta(ruta, e.cwd || process.cwd()));
  if (e.hook_event_name === 'PostToolUse') { if (recuerda && !vistos().includes(clave)) writeFileSync(lista, JSON.stringify([...vistos(), clave])); return; }
  if (!motivo || (recuerda && vistos().includes(clave))) return;
  anotar(esPregunta(motivo) ? 'pregunta' : 'bloqueo', e, motivo.replace(PREGUNTA, ''));
  if (esPregunta(motivo)) {
    writeSync(1, JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: `[${nombre}] ${motivo.slice(PREGUNTA.length)}` } }));
    return;
  }
  writeSync(2, `[${nombre}] BLOQUEADO: ${motivo}\n`);
  process.exitCode = 2;
}

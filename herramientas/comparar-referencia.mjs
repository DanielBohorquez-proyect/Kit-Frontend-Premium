#!/usr/bin/env node
// Compara tu página con la referencia, sección a sección: imagen con las dos juntas y lista de diferencias medibles.
// Guía: .claude/referencias/01-diseno/replicar-referencia.md
// Uso: node herramientas/comparar-referencia.mjs <referencia> <tuya> [--parecido=replica|fiel|exacta] [--pares=1:1,2:3] [--formatos=ordenador,movil]
//      [--acabado=foto:dibujo | --acabado=6=foto:dibujo,7=foto:foto] [--raiz=carpeta-a-servir] [--nombre=x] [--desde-cero]
//   <referencia> y <tuya>: ficha.json ya medida, URL pública o pagina.html (la referencia, mejor su ficha: no se vuelve a medir)
//   --parecido  replica (por defecto): letra y color de marca se apuntan aparte, no cuentan · fiel: compara la web entera, porque las secciones
//               son tuyas · exacta: todo cuenta
//   --pares     qué sección de la referencia va con cuál de la tuya, si no están en el mismo orden
//   --acabado   de qué está hecha la imagen de la referencia y la tuya, mirando el par: foto (o render que lo parece) · 3d (de juguete, estilizado) ·
//               dibujo. Obligatorio si las dos tienen imagen: medirlo no es fiable (una foto comprimida es tan «plana» como un dibujo).
//               Sin él, la comparación queda a medias: ni dice «sin diferencias» ni cuenta como vuelta
// Salida: herramientas/salida/comparaciones/<nombre>/ → informe.md · comparacion.html · par-<formato>-NN.png
// Máximo 3 vueltas: a la cuarta se niega y toca enseñárselo al usuario (--desde-cero, cuando él diga que se siga).
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FORMATOS, abrirFuente, aSlug, carpetaPrivada, frase, medir, opcion, resumenWeb, titulo } from './medir-referencia.mjs';

const SALIDA = join(dirname(fileURLToPath(import.meta.url)), 'salida');
const MAX_VUELTAS = 3;

// ---------- Qué cuenta como diferencia (por debajo, no se ve o es ruido de medir) ----------
const oklab = (hex) => { const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((x) => { const c = parseInt(x, 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.6300 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const lejos = (a, b) => (a && b ? Math.hypot(...oklab(a).map((x, i) => x - oklab(b)[i])) > 0.025 : a !== b);
const oscuro = (c) => !!c && oklab(c)[0] < 0.55;
const mas = (rel, abs) => (a, b) => Math.abs(a - b) > abs && Math.abs(a - b) > rel * Math.max(a, b);
const px = (v) => `${v} px`, esquina = (v) => (v >= 999 ? 'píldora' : px(v)), igual = (v) => String(v), siNo = (v) => (v ? 'sí' : 'no');
// [nombre, valor, ¿distinto?, cómo se escribe, ¿es de marca?]
const LETRA = (q, k) => [[`letra ${q}`, (s) => s[k]?.familia, (a, b) => a !== b, igual, true], [`tamaño ${q}`, (s) => s[k]?.px, mas(0.05, 1), px], [`grosor ${q}`, (s) => s[k]?.peso, (a, b) => Math.abs(a - b) >= 100, igual],
  [`interlineado ${q}`, (s) => s[k]?.interlineado, mas(0.05, 0.05), igual], [`espaciado entre letras ${q}`, (s) => s[k]?.tracking, mas(0, 0.011), (v) => `${v} em`], [`mayúsculas ${q}`, (s) => s[k]?.mayusculas, (a, b) => a !== b, siNo], [`color ${q}`, (s) => s[k]?.color, lejos, igual, true]];
const CAMPOS = [
  ['alto de la sección', (s) => s.alto, mas(0.08, 30), px], ['aire de arriba', (s) => s.aireArriba, mas(0.15, 10), px], ['aire de abajo', (s) => s.aireAbajo, mas(0.15, 10), px], ['margen lateral', (s) => s.margen, mas(0.15, 6), px], ['ancho del contenido', (s) => s.ancho, mas(0.08, 24), px],
  ['columnas', (s) => s.columnas, (a, b) => a !== b, igual], ['hueco entre columnas', (s) => (s.columnas > 1 ? s.hueco : undefined), mas(0.2, 6), px], ['color de fondo', (s) => s.fondo, lejos, igual, true], ['imagen a sangre', (s) => s.medios?.aSangre, (a, b) => a !== b, siNo],
  ...LETRA('del titular', 'titular'), ['alineación del titular', (s) => s.titular?.alineacion, (a, b) => a !== b, (v) => ({ left: 'izquierda', center: 'centro', right: 'derecha' })[v] || v], ...LETRA('del texto', 'texto'),
  ['letra del botón', (s) => s.boton?.familia, (a, b) => a !== b, igual, true], ['tamaño de la letra del botón', (s) => s.boton?.px, mas(0.05, 1), px], ['color del botón', (s) => s.boton?.fondo, lejos, (v) => v || 'sin fondo', true], ['alto del botón', (s) => s.boton?.alto, mas(0.08, 3), px], ['esquinas del botón', (s) => s.boton?.radio, mas(0, 2), esquina], ['duración al pasar el ratón', (s) => s.boton?.alPasarRaton, mas(0.2, 60), (v) => `${v} ms`],
  ['esquinas de fotos y tarjetas', (s) => s.radio, mas(0, 2), esquina],
];
const ms = (v) => `${(v / 1000).toFixed(2).replace('.', ',')} s`;

/** Diferencias entre dos secciones (o entre dos resúmenes de web). `marca`: letra y color se apuntan como cambio de marca. */
export function compararSeccion(a, b, { marca = false, soloEstilo = false } = {}) {
  const res = [];
  for (const [que, valor, distinto, escribe, deMarca] of CAMPOS) {
    if (soloEstilo && /^(alto de la sección|columnas|imagen a sangre)$/.test(que)) continue;
    const x = valor(a), y = valor(b); if (x === undefined && y === undefined) continue;
    if (x === undefined || y === undefined) { if (/^(tamaño|alto del botón)/.test(que)) res.push({ que, antes: x === undefined ? 'no hay' : escribe(x), ahora: y === undefined ? 'no hay' : escribe(y) }); continue; } // falta la pieza entera: se dice una vez
    if (distinto(x, y)) res.push({ que, antes: escribe(x), ahora: escribe(y), ...(marca && deMarca ? { marca: true } : {}) });
    if (marca && que === 'color de fondo' && oscuro(x) !== oscuro(y)) res.push({ que: 'fondo claro u oscuro', antes: oscuro(x) ? 'oscuro' : 'claro', ahora: oscuro(y) ? 'oscuro' : 'claro' });
  }
  // Propiedad a propiedad (la referencia puede animar la opacidad con CSS y el resto con JS) y sin distinguir «al cargar» de «al entrar»
  const suelta = (l) => l.flatMap((m) => m.que.map((q) => ({ ...m, que: [q], distancia: q.startsWith('desplazamiento') ? m.distancia : undefined, clave: `${m.duracion ? 'tiempo' : m.cuando}|${q}` }))).sort((x, y) => y.elementos - x.elementos);
  const A = suelta(a.movimiento), B = suelta(b.movimiento), quedan = [...B], mov = [];
  for (const m of A) {
    const iguales = quedan.filter((x) => x.clave === m.clave), n = iguales.find((x) => x.ejemplo === m.ejemplo) || iguales[0], nota = (que, antes, ahora) => mov.push({ que, q: m.que[0], antes, ahora });
    if (!n) { if (!soloEstilo && !B.some((x) => x.clave === m.clave)) nota('movimiento que falta', frase(m), 'no está'); continue; }
    quedan.splice(quedan.indexOf(n), 1);
    if (m.duracion && mas(0.18, 100)(m.duracion, n.duracion)) nota('duración de la animación', ms(m.duracion), ms(n.duracion));
    if (m.mitad != null && n.mitad != null && Math.abs(m.mitad - n.mitad) > 0.2) nota('curva de la animación', m.curva, n.curva);
    if (m.distancia && n.distancia && m.unidad === n.unidad && mas(0.25, 6)(m.distancia, n.distancia)) nota('recorrido de la animación', `${m.distancia} ${m.unidad}`, `${n.distancia} ${n.unidad}`);
    if (m.escalonado && n.escalonado && mas(0.35, 45)(m.escalonado, n.escalonado)) nota('ritmo entre elementos', ms(m.escalonado), ms(n.escalonado));
  }
  if (!soloEstilo) for (const n of quedan) if (!A.some((x) => x.clave === n.clave)) mov.push({ que: 'movimiento de más', q: n.que[0], antes: 'no está', ahora: frase(n) });
  for (const d of mov) { const u = mov.find((x) => x.que === d.que && x.antes === d.antes && x.ahora === d.ahora); if (u !== d) { if (!u.q.split(' + ').includes(d.q)) u.q += ` + ${d.q}`; } else res.push(d); }
  for (const d of res) if (d.q) { if (!/^movimiento/.test(d.que)) d.que += ` (${d.q})`; delete d.q; }
  return res;
}

const ACABADOS = ['foto', '3d', 'dibujo'], conImagen = (s) => { const m = s.medios || {}; return !!(m.fotos || m.videos || m.lienzos); };
/** «foto:dibujo» o «6=foto:dibujo,7=foto:foto» → acabado de la referencia y del tuyo, por sección de la referencia (o para todas) */
export function leerAcabado(t) {
  const r = {}; for (const x of (t || '').split(',').filter(Boolean)) { const [n, v] = x.includes('=') ? x.split('=') : ['*', x], p = v.split(':'); if (p.length !== 2 || p.some((a) => !ACABADOS.includes(a))) throw new Error(`--acabado se escribe referencia:tuya, con ${ACABADOS.join(', ')}: «${x}»`); r[n] = p; } return r;
}
function acabado(r) {
  if (!r) return [{ que: 'acabado de la imagen', antes: 'sin contestar', ahora: '¿foto o dibujo? Mira el par y repite con --acabado=referencia:tuya (foto, 3d, dibujo)', pregunta: true }];
  return r[0] === r[1] ? [] : [{ que: 'acabado de la imagen', antes: r[0], ahora: r[1] }];
}

/** Compara dos fichas. Devuelve, por formato, los pares de secciones con sus diferencias y lo que falta. */
export function comparar(ref, mia, { parecido = 'replica', pares, acabados = {} } = {}) {
  const res = {};
  for (const f of Object.keys(ref.web).filter((x) => mia.web[x])) {
    const A = ref.web[f].secciones, B = mia.web[f].secciones, marca = parecido !== 'exacta', fiel = parecido === 'fiel', avisos = [];
    const lista = pares || Array.from({ length: Math.min(A.length, B.length) }, (_, i) => [i + 1, i + 1]);
    if (!fiel && !pares && A.length !== B.length) avisos.push(`la referencia tiene ${A.length} secciones y la tuya ${B.length}: si no van en el mismo orden, di cuáles se corresponden con --pares`);
    const malos = lista.filter(([a, b]) => !A[a - 1] || !B[b - 1]); if (malos.length) throw new Error(`--pares nombra secciones que no existen en ${f}: ${malos.map((p) => p.join(':')).join(', ')}`);
    res[f] = { avisos, web: fiel ? compararSeccion(resumenWeb(ref.web[f]), resumenWeb(mia.web[f]), { marca, soloEstilo: true }).concat(A.some(conImagen) && B.some(conImagen) ? acabado(acabados['*']) : []) : [],
      pares: lista.map(([a, b]) => ({ a: A[a - 1], b: B[b - 1], dif: fiel ? [] : compararSeccion(A[a - 1], B[b - 1], { marca }).concat(conImagen(A[a - 1]) && conImagen(B[b - 1]) ? acabado(acabados[a] || acabados['*']) : []) })) };
  }
  if (!Object.keys(res).length) throw new Error('Las dos fichas no tienen ningún formato en común');
  return res;
}
export const preguntas = (r) => Object.values(r).flatMap((f) => [f.web, ...f.pares.map((p) => p.dif)].flat()).filter((d) => d.pregunta).length;
export const contar = (r) => Object.values(r).reduce((s, f) => s + [f.web, ...f.pares.map((p) => p.dif)].flat().filter((d) => !d.marca).length, 0);

// ---------- Imagen con las dos webs juntas ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const linea = (d) => `${d.que}: ${d.antes} → ${d.ahora}`;
function pagina(res, dirA, dirB, cab) {
  const img = (s, d) => s.capturas.map((c) => `<img src="${pathToFileURL(join(d, c)).href}" alt="">`).join('');
  const lista = (dif) => { const f = dif.filter((d) => !d.marca), m = dif.filter((d) => d.marca); return `<ul>${f.map((d) => `<li>${esc(linea(d))}</li>`).join('') || '<li class="ok">Sin diferencias medibles</li>'}</ul>${m.length ? `<p class="m">Cambio de marca, a propósito: ${m.map((d) => esc(linea(d))).join(' · ')}</p>` : ''}`; };
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>Comparación</title><style>
*{box-sizing:border-box}body{margin:0;padding:24px;background:#e9e9ec;color:#17181b;font:16px/1.45 system-ui,sans-serif}h1{font-size:22px;margin:0 0 16px}
.par{background:#fff;padding:20px;margin:0 0 24px;width:max-content;max-width:100%}.par h2{font-size:18px;margin:0 0 12px}.d{display:grid;grid-template-columns:auto auto;gap:16px;align-items:start}
.d b{display:block;font-size:14px;margin-bottom:6px}.d img{display:block;width:var(--w);border-inline:1px solid #ccc}.d img:first-of-type{border-top:1px solid #ccc}.d img:last-child{border-bottom:1px solid #ccc}
ul{margin:14px 0 0;padding-left:20px;max-width:1200px}.par>ul,.par>p{contain:inline-size}.ok{color:#1c6b3c}.m{color:#5b5d66;font-size:14px;margin:8px 0 0}</style><h1>${esc(cab)}</h1>${Object.entries(res).map(([f, r]) => `${r.web.length ? `<section class="par"><h2>${titulo(f)} · la web entera</h2>${lista(r.web)}</section>` : ''}${r.pares.map((p) => `<section class="par" data-f="${f}" data-n="${p.a.n}" style="--w:${FORMATOS[f][0] > 700 ? 680 : 390}px"><h2>${titulo(f)} · sección ${p.a.n}${p.b.n === p.a.n ? '' : ` ↔ ${p.b.n}`}</h2><div class="d"><div><b>Referencia</b>${img(p.a, dirA)}</div><div><b>La tuya</b>${img(p.b, dirB)}</div></div>${r.web.length ? '' : lista(p.dif)}</section>`).join('')}`).join('')}</html>`;
}

/** Fichas + carpetas de sus capturas → informe, página e imágenes por par en `dir`. */
export async function escribir(res, { dirA, dirB, dir, cab }) {
  for (const f of Object.keys(res)) if (!res[f].pares.every((p) => p.a.capturas.concat(p.b.capturas).length)) throw new Error('Faltan capturas: vuelve a medir la referencia');
  const html = join(dir, 'comparacion.html'); writeFileSync(html, pagina(res, dirA, dirB, cab));
  const nav = await chromium.launch(); try {
    const p = await nav.newPage({ viewport: { width: 1480, height: 900 } }); await p.goto(pathToFileURL(html).href, { waitUntil: 'load' });
    for (const s of await p.locator('.par[data-f]').all()) await s.screenshot({ path: join(dir, `par-${await s.getAttribute('data-f')}-${(await s.getAttribute('data-n')).padStart(2, '0')}.png`) });
  } finally { await nav.close(); }
  const L = [`# ${cab}`, ''];
  for (const [f, r] of Object.entries(res)) {
    L.push(`## ${titulo(f)}`, '', ...r.avisos.map((a) => `- ⚠ ${a}`));
    for (const [t, dif] of [...(r.web.length ? [['La web entera', r.web]] : []), ...r.pares.map((p) => [`Sección ${p.a.n} · ${p.a.que}`, p.dif])]) { if (!dif.length) continue; L.push(`- **${t}**`, ...dif.map((d) => `  - ${d.marca ? '(marca) ' : ''}${linea(d)}`)); }
    if (![r.web, ...r.pares.map((p) => p.dif)].flat().length) L.push('- Sin diferencias medibles.'); L.push('');
  }
  writeFileSync(join(dir, 'informe.md'), L.join('\n')); return L.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), [refe, mia] = args.filter((a) => !a.startsWith('--')), parecido = opcion(args, 'parecido') || 'replica', formatos = opcion(args, 'formatos')?.split(',');
  const pares = opcion(args, 'pares')?.split(',').map((p) => p.split(':').map(Number));
  if (!refe || !mia || !['replica', 'fiel', 'exacta'].includes(parecido) || formatos?.some((f) => !FORMATOS[f]) || pares?.some((p) => p.length !== 2 || p.some((n) => !(n > 0)))) { console.error('Uso: node herramientas/comparar-referencia.mjs <ficha.json | URL | pagina.html> <tuya> [--parecido=replica|fiel|exacta] [--pares=1:1,2:3] [--acabado=foto:dibujo] [--formatos=ordenador,movil] [--desde-cero]'); process.exit(1); }
  const nombre = aSlug(opcion(args, 'nombre') || `${basename(dirname(resolve(mia)))}-${basename(mia).replace(/\.\w+$/, '')}`), dir = carpetaPrivada(join(SALIDA, 'comparaciones', nombre)), cuenta = join(dir, 'vueltas.json');
  if (args.includes('--desde-cero')) rmSync(cuenta, { force: true });
  const antes = existsSync(cuenta) ? JSON.parse(readFileSync(cuenta, 'utf8')) : [];
  if (antes.length >= MAX_VUELTAS) { console.error(`Ya van ${MAX_VUELTAS} vueltas (diferencias: ${antes.join(' → ')}). Enséñale al usuario ${join(dir, 'comparacion.html')} y, si quiere seguir, repite con --desde-cero.`); process.exit(1); }
  const abiertas = [];
  const trae = async (x, sub, puerto) => { if (x.endsWith('.json')) return { ficha: JSON.parse(readFileSync(x, 'utf8')), d: dirname(resolve(x)) }; const f = await abrirFuente(x, opcion(args, 'raiz'), puerto); abiertas.push(f); const d = join(dir, sub); return { ficha: await medir(f.url, { formatos, dir: d }), d }; };
  try {
    mkdirSync(dir, { recursive: true }); const acabados = leerAcabado(opcion(args, 'acabado'));
    const A = await trae(refe, 'referencia', 4192), B = await trae(mia, 'tuya', 4193); // una detrás de otra: los tiempos se miden sin otra web a la vez
    const res = comparar(A.ficha, B.ficha, { parecido, pares, acabados }), n = contar(res), vuelta = antes.length + 1;
    console.log(await escribir(res, { dirA: A.d, dirB: B.d, dir, cab: `Comparación con ${A.ficha.nombre} · parecido «${parecido}» · vuelta ${vuelta} de ${MAX_VUELTAS}` }));
    if (preguntas(res)) { console.log(`Comparación a medias: mira las imágenes de ${dir} y repite con --acabado=referencia:tuya (foto, 3d o dibujo). No cuenta como vuelta.`); process.exitCode = 2; } else {
      writeFileSync(cuenta, JSON.stringify([...antes, n]));
      console.log(`${n} diferencia(s) que corregir${antes.length ? ` (antes ${antes.at(-1)})` : ''} · imágenes en ${dir}`);
      if (vuelta === MAX_VUELTAS) console.log('Es la última vuelta: enséñaselo al usuario antes de seguir.');
    }
  } catch (e) { console.error(`✗ ${e.message.split('\n')[0]}`); process.exitCode = 1; } finally { abiertas.forEach((f) => f.cerrar()); }
}

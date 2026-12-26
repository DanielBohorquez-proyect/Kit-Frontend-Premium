#!/usr/bin/env node
// Prueba de medir-referencia y comparar-referencia (tras tocar cualquiera de las dos). Unos 30 s; necesita Internet (GSAP por CDN).
// Una página de la galería contra una copia idéntica (0 diferencias) y contra otra con la letra, el color, un espacio y la duración
// de una animación cambiados a propósito (las cuatro, en ordenador y móvil). Uso: node herramientas/probar-referencia.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ajustarCurva, carpetaPrivada, curvaCss, medir, queCambia, resumirMovimiento } from './medir-referencia.mjs';
import { comparar, compararSeccion, contar, escribir, leerAcabado, preguntas } from './comparar-referencia.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = resolve(AQUI, '..', 'plantilla'), SALIDA = join(AQUI, 'salida', 'comparaciones', '_prueba');
const TIPO = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const CAMBIOS = '<style>h1{font-family:Georgia,serif!important}.pie{background:#1f3d7a!important;padding-top:260px!important}:root{--m-dur-m:1.8s!important}</style></head>';

// Lo que no necesita navegador
assert.equal(ajustarCurva(Array.from({ length: 30 }, (_, i) => [i / 29, 1 - (1 - i / 29) ** 4])).curva, 'power3.out');
assert.equal(curvaCss('linear').curva, 'lineal');
// GSAP escribe translate3d mientras anima y translate al acabar: la curva sale igual
const pasoAPaso = Array.from({ length: 21 }, (_, i) => [i * 16, i < 20 ? `translate3d(0px, ${10 * (1 - i / 20) ** 2}px, 0px)` : 'translate(0px, 0px)', 1]);
assert.equal(resumirMovimiento({ js: [{ sec: 0, sel: 'p', vivo: true, props: { transform: pasoAPaso } }], css: [] })[0].curva, 'power1.out');
assert.deepEqual(queCambia('transform', 'translate3d(0px, 28px, 0px)', 'translate(0px, 0px)'), [{ que: 'desplazamiento vertical', distancia: 28, unidad: 'px' }]);
assert.throws(() => carpetaPrivada(join(RAIZ, 'galeria')), /público/);

// Foto frente a dibujo: si no se contesta, queda la pregunta; contestada, distinto acabado es una diferencia e igual no lo es
const conFoto = { web: { ordenador: { secciones: [{ medios: { fotos: 1 }, movimiento: [] }] } } }, acaba = (t) => comparar(conFoto, conFoto, { acabados: leerAcabado(t) });
assert.equal(preguntas(acaba('')), 1); assert.equal(contar(acaba('foto:foto')), 0); assert.equal(contar(acaba('1=foto:dibujo')), 1); assert.equal(preguntas(acaba('foto:dibujo')), 0); assert.throws(() => leerAcabado('foto:cuadro'), /referencia:tuya/);

const srv = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), f = resolve(RAIZ, '.' + decodeURIComponent(u.pathname));
  try { if (!f.startsWith(RAIZ + sep)) throw 0; let d = await readFile(f); if (u.searchParams.has('cambiada')) d = d.toString().replace('</head>', CAMBIOS); r.writeHead(200, { 'content-type': TIPO[extname(f)] || 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${srv.address().port}/galeria/logo.html`, mide = (q, d) => medir(url + q, { dir: join(SALIDA, d) });
let fallos = 0; const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fallos++; };
try {
  const base = await mide('', 'base'), copia = await mide('?copia', 'copia'), otra = await mide('?cambiada', 'cambiada');
  const igual = comparar(base, copia, { parecido: 'exacta' }), dif = comparar(base, otra, { parecido: 'exacta' });
  const todas = (r, f) => [...r[f].web, ...r[f].pares.flatMap((p) => p.dif)];
  console.log(await escribir(dif, { dirA: join(SALIDA, 'base'), dirB: join(SALIDA, 'cambiada'), dir: SALIDA, cab: 'Prueba: copia con cuatro cambios' }));
  for (const f of ['ordenador', 'movil']) {
    const i = todas(igual, f), d = todas(dif, f); console.log(`■ ${f}`);
    ok(!i.length, `copia idéntica: ninguna diferencia ${i.map((x) => `${x.que}: ${x.antes} → ${x.ahora}`).join(' · ')}`);
    for (const [n, re] of [['letra', /^letra del titular$/], ['color', /^color de fondo$/], ['espacio', /^aire de arriba$/], ['duración', /^duración de la animación .*opacidad/]]) ok(d.some((x) => re.test(x.que)), `encuentra el cambio de ${n}`);
  }
  // En una réplica adaptada, la letra y el color son de la marca: se apuntan, no cuentan
  const s = base.web.ordenador.secciones[1], r = compararSeccion(s, { ...s, fondo: '#1f3d7a' }, { marca: true }); ok(r.length === 1 && r[0].marca, 'réplica: el color de marca no cuenta como fallo');
  ok(contar(comparar(base, otra)) < contar(dif), 'réplica: cuenta menos diferencias que exacta');
} finally { srv.close(); }
console.log(fallos ? `\n✗ ${fallos} fallo(s)` : '\n✓ Todo bien'); process.exit(fallos ? 1 : 0);

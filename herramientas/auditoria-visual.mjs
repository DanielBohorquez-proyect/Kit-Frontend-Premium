#!/usr/bin/env node
// Auditoría visual exhaustiva: TODAS las páginas de una web × muchos tamaños (móvil, iPad vertical/horizontal, Safari, ordenador).
// Mide lo que las capturas no dejan ver de un vistazo: líneas de títulos, palabras o signos sueltos, botones partidos o
// desbordados, texto recortado, solapes de texto, scroll horizontal e imágenes deformadas.
// Uso: node herramientas/auditoria-visual.mjs <carpeta-web> [--paginas=a.html,b.html] [--formatos=movil,movil-horizontal,ipad-vertical,ipad-horizontal,ordenador] [--tamanos=390x844,1180x820] [--webkit] [--capturas] [--sin-interaccion]
// Además: alturas desiguales en una fila, huecos grandes entre secciones, fotos redondas frágiles en Safari, y en todos los tamaños
// pruebas de interacción (giro de pantalla, enlaces internos #ancla, menú abierto con un toque, botones tapados por otra capa).
// Cada fallo que caza está puesto a propósito en probar-vigilancia.mjs o lo estuvo en una web real; el vídeo de verdad, en probar-movil.mjs.
// Salida: herramientas/salida/<cliente>/auditoria[-webkit]/informe.md + informe.json (+ recortes PNG de cada hallazgo con --capturas)
// Código de salida 1 si hay errores. Un elemento se excluye con data-auditoria="ignorar".
import { chromium, webkit } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile, readdir } from 'node:fs/promises';
import { resolve, dirname, basename, extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const carpeta = args.find((a) => !a.startsWith('--'));
if (!carpeta) { console.error('Uso: node herramientas/auditoria-visual.mjs <carpeta-web> [--paginas=…] [--tamanos=…] [--webkit] [--capturas]'); process.exit(1); }
const dirSitio = resolve(carpeta);
const enWebkit = args.includes('--webkit');
const capturas = args.includes('--capturas');
// Giro (vertical táctil), enlaces internos y menú tocado; --sin-interaccion para solo medir
const INTERACCION = args.includes('--sin-interaccion') ? [] : null; // null = en todos los tamaños
// Móviles (Safari del iPhone con barras: 390×664), iPad vertical (Safari del iPad de 10,2" con pestañas: 810×970) y horizontal
// (Safari del iPad: 1180×740), portátil y monitor
// --formatos=movil,ipad-vertical,… audita solo los formatos que toca el cambio (se puede combinar con --paginas)
const FORMATOS = { movil: '375x667,390x664,390x844,430x932', 'movil-horizontal': '667x375,844x390,932x430', 'ipad-vertical': '810x970,820x1180,1024x1366', 'ipad-horizontal': '1180x740,1180x820,1366x1024', ordenador: '1440x900,1920x1080' };
const malos = opt('formatos')?.split(',').filter((f) => !FORMATOS[f]);
if (malos?.length) { console.error(`Formato desconocido: ${malos.join(', ')}. Válidos: ${Object.keys(FORMATOS).join(', ')}`); process.exit(1); }
const TAMANOS = (opt('tamanos') || opt('formatos')?.split(',').map((f) => FORMATOS[f]).join(',') || Object.values(FORMATOS).join(','))
  .split(',').map((t) => t.split('x').map(Number));
const paginas = opt('paginas')?.split(',') || (await readdir(dirSitio)).filter((f) => f.endsWith('.html') && !/^(client-original|_)/.test(f)).sort();

// ---------- Servidor estático (WebKit en Windows bloquea algunos puertos: 4185 funciona) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const servidor = createServer(async (req, res) => {
  try {
    const ruta = resolve(dirSitio, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!ruta.startsWith(dirSitio + sep)) { res.writeHead(403).end(); return; }
    if (!(await stat(ruta)).isFile()) throw 0;
    res.writeHead(200, { 'Content-Type': MIME[extname(ruta).toLowerCase()] || 'application/octet-stream' }).end(await readFile(ruta));
  } catch { res.writeHead(404).end('404'); }
});
await new Promise((r, f) => servidor.once('error', f).listen(+(opt('puerto') || (enWebkit ? 4185 : 0)), '127.0.0.1', r));
const base = `http://127.0.0.1:${servidor.address().port}/`;

const cliente = basename(dirSitio).toLowerCase() === 'frontend' ? basename(dirname(dirSitio)) : basename(dirSitio);
const dirSalida = join(RAIZ_KIT, 'herramientas', 'salida', cliente, 'auditoria' + (enWebkit ? '-webkit' : ''));
await mkdir(dirSalida, { recursive: true });

// ---------- Lo que se mide dentro de la página (sin transformaciones: las apariciones a medias no cuentan) ----------
function auditar() {
  const vw = innerWidth, movil = vw < 768, hallazgos = [];
  const visible = (el) => { if (!el.getClientRects().length) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || el.closest('[inert], [aria-hidden="true"], [data-auditoria="ignorar"], [hidden]')) return false; const d = el.closest('details'); return !d || d.open || !!el.closest('summary'); };
  const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + '#' + el.id; if (el.classList.length) s += '.' + [...el.classList].slice(0, 2).join('.'); const p = el.closest('[id], section'); return (p && p !== el ? (p.id ? '#' + p.id : p.tagName.toLowerCase() + (p.className ? '.' + String(p.className).split(' ')[0] : '')) + ' ' : '') + s; };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const nota = (tipo, gravedad, el, detalle) => { const r = el.getBoundingClientRect(); hallazgos.push({ tipo, gravedad, selector: sel(el), texto: texto(el).slice(0, 90), detalle, caja: { x: r.left, y: r.top + scrollY, w: r.width, h: r.height } }); };
  // Palabras de un elemento agrupadas por línea (Range sobre cada palabra; vale con SplitText y con <em>/<br>)
  const lineas = (el) => {
    const pal = [], rg = document.createRange(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (n.parentElement.closest('[aria-hidden="true"], .sr-only, .visually-hidden')) continue;
      for (const m of n.data.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const r = rg.getClientRects()[0]; if (r && r.width) pal.push({ t: m[0], top: r.top, h: r.height }); }
    }
    const res = [];
    for (const p of pal) { const u = res.at(-1); if (u && p.top < u.top + u.h * 0.5) u.p.push(p.t); else res.push({ top: p.top, h: p.h, p: [p.t] }); }
    return res.map((l) => l.p);
  };
  // 1. Títulos: h1 ≤ 3 líneas; h2 ≤ 2 (≥ 768 px) o ≤ 3 (móvil); h3 ≤ 3; sin palabra corta ni signo sueltos al final
  for (const el of document.querySelectorAll('main h1, main h2, main h3, footer h2')) {
    if (!visible(el) || !texto(el)) continue;
    const ls = lineas(el), n = ls.length, tag = el.tagName.toLowerCase();
    const max = tag === 'h1' ? 3 : tag === 'h2' ? (movil ? 3 : 2) : 3;
    if (n > max) nota('titulo-lineas', tag === 'h3' && n === 4 ? 'aviso' : 'error', el, `${tag} en ${n} líneas (máx. ${max}): ${ls.map((l) => l.join(' ')).join(' / ')}`);
    // Holgura: Safari real (y otras fuentes de sistema) ocupa algo más; un título que cabe justo salta de línea en el dispositivo
    else if (tag !== 'h3') {
      const antes = el.style.fontSize; el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * 1.04 + 'px';
      const n2 = lineas(el).length; el.style.fontSize = antes;
      if (n2 > max) nota('titulo-justo', 'error', el, `${tag} cabe en ${n} líneas pero muy justo: con un 4 % más de letra pasa a ${n2} (en Safari real ocurre)`);
    }
    if (el.scrollWidth > el.clientWidth + 2) nota('titulo-desborda', 'error', el, `el texto se sale de su caja (${el.scrollWidth} > ${el.clientWidth} px): palabra o frase sin cortar demasiado ancha`);
    const ult = ls.at(-1);
    if (n >= 2 && ult.length === 1 && (/^[^\p{L}\p{N}]+$/u.test(ult[0]) || ult[0].replace(/[^\p{L}\p{N}]/gu, '').length <= 6)) nota('titulo-huerfana', tag === 'h3' ? 'aviso' : 'error', el, `última línea sola: «${ult[0]}»`);
  }
  // 1b. Títulos cuya división en líneas por JS (SplitText) no coincidía con la del navegador (la web la marca y la deshace)
  for (const el of document.querySelectorAll('[data-split-revertido]')) nota('split-revertido', 'aviso', el, `líneas del JS distintas de las del navegador: ${el.dataset.splitRevertido}`);
  // 2. Entradillas y descripciones de portada: sin signo suelto
  for (const el of document.querySelectorAll('main :is(.lead, [class*="__lead"], p)')) {
    if (!visible(el)) continue; const ls = lineas(el), ult = ls.at(-1);
    if (ls.length >= 2 && ult.length === 1 && /^[^\p{L}\p{N}]+$/u.test(ult[0])) nota('texto-signo-suelto', 'aviso', el, `signo solo en la última línea: «${ult[0]}»`);
  }
  // 3. Botones: texto en más de 2 líneas, o que se sale del botón
  for (const el of document.querySelectorAll('.btn, button, [role="button"], input[type="submit"]')) {
    if (!visible(el) || el.closest('[data-auditoria="ignorar"]')) continue;
    const r = el.getBoundingClientRect(); if (r.width < 24) continue;
    const n = lineas(el).length;
    if (n > 2) nota('boton-lineas', 'error', el, `texto del botón en ${n} líneas`);
    else if (n === 2 && r.width < vw * 0.6) nota('boton-lineas', 'aviso', el, 'texto del botón en 2 líneas');
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX !== 'visible') nota('boton-desborda', 'error', el, `el texto no cabe (${el.scrollWidth} > ${el.clientWidth} px)`);
  }
  // 4. Scroll horizontal de la página y elementos que se salen por los lados sin un contenedor que los recorte
  const docW = document.documentElement.scrollWidth;
  if (docW > vw + 1) hallazgos.push({ tipo: 'scroll-horizontal', gravedad: 'error', selector: 'html', texto: '', detalle: `la página mide ${docW} px de ancho en ${vw}` });
  const recorta = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') return true; } return false; };
  let fuera = 0;
  for (const el of document.querySelectorAll('main :is(h1, h2, h3, p, li, .btn, img, figure, .card)')) {
    if (fuera >= 6 || !visible(el)) continue; const r = el.getBoundingClientRect();
    if ((r.right > vw + 2 || r.left < -2) && r.width < vw * 3 && !recorta(el) && getComputedStyle(el).position !== 'fixed') { fuera++; nota('se-sale', 'error', el, `se sale de la pantalla (izq. ${Math.round(r.left)}, der. ${Math.round(r.right)} de ${vw})`); }
  }
  // 5. Texto recortado por su propia caja (palabra larga en una tarjeta estrecha, altura fija…)
  for (const el of document.querySelectorAll('main :is(h1, h2, h3, h4, p, li, a, label, span, strong)')) {
    if (!visible(el) || el.closest('.sl-mask, [class*="marquee"], [class*="cinta"], .sr-only, .visually-hidden, .screen-reader-text')) continue;
    const cs = getComputedStyle(el); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
    if ([...el.querySelectorAll('*')].some((d) => /absolute|fixed/.test(getComputedStyle(d).position))) continue; // decoración que sobresale a propósito
    if (cs.textOverflow === 'ellipsis' || cs.display === 'inline' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')) continue; // recortes con «…» a propósito
    if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 4 && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll' && el.clientHeight > 0 && texto(el).length > 2 && el.scrollHeight - el.clientHeight > 0.6 * parseFloat(cs.fontSize))
      nota('texto-recortado', 'aviso', el, `contenido ${el.scrollWidth}×${el.scrollHeight} en caja ${el.clientWidth}×${el.clientHeight}`);
  }
  // 6. Solapes entre bloques de texto distintos (no anidados) dentro de la misma sección
  const bloques = [...document.querySelectorAll('main :is(h1, h2, h3, p, li, .btn, label)')].filter((el) => visible(el) && texto(el) && !el.closest('[data-auditoria="solape-ok"]'))
    .map((el) => ({ el, r: el.getBoundingClientRect() })).filter((b) => b.r.width > 0);
  let solapes = 0;
  for (let i = 0; i < bloques.length && solapes < 8; i++) for (let j = i + 1; j < bloques.length && solapes < 8; j++) {
    const a = bloques[i], b = bloques[j]; if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    if (b.r.top > a.r.bottom + 400) break;
    const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ix > 6 && iy > 6 && getComputedStyle(a.el).position !== 'absolute' && getComputedStyle(b.el).position !== 'absolute') { solapes++; nota('solape', 'aviso', a.el, `se pisa con ${sel(b.el)} («${texto(b.el).slice(0, 40)}») ${Math.round(ix)}×${Math.round(iy)} px`); }
  }
  // 7. Imágenes deformadas (sin object-fit y con otra proporción que el original)
  for (const img of document.querySelectorAll('main img')) {
    if (!visible(img) || !img.naturalWidth) continue; const r = img.getBoundingClientRect(), cs = getComputedStyle(img);
    if (cs.objectFit !== 'fill' || r.width < 20 || r.height < 20) continue;
    const d = Math.abs(r.width / r.height - img.naturalWidth / img.naturalHeight) / (img.naturalWidth / img.naturalHeight);
    if (d > 0.04) nota('imagen-deformada', 'error', img, `proporción ${(r.width / r.height).toFixed(2)} y el original ${(img.naturalWidth / img.naturalHeight).toFixed(2)}`);
  }
  // 8. Tarjetas de una misma fila con alturas muy distintas (mismo contenedor, misma clase, misma altura de arranque)
  for (const cont of document.querySelectorAll('main *')) {
    const cs = getComputedStyle(cont); if (!/grid|flex/.test(cs.display) || cont.children.length < 2) continue;
    const hijos = [...cont.children].filter((c) => { if (!visible(c) || !c.classList.length) return false; const k = getComputedStyle(c); return k.position !== 'absolute' && !/span [2-9]/.test(k.gridRowEnd + ' ' + k.gridRowStart) && !(parseInt(k.gridRowEnd) - parseInt(k.gridRowStart) > 1); }); // una pieza que ocupa varias filas (mosaico) es más alta a propósito
    const filas = new Map();
    for (const c of hijos) { const r = c.getBoundingClientRect(); if (r.width < 120 || r.height < 60) continue; const k = Math.round(r.top / 4) + '|' + c.classList[0]; (filas.get(k) || filas.set(k, []).get(k)).push({ c, h: r.height }); }
    for (const fila of filas.values()) {
      if (fila.length < 2) continue; const hs = fila.map((f) => f.h), mx = Math.max(...hs), mn = Math.min(...hs);
      if (mx - mn > 24 && mx / mn > 1.15) nota('alturas-desiguales', 'aviso', fila[0].c, `${fila.length} piezas en la misma fila miden de ${Math.round(mn)} a ${Math.round(mx)} px`);
    }
  }
  // 9. Foto redonda con anillos (box-shadow) dentro de una pieza que aparece animada: Safari la pinta a veces cuadrada
  for (const img of document.querySelectorAll('main img')) {
    if (!visible(img)) continue; const cs = getComputedStyle(img);
    if (cs.boxShadow !== 'none' && (cs.borderRadius.includes('%') ? parseFloat(cs.borderRadius) >= 40 : parseFloat(cs.borderRadius) >= img.getBoundingClientRect().width * 0.4) && cs.clipPath === 'none' && img.closest('[data-reveal], [style*="transform"]'))
      nota('foto-redonda-safari', 'aviso', img, 'box-shadow + border-radius en una imagen animada: poner los anillos en un contenedor y clip-path:circle() en la foto');
  }
  // 10. Huecos vacíos entre secciones (contenido a contenido): más de un tercio de pantalla sin nada
  const zonas = [...document.querySelectorAll('main > section, main > div > section')].filter(visible).map((s) => {
    const rs = [...s.querySelectorAll('h1, h2, h3, h4, p, li, img, svg, a, button, figure, video, canvas, iframe, summary, label, blockquote, table, dl')].filter(visible).map((e) => e.getBoundingClientRect()).filter((r) => r.height > 2);
    return rs.length ? { s, top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)) } : null;
  }).filter(Boolean);
  for (let i = 1; i < zonas.length; i++) {
    if (zonas[i - 1].s.closest('.pin-spacer') || zonas[i - 1].s.parentElement?.classList.contains('pin-spacer')) continue; // el espacio de un pin se consume al hacer scroll
    const hueco = zonas[i].top - zonas[i - 1].bottom;
    if (hueco > Math.max(280, innerHeight * 0.36)) nota('hueco-grande', 'aviso', zonas[i].s, `${Math.round(hueco)} px vacíos desde la sección anterior (${Math.round(hueco / innerHeight * 100)} % de la pantalla)`);
  }
  // 11. Cabecera fija transparente arriba sobre una portada de otro color: el Safari nuevo tiñe su barra con el fondo de la cabecera
  //     (o, si no tiene, con el de la página) → franja blanca encima de una portada naranja y, al bajar, oscura
  const cab = [...document.querySelectorAll('header, .header')].find((e) => getComputedStyle(e).position === 'fixed' && visible(e));
  if (cab && scrollY < 5) {
    const rgba = (c) => (c.match(/[\d.]+/g) || []).map(Number), fc = rgba(getComputedStyle(cab).backgroundColor);
    const debajo = document.querySelector('main > section, main > div > section'), fd = debajo && rgba(getComputedStyle(debajo).backgroundColor), fb = rgba(getComputedStyle(document.body).backgroundColor);
    const distinto = (a, b) => a && b && a.length >= 3 && b.length >= 3 && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 60;
    if ((fc[3] ?? 1) < 0.5 && getComputedStyle(cab).backgroundImage === 'none' && fd && (fd[3] ?? 1) > 0.9 && distinto(fd, fb))
      nota('cabecera-barra-safari', 'error', cab, `cabecera transparente sobre una portada de ${getComputedStyle(debajo).backgroundColor} y página de ${getComputedStyle(document.body).backgroundColor}: en iPad/iPhone la barra de Safari sale de otro color (p. ej. blanca) y cambia al bajar. Dar a la cabecera el fondo sólido de la portada`);
  }
  // 12. Vídeo de fondo parado (aquí siempre: el vídeo se bloquea) sin una imagen encima: en iOS con el autoplay bloqueado se ve el botón de play
  for (const v of document.querySelectorAll('video[autoplay]')) {
    if (!v.getClientRects().length || getComputedStyle(v).visibility === 'hidden' || v.currentTime > 0.05) continue; // parado o «reproduciendo» sin avanzar
    const r = v.getBoundingClientRect();
    const encima = (i) => { const css = [i.style.cssText, v.style.cssText]; for (const e of [i, v]) e.style.setProperty('pointer-events', 'auto', 'important'); const capas = document.elementsFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); [i.style.cssText, v.style.cssText] = css; return !capas.includes(v) || (capas.includes(i) && capas.indexOf(i) < capas.indexOf(v)); }; // una foto DETRÁS del vídeo no tapa nada
    const tapa = [...v.parentElement.querySelectorAll('img, picture')].some((i) => { const q = i.getBoundingClientRect(); return getComputedStyle(i).opacity > 0.5 && encima(i) && q.left <= r.left + 2 && q.right >= r.right - 2 && q.top <= r.top + 2 && q.bottom >= r.bottom - 2; });
    if (!tapa) nota('video-boton-play', 'error', v, 'vídeo de fondo parado sin su poster encima: si iOS bloquea el autoplay (ahorro de batería) se ve parado con el botón de play, y el CSS ::-webkit-media-controls ya no lo oculta. Poner una <img> del poster encima hasta que el vídeo avance (currentTime > 0)');
  }
  // 13. Trazos discontinuos medidos en pantalla (non-scaling-stroke + pathLength + dasharray): Safari y Chrome los recolocan al escalar o girar → arcos que saltan
  for (const c of document.querySelectorAll('svg :is(circle, path, ellipse, rect, line, polyline)[pathLength]')) {
    const cs = getComputedStyle(c), svg = c.ownerSVGElement;
    if (cs.vectorEffect !== 'non-scaling-stroke' || cs.strokeDasharray === 'none' || !svg.getClientRects().length) continue;
    const gira = [svg, ...(function* () { let e = svg.parentElement; while (e && e !== document.body) { yield e; e = e.parentElement; } })()].some((e) => e.getAnimations().some((a) => a.effect?.getComputedTiming().iterations === Infinity));
    if (gira) { nota('trazo-salta', 'error', svg, 'trazo discontinuo con non-scaling-stroke + pathLength dentro de algo que gira: el trazo se mide en píxeles de pantalla y los arcos saltan de sitio. Usar vector-effect:none y dasharray en unidades del viewBox (sin pathLength)'); break; }
    // Aunque no gire: el dasharray «en unidades de pathLength» se mide en píxeles → un medidor a 0 enseña arcos (y crece con el tamaño)
    nota('trazo-pathlength', 'error', svg, 'trazo con non-scaling-stroke + pathLength + dasharray: el guion se mide en píxeles de pantalla, así que un anillo o medidor «vacío» enseña arcos (más cuanto más grande se pinta). Quitar non-scaling-stroke (grosor en unidades del viewBox, por tamaño) y ocultar el trazo a 0 (el remate redondeado pinta un punto)'); break;
  }
  // 15. Portada que no cabe en pantallas verticales: en móvil y en iPad vertical la portada ENTERA (título, entradilla, botones, cifras)
  //     debe verse sin bajar con las barras del navegador visibles (los tamaños 390×664 y 810×970 son Safari/Chrome con barras y pestañas).
  //     Alturas con 100svh (= pantalla con barras), no con 100vh ni vw; lo que mide el texto lo puede calcular el JS (p. ej. --bloque)
  const portada = document.querySelector('main > section, main > div > section');
  if (portada && innerHeight > innerWidth && vw <= 1366 && scrollY < 5) {
    const piezas = [...portada.querySelectorAll('h1, p, .btn, li, dd, dt')].filter((e) => visible(e) && texto(e) && getComputedStyle(e).position !== 'fixed');
    const fin = Math.max(0, ...piezas.map((e) => e.getBoundingClientRect().bottom));
    const ultima = piezas.find((e) => e.getBoundingClientRect().bottom === fin);
    if (ultima && fin > innerHeight + 2) nota('portada-no-cabe', 'error', ultima, `la portada acaba a ${Math.round(fin)} px y la pantalla visible mide ${innerHeight}: ${Math.round(fin - innerHeight)} px (p. ej. las cifras) quedan escondidos bajo la barra del navegador. Ajustar con 100svh: botones en una fila, menos aire, vídeo/imagen que ceda alto`);
  }
  // 16. iPad vertical (768–1366, una sola columna): textos con un tope de ancho pensado para la columna de ordenador (42ch, 24ch…) que se quedan
  //     en la mitad izquierda sin nada a su lado. Ampliar el tope solo en iPad vertical (~68ch para entradillas)
  if (innerHeight > innerWidth && vw >= 768 && vw <= 1366) {
    let encajonados = 0;
    for (const el of document.querySelectorAll('main :is(p, .lead, [class*="__lead"], [class*="__nota"])')) {
      if (encajonados >= 10 || !visible(el) || texto(el).length < 60 || el.closest('[data-auditoria="ignorar"], .card, [class*="tarjeta"], [class*="tesela"], form, figure, blockquote')) continue;
      const cs = getComputedStyle(el); if (cs.maxWidth === 'none' || cs.textAlign === 'center') continue;
      const sec = el.closest('section') || document.body, cont = sec.querySelector('.contenedor, .container') || sec;
      const cc = getComputedStyle(cont), cr = cont.getBoundingClientRect(), izq = cr.left + parseFloat(cc.paddingLeft), util = cr.width - parseFloat(cc.paddingLeft) - parseFloat(cc.paddingRight);
      const r = el.getBoundingClientRect(); if (r.right - izq > util * 0.62) continue;
      const alLado = [...sec.querySelectorAll('*')].some((o) => { if (o.contains(el) || el.contains(o)) return false; const q = o.getBoundingClientRect(); return q.width > 8 && q.height > 8 && q.left >= r.right - 2 && q.top < r.bottom - 4 && q.bottom > r.top + 4 && getComputedStyle(o).visibility !== 'hidden'; });
      if (!alLado) { encajonados++; nota('texto-encajonado', 'aviso', el, `en iPad vertical el texto ocupa ${Math.round(r.width)} de ${Math.round(util)} px (max-width ${cs.maxWidth}) y deja vacía la mitad derecha: ampliar su tope en (orientation:portrait) and (min-width:768px) and (max-width:1366px)`); }
    }
  }
  // 14. Decoración absoluta que no mide lo que pide su CSS (p. ej. width:118% recortado por una regla general svg{max-width:100%}): queda descentrada
  for (const d of document.querySelectorAll('svg[aria-hidden="true"]')) {
    const cs = getComputedStyle(d), p = d.parentElement;
    if (cs.position !== 'absolute' || !d.getClientRects().length || !p || cs.maxWidth === 'none') continue;
    const pr = p.getBoundingClientRect(), dr = d.getBoundingClientRect();
    const dx = Math.abs((dr.left + dr.right) / 2 - (pr.left + pr.right) / 2), dy = Math.abs((dr.top + dr.bottom) / 2 - (pr.top + pr.bottom) / 2);
    const [l, r, t, b] = [cs.left, cs.right, cs.top, cs.bottom].map(parseFloat);
    const quiere = l < 0 && Math.abs(l - r) < 2 && Math.abs(t - b) < 2; // inset negativo e igual por los lados = pensado para sobresalir centrado
    if (quiere && dr.width <= pr.width + 1 && (dx > 8 || dy > 8)) nota('decoracion-descentrada', 'error', d, `la decoración pide sobresalir por los dos lados pero mide ${Math.round(dr.width)} px (lo mismo que su contenedor) por max-width: queda ${Math.round(dx)} px descentrada. Añadir max-width:none`);
  }
  return hallazgos;
}

// ---------- Interacción: giro de pantalla, enlaces internos y menú tocado (lo que una medición estática no ve) ----------
async function interaccion(pg, w, h) {
  const res = [], nota = (tipo, gravedad, selector, texto, detalle) => res.push({ tipo, gravedad, selector, texto, detalle });
  const quieto = async () => { let a = -1; for (let i = 0; i < 25; i++) { await pg.waitForTimeout(200); const y = await pg.evaluate(() => scrollY); if (y === a) return; a = y; } };
  const tactil = w < 1400;
  // f) Vídeo de fondo con el autoplay rechazado (iOS en ahorro de batería, o el play() llegó antes de tener datos): la página debe reintentarlo
  const hayVideo = await pg.evaluate(() => [...document.querySelectorAll('video[autoplay]')].some((v) => v.getClientRects().length));
  await pg.waitForTimeout(2500); // sin tocar ni hacer scroll: solo cuentan los reintentos propios de la página
  if (hayVideo && (await pg.evaluate(() => window.__auditoriaPlays || 0)) < 2) nota('video-sin-reintento', 'error', 'video[autoplay]', '', 'si el primer play() falla (iPad/iPhone), el vídeo se queda parado con el botón de play hasta tocar o hacer scroll: reintentar al tener datos y con temporizadores, y ocultar el botón nativo');
  // a) Giro: el elemento que estaba arriba debe seguir a la vista tras girar y al volver
  if (tactil && h > w) for (const f of [0.35, 0.7]) {
    await pg.evaluate((f) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), f); await quieto(); await pg.waitForTimeout(400);
    // Lo que el usuario tiene arriba: el primer texto que asoma bajo la cabecera fija
    const id = await pg.evaluate(() => { const cab = [...document.querySelectorAll('header, .header')].find((e) => /fixed|sticky/.test(getComputedStyle(e).position)); const hh = cab ? Math.max(0, cab.getBoundingClientRect().bottom) : 0; const el = [...document.querySelectorAll('main :is(h1, h2, h3, p, li, figure, tr, dt, dd)')].find((e) => e.getClientRects().length && e.getBoundingClientRect().bottom > hh + 8); if (!el) return null; el.dataset.auditoriaGiro = '1'; return el.textContent.trim().slice(0, 60); });
    if (!id) continue;
    const aLaVista = () => pg.evaluate(() => { const el = document.querySelector('[data-auditoria-giro]'); const r = el.getBoundingClientRect(); return r.bottom > -120 && r.top < innerHeight; }); // tolera una línea por encima (la etiqueta sobre un título)
    await pg.setViewportSize({ width: h, height: w }); await pg.waitForTimeout(1800);
    const girado = await aLaVista();
    await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(1800);
    const vuelta = await aLaVista();
    await pg.evaluate(() => document.querySelector('[data-auditoria-giro]')?.removeAttribute('data-auditoria-giro'));
    if (!girado || !vuelta) nota('giro-pierde-sitio', 'error', `scroll ${Math.round(f * 100)} %`, id, `al girar la pantalla ${!girado ? 'en horizontal' : 'al volver a vertical'} ya no se ve lo que estaba arriba: salta a otro apartado`);
  }
  // b) Enlaces internos (#ancla): el destino debe quedar arriba y a la vista, no a media pantalla ni pasado
  // Anclas: un tamaño de cada tipo basta (móvil, iPad vertical, iPad horizontal, ordenador); recorrerlas en los 11 duplicaba el tiempo
  const anclas = !['390x844', '820x1180', '1180x820', '1440x900'].includes(`${w}x${h}`) ? [] : await pg.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="#"]')].filter((a) => a.getClientRects().length && !a.closest('[inert], #menu, nav, footer') && a.pathname === location.pathname && a.hash.length > 1 && document.getElementById(a.hash.slice(1))).map((a) => a.hash))].slice(0, 6));
  for (const hash of anclas) {
    await pg.evaluate(() => scrollTo(0, 0)); await quieto();
    await pg.evaluate((hash) => [...document.querySelectorAll(`a[href*="${hash}"]`)].find((a) => a.getClientRects().length && a.hash === hash && a.pathname === location.pathname)?.click(), hash);
    await pg.waitForTimeout(300); await quieto(); await pg.waitForTimeout(500);
    const r = await pg.evaluate((hash) => { const el = document.getElementById(hash.slice(1)); const b = el.getBoundingClientRect(); const cab = [...document.querySelectorAll('header, .header')].find((e) => getComputedStyle(e).position === 'fixed' || getComputedStyle(e).position === 'sticky'); const hh = cab && cab.getBoundingClientRect().bottom > 0 ? cab.getBoundingClientRect().bottom : 0; return { top: Math.round(b.top), bottom: Math.round(b.bottom), vh: innerHeight, hh: Math.round(hh) }; }, hash);
    if (r.top > r.vh * 0.45 || r.bottom < 40) nota('ancla-fuera', 'error', hash, '', `al pulsar el enlace el destino queda fuera (arriba en ${r.top} px, abajo en ${r.bottom} px, pantalla ${r.vh})`);
    else if (r.top > r.hh + 140) nota('ancla-baja', 'aviso', hash, '', `el destino queda ${r.top - r.hh} px por debajo de la cabecera: hay que bajar para verlo`);
  }
  // c) Menú abierto con un toque: sin anillo de foco visible (en Safari se ve como un recuadro)
  if (tactil) {
    const boton = await pg.evaluate(() => { const b = [...document.querySelectorAll('header button[aria-expanded], .header button[aria-expanded], button[aria-controls]')].find((e) => e.getClientRects().length); if (!b) return null; b.dataset.auditoriaMenu = '1'; return true; });
    if (boton) {
      await pg.evaluate(() => scrollTo(0, 0)); await quieto();
      const tocado = await pg.tap('[data-auditoria-menu]', { timeout: 4000 }).then(() => true, () => pg.click('[data-auditoria-menu]', { timeout: 4000 }).then(() => true, () => false));
      if (!tocado) { nota('menu-no-pulsable', 'error', 'menú', '', 'el botón del menú está tapado por otro elemento o no responde'); return res; }
      await pg.waitForTimeout(1000);
      // Un toque no enfoca nada en Safari: si el foco acaba en otro elemento, lo ha movido el JS y Safari le pinta el anillo (Chromium no siempre)
      const foco = await pg.evaluate(() => { const a = document.activeElement; if (!a || a === document.body || a.dataset.auditoriaMenu) return null; return a.tagName.toLowerCase() + ' «' + a.textContent.trim().slice(0, 30) + '»'; });
      if (foco) nota('foco-tras-toque', 'error', 'menú', foco, 'al abrir el menú con un toque el JS mueve el foco y Safari dibuja un recuadro: mover el foco solo si se abre con teclado (event.detail === 0)');
      await pg.tap('[data-auditoria-menu]', { timeout: 4000 }).catch(() => {});
    }
  }
  // h) Botones y enlaces tapados por otra capa (un fondo fijo que llega hasta el pie, una sección solapada): se ven, pero no se pueden pulsar
  if (['390x844', '820x1180', '1180x820', '1440x900'].includes(`${w}x${h}`)) {
    const tapados = await pg.evaluate(async () => {
      const res = [], nombre = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList.length ? '.' + e.classList[0] : '');
      const es = [...document.querySelectorAll('main :is(.btn, button, a[href]), footer a[href]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && !e.disabled && !e.closest('[inert], [aria-hidden="true"], [data-auditoria="ignorar"], .sr-only'));
      for (const e of [...es.slice(0, 25), ...es.slice(25).slice(-10)]) { // los primeros y los últimos: el final de la página es donde más pasa
        e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = e.getClientRects()[0], x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width < 4 || x < 0 || x > innerWidth || y < 0 || y > innerHeight) continue;
        const q = document.elementFromPoint(x, y); if (!q || q.contains(e) || e.contains(q) || q.closest('header, .header, dialog, .cookies, #cookies, [data-cargador]') || q.closest('a[href]')?.href === (e.href || 0)) continue;
        if (!e.closest('[data-reveal]')) { let o = 1; for (let a = e; a; a = a.parentElement) o *= +getComputedStyle(a).opacity; if (o < 0.05) continue; } // paso de una escena que aún no toca
        res.push([nombre(e), e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), nombre(q)]);
      }
      return res;
    });
    for (const [sel, txt, capa] of tapados.slice(0, 6)) nota('boton-tapado', 'error', sel, txt, `se ve, pero al tocarlo responde ${capa}, que está encima: darle a su bloque position:relative y z-index, o pointer-events:none a la capa`);
  }
  // g) Enlace del pie a otra página: la nueva debe abrirse ARRIBA (no a media página ni en su pie)
  if (['390x844', '820x1180', '1180x820', '1440x900'].includes(`${w}x${h}`)) {
    const destino = await pg.evaluate(() => { const a = [...document.querySelectorAll('footer a[href]')].find((a) => a.getClientRects().length && a.origin === location.origin && a.pathname !== location.pathname && !a.hash); if (!a) return null; a.dataset.auditoriaPie = '1'; return a.getAttribute('href'); });
    if (destino) {
      await pg.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await quieto();
      await Promise.all([pg.waitForNavigation({ timeout: 15000 }).catch(() => {}), pg.click('[data-auditoria-pie]', { timeout: 4000 }).catch(() => {})]);
      await pg.waitForTimeout(1800);
      const y = await pg.evaluate(() => scrollY);
      if (y > 40) nota('pie-no-abre-arriba', 'error', `footer a[href="${destino}"]`, '', `la página enlazada desde el pie se abre con ${Math.round(y)} px de scroll: debe empezar arriba`);
      await pg.goBack({ timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(800);
    }
  }
  // d) Cabecera al empezar a bajar: si el texto cambia de color al instante y el fondo con transición, se ve un instante mal (p. ej. blanca y luego oscura)
  await pg.evaluate(() => scrollTo(0, 0)); await quieto(); await pg.waitForTimeout(300);
  const colorAntes = await pg.evaluate(() => { const c = document.querySelector('header, .header'); return c && getComputedStyle(c).color; });
  if (colorAntes) {
    await pg.evaluate(() => scrollTo(0, 90)); await pg.waitForTimeout(60);
    const c = await pg.evaluate((antes) => { const el = document.querySelector('header, .header'); const an = el.getAnimations(); return { cambia: getComputedStyle(el).color !== antes, fondo: an.some((a) => /background/.test(a.transitionProperty || '')), color: an.some((a) => a.transitionProperty === 'color') }; }, colorAntes);
    if (c.cambia && c.fondo && !c.color) nota('cabecera-parpadea', 'error', 'header', '', 'al bajar, el texto/logo de la cabecera cambia al instante pero el fondo entra con transición: durante ese tiempo se ve con el color equivocado (iPad/Safari lo hace muy visible)');
  }
  // e) Animaciones continuas (giro infinito con un trazo que se dibuja): bajar y volver a subir no debe reiniciarlas ni redibujarlas desde otro punto
  const continuas = await pg.evaluate(() => [...new Set(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity && a.effect.target?.closest?.('main')).map((a) => a.effect.target))].slice(0, 6).map((el, i) => { el.dataset.auditoriaContinua = i; return i; }));
  for (const i of continuas) {
    const sel = `[data-auditoria-continua="${i}"]`;
    const estado = () => pg.evaluate((sel) => { const el = document.querySelector(sel); return { trazo: [...el.querySelectorAll('circle, path')].map((c) => parseFloat(getComputedStyle(c).strokeDashoffset) || 0), t: el.getAnimations().map((a) => a.currentTime) }; }, sel);
    await pg.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel); await quieto(); await pg.waitForTimeout(3000);
    const a = await estado();
    await pg.evaluate(() => scrollTo(0, 0)); await quieto();
    await pg.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel); await quieto(); await pg.waitForTimeout(250);
    const b = await estado();
    const redibuja = b.trazo.some((v, k) => v > (a.trazo[k] ?? 0) + 0.05), reinicia = b.t.some((v, k) => v != null && a.t[k] != null && v < a.t[k]);
    if (redibuja || reinicia) nota('animacion-se-reinicia', 'error', sel.replace(/data-auditoria-continua="\d+"/, 'animación continua'), '', `al subir y volver a bajar, la animación ${redibuja ? 'se vuelve a dibujar desde cero (con el giro, empieza por otro lado)' : 'vuelve al principio'}: tiene que seguir fluida, sin depender del scroll`);
  }
  return res;
}

// ---------- Recorrido ----------
const navegador = await (enWebkit ? webkit : chromium).launch();
const informe = [];
const trabajos = paginas.flatMap((p) => TAMANOS.map(([w, h]) => ({ p, w, h })));
let hecho = 0;
const uno = async ({ p, w, h }) => {
  const ctx = await navegador.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1400, isMobile: !enWebkit && w < 768, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  // Sin vídeo: WebKit de Windows se cuelga con <video> y aquí solo cuenta la maquetación
  // En Chromium se queda «cargando» en vez de fallar: si falla, muchas webs ocultan el vídeo y no se vería que su foto está detrás
  await ctx.route(/\.(mp4|webm|mov)(\?|$)/, (r) => (enWebkit ? r.abort() : undefined));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const pg = await ctx.newPage();
  try {
    await pg.goto(base + p, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await pg.waitForFunction(() => !document.querySelector('[data-cargador]'), null, { timeout: 9000 }).catch(() => {});
    await pg.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]));
    await pg.waitForTimeout(700);
    await pg.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation-play-state:paused!important}main *:not(.pin-spacer):not([data-pista]){transform:none!important;translate:none!important;scale:none!important}' });
    await pg.waitForTimeout(150);
    const hs = await pg.evaluate(auditar);
    for (const x of hs) {
      x.pagina = p; x.tamano = `${w}x${h}`;
      if (capturas && x.caja && x.gravedad === 'error') {
        x.captura = `${p.replace('.html', '')}-${w}x${h}-${informe.length + hs.indexOf(x)}.png`;
        await pg.screenshot({ path: join(dirSalida, x.captura), clip: { x: Math.max(0, x.caja.x - 20), y: Math.max(0, x.caja.y - 20), width: Math.min(w, x.caja.w + 40), height: Math.min(1400, x.caja.h + 40) }, fullPage: true }).catch(() => { delete x.captura; });
      }
      delete x.caja;
    }
    informe.push(...hs);
    // Fase de interacción en una página limpia (sin el estilo que congela animaciones), solo en los tamaños representativos
    if (!INTERACCION || INTERACCION.includes(`${w}x${h}`)) {
      const pg2 = await ctx.newPage();
      // Simula el autoplay rechazado de iOS: el primer play() falla; se cuentan los intentos (el vídeo está bloqueado, solo importa si se reintenta)
      await pg2.addInitScript(() => { const play = HTMLMediaElement.prototype.play; window.__auditoriaPlays = 0; HTMLMediaElement.prototype.play = function () { if (++window.__auditoriaPlays === 1) return Promise.reject(new DOMException('simulado', 'NotAllowedError')); return play.call(this).catch(() => {}); }; });
      await pg2.goto(base + p, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await pg2.waitForFunction(() => !document.querySelector('[data-cargador]'), null, { timeout: 9000 }).catch(() => {});
      await pg2.waitForTimeout(800);
      for (const x of await interaccion(pg2, w, h)) informe.push({ ...x, pagina: p, tamano: `${w}x${h}` });
      await pg2.close();
    }
  } catch (e) { informe.push({ pagina: p, tamano: `${w}x${h}`, tipo: 'carga', gravedad: 'error', selector: '', texto: '', detalle: String(e.message).split('\n')[0] }); }
  await ctx.close();
  if (++hecho % 20 === 0) console.log(`… ${hecho}/${trabajos.length}`);
};
const cola = [...trabajos];
await Promise.all(Array.from({ length: enWebkit ? 3 : 6 }, async () => { while (cola.length) await uno(cola.shift()); }));
await navegador.close(); servidor.close();

// ---------- Informe: agrupado por elemento (un mismo fallo en varios tamaños es una sola línea) ----------
const grupos = new Map();
for (const x of informe) { const k = [x.pagina, x.tipo, x.selector, x.texto].join('|'); const g = grupos.get(k) || { ...x, tamanos: [], detalles: [] }; g.tamanos.push(x.tamano); g.detalles.push(`${x.tamano}: ${x.detalle}`); if (x.gravedad === 'error') g.gravedad = 'error'; grupos.set(k, g); }
const lista = [...grupos.values()].sort((a, b) => (a.gravedad === b.gravedad ? a.pagina.localeCompare(b.pagina) : a.gravedad === 'error' ? -1 : 1));
const errores = lista.filter((g) => g.gravedad === 'error').length;
const md = [`# Auditoría visual · ${cliente} · ${enWebkit ? 'WebKit (Safari)' : 'Chromium'}`, '',
  `${paginas.length} páginas × ${TAMANOS.length} tamaños · **${errores} errores** · ${lista.length - errores} avisos`, '',
  ...lista.map((g) => `- **${g.gravedad === 'error' ? 'ERROR' : 'aviso'} · ${g.tipo}** · ${g.pagina} · \`${g.selector}\` «${g.texto}»\n  - ${g.detalles.slice(0, 4).join('\n  - ')}${g.detalles.length > 4 ? `\n  - … y ${g.detalles.length - 4} tamaños más` : ''}`)].join('\n');
await writeFile(join(dirSalida, 'informe.md'), md);
await writeFile(join(dirSalida, 'informe.json'), JSON.stringify(lista, null, 1));
console.log(md.split('\n').slice(0, 60).join('\n'));
if (lista.length > 30) console.log(`… (informe completo en ${join(dirSalida, 'informe.md')})`);
console.log(`\n${errores ? '✗' : '✓'} ${errores} errores, ${lista.length - errores} avisos → ${dirSalida}`);
process.exit(errores ? 1 : 0);

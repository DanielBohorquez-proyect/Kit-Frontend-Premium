#!/usr/bin/env node
// Mide una web pública de referencia (o una página propia) y escribe su FICHA: secciones, retícula, letras, colores, espacios,
// radios y movimiento (qué se mueve, cuándo, cuánto dura y con qué curva). Guía: .claude/referencias/01-diseno/replicar-referencia.md
// Uso: node herramientas/medir-referencia.mjs <https://… | pagina.html> [--nombre=x] [--salida=carpeta] [--raiz=carpeta-a-servir]
//      [--formatos=ordenador,movil] [--encaja="para qué negocio va"] [--etiquetas=oscuro,3d]
// Salida (por defecto herramientas/salida/fichas/<nombre>/): ficha.md (para leer) · ficha.json (para reutilizar) · capturas por sección.
// SOLO URL públicas, sin iniciar sesión. Mide valores; no guarda código, fotos ni fuentes de la web ajena.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), KIT = resolve(AQUI, '..');
export const FORMATOS = { ordenador: [1440, 900], movil: [390, 664], 'movil-horizontal': [844, 390], 'ipad-vertical': [820, 1180], 'ipad-horizontal': [1180, 820] };
const MAX_SECCIONES = 24, MAX_PASOS = 60, MAX_TROZOS = 3;
export const opcion = (args, n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
export const aSlug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

/** El kit es un repositorio público: lo de webs ajenas solo puede ir a clientes/ o herramientas/salida/. */
export function carpetaPrivada(dir) {
  const d = resolve(dir), dentro = (b) => (d + sep).toLowerCase().startsWith((b + sep).toLowerCase());
  if (dentro(KIT) && !dentro(join(KIT, 'clientes')) && !dentro(join(AQUI, 'salida'))) throw new Error(`${d} es público: guarda la ficha en clientes/<c>/ o herramientas/salida/`);
  return d;
}

/** URL de lo que se mide; un .html se sirve en local (con file:// no cargan las fuentes). */
export async function abrirFuente(fuente, raiz, puerto = 4191) {
  if (/^https?:\/\//.test(fuente)) return { url: fuente, cerrar() {} };
  const pagina = resolve(fuente), base = resolve(raiz || dirname(pagina));
  if (!existsSync(pagina)) throw new Error(`No existe ${pagina}`);
  const srv = spawn(process.execPath, [join(AQUI, 'servir.mjs'), base, `--puerto=${puerto}`], { stdio: 'pipe' });
  await new Promise((ok, mal) => { srv.stdout.once('data', ok); srv.once('exit', () => mal(new Error(`el puerto ${puerto} está ocupado`))); });
  return { url: `http://localhost:${puerto}/${relative(base, pagina).replaceAll('\\', '/')}`, cerrar: () => srv.kill() };
}

// ---------- Dentro de la página, antes de que cargue: apunta cada cambio de estilo (GSAP y similares) y cada animación CSS/WAAPI ----------
function instrumento() {
  if (window.top !== window) return;
  const PROPS = ['transform', 'translate', 'scale', 'rotate', 'opacity', 'clip-path', 'filter', 'stroke-dashoffset', 'stroke-dasharray', 'width', 'height', 'background-color', 'color'];
  const M = (window.__medir = { paso: 0, reg: new Map(), css: [], ultimo: performance.now() }), vistos = new WeakSet(), continuo = new WeakSet();
  const ancestros = (el) => { const r = []; for (let a = el; a && r.length < 8; a = a.parentElement) r.push(a); return r; }; // si luego se borra (SplitText), queda el padre
  const viejo = (css, p) => css?.match(new RegExp(`(?:^|;)\\s*${p}\\s*:\\s*([^;]+)`))?.[1].trim();
  const apunta = (el, p, v, antes, t) => {
    let e = M.reg.get(el); if (!e) M.reg.set(el, (e = { anc: ancestros(el), props: {} }));
    let s = e.props[p]; if (!s) { s = e.props[p] = []; if (antes && antes !== v) s.push([t - 16, antes, M.paso]); }
    const u = s.at(-1); if (u?.[1] === v || s.length > 3000) return;
    e.desde = e.t && t - e.t < 150 ? e.desde : t; e.t = t; if (t - e.desde > 3000) continuo.add(el); // bucle: no se espera a que pare
    s.push([t, v, M.paso]); if (!continuo.has(el)) M.ultimo = t;
  };
  new MutationObserver((ms) => {
    const t = performance.now();
    for (const m of ms) {
      if (m.attributeName !== 'style') { const v = m.target.getAttribute(m.attributeName); if (v) apunta(m.target, m.attributeName, v, m.oldValue, t); continue; }
      for (const p of PROPS) { const v = m.target.style?.getPropertyValue(p); if (v) apunta(m.target, p, v, viejo(m.oldValue, p), t); }
    }
  }).observe(document, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['style', 'transform', 'd'] });
  const finita = (a) => a.playState === 'running' && a.timeline instanceof DocumentTimeline && Number.isFinite(a.effect?.getComputedTiming().endTime);
  setInterval(() => {
    for (const a of document.getAnimations()) {
      if (vistos.has(a) || !a.effect?.target) continue; vistos.add(a);
      const tm = a.effect.getComputedTiming(), kf = a.effect.getKeyframes(), scroll = !(a.timeline instanceof DocumentTimeline);
      if (kf.length < 2 || (!scroll && tm.duration < 40)) continue;
      const props = Object.keys(kf[0]).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k) && kf[0][k] !== kf.at(-1)[k]);
      M.css.push({ anc: ancestros(a.effect.target), paso: M.paso, t: performance.now(), scroll, bucle: tm.iterations === Infinity, dur: scroll ? 0 : tm.duration, retraso: tm.delay,
        curva: tm.easing !== 'linear' ? tm.easing : kf[0].easing, props: props.map((k) => [k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), kf[0][k], kf.at(-1)[k]]) });
    }
  }, 50);
  M.quieto = () => performance.now() - M.ultimo > 350 && !document.getAnimations().some(finita);
}

// ---------- Dentro de la página: reparto en secciones y medidas de cada una ----------
function utilidades() {
  const U = (window.__u = {}), M = window.__medir;
  const lienzo = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), cache = new Map();
  U.hex = (c) => { // cualquier color CSS (rgb, oklch, color()…) → #rrggbb; null si es transparente
    if (!c) return null; if (cache.has(c)) return cache.get(c);
    lienzo.clearRect(0, 0, 1, 1); lienzo.fillStyle = '#000'; lienzo.fillStyle = c; lienzo.fillRect(0, 0, 1, 1); const [r, g, b, a] = lienzo.getImageData(0, 0, 1, 1).data;
    const v = a < 25 ? null : '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join(''); cache.set(c, v); return v;
  };
  const cs = (el) => getComputedStyle(el), caja = (el) => el.getBoundingClientRect();
  U.sel = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const fijo = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) if (cs(a).position === 'fixed') return true; return false; };
  const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const hijos = (el) => [...el.children].flatMap((h) => (cs(h).display === 'contents' ? hijos(h) : [h]));
  const ancho = (el) => { const r = caja(el), p = cs(el).position; return r.width >= innerWidth * 0.96 && r.height >= 40 && p !== 'fixed' && p !== 'absolute' && !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(el.tagName); };
  const parte = (el) => { // baja por los envoltorios hasta los bloques que ocupan todo el ancho
    const h = hijos(el).filter(ancho), alto = caja(el).height;
    if (!h.length || h.reduce((s, x) => s + caja(x).height, 0) < alto * 0.8 || h.some((x) => /^(H\d|P|UL|OL|DL|FIGURE|IMG|PICTURE|VIDEO|A|SPAN|FORM|TABLE)$/.test(x.tagName))) return [el];
    if (/^(SECTION|HEADER|FOOTER|NAV)$/.test(el.tagName) && el.querySelectorAll('section').length < 2) return [el];
    if (h.length === 1) { const r = parte(h[0]); return r.length > 1 ? r : [el]; }
    return el !== document.body && el.tagName !== 'MAIN' && alto < innerHeight * 1.2 && !h.some((x) => x.tagName === 'SECTION') ? [el] : h.flatMap(parte);
  };
  U.repartir = (max) => { const s = parte(document.body); U.sec = s.slice(0, max); return { total: s.length, usadas: U.sec.length }; };
  U.ir = (i, k) => { const r = caja(U.sec[i]); scrollTo({ top: r.top + scrollY + k * innerHeight, behavior: 'instant' }); };
  U.recorte = (i) => { const r = caja(U.sec[i]), y = Math.max(0, r.top), b = Math.min(innerHeight, r.bottom); return { y: Math.round(y), h: Math.round(b - y), quedan: r.bottom > innerHeight + 40 }; };
  // Avisos de cookies y barras fijas: se ocultan solo en la captura; no se acepta ni se pulsa nada
  U.fijos = (todos) => {
    const aviso = (el) => /cookie|onetrust|didomi/i.test(`${el.id} ${el.className}`) || (/cookies|consent/i.test(el.textContent) && el.textContent.length < 40000 && el.querySelector('button') && !el.querySelector('h1,main,footer'));
    for (const el of document.body.querySelectorAll('*')) { const f = cs(el).position; if (!/fixed|sticky/.test(f)) continue; if (aviso(el)) el.style.setProperty('display', 'none', 'important'); else if (todos && caja(el).height < 220 && (f === 'fixed' || (caja(el).top <= 5 && caja(el).width >= innerWidth * 0.96))) el.style.setProperty('visibility', 'hidden', 'important'); }
  };
  U.pagina = () => {
    const altoDe = (el) => Math.max(caja(el).height, ...[...el.children].map((h) => caja(h).height)); // hay cabeceras de alto 0 con el contenido suelto
    const cab = [...document.body.querySelectorAll('*')].find((el) => { const r = caja(el); return /fixed|sticky/.test(cs(el).position) && r.top <= 40 && r.top >= -5 && r.width > innerWidth * 0.6 && altoDe(el) > 30 && altoDe(el) < 180 && visible(el); });
    const lib = []; if (window.gsap) lib.push(`GSAP ${window.gsap.version || ''}`.trim()); if (window.ScrollTrigger) lib.push('ScrollTrigger'); if (window.lenis || document.documentElement.classList.contains('lenis')) lib.push('Lenis'); if (window.__THREE__) lib.push(`Three.js r${window.__THREE__}`);
    const fuentes = performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /\.(woff2?|otf|ttf)(\?|$)|typekit|fonts\.g/i.test(n));
    const lienzos = [...document.querySelectorAll('canvas')].filter((c) => caja(c).width * caja(c).height > innerWidth * innerHeight * 0.15).length;
    return { alto: document.documentElement.scrollHeight, cabeceraFija: cab ? Math.round(altoDe(cab)) : 0, librerias: lib, lienzos,
      fuentesDe: [...new Set(fuentes.map((f) => (/typekit/i.test(f) ? 'Adobe Fonts (de pago)' : /gstatic|googleapis/i.test(f) ? 'Google Fonts (libre)' : 'archivo propio de la web (mirar licencia)')))] };
  };
  const familia = (f) => { const m = f.split(',')[0].replace(/["']/g, '').trim(); return m.replace(/^__(.+?)_[0-9a-f]{5,}$/i, '$1').replace(/_/g, ' '); }; // Next.js: __Inter_a1b2c3
  const letra = (el) => { const c = cs(el), px = parseFloat(c.fontSize); return { familia: familia(c.fontFamily), px: +px.toFixed(1), peso: +c.fontWeight, interlineado: c.lineHeight === 'normal' ? 1.2 : +(parseFloat(c.lineHeight) / px).toFixed(2), tracking: c.letterSpacing === 'normal' ? 0 : +(parseFloat(c.letterSpacing) / px).toFixed(3), color: U.hex(c.webkitTextFillColor) || U.hex(c.color), alineacion: c.textAlign.replace('start', 'left'), mayusculas: c.textTransform === 'uppercase' }; };
  const fondo = (sec) => { // el primero opaco: el suyo, el de un hijo que lo llena o el de detrás
    const llena = [sec, ...sec.querySelectorAll('*')].slice(0, 60).filter((e) => caja(e).width >= innerWidth * 0.96 && caja(e).height >= caja(sec).height * 0.7 && visible(e)).reverse();
    for (const e of llena) { const c = U.hex(cs(e).backgroundColor); if (c) return c; }
    for (let a = sec.parentElement; a; a = a.parentElement) { const c = U.hex(cs(a).backgroundColor); if (c) return c; }
    return '#ffffff';
  };
  U.medir = (i) => {
    const sec = U.sec[i], S = caja(sec), todos = [...sec.querySelectorAll('*')].filter((e) => visible(e) && !fijo(e)), rg = document.createRange(), textos = [], cajas = [];
    const w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const el = n.parentElement, t = n.data.trim(); if (!t || !visible(el) || fijo(el) || /^(SCRIPT|STYLE|TITLE)$/.test(el.tagName)) continue;
      rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right <= 0 || r.left >= innerWidth) continue; // fuera de pantalla o .sr-only
      textos.push({ el, n: t.length, titulo: !!el.closest('h1,h2,h3'), ...letra(el) }); cajas.push(r);
    }
    const medios = todos.filter((e) => /^(IMG|VIDEO|CANVAS|svg|IFRAME)$/.test(e.tagName) && caja(e).width > 24 && caja(e).height > 24);
    const aSangre = (r) => r.width >= innerWidth * 0.96 && r.height >= S.height * 0.7;
    for (const m of medios) { const r = caja(m); if (!aSangre(r)) cajas.push(r); }
    const lim = (f, k, d) => (cajas.length ? Math.round(f(...cajas.map((r) => r[k]))) : d), izq = Math.max(0, lim(Math.min, 'left', 0)), der = Math.min(innerWidth, lim(Math.max, 'right', innerWidth));
    // retícula: la fila más grande con dos o más bloques a la misma altura
    let red = { columnas: 1, hueco: 0, reparto: '1', area: 0 };
    for (const c of [sec, ...todos]) {
      if (!/grid|flex/.test(cs(c).display)) continue; const h = hijos(c).filter((x) => visible(x) && !/absolute|fixed/.test(cs(x).position) && caja(x).width >= 90 && caja(x).height >= 60).map(caja); if (h.length < 2) continue;
      const fila = h.filter((r) => Math.abs(r.top - h[0].top) < 8 || (r.top < h[0].bottom && r.bottom > h[0].top && r.left >= h[0].right - 2)).sort((a, b) => a.left - b.left || b.width - a.width).reduce((l, r) => (l.length && r.left < l.at(-1).right - 2 ? l : [...l, r]), []); // sin capas superpuestas
      if (fila.length < 2 || fila.at(-1).right - fila[0].left < innerWidth * 0.45) continue; // un logo con su nombre no son columnas
      const area = caja(c).width * caja(c).height, min = Math.min(...fila.map((r) => r.width));
      if (area > red.area) red = { area, columnas: fila.length, hueco: Math.max(0, Math.round(fila[1].left - fila[0].right)), reparto: fila.length > 4 ? 'iguales' : fila.map((r) => +(r.width / min).toFixed(1)).join(' : ') };
    }
    const limpia = (t) => { if (!t) return null; const { el, n, titulo, ...r } = t; return r; };
    const tit = (textos.some((t) => t.titulo) ? textos.filter((t) => t.titulo) : textos).reduce((a, b) => (!a || b.px > a.px ? b : a), null);
    const clave = (t) => [t.familia, t.px, t.peso, t.color].join('|'), suma = {}; for (const t of textos) if (!tit || clave(t) !== clave(tit)) (suma[clave(t)] ||= { t, n: 0 }).n += t.n;
    const cuerpo = Object.values(suma).sort((a, b) => b.n - a.n)[0]?.t;
    const bot = todos.find((e) => { if (!/^(A|BUTTON)$/.test(e.tagName) || !e.textContent.trim()) return false; const r = caja(e), c = cs(e); return r.height >= 30 && r.height <= 90 && r.width < 480 && (U.hex(c.backgroundColor) || (parseFloat(c.borderTopWidth) && U.hex(c.borderTopColor))); });
    const radio = (e) => { const r = parseFloat(cs(e).borderTopLeftRadius) || 0, b = caja(e); return cs(e).borderTopLeftRadius.includes('%') || r >= Math.min(b.width, b.height) / 2 - 1 ? (r ? 999 : 0) : Math.round(r); };
    const radios = {}; for (const e of todos) { const b = caja(e), c = cs(e); if (e === bot || b.width < 80 || b.height < 60 || !(U.hex(c.backgroundColor) || parseFloat(c.borderTopWidth) || /^(IMG|VIDEO)$/.test(e.tagName) || c.overflowX !== 'visible')) continue; const r = radio(e); if (r) radios[r] = (radios[r] || 0) + b.width * b.height; }
    const durMs = (v) => Math.max(0, ...v.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000)));
    const grande = medios.map((m) => ({ m, r: caja(m) })).sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    return {
      n: i + 1, que: (sec.querySelector('h1,h2,h3')?.textContent || sec.id || U.sel(sec)).replace(/\s+/g, ' ').trim().slice(0, 48), alto: Math.round(S.height), pantallas: +(S.height / innerHeight).toFixed(1), fondo: fondo(sec),
      aireArriba: Math.max(0, lim(Math.min, 'top', S.top) - Math.round(S.top)), aireAbajo: Math.max(0, Math.round(S.bottom - lim(Math.max, 'bottom', S.bottom))), margen: izq, ancho: der - izq,
      columnas: red.columnas, hueco: red.hueco, reparto: red.reparto, titular: limpia(tit), texto: limpia(cuerpo),
      boton: bot ? { ...letra(bot), fondo: U.hex(cs(bot).backgroundColor), alto: Math.round(caja(bot).height), radio: radio(bot), alPasarRaton: durMs(cs(bot).transitionDuration) } : null,
      radio: +(Object.entries(radios).sort((a, b) => b[1] - a[1])[0]?.[0] || 0),
      medios: { fotos: medios.filter((m) => m.tagName === 'IMG').length, videos: medios.filter((m) => m.tagName === 'VIDEO').length, lienzos: medios.filter((m) => m.tagName === 'CANVAS').length, aSangre: !!grande && aSangre(grande.r), proporcion: grande ? +(grande.r.width / grande.r.height).toFixed(2) : 0 },
      letras: Object.values(textos.reduce((o, t) => { (o[clave(t)] ||= { familia: t.familia, px: t.px, peso: t.peso, color: t.color, n: 0 }).n += t.n; return o; }, {})),
    };
  };
  U.movimiento = () => {
    const donde = (anc) => { const el = anc.find((a) => a.isConnected); return { sec: el ? U.sec.findIndex((s) => s.contains(el)) : -1, sel: U.sel(anc[0]), vivo: anc[0].isConnected }; };
    return { js: [...M.reg.values()].map((e) => ({ ...donde(e.anc), props: e.props })), css: M.css.map(({ anc, ...a }) => ({ ...donde(anc), ...a })) };
  };
}

// ---------- Movimiento: de los cambios apuntados a «qué, cuándo, cuánto y con qué curva» ----------
const out = (n) => (p) => 1 - (1 - p) ** n, inOut = (n) => (p) => (p < 0.5 ? (2 * p) ** n / 2 : 1 - (2 - 2 * p) ** n / 2);
const CURVAS = { lineal: (p) => p, 'power1.out': out(2), 'power2.out': out(3), 'power3.out': out(4), 'expo.out': (p) => 1 - 2 ** (-10 * p), 'power1.inOut': inOut(2), 'power2.inOut': inOut(3), 'power4.inOut': inOut(5), 'power2.in': (p) => p ** 3, 'back.out': (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2 };
const BEZIER = { ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1], linear: [0, 0, 1, 1] };
export function ajustarCurva(puntos) { // [[tiempo 0-1, avance 0-1]…] → la curva de GSAP que más se parece
  let mejor = null; for (const [n, f] of Object.entries(CURVAS)) { const e = Math.sqrt(puntos.reduce((s, [t, v]) => s + (f(t) - v) ** 2, 0) / puntos.length); if (!mejor || e < mejor.e) mejor = { n, e }; }
  return mejor.e > 0.12 ? { curva: 'propia', mitad: null } : { curva: mejor.n, mitad: +CURVAS[mejor.n](0.5).toFixed(2) };
}
export function curvaCss(texto) {
  const b = BEZIER[texto] || texto.match(/cubic-bezier\(([^)]+)\)/)?.[1].split(',').map(Number); if (!b) return { curva: texto, mitad: null };
  const eje = (a, c, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * c + t ** 3;
  return { ...ajustarCurva(Array.from({ length: 41 }, (_, i) => [eje(b[0], b[2], i / 40), eje(b[1], b[3], i / 40)])), css: texto };
}
const numeros = (v) => (String(v).replace(/3d/g, '').match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
const NOMBRE = { opacity: 'opacidad', 'clip-path': 'recorte', filter: 'desenfoque o filtro', 'stroke-dashoffset': 'trazo que se dibuja', 'stroke-dasharray': 'trazo que se dibuja', d: 'cambio de forma', width: 'ancho', height: 'alto', 'background-color': 'color de fondo', color: 'color de letra', scale: 'escala', rotate: 'giro', translate: 'desplazamiento' };
/** Qué cambia entre dos valores de una propiedad y cuánto se desplaza. */
export function queCambia(prop, a, b) {
  if (prop !== 'transform') return [{ que: NOMBRE[prop] || prop }];
  const lee = (v) => { const r = {}; for (const [, f, x] of String(v).matchAll(/(\w+)\(([^)]*)\)/g)) { const n = x.split(/[,\s]+/).filter(Boolean), pon = (k, val, base = 0) => { if (parseFloat(val) !== base) r[k] = val; };
    if (/^matrix$/.test(f)) { pon('escala', n[0], 1); pon('x', n[4]); pon('y', n[5]); } else if (f === 'matrix3d') { pon('escala', n[0], 1); pon('x', n[12]); pon('y', n[13]); } else if (/^translate(3d)?$/.test(f)) { pon('x', n[0]); pon('y', n[1] || '0'); } else if (/^translate[XY]$/.test(f)) pon(f.at(-1).toLowerCase(), n[0]); else if (/^scale/.test(f)) pon('escala', n[0], 1); else if (/^rotate|^skew/.test(f)) pon('giro', n.find((q) => /deg|rad|turn/.test(q)) || n[0]); } return r; };
  const p = lee(a), q = lee(b), res = [];
  for (const [k, que] of [['y', 'desplazamiento vertical'], ['x', 'desplazamiento horizontal'], ['escala', 'escala'], ['giro', 'giro']]) if (p[k] !== q[k]) { const u = /%/.test(p[k] || q[k]) ? '%' : 'px', d = Math.round(Math.abs(parseFloat(p[k] || 0) - parseFloat(q[k] || 0))); res.push({ que, ...(k === 'x' || k === 'y' ? { distancia: d, unidad: u } : {}) }); }
  return res;
}
const mediana = (l) => { const s = l.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

export function resumirMovimiento({ js, css }) {
  const efectos = []; // uno por elemento: qué propiedades se mueven a la vez
  const pon = (sec, sel, tipo, paso, t, dur, cambios, curva, vivo) => {
    if (!cambios.length) return; const e = efectos.find((x) => x.el === sel && x.tipo === tipo && (x.paso === paso ? Math.abs(x.t - t) < 120 : tipo === 'scroll' || tipo === 'bucle'));
    if (e) { for (const c of cambios) if (!e.cambios.some((x) => x.que === c.que)) e.cambios.push(c); if (dur > e.dur) Object.assign(e, { dur, curva }); } else efectos.push({ sec, vivo, el: sel, tipo, paso, t, dur, cambios: [...cambios], curva });
  };
  for (const [k, e] of js.entries()) for (const [prop, s] of Object.entries(e.props)) {
    const tramos = []; s.forEach((m, i) => { const u = tramos.at(-1); if (u && m[0] - u.at(-1)[0] <= 150) { if (u.length === 1 && m[0] - u[0][0] > 34) u[0] = [m[0] - 16, ...u[0].slice(1)]; u.push(m); } // el valor inicial, puesto antes de empezar, no cuenta como tiempo
    else tramos.push(i && s[i - 1][1] !== m[1] ? [[m[0] - 16, s[i - 1][1], m[2]], m] : [m]); });
    const id = `${k}|${e.sel}`, dura = (t) => t.at(-1)[0] - t[0][0], cambio = (t) => queCambia(prop, t[0][1], t.at(-1)[1]), pasos = new Set(tramos.filter((t) => t[0][2] > 0 && t.length > 1).map((t) => t[0][2]));
    const largo = tramos.find((t) => dura(t) > 3000 && t.at(-1)[2] > t[0][2]); // sigue moviéndose aunque la página esté quieta
    if (largo) { pon(e.sec, id, 'bucle', 0, 0, 0, queCambia(prop, largo[0][1], largo[Math.floor(largo.length / 3)][1]), null, e.vivo); continue; }
    const saltos = tramos.filter((t) => t[0][2] > 0 && t.length > 1 && dura(t) < 60).length;
    if (pasos.size >= 2 || saltos >= 2) { const v = s.slice(Math.max(0, s.findIndex((m) => m[2] > 0) - 1)); pon(e.sec, id, 'scroll', 1, 0, 0, queCambia(prop, v[0][1], v.at(-1)[1]), null, e.vivo); continue; }
    const t = tramos.find((x) => x.length >= 5 && dura(x) >= 80); if (!t) continue;
    const b = numeros(t.at(-1)[1]), c = t.filter((m) => numeros(m[1]).length), a = numeros(c[0][1]), // sin los «none» del principio
      i = a.reduce((m, _, j) => (Math.abs((b[j] ?? 0) - a[j]) > Math.abs((b[m] ?? 0) - a[m]) ? j : m), 0), d = (b[i] ?? 0) - a[i];
    pon(e.sec, id, t[0][2] ? 'entrada' : 'carga', t[0][2], t[0][0], dura(t), cambio(t), d ? ajustarCurva(c.map((m) => [(m[0] - t[0][0]) / dura(t), ((numeros(m[1])[i] ?? b[i]) - a[i]) / d])) : { curva: 'propia', mitad: null }, e.vivo);
  }
  for (const [k, a] of css.entries()) for (const [prop, ini, fin] of a.props) pon(a.sec, `css|${a.sec}|${a.sel}|${Math.round((a.t + a.retraso) / 5)}|${a.bucle || a.scroll ? '' : k - (k % 1)}`, a.scroll ? 'scroll' : a.bucle ? 'bucle' : a.paso ? 'entrada' : 'carga', a.paso, a.t + a.retraso, a.dur, queCambia(prop, ini, fin), a.scroll ? null : curvaCss(a.curva), a.vivo);
  const grupos = {}, ejemplo = (e) => e.el.split('|').find((x) => /^[a-z]/i.test(x) && x !== 'css').replace(/#.*/, '');
  for (const e of efectos) { const que = e.cambios.map((c) => c.que).sort(), g = (grupos[`${e.sec}|${e.tipo}|${que}|${ejemplo(e)}`] ||= { sec: e.sec, cuando: e.tipo, que, l: [] }); g.l.push(e); }
  const lista = Object.values(grupos).map(({ sec, cuando, que, l: todos }) => {
    const vivos = todos.filter((e) => e.vivo), l = vivos.length ? vivos : todos; // un titular que se vuelve a partir al llegar la fuente deja animaciones a medias
    const orden = [...l].sort((a, b) => a.t - b.t), saltos = orden.slice(1).map((e, i) => (e.paso === orden[i].paso ? e.t - orden[i].t : null)).filter((x) => x > 12 && x < 600), d = l.map((e) => e.cambios.find((c) => c.distancia)).filter(Boolean), cur = l.map((e) => e.curva).filter(Boolean);
    const moda = cur.length ? cur.sort((a, b) => cur.filter((c) => c.curva === b.curva).length - cur.filter((c) => c.curva === a.curva).length)[0] : null;
    return { sec, cuando, que, elementos: l.length, ejemplo: ejemplo(l[0]), ...(cuando === 'carga' || cuando === 'entrada' ? { duracion: Math.round(mediana(l.map((e) => e.dur)) / 10) * 10, ...moda, escalonado: saltos.length ? Math.round(mediana(saltos)) : 0 } : {}), ...(d.length ? { distancia: mediana(d.map((c) => c.distancia)), unidad: d[0].unidad } : {}) };
  });
  const cerca = (a, b) => (a || 0) === (b || 0) || Math.abs(a - b) <= 0.15 * Math.max(a, b); // el mismo movimiento en elementos con otra clase: una sola fila
  return lista.sort((a, b) => b.elementos - a.elementos).reduce((r, m) => { const u = r.find((x) => x.sec === m.sec && x.cuando === m.cuando && `${x.que}` === `${m.que}` && x.unidad === m.unidad && cerca(x.duracion, m.duracion) && cerca(x.distancia, m.distancia)); if (u) u.elementos += m.elementos; else r.push(m); return r; }, []);
}

// ---------- Medir ----------
const quieto = async (p, max = 4000) => { await p.waitForTimeout(450); await p.waitForFunction(() => window.__medir.quieto(), null, { timeout: max, polling: 100 }).catch(() => {}); };
/** Mide una URL en un formato. Con `dir`, guarda las capturas por sección. */
export async function medirFormato(nav, url, formato, dir) {
  const [width, height] = FORMATOS[formato], tactil = formato !== 'ordenador';
  const ctx = await nav.newContext({ viewport: { width, height }, deviceScaleFactor: tactil ? 2 : 1, hasTouch: tactil, isMobile: tactil, locale: 'es-ES' }), p = await ctx.newPage();
  try {
    await p.addInitScript(instrumento);
    const r = await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    if (r && r.status() >= 400) throw new Error(`${url} responde ${r.status()}: la web no deja medirla o no existe`);
    await p.evaluate(() => document.fonts.ready.then(() => {})); await quieto(p, 6000); await p.evaluate(utilidades);
    const avisos = [];
    // 1. Movimiento: baja a saltos y espera quieta; lo que se mueve entonces va por tiempo, lo que solo cambia con el salto va con el scroll
    let y = -1, pasos = 0;
    for (; pasos < MAX_PASOS; pasos++) { const n = await p.evaluate(() => { window.__medir.paso++; scrollBy({ top: innerHeight * 0.6, behavior: 'instant' }); return scrollY; }); if (n === y) break; y = n; await quieto(p); }
    await p.evaluate(() => scrollBy({ top: -200, behavior: 'instant' })); await p.waitForTimeout(500); // las cabeceras que se esconden al bajar vuelven al subir
    const pagina = await p.evaluate(() => window.__u.pagina());
    if (pasos === MAX_PASOS) avisos.push('página muy larga: el movimiento solo se ha medido en la primera parte');
    if (y <= 0) avisos.push('la página no se desplaza: o cabe en una pantalla, o usa scroll virtual (lienzo 3D). En ese caso no se puede medir: capturar-referencia.mjs --webgl y se imita a ojo');
    if (pagina.lienzos) avisos.push(`${pagina.lienzos} lienzo(s) 3D o de dibujo: por dentro no se pueden medir, se imitan a ojo con las capturas`);
    const { total, usadas } = await p.evaluate((m) => window.__u.repartir(m), MAX_SECCIONES);
    if (total > usadas) avisos.push(`hay ${total} secciones y se han medido las ${usadas} primeras`);
    const mov = resumirMovimiento(await p.evaluate(() => window.__u.movimiento())), secciones = [];
    // 2. Medidas y capturas: de arriba abajo, cada sección en su sitio
    await p.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); window.__u.fijos(false); });
    for (let i = 0; i < usadas; i++) {
      await p.evaluate((n) => window.__u.ir(n, 0), i); await quieto(p, 2500);
      const s = await p.evaluate((n) => window.__u.medir(n), i); s.movimiento = mov.filter((m) => m.sec === i).map(({ sec, ...m }) => m); s.capturas = [];
      if (dir && s.alto > height + 4 && s.alto <= height * 2) { // una sola foto desde su final: en trozos, lo que se mueve con el scroll saldría repetido
        await p.evaluate(([n, t]) => window.__u.ir(n, t), [i, s.alto / height - 1]); await quieto(p, 2000); await p.evaluate(() => window.__u.fijos(true));
        const y = await p.evaluate((n) => Math.round(window.__u.sec[n].getBoundingClientRect().top + scrollY), i), f = `${formato}-${String(i + 1).padStart(2, '0')}-1.png`;
        await p.screenshot({ path: join(dir, f), fullPage: true, clip: { x: 0, y, width, height: s.alto } }); s.capturas.push(f);
      } else if (dir) for (let k = 0; k < MAX_TROZOS; k++) {
        if (k) { await p.evaluate(([n, t]) => window.__u.ir(n, t), [i, k]); await quieto(p, 2000); }
        await p.evaluate((t) => window.__u.fijos(t), i + k > 0);
        const c = await p.evaluate((n) => window.__u.recorte(n), i); if (c.h < 20) break;
        const f = `${formato}-${String(i + 1).padStart(2, '0')}-${k + 1}.png`; await p.screenshot({ path: join(dir, f), clip: { x: 0, y: c.y, width, height: c.h } }); s.capturas.push(f); if (!c.quedan) break;
      }
      secciones.push(s);
    }
    return { pantalla: `${width}×${height}`, ...pagina, avisos, movimientoFuera: mov.filter((m) => m.sec < 0).map(({ sec, ...m }) => m), secciones };
  } finally { await ctx.close(); }
}
export async function medir(url, { formatos = ['ordenador', 'movil'], dir, nombre, encaja, etiquetas } = {}) {
  if (dir) { mkdirSync(carpetaPrivada(dir), { recursive: true }); for (const f of readdirSync(dir)) if (/^[a-z-]+-\d\d-\d\.png$/.test(f)) unlinkSync(join(dir, f)); }
  const previa = dir && existsSync(join(dir, 'ficha.json')) ? JSON.parse(readFileSync(join(dir, 'ficha.json'), 'utf8')) : {};
  const web = Object.fromEntries(formatos.map((f) => [f, null])), nav = await chromium.launch();
  // los formatos, a la vez: comprobado que los tiempos salen igual que uno detrás de otro (probar-referencia.mjs)
  try { await Promise.all(formatos.map(async (f) => { web[f] = await medirFormato(nav, url, f, dir); })); } finally { await nav.close(); }
  const ficha = { ficha: 1, tipo: 'web', nombre: nombre || previa.nombre || new URL(url).hostname, origen: url, fecha: new Date().toISOString().slice(0, 10), encaja: encaja || previa.encaja || '[FALTA: para qué negocio o momento encaja]', etiquetas: etiquetas || previa.etiquetas || [], web };
  if (dir) { writeFileSync(join(dir, 'ficha.json'), JSON.stringify(ficha, null, 1)); writeFileSync(join(dir, 'ficha.md'), fichaLegible(ficha)); }
  return ficha;
}

// ---------- Resumen de toda la web y ficha para leer ----------
export function resumenWeb(f) {
  const s = f.secciones, lista = (k) => s.map((x) => x[k]).filter(Boolean), tipos = {}, tintas = {}, fondos = {};
  for (const x of s) { fondos[x.fondo] = (fondos[x.fondo] || 0) + x.alto; for (const l of x.letras) { (tipos[l.familia] ||= { n: 0, px: new Set(), pesos: new Set() }).n += l.n; tipos[l.familia].px.add(Math.round(l.px)); tipos[l.familia].pesos.add(l.peso); if (l.color) tintas[l.color] = (tintas[l.color] || 0) + l.n; } }
  const orden = (o) => Object.entries(o).sort((a, b) => (b[1].n ?? b[1]) - (a[1].n ?? a[1])), mayor = lista('titular').sort((a, b) => b.px - a.px)[0], med = (g) => mediana(s.map(g)), radios = s.map((x) => x.radio).filter(Boolean);
  const mv = s.flatMap((x) => x.movimiento), tiempo = mv.filter((m) => m.duracion);
  return { tipos: orden(tipos), tintas: orden(tintas), fondos: orden(fondos), titular: mayor || null, texto: lista('texto').sort((a, b) => a.px - b.px)[Math.floor((lista('texto').length - 1) / 2)] || null, boton: lista('boton')[0] || null,
    alto: med((x) => x.alto), aireArriba: med((x) => x.aireArriba), aireAbajo: med((x) => x.aireAbajo), margen: med((x) => x.margen), ancho: Math.max(0, ...s.map((x) => x.ancho)), radio: mediana(radios) || 0, hueco: mediana(s.filter((x) => x.columnas > 1).map((x) => x.hueco)) || 0, movimiento: mv, duracion: mediana(tiempo.map((m) => m.duracion)), curva: tiempo.sort((a, b) => b.elementos - a.elementos)[0]?.curva };
}
const CUANDO = { carga: 'al cargar', entrada: 'al entrar en pantalla', scroll: 'avanza con el scroll', bucle: 'en bucle' }, px = (r) => (r >= 999 ? 'píldora' : `${r} px`), seg = (ms) => `${(ms / 1000).toFixed(2).replace('.', ',')} s`;
export const frase = (m) => `${m.que.join(' + ')}${m.distancia ? ` (${m.distancia} ${m.unidad})` : ''}, ${CUANDO[m.cuando]}${m.duracion ? `: ${seg(m.duracion)}, ${m.curva}` : ''}${m.escalonado ? `, uno tras otro cada ${seg(m.escalonado)}` : ''}${m.elementos > 1 ? ` · ${m.elementos} elementos` : ''}`;
const letraTxt = (l) => (l ? `${l.familia} ${l.px} px · peso ${l.peso} · interlineado ${l.interlineado}${l.tracking ? ` · espaciado ${l.tracking} em` : ''}${l.mayusculas ? ' · mayúsculas' : ''} · ${l.color}` : '—');
export const titulo = (f) => ({ ordenador: 'Ordenador', movil: 'Móvil', 'movil-horizontal': 'Móvil horizontal', 'ipad-vertical': 'iPad vertical', 'ipad-horizontal': 'iPad horizontal' })[f];
export function fichaLegible(f) {
  const L = [`# Ficha · ${f.nombre}`, '', `- **Tipo:** ${f.tipo}`, `- **Origen:** ${f.origen} (medida el ${f.fecha})`, `- **Para qué encaja:** ${f.encaja}`, `- **Etiquetas:** ${f.etiquetas.join(', ') || '—'}`, '', '> Son medidas para inspirarse o replicar el estilo. Textos, fotos, logo, código y fuentes de pago son de su dueño: no se copian.', ''];
  for (const [n, w] of Object.entries(f.web)) {
    const r = resumenWeb(w);
    L.push(`## ${titulo(n)} (${w.pantalla})`, '', `- **Letras:** ${r.tipos.slice(0, 4).map(([k, v]) => `${k} (pesos ${[...v.pesos].sort((a, b) => a - b).join(', ')})`).join(' · ')}${w.fuentesDe.length ? ` — de ${w.fuentesDe.join(' y ')}` : ''}`,
      `- **Tamaños:** ${[...new Set(r.tipos.flatMap(([, v]) => [...v.px]))].sort((a, b) => b - a).slice(0, 10).join(' / ')} px`, `- **Titular mayor:** ${letraTxt(r.titular)}`, `- **Texto:** ${letraTxt(r.texto)}`,
      `- **Botón:** ${r.boton ? `${r.boton.fondo || 'sin fondo'} con letra ${r.boton.color}, alto ${r.boton.alto} px, esquinas ${px(r.boton.radio)}${r.boton.alPasarRaton ? `, al pasar el ratón ${seg(r.boton.alPasarRaton)}` : ''}` : '—'}`,
      `- **Fondos:** ${r.fondos.slice(0, 5).map(([c]) => c).join(', ')} · **letra:** ${r.tintas.slice(0, 4).map(([c]) => c).join(', ')}`,
      `- **Retícula:** contenido de hasta ${r.ancho} px, margen lateral ${r.margen} px, hueco entre columnas ${r.hueco} px · **aire de sección:** ${r.aireArriba} px arriba, ${r.aireAbajo} px abajo · **esquinas:** ${px(r.radio)}`,
      `- **Movimiento:** ${r.duracion ? `lo normal, ${seg(r.duracion)} con ${r.curva}` : 'sin apariciones por tiempo'} · cabecera fija: ${w.cabeceraFija ? `${w.cabeceraFija} px` : 'no'}${w.librerias.length ? ` · usa ${w.librerias.join(', ')}` : ''}`, ...w.avisos.map((a) => `- ⚠ ${a}`), '',
      '| Nº | Sección | Alto | Fondo | Columnas | Titular | Aire arriba / abajo | Movimiento |', '|---|---|---|---|---|---|---|---|',
      ...w.secciones.map((s) => `| ${s.n} | ${s.que.replaceAll('|', '/')} | ${s.alto} px (${String(s.pantallas).replace('.', ',')} pantallas) | ${s.medios.aSangre ? 'imagen a sangre' : s.fondo} | ${s.columnas > 1 ? `${s.columnas} (${s.reparto}), hueco ${s.hueco}` : 1} | ${s.titular ? `${s.titular.px} px / ${s.titular.peso}` : '—'} | ${s.aireArriba} / ${s.aireAbajo} | ${s.movimiento.slice(0, 4).map(frase).join('<br>') || '—'} |`), '');
  }
  return L.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), fuente = args.find((a) => !a.startsWith('--')), formatos = opcion(args, 'formatos')?.split(',');
  if (!fuente || formatos?.some((f) => !FORMATOS[f])) { console.error(`Uso: node herramientas/medir-referencia.mjs <https://… | pagina.html> [--nombre=x] [--salida=carpeta] [--formatos=${Object.keys(FORMATOS).join(',')}] [--encaja="…"] [--etiquetas=a,b]`); process.exit(1); }
  let f; try {
    f = await abrirFuente(fuente, opcion(args, 'raiz')); const nombre = opcion(args, 'nombre') || (/^http/.test(fuente) ? new URL(fuente).hostname.replace(/^www\./, '') : basename(fuente, '.html')), dir = carpetaPrivada(opcion(args, 'salida') || join(AQUI, 'salida', 'fichas', aSlug(nombre)));
    const ficha = await medir(f.url, { formatos, dir, nombre, encaja: opcion(args, 'encaja'), etiquetas: opcion(args, 'etiquetas')?.split(',') });
    for (const [n, w] of Object.entries(ficha.web)) console.log(`✓ ${n}: ${w.secciones.length} secciones · ${w.secciones.reduce((s, x) => s + x.movimiento.length, 0)} movimientos${w.avisos.map((a) => `\n  ! ${a}`).join('')}`);
    console.log(`Ficha en ${join(dir, 'ficha.md')}`);
  } catch (e) { console.error(`✗ ${e.message.split('\n')[0]}`); process.exitCode = 1; } finally { f?.cerrar(); }
}

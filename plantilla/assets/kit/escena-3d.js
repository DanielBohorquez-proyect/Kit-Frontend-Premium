/* ============================================================
   ESCENA 3D DE PARTÍCULAS LIGADA AL SCROLL (skill landing-escena-3d) · módulo ES, sin build.
   Un solo lienzo WebGL fijo detrás de la página. Miles de partículas cambian de FORMA según la sección:
   el scroll las lleva de una a otra (adelante y atrás), el puntero las aparta y respiran solas.
   Requiere el import map de Three.js autoalojado:
     <script type="importmap">{"imports":{"three":"assets/vendor/three/0.187.0/three.module.js"}}</script>
     <canvas class="e3d" data-escena-3d data-particulas="16000" data-particulas-movil="6000" aria-hidden="true"></canvas>
     <script type="module" src="assets/kit/escena-3d.js"></script>
   Cada sección elige su forma (en orden de la página):
     <section data-e3d="imagen" data-e3d-imagen="assets/x.webp" data-e3d-recorte="x,y,w,h">  partículas que dibujan una imagen (logo)
     <section data-e3d="esfera|embudo|orbitas|caos|rejilla|anillo|disperso" [data-e3d-hasta="rejilla"]>  con -hasta: se transforma DURANTE la sección
   Ajustes por sección (interpolados con el scroll): data-e3d-x / -y (desplazamiento, unidades de escena),
   data-e3d-escala, data-e3d-opacidad (0 = escena apagada: deja de dibujar), y sus variantes -vertical
   (pantallas en vertical: móvil e iPad vertical).
   Sin WebGL, o con «Reducir movimiento» del sistema: <html class="e3d-sin-webgl"> (el CSS muestra el respaldo).
   Para mantener la escena aunque el usuario pida menos movimiento (decisión de dirección de arte): data-reducido="ignorar".
   Puntero: data-raton-radio (0.28, en pantallas) y data-raton-fuerza (0.09) en el lienzo; más = el objeto se deshace más.
   Estado para pruebas: lienzo.__e3d.
   ============================================================ */
import * as THREE from 'three';

const lienzo = document.querySelector('[data-escena-3d]');
const estado = { listo: false, webgl: false, particulas: 0, a: '', b: '', t: 0, opacidad: 1, fps: 0, dpr: 1, dibujando: true };
if (lienzo) lienzo.__e3d = estado;

const MAX_FORMAS = 8;
const rnd = mulberry(7);
function mulberry(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- Formas (N puntos, radio ~1.2) ----------
const GENERADORES = {
  esfera(n, out) { // esfera neuronal: superficie de Fibonacci + núcleo
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      if (i % 5 === 0) { const r = 0.45 * Math.cbrt(rnd()), u = rnd() * 2 - 1, f = rnd() * 6.283; const s = Math.sqrt(1 - u * u); out.set([r * s * Math.cos(f), r * u, r * s * Math.sin(f)], i * 3); continue; }
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), f = ga * i;
      out.set([Math.cos(f) * r * 1.15, y * 1.15, Math.sin(f) * r * 1.15], i * 3);
    }
  },
  embudo(n, out) { // vórtice de captación: ancho arriba, estrecho abajo
    for (let i = 0; i < n; i++) {
      const h = rnd(), r = 0.08 + 1.35 * Math.pow(h, 1.6), f = h * 22 + rnd() * 6.283 * 0.15 + (i % 3) * 2.094;
      out.set([Math.cos(f) * r, h * 2.4 - 1.3, Math.sin(f) * r], i * 3);
    }
  },
  orbitas(n, out) { // agentes en órbita alrededor de un núcleo
    const planos = [[0.35, 0.2], [-0.5, 0.9], [1.1, -0.4]], radios = [0.62, 0.95, 1.3];
    for (let i = 0; i < n; i++) {
      if (i % 4 === 0) { const r = 0.32 * Math.cbrt(rnd()), u = rnd() * 2 - 1, f = rnd() * 6.283, s = Math.sqrt(1 - u * u); out.set([r * s * Math.cos(f), r * u, r * s * Math.sin(f)], i * 3); continue; }
      const k = i % 3, f = rnd() * 6.283, R = radios[k] + (rnd() - 0.5) * 0.04, [ax, az] = planos[k];
      let x = Math.cos(f) * R, y = (rnd() - 0.5) * 0.03, z = Math.sin(f) * R;
      const y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
      const x2 = x * Math.cos(az) - y1 * Math.sin(az), y2 = x * Math.sin(az) + y1 * Math.cos(az);
      out.set([x2, y2, z1], i * 3);
    }
  },
  caos(n, out) { for (let i = 0; i < n; i++) out.set([(rnd() - 0.5) * 3.6, (rnd() - 0.5) * 2.2, (rnd() - 0.5) * 1.8], i * 3); },
  rejilla(n, out) { // orden: retícula 3D perfecta
    const lado = Math.ceil(Math.cbrt(n * 2.2)), nx = lado, ny = Math.ceil(lado * 0.6), nz = Math.max(2, Math.ceil(n / (nx * ny)));
    for (let i = 0; i < n; i++) {
      const x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / (nx * ny)) % nz;
      out.set([(x / (nx - 1) - 0.5) * 3.2, (y / (ny - 1) - 0.5) * 1.9, (nz > 1 ? z / (nz - 1) - 0.5 : 0) * 0.9], i * 3);
    }
  },
  anillo(n, out) { for (let i = 0; i < n; i++) { const f = rnd() * 6.283, g = rnd() * 6.283, r = 0.18 * Math.sqrt(rnd()); out.set([(1.05 + r * Math.cos(g)) * Math.cos(f), r * Math.sin(g), (1.05 + r * Math.cos(g)) * Math.sin(f)], i * 3); } },
  disperso(n, out) { for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, f = rnd() * 6.283, s = Math.sqrt(1 - u * u), r = 2.6 + rnd() * 2.4; out.set([r * s * Math.cos(f), r * u, r * s * Math.sin(f) - 1.5], i * 3); } },
};

// Partículas que dibujan una imagen: se muestrean los píxeles con tinta (ni transparentes ni casi blancos).
// Devuelve también el «tono» de cada partícula (1 = color de acento de la imagen, 0 = tinta oscura).
async function formaImagen(url, recorte, n, out, tono) {
  const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode();
  const [rx, ry, rw, rh] = (recorte || '0,0,1,1').split(',').map(Number);
  const sw = img.naturalWidth * rw, sh = img.naturalHeight * rh, esc = Math.min(1, 320 / Math.max(sw, sh));
  const w = Math.round(sw * esc), h = Math.round(sh * esc), c = document.createElement('canvas'); c.width = w; c.height = h;
  const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, img.naturalWidth * rx, img.naturalHeight * ry, sw, sh, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data, px = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4, a = d[k + 3] / 255, lum = (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
    if (a > 0.5 && lum < 0.82) px.push(x, y, d[k] - Math.max(d[k + 1], d[k + 2]) > 40 ? 1 : 0);
  }
  if (!px.length) throw new Error('imagen sin tinta: ' + url);
  const total = px.length / 3, escala = 2.5 / Math.max(w, h);
  for (let i = 0; i < n; i++) {
    const j = Math.floor(rnd() * total) * 3;
    out.set([(px[j] - w / 2 + rnd() - 0.5) * escala, -(px[j + 1] - h / 2 + rnd() - 0.5) * escala, (rnd() - 0.5) * 0.16], i * 3); // grosor: logo con volumen
    tono[i] = px[j + 2];
  }
}

const VERT = /* glsl */`
  uniform float uA, uB, uT, uTime, uSize, uPx, uIntro, uAspect, uMouseF, uRadio, uEmpuje;
  uniform vec2 uMouse;
  ${Array.from({ length: MAX_FORMAS }, (_, i) => `attribute vec3 aF${i};`).join('\n')}
  attribute vec4 aRnd; attribute float aTono;
  varying float vTono; varying float vAlpha;
  vec3 forma(float i) {
    ${Array.from({ length: MAX_FORMAS }, (_, i) => `if (i < ${i}.5) return aF${i};`).join(' ')}
    return aF${MAX_FORMAS - 1};
  }
  void main() {
    float t = smoothstep(0.0, 1.0, clamp((uT - aRnd.x * 0.35) / 0.65, 0.0, 1.0)); // cada partícula sale a su hora
    vec3 p = mix(forma(uA), forma(uB), t);
    p += (aRnd.yzw - 0.5) * sin(t * 3.14159) * 0.9;                                 // arco al viajar
    vec3 lejos = normalize(aRnd.xyz - 0.5 + 0.001) * (4.0 + aRnd.w * 3.0);
    p = mix(lejos, p, smoothstep(0.0, 1.0, clamp(uIntro * 1.4 - aRnd.y * 0.4, 0.0, 1.0))); // montaje inicial
    p += 0.018 * vec3(sin(uTime * 0.7 + aRnd.x * 40.0), cos(uTime * 0.6 + aRnd.y * 40.0), sin(uTime * 0.5 + aRnd.z * 40.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 d = clip.xy / clip.w - uMouse; d.x *= uAspect;
    float f = uMouseF * smoothstep(uRadio, 0.0, length(d));
    clip.xy += normalize(d + 0.0001) * vec2(1.0 / uAspect, 1.0) * f * uEmpuje * clip.w;  // el puntero aparta
    gl_Position = clip;
    gl_PointSize = uSize * (0.55 + aRnd.w * 0.9) * uPx / -mv.z;
    vTono = aTono;
    vAlpha = 0.55 + 0.45 * sin(uTime * 1.3 + aRnd.z * 30.0) * 0.5 + f * 0.6;
  }`;
const FRAG = /* glsl */`
  uniform vec3 uBase, uAcento; uniform float uOpacidad;
  varying float vTono; varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d); a *= a;
    gl_FragColor = vec4(mix(uBase, uAcento, vTono), a * vAlpha * uOpacidad);
  }`;

async function iniciar() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && lienzo.dataset.reducido !== 'ignorar') throw new Error('movimiento reducido');
  const prueba = document.createElement('canvas');
  if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) throw new Error('sin WebGL');

  const vertical = matchMedia('(orientation: portrait)');
  const movil = matchMedia('(max-width: 767px)').matches;
  const tablet = !movil && matchMedia('(max-width: 1366px) and (pointer: coarse)').matches;
  const N = movil ? +(lienzo.dataset.particulasMovil || 6000) : tablet ? Math.round(+(lienzo.dataset.particulas || 16000) * 0.65) : +(lienzo.dataset.particulas || 16000);
  const css = getComputedStyle(lienzo);
  const color = (v, d) => new THREE.Color(css.getPropertyValue(v).trim() || d);

  // Secciones y formas (en orden de la página; formas únicas → atributos aF0…aF7)
  const secciones = [...document.querySelectorAll('[data-e3d]')];
  const claves = [], idx = (k) => { let i = claves.indexOf(k); if (i < 0) { i = claves.length; claves.push(k); } return i; };
  const clave = (el, nombre) => (nombre === 'imagen' ? `imagen:${el.dataset.e3dImagen}|${el.dataset.e3dRecorte || ''}` : nombre);
  const tramos = secciones.map((el) => ({ el, a: idx(clave(el, el.dataset.e3d)), b: el.dataset.e3dHasta ? idx(clave(el, el.dataset.e3dHasta)) : null }));
  if (claves.length > MAX_FORMAS) throw new Error(`máximo ${MAX_FORMAS} formas distintas`);

  const geo = new THREE.BufferGeometry(), tono = new Float32Array(N);
  for (let i = 0; i < N; i++) tono[i] = rnd() < 0.14 ? 1 : 0;
  for (let k = 0; k < MAX_FORMAS; k++) {
    const arr = new Float32Array(N * 3), c = claves[k] || claves[0];
    if (c.startsWith('imagen:')) { const [url, rec] = c.slice(7).split('|'); await formaImagen(url, rec, N, arr, tono); }
    else (GENERADORES[c] || GENERADORES.esfera)(N, arr);
    geo.setAttribute(`aF${k}`, new THREE.BufferAttribute(arr, 3));
  }
  const r4 = new Float32Array(N * 4); for (let i = 0; i < r4.length; i++) r4[i] = rnd();
  geo.setAttribute('aRnd', new THREE.BufferAttribute(r4, 4));
  geo.setAttribute('aTono', new THREE.BufferAttribute(tono, 1));
  geo.setAttribute('position', geo.getAttribute('aF0')); // three necesita «position» para el recuento
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

  const U = {
    uA: { value: 0 }, uB: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 }, uIntro: { value: 0 },
    uSize: { value: +(lienzo.dataset.tamano || 0.022) }, uPx: { value: innerHeight }, uAspect: { value: 1 },
    uMouse: { value: new THREE.Vector2(9, 9) }, uMouseF: { value: 0 },
    uRadio: { value: +(lienzo.dataset.ratonRadio || 0.28) }, uEmpuje: { value: +(lienzo.dataset.ratonFuerza || 0.09) },
    uBase: { value: color('--e3d-base', '#cfd5de') }, uAcento: { value: color('--e3d-acento', '#e63a4b') }, uOpacidad: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const puntos = new THREE.Points(geo, mat);
  const grupo = new THREE.Group(); grupo.add(puntos);
  const escena = new THREE.Scene(); escena.add(grupo);
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 50); camara.position.z = 5.2;
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, movil ? 1.5 : 2);
  const medir = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    render.setPixelRatio(dpr); render.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    U.uPx.value = h * dpr; U.uAspect.value = w / h;
  };
  medir(); new ResizeObserver(medir).observe(lienzo);
  Object.assign(estado, { webgl: true, particulas: N, dpr });

  // Puntero (ratón o dedo): posición en coordenadas de pantalla −1…1 y fuerza que se apaga sola
  const raton = { x: 9, y: 9, f: 0, ox: 0, oy: 0 };
  addEventListener('pointermove', (e) => { raton.x = (e.clientX / innerWidth) * 2 - 1; raton.y = -(e.clientY / innerHeight) * 2 + 1; raton.f = 1; raton.ox = raton.x; raton.oy = raton.y; }, { passive: true });
  addEventListener('pointerdown', (e) => { raton.x = (e.clientX / innerWidth) * 2 - 1; raton.y = -(e.clientY / innerHeight) * 2 + 1; raton.f = 1; }, { passive: true });

  // Ajustes por sección (con variante -vertical)
  const num = (el, k, d) => { const v = el.dataset[vertical.matches ? `${k}Vertical` : k] ?? el.dataset[k]; return v == null ? d : +v; };
  const ajustes = (el) => ({ x: num(el, 'e3dX', 0), y: num(el, 'e3dY', 0), s: num(el, 'e3dEscala', 1), o: num(el, 'e3dOpacidad', 1) });
  const mezcla = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, s: p.s + (q.s - p.s) * t, o: p.o + (q.o - p.o) * t });

  // Estado a partir del scroll: forma de la sección activa; cerca del borde con la siguiente, transición
  const ZONA = 0.65; // fracción de pantalla en la que se pasa de una sección a la siguiente
  const objetivo = () => {
    const vh = innerHeight, ref = vh * 0.62;
    let i = 0; for (let k = 0; k < tramos.length; k++) if (tramos[k].el.getBoundingClientRect().top <= ref) i = k;
    const t0 = tramos[i], r = t0.el.getBoundingClientRect(), sig = tramos[i + 1];
    const fin = t0.b ?? t0.a;
    // Transformación dentro de la sección (-hasta): de 0 (sección arriba del todo) a 1 justo antes de que empiece
    // la transición hacia la siguiente (borde inferior a ref + ZONA). Las secciones con -hasta deben ser altas (≥ 160svh).
    let a = t0.a, b = fin, t = t0.b == null ? 0 : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - ref - vh * ZONA)));
    let aj = ajustes(t0.el);
    if (sig) {
      const top = sig.el.getBoundingClientRect().top, k = Math.min(1, Math.max(0, (ref + vh * ZONA - top) / (vh * ZONA)));
      if (k > 0) { a = fin; b = sig.a; t = k; aj = mezcla(aj, ajustes(sig.el), k); }
    }
    return { a, b, t, aj };
  };

  // Rendimiento: si va lento, baja la resolución (una vez)
  let ultimo = performance.now(), acum = 0, cuenta = 0, bajado = false;
  let tiempo = 0, aj = ajustes(tramos[0]?.el || document.body), par = '';
  const intro = { v: 0 };
  const t0 = performance.now();
  render.setAnimationLoop(() => {
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - ultimo) / 1000); ultimo = ahora; tiempo += dt;
    acum += dt; cuenta++;
    if (acum > 2) { estado.fps = Math.round(cuenta / acum); if (!bajado && estado.fps < 32 && dpr > 1) { bajado = true; dpr = 1; medir(); estado.dpr = dpr; } acum = 0; cuenta = 0; }
    if (document.hidden) return;
    const o = objetivo();
    const s = 1 - Math.pow(0.0015, dt); // suavizado independiente de los fps
    aj = mezcla(aj, o.aj, s);
    // Mismo par de formas: t se suaviza. Par nuevo: t salta (en el borde ambos pares dibujan la misma forma)
    if (par !== `${o.a}>${o.b}`) { par = `${o.a}>${o.b}`; U.uT.value = o.t; } else U.uT.value += (o.t - U.uT.value) * s;
    U.uA.value = o.a; U.uB.value = o.b;
    intro.v = Math.min(1, (ahora - t0) / 2600); U.uIntro.value = 1 - Math.pow(1 - intro.v, 3);
    U.uTime.value = tiempo;
    raton.f *= Math.pow(0.25, dt); U.uMouseF.value = raton.f;
    U.uMouse.value.set(raton.x, raton.y);
    U.uOpacidad.value = aj.o;
    grupo.position.set(aj.x, aj.y, 0); grupo.scale.setScalar(aj.s);
    grupo.rotation.y += ((raton.ox * 0.35 + Math.sin(tiempo * 0.15) * 0.25) - grupo.rotation.y) * s * 0.5;
    grupo.rotation.x += ((-raton.oy * 0.2) - grupo.rotation.x) * s * 0.5;
    Object.assign(estado, { a: claves[o.a], b: claves[o.b], t: +U.uT.value.toFixed(3), opacidad: +aj.o.toFixed(3) });
    estado.dibujando = aj.o > 0.01;
    lienzo.style.visibility = estado.dibujando ? '' : 'hidden';
    if (estado.dibujando) render.render(escena, camara);
  });
  estado.listo = true;
  document.documentElement.classList.add('e3d-listo');
}

if (lienzo) iniciar().catch((e) => {
  console.warn('[escena-3d] sin escena 3D:', e.message);
  document.documentElement.classList.add('e3d-sin-webgl');
  estado.error = e.message;
});

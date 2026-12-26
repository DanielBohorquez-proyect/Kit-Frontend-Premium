/* ============================================================
   METAL 3D (skill landing-escena-3d) · módulo ES, sin build.
   Un lienzo FIJO a pantalla completa con piezas de metal (cromo + metal del color de la marca, reflejos de estudio y
   brillo) que cambian con el scroll: cada pieza se rompe en fragmentos que giran y flotan, y los fragmentos vuelven a
   montarse en la pieza de la sección siguiente. Piezas: «logo» (el SVG de la marca, extruido), las formas «embudo»,
   «orbitas» y «barras», y cualquier SVG con data-svg-<nombre>="…" en el lienzo (p. ej. un titular en contornos:
   data-svg-titulo; relleno casi negro = cromo, otro color = metal de ese color).
   Import map (Three.js autoalojado, con addons):
     <script type="importmap">{"imports":{"three":"./assets/vendor/three/0.187.0/three.module.js",
       "three/addons/":"./assets/vendor/three/0.187.0/addons/"}}</script>
     <canvas class="m3d" data-metal-3d data-svg="assets/logo.svg" [data-intro="esperar"] [data-profundidad="0.12"] aria-hidden="true"></canvas>
   Marcas (cualquier elemento, en el orden del documento):
     data-metal="logo|embudo|orbitas|barras" [data-metal-rompe="0…1"] [data-metal-x] [data-metal-y] [data-metal-escala]
     y sus variantes para pantallas verticales: data-metal-x-vertical, data-metal-y-vertical, data-metal-escala-vertical, data-metal-rompe-vertical.
     [data-metal-anclar]: la pieza vive DENTRO del elemento (un hueco de la maqueta): lo sigue con el scroll y su tamaño
     sale del elemento (x/y pasan a ser desplazamientos y escala, un factor). data-metal-anclar="#id": vive dentro de OTRO
     elemento (p. ej. un hueco fijo con sticky) y la marca solo pone el momento del scroll: así la rotura va «rayada» al scroll.
     data-metal-ajuste="contener": la pieza SVG cabe entera en el hueco (titulares); sin él, se ajusta al lado menor.
     data-metal-vertical="otra": en pantallas verticales la marca usa otra pieza (p. ej. el titular en 3 líneas).
     data-metal-mira="0…1": cuánto se inclina hacia el puntero (1 por defecto).
     data-metal-raton="0…1": cuánto se deshace la pieza bajo el puntero (0,22 por defecto; ~0,6 = se deshace al pasar por encima).
     data-metal-respira="0…1": la pieza rota «intenta formarse» cada ~6 s (baja su rotura esa cantidad) y se vuelve a dispersar.
     data-metal-holograma="0…1" (piezas SVG): su contorno en líneas de luz que laten (la silueta vacía que se rellena al montarse).
     data-metal-con="otra" + data-metal-con-* (los mismos ajustes): una segunda pieza en la misma marca (p. ej. logo + titular).
     data-metal-hacia="otra" (o data-metal-con-hacia): al romperse, sus fragmentos vuelan en espiral hasta esa pieza (el
     titular que se convierte en el logo).
   - Manda la última marca cuyo borde superior pasó el 62 % de la pantalla. Cuando la siguiente se acerca (65 % de
     pantalla, o su data-metal-zona[-vertical]), transición: si es la misma pieza, se interpolan la rotura y la posición; si es otra, la actual se rompe y
     se apaga mientras la nueva se monta desde fragmentos (que llegan en espiral). Al terminar de montarse una pieza, una
     onda de luz recorre el suelo y destella el horizonte.
   - Unidades: la vista mide ~3,15 de alto (y hacia arriba, 0 = centro). El logo mide 3 de ancho; las formas, ~2,4 de alto.
   - Lienzo TRANSPARENTE (sin fondo propio ni posprocesado): se ve el fondo real de la página. Color: --m3d-acento (metal de color de las formas).
   - Ratón: la pieza lo mira (se inclina hacia él; en táctil, hacia el último toque), un foco de luz blanca lo sigue y hace
     brillar el metal (en táctil gira solo), y la pieza se deshace un poco cerca del puntero.
   - data-suavizado="0.04" (lienzo): fracción que queda por recorrer tras 1 s al romper/montar. Más alto = más lento y
     apreciable (0,15 ≈ 2 s); la posición nunca se suaviza. data-intro="esperar": las piezas empiezan rotas y se montan con
     lienzo.__m3d.aparecer() (p. ej. al acabar un vídeo de intro); hasta entonces no pinta (la intro lo tapa y no le quita fluidez).
   - data-suelo (lienzo): suelo de rejilla INFINITO bajo las piezas (se pierde en el horizonte), sin
     parpadeo (líneas suavizadas por píxel que a lo lejos se vuelven bruma), con su horizonte, un charco de luz que sigue al
     puntero, «pulsos de datos» que viajan por algunas líneas, el brillo del metal bajo la pieza visible y una cámara que se
     mueve un poco con el puntero. Avanza despacio solo y con el scroll. Cada marca puede apagarlo: data-metal-suelo="0…1".
   - data-horizonte="0.66" [data-horizonte-vertical="0.7"] (lienzo): altura del horizonte (0 arriba, 1 abajo; por defecto,
     0,5). El suelo se inclina un poco para conseguirlo; la cámara no se mueve. La maqueta coloca el titular encima.
   - data-amanecer (lienzo, con data-suelo): al montarse (aparecer() o al cargar), la línea del horizonte se enciende desde
     el centro, sube un resplandor (blanco con borde del color de la marca), un contraluz perfila el metal y la rejilla se
     ilumina desde el horizonte hacia la cámara (~3 s). Después queda un resplandor suave.
   - data-metal-tenue="0…1" (marca): quita color y brillo a las piezas en esa sección (p. ej. fragmentos detrás de un vídeo).
   - Sin WebGL 2 o con «Reducir movimiento»: html.m3d-sin-webgl (la página enseña su imagen de respaldo).
   - data-dpr="2" (lienzo): resolución máxima (1,5 por defecto: a pantalla completa más no se nota). data-calidad="alta": curvas y
     biseles más finos y antialias también en el móvil (para una pieza protagonista, p. ej. el logo de una pantalla de carga).
     data-acabado="pulido": metal de color profundo (sin aclarar) con laca que refleja en plata, cromo de espejo, estudio con
     tiras de luz (bandas de plata que se mueven al inclinarse) y tono neutro (no vira los rojos a rosa).
   - lienzo.__m3d.detener(): para el bucle y libera la GPU (p. ej. al retirar una pantalla de carga con el lienzo dentro).
   Estado para pruebas: lienzo.__m3d = { listo, webgl, fps, dpr, triangulos, piezas: { nombre: { rompe, encoge } }, aparecer(), detener() }.
   ============================================================ */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const lienzo = document.querySelector('[data-metal-3d]');
const estado = { listo: false, webgl: false, fps: 0, piezas: {}, aparecer() { estado._aparecer = true; } };
if (lienzo) lienzo.__m3d = estado;
const PULIDO = lienzo?.dataset.acabado === 'pulido'; // data-acabado="pulido"

// Fragmentos: cada triángulo gira sobre su centro y sale hacia fuera según uRompe (0 entero, 1 roto) y, roto, sigue
// girando despacio (destellos). uEncoge (1 → 0) los apaga uno a uno. Cerca del puntero, rotura local suave.
const PARCHE_NORMAL = /* glsl */`
  float m3dLocal = uRatonF * exp(-dot(aCentro.xy - uRaton, aCentro.xy - uRaton) / 0.09);
  float m3dR = clamp((uRompe - aAzar.w * 0.45) / 0.55, 0.0, 1.0);
  m3dR = max(m3dR * m3dR * (3.0 - 2.0 * m3dR), m3dLocal * uRatonK);
  float m3dE = clamp((uEncoge - aAzar.y * 0.4) / 0.6, 0.0, 1.0);
  vec3 m3dK = normalize(aAzar.xyz - 0.5 + 0.0001);
  float m3dA = m3dR * ((aAzar.x - 0.5) * 9.0 + uTiempo * (aAzar.z - 0.5) * 1.6);
  vec3 objectNormal = m3dRot(vec3(normal), m3dK, m3dA);`;
const PARCHE_VERTICE = /* glsl */`
  vec3 transformed = m3dRot(position - aCentro, m3dK, m3dA) * (1.0 - m3dR * 0.55) * m3dE + aCentro;
  vec3 m3dDir = normalize(vec3(aCentro.xy, 0.0) * 0.8 + (aAzar.xyz - 0.5) * 1.6 + vec3(0.0, 0.0, 0.35));
  vec3 m3dO = m3dDir * m3dR * (1.2 + aAzar.w * 2.6)
    + vec3(sin(uTiempo * 0.5 + aAzar.z * 6.28) * 0.06, sin(uTiempo * 0.9 + aAzar.y * 6.28) * 0.08, 0.0) * m3dR;
  float m3dG = m3dR * (1.2 + aAzar.y * 1.4); // espiral: al montarse, los fragmentos llegan girando alrededor del centro
  m3dO.xy = mat2(cos(m3dG), sin(m3dG), -sin(m3dG), cos(m3dG)) * m3dO.xy;
  // uHaciaK = 1 (data-metal-hacia): al romperse, los fragmentos viajan en espiral hasta uHacia (otra pieza, en coordenadas locales)
  vec3 m3dH = uHacia - aCentro; float m3dGh = (1.0 - m3dR) * 2.4 * (aAzar.z - 0.25);
  m3dH = vec3(mat2(cos(m3dGh), sin(m3dGh), -sin(m3dGh), cos(m3dGh)) * m3dH.xy, m3dH.z) * m3dR + (aAzar.xyz - 0.5) * m3dR * (1.0 - m3dR) * 2.0;
  transformed += mix(m3dO, m3dH, uHaciaK);`;

function parchear(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aCentro; attribute vec4 aAzar;
        uniform float uRompe, uEncoge, uRatonF, uRatonK, uTiempo, uHaciaK; uniform vec2 uRaton; uniform vec3 uHacia;
        vec3 m3dRot(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a)); }`)
      .replace('#include <beginnormal_vertex>', PARCHE_NORMAL)
      .replace('#include <begin_vertex>', PARCHE_VERTICE);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTenue;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))), uTenue * 0.85) * (1.0 - uTenue * 0.65);');
  };
  return mat;
}

// Geometría sin índices + datos por fragmento (centro y azar). invertir: el SVG tiene la y hacia abajo (la matriz la voltea).
// trozo > 0: los triángulos de cada celda de ese tamaño forman UN fragmento rígido (trozos de metal, no polvo de puntitos)
function preparar(geo, matriz, invertir, trozo = 0.16) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (matriz) g.applyMatrix4(matriz);
  const pos = g.getAttribute('position'), n = pos.count;
  if (invertir) for (const at of [pos, g.getAttribute('normal'), g.getAttribute('uv')]) {
    if (!at) continue;
    const a = at.array, s = at.itemSize;
    for (let i = 0; i < n; i += 3) for (let k = 0; k < s; k++) { const t = a[(i + 1) * s + k]; a[(i + 1) * s + k] = a[(i + 2) * s + k]; a[(i + 2) * s + k] = t; }
  }
  const c = new Float32Array(n * 3), r = new Float32Array(n * 4), p = pos.array;
  const celdas = new Map(), claves = [];
  for (let i = 0; i < n; i += 3) {
    const cx = (p[i * 3] + p[i * 3 + 3] + p[i * 3 + 6]) / 3, cy = (p[i * 3 + 1] + p[i * 3 + 4] + p[i * 3 + 7]) / 3, cz = (p[i * 3 + 2] + p[i * 3 + 5] + p[i * 3 + 8]) / 3;
    const k = trozo > 0 ? `${Math.floor(cx / trozo)},${Math.floor(cy / trozo)},${Math.floor(cz / trozo)}` : i;
    let f = celdas.get(k);
    if (!f) celdas.set(k, f = { x: 0, y: 0, z: 0, n: 0, az: [Math.random(), Math.random(), Math.random(), Math.random()] });
    f.x += cx; f.y += cy; f.z += cz; f.n++; claves.push(f);
  }
  claves.forEach((f, j) => { for (let k = 0; k < 3; k++) { c.set([f.x / f.n, f.y / f.n, f.z / f.n], (j * 3 + k) * 3); r.set(f.az, (j * 3 + k) * 4); } });
  g.setAttribute('aCentro', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aAzar', new THREE.BufferAttribute(r, 4));
  return g;
}

const cromo = () => new THREE.MeshPhysicalMaterial(PULIDO ? { color: 0xf2f4f7, metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }
  : { color: 0xe9ebef, metalness: 1, roughness: 0.22, clearcoat: 0.5, clearcoatRoughness: 0.2 });
// pulido: el color de la marca tal cual (granate, no rosa), muy metálico, y una laca encima que refleja en plata
const metal = (c, extra) => new THREE.MeshPhysicalMaterial(PULIDO ? { color: c.clone().offsetHSL(0, 0.04, -0.02), metalness: 0.82, roughness: 0.3, envMapIntensity: 0.45, clearcoat: 1, clearcoatRoughness: 0.06, ...extra }
  : { color: c.clone().offsetHSL(0, 0.12, 0.1), metalness: 0.55, roughness: 0.36, clearcoat: 0.2, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: c.clone().offsetHSL(0, 0.2, 0.25), ...extra });

// Entorno de estudio OSCURO con pocos focos (softbox arriba, tira lateral, luz de acento): reflejos nítidos de producto
function estudio() {
  const e = new THREE.Scene(); e.background = new THREE.Color(0x040303);
  const foco = (w, h, rgb, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); e.add(m); };
  foco(7, 1.6, [3.2, 3.2, 3.2], [0, 5, 1]);         // softbox cenital
  foco(0.7, 6, [2.4, 2.4, 2.5], [-5, 0.5, 1.5]);    // tira lateral izquierda
  foco(2, 5, [2.2, 0.32, 0.48], [5, -0.5, 1]);      // luz de acento a la derecha
  foco(5, 0.5, [0.9, 0.9, 1], [0, -4, 3]);          // rebote bajo
  if (!PULIDO) { foco(9, 5, [0.55, 0.55, 0.58], [0, 0.5, 7]); return e; } // panel frontal suave: el cromo se lee plateado
  // pulido: en vez del panel, tiras finas delante y a la derecha: el cromo y la laca dibujan bandas de plata que se mueven
  foco(9, 0.35, [1.6, 1.6, 1.7], [0, 1.6, 7]);
  foco(9, 0.22, [1, 1, 1.1], [0, -1.3, 7]);
  foco(0.35, 6, [1.8, 1.85, 2], [4.4, 0.5, 3]);
  foco(9, 5, [0.22, 0.22, 0.24], [0, 0.5, 7.3]); // fondo tenue: el cromo nunca se lee negro
  return e;
}


// ---------- Piezas: cada una devuelve { interior (Group), anim(t) } con sus mallas ya parcheadas ----------
// Desde un SVG (el logo o un titular): cada color es una capa extruida (casi negro → cromo; el resto → metal de su color).
// Mide 3 de ancho; devuelve su alto y su contorno en líneas de luz (holograma: data-metal-holograma).
// ligera (titulares, muchas formas): menos segmentos en curvas y biseles.
async function piezaSvg(U, svg, prof, movil, ligera, alta) {
  const datos = await new SVGLoader().loadAsync(svg);
  const crudas = [];
  for (const path of datos.paths) {
    const color = new THREE.Color().setStyle(path.userData?.style?.fill || '#888');
    for (const sh of SVGLoader.createShapes(path)) crudas.push({ sh, color }); // respeta la regla de relleno (huecos de O, A, %)
  }
  const caja = new THREE.Box2();
  for (const { sh } of crudas) for (const pt of sh.getPoints(4)) caja.expandByPoint(pt);
  const s = 3 / (caja.max.x - caja.min.x), cen = caja.getCenter(new THREE.Vector2());
  const m = new THREE.Matrix4().makeScale(s, -s, s).multiply(new THREE.Matrix4().makeTranslation(-cen.x, -cen.y, -prof / s / 2));
  const capas = new Map();
  for (const { sh, color } of crudas) {
    const k = color.getHexString();
    if (!capas.has(k)) capas.set(k, { color, formas: [] });
    capas.get(k).formas.push(sh);
  }
  const interior = new THREE.Group();
  const opc = { depth: prof / s, bevelEnabled: true, bevelThickness: prof / s * 0.18, bevelSize: prof / s * 0.126, bevelSegments: alta ? (movil ? 3 : 4) : movil || ligera ? 2 : 3, curveSegments: alta ? (movil ? 6 : 9) : ligera ? (movil ? 3 : 4) : (movil ? 4 : 7) };
  for (const { color, formas } of capas.values()) {
    // en sRGB: en lineal el granate «parece» casi negro
    const mat = parchear(color.getHSL({}, THREE.SRGBColorSpace).l < 0.15 ? cromo() : metal(color), U);
    for (let i = 0; i < formas.length; i += 8) { // de 8 en 8 formas, cediendo entre tandas: no bloquea la página al cargar
      interior.add(new THREE.Mesh(preparar(new THREE.ExtrudeGeometry(formas.slice(i, i + 8), opc), m, true, 0), mat)); // por triángulos (las astillas largas del canto)
      await ceder();
    }
  }
  // holograma: el contorno de cada forma (y de sus huecos) en líneas finas, un poco por delante de la cara frontal
  const pts = [], tramo = (ps) => { for (let i = 0; i < ps.length; i++) { const a = ps[i], c = ps[(i + 1) % ps.length]; pts.push(a.x, a.y, 0, c.x, c.y, 0); } };
  for (const { sh } of crudas) { tramo(sh.getPoints(movil ? 6 : 12)); for (const h of sh.holes) tramo(h.getPoints(movil ? 6 : 12)); }
  const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  lg.applyMatrix4(new THREE.Matrix4().makeScale(s, -s, s).multiply(new THREE.Matrix4().makeTranslation(-cen.x, -cen.y, 0))).translate(0, 0, prof * 0.6);
  const holo = new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const lineas = new THREE.LineSegments(lg, holo); lineas.visible = false; interior.add(lineas);
  return { interior, anim() {}, holo, lineas, alto: (caja.max.y - caja.min.y) * s };
}

// Embudo: cono de cromo con borde de color; los «leads» (esferas) caen dentro y salen por la boca
function piezaEmbudo(U, acento) {
  const perfil = [[0.02, -1.2], [0.17, -1.2], [0.17, -0.55], [0.26, -0.18], [0.62, 0.32], [1.0, 0.78], [1.08, 0.92]];
  const interior = new THREE.Group(); interior.rotation.x = 0.42; // se ve la boca
  const cono = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 56);
  interior.add(new THREE.Mesh(preparar(cono), parchear(Object.assign(cromo(), { side: THREE.DoubleSide, roughness: 0.38, envMapIntensity: 0.65 }), U))); // más mate: el foco cenital no quema el interior
  const aro = new THREE.TorusGeometry(1.08, 0.055, 14, 72); aro.rotateX(Math.PI / 2); aro.translate(0, 0.92, 0);
  interior.add(new THREE.Mesh(preparar(aro), parchear(metal(acento), U)));
  const radio = (y) => { for (let i = 1; i < perfil.length; i++) if (y <= perfil[i][1]) { const [x0, y0] = perfil[i - 1], [x1, y1] = perfil[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return 1.1; };
  const leads = [];
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(preparar(new THREE.IcosahedronGeometry(0.085, 2)), parchear(metal(acento, { metalness: 0.7, roughness: 0.25 }), U));
    interior.add(l); leads.push(l);
  }
  return {
    interior,
    anim(t) {
      leads.forEach((l, i) => {
        const u = (t * 0.16 + i / leads.length) % 1, y = 1.55 - u * 3.05;
        const r = y > 0.92 ? 0.7 : Math.max(0, radio(y) - 0.12) * 0.8, a = u * 9 + i * 1.3;
        l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        l.scale.setScalar(Math.min(1, u * 8, (1 - u) * 8));
      });
    },
  };
}

// Órbitas: núcleo facetado de color, tres anillos de cromo que giran como un giroscopio y un «agente» en cada uno
function piezaOrbitas(U, acento) {
  const interior = new THREE.Group();
  interior.add(new THREE.Mesh(preparar(new THREE.IcosahedronGeometry(0.46, 1)), parchear(metal(acento, { flatShading: true, metalness: 0.7, roughness: 0.28 }), U)));
  const anillos = [[0.82, 0.3, 0.2], [1.08, 1.15, -0.4], [1.34, -0.7, 0.9]].map(([R, rx, rz], i) => {
    const g = new THREE.Group(); g.rotation.set(rx, 0, rz);
    const giro = new THREE.Group(); g.add(giro);
    const aro = new THREE.TorusGeometry(R, 0.024, 10, 120);
    giro.add(new THREE.Mesh(preparar(aro), parchear(cromo(), U)));
    const sat = new THREE.Mesh(preparar(new THREE.IcosahedronGeometry(0.075, 2)), parchear(i === 1 ? metal(acento, { metalness: 0.7 }) : cromo(), U));
    sat.position.x = R; giro.add(sat);
    interior.add(g);
    return { g, giro, v: [0.5, -0.35, 0.27][i] };
  });
  return {
    interior,
    anim(t) { anillos.forEach(({ g, giro, v }, i) => { giro.rotation.z = t * v + i * 2; g.rotation.y = Math.sin(t * 0.2 + i) * 0.35; }); },
  };
}

// Barras: columnas de color que suben (como la gráfica) y una flecha de cromo que las recorre hacia arriba
function piezaBarras(U, acento) {
  const interior = new THREE.Group(); interior.position.y = -0.25; // centra barras + flecha
  const altos = [0.55, 0.85, 1.2, 1.6, 2.1], base = -1.1, paso = 0.46, x0 = -paso * 2;
  const barras = altos.map((h, i) => {
    const f = new THREE.Shape(); const w = 0.3, rr = 0.05;
    f.moveTo(-w / 2 + rr, 0); f.lineTo(w / 2 - rr, 0); f.quadraticCurveTo(w / 2, 0, w / 2, rr); f.lineTo(w / 2, h - rr); f.quadraticCurveTo(w / 2, h, w / 2 - rr, h);
    f.lineTo(-w / 2 + rr, h); f.quadraticCurveTo(-w / 2, h, -w / 2, h - rr); f.lineTo(-w / 2, rr); f.quadraticCurveTo(-w / 2, 0, -w / 2 + rr, 0);
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2, curveSegments: 4 }); geo.translate(0, 0, -0.11);
    const m = new THREE.Mesh(preparar(geo), parchear(metal(acento), U)); m.position.set(x0 + i * paso, base, 0);
    interior.add(m); return m;
  });
  const pts = altos.map((h, i) => new THREE.Vector3(x0 + i * paso - 0.12, base + h + 0.28 - (i % 2) * 0.22, 0.25));
  pts.unshift(new THREE.Vector3(x0 - 0.45, base + 0.35, 0.25)); pts.push(new THREE.Vector3(x0 + 4 * paso + 0.4, base + 2.62, 0.25));
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
  interior.add(new THREE.Mesh(preparar(new THREE.TubeGeometry(curva, 90, 0.034, 10)), parchear(cromo(), U)));
  const punta = new THREE.ConeGeometry(0.1, 0.24, 18); punta.translate(0, 0.12, 0);
  const pm = new THREE.Mesh(preparar(punta), parchear(cromo(), U));
  pm.position.copy(pts.at(-1)); pm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangent(1).normalize());
  interior.add(pm);
  return { interior, anim(t) { barras.forEach((b, i) => { b.scale.y = 1 + Math.sin(t * 1.1 + i * 0.9) * 0.035; }); } };
}

// ---------- Suelo (data-suelo): rejilla infinita bajo las piezas y su horizonte (un velo en pantalla completa) ----------
// Celda más larga en profundidad: con la perspectiva se ve cuadrada y las líneas horizontales no se juntan tan pronto.
// El suelo baja un poco a lo lejos para que el horizonte quede a la altura pedida (data-horizonte), sin mover la cámara.
const SUELO_Y = -2.4, CELDA = 0.7, CELDA_Z = 1.75, TAN_FOV = Math.tan(THREE.MathUtils.degToRad(17.5));
const SUELO_FRAG = /* glsl */`
  uniform float uT, uAvance, uOpacidad, uFrente; uniform vec2 uFoco; uniform vec3 uBrillo, uAcento, uCam, uOnda;
  varying vec3 vP;
  float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  // línea suavizada: nunca más fina que un píxel y con su intensidad repartida (sin parpadeo); a lo lejos, su cobertura media
  float linea(float c, float w){
    float dw = max(fwidth(c), 1e-4), an = max(w, dw), d = abs(fract(c - 0.5) - 0.5);
    float l = (1.0 - smoothstep(an * 0.5, an * 0.5 + dw, d)) * (w / an);
    return mix(l, w, smoothstep(0.35, 0.9, dw));
  }
  void main(){
    vec2 p = vec2(vP.x / ${CELDA.toFixed(2)}, (vP.z + uAvance) / ${CELDA_Z.toFixed(2)});
    float d = length(vP.xz - uCam.xz), lejos = smoothstep(4.0, 80.0, d);
    float lx = linea(p.x, 0.03) * (1.0 + lejos * 5.0);        // las que van hacia el horizonte llegan hasta él
    float ly = linea(p.y, 0.012) * (1.0 + lejos * 2.5);        // más finas (la celda es más larga) y visibles hasta el fondo
    float lin = clamp(max(lx, ly), 0.0, 1.0);
    float bruma = smoothstep(20.0, 400.0, d);                  // se funde con el brillo del horizonte
    float lados = exp(-pow(vP.x / (d * 0.9 + 4.0), 2.0) * 1.6); // se apaga hacia los bordes de la PANTALLA, igual cerca que lejos
    float foco = 0.3 + 0.7 * exp(-dot(vP.xz - uFoco, vP.xz - uFoco) / 45.0);
    float col = floor(p.x + 0.5), hc = h1(col);                // pulsos: algunas líneas llevan una luz hacia el horizonte
    float pz = -fract(uT * (0.03 + hc * 0.025) + hc * 9.0) * 80.0;
    float pul = step(0.9, hc) * exp(-pow((p.y - pz) / 1.4, 2.0)) * clamp(linea(p.x, 0.05) * 3.0, 0.0, 1.0) * (1.0 - lejos * 0.7);
    float a = lin * 0.4 * foco * lados + bruma * 0.05 * lados;
    // amanecer (uFrente > 0): la rejilla se enciende desde el horizonte hacia ti, con una ola de luz en el frente
    float ve = smoothstep(uFrente, uFrente * 1.35 + 0.5, d), ola = exp(-pow((d - uFrente) / (uFrente * 0.12 + 0.4), 2.0)) * step(0.01, uFrente);
    a = a * ve + lin * ola * 0.55 * lados; pul *= ve;
    float od = length(vP.xz - vec2(uOnda.z, 0.0)); // onda de luz al montarse una pieza (radio, intensidad, x)
    a += uOnda.y * exp(-pow((od - uOnda.x) / (0.8 + uOnda.x * 0.1), 2.0)) * (lin * 1.2 + 0.06) * lados;
    float b = uBrillo.z * exp(-dot(vP.xz - uBrillo.xy, vP.xz - uBrillo.xy) / 3.5);
    vec3 c = vec3(0.86, 0.89, 0.94), cp = mix(c, uAcento * 2.4, step(0.8, fract(hc * 13.0)));
    float al = clamp(a + b * 0.22 + pul * 0.85, 0.0, 1.0);
    vec3 rgb = (c * a + mix(c, uAcento * 1.8, 0.4) * b * 0.22 + cp * pul * 0.85) / max(al, 1e-3);
    gl_FragColor = vec4(rgb, al * uOpacidad);
  }`;
function crearSuelo(acento) {
  const U = { uT: { value: 0 }, uAvance: { value: 0 }, uOpacidad: { value: 1 }, uFrente: { value: 0 }, uOnda: { value: new THREE.Vector3(0, 0, 0) }, uFoco: { value: new THREE.Vector2(0, -6) },
    uBrillo: { value: new THREE.Vector3(0, -2, 0) }, uAcento: { value: acento.clone() }, uCam: { value: new THREE.Vector3() } };
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2).translate(0, 0, -1990), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: SUELO_FRAG,
  }));
  malla.position.y = SUELO_Y;
  const H = { uY: { value: 0 }, uOpacidad: { value: 1 }, uAncho: { value: 1 }, uSol: { value: 0 }, uAcento: { value: acento.clone() } };
  const horizonte = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: H, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform float uY, uOpacidad, uAncho, uSol; uniform vec3 uAcento; varying vec2 vU;
      void main(){ float dy = vU.y - uY, ax = abs(vU.x), lado = 1.0 - smoothstep(0.05, 1.0, ax);
        float abre = 1.0 - smoothstep(uAncho * 1.1 - 0.12, uAncho * 1.1, ax); // la línea se enciende desde el centro
        float lin = (exp(-dy * dy / 0.006) * 0.07 + exp(-dy * dy / 0.000012) * 0.5) * lado * abre;
        // amanecer: resplandor que sube por detrás del horizonte (blanco en el centro, con el borde del color de la marca)
        float sol = uSol * exp(-ax * ax / 0.3) * (dy > 0.0 ? exp(-dy / 0.2) : exp(dy / 0.025)) * 0.5;
        vec3 cs = mix(vec3(1.0, 0.96, 0.93), uAcento * 2.2, smoothstep(0.05, 0.6, ax + dy * 0.8));
        float a = lin + sol;
        gl_FragColor = vec4((vec3(0.88, 0.91, 0.96) * lin + cs * sol) / max(a, 1e-3), min(a, 1.0) * uOpacidad); }`,
  }));
  malla.renderOrder = -2; horizonte.renderOrder = -3; malla.frustumCulled = horizonte.frustumCulled = false;
  const suelo = { malla, horizonte, U, H, op: 1, tan: 0 };
  suelo.inclinar = (f) => { suelo.tan = Math.max(0, 2 * f - 1) * TAN_FOV; malla.rotation.x = -Math.atan(suelo.tan); }; // f: altura del horizonte (0 arriba, 1 abajo)
  return suelo;
}

const ceder = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); // reparte la preparación entre fotogramas
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function iniciar() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && lienzo.dataset.reducido !== 'ignorar') throw new Error('movimiento reducido');
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('sin WebGL2');
  const movil = matchMedia('(max-width: 767px)').matches;
  const vertical = matchMedia('(orientation: portrait)');
  const tactil = matchMedia('(hover: none)').matches;
  const marcas = [...document.querySelectorAll('[data-metal]')];
  const css = getComputedStyle(lienzo);
  const col = (v, d) => new THREE.Color(css.getPropertyValue(v).trim() || d);
  const acento = col('--m3d-acento', '#7d1526');

  // --- Render (transparente), escena y luz ---
  const render = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: !movil || lienzo.dataset.calidad === 'alta', powerPreference: 'high-performance' });
  render.setClearColor(0x000000, 0);
  render.toneMapping = PULIDO ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping; render.toneMappingExposure = 1.05; // Neutral: sin virar el granate a rosa
  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(estudio(), 0.02).texture; pmrem.dispose();
  const luzClave = new THREE.DirectionalLight(0xffffff, 1.8); luzClave.position.set(-3, 4, 5); escena.add(luzClave);
  const luzAcento = new THREE.PointLight(0xc0304a, 22, 12); luzAcento.position.set(3, -1.5, 2.5); escena.add(luzAcento);
  const foco = new THREE.PointLight(0xfff4e6, 0, 9); foco.position.set(0, 0, 2.6); escena.add(foco); // luz «de sol» que sigue al puntero
  const contraluz = new THREE.DirectionalLight(0xfff1ea, 0); contraluz.position.set(0, -0.6, -4); escena.add(contraluz); // el amanecer perfila el metal desde detrás
  await ceder();

  // --- Piezas que usan las marcas de la página ---
  const tenue = { value: 0 }; // uniforme compartido por todas las piezas
  const fabricas = { embudo: piezaEmbudo, orbitas: piezaOrbitas, barras: piezaBarras };
  const piezas = new Map();
  let triangulos = 0;
  const nombres = new Set(marcas.flatMap((m) => [m.dataset.metal, m.dataset.metalVertical, m.dataset.metalCon, m.dataset.metalConVertical]).filter(Boolean));
  for (const nombre of nombres) {
    const U = { uTenue: tenue, uRompe: { value: 1 }, uEncoge: { value: 0 }, uRatonF: { value: 0 }, uRatonK: { value: 0.22 }, uTiempo: { value: 0 }, uRaton: { value: new THREE.Vector2(99, 99) },
      uHacia: { value: new THREE.Vector3() }, uHaciaK: { value: 0 } };
    const svg = nombre === 'logo' ? lienzo.dataset.svg : lienzo.dataset['svg' + nombre.replace(/(^|-)(\w)/g, (_, a, b) => b.toUpperCase())]; // data-svg-<nombre>
    let p;
    if (fabricas[nombre]) p = fabricas[nombre](U, acento);
    else if (svg) p = await piezaSvg(U, svg, +(lienzo.dataset.profundidad || 0.12), movil, nombre !== 'logo', lienzo.dataset.calidad === 'alta');
    else { console.warn('[metal-3d] pieza desconocida:', nombre); continue; }
    const pivote = new THREE.Group(); pivote.add(p.interior); pivote.visible = false; escena.add(pivote);
    p.interior.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; triangulos += o.geometry.getAttribute('position').count / 3; } });
    piezas.set(nombre, { ...p, U, pivote, r: 1, e: 0, x: 0, y: 0, s: 1, armada: false });
    estado.piezas[nombre] = { rompe: 1, encoge: 0 };
    await ceder();
  }

  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 4500); camara.position.z = 5;
  const suelo = lienzo.hasAttribute('data-suelo') ? crearSuelo(acento) : null;
  if (suelo) escena.add(suelo.malla, suelo.horizonte);
  const lejos = new THREE.Vector3();
  await render.compileAsync(escena, camara); // sin tirón al aparecer cada pieza

  let dpr = Math.min(devicePixelRatio || 1, +(lienzo.dataset.dpr || 1.5)); // pantalla completa: más de 1,5 no se nota y cuesta fluidez
  const medir = () => {
    const w = Math.max(1, lienzo.clientWidth), h = Math.max(1, lienzo.clientHeight);
    render.setPixelRatio(dpr); render.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    if (suelo) suelo.inclinar(+((vertical.matches && lienzo.dataset.horizonteVertical) || lienzo.dataset.horizonte || 0.5));
  };
  medir(); new ResizeObserver(medir).observe(lienzo);
  Object.assign(estado, { webgl: true, triangulos: Math.round(triangulos), dpr });

  // --- Puntero: inclinación + rotura local (rayo contra el plano z = 0, en coordenadas de cada pieza) ---
  const raton = { x: 0, y: 0, f: 0, t: 0, hay: false };
  const mover = (cx, cy) => { raton.x = (cx / innerWidth) * 2 - 1; raton.y = -(cy / innerHeight) * 2 + 1; raton.hay = true; raton.f = 1; raton.t = performance.now(); };
  addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
  addEventListener('pointermove', (e) => mover(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
  const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), punto = new THREE.Vector3(), local = new THREE.Vector3();

  // --- Destino de cada pieza según las marcas (ver la cabecera) ---
  const num = (el, k, d) => { const v = el.dataset[vertical.matches ? `${k}Vertical` : k] ?? el.dataset[k]; return v == null ? d : +v; };
  const ALTO = 2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * 5; // alto de la vista en z = 0 (fov 35, cámara en z 5)
  // pre = 'metal' (la pieza de la marca) o 'metalCon' (su compañera, data-metal-con-*)
  const ajustes = (el, pre) => {
    const n = (k, d) => num(el, pre + k, d);
    const a = { p: (vertical.matches && el.dataset[pre + 'Vertical']) || el.dataset[pre], r: n('Rompe', 0), x: n('X', 0), y: n('Y', 0), s: n('Escala', 1),
      mira: n('Mira', 1), raton: n('Raton', 0.22), resp: n('Respira', 0), holo: n('Holograma', 0), hacia: el.dataset[pre + 'Hacia'] || '' };
    if ((pre + 'Anclar') in el.dataset) { // la pieza vive dentro del elemento (lo sigue con el scroll y toma su tamaño)
      const sel = el.dataset[pre + 'Anclar'];
      const b = ((sel && document.querySelector(sel)) || el).getBoundingClientRect(), vh = lienzo.clientHeight || innerHeight, vw = lienzo.clientWidth || innerWidth; // el lienzo (100lvh) puede ser más alto que la ventana
      a.x += ((b.left + b.width / 2) / vw - 0.5) * ALTO * (vw / vh);
      a.y += (0.5 - (b.top + b.height / 2) / vh) * ALTO;
      const pz = piezas.get(a.p);
      if (el.dataset[pre + 'Ajuste'] === 'contener' && pz?.alto) a.s *= Math.min(b.width / vh * ALTO / 3, b.height / vh * ALTO / pz.alto); // cabe entera (titulares)
      else a.s *= Math.min(b.width, b.height) / vh * ALTO / 2.7;
    }
    return a;
  };
  const piezasDe = (el) => [ajustes(el, 'metal'), ...(el.dataset.metalCon ? [ajustes(el, 'metalCon')] : [])];
  const mezcla = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, s: a.s + (b.s - a.s) * k });
  const mezclaN = (a, b, k, c) => a[c] + (b[c] - a[c]) * k;
  let sueloObj = 1, tenueObj = 0;
  const destinos = () => {
    const vh = innerHeight, ref = vh * 0.62;
    let i = 0; for (let k = 0; k < marcas.length; k++) if (marcas[k].getBoundingClientRect().top <= ref) i = k;
    const sig = marcas[i + 1];
    const Z = vh * (sig ? num(sig, 'metalZona', 0.65) : 0.65); // zona de transición (fracción de pantalla), la marca la puede acortar
    const k = sig ? Math.min(1, Math.max(0, (ref + Z - sig.getBoundingClientRect().top) / Z)) : 0;
    const sA = num(marcas[i], 'metalSuelo', 1); sueloObj = sA + ((sig ? num(sig, 'metalSuelo', 1) : sA) - sA) * k;
    const tA = num(marcas[i], 'metalTenue', 0); tenueObj = tA + ((sig ? num(sig, 'metalTenue', 0) : tA) - tA) * k;
    const A = piezasDe(marcas[i]), D = {};
    if (k <= 0) { for (const a of A) D[a.p] = { ...a, e: 1 }; return D; }
    const B = piezasDe(sig);
    // la misma pieza en las dos marcas: se interpola; si cambia, la de antes se rompe y se apaga mientras la nueva se monta
    for (const a of A) {
      const b = B.find((x) => x.p === a.p);
      if (b) { D[a.p] = { ...a, ...mezcla(a, b, k), r: mezclaN(a, b, k, 'r'), mira: mezclaN(a, b, k, 'mira'), holo: mezclaN(a, b, k, 'holo'), resp: a.resp * (1 - k), e: 1 }; continue; }
      D[a.p] = { ...a, ...(a.hacia ? {} : mezcla(a, B[0], k)), r: a.r + (1 - a.r) * suave(0, 0.6, k), e: 1 - suave(0.3, 1, k), holo: a.holo * (1 - k), resp: 0 };
    }
    for (const b of B) if (!D[b.p]) D[b.p] = { ...b, ...mezcla(A[0], b, k), r: 1 + (b.r - 1) * suave(0.4, 1, k), e: suave(0, 0.7, k), holo: b.holo * k };
    return D;
  };

  const resto = +(lienzo.dataset.suavizado || 0.04);
  let entrada = 1, montando = lienzo.dataset.intro !== 'esperar', tMontaje = 0, tAm = 0;
  const amanecer = !!suelo && lienzo.hasAttribute('data-amanecer');
  let onda = 9, ondaX = 0; // onda de luz por el suelo cuando una pieza termina de montarse
  let previo = performance.now(), t = 0, acum = 0, cuenta = 0, bajado = false, primero = true;
  render.setAnimationLoop(() => {
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - previo) / 1000); previo = ahora;
    acum += dt; cuenta++;
    if (acum > 2) { estado.fps = Math.round(cuenta / acum); if (!bajado && estado.fps < 45 && dpr > 1) { bajado = true; dpr = 1; medir(); estado.dpr = 1; } acum = 0; cuenta = 0; }
    if (estado._aparecer) { montando = true; estado._aparecer = false; }
    if (document.hidden || (!montando && !primero)) return; // con intro: nada compite con su vídeo
    t += dt;
    if (montando) tAm += dt;
    if (montando && entrada > 0) { tMontaje += dt; const k = Math.min(1, tMontaje / 2.2); entrada = 1 - (1 - Math.pow(1 - k, 3)); }

    const D = destinos();
    const sv = primero ? 1 : 1 - Math.pow(resto, dt); primero = false; // romper y montar, sin prisa (data-suavizado) // la posición no se suaviza: sigue al scroll sin retraso
    if (raton.hay) rayo.setFromCamera({ x: raton.x, y: raton.y }, camara);
    raton.f *= Math.pow(0.35, dt);
    const sigue = raton.hay && (!tactil || ahora - raton.t < 4000);
    const ix = sigue ? raton.x : Math.sin(t * 0.5) * 0.5, iy = sigue ? raton.y : Math.sin(t * 0.37) * 0.3;
    // foco: sobre el puntero (a 2,6 por delante de la pieza); sin puntero, da vueltas despacio
    const fx = sigue ? ix * ALTO * 0.5 * camara.aspect : Math.sin(t * 0.35) * 2.2, fy = sigue ? iy * ALTO * 0.5 : Math.cos(t * 0.27) * 1.1;
    foco.position.x += (fx - foco.position.x) * Math.min(1, dt * 4); foco.position.y += (fy - foco.position.y) * Math.min(1, dt * 4);
    foco.intensity += (14 - foco.intensity) * Math.min(1, dt * 2);
    const pulso = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 / 6.5)), 3); // data-metal-respira: la pieza «intenta formarse» cada ~6 s
    const latido = Math.exp(-Math.pow(((t % 1.6) - 0.1) / 0.09, 2)) + 0.6 * Math.exp(-Math.pow(((t % 1.6) - 0.38) / 0.09, 2)); // del holograma
    onda += dt;
    for (const [nombre, pz] of piezas) {
      const d = D[nombre] || { r: 1, e: 0, x: pz.x, y: pz.y, s: pz.s, mira: 1, resp: 0, holo: 0, hacia: '' };
      const r = Math.max(d.r - d.resp * pulso, entrada);
      pz.r += (r - pz.r) * sv; pz.e += (d.e - pz.e) * sv;
      if (pz.r > 0.5) pz.armada = true;
      else if (pz.armada && pz.r < 0.06 && pz.e > 0.5) { pz.armada = false; onda = 0; ondaX = d.x; }
      if (pz.holo) { const o = d.holo * Math.min(1, pz.e) * (0.3 + 0.35 * latido + 0.5 * pulso); pz.holo.opacity = o; pz.lineas.visible = o > 0.003; }
      pz.x = d.x; pz.y = d.y; pz.s = d.s;
      const ve = pz.e > 0.002; pz.pivote.visible = ve;
      estado.piezas[nombre] = { rompe: +pz.r.toFixed(3), encoge: +pz.e.toFixed(3) };
      if (!ve) continue;
      pz.U.uRompe.value = pz.r; pz.U.uEncoge.value = pz.e; pz.U.uTiempo.value = t; pz.U.uRatonF.value = raton.f; pz.U.uRatonK.value = d.raton ?? 0.22;
      const pv = pz.pivote;
      const mira = d.mira ?? 1; // data-metal-mira: cuánto se inclina hacia el puntero
      pv.rotation.y += ((ix * 0.6 + Math.sin(t * 0.3) * 0.1) * mira - pv.rotation.y) * Math.min(1, dt * 2.5);
      pv.rotation.x += (-iy * 0.4 * mira - pv.rotation.x) * Math.min(1, dt * 2.5);
      pv.scale.setScalar(pz.s); pv.position.set(pz.x, pz.y + Math.sin(t * 0.8) * 0.03, 0);
      pz.anim(t);
      const obj = d.hacia && D[d.hacia]; // data-metal-hacia: sus fragmentos vuelan hasta esa pieza
      pz.U.uHaciaK.value = obj ? 1 : 0;
      if (obj) { pv.updateMatrixWorld(); pz.U.uHacia.value.set(obj.x, obj.y, 0); pz.interior.worldToLocal(pz.U.uHacia.value); }
      if (raton.hay && rayo.ray.intersectPlane(plano, punto)) { pv.updateMatrixWorld(); local.copy(punto); pz.interior.worldToLocal(local); pz.U.uRaton.value.set(local.x, local.y); }
    }
    luzAcento.position.x = 3 + Math.sin(t * 0.4) * 1.2;
    tenue.value += (tenueObj - tenue.value) * sv;
    if (suelo) {
      // cámara que sigue al puntero (en táctil, el balanceo lento): el suelo y el horizonte dan la sensación de 3D
      camara.position.x += (ix * 0.32 - camara.position.x) * Math.min(1, dt * 1.6);
      camara.position.y += (iy * 0.18 - camara.position.y) * Math.min(1, dt * 1.6);
      camara.lookAt(0, 0, 0); camara.updateMatrixWorld();
      suelo.op += (sueloObj - suelo.op) * sv;
      const vis = suelo.op > 0.01; suelo.malla.visible = suelo.horizonte.visible = vis;
      if (vis) {
        const U = suelo.U;
        U.uT.value = t; U.uOpacidad.value = suelo.H.uOpacidad.value = suelo.op;
        U.uAvance.value = t * 0.42 + (scrollY / innerHeight) * 1.5; // ~0,6 celdas/s solo y 2 celdas por pantalla de scroll
        U.uCam.value.copy(camara.position);
        U.uFoco.value.set(ix * 7, -5 + iy * 2.5);
        let sol = 0;
        if (amanecer) { // la línea del horizonte se enciende desde el centro, sube el resplandor y la rejilla se ilumina hacia ti
          const pf = suave(0.6, 2.8, tAm); sol = suave(0.3, 1.5, tAm) * (1 - 0.55 * suave(1.8, 4, tAm));
          suelo.H.uAncho.value = suave(0.1, 1.3, tAm); contraluz.intensity = sol * 3.2 * Math.min(1, suelo.op);
          U.uFrente.value = pf >= 1 ? 0 : 400 * Math.pow(0.002, pf);
        }
        U.uOnda.value.set(onda * 24, Math.max(0, 1 - onda / 1.8), ondaX); // la onda corre por el suelo y el horizonte destella
        suelo.H.uSol.value = sol + Math.max(0, 1 - onda / 0.9) * 0.5;
        let bx = 0, bi = 0; for (const pz of piezas.values()) { const w = pz.e * (1 - Math.min(1, pz.r * 1.4)); if (w > bi) { bi = w; bx = pz.x; } }
        U.uBrillo.value.set(bx, -1.8, bi);
        suelo.H.uY.value = lejos.set(camara.position.x, SUELO_Y - 1e4 * suelo.tan, -1e4).project(camara).y;
      }
    }
    render.render(escena, camara);
  });
  estado.detener = () => { render.setAnimationLoop(null); render.dispose(); estado.listo = false; };
  estado.listo = true;
  document.documentElement.classList.add('m3d-listo');
}

if (lienzo) iniciar().catch((e) => {
  console.warn('[metal-3d] sin metal 3D:', e.message);
  document.documentElement.classList.add('m3d-sin-webgl');
  estado.error = e.message;
});

// Taller de piezas para montar una escena de render: figuras, materiales y habitación. La escena lo usa; el motor no lo necesita.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const MAT = '/herramientas/salida/_materiales/'; // lo baja render-escena.mjs según materiales.txt
export const V = (...a) => new THREE.Vector3(...a), C = (c) => new THREE.Color(c), DOS = THREE.DoubleSide;
/** 0 → 1 suave entre dos momentos del recorrido: tramo(t, .2, .5) */
export const tramo = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);
export const entre = (a, b, k) => (a.isVector3 ? a.clone().lerp(b, k) : a + (b - a) * k);

export function crearTaller() {
  const escena = new THREE.Scene(), chocan = [], metales = [], brillan = [];
  let semilla = 7;
  const T = {
    escena, chocan, metales, brillan,
    /** azar con semilla: la escena sale idéntica en cada render */
    azar: (a = 0, b = 1) => { semilla = (semilla * 16807) % 2147483647; return a + (b - a) * semilla / 2147483647; },
    /** Coloca una pieza. `albedo`: color medio con el que devuelve luz; ponlo en lo grande (paredes, mesa), no en los detalles. `en`: grupo. */
    pon(geo, mat, x = 0, y = 0, z = 0, { sombra = true, giro, albedo, en = escena } = {}) {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; if (giro) m.rotation.set(...giro);
      if (albedo) { m.userData.albedo = C(albedo); chocan.push(m); } en.add(m); return m;
    },
    /** Pieza invisible que solo devuelve luz: para figuras con miles de caras (planta, cortina), más rápido que chocar con ellas */
    bulto: (geo, albedo, x, y, z) => T.pon(geo, new THREE.MeshBasicMaterial({ visible: false }), x, y, z, { albedo, sombra: false }),
    liso: (color, roughness = .8, x = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, shadowSide: DOS, ...x }),
    /** Material que da luz propia; se apaga y se enciende con `encendido` del guion */
    luce: (mat) => { brillan.push(mat); return mat; },
    metal: (m) => { metales.push(m); return m; },
    caja: (w, h, d, r = .004) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
    /** Figura de revolución: perfil [radio, altura] de abajo arriba. `suave`: une los puntos con curvas */
    torno(pts, n = 96, suave = false) {
      let p = pts.map(([r, y]) => new THREE.Vector2(r, y)); if (p[0].y > p.at(-1).y) p.reverse(); // al revés, las caras miran hacia dentro
      if (suave) p = new THREE.SplineCurve(p).getPoints(90).map((q) => q.setX(Math.max(0, q.x))); return new THREE.LatheGeometry(p, n);
    },
    async textura(f, rx = 1, ry = 1, color = false) {
      const t = await new THREE.TextureLoader().loadAsync(MAT + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
    },
    async hdr(f) { const t = await new HDRLoader().setDataType(THREE.FloatType).loadAsync(MAT + f); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = THREE.LinearFilter; return t; },
    /** Modelo glTF con sombras; `cada(malla)` para retocar materiales */
    async modelo(f, x, y, z, { escala = 1, giro = 0, cada } = {}) {
      const { scene: g } = await new GLTFLoader().loadAsync(MAT + f); g.position.set(x, y, z); g.scale.setScalar(escala); g.rotation.y = giro;
      g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.envMapIntensity = 0; cada?.(m); } }); escena.add(g); return g;
    },
    /** Cierra la habitación (menos el fondo): sin paredes, la luz se escapa y todo queda plano */
    habitacion(color, albedo = color) {
      const m = T.liso(color, .95); for (const [w, h, d, x, y, z] of [[4.3, .06, 4.4, .1, 1.93, 1.5], [4.3, .06, 4.4, .1, -.83, 1.5], [.06, 2.8, 4.4, -2.03, .55, 1.5], [.06, 2.8, 4.4, 2.23, .55, 1.5], [4.3, 2.8, .06, .1, .55, 3.7]]) T.pon(new THREE.BoxGeometry(w, h, d), m, x, y, z, { albedo });
    },
    /** Tablero con la veta a lo largo y a tamaño real */
    tablero(w, h, d, r, mat, x, y, z, albedo) {
      const t = T.caja(w, h, d, r), p = t.attributes.position, u = t.attributes.uv, q = t.attributes.normal;
      for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(q.getZ(i)) > .7 ? p.getY(i) + .3 : p.getZ(i) + .4, p.getX(i) * .8 + .37); return T.pon(t, mat, x, y, z, { albedo });
    },
  };
  return T;
}

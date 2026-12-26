// Segunda escena de ejemplo, la más corta posible: jarrón de cerámica y limones con luz de ventana, de día. Sirve de punto de partida
// para un producto quieto sobre una mesa. Medidas en metros; la mesa está en y = 0.
import * as THREE from 'three';
import { C, V, crearTaller, entre } from './taller.js';

export default async function jarron() {
  const T = crearTaller(), { bulto, caja, liso, pon, textura, torno } = T;

  // Pared de yeso, habitación clara y mesa
  T.habitacion('#d8d2c6');
  const fondo = pon(new THREE.BoxGeometry(4.3, 2.8, .06), liso('#d9cdb9', .95, { map: await textura('yeso_color.jpg', 3, 2, true), normalMap: await textura('yeso_normal.jpg', 3, 2) }), .1, .55, -.55, { albedo: '#c9bda8' }); fondo.castShadow = false;
  T.tablero(2.1, .04, .8, .006, liso('#c9b299', .6, { map: await textura('nogal_color.jpg', 1, 1, true), normalMap: await textura('nogal_normal.jpg', 1, 1) }), 0, -.02, -.1, '#8a6a4e');

  // El objeto: un perfil [radio, altura] girado, con esmalte a medias
  const barro = liso('#e8e0d2', .5, { normalMap: await textura('yeso_normal.jpg', 2, 1), normalScale: new THREE.Vector2(.25, .25), clearcoat: .35, clearcoatRoughness: .3 });
  pon(torno([[0, 0], [.05, 0], [.062, .008], [.088, .05], [.1, .1], [.094, .15], [.066, .2], [.036, .236], [.027, .262], [.028, .29], [.038, .312], [.0405, .3145], [.037, .3145], [.025, .29], [.022, .262], [0, .255]], 128, true), barro, -.03, 0, 0);
  bulto(new THREE.CylinderGeometry(.06, .08, .24, 24), '#cfc6b6', -.03, .12, 0);
  for (const [x, z, giro] of [[.115, .075, .5], [.2, .02, 2.3]]) (await T.modelo('limon/lemon_2k.gltf', x, .0335, z)).rotation.set(0, giro, Math.PI / 2); // tumbados

  // Ventana fuera de cuadro: un panel de luz pequeño y fuerte, y delante unos listones que dejan su sombra en la pared
  const liston = liso('#ffffff'); for (const y of [.12, .5, .88]) pon(caja(.02, .035, 1.1), liston, -1.05, y + .25, .75); for (const z of [.35, .75, 1.15]) pon(caja(.02, 1.1, .035), liston, -1.05, .75, z);
  const desde = V(-1.9, 1.35, 1.35), a = V(0, .12, -.1).sub(desde).normalize(), lado = V(0, 1, 0).cross(a).normalize();
  return {
    ...T, fija: 0,
    guion: (t) => { const pos = entre(V(.1, .34, 2.2), V(.02, .28, 1.6), t), mira = V(.035, .165, 0); return { pos, mira, fov: 16, foco: pos.distanceTo(mira) - .04, apertura: .012 }; },
    paneles: [
      { pos: desde, n: a, x: lado.clone().multiplyScalar(.07), y: a.clone().cross(lado).multiplyScalar(.07), color: C('#ffe2bd'), flujo: 170 },
      { pos: V(.6, 1.75, 1.9), n: V(-.2, -.75, -.6).normalize(), x: V(1.4, 0, 0), y: V(0, .5, -1), color: C('#cfdcf2'), flujo: 8 },
    ],
    revelado: { exposicion: 1.6, vineta: .2, halo: .04 },
  };
}

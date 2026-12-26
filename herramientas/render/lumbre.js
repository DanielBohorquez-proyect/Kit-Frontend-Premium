// Escena de ejemplo «Lumbre» (marca ficticia): lámpara de mesa de noche junto a la ventana. Misma composición en dos acabados 3D:
// realista (materiales fotografiados CC0) y estilizado (formas de juguete y color liso). Medidas en metros; la mesa está en y = 0.
import * as THREE from 'three';
import { C, DOS, V, crearTaller, entre, tramo } from './taller.js';

export default async function lumbre({ acabado }) {
  const real = acabado !== 'estilizado', T = crearTaller(), { azar, bulto, caja, escena, liso, luce, metal, pon, textura } = T, torno = (p, n) => T.torno(p, n, !real);
  const conVolumen = (m) => { m.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= .42 + .58 * pow( abs( dot( normal, normalize( vViewPosition ) ) ), .8 );'); }; return m; }; // la tela vista de canto deja pasar menos luz

  // ---- habitación: cerrada por todos lados, para que la luz rebote como en una de verdad
  const pared = real ? liso('#4d5564', .92, { map: await textura('yeso_color.jpg', 1.6, 1.6, true), normalMap: await textura('yeso_normal.jpg', 1.6, 1.6), normalScale: new THREE.Vector2(.7, .7) }) : liso('#4a4a80', .85);
  const albPared = real ? '#454c59' : '#4a4a80', Z = -.62, x0 = -.27, x1 = .95, y0 = .085, y1 = 1.35; // hueco de la ventana
  const plano = (w, h) => new THREE.BoxGeometry(w, h, .06), uvReal = (g, w, h) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h); return g; };
  const muro = (a, b, c, d) => pon(uvReal(plano(b - a, d - c), b - a, d - c), pared, (a + b) / 2, (c + d) / 2, Z - .03, { albedo: albPared });
  muro(-2, x0, -.8, 1.9); muro(x1, 2.2, -.8, 1.9); muro(x0, x1, -.8, y0); muro(x0, x1, y1, 1.9);
  T.habitacion(real ? '#8f8a80' : '#5a5690');

  // ---- ventana
  const marco = real ? liso('#17181b', .42) : liso('#2b2a55', .6), g = real ? .032 : .055, rm = real ? .004 : .022;
  const barra = (w, h, x, y, d = .07) => pon(caja(w, h, d, rm), marco, x, y, Z + .012, {});
  barra(g, y1 - y0, x0 + g / 2, (y0 + y1) / 2); barra(x1 - x0, g, (x0 + x1) / 2, y0 + g / 2); barra(x1 - x0, g, (x0 + x1) / 2, y1 - g / 2); barra(g * .8, y1 - y0, .335, (y0 + y1) / 2);
  pon(caja(x1 - x0 + .1, real ? .028 : .05, .13, real ? .005 : .024), real ? liso('#5b5a5c', .7) : liso('#6a63a8', .6), (x0 + x1) / 2, y0 - .008, Z + .055, { albedo: '#5b5a5c' });

  // ---- mesa
  if (real) {
    const n = 1.05, nogal = liso('#8d8071', .54, { map: await textura('nogal_color.jpg', n, n, true), normalMap: await textura('nogal_normal.jpg', n, n), roughnessMap: await textura('nogal_rugoso.jpg', n, n), normalScale: new THREE.Vector2(.8, .8) });
    T.tablero(2.1, .038, .8, .007, nogal, .1, -.019, -.05, '#4a3020'); T.tablero(2, .2, .022, .003, nogal, .1, -.138, .3, '#3a2618'); // tapa y faldón
  } else pon(caja(2.1, .07, .8, .034), liso('#b9744f', .55), .1, -.035, -.05, { albedo: '#a45a3c' });

  // ---- lámpara
  const L = real ? { x: .0, z: .0, y0: .262, y1: .452, r0: .142, r1: .088, pos: V(0, .345, 0) } : { x: 0, z: 0, y0: .25, y1: .46, r0: .165, r1: .1, pos: V(0, .345, 0) };
  const pantallaGeo = new THREE.CylinderGeometry(L.r1, L.r0, L.y1 - L.y0, 128, 1, true);
  if (real) {
    const laton = liso('#b98a43', .3, { metalness: 1 });
    metal(pon(torno([[0, .013], [.012, .0128], [.03, .0118], [.068, .0098], [.0735, .0085], [.0755, .006], [.0755, .0022], [.074, .0005], [0, .0005]], 128), laton));
    metal(pon(torno([[.0135, .0115], [.0135, .0155], [.0105, .019], [.0062, .0225], [.0055, .03], [.0055, .272], [.009, .276], [.009, .284], [.0125, .287], [.0125, .312], [.0085, .315], [0, .315]], 48), laton));
    const lino = await textura('lino_color.jpg'), W = 4096, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true });
    // Tela encendida: lo que llega de la bombilla a cada altura, por lo que deja pasar la trama del lino en ese punto
    for (let i = 0; i < 4; i++) x.drawImage(lino.image, 0, (i % 2) * 1024, 1024, 1024, i * 1024, 0, 1024, 1024);
    const im = x.getImageData(0, 0, W, H), D = im.data; let med = 0; for (let i = 0; i < D.length; i += 4) med += D[i]; med /= D.length / 4;
    for (let j = 0; j < H; j++) {
      const y = L.y1 - (L.y1 - L.y0) * (j + .5) / H, r = L.r0 - (L.r0 - L.r1) * (y - L.y0) / (L.y1 - L.y0), dy = y - L.pos.y, E = (r / Math.hypot(r, dy)) / (r * r + dy * dy) * .0135;
      const canto = Math.min(j, H - 1 - j) < H * .034 ? .42 : 1, hilo = .72 + .28 * Math.min(1, E); // dobladillo: doble tela
      for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, costura = Math.abs(i - W * .11) < 9 ? .62 : 1, k = Math.min(1, (.06 + .74 * E ** 1.6) * canto * costura * (1 + (D[o] / med - 1) * 2.4)); D[o] = 255 * k; D[o + 1] = 255 * k * hilo * .97; D[o + 2] = 255 * k * hilo * hilo * .9; }
    }
    x.putImageData(im, 0, 0); const brillo = new THREE.CanvasTexture(cv); brillo.colorSpace = THREE.NoColorSpace; brillo.anisotropy = 16;
    const fuera = conVolumen(luce(liso('#d9c8ac', .95, { map: await textura('lino_color.jpg', 2, .5, true), normalMap: await textura('lino_normal.jpg', 2, .5), emissive: C('#ffab5e'), emissiveMap: brillo, emissiveIntensity: 4 })));
    pon(pantallaGeo, fuera, 0, (L.y0 + L.y1) / 2, 0, { albedo: '#b09a78' });
    pon(new THREE.CylinderGeometry(L.r1 - .0012, L.r0 - .0012, L.y1 - L.y0, 128, 1, true), luce(liso('#efe6d6', .9, { side: THREE.BackSide, emissive: C('#ffb870'), emissiveIntensity: 1.7 })), 0, (L.y0 + L.y1) / 2, 0, { sombra: false });
    for (const [r, y] of [[L.r0, L.y0], [L.r1, L.y1]]) pon(new THREE.TorusGeometry(r - .0004, .0013, 8, 128), luce(liso('#a88a5e', .8, { emissive: C('#ff9d4a'), emissiveIntensity: .25 })), 0, y, 0, { giro: [Math.PI / 2, 0, 0] });
    pon(new THREE.SphereGeometry(.024, 32, 24), luce(new THREE.MeshBasicMaterial({ color: C('#ffd9a0').multiplyScalar(18) })), L.pos.x, L.pos.y, L.pos.z, { sombra: false });
    // cable textil que cae por detrás de la mesa
    pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.05, .004, -.055), V(.1, .003, -.12), V(.19, .003, -.17), V(.25, .003, -.27), V(.24, .003, -.42), V(.24, -.05, -.47)]), 80, .0027, 10), liso('#3a2a20', .9));
  } else {
    const cuerpo = liso('#e0683f', .42, { clearcoat: .35, clearcoatRoughness: .35 });
    pon(torno([[0, .04], [.05, .04], [.082, .034], [.094, .02], [.09, .005], [.08, 0], [0, 0]].map(([r, y]) => [r, y + .003])), cuerpo);
    pon(torno([[.02, .035], [.03, .05], [.052, .075], [.062, .105], [.052, .138], [.028, .16], [.018, .18], [.016, .3], [0, .3]]), cuerpo);
    const h = L.y1 - L.y0, p = []; for (let i = 0; i <= 10; i++) p.push([L.r0 - (L.r0 - L.r1) * i / 10, L.y0 + h * i / 10]);
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#d98a4a'); gr.addColorStop(.5, '#fff0cc'); gr.addColorStop(1, '#eea55c'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const br = new THREE.CanvasTexture(cv); br.colorSpace = THREE.SRGBColorSpace;
    pon(pantallaGeo, conVolumen(luce(liso('#ffd9a0', .7, { emissive: C('#ffb45c'), emissiveMap: br, emissiveIntensity: 2.7 }))), 0, (L.y0 + L.y1) / 2, 0, { albedo: '#ffcf90' });
    for (const [r, y] of [[L.r0, L.y0], [L.r1, L.y1]]) pon(new THREE.TorusGeometry(r, .0085, 20, 128), luce(liso('#ffdca8', .6, { emissive: C('#ffae5a'), emissiveIntensity: .9 })), 0, y, 0, { giro: [Math.PI / 2, 0, 0] });
    pon(new THREE.CircleGeometry(L.r1, 64), luce(new THREE.MeshBasicMaterial({ color: C('#ffd79a').multiplyScalar(2.6), side: DOS })), 0, L.y1 - .02, 0, { giro: [-Math.PI / 2, 0, 0], sombra: false });
  }

  // ---- cortina: pliegues que nacen arriba y se abren abajo
  {
    const w = .4, h = 2.1, nx = 260, ny = 90, t = new THREE.PlaneGeometry(w, h, nx, ny), p = t.attributes.position, a = real ? .026 : .034, f = real ? 5.6 : 4;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + .5, v = .5 - p.getY(i) / h, m = u * f * 2 * Math.PI + (real ? .7 * Math.sin(v * 3.1 + u * 5) + .5 * Math.sin(u * 13) : 0), s = Math.sin(m);
      p.setZ(i, a * (real ? Math.sign(s) * Math.abs(s) ** .8 : s) * (.75 + .35 * v) + (real ? .006 * Math.sin(m * 2.3 + v * 9) + .004 * Math.sin(v * 21 + u * 17) : 0));
      p.setX(i, p.getX(i) * (1 + .1 * v) + (real ? .009 * Math.cos(m) : .012 * Math.cos(m)));
    }
    t.computeVertexNormals();
    const tela = real ? liso('#9a5a42', .95, { side: DOS, map: await textura('lino_color.jpg', 2.6, 8, true), normalMap: await textura('lino_normal.jpg', 2.6, 8), sheen: .35, sheenRoughness: .6, sheenColor: C('#d98a66') }) : liso('#d9604a', .7, { side: DOS });
    pon(t, tela, -.4, .42, -.445); bulto(new THREE.BoxGeometry(.42, 2.1, .02), real ? '#7d3f2b' : '#d9583f', -.4, .42, -.445);
  }

  // ---- planta
  if (real) {
    await T.modelo('planta/potted_plant_02_2k.gltf', -.36, 0, .02, { escala: .44, giro: 2.5, cada: (m) => { if (/leaves/.test(m.material.name)) m.material.alphaTest = .5; } });
    bulto(new THREE.CylinderGeometry(.1, .075, .148, 24), '#8a5238', -.36, .074, .02);
  } else {
    pon(torno([[0, .12], [.075, .12], [.088, .135], [.1, .13], [.098, .11], [.08, .012], [.07, 0], [0, 0]]), liso('#8f7fd6', .5), -.36, 0, .02, { albedo: '#8f7fd6' });
    const hoja = new THREE.SphereGeometry(1, 40, 28), q = hoja.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = .5 + .5 * y; q.setX(i, q.getX(i) * (1 - .55 * k * k)); q.setZ(i, q.getZ(i) - .9 * k * k * 2.2 + (Math.abs(q.getX(i)) * 1.1)); } hoja.computeVertexNormals();
    const verdes = ['#2f9a6a', '#3cae78', '#27845c'];
    [[-.95, .34, .19], [-.45, .15, .235], [.12, .02, .26], [.55, .2, .215], [.8, .12, .165], [-.12, .5, .17], [-.75, .4, .16]].forEach(([z, x, l], i) => {
      const c = new THREE.Group(); c.position.set(-.36, .12, .02); c.rotation.set(x, i * .12, -z); escena.add(c); const m = pon(hoja, liso(verdes[i % 3], .5), 0, l * .72, 0, { en: c }); m.scale.set(l * .3, l * .62, l * .055);
    });
  }

  // ---- libros y gafas
  const libro = (x, y, z, w, d, h, giro, color, i) => {
    const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = giro; escena.add(c);
    const tapa = real ? liso(color, .9, { map: lino2, normalMap: lino2n }) : liso(color, .55), g = real ? .0028 : .008, r = real ? .0012 : .004, papel = real ? liso('#e9dfca', .95, { map: hojas }) : liso('#fff1d6', .8);
    pon(caja(w, g, d, r), tapa, 0, g / 2, 0, { en: c }); pon(caja(w, g, d, r), tapa, 0, h - g / 2, 0, { en: c }); pon(caja(g * 1.2, h, d, r), tapa, -w / 2 + g * .6, h / 2, 0, { en: c });
    pon(new THREE.BoxGeometry(w - (real ? .008 : .02), h - g * 2, d - (real ? .009 : .022)), papel, real ? -.0015 : -.004, h / 2, 0, { en: c, albedo: '#cfc4ae' }); return h;
  };
  let lino2, lino2n, hojas;
  if (real) {
    lino2 = await textura('lino_color.jpg', 1.2, 1.2, true); lino2n = await textura('lino_normal.jpg', 1.2, 1.2);
    const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256; const x = cv.getContext('2d'); for (let j = 0; j < 256; j += 2) { const k = azar(150, 255); x.fillStyle = `rgb(${k},${k * .97},${k * .92})`; x.fillRect(0, j, 8, 2); } hojas = new THREE.CanvasTexture(cv); hojas.colorSpace = THREE.SRGBColorSpace;
  }
  const bx = .262, bz = .045, h1 = libro(bx, 0, bz, .215, .15, real ? .03 : .045, .16, real ? '#40566b' : '#3f7fb8', 0), h2 = libro(bx + .004, h1, bz - .002, .185, .13, real ? .021 : .036, -.13, real ? '#c9a566' : '#f2b441', 1);
  if (real) {
    await T.modelo('gafas/round_spectacles_2k.gltf', bx + .005, h1 + h2 + .0232, bz + .055, { giro: -.42, cada: (m) => {
      if (/glass/.test(m.material.name)) { m.castShadow = false; m.material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: .07 }); } else { m.material.envMapIntensity = 1; metal(m); }
    } });
  }

  if (!real) { const m = liso('#f3ede0', .45), y = h1 + h2 + .034; for (const x of [-.04, .04]) pon(new THREE.TorusGeometry(.031, .0055, 16, 48), m, bx + x, y, bz + .03, { giro: [-.12, 0, 0] }); pon(new THREE.CapsuleGeometry(.005, .014, 6, 12), m, bx, y + .006, bz + .03, { giro: [0, 0, Math.PI / 2] }); }

  // ---- lo que se ve por la ventana
  const lejos = -6.4;
  let cielo;
  if (real) {
    const hdr = await T.hdr('ciudad.hdr');
    const fondo = new THREE.ShaderMaterial({ uniforms: { t: { value: hdr }, z: { value: new THREE.Vector4(.545, .222, .25, .303) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `uniform sampler2D t; uniform vec4 z; varying vec2 u; void main(){ vec3 c = texture2D( t, vec2( z.x + u.x * z.z, 1. - z.y - ( 1. - u.y ) * z.w ) ).rgb; float l = dot( c, vec3( .2126, .7152, .0722 ) );
        c = mix( vec3( l ), c, .2 ); c *= mix( vec3( .75, .9, 1.35 ), vec3( 1.45, .98, .55 ), smoothstep( .04, .7, l ) ); /* neón fuera: cielo azul y luces cálidas */ gl_FragColor = vec4( min( c * .3, 5. ) + vec3( .004, .009, .026 ) * ( .5 + u.y ), 1. ); }` });
    pon(new THREE.PlaneGeometry(5.6, 3.4), fondo, .45, .75, lejos, { sombra: false });
    for (let i = 0; i < 95; i++) { // farolas y ventanas lejanas: desenfocadas, son los discos de luz de una foto de noche
      const y = -.62 + 1.05 * azar() ** 2.2, k = azar(), x = azar(-1.5, 1.7); pon(new THREE.CircleGeometry(azar(.011, .015), 12), new THREE.MeshBasicMaterial({ color: C(k < .62 ? '#ffb05c' : k < .8 ? '#ffd9a8' : k < .92 ? '#bcd4ff' : '#ff6a4a').multiplyScalar(azar(5, 22)) }), x, y, lejos + azar(.1, 1.4), { sombra: false });
    }
    cielo = { textura: hdr, centro: .64, tope: 5, saturacion: .45, fuerza: .45 };
  } else {
    pon(new THREE.PlaneGeometry(14, 9), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4( mix( vec3( .16, .12, .42 ), vec3( .03, .035, .16 ), smoothstep( .42, .8, u.y ) ), 1. ); }' }), .4, 1, lejos - 1.5, { sombra: false });
    for (let i = 0; i < 20; i++) {
      const w = azar(.24, .36), h = azar(.45, 1.35), x = -1.5 + i * .16, z = lejos + (i % 3) * .5 + 1; pon(caja(w, h, .4, .05), new THREE.MeshBasicMaterial({ color: C(['#3b3a86', '#4b479c', '#2f2f70'][i % 3]).multiplyScalar(.55) }), x, -.75 + h / 2, z, { sombra: false });
      for (let a = 0; a < 3; a++) for (let b = 0; b < h / .125 - 1; b++) if (azar() > .42) pon(caja(w * .17, .055, .03, .01), new THREE.MeshBasicMaterial({ color: C(azar() > .25 ? '#ffc768' : '#8fd0ff').multiplyScalar(1.5) }), x + (a - 1) * w * .28, -.75 + h - .1 - b * .125, z + .205, { sombra: false });
    }
    pon(new THREE.SphereGeometry(.2, 48, 32), new THREE.MeshBasicMaterial({ color: C('#ffeec2').multiplyScalar(1.7) }), .42, .92, lejos, { sombra: false });
  }
  if (real) { // reflejo tenue de la lámpara en el cristal
    const m = new THREE.Mesh(pantallaGeo, luce(new THREE.MeshBasicMaterial({ color: C('#ffb469').multiplyScalar(.13), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))); m.position.set(0, (L.y0 + L.y1) / 2, 2 * Z); escena.add(m);
  }

  // ---- guion: qué hace la cámara y la luz en cada momento (0 = arriba del todo, 1 = final del recorrido)
  const A = { pos: V(.12, .5, 2.75), mira: V(-.015, .322, 0) }, B = { pos: V(.06, .4, 1.86), mira: V(.012, .258, 0) };
  const guion = (t) => {
    const k = t * .55 + tramo(t, 0, 1) * .45, pos = entre(A.pos, B.pos, k), mira = entre(A.mira, B.mira, k), luz = tramo(t, .1, .66) ** 2.2; // se acerca todo el rato; la luz sube despacio al principio, como un regulador
    return { pos, mira, fov: 18.6, foco: pos.distanceTo(mira) - .1, apertura: real ? .027 : .007, encendido: luz, exposicion: 1 + (real ? .75 : .3) * (1 - tramo(t, .1, .6)) }; // a oscuras, la cámara abre un poco
  };
  return {
    ...T, guion, fija: .6, ojoMetal: V(.05, .1, .14),
    lampara: { ...L, radio: .022, color: C(real ? '#ffd0a0' : '#ffbf7d'), colorTela: C(real ? '#ffc08a' : '#ffac60'), flujo: real ? 9 : 8, pasa: real ? .5 : .75 },
    paneles: [real ? { pos: V(-1.5, 1.3, 2.2), n: V(.55, -.4, -.75).normalize(), x: V(.9, 0, .7), y: V(0, 1, 0), color: C('#a9b8d8'), flujo: 9 } : { pos: V(-1.2, 1.5, 2.3), n: V(.45, -.45, -.75).normalize(), x: V(1.6, 0, .9), y: V(0, 1.4, 0), color: C('#cfc8ff'), flujo: 30 }],
    cielo, revelado: real ? { exposicion: 1.15 } : { exposicion: 1.25, grano: 0, vineta: .15, saturacion: 1.12, halo: .05, contraste: 1.02 },
  };
}

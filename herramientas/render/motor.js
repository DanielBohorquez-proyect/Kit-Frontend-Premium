// Motor de render por acumulación: cada pasada dibuja la escena con las luces, el objetivo y el píxel movidos un poco, y se hace la media.
// De la media salen, sin trucos, las sombras blandas, la luz que rebota en paredes y mesa, el desenfoque del objetivo y los bordes limpios.
// La escena devuelve { escena, camara, lampara, cielo, relleno, chocan, metales, revelado… } (ver lumbre.js). Se lanza con render-escena.mjs.
import * as THREE from 'three';

// Luz puntual con caída física y, si `decay` ≥ 0, con dirección (la lleva codificada): así un punto de pared iluminado puede volver a alumbrar.
const trozo = /light\.color = pointLight\.color;\s*light\.color \*= getDistanceAttenuation\([^;]+;/;
if (!trozo.test(THREE.ShaderChunk.lights_pars_begin)) throw new Error('Three.js ha cambiado: revisar el parche de getPointLightInfo en motor.js');
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(trozo, `
  light.color = pointLight.color / max( lightDistance * lightDistance, 0.0036 );
  if ( pointLight.decay >= 0.0 ) {
    vec2 o = vec2( floor( pointLight.decay / 4096.0 ), mod( pointLight.decay, 4096.0 ) ) / 4095.0 * 2.0 - 1.0;
    vec3 n = vec3( o, 1.0 - abs( o.x ) - abs( o.y ) ); float t = max( - n.z, 0.0 );
    n.x += n.x >= 0.0 ? - t : t; n.y += n.y >= 0.0 ? - t : t;
    light.color *= max( dot( normalize( n ), - light.direction ), 0.0 );
  }`);
const codificar = (n) => { // octaédrica, 12 bits por eje
  const s = Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z); let x = n.x / s, y = n.y / s;
  if (n.z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
  return Math.round((x * .5 + .5) * 4095) * 4096 + Math.round((y * .5 + .5) * 4095);
};

const halton = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const V = (...a) => new THREE.Vector3(...a);
const coseno = (n, a, b) => { // dirección al azar alrededor de una normal, más probable cuanto más de frente
  const r = Math.sqrt(a), f = 2 * Math.PI * b, t = V(Math.abs(n.x) > .9 ? 0 : 1, Math.abs(n.x) > .9 ? 1 : 0, 0).cross(n).normalize(), s = n.clone().cross(t);
  return t.multiplyScalar(r * Math.cos(f)).addScaledVector(s, r * Math.sin(f)).addScaledVector(n, Math.sqrt(1 - a)).normalize();
};

const PLENO = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
const pantalla = (fragmentShader, uniforms, extra) => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: PLENO, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra }));

export async function renderizar(crear, op) {
  const W = +op.ancho, H = +op.alto, N = +op.pasadas, r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; document.body.append(r.domElement);
  for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!r.extensions.get(e)) throw new Error(`Esta gráfica no puede acumular en coma flotante (${e})`);
  const E = await crear(op), { escena } = E, c = E.camara, cam = new THREE.PerspectiveCamera(c.fov, W / H, .05, 60);
  cam.position.copy(c.pos); cam.lookAt(c.mira); cam.updateMatrixWorld(); escena.updateMatrixWorld(true);
  const eje = [0, 1].map((i) => V().setFromMatrixColumn(cam.matrixWorld, i));

  // ---- luces de cada pasada
  const punto = (lado) => { const l = new THREE.PointLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(lado, lado); Object.assign(l.shadow.camera, { near: .01, far: 9 }); l.shadow.bias = -.0001; l.shadow.normalBias = .003; escena.add(l); return l; };
  const poner = (l, p, n, color, flujo) => {
    l.position.copy(p); l.color.copy(color); l.intensity = flujo / (n ? Math.PI : 4 * Math.PI); l.decay = -1;
    if (n) { l.position.addScaledVector(n, .004); l.decay = codificar(n.clone().transformDirection(cam.matrixWorldInverse)); }
  };
  const bombilla = punto(1024), tela = punto(512), rebote = punto(512), relleno = punto(512);
  const sol = new THREE.DirectionalLight(0xffffff, 1); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .1, far: 9 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .003; escena.add(sol, sol.target);
  const cielo = E.cielo && muestrario(E.cielo), rayo = new THREE.Raycaster(), L = E.lampara, blanco = new THREE.Color(1, 1, 1);
  const choque = (p, d) => {
    rayo.set(p, d); rayo.near = .006; const h = rayo.intersectObjects(E.chocan, false)[0]; if (!h) return null;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(d) > 0) n.negate();
    return { p: h.point, n, albedo: h.object.userData.albedo || blanco };
  };

  // La pantalla es un cono: la fracción de luz que la toca se reparte por su cara de fuera; el resto sale por arriba y por abajo
  const cosA = (L.y1 - L.pos.y) / Math.hypot(L.y1 - L.pos.y, L.r1), cosB = (L.y0 - L.pos.y) / Math.hypot(L.y0 - L.pos.y, L.r0), fTela = (cosA - cosB) / 2, k = (L.r0 - L.r1) / (L.y1 - L.y0);
  const enTela = (a, b) => {
    const co = cosB + (cosA - cosB) * a, s = co >= 0 ? 1 : -1, tan = s * Math.sqrt(1 - co * co) / Math.max(1e-4, Math.abs(co)), f = 2 * Math.PI * b;
    const y = (L.r0 + k * L.y0 + tan * L.pos.y) / (tan + k), R = L.r0 - k * (y - L.y0);
    return { p: V(L.pos.x + R * Math.cos(f), y, L.pos.z + R * Math.sin(f)), n: V(Math.cos(f), k, Math.sin(f)).normalize() };
  };

  function luces(i) {
    const h = (b, s = 0) => halton(i + s, b), co = 2 * h(2) - 1, si = Math.sqrt(1 - co * co), fi = 2 * Math.PI * h(3);
    poner(bombilla, L.pos.clone().add(V(si * Math.cos(fi), co, si * Math.sin(fi)).multiplyScalar(L.radio)), null, L.color, L.flujo);
    const t = enTela(h(2, 17), h(3, 17)); poner(tela, t.p, t.n, L.colorTela, L.flujo * fTela * L.pasa);
    // Rebote: un rayo sale de la tela o de las bocas de la pantalla, choca, y ese punto alumbra; a veces, tras un segundo salto
    const FT = fTela * L.pasa, FB = 1 - fTela, dos = h(17) > .6; let p, d, col;
    if (h(5) < FT / (FT + FB)) { const q = enTela(h(2, 91), h(7)); p = q.p.addScaledVector(q.n, .004); d = coseno(q.n, h(11), h(13)); col = L.colorTela.clone(); }
    else {
      const a = h(7), z = h(11) < (1 - cosA) / (2 - cosA + cosB) ? cosA + (1 - cosA) * a : -1 + (1 + cosB) * a, s = Math.sqrt(1 - z * z), f = 2 * Math.PI * h(13);
      p = L.pos.clone(); d = V(s * Math.cos(f), z, s * Math.sin(f)); col = L.color.clone();
    }
    let g = choque(p, d); if (g) col.multiply(g.albedo);
    if (g && dos) { g = choque(g.p.clone().addScaledVector(g.n, .004), coseno(g.n, h(19), h(23))); if (g) col.multiply(g.albedo); }
    if (g) poner(rebote, g.p, g.n, col, L.flujo * (FT + FB) / (dos ? .4 : .6)); else rebote.intensity = 0;
    const q = E.relleno; poner(relleno, q.pos.clone().addScaledVector(q.x, h(2, 40) - .5).addScaledVector(q.y, h(3, 40) - .5), q.n, q.color, q.flujo);
    if (cielo) { const m = cielo(h(29), h(31)); sol.position.copy(m.d).multiplyScalar(5); sol.color.copy(m.c); sol.intensity = E.cielo.fuerza; } else sol.intensity = 0;
  }

  // ---- reflejo de la habitación en los metales: se fotografía desde su sitio
  if (E.metales?.length) {
    const cubo = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType }), ojo = new THREE.CubeCamera(.03, 60, cubo), amb = new THREE.AmbientLight(0x8890a8, E.ambiente ?? .25);
    escena.add(ojo, amb); ojo.position.copy(E.ojoMetal); E.metales.forEach((m) => { m.visible = false; });
    luces(3); for (const l of [tela, rebote, relleno]) l.decay = -1; ojo.update(r, escena); // sin dirección: está codificada para la cámara principal
    const mapa = new THREE.PMREMGenerator(r).fromCubemap(cubo.texture).texture; E.metales.forEach((m) => { m.visible = true; m.material.envMap = mapa; }); escena.remove(ojo, amb);
  }

  // ---- acumulación
  const rt = (type, x = {}) => new THREE.WebGLRenderTarget(W, H, { type, ...x });
  const pase = rt(THREE.HalfFloatType), suma = rt(THREE.FloatType, { depthBuffer: false }), media = rt(THREE.HalfFloatType, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const sumar = pantalla('uniform sampler2D t; uniform float tope; varying vec2 u; void main(){ vec3 c = max( texture2D( t, u ).rgb, 0. ); float m = max( c.r, max( c.g, c.b ) ); gl_FragColor = vec4( c * min( 1., tope / max( m, 1e-5 ) ), 1. ); }',
    { t: { value: pase.texture }, tope: { value: E.tope || 24 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const plana = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), alto = .05 * Math.tan(THREE.MathUtils.degToRad(c.fov / 2)), ancho = alto * W / H, base = cam.position.clone();
  r.setRenderTarget(suma); r.setClearColor(0, 0); r.clear();
  const pixel = new Uint8Array(4), g = r.getContext(), t0 = performance.now();
  for (let i = 0; i < N; i++) {
    luces(i);
    const R = c.apertura * Math.sqrt((i + .5) / N), f = i * 2.399963229728653, lx = R * Math.cos(f), ly = R * Math.sin(f), q = .05 / c.foco; // el objetivo se mueve y el plano enfocado se queda quieto
    const jx = (halton(i, 2) + halton(i, 5) - 1) * 2 * ancho / W, jy = (halton(i, 3) + halton(i, 7) - 1) * 2 * alto / H;
    cam.position.copy(base).addScaledVector(eje[0], lx).addScaledVector(eje[1], ly);
    cam.projectionMatrix.makePerspective(-ancho - lx * q + jx, ancho - lx * q + jx, alto - ly * q + jy, -alto - ly * q + jy, .05, 60); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    r.setRenderTarget(pase); r.render(escena, cam);
    if (i === 0) console.log(`${r.info.render.triangles} triángulos por pasada`);
    r.autoClear = false; r.setRenderTarget(suma); r.render(sumar, plana); r.autoClear = true;
    if (i % 8 === 7) { r.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel); await new Promise((ok) => setTimeout(ok)); } // respira: sin esto Windows puede reiniciar la gráfica
    if (i === 63) console.log(`${((performance.now() - t0) / 64).toFixed(0)} ms por pasada`);
  }

  // ---- revelado: halo de la óptica, tono de cámara AgX, viñeta y grano
  r.setRenderTarget(media); r.render(pantalla('uniform sampler2D t; varying vec2 u; void main(){ vec4 c = texture2D( t, u ); gl_FragColor = vec4( c.rgb / c.a, 1. ); }', { t: { value: suma.texture } }), plana);
  const v = { exposicion: 1, halo: .06, vineta: .35, grano: .018, contraste: 1.06, saturacion: 1.08, ...E.revelado };
  const final = pantalla(`uniform sampler2D t; uniform float halo, vineta, grano, contraste, saturacion; uniform vec2 px; varying vec2 u;
    vec3 blando( float n ) { vec2 p = px * exp2( n ); vec3 s = vec3( 0. ); float w = 0.; for ( int y = -2; y <= 2; y ++ ) for ( int x = -2; x <= 2; x ++ ) { float g = exp( - float( x * x + y * y ) * .45 ); s += g * textureLod( t, u + vec2( x, y ) * p, n ).rgb; w += g; } return s / w; }
    float azar( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    void main(){ vec3 c = textureLod( t, u, 0. ).rgb; vec3 b = ( blando( 3. ) + blando( 5. ) + blando( 6. ) + blando( 7. ) ) / 4.; c = mix( c, b, halo );
      vec2 q = ( u - .5 ) * vec2( 1., .9 ); c *= 1. - vineta * smoothstep( .1, .62, dot( q, q ) * 1.6 );
      c = toneMapping( c ); c = pow( max( c, 0. ), vec3( contraste ) ); c = max( mix( vec3( dot( c, vec3( .2126, .7152, .0722 ) ) ), c, saturacion ), 0. );
      gl_FragColor = linearToOutputTexel( vec4( c, 1. ) ); float l = dot( gl_FragColor.rgb, vec3( .333 ) );
      gl_FragColor.rgb += ( azar( gl_FragCoord.xy ) + azar( gl_FragCoord.xy + 17. ) - 1. ) * grano * ( 1.2 - l ); }`,
  { t: { value: media.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, ...Object.fromEntries(['halo', 'vineta', 'grano', 'contraste', 'saturacion'].map((n) => [n, { value: v[n] }])) });
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = v.exposicion; r.setRenderTarget(null); r.render(final, plana);
  return r.domElement.toDataURL('image/png');
}

// Reparte las direcciones de luz de un cielo HDR según lo que brilla cada zona. Solo la mitad que entra por la ventana (-z).
function muestrario({ textura, centro = 0, tope = 6, saturacion = 1 }) {
  const { data, width: w, height: h } = textura.image, A = 256, B = 128, pesos = [], zonas = [], n = textura.type === THREE.HalfFloatType ? THREE.DataUtils.fromHalfFloat : (x) => x; let total = 0;
  for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) {
    const s = [0, 0, 0]; let m = 0; for (let j = 0; j < h / B; j += 4) for (let i = 0; i < w / A; i += 4) { const o = ((y * h / B + j) * w + x * w / A + i) * 4; for (let k = 0; k < 3; k++) s[k] += Math.min(tope, n(data[o + k])); m++; }
    const c = new THREE.Color(s[0] / m, s[1] / m, s[2] / m), l = c.r * .2126 + c.g * .7152 + c.b * .0722; c.lerp(new THREE.Color(l, l, l), 1 - saturacion);
    const th = Math.PI * (y + .5) / B, ph = 2 * Math.PI * ((x + .5) / A - centro), d = V(Math.sin(th) * Math.sin(ph), Math.cos(th), -Math.sin(th) * Math.cos(ph)), p = d.z < -.05 ? l * Math.sin(th) : 0;
    pesos.push(p); total += p; zonas.push({ d, c, area: 2 * Math.PI * Math.PI / (A * B) * Math.sin(th) });
  }
  let s = 0; const suma = pesos.map((p) => s += p / total);
  return (a) => { let i = 0, j = suma.length - 1; while (i < j) { const m = (i + j) >> 1; if (suma[m] < a) i = m + 1; else j = m; } const q = zonas[i]; return { d: q.d, c: q.c.clone().multiplyScalar(q.area * total / pesos[i]) }; };
}

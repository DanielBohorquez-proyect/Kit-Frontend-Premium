/* ============================================================
   IMAGEN VIVA: vídeo o imagen que se deforma como un líquido con el puntero (skill landing-escena-3d)
   Módulo ES, sin build. Requiere el import map de Three.js autoalojado (como escena-3d).
     <div class="iv" data-imagen-viva [data-foco="0.6,0.5"] [data-tinte-oscuro="#1a0509" data-tinte-claro="#e9e6e2" data-grado="0.85"] [data-tinte-medio="#5c1424"]
          [data-fuerza="1"] [data-radio="0.16"] [data-grano="0.05"] [data-vineta="0.6"] [data-reducido="ignorar"]>
       <video autoplay muted loop playsinline poster="x.webp">…</video>   (o <img src="x.webp" alt="…">)
     </div>
     <script type="module" src="assets/kit/imagen-viva.js"></script>
   - El contenedor decide el tamaño; el medio se encaja como object-fit:cover (data-foco = object-position, 0–1).
   - data-fuerza="0": sin deformación (ni estela ni ondulación); solo el tintado, el grano y la viñeta.
   - El puntero deja una estela que desplaza la imagen (con leve separación de color). En táctil: al tocar o
     arrastrar, y con la velocidad del scroll; si está quieto, una estela lenta automática (data-auto="0" la quita).
   - data-grado (0–1) tiñe por luminancia: sombras → data-tinte-oscuro, medios → data-tinte-medio (por defecto, la mezcla), luces → data-tinte-claro.
   - Se pausa fuera de pantalla (también el vídeo). Sin WebGL, con «Reducir movimiento» o hasta que el medio
     tiene imagen: se ve el <video>/<img> normal (clase .iv-sin-webgl / sin .iv-listo).
   Estado para pruebas: el.__iv = { listo, webgl, visible, fps }.
   ============================================================ */
import * as THREE from 'three';

const nodos = [...document.querySelectorAll('[data-imagen-viva]')];
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tactil = matchMedia('(hover: none)').matches;
const hayWebgl = (() => { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); })();

const QUAD_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Estela: campo de velocidades a baja resolución que se apaga solo
const FLUJO_FRAG = /* glsl */`
  uniform sampler2D uPrev; uniform vec2 uPos, uVel; uniform float uAspect, uRadio, uDecae;
  varying vec2 vUv;
  void main(){
    vec2 p = texture2D(uPrev, vUv).xy * uDecae;
    vec2 d = vUv - uPos; d.x *= uAspect;
    p += uVel * exp(-dot(d, d) / (uRadio * uRadio));
    gl_FragColor = vec4(clamp(p, -1.0, 1.0), 0.0, 1.0);
  }`;

const FINAL_FRAG = /* glsl */`
  uniform sampler2D uTex, uFlujo; uniform vec2 uCubre, uFoco; uniform float uT, uFuerza, uOnda, uGrado, uGrano, uVineta;
  uniform vec3 uOscuro, uMedio, uClaro;
  varying vec2 vUv;
  vec2 encaja(vec2 uv){ return (uv - 0.5) * uCubre + 0.5 + uFoco; }
  void main(){
    vec2 f = texture2D(uFlujo, vUv).xy;
    vec2 uv = vUv - f * 0.12 * uFuerza;
    uv.x += sin(vUv.y * 9.0 + uT * 1.7) * uOnda * 0.012 * min(uFuerza, 1.0);            // ondulación con la velocidad del scroll
    float ab = length(f) * 0.014 * uFuerza;
    vec3 c = vec3(texture2D(uTex, encaja(uv + f * ab)).r, texture2D(uTex, encaja(uv)).g, texture2D(uTex, encaja(uv - f * ab)).b);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float k = smoothstep(0.02, 0.9, l);
    vec3 g = k < 0.5 ? mix(uOscuro, uMedio, k * 2.0) : mix(uMedio, uClaro, k * 2.0 - 1.0);
    g = mix(g, vec3(1.0), smoothstep(0.8, 1.0, l) * 0.5);
    c = mix(c, g, uGrado);
    vec2 q = (vUv - 0.5) * vec2(1.0, 0.85);
    c *= mix(1.0, smoothstep(0.85, 0.25, length(q)), uVineta);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (fract(sin(dot(vUv * 913.0 + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * uGrano; // el grano, después de convertir el color: en las sombras no se dispara
  }`;

function iniciar(el) {
  const estado = { listo: false, webgl: false, visible: false, fps: 0 };
  el.__iv = estado;
  if (!hayWebgl) throw new Error('sin WebGL2');
  if (reducido && el.dataset.reducido !== 'ignorar') throw new Error('movimiento reducido');
  const medio = el.querySelector('video, img');
  if (!medio) throw new Error('sin <video> ni <img>');
  const esVideo = medio.tagName === 'VIDEO';
  const num = (k, d) => (el.dataset[k] == null ? d : +el.dataset[k]);

  const lienzo = document.createElement('canvas');
  lienzo.className = 'iv__lienzo'; lienzo.setAttribute('aria-hidden', 'true');
  el.append(lienzo);
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  render.setPixelRatio(dpr);

  const tex = esVideo ? new THREE.VideoTexture(medio) : new THREE.Texture(medio);
  tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const opcRT = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let rtA = new THREE.WebGLRenderTarget(8, 8, opcRT), rtB = new THREE.WebGLRenderTarget(8, 8, opcRT);

  const quad = new THREE.PlaneGeometry(2, 2), cam = new THREE.Camera();
  const UF = { uPrev: { value: null }, uPos: { value: new THREE.Vector2(-9, -9) }, uVel: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uRadio: { value: num('radio', 0.16) }, uDecae: { value: 0.95 } };
  const escenaFlujo = new THREE.Scene(); escenaFlujo.add(new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: UF, vertexShader: QUAD_VERT, fragmentShader: FLUJO_FRAG })));
  const col = (k, d) => new THREE.Color(el.dataset[k] || d);
  const U = {
    uTex: { value: tex }, uFlujo: { value: null }, uCubre: { value: new THREE.Vector2(1, 1) }, uFoco: { value: new THREE.Vector2() },
    uT: { value: 0 }, uFuerza: { value: num('fuerza', 1) }, uOnda: { value: 0 }, uGrado: { value: num('grado', 0) },
    uGrano: { value: num('grano', 0.04) }, uVineta: { value: num('vineta', 0.5) },
    uOscuro: { value: col('tinteOscuro', '#120306') }, uMedio: { value: el.dataset.tinteMedio ? col('tinteMedio') : col('tinteOscuro', '#120306').lerp(col('tinteClaro', '#ece8e4'), 0.5) }, uClaro: { value: col('tinteClaro', '#ece8e4') },
  };
  const escena = new THREE.Scene(); escena.add(new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: U, vertexShader: QUAD_VERT, fragmentShader: FINAL_FRAG })));
  const [fx, fy] = (el.dataset.foco || '0.5,0.5').split(',').map(Number);

  let w = 1, h = 1;
  const medir = () => {
    w = Math.max(1, el.clientWidth); h = Math.max(1, el.clientHeight);
    render.setSize(w, h, false);
    const a = w / h, mw = esVideo ? medio.videoWidth : medio.naturalWidth, mh = esVideo ? medio.videoHeight : medio.naturalHeight;
    const m = mw && mh ? mw / mh : a;
    const c = a > m ? [1, m / a] : [a / m, 1];
    U.uCubre.value.set(c[0], c[1]);
    U.uFoco.value.set((fx - 0.5) * (1 - c[0]), (0.5 - fy) * (1 - c[1]));   // object-position (y hacia abajo)
    UF.uAspect.value = a;
    const rw = 160, rh = Math.max(16, Math.round(160 / a));
    rtA.setSize(rw, rh); rtB.setSize(rw, rh);
  };
  medir(); new ResizeObserver(medir).observe(el);
  if (esVideo) medio.addEventListener('loadedmetadata', medir);
  estado.webgl = true;

  // Puntero: posición en el contenedor (0–1, y hacia arriba) y velocidad
  const p = { x: -9, y: -9, vx: 0, vy: 0, ultimo: 0 };
  const mover = (cx, cy) => {
    const r = el.getBoundingClientRect(), x = (cx - r.left) / r.width, y = 1 - (cy - r.top) / r.height;
    if (p.x > -1) { p.vx += (x - p.x) * 6; p.vy += (y - p.y) * 6; }
    p.x = x; p.y = y; p.ultimo = performance.now();
  };
  addEventListener('pointermove', (e) => mover(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
  addEventListener('pointerdown', (e) => { p.x = -9; mover(e.clientX, e.clientY); }, { passive: true });
  let sy = scrollY, onda = 0;
  const auto = el.dataset.auto !== '0';

  // Solo trabaja en pantalla
  const io = new IntersectionObserver(([e]) => {
    estado.visible = e.isIntersecting;
    if (esVideo && medio.autoplay) e.isIntersecting ? medio.play().catch(() => {}) : medio.pause();
  }, { rootMargin: '80px' });
  io.observe(el);

  const marcarListo = () => { estado.listo = true; el.classList.add('iv-listo'); };
  if (esVideo) { if (medio.readyState >= 2) marcarListo(); else medio.addEventListener('loadeddata', marcarListo, { once: true }); }
  else { (medio.complete ? Promise.resolve() : medio.decode()).then(() => { tex.needsUpdate = true; medir(); marcarListo(); }); }

  let previo = performance.now(), t = 0, acum = 0, cuenta = 0;
  render.setAnimationLoop(() => {
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - previo) / 1000); previo = ahora;
    acum += dt; cuenta++; if (acum > 2) { estado.fps = Math.round(cuenta / acum); acum = 0; cuenta = 0; }
    if (!estado.visible || !estado.listo || document.hidden) return;
    t += dt;
    // Táctil y quieto: estela lenta automática para que la imagen no parezca muerta
    if (auto && tactil && ahora - p.ultimo > 1800) {
      const x = 0.5 + Math.sin(t * 0.35) * 0.3, y = 0.5 + Math.sin(t * 0.5 + 1) * 0.25;
      if (p.x > -1) { p.vx += (x - p.x) * 2.5; p.vy += (y - p.y) * 2.5; }
      p.x = x; p.y = y;
    }
    const dy = scrollY - sy; sy = scrollY;
    onda += (Math.min(1, Math.abs(dy) / 40) - onda) * Math.min(1, dt * 6);
    U.uOnda.value = onda;
    UF.uPrev.value = rtA.texture; UF.uPos.value.set(p.x, p.y); UF.uVel.value.set(p.vx, p.vy);
    UF.uDecae.value = Math.pow(0.04, dt);
    render.setRenderTarget(rtB); render.render(escenaFlujo, cam); render.setRenderTarget(null);
    [rtA, rtB] = [rtB, rtA];
    p.vx = 0; p.vy = 0;
    U.uFlujo.value = rtA.texture; U.uT.value = t;
    render.render(escena, cam);
  });
}

// Se prepara al acercarse a la pantalla (a una pantalla de distancia): no compite con la carga ni con una intro
const arrancar = (el) => {
  try { iniciar(el); } catch (e) {
    console.warn('[imagen-viva] sin efecto:', e.message);
    el.classList.add('iv-sin-webgl');
    (el.__iv ||= {}).error = e.message;
  }
};
const cerca = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { cerca.unobserve(e.target); arrancar(e.target); } }), { rootMargin: '100% 0px' });
nodos.forEach((el) => cerca.observe(el));

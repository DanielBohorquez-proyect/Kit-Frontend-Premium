/* ============================================================
   PORTÁTIL 3D CON EL SCROLL (skill landing-escena-3d) · WebGL propio, sin librerías ni build. Requiere tactil.js antes.
   Cerrado y de lado → gira → se abre → enseña lo que quieras en la pantalla (HTML de verdad: imagen, vídeo, texto, botones).
     <section class="lp" data-portatil [data-logo="assets/logo.svg"] [data-luz="#fff4e6"] style="--lp-alto:320">
       <div class="lp__escena">
         <div class="lp__pasos"><div data-desde="0" data-hasta=".45"><h2>…</h2></div><div data-desde=".45">…</div></div>
         <div class="lp__aparato"><div class="lp__pantalla"> …lo que se ve en la pantalla… </div></div>
       </div>
     </section>
   Se cambia: el contenido de .lp__pantalla (medidas en cqw/cqh: 100 = la pantalla entera), los textos y sus tramos, y:
   - --lp-alto: cuánto scroll dura, en svh (de 220 a 400).   - --lp-fondo, --lp-texto: colores.
   - data-logo: marca en la tapa (SVG o PNG con transparencia; se pinta en gris). Nunca el logotipo de un fabricante.
   - data-luz: color de la luz (#fff cálido o frío); más oscuro = portátil gris espacial.
   - data-giro="0,.32" · data-abre=".26,.6" · data-cierra=".9,1" (opcional): tramos del scroll, de 0 a 1.
   - data-inicio="frente": empieza ya de frente (sin el giro).
   - data-reducido="ignorar": con «Reducir movimiento» también se mueve. data-carga: la pantalla de carga lo espera.
   No se toca: las medidas del modelo y las cámaras (LADO y FRENTE van a juego con la sombra y los cantos).
   Sin WebGL, sin JS o con «Reducir movimiento»: portátil quieto dibujado con CSS y la misma pantalla dentro.
   Estado para pruebas: el.__lp = { p, abre, listo }.
   ============================================================ */
(() => {
  const W = 1020, H = 740, Y0 = 241, KP = 24.3, LX = 15.65, LZ = 11.05, R = 1, ALTO = 1.2, BASE = 0.74, ANG = 101 * Math.PI / 180; // la caja en px · en cm: medio largo, medio fondo, esquinas y altos · cuánto se abre
  const LADO = { D: 317.4, A: 47.55, F: 202.6, sy: -20, esc: 0.986, alto: 0.9175 }, FRENTE = { D: 145, A: 30.2, F: 0, sy: 0, esc: 1, alto: 1 }; // cámara: distancia, altura, fuga, lo que sube, escala y alto del portátil
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), s = (a, b, x) => { const t = cl((x - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const VS = `attribute vec3 aP,aN; varying vec3 vP,vN; varying float vX;
uniform vec2 uG,uB; uniform vec4 uC; uniform vec3 uD; uniform float uTapa; // giro y apertura (cos, sen) · cámara (distancia, altura, fuga, centro en z) · (sube, escala, alto)
void main(){
  vP=aP; vN=aN; vec3 p=aP;
  if(uTapa>.5){ float d=${LZ}-p.z, h=p.y-${BASE}; p.y=${BASE}+d*uB.y+h*uB.x; p.z=${LZ}-d*uB.x+h*uB.y; } // la tapa gira en la bisagra
  float X=p.x*uG.x+p.z*uG.y, Z=uC.w-p.x*uG.y+p.z*uG.x, Y=p.y*uD.z, w=(uC.x+Z)/uC.x;
  float x=uC.z*w+X*${KP}*uD.y-uC.z, y=(${Y0}.-uC.y*${KP}+uD.x)*w+(uC.y-Y)*${KP};
  gl_Position=vec4(x/${W / 2}.,-y/${H / 2}.,Z*.01*w,w); vX=clamp(x/${W / 2}./w*.5/.745+.5,0.,1.);
}`;
  const FS = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 vP,vN; varying float vX;
uniform sampler2D uLogo,uTeclas; uniform vec3 uI,uDe; uniform vec2 uG; uniform int uQue; uniform float uAbre,uFr; // uFr: 0 de lado … 1 de frente
float caja(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cubre(float d){return clamp(.5-d/fwidth(d),0.,1.);}
void hueco(inout vec3 c,vec2 p,vec2 b,float r){float d=caja(p,b,r); c=mix(c,vec3(.27),cubre(d-.03)*.5); c=mix(c,vec3(.006),cubre(d));} // un puerto, con su cerco
void main(){
  vec3 c; float y=vP.y;
  if(uQue==0){ // la sombra en la mesa: la luz está detrás, así que cae hacia la cámara; pegada al canto, negra
    vec2 di=vec2(-uG.y,uG.x); float s=0.,q=0., largo=mix(1.,.62,uFr)*mix(1.,1.25,uAbre);
    for(int i=0;i<12;i++){ float k=float(i)*largo; vec2 p=vP.xz+di*k; float a=1.-.07*float(i), e=.12+.14*float(i); s+=a*smoothstep(e,-e,caja(p,vec2(${LX},${LZ})-.3-.05*float(i),1.)); q+=a; }
    float pega=0., g=smoothstep(0.,.3,uFr); for(int i=1;i<4;i++){ float n=float(i), e=g*.75*n; pega=max(pega,(1.-.3*g*(n-1.))*smoothstep(.7+e,-.4-e,caja(vP.xz+di*1.15*n*mix(1.,.4,uFr),vec2(${LX},${LZ})-.5,1.))); }
    gl_FragColor=vec4(0.,0.,0.,max(.86*s/q,.97*pega)); return; }
  if(uQue==2&&vN.y>.9){ // la tapa, por fuera: plata lisa, algo más clara hacia la cámara, y el logo en gris
    float d=caja(vP.xz,vec2(${LX},${LZ}),1.); vec2 g=vec2(vP.x*uG.x+vP.z*uG.y,-vP.x*uG.y+vP.z*uG.x);
    c=vec3(.545-.0035*g.y+.0035*g.x); vec2 l=vec2(vP.x/5.6,-vP.z/5.6)+.5;
    c*=1.-.42*texture2D(uLogo,l).a*step(0.,l.x)*step(l.x,1.)*step(0.,l.y)*step(l.y,1.);
    c=mix(c,vec3(.8),smoothstep(-.3,-.1,d)*.75); c*=mix(1.,.5,smoothstep(0.,.8,uAbre)); // al levantarse deja de mirar a la luz
  } else if(uQue==2&&vN.y<-.9){ // por dentro: el cristal negro y su marco
    float d=caja(vP.xz,vec2(${LX},${LZ}),1.); c=mix(vec3(.5),vec3(.012,.011,.013),smoothstep(-.13,-.2,d)); c=mix(c,vec3(.05),cubre(length(vec2(vP.x,vP.z+${LZ - 0.62}))-.09));
  } else if(uQue==1&&vN.y>.9){ // la base: teclado y panel táctil; con la tapa bajando, a oscuras (la bisagra, la primera)
    vec4 t=texture2D(uTeclas,vec2(vP.x/${2 * LX}+.5,.5-vP.z/${2 * LZ})); float fr=.5-vP.z/${2 * LZ};
    c=t.rgb*mix(.07,1.,smoothstep(.04+.34*(1.-fr),.3+.5*(1.-fr),uAbre))*(.86+.14*fr)*mix(.3,1.,smoothstep(0.,.035,1.-fr));
  } else {
    bool tapa=uQue==2; float ax=abs(vN.x)*(1.-uFr);
    float l=tapa?.035:.12+.06*smoothstep(.1,.6,y); l*=1.+.7*uFr; if(tapa) l=mix(l,.33,smoothstep(.1,.5,uAbre));
    c=vec3(l*.97,l,l*1.07);
    float fy=fwidth(y);
    if(tapa) c=mix(c,vec3(.74),smoothstep(${ALTO}-max(.13,fy*1.4),${ALTO}-.03,y)*.9*(1.-.5*uAbre)); // el borde de arriba coge la luz
    else { c=mix(c,vec3(.3),clamp(1.3-abs(y-${BASE - 0.05})/max(.04,fy),0.,1.)*.45); c=mix(c,vec3(.01),clamp(1.4-abs(y-${BASE})/max(.05,fy*.8),0.,1.)); } // el filo de la base y la junta
    if(!tapa&&vP.x>${LX - 0.02}){ vec2 p=vec2(vP.z,y-.4); // los puertos
      hueco(c,p-vec2(4.27,0.),vec2(.8,.06),.05); hueco(c,p-vec2(6.,0.),vec2(.54,.13),.05); hueco(c,p-vec2(7.55,0.),vec2(.41,.115),.11); hueco(c,p-vec2(8.8,0.),vec2(.37,.115),.11); }
    if(!tapa&&vP.z<-${LZ - 0.02}){ // la muesca para abrir
      vec2 p=vec2(vP.x,y-${BASE}); float d=caja(p,vec2(2.35,.27),.12); c=mix(c,vec3(.02,.02,.024)+.1*smoothstep(-.05,-.27,p.y),cubre(d)); c=mix(c,vec3(.36),cubre(abs(d)-.018)*step(p.y,-.05)*.7); }
  }
  gl_FragColor=vec4(c*mix(uI,uDe,vX),1.);
}`;

  // ---------- la malla: el perfil [cuánto entra, altura] alrededor de la planta redondeada ----------
  const V = [], planta = [], cuenta = () => V.length / 6;
  for (const [cx, cz, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= 10; i++) { const a = (a0 + i * 9) * Math.PI / 180; planta.push([cx * (LX - R), cz * (LZ - R), Math.cos(a), Math.sin(a)]); }
  const punto = ([x, z, c, n], [e, y]) => [x + c * (R - e), y, z + n * (R - e)];
  const banda = (A, B) => { const dy = B[1] - A[1], de = B[0] - A[0], L = Math.hypot(dy, de), nh = dy / L, nv = de / L * 0.8; // (× 0,8: los cantos nunca se toman por la tapa)
    planta.forEach((p, i) => { const q = planta[(i + 1) % planta.length], n = (r) => [r[2] * nh, nv, r[3] * nh], a = punto(p, A), b = punto(q, A), c = punto(q, B), d = punto(p, B);
      for (const [v, r] of [[a, p], [b, q], [c, q], [a, p], [c, q], [d, p]]) V.push(...v, ...n(r)); }); };
  const cubierta = (e, y, n) => planta.forEach((p, i) => { for (const v of [[0, y, 0], punto(p, [e, y]), punto(planta[(i + 1) % planta.length], [e, y])]) V.push(...v, 0, n, 0); });
  const perfil = (P) => { for (let i = 1; i < P.length; i++) banda(P[i - 1], P[i]); };
  for (const [x, z] of [[-40, -40], [40, -40], [40, 40], [-40, -40], [40, 40], [-40, 40]]) V.push(x, 0, z, 0, 1, 0); // el suelo
  const v0 = cuenta(); perfil([[0.3, 0.05], [0.06, 0.16], [0, 0.3], [0, BASE]]); cubierta(0, BASE, 1);
  const v1 = cuenta(); perfil([[0, BASE], [0, ALTO - 0.1], [0.05, ALTO - 0.03], [0.13, ALTO]]); cubierta(0.13, ALTO, 1); cubierta(0, BASE + 0.01, -1); const v2 = cuenta(), MALLA = new Float32Array(V);

  const papel = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
  const teclado = () => { // la textura del teclado, dibujada aquí (en cm, con la bisagra arriba)
    const c = papel(1024, 512); c.fillStyle = '#8f8f92'; c.fillRect(0, 0, 1024, 512); c.scale(1024 / (2 * LX), 512 / (2 * LZ));
    const bloque = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); };
    const x0 = 1.9, y0 = 1.7, an = 2 * LX - 3.8, paso = 1.86; bloque(x0, y0, an, 11.3, 0.35, '#19191b');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 .5px Arial,sans-serif';
    ['··············', 'º1234567890\'¡·', '·QWERTYUIOP`+·', '·ASDFGHJKLÑ´·', '·<ZXCVBNM,.-·', '····  ·····'].forEach((f, j) => { // seis filas; la última, con la barra espaciadora
      const anchos = [...f].map((t, i) => (j === 5 ? (i === 4 ? 9.4 : i === 5 ? 0 : 1.62) : (i === 0 || i === f.length - 1) && j > 1 ? 0 : 1)); // 0: lo que sobre, a los lados
      const fijo = anchos.reduce((a, b) => a + (j === 5 ? b : b * paso), 0), libres = j > 1 && j < 5 ? 2 : 0, k = libres ? (an - 0.3 - fijo) / libres : 0, esc = libres ? 1 : (an - 0.3) / fijo; let x = x0 + 0.15;
      [...f].forEach((t, i) => { const w = (anchos[i] ? (j === 5 ? anchos[i] : anchos[i] * paso) : j === 5 ? 0 : k) * esc; if (!w) return; const y = y0 + 0.18 + j * 1.84; bloque(x + 0.12, y, w - 0.24, 1.6, 0.2, '#2b2b2e'); bloque(x + 0.15, y + 0.06, w - 0.3, 1.46, 0.18, '#232326'); if (t !== '·' && t !== ' ') { c.fillStyle = '#c9c9cd'; c.fillText(t, x + w / 2, y + 0.78); } x += w; });
    });
    bloque(LX - 6.6, 14, 13.2, 7.4, 0.35, '#6f6f73'); bloque(LX - 6.55, 14.05, 13.1, 7.3, 0.32, '#97979a'); // el panel táctil
    return c.canvas;
  };
  const marca = async (ruta) => { // el logo, centrado en su cuadrado (sin logo o si falla: tapa lisa)
    const l = papel(256, 256); if (ruta) try { const im = new Image(); im.src = ruta; await im.decode(); const w = im.naturalWidth || 200, h = im.naturalHeight || 200, k = 224 / Math.max(w, h); l.drawImage(im, 128 - w * k / 2, 128 - h * k / 2, w * k, h * k); } catch { console.warn('portatil-3d: no se pudo cargar', ruta); }
    return l.canvas;
  };
  const color = (hex) => { const n = parseInt((hex || '#f4eee6').slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16); return [n >> 16, n >> 8 & 255, n & 255].map((v) => v / 255 * 0.98); };
  const tramo = (v, d) => (v ? v.split(',').map(Number) : d);

  // la cámara a mitad de giro (t: 0 de lado … 1 de frente), igual para el dibujo y para la pantalla
  const camara = (t) => { const a = (1 - t) * Math.PI / 2, n = Math.sin(a), m = (k) => mix(LADO[k], FRENTE[k], t); return { c: Math.cos(a), n, D: m('D'), A: m('A'), F: m('F'), z: LZ + (LX - LZ) * n, sy: m('sy'), esc: m('esc'), alto: m('alto') }; };
  // un punto de la cara interior de la tapa (x a lo ancho, d desde la bisagra, en cm) → px de la caja: la misma cuenta que VS
  const proyecta = (K, f, x, d) => { const y = BASE + d * Math.sin(f), z = LZ - d * Math.cos(f), X = x * K.c + z * K.n, Z = K.z - x * K.n + z * K.c, w = (K.D + Z) / K.D; return [W / 2 + (K.F * w + X * KP * K.esc - K.F) / w, H / 2 + ((Y0 - K.A * KP + K.sy) * w + (K.A - y * K.alto) * KP) / w]; };
  // matrix3d que lleva el rectángulo w × h a cuatro puntos (homografía)
  const lleva = (w, h, [a, b, c, d]) => {
    const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], q = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / q, i = (x1 * sy - sx * y1) / q;
    return `matrix3d(${[(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + i * d[0]) / h, (d[1] - a[1] + i * d[1]) / h, 0, i / h, 0, 0, 1, 0, a[0], a[1], 0, 1].map((v) => +v.toFixed(8)).join()})`;
  };
  const cristal = (K, f) => [proyecta(K, f, -15.15, 21.55), proyecta(K, f, 15.15, 21.55), proyecta(K, f, 15.15, 1.15), proyecta(K, f, -15.15, 1.15)];
  const ABIERTO = cristal(camara(1), ANG), PW = ABIERTO[2][0] - ABIERTO[3][0], PH = ABIERTO[2][1] - ABIERTO[0][1]; // tamaño de maquetación de la pantalla: el que tiene ya abierta (texto nítido)

  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-portatil]').forEach((el) => {
    const aparato = el.querySelector('.lp__aparato'), pantalla = el.querySelector('.lp__pantalla'), st = el.__lp = { p: 0, abre: 0, listo: false };
    if (!window.KIT_TACTIL || (reducido && el.dataset.reducido !== 'ignorar')) return;
    const lienzo = Object.assign(document.createElement('canvas'), { className: 'lp__lienzo' }); lienzo.setAttribute('aria-hidden', 'true');
    const gl = lienzo.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!gl?.getExtension('OES_standard_derivatives')) return;
    aparato.prepend(lienzo); el.classList.add('lp--viva');
    const luz = color(el.dataset.luz), giro = tramo(el.dataset.giro, [0, 0.32]), abre = tramo(el.dataset.abre, [0.26, 0.6]), cierra = tramo(el.dataset.cierra), frente = el.dataset.inicio === 'frente';
    let U, motor, caja = 0;

    const prepara = async () => { // se repite si el teléfono tira la escena 3D (al cambiar de aplicación, en Instagram) y la devuelve
      gl.getExtension('OES_standard_derivatives'); const par = gl.getExtension('KHR_parallel_shader_compile'), pr = gl.createProgram(), sitio = {};
      for (const [t, x] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(pr, h); }
      gl.bindAttribLocation(pr, 0, 'aP'); gl.bindAttribLocation(pr, 1, 'aN'); gl.linkProgram(pr);
      const logo = marca(el.dataset.logo); for (let i = 0; par && i < 200 && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR); i++) await new Promise((r) => setTimeout(r, 50)); // en segundo plano: no detiene la página
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error('portatil-3d: ' + (gl.getProgramInfoLog(pr) || 'no compila')); gl.useProgram(pr); U = (n) => (sitio[n] ??= gl.getUniformLocation(pr, n));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, MALLA, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
      const sube = (n, im) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); }; // se ven muy tumbadas
      sube(0, await logo); sube(1, teclado()); gl.uniform1i(U('uTeclas'), 1); gl.uniform3f(U('uI'), ...luz.map((v) => v * 0.95)); gl.uniform3f(U('uDe'), ...luz); st.listo = true; if (motor) motor.sucio = true;
    };

    const mide = () => { const w = aparato.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2, 2040 / w), a = Math.round(w * dpr), b = Math.round(a * H / W); if (lienzo.width !== a || lienzo.height !== b) { lienzo.width = a; lienzo.height = b; } if (caja !== w) { caja = w; pantalla.style.width = PW * w / W + 'px'; pantalla.style.height = PH * w / W + 'px'; } };
    const pinta = (p) => {
      if (!st.listo || !aparato.clientWidth) return; mide(); st.p = p;
      const t = frente ? 1 : s(giro[0], giro[1], p), ab = st.abre = s(abre[0], abre[1], p) * (cierra ? 1 - s(cierra[0], cierra[1], p) : 1), f = ab * ANG, K = camara(t);
      gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(U('uG'), K.c, K.n); gl.uniform2f(U('uB'), Math.cos(f), Math.sin(f)); gl.uniform4f(U('uC'), K.D, K.A, K.F, K.z); gl.uniform3f(U('uD'), K.sy, K.esc, K.alto); gl.uniform1f(U('uAbre'), ab); gl.uniform1f(U('uFr'), K.c);
      const capa = (que, tapa, i, j) => { gl.uniform1i(U('uQue'), que); gl.uniform1f(U('uTapa'), tapa); gl.drawArrays(gl.TRIANGLES, i, j - i); };
      gl.disable(gl.DEPTH_TEST); capa(0, 0, 0, v0); gl.enable(gl.DEPTH_TEST); capa(1, 0, v0, v1); capa(2, 1, v1, v2);
      // la pantalla, pegada al cristal; solo cuando se le ve la cara
      const q = cristal(K, f), k = caja / W, area = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[3][0] - q[0][0]) * (q[1][1] - q[0][1]), ve = ab > 0.06 && area > 400;
      pantalla.style.visibility = ve ? 'visible' : 'hidden'; if (!ve) return;
      pantalla.style.transform = lleva(PW * k, PH * k, q.map(([x, y]) => [x * k, y * k])); pantalla.style.opacity = s(0.3, 0.75, ab).toFixed(3); pantalla.inert = ab < 0.95;
    };
    const cae = (e) => { console.warn(e?.message || e); st.listo = false; el.classList.remove('lp--viva'); lienzo.remove(); pantalla.removeAttribute('style'); pantalla.inert = false; }; // queda el portátil de CSS
    const arranque = prepara().catch(cae); if (el.hasAttribute('data-carga')) window.KIT_CARGA?.espera(arranque);
    motor = KIT_TACTIL.recorrido(el, pinta);
    lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); st.listo = false; }); lienzo.addEventListener('webglcontextrestored', () => { prepara().catch(cae); });
    new ResizeObserver(() => { motor.sucio = true; }).observe(aparato);
  });
})();

// Demo de la escena de portada con scroll (marca FICTICIA). Ejemplo de uso de plantilla/generador/escena.mjs
// y página de prueba de herramientas/probar-componentes.mjs, que la escribe como escena.html junto a assets/kit/.
import { escena, capa, mueve, T, D, P, PO, escenario, sombra, firma, busto, casa, estrella, nube, f } from '../generador/escena.mjs';

// «Un equipo que tiende puentes»: el sol sale entre dos colinas, el puente se dibuja con el scroll, el equipo
// se acerca, se enciende la casa y, al final, la marca (ficticia) brilla
export const svgDemo = () => {
  const equipo = [[200, 'var(--es-b)', ['corto', 'gafas']], [300, 'var(--es-e)', ['melena', 'pendiente']], [400, 'var(--es-b)', ['canas', 'mano']]];
  return '<defs><clipPath id="demo-cielo"><rect x="-100" y="-200" width="800" height="560"/></clipPath></defs>'
    + escenario(300, 300, 210)
    + capa(0.35, mueve([90, 150], [150, 140], '0 1', `<path class="nube" d="${nube}"/>`) + mueve([450, 110, 0.8], [400, 110, 0.8], '0 1', `<path class="nube" d="${nube}"/>`))
    + capa(0.5, `<g clip-path="url(#demo-cielo)">${mueve([300, 330], [300, 222], '0 0.7', PO(0, 0, 70, 'a', { i: 0.4 }) + firma(`<g class="marca-demo">${T('M-36 22 L0 -40 L36 22 Z', 0, 'grueso')}</g>`))}</g>`)
    + capa(0.15, P('M0 360 C70 300 150 290 230 360 Z', 'b', { i: 1 }) + P('M370 360 C440 286 520 296 600 360 Z', 'd', { i: 1.3 })
      + T('M0 360 C70 300 150 290 230 360', 1, 'tenue') + T('M370 360 C440 286 520 296 600 360', 1.3, 'tenue'))
    + capa(0, sombra(300, 378, 220) +T('M0 360 H600', 0, 'grueso')
      // el puente: su plano aparece y su línea se dibuja con el scroll
      + P('M170 360 Q300 250 430 360 Z', 'c', { t: '0.15 0.45' }) + D('M170 360 Q300 250 430 360', '0.1 0.45', 'grueso e-b')
      + D('M210 340 V322 M250 320 V300 M300 312 V292 M350 320 V300 M390 340 V322', '0.3 0.55', 'tenue')
      // casa que se enciende
      + P(casa(520, 360, 30, 40, 26), 'e', { i: 2 }) + T(casa(520, 360, 30, 40, 26), 2)
      + `<rect class="luz" x="510" y="326" width="20" height="18" rx="2" data-luz="" data-t="0.6 1"/>`)
    + capa(0.1, equipo.map(([x, c, rasgos], k) => mueve([x, 440, 0.82], [x, 430, 1], `${f(0.2 + k * 0.1)} ${f(0.45 + k * 0.1)}`, busto(26, c, { rasgos }))).join('')
      + [[150, 200], [300, 118], [450, 200]].map(([x, y], k) => mueve([x, y, 0.2], [x, y, 1], `${f(0.7 + k * 0.05)} ${f(0.82 + k * 0.05)}`, `<path class="estrella" d="${estrella(13)}"/>`, { op: '' })).join(''));
};

export const paginaEscena = () => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Demo de escena de portada · Estudio Demo (ficticio)</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lenis@1.3.29/dist/lenis.css">
<link rel="stylesheet" href="assets/kit/motion.css">
<link rel="stylesheet" href="assets/kit/escena.css">
<style>
  :root{--tinta:#F2EFE9;--fondo:#1D2A4D;--gutter:clamp(1.25rem,5vw,4rem);--max:1360px;--header-h:72px}
  *,*::before,*::after{box-sizing:border-box}
  body{margin:0;font:400 1.0625rem/1.6 Georgia,serif;color:var(--tinta);background:var(--fondo);overflow-x:clip}
  .contenedor{width:100%;max-width:var(--max);margin-inline:auto;padding-inline:var(--gutter)}
  .ph{padding-top:calc(var(--header-h) + clamp(1.5rem,6vw,4rem));padding-bottom:clamp(2rem,6vw,4rem)}
  h1{font-weight:400;line-height:1.05;margin:0 0 .5em;letter-spacing:-.02em;font-size:clamp(2.25rem,6vw,4.6rem)}
  .btn{display:inline-flex;min-height:52px;align-items:center;padding:0 1.6em;border-radius:999px;background:var(--tinta);color:var(--fondo);text-decoration:none}
  .escena{--es-tinta:var(--tinta);--es-a:#F2B544;--es-b:#6FA3D6;--es-c:#F2EFE9;--es-d:#33477A;--es-e:#E07A4F;--es-fondo:rgba(255,255,255,.07);--es-sombra:rgba(0,0,0,.3)}
  .bloque{min-height:120svh;padding:6rem var(--gutter);background:#F2EFE9;color:#1D2A4D}
</style>
<script>document.documentElement.classList.add('js')</script>
<script>if (location.hash === '#diagnostico') document.write('<script src="assets/kit/diagnostico.js"><\\/script>'); else addEventListener('hashchange', () => { if (location.hash === '#diagnostico') location.reload(); });</script>
</head>
<body data-motion="editorial">
<main>
  <section class="ph ph--escena" id="portada" aria-labelledby="ph-titulo">
    <div class="contenedor ph__texto">
      <h1 id="ph-titulo">Un equipo que tiende puentes (ficticio)</h1>
      <p id="lead">Texto de prueba de la escena de portada del kit.</p>
      <div id="acciones"><a class="btn" href="#siguiente" data-qa="cta">Ver más</a></div>
    </div>
    ${escena('demo', svgDemo(), '0 60 600 436')}
  </section>
  <section class="bloque" id="siguiente"><h2>Sección siguiente</h2><p>Contenido ficticio para tener recorrido de scroll.</p></section>
</main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.3.29/dist/lenis.min.js"></script>
<script src="assets/kit/motion.js"></script>
<script src="assets/kit/escena.js"></script>
</body>
</html>
`;

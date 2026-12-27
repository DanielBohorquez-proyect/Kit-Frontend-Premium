// ============================================================
// MOTOR DE PÁGINAS INTERIORES DEL KIT (genérico, sin dependencias).
// Lo copia `nuevo-cliente.mjs --multipagina` a clientes/<c>/_fuentes/; el contenido va en _fuentes/generar-paginas.mjs.
// Se edita el generador, nunca el HTML generado. Después: node herramientas/sincronizar-parciales.mjs clientes/<c>
// Solo datos reales del cliente: lo que falte, falta('…') → <span class="falta">[FALTA: …]</span> visible.
// ============================================================
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const falta = (que) => `<span class="falta">[FALTA: ${que}]</span>`;
const attr = (s = '') => String(s).replace(/<[^>]+>/g, '').replace(/"/g, '&quot;');

export function crearSitio(cfg) {
  const C = {
    idioma: 'es', themeColor: '#F7F4EE', motion: 'editorial', portada: 'index.html', fuentesPreload: [], googleFonts: '',
    css: ['assets/web/sitio.css'], js: ['assets/web/sitio.js'], ogImagen: '', ogAlt: '', logo: '', nav: [], legales: true, ...cfg,
  };
  if (!C.dir || !C.nombre || !C.urlBase) throw new Error('crearSitio: faltan dir, nombre o urlBase');
  if (/[\\/]plantilla$/.test(C.dir)) throw new Error('Esto es la plantilla: créala para un cliente con node herramientas/nuevo-cliente.mjs NOMBRE --multipagina');
  const avisos = [];
  const INICIO = ['Inicio', C.portada];
  const url = (archivo) => C.urlBase + (archivo === C.portada ? '' : archivo);

  const migasLD = (migas) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: migas.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: attr(n), item: url(h) })) });

  const boton = ({ texto, href, primario = true, qa = false }) =>
    `<a class="btn ${primario ? 'btn--primario' : 'btn--linea'}" href="${href}"${qa ? ' data-qa="cta"' : ''}${primario ? ' data-magnetico' : ''}>${texto}</a>`;

  // Página completa: cabeza + parciales (header/menú/pie se sincronizan) + scripts compartidos
  function pagina({ archivo, titulo, desc, migas = [], ld = [], indexar = true, cuerpo }) {
    const t = attr(titulo), d = attr(desc);
    if (t.length > 60) avisos.push(`${archivo}: title de ${t.length} caracteres (> 60)`);
    if (d.length > 155) avisos.push(`${archivo}: description de ${d.length} caracteres (> 155)`);
    if ((cuerpo.match(/<h1\b/g) || []).length !== 1) avisos.push(`${archivo}: debe tener exactamente un <h1>`);
    const lds = [...(migas.length ? [migasLD([INICIO, ...migas])] : []), ...ld];
    const conEscena = /class="escena" data-escena=/.test(cuerpo);
    return `<!doctype html>
<html lang="${C.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${t}</title>
<meta name="description" content="${d}">
${indexar ? `<link rel="canonical" href="${url(archivo)}">` : '<meta name="robots" content="noindex, nofollow">'}
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="${attr(C.nombre)}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${url(archivo)}">
${C.ogImagen ? `<meta property="og:image" content="${C.ogImagen}">\n<meta property="og:image:alt" content="${attr(C.ogAlt)}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<meta name="theme-color" content="${C.themeColor}">
${C.fuentesPreload.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${C.googleFonts ? `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?${C.googleFonts}&display=swap" rel="stylesheet">` : ''}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lenis@1.3.29/dist/lenis.css">
<link rel="stylesheet" href="assets/kit/motion.css">
${conEscena ? '<link rel="stylesheet" href="assets/kit/escena.css">\n' : ''}${C.css.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
${lds.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
<script>document.documentElement.classList.add('js')</script>
<script>if (location.hash === '#diagnostico') document.write('<script src="assets/kit/diagnostico.js"><\\/script>'); else addEventListener('hashchange', () => { if (location.hash === '#diagnostico') location.reload(); });</script>
</head>
<body data-motion="${C.motion}">
<a class="sr-only" href="#contenido">Saltar al contenido</a>

<!-- parcial:header -->
<!-- /parcial:header -->

<!-- parcial:menu -->
<!-- /parcial:menu -->

<main id="contenido" tabindex="-1">
${cuerpo.trim()}
</main>

<!-- parcial:footer -->
<!-- /parcial:footer -->

<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/ScrollTrigger.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/SplitText.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.3.29/dist/lenis.min.js"></script>
${C.js.map((s) => `<script src="${s}"></script>`).join('\n')}
<script src="assets/kit/tactil.js"></script>
<script src="assets/kit/motion.js"></script>
${conEscena ? '<script src="assets/kit/escena.js"></script>\n' : ''}</body>
</html>
`;
  }

  // Bloques
  // acciones: sin indicar → el CTA del sitio; [] → sin botones
  // escena: ilustración con scroll de ./escena.mjs (escena('nombre', svg, viewBox)); la página carga entonces assets/kit/escena.*
  const hero = ({ migas = [], h1, lead = '', acciones, escena = '' }) => {
    const acc = acciones ?? (C.cta ? [C.cta] : []);
    return `<section class="ph${escena ? ' ph--escena' : ''}" aria-labelledby="ph-titulo">
  <div class="contenedor${escena ? ' ph__texto' : ''}">
    ${migas.length ? `<ol class="migas" aria-label="Estás en">${[INICIO, ...migas].map(([n, h], i, a) => i < a.length - 1 ? `<li><a href="${h}">${n}</a></li>` : `<li aria-current="page">${n}</li>`).join('')}</ol>` : ''}
    <h1 id="ph-titulo" data-split>${h1}</h1>
    ${lead ? `<p class="ph__lead" data-reveal>${lead}</p>` : ''}
    ${acc.length ? `<div class="ph__acciones" data-reveal>${acc.map((a, i) => boton({ ...a, primario: i === 0, qa: i === 0 })).join('')}</div>` : ''}
  </div>${escena ? `\n  ${escena}` : ''}
</section>`;
  };

  const seccion = ({ id = '', h2, lead = '', cuerpo = '' }) => `<section class="seccion"${id ? ` id="${id}"` : ''}>
  <div class="contenedor">
    <div class="cabecera"><h2 data-split>${h2}</h2>${lead ? `<p class="lead" data-reveal>${lead}</p>` : ''}</div>
    ${cuerpo}
  </div>
</section>`;

  const tarjetas = (lista, tres = true) => `<div class="tarjetas${tres ? ' tarjetas--3' : ''}">${lista.map((c) => {
    const tag = c.href ? 'a' : 'article';
    return `<${tag} class="tarjeta" data-reveal${c.href ? ` href="${c.href}"` : ''}><h3>${c.h3}</h3>${c.p ? `<p>${c.p}</p>` : ''}${c.meta ? `<span class="tarjeta__meta">${c.meta}</span>` : ''}</${tag}>`;
  }).join('\n')}</div>`;
  const lista = (items) => `<ul class="lista">${items.map((x) => `<li data-reveal>${x}</li>`).join('')}</ul>`;
  const texto = (html) => `<div class="texto" data-reveal>${html}</div>`;
  const faq = (items) => `<div class="faq">${items.map(({ p, r }) => `<details><summary>${p}</summary><div>${r}</div></details>`).join('')}</div>`;
  const ctaFinal = ({ h2, p = '', boton: b = C.cta } = {}) => `<section class="seccion cta-final" aria-label="${attr(h2)}">
  <div class="contenedor">
    <h2 data-split>${h2}</h2>
    ${p ? `<p data-reveal>${p}</p>` : ''}
    ${b ? `<div class="ph__acciones" data-reveal>${boton({ ...b, primario: true })}</div>` : ''}
  </div>
</section>`;

  // Parciales compatibles con el header, el menú overlay y el JS de plantilla/base.html
  // nav: [['Servicios', 'servicios.html', { activoEn: 'servicio-', sub: [['Ficha', 'servicio-x.html']] }], …]
  function parcialesBase({ contacto = '' } = {}) {
    const marca = C.logo ? `<img src="${C.logo}" alt="${attr(C.nombre)}" width="160" height="36">` : `<span class="header__marca">${C.nombre}</span>`;
    const activo = (o) => (o?.activoEn ? ` data-activo-en="${o.activoEn}"` : '');
    return {
      header: `<header class="header">
  <div class="contenedor header__inner">
    <a class="header__logo" href="${C.portada}" aria-label="${attr(C.nombre)}, inicio">${marca}</a>
    <nav class="header__nav" aria-label="Principal">${C.nav.map(([n, h, o]) => `<a href="${h}"${activo(o)}>${n}</a>`).join('')}</nav>
    <div class="header__acciones">
      ${C.cta ? `<a class="btn btn--primario header__cta" href="${C.cta.href}">${C.cta.texto}</a>` : ''}
      <button class="menu-btn" type="button" aria-controls="menu" aria-expanded="false"><span class="menu-btn__lineas" aria-hidden="true"></span><span class="menu-btn__txt">Menú</span></button>
    </div>
  </div>
</header>`,
      menu: `<div class="menu" id="menu" data-lenis-prevent>
  <div class="contenedor menu__inner">
    <ol class="menu__lista">${[INICIO, ...C.nav].map(([n, h, o]) => `<li><a href="${h}"${activo(o)}>${n}</a>${o?.sub?.length ? `<ul class="menu__sub">${o.sub.map(([sn, sh]) => `<li><a href="${sh}">${sn}</a></li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>
    <div class="menu__pie">${contacto}${C.cta ? `<a class="btn btn--primario" href="${C.cta.href}">${C.cta.texto}</a>` : ''}</div>
  </div>
</div>`,
      footer: `<footer class="pie">
  <div class="contenedor">
    <div class="pie__inner">
      <div><p><strong>${C.nombre}</strong></p>${contacto}</div>
      <ul>${[INICIO, ...C.nav].map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul>
      <ul>${C.redes?.map(([n, h]) => `<li><a href="${h}" rel="noopener" target="_blank">${n}</a></li>`).join('') || ''}</ul>
    </div>
    ${C.legales ? '<p class="pie__legal"><a href="aviso-legal.html">Aviso legal</a><a href="privacidad.html">Privacidad</a><a href="cookies.html">Cookies</a></p>' : ''}
  </div>
</footer>`,
    };
  }

  // Páginas legales mínimas (el texto definitivo lo revisa legal-cumplimiento; datos que falten → falta())
  function paginasLegales({ titular = falta('razón social, NIF y domicilio'), email = falta('email de contacto') } = {}) {
    const leg = (archivo, titulo, cuerpo) => [archivo, pagina({ archivo, titulo: `${titulo} | ${C.nombre}`, desc: `${titulo} de ${attr(C.nombre)}.`, migas: [[titulo, archivo]], indexar: false,
      cuerpo: `${hero({ migas: [[titulo, archivo]], h1: titulo, acciones: [] })}\n<section class="seccion"><div class="contenedor texto">${cuerpo}</div></section>` })];
    return Object.fromEntries([
      leg('aviso-legal.html', 'Aviso legal', `<h2>Titular</h2><p>${titular}</p><p>Contacto: ${email}</p><h2>Condiciones de uso</h2><p>${falta('condiciones de uso revisadas')}</p>`),
      leg('privacidad.html', 'Política de privacidad', ['Responsable', 'Finalidad', 'Base legal', 'Destinatarios', 'Derechos', 'Conservación'].map((h) => `<h2>${h}</h2><p>${h === 'Responsable' ? titular : falta(h.toLowerCase())}</p>`).join('') + `<p>Para ejercer sus derechos: ${email}</p>`),
      leg('cookies.html', 'Política de cookies', `<p>${falta('listado de cookies y finalidad (analítica solo con consentimiento)')}</p>`),
    ]);
  }

  // Escribe páginas y parciales; avisa de problemas de SEO/estructura
  function generar(paginas, parciales = {}) {
    mkdirSync(join(C.dir, '_parciales'), { recursive: true });
    for (const [n, html] of Object.entries(parciales)) writeFileSync(join(C.dir, '_parciales', `${n}.html`), html.trim() + '\n');
    for (const [archivo, html] of Object.entries(paginas)) { writeFileSync(join(C.dir, archivo), html); console.log('✓', archivo); }
    const faltas = Object.values(paginas).join('').match(/\[FALTA:/g)?.length || 0;
    avisos.forEach((a) => console.warn('!', a));
    console.log(`\n${Object.keys(paginas).length} páginas · ${faltas} datos [FALTA] por completar.\nAhora: node herramientas/sincronizar-parciales.mjs clientes/${C.dir.split(/[\\/]/).pop()}`);
  }

  return { C, pagina, hero, seccion, tarjetas, lista, texto, faq, ctaFinal, boton, parcialesBase, paginasLegales, migasLD, generar, falta };
}

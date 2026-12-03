#!/usr/bin/env node
// Páginas interiores de {{NOMBRE}} (contenido del cliente). El motor común está en ./motor-paginas.mjs.
// Uso: node clientes/{{CARPETA}}/_fuentes/generar-paginas.mjs && node herramientas/sincronizar-parciales.mjs clientes/{{CARPETA}}
// Se edita ESTE archivo, nunca el HTML generado. Solo datos reales (brief.md); lo que falte, falta('…').
// La portada (index.html) es la landing de conversión y se construye a mano desde plantilla/base.html.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearSitio, falta } from './motor-paginas.mjs';

const S = crearSitio({
  dir: join(dirname(fileURLToPath(import.meta.url)), '..'),
  nombre: '{{NOMBRE}}',
  urlBase: 'https://example.com/',            // [FALTA] dominio definitivo (con / final)
  portada: 'index.html',
  motion: 'editorial',                        // personalidad de movimiento (skill landing-motion-system)
  themeColor: '#F7F4EE',
  googleFonts: 'family=Fraunces:opsz@9..144&family=Hanken+Grotesk:wght@400;600', // o fuentesPreload con woff2 propios
  logo: '',                                   // p. ej. 'assets/marca/logo.svg' (vacío = nombre en texto)
  cta: { texto: 'Pedir información', href: 'index.html#contacto' },
  nav: [
    ['Servicios', 'servicios.html', { activoEn: 'servicio-', sub: [['Servicio de ejemplo', 'servicio-ejemplo.html']] }],
    ['Sobre nosotros', 'sobre-nosotros.html'],
  ],
  redes: [],                                  // [['LinkedIn', 'https://…']]
});
const { pagina, hero, seccion, tarjetas, lista, texto, faq, ctaFinal } = S;
const SERV = ['Servicios', 'servicios.html'];

const SERVICIOS = [
  { archivo: 'servicio-ejemplo.html', nombre: 'Servicio de ejemplo', resumen: falta('resumen del servicio en una frase'),
    incluye: [falta('qué incluye 1'), falta('qué incluye 2')], paraQuien: falta('para quién es'),
    faq: [{ p: falta('pregunta frecuente'), r: falta('respuesta') }] },
];

const paginas = {
  'servicios.html': pagina({
    archivo: 'servicios.html', titulo: `Servicios | {{NOMBRE}}`, desc: 'Servicios de {{NOMBRE}}.', migas: [SERV],
    cuerpo: [
      hero({ migas: [SERV], h1: 'Servicios', lead: falta('frase que resume la oferta') }),
      seccion({ h2: 'Qué hacemos', cuerpo: tarjetas(SERVICIOS.map((s) => ({ h3: s.nombre, p: s.resumen, href: s.archivo }))) }),
      ctaFinal({ h2: falta('titular de la banda final'), p: falta('frase de apoyo') }),
    ].join('\n'),
  }),
  'sobre-nosotros.html': pagina({
    archivo: 'sobre-nosotros.html', titulo: `Sobre nosotros | {{NOMBRE}}`, desc: 'Quiénes somos en {{NOMBRE}}.', migas: [['Sobre nosotros', 'sobre-nosotros.html']],
    cuerpo: [
      hero({ migas: [['Sobre nosotros', 'sobre-nosotros.html']], h1: 'Sobre nosotros', lead: falta('trayectoria real') }),
      seccion({ h2: 'Cómo trabajamos', cuerpo: texto(`<p>${falta('método o valores reales')}</p>`) }),
      ctaFinal({ h2: falta('titular de la banda final') }),
    ].join('\n'),
  }),
  ...Object.fromEntries(SERVICIOS.map((s) => [s.archivo, pagina({
    archivo: s.archivo, titulo: `${s.nombre} | {{NOMBRE}}`, desc: `${s.nombre}: qué incluye y para quién es.`, migas: [SERV, [s.nombre, s.archivo]],
    ld: [{ '@context': 'https://schema.org', '@type': 'Service', name: s.nombre, provider: { '@type': 'Organization', name: '{{NOMBRE}}' }, areaServed: 'ES' }],
    cuerpo: [
      hero({ migas: [SERV, [s.nombre, s.archivo]], h1: s.nombre, lead: s.resumen }),
      seccion({ h2: 'Qué incluye', cuerpo: lista(s.incluye) }),
      seccion({ h2: 'Para quién es', cuerpo: texto(`<p>${s.paraQuien}</p>`) }),
      seccion({ h2: 'Preguntas frecuentes', cuerpo: faq(s.faq) }),
      ctaFinal({ h2: falta('titular de la banda final') }),
    ].join('\n'),
  })])),
  ...S.paginasLegales({ titular: falta('razón social, NIF y domicilio'), email: falta('email de contacto') }),
};

S.generar(paginas, S.parcialesBase({ contacto: `<p>${falta('email y teléfono de contacto')}</p>` }));

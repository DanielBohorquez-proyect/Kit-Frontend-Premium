---
name: landing-generar
description: Construye o rediseña la landing de un cliente a partir de su brief.md usando la plantilla base y los componentes del kit (mobile-first, GSAP/Lenis, vídeo optimizado, formulario con RGPD hacia el endpoint interno de API_CONTRACT.md), y la verifica con QA hasta que pase. Úsala para generar una landing nueva, una versión v2 o cambios estructurales grandes.
---

# Generar una landing

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: las de los temas que toques (índice en `CLAUDE.md`).

Requisitos previos: `brief.md` aprobado (skill `landing-brief`) y dirección de arte decidida (skill `landing-direccion-arte`).

## Reglas de archivos
- Nunca sobrescribir `client-original.html`, ni una landing entregada: los rediseños son archivos nuevos (`landing-v2.html`, `gracias-v2.html`…).
- Leer el archivo actual antes de editar uno existente.
- Medios: usar siempre `assets/optimizado/` (generado por `optimizar-media.mjs`); los originales no se tocan.

## Construcción
1. Copia `plantilla/base.html` como punto de partida. Contiene: tokens CSS, reset, retícula, header + menú overlay, `VideoManager`, Lenis + GSAP con `matchMedia`, sistema de reveals, formulario a `data-endpoint` con honeypot, RGPD y modo pruebas, aviso legal/privacidad/cookies en modal.
1b. Movimiento: `base.html` ya enlaza `assets/kit/motion.css/js` (los copia `nuevo-cliente.mjs`; en clientes antiguos, cópialos desde `plantilla/assets/kit/`). Pon `<body data-motion="…">` con la personalidad del brief y usa los atributos de la skill `landing-motion-system` (`data-reveal`, `data-split`, `data-contador`…), no JS de animación suelto. Para el efecto firma, usa `landing-scroll-video` o `landing-logo-animado` si encajan.
2. Añade secciones tomando como referencia los componentes indexados en `plantilla/componentes/README.md` (implementación verificada: la indica ese índice; bloques delimitados por comentarios). Adapta, no pegues a ciegas: el diseño lo marca la dirección de arte. Los efectos (portátil 3D, foto viva, hojas, metal…) se copian de su página en `plantilla/galeria/`, con la skill `landing-escena-3d`.
3. Sustituye tokens (`--c-*`, `--f-*`) por los del brief. Fuentes de Google Fonts con `display=swap` y `preconnect`.
4. CDNs permitidos (verificados): GSAP **3.15.1** (`https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/…` — todos los plugins son gratuitos, incluido SplitText) y Lenis **1.3.29** (`https://cdn.jsdelivr.net/npm/lenis@1.3.29/dist/lenis.min.js` + `lenis.css`).
5. CSS **mobile-first**: estilos base para 375px y `@media (min-width: 768px | 1024px | 1280px)`. Nada de parches `max-width` encadenados.
6. Copy: solo datos reales del brief; persuasivo y concreto (apóyate en `.claude/referencias/05-marketing/copywriting.md` y `page-cro.md` si hace falta, o en los subagentes `market-content` / `market-conversion`).
7. Formulario: skill `landing-formularios`. `data-endpoint="<tipo>"` según `API_CONTRACT.md` (lo define el backend). Nunca URLs de n8n ni claves. Sin contrato, queda en modo pruebas y se anota en `HANDOFF.md`.
8. RGPD obligatorio: checkbox no marcado, botón deshabilitado hasta marcarlo, enlace a privacidad, sección/modal con responsable, finalidad, base legal, destinatarios, derechos y conservación. Footer: Aviso legal + Privacidad + Cookies.
9. SEO: un solo `<h1>`, `title` ≤ 60, meta description ≤ 155, Open Graph, schema (Organization / LocalBusiness / ProfessionalService), `lang="es"`. Pago → `noindex`.
10. Accesibilidad: contraste AA, `alt` en imágenes, foco visible, `prefers-reduced-motion`, menú operable con teclado y `Esc`.
11. `gracias.html` (o `-v2`): mismos tokens, confirmación clara, próximos pasos, CTA alternativo (teléfono/WhatsApp), evento de conversión GA4/Pixel, sin exit-intent.
12. Marca el CTA principal del primer pantallazo con `data-qa="cta"`.

## Web multipágina (cuando sustituye a una web completa)
- **Cliente nuevo:** `node herramientas/nuevo-cliente.mjs NOMBRE --multipagina` crea:
  - `index.html`: la portada, desde `base.html`, con el CSS/JS compartidos y los marcadores de parciales;
  - `assets/web/sitio.css`: CSS de `base.html` + `plantilla/generador/secciones.css`; desde ahí se edita a mano con la dirección de arte;
  - `assets/web/sitio.js`: el núcleo JS de `base.html`;
  - `_fuentes/motor-paginas.mjs`: el motor genérico; no se toca por cliente, se mejora en `plantilla/generador/`;
  - `_fuentes/generar-paginas.mjs`: el contenido; es lo único que se edita.
- **Motor:**
  - `crearSitio({nombre, urlBase, nav, cta, motion…})` → `pagina`, `hero` (con migas), `seccion`, `tarjetas`, `lista`, `texto`, `faq`, `ctaFinal`, `parcialesBase` (header, menú y pie compatibles con el JS de `base.html`), `paginasLegales` y `generar`;
  - avisa de title > 60, description > 155 y H1 ≠ 1, y cuenta los `falta('…')` pendientes.
- **Generar:** `node clientes/<c>/_fuentes/generar-paginas.mjs && node herramientas/sincronizar-parciales.mjs clientes/<c>`. Se edita el generador, nunca el HTML generado.
- **Secciones a medida:** escríbelas como funciones en el `generar-paginas.mjs` del cliente. Si sirven a más clientes, pásalas al motor de `plantilla/generador/`.
- **Nota:** algún cliente antiguo usa su propio generador sin motor (lo dice su `LEEME.md`).
- La portada es la landing de conversión; las interiores profundizan **sin repetir** su contenido (una sola cita por ficha, enlaces a casos de éxito).
- Antes de completar: **prototipo** de la portada (hero + 2 secciones) aprobado por el usuario, y revisión del subagente `director-arte` (nota ≥ 8,5) en portada e interiores.

## Verificación (bucle obligatorio)
```
node herramientas/validar-html.mjs clientes/<cliente>/<pagina>.html
node herramientas/qa.mjs clientes/<cliente>/<pagina>.html
```
Corrige hasta **0 errores** en QA y en `node herramientas/e2e.mjs <página>`. Después mira las capturas (`herramientas/salida/<cliente>/<pagina>/*-pliegue.png` y `*-completa.png`) con Read, y pide revisión al subagente `director-arte`. Itera hasta que lo apruebe. Abre la página al usuario con `start`. Al terminar, `HANDOFF.md` con sus 4 puntos.

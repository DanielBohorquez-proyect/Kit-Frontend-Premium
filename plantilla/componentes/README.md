# Componentes del kit

## Componentes de movimiento reutilizables (`plantilla/assets/kit/`, probados)
Los copia `nuevo-cliente.mjs` a `clientes/<c>/assets/kit/`. Pruebas: `node herramientas/probar-componentes.mjs` (usa `componentes/demo.html`, ficticia), con Chromium y WebKit, móvil, escritorio y movimiento reducido.

| Componente | Archivos | Skill | Qué hace |
|---|---|---|---|
| Sistema de movimiento | `motion.css/js` (enlazado en `base.html`) | `landing-motion-system` | Tokens por personalidad (`data-motion`), `data-reveal`, `data-split`, `data-parallax`, `data-contador`, `data-magnetico`, View Transitions (`data-vt`) |
| Vídeo que avanza con el scroll | `scroll-video.css/js` | `landing-scroll-video` | Secuencia WebP en canvas, escena sticky, pasos de texto por tramos, versión móvil |
| Logo animado | `logo-animado.css/js` | `landing-logo-animado` | `intro` (DrawSVG + nombre por letras), `hover` (morph) y `scroll` (se construye con el scroll) |
| Escena de portada con scroll | `escena.css/js` + `generador/escena.mjs` (demo: `componentes/escena-demo.mjs`) | `landing-escena-portada` | Ilustración SVG «línea + color por planos»: portada fijada, trazos y planos por tramos, personas con rasgos, capas con el ratón, firma final |
| Base táctil | `tactil.js` | `landing-escena-3d` | Alto estable en móvil, giro sin perder el sitio, motor común de las escenas con scroll. En `base.html` va siempre |
| Diagnóstico | `diagnostico.js` (una línea del `<head>` de todas las páginas lo descarga solo si se pide; copiarla de `base.html`) | `landing-exportar` | Con `#diagnostico` al final de la dirección, panel con aparato, pantalla, vídeos (y por qué están parados), tirones y errores. No envía nada |
| Pantalla de carga con tope | `carga.css/js` | `landing-escena-3d` | Espera a fuentes, imágenes y escenas, 5 s como máximo; se quita sola sin JS |
| Portátil 3D | `portatil-3d.css/js` | `landing-escena-3d` | Gira y se abre con el scroll; la pantalla es HTML. WebGL propio, sin librerías |
| Foto viva | `foto-viva.css/js` | `landing-escena-3d` | La cámara entra en una foto por capas y cambia la hora del día |
| Hojas de informe | `hojas.css/js` | `landing-escena-3d` | Abanico de 3 a 6 hojas que se acercan con ratón, dedo o teclado |
| Metal, partículas, imagen líquida, sonido (en prueba) | `metal-3d`, `escena-3d`, `imagen-viva`, `sonido` | `landing-escena-3d` | Con Three.js (`assets/vendor/three/`), salvo el sonido |

**Todas funcionando:** `node herramientas/servir.mjs plantilla` → `/galeria/` (`plantilla/galeria/`). Las que avanzan con el scroll se prueban además con `probar-movil.mjs`.

Si cambias un componente: `probar-componentes.mjs` con 0 fallos y, después, copia el archivo a los clientes que lo usen.

## Secciones de referencia

Implementación de referencia **verificada** (QA 0 errores + revisión de director de arte) en un cliente real: su ruta está en `ESTADO_PROYECTO.md` §3 (privado; los clientes no se publican). Cada bloque está delimitado con `<!-- ===== NOMBRE ===== -->` en el HTML y `/* ===== N. NOMBRE ===== */` en el CSS. Para reutilizar uno, copia su HTML, su bloque CSS y, si lo tiene, su JS, y adapta los tokens.

| Componente | HTML (comentario) | CSS (bloque) | JS | Notas |
|---|---|---|---|---|
| Header + nav + sección activa | `HEADER` | 5 | Header, `is-oscuro` | Se oculta al bajar y cambia a tono oscuro sobre secciones oscuras |
| Menú overlay "web completa" | `MENÚ: WEB COMPLETA` | 5 | Menú overlay | `inert`, Esc, foco, submenús, cierra y navega |
| Hero editorial | `HERO` | 6 | — | `data-qa="cta"`, `.solo-desktop` para acortar el copy en móvil |
| Vídeo que se expande | `VÍDEO QUE SE EXPANDE` | 7 | matchMedia ≥1024 | Sticky + clip-path con scrub; en móvil, tarjeta 4:3 y cita debajo |
| Lista editorial (reto) | `EL RETO` | 8 | — | Filetes en lugar de tarjetas |
| Servicios desplegables | `SERVICIOS` | 9 | `irA()` abre `<details>` | Anclas `#serv-*` para el menú |
| Sección oscura con listado | `CERTIFICACIÓN ACP` | 10 | — | Columna izquierda sticky |
| Proceso por pasos | `MÉTODO` | 11 | — | Numeración con CSS counters |
| Cifras con contador | `CIFRAS` | 12 | `data-contador` | Solo cifras reales |
| Testimonios + marquee | `CASOS DE ÉXITO` | 13 | — | El marquee es solo CSS y se pausa con hover / reduced-motion |
| Fundador + trayectoria + valores | `CONÓCENOS` | 14 | Parallax de foto | |
| Lista de enlaces externos | `ECOSISTEMA` | 15 | — | |
| Publicaciones | `BIBLIOTECA` | 16 | — | |
| Formulario + RGPD | `CONTACTO` | 17 | Formulario → `data-endpoint` | Endpoint interno según `API_CONTRACT.md` (nunca una URL de n8n), honeypot, `t_form` y modo pruebas en local o si no hay contrato |
| Footer con marca gigante | `FOOTER` | 18 | — | |
| Barra CTA móvil | `Barra CTA móvil` | 19 | IntersectionObserver | Se oculta en el hero, el formulario y el footer |
| Legales `<dialog>` + cookies | `TEXTOS LEGALES` | 20 | Legales, Cookies | GA4 solo con consentimiento |

Pendiente: extraer cada componente a su propio archivo `.html` (HTML + CSS + JS) cuando haya una segunda implementación que confirme qué es común.

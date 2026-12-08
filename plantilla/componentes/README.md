# Componentes del kit

## Componentes de movimiento reutilizables (`plantilla/assets/kit/`, probados)
Los copia `nuevo-cliente.mjs` a `clientes/<c>/assets/kit/`. Pruebas: `node herramientas/probar-componentes.mjs` (usa `componentes/demo.html`, ficticia), con Chromium y WebKit, móvil, escritorio y movimiento reducido.

| Componente | Archivos | Skill | Qué hace |
|---|---|---|---|
| Sistema de movimiento | `motion.css/js` (enlazado en `base.html`) | `landing-motion-system` | Tokens por personalidad (`data-motion`), `data-reveal`, `data-split`, `data-parallax`, `data-contador`, `data-magnetico`, View Transitions (`data-vt`) |
| Vídeo que avanza con el scroll | `scroll-video.css/js` | `landing-scroll-video` | Secuencia WebP en canvas, escena sticky, pasos de texto por tramos, versión móvil |
| Logo animado | `logo-animado.css/js` | `landing-logo-animado` | `intro` (DrawSVG + nombre por letras), `hover` (morph) y `scroll` (se construye con el scroll) |
| Escena de portada con scroll | `escena.css/js` + `generador/escena.mjs` (demo: `componentes/escena-demo.mjs`) | `landing-escena-portada` | Ilustración SVG «línea + color por planos»: portada fijada, trazos y planos por tramos, personas con rasgos, capas con el ratón, firma final |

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

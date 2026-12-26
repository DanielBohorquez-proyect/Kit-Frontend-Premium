---
name: landing-direccion-arte
description: Define la dirección de arte premium de una landing (estética, tipografía, paleta, retícula, lenguaje de movimiento y efectos de scroll) con criterio de agencia de primer nivel. Úsala SIEMPRE antes de escribir código de una landing nueva o un rediseño, y cuando el usuario diga que algo "no se ve premium", "se parece a las demás" o pida recomendaciones de efectos de scroll.
---

# Dirección de arte premium

Una landing premium no es la que lleva más efectos, sino la que tiene **una idea visual clara ejecutada con precisión**. Las webs de agencias top (Awwwards SOTD, Locomotive, Active Theory, Resn) comparten: contención, tipografía protagonista, espacio en blanco generoso, imágenes reales de calidad y movimiento con intención.

## Proceso (obligatorio, en este orden)

1. Lee `brief.md` del cliente (o créalo con la skill `landing-brief`). El criterio estético de base es la skill `frontend-design`: evita los rasgos genéricos que enumera. Pasa además la lista de la skill `taste-skill` (voz propia, un sistema, material real; con su adaptación al kit).
1b. **Decide la intensidad según el público** (tabla «Intensidad según el público», más abajo) y anótala en el brief. Si hay una referencia («como esta web»), parte de su ficha y del parecido elegido en el brief (`.claude/referencias/01-diseno/replicar-referencia.md`; si faltan, hazlo antes) y traduce sus efectos con `cine-y-3d.md` (efecto → técnica → componente).
2. **Moodboards antes de programar (obligatorio en clientes nuevos y rediseños; en una réplica adaptada, basta uno con la marca del cliente sobre la ficha):**
   - Propón 2-3 direcciones del catálogo (o mezclas justificadas) en `clientes/<c>/_fuentes/direcciones.json` (plantilla: `plantilla/direcciones.ejemplo.json`).
   - Usa los textos REALES del brief y la personalidad de movimiento de cada una.
   - Ejecuta `node herramientas/moodboards.mjs clientes/<c>`. Genera las páginas-muestra, mide el contraste, bloquea las fuentes prohibidas y saca capturas en `herramientas/salida/<c>/moodboards/`.
   - Corrige los avisos, mira las capturas con Read y pásalas al `director-arte`.
   - Enséñaselas al usuario (`start clientes/<c>/_moodboards/index.html`) para que elija.
3. Con la elegida, escribe en `brief.md` → "Dirección de arte elegida": nombre, por qué encaja con el cliente ideal, paleta HEX, fuentes, personalidad de movimiento (`data-motion`, skill `landing-motion-system`) y efecto firma.
4. Define el **presupuesto de efectos**: 1 efecto firma + máximo 2 de apoyo + microinteracciones. Nada más. Efectos firma con componente probado del kit: `landing-scroll-video`, `landing-logo-animado` y las plantillas 3D de `landing-escena-3d`. **Antes de proponer uno, mira la galería** (`node herramientas/servir.mjs plantilla` → `/galeria/`): dice para qué negocio va cada plantilla y qué fotos hay que pedir; enséñasela al usuario para que elija.
5. Diseña la **composición móvil por separado** (no es el desktop encogido).
5b. **Muestra fija antes de animar (obligatorio en portada, 3D o efecto firma):** 2 o 3 imágenes quietas de la escena con el texto real, en ordenador y móvil, y se anima solo la que elija el usuario (`replicar-referencia.md`, apartado 5). **Todas en el acabado que dice el brief** (realista, 3D estilizado o ilustrado): si pide realista, una ilustración no vale ni como boceto; se hace por la vía de `03-3d/render-realista.md`. Si el brief no lo dice, pregúntalo antes. El moodboard decide letra y color; la muestra, la escena.
6. Para vídeo, aplica la skill `landing-video`.
7. Tras generar, pide al subagente `director-arte` que revise las capturas del QA.

## Catálogo de direcciones

| Dirección | Encaja con | Tipografía (Google Fonts) | Paleta base | Efecto firma recomendado |
|---|---|---|---|---|
| **Editorial sobrio** | Consultoría, legal, salud institucional, B2B de confianza | Display serif: *Fraunces*, *Newsreader* o *Instrument Serif* + texto *Manrope* / *Hanken Grotesk* | Papel cálido (#F6F3EE), tinta (#14161A), 1 acento de marca | Titulares que se revelan por líneas (máscara) + imágenes que se descubren con clip-path |
| **Cinemático oscuro** | IA, tecnología, automoción, producto premium | *Geist* / *Bricolage Grotesque* + mono *Geist Mono* / *JetBrains Mono* para etiquetas | Casi negro (#0A0B0D), gris humo, 1 acento eléctrico | Vídeo hero a sangre + storytelling pinned o secuencia de frames con scroll |
| **Suizo técnico** | Ingeniería, industria, SaaS B2B, logística | *Schibsted Grotesk* / *Hanken Grotesk* + cifras tabulares | Blanco, negro, rojo/naranja señal | Retícula visible (líneas finas), cifras gigantes con contador, proceso horizontal |
| **Cálido orgánico** | Residencias, bienestar, alimentación, terapias | *Fraunces* (opsz suave) + *Figtree* | Arena, salvia, terracota | Fotografía grande con parallax suave + formas orgánicas entre secciones |
| **Lujo silencioso** | Inmobiliaria premium, estética alta gama, joyería, hoteles | *Cormorant Garamond* / *Bodoni Moda* + *Manrope* light | Marfil, negro, dorado apagado | Imágenes enormes con zoom lento al scroll, mucho aire, cursor con preview de imagen |
| **Bold expresivo** | Agencias creativas, eventos, marcas jóvenes, fitness | *Bricolage Grotesque* / *Archivo* (ancho) | Bloques de color saturado | Marquee tipográfico gigante + split text + bloques que cambian el color de fondo |
| **Clínico moderno** | Clínicas, dental, fisio, veterinaria | *Figtree* / *Onest* | Blanco, azul-verde limpio, gris frío | Antes/después con slider, contadores, tarjetas limpias con hover sutil |
| **Artesano local** | Restaurantes, reformas, oficios, comercio | *DM Serif Display* / *Young Serif* + *DM Sans* | Crema, marrón, verde botella, textura | Galería horizontal de trabajos + grano/textura + mapa |
| **Futurista limpio** (Apple/moooi + escultura 3D) | IA, software, consultoría tecnológica, marca personal técnica | Serif fina editorial para titulares grandes + grotesca + mono para etiquetas HUD | Negro o marfil liso, plata/cristal, 1 acento | Escultura 3D flotante (cristal o metal) que gira con el scroll y cambia de forma por sección; el resto, limpio (ver `cine-y-3d.md`) |

## Intensidad según el público (decídela antes de elegir efectos)

| Público | Mezcla | Material que conviene |
|---|---|---|
| Tecnología/IA, creativos, startups | Futurista dominante: 3D en tiempo real en la portada + película con el scroll + sonido opcional | Abstractos de luz y cristal, transiciones «caos → orden», grabaciones reales de producto |
| B2B serio y consultoría | **70 % limpio (Apple/moooi), 30 % futurista:** 1 momento 3D (portada) + 1 capítulo de película; el resto, limpio | Producto o proceso real, la persona real y resultados (cifras, gráficas) |
| Servicios de confianza, sector social o salud | Limpio y editorial; como mucho imágenes con un efecto suave y vídeo real; sin 3D | Personas y lugares reales, nunca robots ni abstractos |
| Producto físico, moda o diseño | Película de producto con fotogramas + imágenes vivas | Producto girando, desmontándose o en su ambiente |

El «wow» demuestra oficio, pero no puede tapar la oferta ni el CTA: un directivo decide con claridad y rapidez. El 3D nunca va sin respaldo (imagen o vídeo pre-renderizado de la misma escena).

**Prohibido** (delata "plantilla de IA"): Inter/Poppins/Montserrat como display, degradado morado-azul, glassmorphism en todo, cards redondeadas idénticas en rejilla de 3, iconos genéricos en círculo, emojis en la UI, sombras difusas por todas partes, "Lorem ipsum", stock evidente.

## Efectos de scroll: cuándo sí y cuándo no

| Efecto | Úsalo cuando… | Evítalo cuando… |
|---|---|---|
| Smooth scroll (Lenis) | Casi siempre en desktop; da sensación de calidad | En móvil táctil usa `syncTouch:false` (scroll nativo) |
| Reveal por líneas de titulares | Direcciones con tipografía protagonista | Textos largos (solo titulares y frases clave) |
| Clip-path reveal de imágenes | Editorial, lujo, artesano | Imágenes pequeñas o iconos |
| Pinned storytelling (sección fija que cambia) | Proceso/metodología de 3-5 pasos, producto | Móvil con contenido largo → en móvil, apilado normal |
| Secuencia de frames con scroll (estilo Apple) | Producto físico o vídeo con un movimiento continuo | Vídeos con cortes o personas hablando |
| Scroll horizontal | Galerías de trabajos, línea temporal | Contenido crítico para convertir |
| Contadores | Cifras reales y potentes (≥ 3) | Cifras pequeñas o inventadas |
| Marquee | Logos de clientes reales, claims cortos | Si no hay logos reales; más de uno por página |
| Cursor personalizado | Lujo, creativo, portfolio | B2B serio, formularios, móvil |
| Tilt 3D en cards | Producto/tech | Editorial, lujo, salud (resta seriedad) |
| Preloader | Solo si aporta marca y dura < 1,2 s | **Nunca** esperar a un vídeo para quitarlo |
| Exit-intent popup | Ticket bajo, tráfico de pago B2C | B2B de ticket alto (usa barra CTA fija) |

## Reglas de ejecución que separan "bien" de "premium"

- **Escala tipográfica con contraste fuerte**: H1 en desktop 5–8rem (`clamp`), cuerpo 1.0625–1.125rem, interlineado del display 0.95–1.05. `font-optical-sizing:auto`, `text-wrap: balance` en titulares y `pretty` en párrafos. Letter-spacing negativo en display (-0.02em a -0.04em).
- **Retícula**: contenedor máx. 1280–1360px, 12 columnas en desktop; márgenes laterales `clamp(1.25rem, 5vw, 4rem)`. Alinear todo a la retícula; romperla solo a propósito (imagen a sangre).
- **Ritmo vertical**: secciones `clamp(5rem, 12vw, 10rem)` de padding. Más aire del que parece necesario.
- **Etiquetas de sección** (eyebrow): solo si aportan información; numeradas solo si el contenido es una secuencia real (criterio de `frontend-design`). Tamaño mínimo 0.8125rem.
- **Movimiento**: un solo lenguaje en toda la página, con los tokens de `landing-motion-system` (`data-motion` + `assets/kit/motion`). Decide aquí qué ve quien tiene «Reducir movimiento» (con `base.html` casi todo se apaga y la web puede parecer rota en iOS).
- **Imágenes**: proporciones consistentes (3:4 retratos, 16:10 paisaje), `object-fit: cover` con `object-position` pensado, WebP/AVIF con `srcset`. Nunca imágenes estiradas.
- **Color**: 60/30/10. El acento solo en CTA, enlaces y detalles. Comprobar contraste AA.
- **Detalles de autor**: subrayados animados en enlaces, numeración de secciones, línea de progreso de lectura, indicador de sección activa en el menú, hora/ubicación en el footer, transición suave al menú.

## Portada de conversión: concisa e incisiva (preferencia del usuario)
- Máximo ~9 bloques: hero (dolor + oferta + garantías + CTA + contadores) → prueba social rápida → dolor (3 tarjetas, una frase cada una) → oferta en 3 pasos + "0 €" → cifras → testimonios → collage de servicios (puerta a subpáginas) → FAQ de 4 → formulario con cara.
- Frases cortas, al hueso. Lo extenso (equipo, listados, metodología) va en subpáginas y NO se repite en la portada.
- Todas las tarjetas: `data-fx` (luz + zoom; tilt/destello solo en las destacadas) y el motivo gráfico de la marca (p. ej. anillos del logo).
- Marca intensa con colores del logo; nunca fondo blanco clínico. Enseñar prototipo antes de completar.

## Composición móvil (375–430 px)

- H1 máx. 3–4 líneas a 375px; `clamp(2.25rem, 9vw, 3.25rem)` como orientación.
- Primer pantallazo: titular + subtítulo corto + CTA visible sin scroll (marcar el CTA con `data-qa="cta"`).
- Vídeo/imagen hero: o bien fondo con recorte 4:5 / 9:16 específico, o bien **tarjeta enmarcada** debajo del titular. Nunca un vídeo 16:9 diminuto con bandas.
- Pinned y horizontal → desactivar en móvil con `gsap.matchMedia()` y mostrar apilado.
- Mínimos: texto 14px (16px en inputs), objetivos táctiles 44px, padding lateral ≥ 20px.
- Usar `100svh`/`100dvh`, nunca `100vh` a secas para alturas de hero.

## Navegación de "web completa"

Cuando la landing deba dar acceso al resto de la web: header fino fijo (logo + 3–4 enlaces clave + CTA) que se compacta al hacer scroll, y un **menú overlay a pantalla completa** con todas las secciones numeradas, datos de contacto y el CTA. Indicador de sección activa. En móvil, el menú es el overlay. El CTA de conversión sigue siendo el protagonista.

## Referencias de apoyo (leer solo lo necesario)
- Animación: `.claude/referencias/02-animacion/` (gsap-core, gsap-scrolltrigger, lenis-smooth-scroll, pinned-sections, split-text-reveal…).
- Diseño: `.claude/referencias/01-diseno/ui-ux-pro-max.md` (solo la sección que necesites, con Grep), `noise-texture.md`, `section-shapes.md`.
- Cine y 3D: `.claude/referencias/01-diseno/cine-y-3d.md` (referencias analizadas, fórmula futurista + limpio, efecto → técnica → componente, dónde buscar más) y `.claude/referencias/03-3d/` (Three.js, por tema).
- Inspiración: Awwwards (colecciones «Scroll» y «Three.js»), A1 Gallery, Three.js Resources y Codrops.

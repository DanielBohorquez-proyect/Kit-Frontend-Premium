# Aprendizajes · CSS, textos y movimiento (GSAP)

Leer antes de tocar: titulares animados, apariciones, contadores, fondos que cambian, rejillas, menús o componentes de `assets/kit/`.

## Titulares y SplitText
- `mask:'lines'` recorta los descendentes: `linesClass:'sl'` + `.sl-mask{padding-bottom:.2em;margin-bottom:-.2em}`.
- La puntuación tras `</em>` queda huérfana («excelencia</em>,»): por JS, antes de SplitText, envolver elemento + signo en `<span class="nw">` (`white-space:nowrap`).
- Un subrayado o un efecto por `IntersectionObserver` dentro de un titular de SplitText no se dispara en móvil: pintarlo desde el ScrollTrigger del titular.
- Texto con `background-clip:text`: sombra con `filter:drop-shadow`, nunca `text-shadow` (lo tapa); plata creíble = degradado con «horizonte» oscuro a media letra.
- Palabras largas en tarjetas estrechas: `&shy;` + `hyphens:manual` (`hyphens:auto` parte mal). Textos variables en un medidor → `min-height`.

## Apariciones y líneas de tiempo
- Apariciones (`data-reveal`, SplitText, anillos, marcadores) SOLO al bajar: `onEnter` anima, `onEnterBack` coloca sin animar, `onLeaveBack` rearma.
- El estado «ya aparecido» de los componentes de `assets/kit/` es la clase `is-revelado` (la comprueba `e2e.mjs`). Inicio con `KIT_MOTION.inicio(pct)`, no `clamp()` (que deja sin revelar lo pegado al final y lo visible al cargar); el último `data-reveal` necesita debajo un espacio mayor que `--m-dist`.
- `tl.seek(t)` suprime los eventos (no llama a `onUpdate`): para saltar y que se actualice lo que dependa de ellos, `tl.seek(t, false)`.
- Nunca `tl.invalidate()` al redimensionar una línea de tiempo con `.from()`/`.to()`: relee como final el estado oculto y no aparece nada (se ve al cambiar de formato en DevTools); medidas que cambian → un objeto `{k}` animado y `onUpdate` que aplica `k × medida`.
- Algo que se encoge con `transform:scale(s)` y cambia de alto con transición: volver a medirlo cada fotograma mientras su alto real no coincida con el medido, no durante un tiempo fijo (con fotogramas lentos la transición acaba después y se queda descentrado).
- Texto nítido y a tamaño real dentro de algo escalado: maquetarlo a su tamaño visible (`width:calc(100% * s)`) y ampliarlo `scale(1/s)`.

## Contadores, medidores y anillos
- Fijar el ancho del número al del valor final (en em). Los números en es-ES no llevan punto con 4 cifras («1250»).
- Frenada final visible: los últimos ~6 números de uno en uno con intervalos crecientes (0,1 · 1,5^i s) y la 1.ª fase ≤ 0,1·∛N s (el `power2` de GSAP es cúbico; `power1`, cuadrático), con `Math.floor`; si no, «acelera» al empezar a frenar.
- Triggers de fondo y contadores con `refreshPriority:-1`; contadores con `onEnter/onEnterBack`.
- Medidores y anillos con `pathLength`, sin `non-scaling-stroke`.

## Fondos que cambian con el scroll
- El texto usa la paleta del fondo activo (`body[data-fondo]` → `--texto/--texto-2/--linea/--acento`, `--calido`, `--frio`); los componentes con fondo propio fijan su color; nada de `color:var(--blanco)` suelto. `qa.mjs` mide el contraste durante el scroll (< 3:1 = error).

## Nombres y selectores
- No reutilizar nombres de variables CSS existentes (`--f-texto` es la fuente): prefijos propios (`--fc-…`). Igual con los `data-*`: un `data-m="5"` de datos lo alcanzó `[data-m]` y ocultó el bloque entero.
- Clases de estado con prefijo (`is-fin`, nunca `.fin`), que chocan con las de otra hoja.
- El marcado que inyecta el JS dentro de un componente usa una etiqueta propia (`x-r`), no `span` (lo alcanzan reglas como `.tarjeta span`).
- Reglas genéricas tipo `[data-fx]>*` no deben tocar `input` ni capas absolutas: probar la interacción con `e2e.mjs`, no solo el QA visual.

## Ocultar cosas
- `visibility:hidden` en un padre no oculta a un hijo con `visibility:visible` (para ocultar un bloque así, también `opacity:0`).
- Dos piezas que se turnan en el mismo sitio (móvil y ordenador de un ejemplo): siempre macizas, con `isolation:isolate`, y la que no toca sale desplazada y con `visibility`. Con una opacidad intermedia, al cambiar de formato se queda «medio transparente».
- `display` en un selector de igual o mayor especificidad anula `[hidden]` (también `.form{display:grid}`): añadir siempre `X[hidden]{display:none}`, y en e2e comprobar lo VISIBLE (`getClientRects().length`), no el atributo.
- Los selectores de contenedor, precisos (`div.diag[data-diagnostico]`).

## Maquetación
- `overflow:hidden` deja que el navegador desplace la sección por dentro: usar también `overflow:clip`; en rejillas, `min-width:0` (y `min-height:0` con `aspect-ratio`).
- Absoluto con `left:50%` + `translate`: `width:max-content` (si no, solo tiene medio ancho y se descentra).
- Un contenedor `container-type:inline-size` encogido (`justify-self:center`, `max-content`) mide 0 y su texto en `cqi` desaparece: centrarlo con `width:100%` + `max-width` + `margin-inline:auto`.
- Un `::after` con `z-index:-1` se pinta ENCIMA de un hijo con el mismo `z-index`; `bottom:%` se mide sobre la altura: en `vw`.
- Decoraciones con `inset` negativo, `max-width:none`.
- Escenas SVG de portada con scroll: componente `assets/kit/escena.*` + `generador/escena.mjs`; reglas de dibujo y maquetación en la skill `landing-escena-portada`.

## Menús y paneles
- Con scroll propio: `data-lenis-prevent`. Panel de menú sin pseudo-elementos que sobresalgan.
- Apartado activo con subpáginas: `data-activo-en="prefijo-"` (lo procesa `sincronizar-parciales.mjs`).

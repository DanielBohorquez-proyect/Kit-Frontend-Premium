---
name: landing-motion-system
description: Sistema de movimiento del kit - fija la personalidad de movimiento de la marca (tokens de duración, easing, distancia y escalonado), aplica los efectos probados de assets/kit/motion (reveals solo al bajar, titulares por líneas, parallax, contadores, botón magnético) y las transiciones entre páginas (View Transitions). Úsala al construir cualquier landing, al pedir "más fluido", "más premium", "que las cosas aparezcan al hacer scroll", "transiciones entre páginas" o al unificar animaciones que se ven distintas entre secciones.
---

# Sistema de movimiento

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: `css-texto-y-movimiento.md`.

Un solo lenguaje de movimiento en toda la web, definido una vez por marca. Los efectos salen de la biblioteca probada `assets/kit/` (motion, scroll-video y logo-animado). **No se escribe JS de animación suelto** si un atributo del sistema ya lo hace.

## 1. Personalidad (la decide `landing-direccion-arte`; anótala en el brief)
`<body data-motion="…">` fija los tokens de `assets/kit/motion.css`:

| Personalidad | Para | Duración del reveal | Distancia | Easing (GSAP) |
|---|---|---|---|---|
| `sobrio` | Legal, salud, institucional, B2B serio | 0,75 s | 16 px | power3.out |
| `editorial` (por defecto) | Consultoría, marcas con tipografía protagonista | 0,9 s | 28 px | expo.out |
| `energico` | Eventos, fitness, marcas jóvenes | 0,65 s | 44 px | back.out(1.4) |
| `lujo` | Inmobiliaria premium, hoteles, alta gama | 1,2 s | 20 px | expo.out lento |

- **Ajuste fino por marca:** sobrescribe `--m-dur-*`, `--m-dist`, `--m-stagger`, `--m-ease` (CSS) y `--m-ease-gsap` en el `:root` del cliente. No crees variables nuevas con nombres ya usados.
- **Presupuesto:** 1 efecto firma + ≤ 2 de apoyo (CLAUDE.md). Los reveals y los titulares por líneas cuentan como uno de apoyo, no como firma.

## 2. Efectos por atributo (`assets/kit/motion.js`, ya enlazado en `plantilla/base.html`)

| Atributo | Efecto | Reglas |
|---|---|---|
| `data-reveal` · `="fade"` · `="clip"` | Sube y aparece · solo opacidad · cortinilla de imagen | Bloques y tarjetas; no en cada párrafo. `clip` en imágenes grandes |
| `data-split` | Titular por líneas con máscara (SplitText, `linesClass:'sl'` + `.sl-mask`) | Solo H1/H2 y frases clave; nunca en textos largos |
| `data-parallax="0.15"` | La imagen se desplaza con el scroll | Dentro de un contenedor con `overflow:clip` y la imagen más alta (≈120 %) |
| `data-contador="1250"` (`data-decimales="1"`) | Cuenta hasta la cifra (formato es-ES; 4 cifras sin punto: «1250») | Solo cifras reales del brief; ancho fijado al valor final |
| `data-magnetico="0.3"` | El botón sigue al ratón | Solo el CTA principal; en táctil no hace nada |
| `data-vt="nombre"` | `view-transition-name` | Mismo nombre en dos páginas = el elemento «viaja» al navegar |

- **Patrón obligatorio:** las apariciones solo se animan al bajar: `onEnter` anima, `onEnterBack` coloca sin animar y `onLeaveBack` rearma. Para un componente propio, usa `KIT_MOTION.alBajar(el, {animar, colocar, rearmar})`; para otro punto de inicio, `start: KIT_MOTION.inicio(0.8)` (no `'top 80%'` ni `clamp()`: lo pegado al final de la página no llegaría a aparecer). El último elemento con `data-reveal` necesita debajo un espacio mayor que `--m-dist`.
- **Sin GSAP, sin JS o con `prefers-reduced-motion`:** todo visible en su estado final.

## 3. Transiciones entre páginas (webs multipágina)
- `motion.css` activa `@view-transition{navigation:auto}`: fundido suave entre páginas del mismo dominio, en Chrome, Edge y Safari 18+. El resto navega normal.
- **Para que un elemento viaje** (logo, foto de una ficha → cabecera de la interior), pon el mismo `data-vt` en ambas páginas. Debe ser único por página.
- No lo combines con preloaders ni con transiciones JS propias. Pruébalo con `servir.mjs` (con `file://` no funciona).

## 4. Componentes de efecto firma
- Vídeo o secuencia ligada al scroll → skill `landing-scroll-video`.
- Logo que se dibuja, morph o construcción con el scroll → skill `landing-logo-animado`.
- Otros efectos firma (escenas horizontales, revelado palabra a palabra, sistema cinemático): skills `horizontal-scroll-scenes`, `scroll-scrubbed-word-reveal`, `masked-reveal` y `cinematic-gsap-lenis-motion-system`, con su bloque «Adaptación al kit». Si un efecto nuevo se repite en dos clientes, pásalo a `plantilla/assets/kit/` con su caso en `probar-componentes.mjs`.
- Criterio de movimiento (skills de Emil Kowalski, con su adaptación al kit): `choreograph` para entradas y grupos que se mueven juntos, `apple-design` para física y gestos, `animation-performance` si algo da tirones, `fix-layout-shift` si algo salta, y `review-animations` / `improve-animations` para revisar el movimiento de una página entera.

## 5. Verificación
1. Si has cambiado `plantilla/assets/kit/`: `node herramientas/probar-componentes.mjs` con 0 fallos (Chromium + WebKit, móvil, escritorio y movimiento reducido). Después copia los cambios a los clientes que los usen.
2. Página: `validar-html`, `qa.mjs --secciones` y `e2e.mjs`.
3. **Mira las capturas:** nada vacío en el primer pantallazo, y los titulares sin rabillos cortados (g, p, q).
4. Rendimiento del scroll con el MCP `chrome-devtools` (`landing-qa` §1b).

---
name: landing-logo-animado
description: Anima el logo REAL del cliente en SVG con el componente probado del kit - entrada que se dibuja (DrawSVG) con el nombre por letras, hover con morph (MorphSVG) o redibujado, y logo que se construye con el scroll (p. ej. marca gigante del pie). Úsala cuando pidan "animar el logo", "intro de marca", "logo que se dibuja", "logo en el footer que aparece con el scroll" o una microinteracción de marca.
---

# Logo animado

El logo es del cliente: **no se redibuja ni se inventa**. Se anima su SVG real. Elige como mucho **dos modos por web** (por ejemplo, entrada en el header + scroll en el pie). La entrada no es un preloader: dura menos de 1,6 s y nunca bloquea el contenido.

## 1. Preparar el SVG
- **Fuente:** SVG o AI/PDF vectorial del cliente. Si solo hay un PNG, pide el vectorial (anótalo en el brief como `[FALTA: logo vectorial]`). Vectorizar a mano un PNG solo es provisional y necesita el visto bueno del usuario.
- **Limpieza:**
  - `viewBox` correcto, sin `width`/`height` fijos y sin `<style>` ni clases de Illustrator; colores en `fill` por forma;
  - texto convertido a trazados, o el nombre como HTML (`.la-nombre`) con la fuente de la web;
  - fondos que no deben animarse, con `data-logo-fijo`.
- **Qué formas se dibujan:**
  - DrawSVG dibuja el **contorno** de cada forma, y después entra el relleno.
  - Para hover con morph, prepara la forma destino con el mismo color, dentro del SVG y con `data-morph-destino` (queda oculta).
- Guárdalo en `assets/marca/logo.svg` y pégalo **en línea** en el HTML (o en `_parciales/header.html`): un `<img src=".svg">` no se puede animar.

## 2. Montaje (componente probado del kit)
- **Archivos:** `assets/kit/logo-animado.css` + `assets/kit/logo-animado.js`. El JS va después de GSAP, `DrawSVGPlugin.min.js` (y `MorphSVGPlugin.min.js` si hay morph) de cdnjs 3.15.1 y `assets/kit/motion.js`, porque toma sus tokens.
- **Accesibilidad:** el texto accesible lo lleva el enlace (`aria-label`); el SVG va con `aria-hidden="true"`.

```html
<a class="logo-anim" data-logo-anim="intro" href="#inicio" aria-label="[Nombre], inicio">
  <svg viewBox="0 0 120 40" aria-hidden="true">…formas reales…</svg>
  <span class="la-nombre">[Nombre]</span>
</a>
```

| Modo | Dónde | Qué hace | Opciones |
|---|---|---|---|
| `intro` | Header o hero | Dibuja los contornos y entra el relleno; el nombre sube letra a letra (SplitText) | `data-grosor="1.5"` (px), `data-trazo="#hex"` |
| `hover` | Logo del header, sellos | Con ratón o foco de teclado: morph a `data-morph` o un redibujado rápido | `<path data-morph="#destino">` |
| `scroll` | Marca gigante del pie, separadores | Se construye con el scroll (scrub) y termina aunque sea el final de la página | `data-logo-trigger="#pie"` |

- **Tamaño:** `--logo-alto` (40 px en el header; `clamp(80px,18vw,200px)` en el pie).
- **Respaldo:**
  - sin JS, con movimiento reducido o si falla el CDN, el logo se ve estático;
  - la entrada tiene una red de seguridad CSS: a los 2,5 s aparece siempre.
- **Header con fondo cambiante:** el color lo da `fill`. Usa `currentColor` en el SVG si debe seguir la paleta de `body[data-fondo]`.

## 3. Verificación
1. `node herramientas/probar-componentes.mjs` si has tocado `assets/kit/` (comprueba la entrada completada, el relleno final y el pie dibujado con el scroll en Chromium y WebKit).
2. Página: `validar-html`, `qa.mjs --secciones` y `e2e.mjs`.
3. Read de `movil-375-pliegue.png`: el logo nítido, sin contornos residuales y con el tamaño adecuado.
4. `director-arte`: ¿la animación respeta la marca? Ni grosor exagerado ni rebotes en marcas sobrias.

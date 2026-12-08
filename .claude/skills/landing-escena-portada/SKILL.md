---
name: landing-escena-portada
description: Ilustración SVG de portada que cuenta una historia con el scroll (estilo «línea + color por planos») con el componente probado del kit - la portada se fija un momento, la línea se dibuja, los planos se pintan, las personas (con rasgos propios) se mueven y la marca brilla al final. Úsala cuando pidan «portadas ilustradas», «una escena en el hero», «ilustración animada con el scroll», o como efecto firma de las páginas interiores cuando no hay fotos o vídeo propios para cada una.
---

# Escena de portada con scroll

Una escena por página, ligada a lo que cuenta esa página (servicio, equipo, contacto…). Es un efecto firma: lo decide la dirección de arte y, si se usa, va en todas las portadas interiores con el mismo estilo. Con vídeo de IA en la portada principal, las escenas funcionan mejor que imágenes de IA en las interiores.

## Piezas
- `assets/kit/escena.css` + `assets/kit/escena.js` (los copia `nuevo-cliente.mjs`). El JS va después de GSAP y ScrollTrigger.
- `_fuentes/escena.mjs` (desde `plantilla/generador/escena.mjs`): funciones que devuelven el SVG. El motor de páginas carga el CSS/JS solo en las páginas con escena: `hero({ …, escena: escena('nombre', svg, viewBox) })`.
- Ejemplo completo y probado: `plantilla/componentes/escena-demo.mjs`.

| Pieza | Qué hace |
|---|---|
| `T(d, i, cls)` / `D(d, t, cls)` | Línea que se dibuja al cargar (cascada `i`) o con el scroll (tramo `t = 'a b'`, de 0 a 1) |
| `P(d, 'a'…'e', { i } \| { t })`, `PO(cx, cy, r, …)` | Plano de color con el MISMO trazado que su línea (encajado, nunca desplazado) |
| `mueve(de, a, t, html, { op \| sale \| flota })` | Grupo que va de `[x, y, escala, giro]` a otro en el tramo; se pueden anidar |
| `capa(prof, html)` | Profundidad para el ratón (0 a 0,6) |
| `busto(r, color, { rasgos })`, `andante`, `dePie`, `sentado` | Personas. Rasgos: `corto`, `canas`, `mono`, `melena`, `gafas`, `cascos`, `barba`, `pendiente`, `mano` |
| `escenario`, `sombra`, `firma`, `estrella`, `nube`, `casa`, `engranaje` | Disco de fondo, sombra en el suelo, marca que brilla al final y formas sueltas |

## Reglas de dibujo (aprendidas en un cliente real)
1. **Guion:** 3-4 tiempos. El estado inicial ya se entiende al cargar (lo principal está desde el principio; si entra solo con el scroll, parece una «diapositiva» aparte) y el final remata con la marca real del cliente (`firma`).
2. **Nivel:** planos tras la línea y encajados en ella; tintas `--es-a…--es-e`, `--es-fondo`, `--es-sombra` y `--es-papel` fijadas por fondo de portada (nunca colores sueltos); trazos con jerarquía (`grueso`, `tenue`) y sombra en el suelo.
3. **Personas** siempre con rasgos distintos entre sí; nunca la silueta genérica de «usuario» (parece un hueco de foto). Barba en tono medio (oscura parece una boca enorme).
4. **viewBox** recortado a la zona con dibujo; revísalo en cada cambio.
5. Sin `vector-effect:non-scaling-stroke`: el trazo animado no se cierra a escalas grandes.
6. **Maquetación** (ya en el CSS): en móvil, en el flujo bajo los botones (CTA visible sin scroll); en ordenador y en apaisado (`min-width:1024px` o `min-width:800px` + `min-aspect-ratio:5/4`), texto y escena cada uno en su mitad, con `overflow:clip` y bordes fundidos.
7. Movimiento propio que el motor no cubre: `window.KIT_ESCENAS = { nombre: (svg) => (p, t) => {…} }` antes de `escena.js`.

## Verificación
1. Si has tocado `plantilla/assets/kit/escena.*` o `plantilla/generador/escena.mjs`: `node herramientas/probar-componentes.mjs`. Comprueba el pin, la historia a mitad y al final, el retroceso, que no pise el texto, el CTA sin scroll, Chromium + WebKit, iPad apaisado y movimiento reducido.
2. Página: `validar-html`, `qa.mjs --secciones` y `e2e.mjs`. Revisa con Read la portada al cargar y al final en 375, 1024 apaisado y 1440.
3. `director-arte`: ¿se entiende la historia sin leer el texto? ¿Algún plano desplazado, solape o recorte seco?

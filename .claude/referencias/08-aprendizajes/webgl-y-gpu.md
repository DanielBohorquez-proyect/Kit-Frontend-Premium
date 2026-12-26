# Aprendizajes · WebGL, lienzos y GPU

Leer antes de tocar: `metal-3d`, `escena-3d`, `imagen-viva`, shaders, lienzos a pantalla completa o capas encima de ellos. Básicos de una web 3D: `../03-3d/LEEME.md`.

## Componentes 3D del kit (en prueba)
- `metal-3d` = lienzo fijo con logo SVG extruido y figuras de metal que se rompen/montan por marcas `data-metal`:
  - `data-metal-anclar="#id"` + `data-suavizado`: rotura ligada al scroll;
  - `data-suelo`: rejilla 3D infinita en WebGL, nunca en CSS, que parpadea;
  - `data-horizonte`, `data-amanecer`; titular SVG en metal 3D que se convierte en el logo: `data-metal-con`, `-hacia`, `-holograma`, `-respira`.
- `imagen-viva` = vídeo/foto líquido en WebGL.
- El contenido encima del lienzo va posicionado; `blend` sobre el lienzo sin contextos de apilamiento intermedios.
- Cabecera fija opaca encima con `opacity:.999`, o Chrome sin GPU no pinta una franja de su alto al pie del lienzo.

## Lo que atasca la GPU
- Nada de `filter` animado (`blur`, `drop-shadow`, `brightness`) en elementos fijos encima de lienzos a pantalla completa (un botón de cabecera con `blur` atascaba el scroll 0,3-0,5 s): solo `opacity`/`transform`.
- Una capa a pantalla completa que se escala o se enciende desde 0 también atasca: dejarla a `opacity:.002` con `will-change:opacity` y sin `scale`.
- Cuenta atrás o animación con tiempos: empieza cuando acaba el montaje pesado (evento, con tope), no al cargar.
- Repetir un `fbm` en el shader dispara la compilación (3 → 17 s).

## WebGL en móvil
- Compilar en segundo plano (`KHR_parallel_shader_compile`; si no, 2-3 s de parón).
- Tratar `webglcontextlost/restored` (Instagram lo provoca al cambiar de app; al volver, reactivar las extensiones) y foto fija de respaldo DETRÁS de los textos.

## Shaders
- Raymarching: nunca `smin(d, 1e5, k)` como «apagado» (float32 redondea la distancia y salen anillos): saltarse el `smin`.
- Tubo alrededor de un rectángulo redondeado (`length(vec2(sdRect, z)) - T`): esquinas de radio r + T, o su borde interior hace pliegues en diagonal.

## Escenas y transiciones
- Transición entre dos escenas WebGL: el mismo lienzo y contexto (sin corte ni memoria doble).
- Un lienzo compartido entre escenas borra su «ya pintado» dentro de la propia función que pinta, no en cada escena.
- Fondo lejano (ciudad tras un cristal) que se ve blando al acercar la cámara: ampliarlo por IA no basta, va en su propia capa con menos zoom que el primer plano.
- Cambio de contenido o de proporción en una tarjeta 3D: con ella de canto (±90°), sin fundidos, girando alrededor de la mitad de su grosor.
- Shader propio de Three.js que oscurece una foto: con la textura en `SRGBColorSpace` el color llega en lineal; hay que acabar con `#include <colorspace_fragment>` (y sumar el grano después). Le pasaba a `imagen-viva`.
- Lienzo 2D con varias fotos grandes encima: tope de 1.700 px por el lado mayor y sin `imageSmoothingQuality = "high"`: sin tarjeta gráfica pasó de 400 a 16 ms por fotograma (mediana) sin diferencia a la vista.

## Render realista en Chrome (`render-escena.mjs`)
- Subir la saturación puede dejar un canal en negativo y el revelado devuelve NaN (manchas negras): `max(color, 0.)` antes de cualquier `pow` o `log`.
- En un recorrido donde solo se mueve la cámara, las sombras de cada pasada se calculan una vez para todo el lote de fotogramas: de unos 45 a unos 13 min.
- Los movimientos de muestreo son siempre los mismos en cada fotograma (halton fijo): si se sortean, la secuencia parpadea.
- Grano de película: en la imagen fija, sí; en una secuencia con scroll, casi cero (quieto parece suciedad).

## «Rayita» o franja en los bordes
- Medir primero con `getBoundingClientRect` qué capa no llega al borde (una capa a pantalla completa con `scale<1` deja franjas aunque esté oscurecida), no retocar colores.

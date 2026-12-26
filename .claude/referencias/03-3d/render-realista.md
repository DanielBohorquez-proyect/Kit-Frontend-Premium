# Acabado realista: elegir la vía y renderizar una escena propia

Leer cuando el brief diga «realista», o al hacer una escena nueva. Ejemplos vivos: `/galeria/escena-realista.html` (lámpara, animada) y `herramientas/render/jarron.js` (jarrón de día, la escena más corta).

## 1. Qué vía usar

| Vía | Qué se ve | Coste | Tiempo | Peso en la web | Móvil |
|---|---|---|---|---|---|
| **Foto o vídeo real del cliente** | Lo que hay | El del cliente | — | foto < 0,2 MB; secuencia, 2-6 MB | Igual que en ordenador |
| **Render propio** (esta guía) | Un objeto o un bodegón de catálogo, con cámara y luz que cambian | 0 € | Imagen, 1 min; 120 fotogramas, 13 min en este ordenador; preparar la escena, varias pruebas de 30 s | 120 fotogramas: 3,0 MB; móvil, 60: 0,8 MB. Imagen fija, 33 KB | Igual: son fotogramas, sin WebGL |
| **Imagen o vídeo de IA** (apartado 6) | Personas, lugares, ambientes, tela que se mueve, líquidos | Créditos de la cuenta del usuario | Varios intentos por plano | 2-6 MB | Igual: también acaba en fotogramas |
| **3D en tiempo real** (`escena-3d`, `metal-3d`, `portatil-3d`) | Formas abstractas, logo, aparatos; se nota que es 3D | 0 € | Varias rondas de ajuste | 2,2 MB de Three.js sin comprimir + modelo | El más delicado: batería y memoria |
| **3D estilizado** (render propio, `--acabado=estilizado`) | Volumen de juguete, color liso | 0 € | Como el render propio | Igual o menos | Igual |
| **Ilustrado** (`landing-escena-portada`) | Dibujo plano o a línea | 0 € | Un SVG a medida | < 0,1 MB | El más ligero |

Regla rápida: **objeto → render propio · persona, lugar o ambiente → IA o foto real · el visitante tiene que girarlo con el dedo → tiempo real · sin buenas fotos y tono cercano → ilustrado.**

## 2. Hasta dónde llega el render propio
- **Sí:** uno a tres objetos quietos sobre una mesa o un plinto, de unos 2 m como mucho; madera, tela, cerámica, metal, papel, yeso, plantas; lámparas con pantalla de cono; ventana al fondo desenfocada; cámara que se acerca o se desplaza; luz que se enciende o cambia de fuerza.
- **Todavía no:** cristal grueso y líquidos (no hay refracción), piel, pelo, comida húmeda, humo, tela o personas en movimiento, habitaciones enteras, varios objetos moviéndose. Una pantalla de lámpara que no sea un cono. **Eso va a IA o a foto real**, no se intenta aquí.
- **El motor supone** que durante el recorrido solo cambian la cámara y lo encendida que está la lámpara: calcula las sombras una vez y las reparte entre fotogramas. Mover objetos exige cambiarlo.

## 3. Escena nueva, paso a paso
Archivos: `herramientas/render/motor.js` (la luz; **no se toca**) · `taller.js` (piezas: caja, torno, tablero, textura, modelo, habitación) · una escena por archivo. La de un cliente va en `clientes/<c>/_fuentes/render/`, con `import … from '/herramientas/render/taller.js'`.

1. **Imagen antes que código:** acabado y encuadre salen del brief; con referencia, apartado 5.
2. **Objeto.** Copia `jarron.js`. Figura de revolución → `torno([[radio, altura], …])`; mueble → `tablero`/`caja`; lo orgánico → `modelo()` de Poly Haven. Medidas reales en metros y mesa en `y = 0`. Cantos siempre redondeados (`caja` ya lo hace): un canto perfecto delata el 3D.
3. **Materiales.** Color y relieve fotografiados, a tamaño real. Solo CC0: añade una línea en `materiales.txt` y se baja solo. Lo grande lleva `albedo` (el color con el que devuelve luz).
4. **Luz.** Habitación cerrada (`habitacion()`). Una luz que manda y otra floja del color contrario. `paneles` = ventanas o focos blandos (`flujo` es su fuerza; pequeño = sombra dura); `lampara` = pantalla de cono; `cielo` = un HDR que entra por la ventana. Los metales, con `metal()`, para que reflejen la habitación.
5. **Cámara.** `fov` de 16 a 20 (objetivo de retrato), `foco` en el objeto y `apertura` entre .01 y .03 (más = fondo más borroso). Vertical 4:5: sirve para media pantalla y para móvil. El objeto, centrado y a menos del 65 % del ancho, para que aguante los recortes; en la web, `object-position` decide qué se recorta (póster y lienzo, igual).
6. **Guion.** `guion(t)`, con `t` de 0 a 1, devuelve `{ pos, mira, fov, foco, apertura, encendido, exposicion }`. Una sola idea (se enciende + se acerca). La cámara no se para nunca, y la luz tarda al menos un tercio del recorrido. `tramo(t, a, b)` hace las curvas.
7. **Imagen fija:** `node herramientas/render-escena.mjs <escena.js> <salida.png> --t=0.5 --ancho=720 --alto=900 --pasadas=200` (5-15 s). Se corrige aquí y **se le enseña al usuario** antes de animar.
8. **Prueba rápida:** `… <carpeta> --prueba` (~30 s). Mira `recorrido.mp4`: ritmo, que nada importante se salga y que el brillo no dé saltos.
9. **Commit y render largo:** `… <carpeta en herramientas/salida> --secuencia=120 --web=<assets>/<nombre>`. Si se corta, la misma orden sigue donde iba. Deja `<nombre>/` y `<nombre>-movil/` listos.
10. **Portada:** copia el bloque de `plantilla/galeria/escena-realista.html` (componente `scroll-video`, con `data-mezcla`). El primer fotograma es el póster; con «Reducir movimiento» queda `fija.webp`, el fotograma más bonito. Después, `probar-movil.mjs`.

Qué devuelve la escena: `{ ...T, guion, lampara?, paneles?, cielo?, ojoMetal?, revelado? }`. `revelado`: `exposicion`, `halo`, `vineta`, `grano`, `contraste`, `saturacion`. En secuencias el grano va casi a cero: quieto en pantalla parece suciedad.

## 4. Si se ve falso

| Se ve | Suele ser |
|---|---|
| Plano, sin peso | Falta luz de rebote (habitación abierta o sin `albedo`) o sobra relleno |
| De plástico | `roughness` demasiado baja, o sin relieve |
| Metal pintado | No está en `metal()`, o el torno tiene el perfil de arriba abajo |
| Discos de luz punteados al fondo | Pocas pasadas: es normal en la prueba, no en el final |
| Un hilo de luz bajo el objeto | Está levantado de la mesa |
| Negro de golpe en una zona | Color imposible en el revelado: baja `saturacion` |

## 5. De una web de ejemplo al guion («quiero algo así, animado, en la portada»)
El camino entero está en `../01-diseno/replicar-referencia.md`, apartado 6. Traducción de lo medido:

| En la ficha o en las capturas | En el guion |
|---|---|
| Sección fija durante N pantallas | `--sv-alto` = (N + 1) × 100 |
| «escala» de 1 a z | La cámara acaba a distancia inicial ÷ z |
| «desplazamiento» en % del alto | `mira` se mueve ese % del alto que se ve (2 × distancia × tan(fov/2)) |
| «opacidad» o cambio de claro a oscuro | `encendido` y `exposicion`, en el mismo tramo |
| Curva con `scrub` | Casi lineal: con el scroll, las curvas marcadas parecen tirones |
| Vídeo o lienzo (la ficha no ve dentro) | `capturar-referencia.mjs` y, en la primera y la última captura, el ancho del mismo objeto: su cociente es z |

Se toma el **movimiento y el tipo de luz**. El objeto, las fotos, los modelos y los textos son del cliente.

## 6. Petición de IA lista para pegar
La genera el usuario con su cuenta (Veo, Kling, Runway…); el agente no gasta créditos. Primero las dos imágenes, después el vídeo con «primer y último fotograma»: así el encuadre no se inventa. Vuelta al kit: `optimizar-media.mjs … --secuencia=clip.mp4 --frames=120` (skill `landing-scroll-video`).

**Plantilla:** cambia lo que va entre corchetes. **Ejemplo relleno**, la misma escena de Lumbre:

*Primer fotograma (imagen, 4:5)*
```
Editorial product photograph, vertical 4:5. A bedside table lamp, switched OFF: tapered natural-linen shade, slim brushed-brass stem, thin round brass base. It stands on a dark walnut table next to a window at night. Left: heavy terracotta linen curtain and a green leafy plant in a clay pot. Right: two linen-bound books with round metal glasses on top. Outside the window, a distant city completely out of focus, round warm bokeh lights, deep blue sky. Lighting: only cool, dim moonlight from the window; the room is almost dark. Camera: 85 mm lens, f/1.8, eye level slightly above the table, lamp centred, shade about 40 % of the frame width, full lamp visible with room above it. Photorealistic, natural film tones, visible fabric weave and wood grain. No people, no text, no logos, no watermark.
```
*Último fotograma (imagen, a partir de la primera)*
```
Same scene, same lamp, same objects and same camera height as the reference image. The lamp is now ON: warm 2700 K light glowing evenly through the linen shade, soft warm pool on the walnut table, warm edge light on the curtain, leaves and books. The camera is closer: the shade is about 60 % of the frame width and the whole lamp is still in frame. Background city still out of focus. Photorealistic, no text, no logos, no watermark.
```
*Vídeo (primer y último fotograma, 5 s)*
```
Single continuous shot, no cuts. Slow, steady, straight dolly-in towards the lamp at constant speed. During the first second the lamp stays off; then it brightens gradually, like a dimmer, until fully lit at second 3. Nothing else moves: curtain, plant, books and city lights stay still. No camera shake, no zoom, no focus change, no flicker. Photorealistic, 24 fps, no audio, no text, no logos.
```
**Antes de darlo por bueno:** la lámpara no cambia de forma entre el primer y el último fotograma, no aparece ni desaparece nada, la cámara no da tirones y no hay marca de agua (`--recorte`).

---
name: landing-foto-a-escena
description: Convierte una o dos fotos (o el arranque de un vídeo de IA) en una escena 3D por código que avanza con el scroll - la cámara entra en la foto, cruza una ventana o una puerta y sale a otra foto (de imagen a imagen), o el vídeo cede el paso a la animación en un fotograma sin que se note el corte. Calibra la cámara, separa los objetos en capas a su profundidad, rellena lo que tapaban y reproyecta en WebGL. Úsala cuando pidan "entrar en la foto", "que la cámara vuele de esta imagen a esta otra", "el vídeo de IA se rompe a mitad: sigue tú con código", "foto a animación", "vídeo a animación", "tour into the picture" o un travelling 2.5D.
---

# De foto (o vídeo) a escena 3D con el scroll

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: `webgl-y-gpu.md` y `movil-y-scroll.md`.

Es un **efecto firma** (como mucho uno por página, decidido en `landing-direccion-arte`). La técnica es la de *tour into the picture*:
- la foto se convierte en una maqueta de planos (paredes, suelo, mesa, ventana) y de «cartas» (objetos sueltos a su profundidad);
- cada píxel que ve la cámara nueva se busca en la foto de partida (**reproyección**).

Funciona muy bien con lo rígido y en interiores o paisajes; no inventa lo que la foto nunca vio.

## 1. ¿Código o vídeo de IA? (decidirlo antes)
| Encaja con código | Mejor vídeo de IA (`landing-video`) |
|---|---|
| Travelling por una sala, cruzar una ventana o una puerta, sobrevolar una ciudad | Personas, animales, manos, telas, líquidos, humo |
| Pasar de una foto a otra tomada desde el mismo punto de vista (sala → ciudad, de día → de noche) | Cámaras que rodean un objeto (se ve lo que la foto no tiene) |
| Objetos rígidos que se mueven en el plano: tapa que se abre por la bisagra, puerta, cajón (con dos fotos, cerrado y abierto) | Movimientos largos sin una foto de destino que los cubra |
| Arreglar un vídeo de IA que se rompe a mitad (las paredes se funden, los objetos cambian) | |

**Híbrido** (lo más fiel): el vídeo de IA mientras se ve limpio y, desde su último fotograma bueno, la escena por código, que arranca idéntica.

## 2. Material
- **Foto de partida** a 2688 px de ancho o más (o el vídeo: mejor ampliado ×2–×4 con Topaz antes de empezar, porque un vídeo de 720p se nota borroso al lado de una foto nítida).
- **Foto de destino** (si se sale a otra escena), **alineada** con la vista de partida: misma línea de horizonte y mismo punto de fuga.
  - **Comprobación:** reproyecta el destino a la cámara de partida y alterna las dos imágenes (sección 5); los edificios deben coincidir al píxel.
- Sin marcas de agua (recorte de `optimizar-media`) y sin logotipos de marcas reales.

## 3. Calibrar la cámara (todo en metros y en píxeles de la foto)
- **Modelo:**
  - cámara de partida en el origen mirando a +Z, sin giro (recto, nunca de lado);
  - focal `F` en px y centro `(CX, CY)`;
  - un punto (X, Y, Z) cae en `u = CX + F·X/Z`, `v = CY − F·Y/Z`.
- **Planos:**
  - un plano conocido (la pared del fondo a `DW` m, el tablero de una mesa a `h` m bajo los ojos) da su profundidad por fila: `Z = F·h/(v − CY)`;
  - mide las esquinas a resolución completa (ampliación ×2 con rejilla cada 25 px, sección 6);
  - un error de 10 px en un borde es una mesa que «se deforma».
- **Cámara de cada fotograma de un vídeo:**
  - mide en cada uno un rectángulo rígido de la pared del fondo (la ventana: su ancho y su borde de arriba);
  - escala `k = ancho/ancho₁` → `z = DW·(1 − 1/k)`, y la altura por el desplazamiento del borde;
  - ajusta un polinomio cúbico (quita el temblor de la medida) y guarda `z[]`, `y[]` y la velocidad del último fotograma en un JSON.
- **Valida** el modelo con 2–3 objetos a otras profundidades (silla, lámpara, el fondo de la mesa): deben caer donde predice, en varios fotogramas, a ±5 px.
  - Si no, el modelo está mal: no sigas recortando máscaras.

## 4. Capas
- **Planos de la maqueta:** caja de la sala (paredes laterales, suelo, techo, pared del fondo) y planos sueltos (tablero, frente de la mesa).
  - Pruébalos en el shader con un polígono medido en la foto de partida.
- **Cartas** (objetos que sobresalen): un plano vertical a la profundidad media del objeto, recortado con su máscara.
  - Si el objeto gira o es hondo (una silla de lado), su parte que tapa el fondo manda.
- **Fondo lejano** (ciudad, paisaje):
  - suelo a la altura real (p. ej. 14 m bajo la cámara) hasta ~300 m y, más allá, un telón a 300 m;
  - nunca un único plano de suelo hasta el horizonte: los edificios se tumban.
- **Máscaras: a mano, en el fotograma o la foto de la que se muestrean.**
  - El recorte automático (umbral o movimiento entre fotogramas) deja halos del fondo pegados al objeto y huecos en las piezas finas (el pie de una lámpara).
  - Se traza sobre una ampliación ×2 con rejilla cada 25 px, con 2 px de holgura.
  - **Comprobación:** el contorno pintado encima de la foto.
- **Fondo detrás de cada objeto** (lo que aparece cuando la cámara se mueve), rellenado **por clases**, nunca con un relleno genérico:
  - cristal → la foto de destino reproyectada;
  - largueros verticales del marco → por columnas, desde lo visible encima (si no, el marco se «corta» detrás del objeto);
  - largueros horizontales, pared y mesa → por filas, solo con píxeles de su misma clase.
- Regla de *still-to-film*: si el hueco que deja un objeto no se puede rellenar de forma creíble, el objeto se queda pegado a su plano (no se separa).

## 5. Reproyección en WebGL (un solo shader de pantalla completa)
- Para cada píxel, el rayo desde la cámara actual `uC` corta la caja, la mesa y las cartas, y se queda con el más cercano.
- El punto 3D se proyecta a la cámara de la foto fuente `uH`: `deH(q) = (CX + F·(q−uH).x/(q−uH).z, CY − F·(q−uH).y/(q−uH).z)/IMG`.
- Cuando la cámara actual es `uH`, la imagen es la foto idéntica (identidad). Esto es lo que hace invisible el cambio desde un vídeo.
- El cristal muestra siempre el destino reproyectado con la geometría del fondo lejano.
- No mezcles la ciudad del vídeo con la del destino píxel a píxel: salen costuras y se nota el salto de nitidez.
- Encuadre `cover` con una sola transformación (`uMapa`) compartida por todos los lienzos; `devicePixelRatio` como máximo 1,5.

## 6. Híbrido vídeo → código
1. **Corte:** el último fotograma limpio (antes de que la IA funda paredes o cambie objetos). Sus máscaras, trazadas en ese fotograma.
2. **Cristales:** pinta el destino reproyectado en los cristales de **todos** los fotogramas del vídeo.
   - Va con la cámara de cada uno y las máscaras de los objetos llevadas a ese fotograma por su plano; holgura creciente cuanto más lejos del corte y fundido de 1 px.
   - Así la ciudad es nítida desde el principio y no hay salto al cambiar.
3. **Fase de vídeo:** fotogramas en un `<canvas>` 2D, ligados al scroll.
   - Cada paso funde dos fotogramas compensando el avance de la cámara por la pared del fondo: escala `(DW − zₙ)/(DW − z)` y desplazamiento `−F·(yₙ − y)/(DW − z)`.
   - Con la misma transformación `cover` que el shader.
4. **Fase 3D:** arranca con la posición **y la velocidad** del último fotograma (de «por fotograma» a «por avance de scroll») y acelera o frena desde ahí.
5. **Comprobación:**
   - captura justo antes y justo después del corte (`?s=` fijo) y resta las dos;
   - solo deben quedar contornos de 1 px.
6. **Juegos de fotogramas:**
   - ordenador a 1920 px;
   - móvil en vertical: el recorte central a resolución completa (en vertical se ve ~26 % del ancho);
   - se elige por el ancho visible de la foto.
7. **Si antes va otra escena por código (con la misma foto de partida):**
   - mide la alineación entre sus texturas y el fotograma 1 a **resolución completa**, por los bordes (escala x/y y desplazamiento) y no con capturas de pantalla: los textos y capas encima la desvían y se nota como un «mini movimiento» de todo;
   - la escena anterior acaba **en** el fotograma 1: úsalo como su textura final, con el color medido (curva por canal), su sol o sus luces, sin nubes ni efectos propios; el fundido entre las dos, ya con la imagen casi igual, puede ser corto;
   - el reloj, contador o texto que va por las dos sigue al mismo ritmo en el cambio (misma pendiente): si se para y luego salta, se nota.

## 7. Movimiento de cámara (límites)
- **Recto:** x = 0. Una deriva lateral se nota enseguida.
- **Recorrido:** avanzar dentro de una foto tiene un límite.
  - Pasadas ~10 m sobre una ciudad (o ~¼ de la distancia al objeto más cercano), los laterales se abren en abanico.
  - Para seguir «avanzando»: la cámara **frena hasta pararse** y el avance lo continúa un **zoom de lente** (`d.xy /= zoom`), que no deforma (`zoom = exp(0,8·t²)` en el último tramo).
- **Ritmo:**
  - curvas por tramos que empalman en posición y velocidad (sin tirones al pasar de un tramo a otro);
  - el progreso del scroll, suavizado (`S += (objetivo − S)·0,09`).
- **Final:** resplandor del sol, destello del cristal al cruzarlo y fundido a blanco/al color de la siguiente sección. Son baratos y tapan el límite de la foto.

## 8. Del objeto rígido que se mueve (dos fotos: cerrado y abierto)
- **Tapa, puerta, cajón:** su plano gira por una bisagra conocida.
  - Recorta la pieza en las dos fotos; para cada ángulo intermedio, la pieza es una homografía del rectángulo 3D girado.
  - Funde las dos texturas por el ángulo; detrás, la foto «cerrada» rellenada por clases.
- **Pantallas:** el contenido (HTML/canvas) se proyecta con la misma homografía, por CSS `matrix3d` o en el shader.

## 9. Un objeto 3D que sale de la foto y acompaña toda la web (portátil, caja, móvil…)
- **El mismo objeto en todas las escenas.** Una malla por código (WebGL1, sin librería) en un lienzo transparente aparte; cada escena pide su postura (giro, apertura, luz) y lo dibuja con `drawImage`. Cambiar de foto a modelo o de un modelo a otro se nota siempre.
- **Encajarlo en la foto:** medir sus esquinas a resolución completa y ajustar la cámara (distancia, altura, fuga, escala) hasta < 0,5 px de error. Hay un ajuste de cámara por foto; el modelo no se toca.
- **Creíble:** sombra de contacto casi negra pegada al canto + sombra larga hacia el lado contrario a la luz; los cantos que miran a la cámara, más oscuros si la luz está detrás.
- **Pantalla:** se proyectan sus 4 esquinas, se recorta con ese trapecio y se pinta dentro; el texto se aplasta con la tapa al cerrarse.
- **Planos seguidos (sin cortes):**
  - la pantalla que llena el encuadre da paso a la escena siguiente (blanco → pantalla de un portátil → la cámara se retira);
  - la escala se interpola en logaritmo y el centro con `1/escala`: así la cámara retrocede en línea recta;
  - al cerrar una fase no se mueve la cámara ni el objeto «para preparar» la siguiente: se ve como un cambio de escena;
  - fases con tiempo mínimo al bajar (`avance ≤ dt / segundos`), salvo si se llega por un enlace.
- **Objeto pegado a un bloque HTML** (tarjeta arriba, portátil justo debajo):
  - su sitio y tamaño salen de medir el bloque en cada fotograma, no de valores fijos;
  - si el objeto queda pequeño, la foto de fondo crece desde su pie hasta llenar la pantalla. Limitar la posición de la cámara lo esconde detrás de la tarjeta en móviles pequeños.
- **Antes de montar una escena con texto, foto y objeto, contarla en 3 frases para cada orientación** (qué sube primero, dónde se queda, cuándo se abre y se cierra) y que el usuario la confirme.
- **Primer pintado de una foto grande** en el lienzo: descodificar (`decode` + `createImageBitmap`) y pintarla una vez mientras la pantalla está en blanco; si no, tirón.

## 10. Pruebas
- Capturas con `?s=` fijo en 1920 × 1080 y 390 × 844 (y el iPad si el encuadre cambia).
- Revisa siempre:
  - tiras ampliadas de los bordes de cada carta;
  - la zona del corte (resta de imágenes);
  - el último tramo (edificios rectos).
- Prueba de fluidez en un móvil real: el número de fotogramas y su peso (~5 MB en ordenador y ~3 MB en móvil para 60 fotogramas) se cargan con un tope y un respaldo (la foto de partida quieta).
- Sin WebGL o con un fallo de carga: la foto fija, nunca un hueco.

## Referencias (solo ideas, no se ha copiado su texto)
- *still-to-film* (AustinZ21/cinematic-skills, MIT): no separar objetos que no se pueden rellenar; limitar el recorrido cerca de los objetos; dilatar los bordes de profundidad.
- *banana3-25d-parallax* (maobao-ai, MIT): cartas por capas y homografías.
- *media-depth* (damionrashford/media-os, MIT): mapa de profundidad (Depth Anything V2) + relleno de huecos. Solo si hace falta volar más lejos que §7; exige instalar herramientas (pedir permiso).
- DepthFlow (AGPL): solo como referencia; su código no se usa.

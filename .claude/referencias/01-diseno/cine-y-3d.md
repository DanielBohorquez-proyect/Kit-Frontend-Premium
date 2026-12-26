# Catálogo de efectos «de cine» (futurista + limpio)

Analizado el 2026-12-17 recorriendo las webs con el navegador (`capturar-referencia.mjs` y un recorrido con rueda para lienzos WebGL). Sirve para elegir el **efecto firma** en `landing-direccion-arte` y el componente que lo hace. Las capturas quedan en `herramientas/salida/referencias/` (no se suben).

## Lo que enseñan las referencias

| Web | Técnica real (vista en la red y el código) | Lenguaje visual |
|---|---|---|
| igloo.inc | Todo en un lienzo WebGL con scroll virtual (no hay `scrollY`). Three.js r165, geometrías Draco (`.drc`), texturas KTX2, entorno EXR, volúmenes 3D para humo y escarcha; texto de la interfaz dibujado en WebGL; botón de sonido. Varios MB, con pantalla de carga. | Monocromo gris-plata. Objeto que se **construye desde un alambre de puntos y líneas**, piezas que **se separan y se recomponen**, **niebla con aberración cromática** entre capítulos, objetos flotantes con **etiquetas HUD** monoespaciadas unidas por líneas, anillos partidos que se ensamblan alrededor de un núcleo con brillo (*bloom*). |
| activetheory.net | Motor propio (Hydra) sobre WebGL. Sin GPU muestra «Your browser is not supported» y una imagen fija. | Fondo azul noche, metal **iridiscente**, partículas desenfocadas (bokeh). Lección: **siempre un respaldo** que se vea bien. |
| apple.com (páginas de producto) | Scroll nativo, vídeo y **secuencias de fotogramas** ligadas al scroll; secciones fijas (*sticky*). Casi nada de 3D en tiempo real. | Producto **aislado** sobre blanco o negro puro, titulares cortos y enormes, una idea por pantalla. Anillos iridiscentes en vídeo detrás de una frase central, silueta a sangre que pasa de blanco a negro, producto que gira o se abre con el scroll, **cifras grandes** («x2», «x4») con texto pequeño, lista fija de características con el producto cambiando al lado. |
| moooi.com | Scroll nativo, vídeo, PixiJS + GSAP y transiciones con *shader* en sus campañas, secuencias de imágenes. | Editorial de lujo: serif fina y grande, **composiciones partidas** (imagen a sangre + bloque de color con titular), fotografía exuberante, objetos recortados en fila. |

## Fórmula de la mezcla «futurista + limpio»
- **Base Apple:** fondo claro u oscuro liso, un objeto protagonista aislado, titulares cortos, mucho aire, una idea por pantalla y el CTA siempre claro.
- **Firma Igloo (1-2 momentos):** escultura procedural de cristal o metal en monocromo con un acento, montaje desde alambre, etiquetas HUD, niebla o aberración entre capítulos y *bloom* contenido.
- **Tipografía moooi** para lo editorial: serif fina en los titulares grandes y sans/mono en etiquetas y datos.
- El resto de la web usa los efectos de siempre del kit (apariciones, fondos por scroll, contadores).

## Efecto → técnica → componente del kit

| Efecto | Técnica | Componente |
|---|---|---|
| Escultura flotante de cristal o metal que sigue al ratón y gira con el scroll | Geometría procedural (icosaedro o toro deformado con ruido en el *vertex shader*), `MeshPhysicalMaterial` con `transmission`/`iridescence`, entorno HDR, *bloom* | `escena-3d` (modo `escultura`) |
| Objeto que se construye desde alambre | `Points` + `LineSegments` de la misma geometría; un `uProgress` mezcla alambre → sólido | `escena-3d` (modo `montaje`) |
| Piezas que se separan y se recomponen | Instancias con desplazamiento por pieza × progreso + ruido | `escena-3d` (modo `explosion`) |
| Cambio de forma por sección | Morph entre geometrías o parámetros del ruido por capítulo (`data-forma` en cada sección) | `escena-3d` |
| Etiquetas HUD unidas al objeto | Punto 3D → pantalla (`Vector3.project`) y etiqueta DOM con línea; mono pequeña | `escena-3d` (`data-etiqueta`) |
| Niebla o aberración cromática entre capítulos | Posprocesado (*RGB shift* + niebla) con intensidad según el scroll | `escena-3d` (posprocesado) |
| Texto que se «descifra» | `ScrambleTextPlugin` de GSAP en el DOM (accesible y sin WebGL) | `motion` |
| Objeto que parece una foto, se enciende y se acerca | Render por acumulación en Chrome → fotogramas WebP | `herramientas/render-escena.mjs` + `scroll-video` |
| Producto o escena que avanza con el scroll | Fotogramas WebP sobre lienzo fijo (lo de Apple) | `scroll-video` → `pelicula` (capítulos) |
| Imágenes que reaccionan al ratón o se revelan con distorsión | Plano WebGL por imagen con un *shader* de onda o desplazamiento | `imagen-viva` |
| Cambio de blanco a negro con una silueta a sangre | Fondos por scroll (`body[data-fondo]`) + vídeo o imagen a sangre | ya en el kit |
| Cifras grandes | Contadores del kit, con su frenada final | ya en el kit |
| Sonido ambiente que cambia con el scroll | Web Audio API: bucle + filtro o paneo según el progreso; apagado por defecto | `sonido` |

## Reglas que salen del análisis
1. **Respaldo siempre.** Sin WebGL, con GPU débil o con ahorro de datos: imagen o vídeo pre-renderizado de la misma escena, nunca un mensaje de «navegador no soportado».
2. **Peso:** geometría Draco o procedural, texturas KTX2/WebP, entorno HDR pequeño (≤ 1k), carga diferida de lo que no está en la primera pantalla. El texto de la interfaz se queda en el DOM (accesible y SEO); en WebGL solo la decoración.
3. **Scroll nativo + Lenis** (no scroll virtual como Igloo): conserva la accesibilidad, las anclas, el teclado y el SEO.
4. **Una escena WebGL por página** (un solo contexto y un solo `renderer`), en pausa fuera de pantalla.
5. **Un protagonista, no un parque temático:** un objeto firma que cuenta la historia y **una** interacción principal por web («¿cuál es LA interacción?»); el resto, movimiento sobrio.
6. **Imágenes clave con IA antes de construir:** muchas webs y guías «de cine» deben su impacto a imágenes generadas con IA + tipografía limpia. Se fija el aspecto con 4-6 imágenes clave aprobadas antes de escribir código. Reparto: personas, robots y lugares, en vídeo de IA; un objeto o un bodegón realista, con render propio (0 €); lo abstracto (metal, luz, partículas, logo), en 3D en tiempo real. Tabla con coste, tiempo y peso: `03-3d/render-realista.md`.
7. Checklist técnico (movimiento por tiempo, HDR, tone mapping, póster, accesibilidad, presupuesto): `03-3d/LEEME.md`.

## Dónde buscar más referencias
- Awwwards: colecciones «Scroll» y «Three.js» (awwwards.com/websites).
- A1 Gallery, sección de animación con scroll.
- Three.js Resources: escaparate de webs 3D (threejsresources.com).
- Codrops (tympanus.net/codrops): tutoriales con el código de efectos WebGL.

Para analizar una referencia: `node herramientas/capturar-referencia.mjs <url>`. Si la web es un lienzo con scroll virtual, la herramienta solo captura la primera pantalla: recórrela con la rueda (ver `capturar-referencia.mjs --webgl`).

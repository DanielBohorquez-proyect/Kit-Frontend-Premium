# Aprendizajes · vídeo y secuencias de fotogramas

Leer antes de tocar: vídeos, fotogramas ligados al scroll, material de IA o pantallas de carga. Pasos y comandos: skills `landing-video` y `landing-scroll-video`.

## Vídeo en la página
- **Bajo consumo de iOS** (y «Reducir movimiento», o sin datos): el vídeo no arranca y sale su botón de play. Lo resuelve el núcleo de `base.html`: su foto encima hasta que `currentTime` avanza, reintentos y arranque al primer toque. Una foto detrás, o en el fondo del contenedor, no tapa el botón. Prueba: `probar-movil.mjs --solo=video`.
- `<source media>` solo se elige al cargar: al girar hay que llamar a `load()` (también lo hace el núcleo).
- Nunca borrar el `<video>` (descuadra la página): si fallan todos los formatos se oculta y queda el poster. El error puede llegar antes que el script (comprobar `networkState`).
- En móvil vertical, solo MP4 H.264 ligero. Probar en WebKit (`npx playwright install webkit`) en los puertos 4183/4185 (WebKit bloquea algunos, como el 4190).
- Si el vídeo vertical tiene techo vacío arriba: en móvil `translate:0 -X%` + `mask-image` en el `<video>` (no en el contenedor que anima GSAP).
- Grupos de personas: en móvil `--movil-horizontal` + tarjeta 4:3.

## Pantalla de carga
- Solo espera al vídeo con tope (≤ 3,5 s, suavizado por tiempo y no por fotograma) y con salida por CSS si el JS llega tarde.
- Su animación CSS empieza con el primer pintado: se espera con `getAnimations()`, no con un tiempo fijo.
- Se marca `[data-cargador]` (qa/e2e esperan a que se retire y e2e falla si pasa de 6 s).

## Secuencias de fotogramas
- Descargar todas, pero abiertas (`decode`) solo ~20 alrededor.
- Chrome y Android vuelven a descomprimir una `<img>` al pintarla en un lienzo aunque se hiciera `decode()` (35 ms por fotograma en un móvil lento): ahí, `createImageBitmap(blob)`; en Safari, `decode()`.
- Fotogramas mayores (`--ancho-frames=1920 --ancho-frames-movil=1080`) solo con clip 4K, p. ej. un vídeo IA de 720p ampliado ×3 con Topaz.

## Material de IA
- Vídeos de Veo: marca de agua abajo a la derecha → `--recorte` y revisar el poster con Read (`--bandas` falla con fondos oscuros).
- Salen blandos: fotogramas desde el 4K a 2560 px con `unsharp=5:5:0.6` y calidad 80 (×2,4 de nitidez con el mismo peso).
- Vídeo blando con fotos nítidas de origen: pasar su detalle a los fotogramas por flujo óptico (OpenCV), estricto en los de en medio. Si la escena siguiente nace de la misma foto, mejor recomponer lo que se ve plano a plano (seguir en el vídeo la escala y el centro de cada plano y repintarlo con la foto): el último fotograma es la escena siguiente y no hay salto.

## Preparación con ffmpeg
- **Cámara lenta:** preprocesar (`setpts=PTS/0.7,minterpolate=fps=30:mi_mode=mci:…`, crf 14) antes de `optimizar-media`; sin interpolar va a tirones.
- `--solo` busca por subcadena en TODA la carpeta del cliente (también `_historico/`): los archivados, con otro nombre.
- Logo PNG con fondo blanco en header fijo: versión transparente (ffmpeg `colorkey`), no `mix-blend-mode`.

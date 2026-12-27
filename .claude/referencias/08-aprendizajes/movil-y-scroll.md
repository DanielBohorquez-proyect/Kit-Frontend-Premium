# Aprendizajes · móvil, tableta, Safari y scroll

Leer antes de tocar: scroll, escenas fijas, giro de pantalla, barras del navegador, Safari/iOS, Instagram o mala cobertura.

## Scroll en táctil (iOS vibra y enseña negro)
- Nunca retener ni corregir el scroll con `scrollTo`/`overflow` mientras hay dedo o inercia: el escenario en `position:fixed` y la animación acelera hasta alcanzar al dedo.
- Alto de cálculo = `100svh` medido, no `innerHeight` ni `dvh` (saltan al esconderse la barra).
- Algo pintado por código pegado a algo que mueve el navegador «vibra» (va un fotograma tarde): que los dos los mueva el mismo.
- Zoom de un bloque con texto: tamaño final fijo y `scale`, nunca `width`/`height` en cada fotograma.
- Tirones: probar primero con menos resolución; si no cambian, no son los píxeles.
- Un aviso flotante no puede ignorar `wheel`/`touchmove` encima de él: deja la página clavada.

## Giro de pantalla y cambio de formato
- Guardar la escena solo con el ancho estable, ignorar elementos sin alto (`<script>`) y, si se solapan, la última que llegó arriba.
- Anclar al texto visible bajo la cabecera (no a `<section>`) y volver a la misma proporción.
- La orientación no se guarda en una constante al cargar: probar también el cambio de formato SIN recargar (DevTools, girar el iPad).

## Paradas de scroll y saltos por enlace (ordenador)
- Un salto por enlace se detecta por el clic en `a[href^="#"]`, no por la distancia recorrida en un fotograma (un trackpad rápido también la supera y se saltaba las paradas). Dura hasta que llega a su destino o la mano mueve el scroll, no un tiempo fijo (con fotogramas lentos, como en `e2e` sin GPU, se paraba a medias).
- El teclado (`focusin`, Fin, Inicio) las cruza como un enlace.

## Escenas fijas y solapadas
- Fondo a `100lvh` (con respaldo `svh`) y lo de abajo subido `calc(100lvh - 100dvh)`: con `dvh` queda una tira sin pintar mientras se oculta la barra del navegador.
- En el móvil el scroll nativo va por delante del JS: lo que asoma bajo una escena fija que se suelta debe ser de su mismo color (no esperar a una clase que pone el JS).
- Un fondo `sticky` con `margin-bottom:-100vh` sigue bajando y tapa lo que viene después (el pie legal): `position:relative;z-index:1` en el pie, y mirar siempre el final de la página.
- Una sección que se solapa con otra lleva `pointer-events:none` en la propia `<section>` (no solo en su interior), o tapa los toques de la de debajo.
- Una hoja que sube no se cruza con lo que tiene encima: o están quietos o suben juntos.
- Texto e imagen que forman pareja llegan a la vez; si se para a medias bajando, la página sigue sola hasta juntarlos (nunca con el dedo puesto).
- Dos escenas seguidas con muelles propios se desfasan al bajar rápido: la segunda no arranca hasta que la primera ha acabado (lee su progreso).

## Safari real ≠ Playwright
- SplitText puede partir distinto que el navegador (separaba una `<em>` en su propia línea): comparar con una copia sin partir y, si no coinciden, `revert()`.
- Vídeo de fondo en iOS: lleva su poster ENCIMA (img) hasta que avanza (`::-webkit-media-controls` ya no oculta el play).
- Cabecera fija con fondo SÓLIDO del color de la portada (Safari tiñe su barra con él); sin `@view-transition` en iOS.
- Con «Reducir movimiento», `base.html` apaga casi todo (vídeo en su poster, cintas, fondos, contadores) y quien lo tenga ve la web quieta y «rota»: decidirlo en la dirección de arte. Para que se vea igual: `data-reducido="ignorar"` en `scroll-video` y `metal-3d`.
- Diagnóstico en el dispositivo: abrir la web con `#diagnostico` al final y mandar una captura (`assets/kit/diagnostico.js`, en todas las páginas). Solo se descarga con `#diagnostico`: puesto como `<script src>` en el `<head>`, si tardaba dejaba la página en blanco.
- Nada de `non-scaling-stroke` + `pathLength` en trazos que giran.
- `crypto.randomUUID` no existe en http no local: siempre con alternativa.

## Tamaños y formatos
- **iPad Pro vertical (1024 × 1366) no es ordenador:** las reglas de «ordenador» van con `(orientation:landscape)` o `min-width:1367px`, y las de vertical hasta 1366 px.
- Medir las líneas de los títulos (móvil, iPad vertical/horizontal, 1440, 1920 y los de Safari 1180 × 740 y 390 × 664): h2 ≤ 2, h1 ≤ 3 y sin palabra o signo sueltos.
- **Verticales:** la portada entera (hasta las cifras) cabe en `100svh` con las barras del navegador (móvil 390×664, iPad con pestañas 810×970): botones en una fila y alto de vídeo calculado con el texto. En iPad vertical (una columna) los topes en `ch` de ordenador se amplían (~68ch).
- Altura de ventana real de un portátil: 1366 × 640 y 1536 × 730, no solo 1440 × 900.
- Un `position:fixed` escalado con `transform` ensancha la página en el móvil (`innerWidth` crece y no vuelve) aunque `body` tenga `overflow-x:clip`: escalar una capa interior del fijo con `overflow:clip`, y `overflow-x:clip` en la sección de lo sticky escalado.
- Rejillas con texto `nowrap`: `grid-template-columns:minmax(0,1fr)` (con la letra grande del sistema, p. ej. Instagram, la columna crece y empuja a la derecha).

## Mala cobertura (Instagram)
- Probar con el JS principal bloqueado y con 8 s de retraso: la cortina no puede dejar la portada sin título ni devolver arriba (un `setTimeout` en el `<head>` quita su clase si el JS no llegó, y la cuenta lleva tope). Lo que el CSS oculta para animarlo lleva respaldo por CSS a los 5 s, que apaga el propio JS al llegar (`con-motion`, `sv--viva`).
- Lo que necesita la 2.ª escena se pide ya, no detrás de los fotogramas de la 1.ª.
- «Negro solo al recargar» = un script mueve un nodo antes de que otro lo busque.

Detalle de medición por formato: skill `landing-auditoria-visual`.

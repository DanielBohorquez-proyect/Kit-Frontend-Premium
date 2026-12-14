---
name: landing-auditoria-visual
description: Auditoría visual EXHAUSTIVA de una web del kit - todas las páginas × 12 tamaños (móviles, Safari del iPhone, iPad vertical y horizontal, Safari del iPad con y sin pestañas, portátil y monitor) en Chromium y WebKit. Mide líneas de títulos, palabras o signos sueltos, botones partidos o desbordados, texto recortado, solapes, scroll horizontal e imágenes deformadas, y revisa capturas por sección con el subagente auditor-visual. Úsala tras cualquier bloque de cambios que toque varias cosas, antes de un PR, o cuando pidan "revisar toda la web", "buscar bugs visuales" o "que todo cuadre en todos los formatos". Para uno o dos cambios leves basta con la comprobación puntual.
---

# Auditoría visual exhaustiva

Complementa a `landing-qa` (que prueba UNA página en 5 tamaños: consola, 404, vídeo, CTA, contraste). Esta recorre **toda la web** y busca lo que «queda mal» aunque no falle nada.

## Cuándo
- **Obligatoria** después de un bloque de cambios que toque varias cosas (CSS compartido, varias secciones o páginas) y antes de abrir o actualizar un PR.
- No hace falta para uno o dos cambios leves y localizados: ahí basta medir lo tocado.

## Pasos
1. **Medición automática** (desde la raíz del kit; la carpeta puede ser `clientes/<c>` o `…\Clientes APPS\<c>\frontend`):
   ```
   node herramientas/auditoria-visual.mjs <carpeta-web> --capturas
   node herramientas/auditoria-visual.mjs <carpeta-web> --webkit --capturas    # Safari: usa el puerto 4185 (que esté libre)
   ```
   - Opciones: `--paginas=a.html,b.html` · `--tamanos=390x844,1180x820` · `--puerto=N`.
   - **Una auditoría cada vez** (no Chromium y WebKit en paralelo) y sin editar archivos mientras corre: con la máquina cargada las pruebas de giro, menú y anclas dan falsos errores. Ante un error de interacción, repetir esa página sola antes de arreglar nada.
   - Informe en `herramientas/salida/<cliente>/auditoria[-webkit]/informe.md` (agrupado por elemento) + recortes PNG de cada error.
   - Reglas: h1 ≤ 3 líneas; h2 ≤ 2 desde 768 px y ≤ 3 en móvil; h3 ≤ 3; sin palabra corta (≤ 6 letras) ni signo solos en la última línea; botones ≤ 2 líneas y sin desbordar; nada fuera de la pantalla; sin scroll horizontal; imágenes sin deformar. Avisos: texto recortado, solapes, signo suelto en párrafos.
   - **Fallos de iPad/iPhone que se ven en estático** (error): cabecera fija transparente sobre una portada de otro color (`cabecera-barra-safari`: Safari tiñe su barra con el fondo de la cabecera o de la página), vídeo de fondo que no avanza sin su poster encima (`video-boton-play`), trazo discontinuo con `non-scaling-stroke` + `pathLength` dentro de algo que gira (`trazo-salta`) y decoración con `inset` negativo encogida por `max-width` (`decoracion-descentrada`).
   - **Formatos verticales con las barras del navegador** (error `portada-no-cabe`): en móvil y en iPad vertical la portada ENTERA (título, entradilla, botones y cifras/contadores) se ve sin bajar con las barras visibles. Los tamaños 390×664 (Safari/Chrome del iPhone) y 810×970 (Safari del iPad de 10,2" con barra de pestañas) son pantallas con barras; en ordenador e iPad horizontal no suele pasar.
   - **iPad vertical sin aprovechar el ancho** (aviso `texto-encajonado`, 768–1366 en vertical): entradillas, notas y párrafos con un tope en `ch` pensado para la columna de ordenador que se quedan en la mitad izquierda sin nada a su lado.
   - **Trazos con `non-scaling-stroke` + `pathLength` + `dasharray`** (error `trazo-pathlength`, aunque no giren): el guion se mide en píxeles, así que un medidor «vacío» enseña arcos y un anillo que se dibuja con el scroll no se cierra.
   - **Además mide** (aviso): tarjetas de una misma fila con alturas muy distintas, huecos vacíos entre secciones de más de un tercio de pantalla, fotos redondas con anillos que Safari puede pintar cuadradas, y títulos cuya división en líneas por JS no coincide con la del navegador (`data-split-revertido`).
   - **Pruebas de interacción** (en los 12 tamaños: móviles, iPad vertical y horizontal, portátil y monitor; el giro, en los verticales táctiles; `--sin-interaccion` para saltarlas):
     - giro de pantalla: lo que estaba arriba debe seguir a la vista al girar y al volver;
     - cada enlace interno `#ancla`: el destino queda arriba, ni pasado ni a media pantalla;
     - menú abierto con un toque: el JS no debe mover el foco (Safari dibuja un recuadro).
     - vídeo de fondo con el primer `play()` rechazado (como iOS en ahorro de batería): la página debe reintentarlo sola (`video-sin-reintento`);
     - cabecera al empezar a bajar: texto/logo y fondo cambian a la vez (`cabecera-parpadea`: «se ve blanca y luego oscura»);
     - animaciones continuas (giros infinitos con trazo dibujado): subir y volver a bajar no las reinicia ni las redibuja desde otro punto (`animacion-se-reinicia`);
     - enlace del pie a otra página: la nueva se abre arriba (`pie-no-abre-arriba`).
   - **Calibrada contra fallos reales:** antes de fiarte de una versión nueva de la herramienta, pásala por una versión antigua con fallos conocidos (`git archive <rama-vieja> frontend | tar -x -C <tmp>`) y comprueba que los caza.
   - Excluir algo a propósito: `data-auditoria="ignorar"` (o `data-auditoria="solape-ok"` para solapes buscados).
2. **Revisión de capturas con el subagente `auditor-visual`. Cobertura completa:** se lanza un subagente por grupo de páginas (p. ej. 3-4 páginas cada uno, en paralelo) y cada uno abre TODAS sus capturas, en todos los tamaños; nada de muestras. **Además, el usuario manda fotos de su dispositivo real** cuando vea algo: la medición simulada no ve todo lo que pasa en un iPad o un iPhone. (tras reiniciar la sesión; mientras tanto, `general-purpose` con `.claude/agents/auditor-visual.md` como instrucciones). Le pasas la carpeta y el informe; hace capturas por sección con `revision-visual.mjs`/`qa.mjs --secciones` y devuelve una lista priorizada de fallos con selector y arreglo propuesto: alineaciones, alturas desiguales de tarjetas en la misma fila, espacios desproporcionados, recortes de fotos, foco o contornos que no deberían verse, saltos al girar la pantalla, anclas que no llegan bien.
3. **Arreglar TODO de una vez** (en el CSS/JS compartido, causa raíz, sin tocar textos del cliente) y **repetir 1-2 hasta 0 errores**. Los avisos se revisan uno a uno: arreglar o justificar.
4. **Pruebas de siempre:** `validar-html`, `e2e.mjs` en las páginas con formularios y `qa.mjs` en 2-3 páginas clave.
5. Anotar en `HANDOFF.md`/`ESTADO-CLIENTE.md` qué se auditó (páginas, tamaños, motores) y lo que quedó pendiente.

## Patrones que la revisión de capturas también vigila (aprendidos en proyectos reales)
- **Portada en vertical = 100svh con barras.** Alturas con `svh` (pantalla con barras), nunca `vh`/`vw` sueltos. Si el texto no cabe:
  - botones en UNA fila en móvil (texto corto, p. ej. «Diagnóstico gratuito →» a la izquierda y WhatsApp a la derecha; con `.solo-movil`/`.solo-desktop` si el de ordenador es más largo; en < 375 px pueden bajar);
  - menos aire entre bloques y, en pantallas muy bajas (iPhone SE con barras ≈ 375×548), márgenes aún menores;
  - el vídeo o la imagen ceden alto: el JS mide el alto del texto (`--bloque`, sin sus márgenes, así no hay bucle) y el CSS calcula dónde empieza (`--ini: clamp(mín, 100svh - --bloque, máx)`); el vídeo se coloca respecto a `--ini` (caras justo encima del texto) con un tope para que el logo no pase bajo la cabecera.
  - Medir en 375×548, 390×664, 430×740, 810×950 y 820×1050 además de los tamaños del dispositivo.
- **iPad vertical = una columna.** Los topes de ancho de ordenador (`.lead{max-width:42ch}`, `24ch` en cifras…) dejan media pantalla vacía. En `(orientation:portrait) and (min-width:768px) and (max-width:1366px)`:
  - entradillas y notas a ~68ch;
  - el título de la portada sin tope en `ch` y con `text-wrap:balance` (2 líneas en vez de 3);
  - los componentes (medidor + botón, resultados) a todo el ancho: botón al 100 %, anillo más grande;
  - **ojo con la especificidad:** una regla base que va DESPUÉS en el archivo (`.hero h1{max-width:15ch}`) gana a la del `@media` anterior; subir la especificidad o poner el bloque al final.
- **Portadas interiores con ilustración en móvil:** si la ilustración queda cortada abajo, se decide con el usuario (reducirla al alto que queda o dejarla bajo el pliegue), no se cambia por cuenta propia. La opción probada: botones en una fila con texto corto y la ilustración con `width:min(100%, max(140px * --ar, (100svh - --ph-texto - margen) * --ar))`, donde `--ph-texto` (fin del texto, con `offsetTop`, sin transformaciones) lo mide el JS al cargar, al redimensionar y con `document.fonts.ready` (y después `ScrollTrigger.refresh()`). Así la portada no es más alta que la pantalla y, si se fija con el scroll, se fija arriba desde el primer gesto. Si una prueba e2e exigía un tamaño mínimo de la ilustración, ajustarla.

## Límites (decirlo siempre)
- WebKit de Playwright en Windows no es un Safari real: tipografía y cortes de línea pueden variar unos píxeles. Si el usuario ve algo en su dispositivo que la medición no ve, se mide en su tamaño exacto (`--tamanos=WxH`) y se deja margen (p. ej. reducir el título hasta que quepa también 40 px más estrecho).
- Sin vídeo (se bloquea para que WebKit no se cuelgue): el vídeo se prueba con `qa.mjs` en Chromium y en un dispositivo real.
- Se mide con las animaciones paradas y sin transformaciones: los estados intermedios de una animación no se auditan.
- **Lo que solo pasa en Safari real** (autoplay bloqueado, posición al navegar con transiciones entre páginas, `:has()`, cortes de línea) no siempre se reproduce: las pruebas simulan el caso cuando se puede, pero cada fallo que el usuario vea en su dispositivo se convierte en una prueba nueva de la herramienta (con su arreglo) para que no se repita. Patrones ya conocidos y su arreglo: autoplay → reintentos + botón nativo oculto; transición entre páginas en iOS → desactivada (`@supports not (-webkit-touch-callout:none)`) y página nueva forzada arriba; cambio de color de cabecera → sin transición de fondo; trazos que giran → dibujar una sola vez.

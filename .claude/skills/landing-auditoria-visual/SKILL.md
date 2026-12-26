---
name: landing-auditoria-visual
description: Auditoría visual de una web del kit centrada en LO EDITADO - las páginas y los formatos que toca el cambio (móviles, Safari del iPhone, iPad vertical y horizontal, Safari del iPad con y sin pestañas, portátil y monitor) en Chromium y, si aplica, WebKit; la web entera solo cuando el cambio la afecta casi entera. Mide líneas y anchos de títulos y textos, palabras o signos sueltos, botones partidos o desbordados, texto recortado o encajonado, portadas que no caben con las barras del navegador, solapes, scroll horizontal e imágenes deformadas, y revisa capturas por sección. Úsala tras un cambio visual, antes de un PR, o cuando pidan "buscar bugs visuales", "que cuadre en todos los formatos" o "revisar toda la web".
---

# Auditoría visual (de lo editado)

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: `movil-y-scroll.md`.

## Norma: un fallo visual que aparece por segunda vez se arregla CON su prueba
Vale lo haya visto el usuario, su cliente o una captura. Antes de tocar el arreglo:
1. Mira en `08-aprendizajes/vigilancia.md` si ya hay una prueba. Si la hay y no lo cazó, el fallo también está en la prueba.
2. Escribe la prueba donde toque: `auditoria-visual` (se mide sin vídeo), `probar-movil` (dedo, giro, vídeo de verdad, sin JS), `e2e` (interacción) o `_fuentes/e2e-cliente.mjs` (propio de un cliente).
3. **Pásala y mira cómo falla** con la web tal como está. Si no falla, no vigila nada: no sigas con el arreglo.
4. Arregla la causa en el sitio común (componente o `base.html`), pásala otra vez y añade el fallo a `CASOS` en `probar-vigilancia.mjs` y su fila a `vigilancia.md`.
5. Si solo pasa en un aparato de verdad, no hay prueba posible: va a la lista Apple (`empaquetar.mjs`) y se dice.

Complementa a `landing-qa` (que prueba UNA página en 5 tamaños: consola, 404, vídeo, CTA, contraste). Esta busca lo que «queda mal» aunque no falle nada: títulos y textos mal partidos o encajonados, botones, recortes, solapes, portadas que no caben…

## Alcance: solo lo editado (por defecto)
**Se audita la página o páginas editadas y los formatos afectados, no la web entera.** Una pasada completa (19 páginas × 12 tamaños × 2 motores) tarda mucho: solo cuando haga falta de verdad.

1. **Páginas** (`--paginas=`):
   - las que has editado (su HTML o su parte del generador);
   - si tocas CSS o JS compartido, las páginas que usan ese componente: búscalas con `grep -l "clase-tocada" <carpeta>/*.html`, no todas.
2. **Formatos** (`--formatos=`, uno o varios):

   | Grupo | Tamaños | Cuándo |
   |---|---|---|
   | `movil` | 375×667, 390×664 (Safari con barras), 390×844, 430×932 | reglas `max-width:767px` o sin media query |
   | `movil-horizontal` | 667×375, 844×390, 932×430 | `(orientation:landscape)` con poca altura (`max-height:500px`) |
   | `ipad-vertical` | 810×970 (Safari con pestañas), 820×1180, 1024×1366 | `(orientation:portrait)` de 768 a 1366 |
   | `ipad-horizontal` | 1180×740 (Safari), 1180×820, 1366×1024 | `(orientation:landscape)` o 1024–1366 |
   | `ordenador` | 1440×900, 1920×1080 | `min-width:1367px` y estilos generales |

   - Cambio dentro de una media query → su grupo + el grupo vecino (para comprobar que no se ha colado).
   - Cambio sin media query (estilos generales del componente) → todos los grupos, pero solo en sus páginas.
3. **Motor:** Chromium siempre. **WebKit** solo si el cambio toca algo sensible a Safari (vídeo, títulos con SplitText, trazos SVG, cabecera fija, giro, `svh`) o antes del PR, y siempre en las mismas páginas y formatos.
4. **Interacción** (giro, anclas, menú, vídeo, pie): solo si tocas scroll, anclas, menú, cabecera o vídeo. Si no, `--sin-interaccion`.

**Web entera** (sin `--paginas` ni `--formatos`) solo si:
- cambian cosas compartidas por casi todas las páginas (tipografía o tokens base, contenedor, cabecera, menú, pie, motor de animaciones);
- se han editado muchas páginas distintas;
- lo pide el usuario («revisa toda la web»);
- o antes de exportar el proyecto.

Para uno o dos cambios leves basta medir lo tocado con un script puntual o `--paginas=x.html --formatos=…`.

## Pasos
1. **Medición automática** (desde la raíz del kit; la carpeta puede ser `clientes/<c>` o `…\Clientes APPS\<c>\frontend`):
   ```
   node herramientas/auditoria-visual.mjs <carpeta-web> --paginas=servicios.html --formatos=movil,ipad-vertical [--sin-interaccion]
   node herramientas/auditoria-visual.mjs <carpeta-web> --paginas=… --formatos=… --webkit    # Safari: usa el puerto 4185 (que esté libre)
   node herramientas/auditoria-visual.mjs <carpeta-web> --capturas                              # web entera, solo en los casos de arriba
   ```
   - Opciones: `--paginas=a.html,b.html` · `--formatos=movil,movil-horizontal,ipad-vertical,ipad-horizontal,ordenador` · `--tamanos=390x844,1180x820` (un tamaño exacto, p. ej. el del dispositivo del usuario) · `--capturas` · `--puerto=N`.
   - **Una auditoría cada vez** (no Chromium y WebKit en paralelo) y sin editar archivos mientras corre: con la máquina cargada las pruebas de giro, menú y anclas dan falsos errores. Ante un error de interacción, repetir esa página sola antes de arreglar nada.
   - Informe en `herramientas/salida/<cliente>/auditoria[-webkit]/informe.md` (agrupado por elemento) + recortes PNG de cada error.
   - Reglas: h1 ≤ 3 líneas; h2 ≤ 2 desde 768 px y ≤ 3 en móvil; h3 ≤ 3; sin palabra corta (≤ 6 letras) ni signo solos en la última línea; botones ≤ 2 líneas y sin desbordar; nada fuera de la pantalla; sin scroll horizontal; imágenes sin deformar. Avisos: texto recortado, solapes, signo suelto en párrafos.
   - **Fallos de iPad/iPhone que se ven en estático** (error): cabecera fija transparente sobre una portada de otro color (`cabecera-barra-safari`: Safari tiñe su barra con el fondo de la cabecera o de la página), vídeo de fondo que no avanza sin su poster encima, o con el poster detrás (`video-boton-play`), trazo discontinuo con `non-scaling-stroke` + `pathLength` dentro de algo que gira (`trazo-salta`) y decoración con `inset` negativo encogida por `max-width` (`decoracion-descentrada`).
   - **Formatos verticales con las barras del navegador** (error `portada-no-cabe`): en móvil y en iPad vertical la portada ENTERA (título, entradilla, botones y cifras/contadores) se ve sin bajar con las barras visibles. Los tamaños 390×664 (Safari/Chrome del iPhone) y 810×970 (Safari del iPad de 10,2" con barra de pestañas) son pantallas con barras; en ordenador e iPad horizontal no suele pasar.
   - **iPad vertical sin aprovechar el ancho** (aviso `texto-encajonado`, 768–1366 en vertical): entradillas, notas y párrafos con un tope en `ch` pensado para la columna de ordenador que se quedan en la mitad izquierda sin nada a su lado.
   - **Trazos con `non-scaling-stroke` + `pathLength` + `dasharray`** (error `trazo-pathlength`, aunque no giren): el guion se mide en píxeles, así que un medidor «vacío» enseña arcos y un anillo que se dibuja con el scroll no se cierra.
   - **Además mide** (aviso): tarjetas de una misma fila con alturas muy distintas, huecos vacíos entre secciones de más de un tercio de pantalla, fotos redondas con anillos que Safari puede pintar cuadradas, y títulos cuya división en líneas por JS no coincide con la del navegador (`data-split-revertido`).
   - **Pruebas de interacción** (en los tamaños auditados; el giro, en los verticales táctiles; `--sin-interaccion` para saltarlas):
     - giro de pantalla: lo que estaba arriba debe seguir a la vista al girar y al volver;
     - cada enlace interno `#ancla`: el destino queda arriba, ni pasado ni a media pantalla;
     - menú abierto con un toque: el JS no debe mover el foco (Safari dibuja un recuadro).
     - vídeo de fondo con el primer `play()` rechazado (como iOS en ahorro de batería): la página debe reintentarlo sola (`video-sin-reintento`);
     - cabecera al empezar a bajar: texto/logo y fondo cambian a la vez (`cabecera-parpadea`: «se ve blanca y luego oscura»);
     - animaciones continuas (giros infinitos con trazo dibujado): subir y volver a bajar no las reinicia ni las redibuja desde otro punto (`animacion-se-reinicia`);
     - enlace del pie a otra página: la nueva se abre arriba (`pie-no-abre-arriba`);
     - botones y enlaces tapados por otra capa: se ven, pero no se pueden pulsar (`boton-tapado`).
   - **Calibrada contra fallos reales:** tras tocar la herramienta, `node herramientas/probar-vigilancia.mjs` (~1 min; pone cada fallo a propósito). Para uno que no esté ahí, pásala por una versión antigua con fallos conocidos (`git archive <rama-vieja> frontend | tar -x -C <tmp>`) y comprueba que los caza.
   - Excluir algo a propósito: `data-auditoria="ignorar"` (o `data-auditoria="solape-ok"` para solapes buscados).
2. **Revisión de capturas de lo auditado:** capturas por sección (`--capturas`, `qa.mjs --secciones` o un script) de las páginas y formatos editados, y se miran TODAS (nada de muestras). Con una o dos páginas, se revisan directamente; con muchas (web entera), con el subagente `auditor-visual`, uno por grupo de 3-4 páginas en paralelo. **Además, el usuario manda fotos de su dispositivo real** cuando vea algo: la medición simulada no ve todo lo que pasa en un iPad o un iPhone. (tras reiniciar la sesión; mientras tanto, `general-purpose` con `.claude/agents/auditor-visual.md` como instrucciones). Le pasas la carpeta y el informe; hace capturas por sección con `revision-visual.mjs`/`qa.mjs --secciones` y devuelve una lista priorizada de fallos con selector y arreglo propuesto: alineaciones, alturas desiguales de tarjetas en la misma fila, espacios desproporcionados, recortes de fotos, foco o contornos que no deberían verse, saltos al girar la pantalla, anclas que no llegan bien.
3. **Arreglar TODO de una vez** (en el CSS/JS compartido, causa raíz, sin tocar textos del cliente) y **repetir 1-2 solo en las páginas y formatos que fallaron, hasta 0 errores**. Los avisos se revisan uno a uno: arreglar o justificar.
4. **Pruebas de siempre, en las páginas editadas:** `validar-html`, `e2e.mjs` (si tienen formularios, menú o enlaces tocados) y `qa.mjs` si cambió algo de vídeo, CTA o contraste.
5. Anotar en `HANDOFF.md`/`ESTADO-CLIENTE.md` qué se auditó (páginas, tamaños, motores) y lo que quedó pendiente.

## Patrones que la revisión de capturas también vigila (aprendidos en proyectos reales)
- **Portada en vertical = 100svh con barras.** Alturas con `svh` (pantalla con barras), nunca `vh`/`vw` sueltos. Si el texto no cabe:
  - botones en UNA fila en móvil (texto corto, p. ej. «Diagnóstico gratuito →» a la izquierda y WhatsApp a la derecha; con `.solo-movil`/`.solo-desktop` si el de ordenador es más largo; en < 375 px pueden bajar);
  - menos aire entre bloques y, en pantallas muy bajas (iPhone SE con barras ≈ 375×548), márgenes aún menores;
  - el vídeo o la imagen ceden alto: el JS mide el alto del texto (`--bloque`, sin sus márgenes, así no hay bucle) y el CSS calcula dónde empieza (`--ini: clamp(mín, 100svh - --bloque, máx)`); el vídeo se coloca respecto a `--ini` (caras justo encima del texto) con un tope para que el logo no pase bajo la cabecera.
  - Medir en 375×548, 390×664, 430×740, 810×950 y 820×1050 además de los tamaños del dispositivo.
- **Tarjeta + imagen u objeto en la misma pantalla:** mirar también 360×640 y 375×553 (en 390×664 cabía y en esos el objeto desaparecía detrás). La letra de la tarjeta, con una sola unidad que dependa del ancho Y del alto (`--u:min(1.1rem,4.15vw,2.56svh)`): mismas líneas en todos los móviles. En ordenador, 1366×640 y 1536×730.
- **iPad vertical = una columna.** Los topes de ancho de ordenador (`.lead{max-width:42ch}`, `24ch` en cifras…) dejan media pantalla vacía. En `(orientation:portrait) and (min-width:768px) and (max-width:1366px)`:
  - entradillas y notas a ~68ch;
  - el título de la portada sin tope en `ch` y con `text-wrap:balance` (2 líneas en vez de 3);
  - los componentes (medidor + botón, resultados) a todo el ancho: botón al 100 %, anillo más grande;
  - **ojo con la especificidad:** una regla base que va DESPUÉS en el archivo (`.hero h1{max-width:15ch}`) gana a la del `@media` anterior; subir la especificidad o poner el bloque al final.
- **Portadas interiores con ilustración en móvil:** si la ilustración queda cortada abajo, se decide con el usuario (reducirla al alto que queda o dejarla bajo el pliegue), no se cambia por cuenta propia. La opción probada: botones en una fila con texto corto y la ilustración con `width:min(100%, max(140px * --ar, (100svh - --ph-texto - margen) * --ar))`, donde `--ph-texto` (fin del texto, con `offsetTop`, sin transformaciones) lo mide el JS al cargar, al redimensionar y con `document.fonts.ready` (y después `ScrollTrigger.refresh()`). Así la portada no es más alta que la pantalla y, si se fija con el scroll, se fija arriba desde el primer gesto. Si una prueba e2e exigía un tamaño mínimo de la ilustración, ajustarla.

## Límites (decirlo siempre)
- WebKit de Playwright en Windows no es un Safari real: tipografía y cortes de línea pueden variar unos píxeles. Si el usuario ve algo en su dispositivo que la medición no ve, se mide en su tamaño exacto (`--tamanos=WxH`) y se deja margen (p. ej. reducir el título hasta que quepa también 40 px más estrecho).
- Sin vídeo (se bloquea para que WebKit no se cuelgue). El vídeo parado, el primer toque, el giro y la portada sin JS: `node herramientas/probar-movil.mjs <pagina>.html --solo=video [--webkit]` (~15 s), y un dispositivo real con `lista-apple.txt`.
- Se mide con las animaciones paradas y sin transformaciones: los estados intermedios de una animación no se auditan.
- **Lo que solo pasa en Safari real** (autoplay bloqueado, posición al navegar con transiciones entre páginas, `:has()`, cortes de línea) no siempre se reproduce: las pruebas simulan el caso cuando se puede, y lo que se repite se convierte en prueba (norma del principio). Patrones ya conocidos y su arreglo: autoplay → foto encima hasta que avanza + reintentos + primer toque; transición entre páginas en iOS → desactivada (`@supports not (-webkit-touch-callout:none)`) y página nueva forzada arriba; cambio de color de cabecera → sin transición de fondo; trazos que giran → dibujar una sola vez.

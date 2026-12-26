# «Quiero algo así»: medir, replicar y comparar

Leer cuando el usuario enseñe una web de ejemplo. Aquí está todo el método; `landing-brief`, `landing-direccion-arte` y `landing-qa` solo lo enlazan.

## 1. Medir
```
node herramientas/medir-referencia.mjs <url> --nombre=<ref> --salida=clientes/<c>/_fuentes/referencias/<ref> --encaja="…" --etiquetas=a,b
```
- Tarda unos 30 s. Deja `ficha.md` (para leer y enseñar), `ficha.json` (para comparar) y una captura por sección, en ordenador y móvil. Otros formatos: `--formatos=ipad-vertical,movil-horizontal…`.
- Lee `ficha.md` entera y mira 3 o 4 capturas. Para ver cómo se mueve, además, `capturar-referencia.mjs` (graba el recorrido).
- Solo URL públicas. La ficha nunca se guarda en la parte pública del kit (la herramienta se niega).

**Lo que no mide:** el interior de un lienzo 3D o un vídeo, las webs con scroll virtual, los contadores de cifras y lo que pasa al tocar o pasar el ratón (solo la duración del botón). Se dice al usuario y se imita a ojo con las capturas. «Curva propia» = no se parece a ninguna de GSAP: se elige a ojo.

## 2. Elegir el parecido (lo decide el usuario, con AskUserQuestion)

| Parecido | Qué se toma de la referencia | Qué se pone del cliente | Cómo se compara |
|---|---|---|---|
| **Inspiración** | El aire: sensación, tono, una o dos ideas | Todo lo demás | No se compara |
| **Estilo fiel** | Ritmo, proporciones, tamaños, espacios y movimiento | Secciones propias, marca y contenido | `--parecido=fiel` (la web entera) |
| **Réplica adaptada** | La misma estructura, sección a sección, y los mismos efectos | Marca (letra, color, logo), textos y fotos | `--parecido=replica` (sección a sección) |

Se anota en `brief.md` → «Referencia y parecido»: URL, ruta de la ficha, parecido elegido, qué le gusta en concreto y qué NO quiere.

**Nunca se copia, en ningún nivel:** código, textos, fotos, vídeos, iconos propios, logo ni fuentes de pago. Para la fuente, la libre que más se parezca (ancho, contraste y remates); si la referencia usa una prohibida del kit (Inter, Poppins o Montserrat) en los titulares, también se cambia. Si el resultado se puede confundir con la marca de la referencia, falta marca del cliente.

**Si choca con el kit, manda el kit:** contraste AA, táctil de 44 px, texto mínimo, RGPD y los 5 formatos se cumplen aunque la referencia no lo haga. Se le explica al usuario como diferencia a propósito.

## 3. Construir con la ficha
- Tamaños, interlineado, aire, márgenes, columnas y esquinas: los números de la ficha, en `clamp()` entre móvil y ordenador.
- Movimiento: duración, curva, recorrido y ritmo entre elementos van a los tokens de `motion.css` (`--m-dur-m`, `--m-ease-gsap`, `--m-dist`, `--m-stagger`).
- Portada, 3D o efecto firma: primero la muestra fija (apartado 5).

## 4. Comparar (máximo 3 vueltas)
```
node herramientas/comparar-referencia.mjs <ruta>/ficha.json clientes/<c>/<pagina>.html --parecido=replica [--pares=6:1,7:2]
```
- `--pares=referencia:tuya` si las secciones no van en el mismo orden o solo se replica alguna.
- Mira `par-<formato>-NN.png` **y** la lista: la lista no ve si una foto está mal elegida o encuadrada, y la imagen no enseña los tiempos.
- **Foto o dibujo:** si las dos secciones tienen imagen, hay que mirarlas y contestar con `--acabado=foto:dibujo` (referencia:tuya; valores `foto`, `3d`, `dibujo`; por sección, `--acabado=6=foto:foto,7=foto:dibujo`). Un render que parece foto es `foto`. Sin contestar, la comparación queda a medias. No se mide sola: una foto comprimida sale tan «plana» como un dibujo.
- Letra y color de marca salen aparte y no cuentan. Lo demás se corrige, o se justifica si es a propósito.
- La herramienta cuenta las vueltas y se niega a la cuarta: se enseña `comparacion.html` al usuario y él decide. `--desde-cero` solo con su sí.

## 5. Muestra fija antes de animar (con o sin referencia)
Obligatoria en portadas, escenas 3D y efecto firma: lo quieto se corrige en minutos y lo animado, en rondas.
1. Escribe 2 o 3 versiones en `clientes/<c>/_muestras/N-nombre.html`: composiciones **distintas** (no la misma con otro color), quietas, con el **mismo titular real** y las fotos reales. `<title>` = nombre de la versión; el botón, con `data-qa="cta"`.
   - Escena de una plantilla con scroll: `<meta name="muestra-scroll" content="0.4">` la fotografía a ese punto del recorrido.
2. `node herramientas/muestras-fijas.mjs clientes/<c>`: las fotografía en ordenador y móvil y avisa si algo se mueve, falta texto real, no carga una foto o no se ve el botón.
3. Mira `hoja.png`, corrige y enséñasela al usuario (`_muestras/index.html`). **Espera a que elija.**
4. Apunta la elegida en `brief.md` → «Muestra elegida» y anima solo esa. Si pide cambios de composición, se hacen en la muestra, no en la animada.

## 6. «Quiero algo así, animado, en la portada»
Cinco pasos, en este orden; en el 2 y el 3 se para y decide el usuario:
1. **Ficha** (apartado 1) y, si la portada es un vídeo o un lienzo, `capturar-referencia.mjs <url>`: se apunta qué se mueve, cuánto y durante cuántas pantallas.
2. **Acabado:** se propone el de la referencia, enseñando los tres (`/galeria/#acabado`), y se elige la vía con la tabla de `03-3d/render-realista.md`. Se avisa si algo queda fuera de su alcance (personas, cristal, habitaciones enteras → IA).
3. **Imagen fija** (apartado 5) con el objeto del cliente y ese acabado, en ordenador y móvil. **Espera a que elija.**
4. **Guion de cámara y luz**, con lo medido en el paso 1 (tabla del apartado 5 de `render-realista.md`). Prueba rápida, corregir, commit.
5. **Render** largo (o la petición de IA, apartado 6 de esa guía) → `scroll-video` en la portada → comparar (apartado 4) con `--acabado`.

De la referencia salen el ritmo, el encuadre y el tipo de luz. El objeto, los modelos, las fotos y los textos, nunca.

## Formato de la ficha (`ficha.json`)
Cabecera igual para todos los tipos; el resto, en un bloque con el nombre del tipo.

| Campo | Qué es |
|---|---|
| `ficha` | versión del formato (1) |
| `tipo` | `web` (en el futuro, `video`) |
| `nombre`, `origen`, `fecha` | cómo se llama, de dónde sale y cuándo se midió |
| `encaja` | para qué negocio o momento sirve, en una frase |
| `etiquetas` | palabras para buscarla (`oscuro`, `editorial`, `3d`…) |
| `web` | por formato (`ordenador`, `movil`…): pantalla, librerías, avisos y `secciones` con sus medidas y su `movimiento` |

Una ficha de vídeo llevaría la misma cabecera y un bloque `video` en vez de `web` (sin definir todavía).

Tras tocar estas herramientas: `node herramientas/probar-referencia.mjs`.

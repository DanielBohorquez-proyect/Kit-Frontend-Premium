---
name: landing-scroll-video
description: Vídeo o secuencia que avanza y retrocede con el scroll (estilo Apple) en una landing del kit - prepara el clip, genera los fotogramas WebP de escritorio y móvil con optimizar-media y monta el componente probado assets/kit/scroll-video con textos por tramos. Úsala cuando pidan "que el vídeo se mueva al hacer scroll", "scroll-scrub", "secuencia de frames", "producto que gira con el scroll" o un efecto firma cinematográfico ligado al scroll.
---

# Vídeo que avanza con el scroll

Es un **efecto firma**: como mucho uno por página, y solo si la dirección de arte (`landing-direccion-arte`) lo ha elegido. Para la teoría general (escenarios, renderizadores, pruebas), consulta `scroll-scrubbed-visual-sequence`; aquí manda esta skill.

## 1. ¿Encaja? (antes de producir nada)
- **Sí:** un único plano continuo con movimiento lineal (producto que gira o se despiece, travelling por un espacio, un proceso que se transforma, un logo que se construye).
- **No:** vídeos con cortes, personas hablando o clips de más de 8 s. Para eso, un vídeo en bucle normal (skill `landing-video`).
- **Material:**
  - Del cliente, o generado:
    - con IA (Veo, Kling…) con el prompt de `landing-video` §1 («single continuous shot, no cuts, linear camera move, 3–6 s»);
    - o como película hecha con código con **Lemo-Opuscar** (solo si el brief pide vídeo y no hay material).
  - Nunca material de stock evidente.
- **Duración ideal:** de 3 a 6 s. A partir de 8 s pesa demasiado.

## 2. Fotogramas
```
node herramientas/optimizar-media.mjs clientes/<c> --solo=clip.mp4 --secuencia=clip.mp4 --frames=120 [--frames-movil=60] [--recorte=W:H:X:Y] [--movil-horizontal]
```
- **Salida en `assets/optimizado/`:**
  - `clip-frames/f_0001.webp…`: escritorio, 1440 px (720 si el clip es vertical);
  - `clip-frames-movil/`: la mitad de fotogramas, con recorte vertical 3:4 salvo `--movil-horizontal`;
  - los totales quedan en `medios.json` → `secuencia`.
- **Presupuesto de peso** (la herramienta avisa si se pasa):

  | Versión | Máximo | Fotogramas orientativos |
  |---|---|---|
  | Escritorio | 8 MB | 90–150 |
  | Móvil | 3,5 MB | 45–75 |

- Mira con Read el primer y el último fotograma (`f_0001.webp`): encuadre, marca de agua de Veo (se quita con `--recorte`) y que el sujeto quede centrado en el recorte móvil.

## 3. Montaje (componente probado del kit)
CSS `assets/kit/scroll-video.css` y JS `assets/kit/scroll-video.js`. Van después de GSAP + ScrollTrigger; `nuevo-cliente.mjs` ya los copia.
```html
<section class="sv" id="recorrido" data-scroll-video
  data-frames="assets/optimizado/clip-frames/f_{n}.webp" data-total="120"
  data-frames-movil="assets/optimizado/clip-frames-movil/f_{n}.webp" data-total-movil="60"
  style="--sv-alto:300;--sv-fondo:#0b0b0b">
  <div class="sv__escena">
    <img class="sv__poster" src="assets/optimizado/clip-frames/f_0001.webp" alt="[descripción real]" width="1440" height="810">
    <canvas class="sv__lienzo" aria-hidden="true"></canvas>
    <div class="sv__pasos">
      <div class="sv__paso" data-desde="0" data-hasta=".35"><h2>…</h2><p>…</p></div>
      <div class="sv__paso" data-desde=".35" data-hasta=".7">…</div>
      <div class="sv__paso" data-desde=".7" data-hasta="1">…</div>
    </div>
  </div>
</section>
```
- **`data-total` y `data-total-movil`:** los números REALES de `medios.json`.
- **`--sv-alto`:** cuánto scroll dura el efecto, en svh. Va de 200 a 400; a más alto, más lento.
- **`data-ajuste="contain"`:** para productos sobre fondo liso (`--sv-fondo` del mismo color que el fondo del clip).
- **Pasos:** de 2 a 4 frases cortas. Van sobre un velo degradado inferior, y el contraste lo mide `qa.mjs`.
- **Comportamiento incluido:**
  - escena *sticky* (nada de pin de GSAP, que choca con Lenis);
  - carga progresiva que empieza a una pantalla de distancia (no compite con el hero);
  - fotograma más cercano mientras carga y nitidez retina;
  - en movimiento reducido o sin JS, imagen fija con los textos apilados.
- No pongas el efecto en el primer pantallazo si el hero ya tiene vídeo: va mejor como segunda o tercera sección.

## 4. Verificación
1. `node herramientas/probar-componentes.mjs` si has tocado `assets/kit/` (prueba Chromium y WebKit, móvil, escritorio y movimiento reducido).
2. Pruebas de la página: `validar-html`, `qa.mjs --secciones` y `e2e.mjs`.
3. Revisa a ojo con `servir.mjs` + WebKit (iPhone): arrastra arriba y abajo rápido. No debe haber huecos negros ni saltos.
4. **Rendimiento:** con el MCP `chrome-devtools`, haz una traza mientras haces scroll por la sección (ver `landing-qa` §1b). Sin tareas largas de más de 50 ms durante el scrub.
5. `director-arte` con las capturas de inicio, mitad y final del recorrido.
6. **HANDOFF:** el peso total de la secuencia, por si el backend usa caché o CDN.

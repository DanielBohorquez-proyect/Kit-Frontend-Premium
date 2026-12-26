# Guías de Three.js (consulta)

Origen: [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) (MIT, © 2026 CloudAI-X), commit `0e18186`, copiadas el 2026-12-17. Escritas para three.js r186 y React Three Fiber 9. Licencia en `.claude/skills/LICENCIAS-TERCEROS.md`.

**No se cargan solas:** se leen al construir con `escena-3d`, `metal-3d` o `imagen-viva`, una por tema (fundamentos, materiales, luces, shaders, posprocesado, carga de modelos, rendimiento…). `threejs-react-three-fiber.md` es para proyectos de app con React; en las webs del kit, Three.js va en vanilla.

**¿Tiene que parecer una foto?** No es de aquí: `render-realista.md` (elegir la vía, escena nueva paso a paso, petición de IA).

Lo que manda sobre estas guías:
- Three.js **autoalojado** con la versión fijada del kit (`assets/vendor/three/<versión>/`), sin import maps a CDN en producción.
- Componentes del kit (`assets/kit/escena-3d`, `metal-3d`, `imagen-viva`) y el checklist de abajo.

## Básicos de una web 3D premium (checklist antes de entregar)
- **Movimiento por tiempo, no por fotograma:** `x += (obj - x) * 0.075` en cada fotograma va el doble de rápido en pantallas de 120 Hz (iPhone, iPad Pro, portátiles gaming). Suavizar con `THREE.MathUtils.damp(x, obj, lambda, dt)` (dt en segundos, topado a 0,1).
- **Luz de estudio real:** un entorno HDR de Poly Haven (CC0, 1k) pasado por PMREM da reflejos de catálogo en el metal; las luces sueltas, solo de apoyo. Con colores de marca, `AgXToneMapping` o `NeutralToneMapping` (ACES desatura y vira los rojos y granates).
- **Pausa:** fuera de pantalla (`IntersectionObserver`) y con la pestaña oculta (`visibilitychange`), `renderer.setAnimationLoop(null)`.
- **Primera pantalla sin esperar al 3D (LCP):** póster (captura de la propia escena) en `<img fetchpriority="high">`; el 3D se carga después y se funde encima cuando ha compilado.
- **Accesibilidad:** lienzo con `role="img"` + `aria-label` que describa la escena (o `aria-hidden="true"` si es decoración); todo el texto en el DOM; con `prefers-reduced-motion`, la escena quieta.
- **Presupuesto:** < 100 *draw calls* (`renderer.info.render.calls`), < 300 000 triángulos visibles, texturas ≤ 2048 px (1024 en móvil), DPR máx. 2 (1,5 en móvil), un solo `renderer`.
- **Modelos:** GLB comprimido (Draco/Meshopt); objetos sencillos generables con IA (Meshy, Tripo) y revisados a mano. Personajes o robots realistas en tiempo real, no: van en vídeo.
- **Tirones medidos en una GPU integrada real (2026-12-18), que no se ven en SwiftShader:**
  - `compileAsync` compila para pintar en pantalla: con `EffectComposer` (bloom) los materiales se pintan en otra variante. Antes de `compileAsync`, `renderer.setRenderTarget(composer.readBuffer)` (y después `null`); nunca un `composer.render()` de calentamiento síncrono, que congela ~1 s.
  - También se compila lo oculto: se hace visible solo para compilarlo.
  - Una luz no se oculta con `visible`, porque eso recompila todos los materiales: se apaga con `intensity = 0`.
  - Una capa DOM de pantalla completa encima del lienzo (un destello) nunca va a opacidad 0, sino a `.002` + `will-change`: si no, Chrome la rasteriza al aparecer.
  - La resolución adaptable solo baja y nunca sube, porque subir y bajar da tirones; y no se mide durante la pantalla de carga.
  - Mide con `chromium.launch({ channel: 'chrome', headless: false })`, que usa la GPU real; `renderer.info.programs.length` delata compilaciones a destiempo.
  - Si `WEBGL_debug_renderer_info` dice «Basic Render Driver» o «SwiftShader», no hay GPU y todo va a ~4 fps.
  - **Vídeo de carga en Chrome/Windows (Graphite):** la 1.ª vez que se pinta cada tipo de contenido (textos, degradados, `backdrop-filter`), el proceso gráfico se bloquea ~1 s y el vídeo se congela; el visor de VS Code (motor antiguo) no lo muestra.
    - Lo de detrás de la intro, oculto (`visibility:hidden`) hasta un momento quieto del vídeo.
    - Nada con `backdrop-filter` encima del vídeo.
    - El vídeo sin `opacity`, `transform`, `mask` ni `filter`: el oscurecido, el reencuadre y el desenfoque se hornean con ffmpeg.
    - Nunca a `playbackRate` 2: se exporta ya acelerado.
    - El primer contexto WebGL cuesta ~0,7 s: se crea en ese momento quieto.
    - Medición: muestrear `getVideoPlaybackQuality().droppedVideoFrames` y sacar una traza con `browser.startTracing` (mirar `CrGpuMain`).
- **Un recorte redondeado (`overflow:clip` + `border-radius`) con contenido animado** da un tirón único de ~80 ms al aparecer (compila en la GPU). Un clon casi invisible pintado antes no lo quita: no perder tiempo en él.
- **Tableta ≠ móvil grande:** el iPad pinta muchos más píxeles que un móvil y Safari tiene menos memoria. Una web con varios lienzos a pantalla completa que va bien en Android puede ir mal en el iPad, sobre todo bajando rápido. Se piensa desde el principio: tope de píxeles por lienzo (no solo de DPR), un lienzo grande activo a la vez, fotogramas y texturas liberados al salir de su escena, y una prueba en un iPad real en cuanto exista la primera escena, no al final.
- Los comandos `npx @gltf-transform/cli …` y `npx gltfjsx` descargan paquetes: solo con el OK del usuario y con la versión fijada (`npx @gltf-transform/cli@<versión>`).

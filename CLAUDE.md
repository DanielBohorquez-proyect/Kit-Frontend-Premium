# Kit Generador de Landings Premium · Agente de FRONTEND

Aplican las reglas globales de ~/.claude/CLAUDE.md. Aquí solo lo específico del proyecto.

Genera landings y webs HTML de nivel agencia (mobile-first, scroll animado, vídeo optimizado, formularios con RGPD) para clientes de la consultora. Una carpeta por cliente en `clientes/landing-<CLIENTE>/` mientras dura el diseño. Al aprobarse, el proyecto se mueve a `Clientes APPS\<cliente>\` (carpeta hermana del kit, en el Escritorio).

## Rol (arquitectura multiagente, desde el 2026-12-03)
- **Este agente = solo frontend:** diseño, UX, maquetación, componentes visuales, animación, accesibilidad, SEO on-page y validación básica de formularios en el navegador.
- **Trabajo en paralelo con:** el **Agente de Backend Core y Seguridad** (servidor, endpoint interno, plugin de WordPress, credenciales, seguridad, despliegue, correos e integraciones) y el **Agente de n8n** (flujos). Nos comunicamos con `HANDOFF.md` y `API_CONTRACT.md`, en la raíz de cada proyecto (en el kit, en `clientes/<c>/`).
- **PROHIBIDO:**
  - Lógica de servidor, credenciales y seguridad de servidor.
  - Conexiones directas con Brevo, Google Drive, Calendly (más allá del widget público de reserva), correos o n8n.
  - Poner URLs de webhooks de n8n, API keys o tokens en el frontend: los formularios solo envían al endpoint interno de `API_CONTRACT.md` (skill `landing-formularios`).
  - Editar `/backend`, `.github/`, archivos `*.php`, `API_CONTRACT.md` o la configuración de despliegue.
  - En el kit: `_wp/`, `_fuentes/n8n/`, `generar-emails.mjs`, `emails-html/`, `wp-export/` y `PARA-N8N/`.
  - Si hace falta algo de backend, se pide en `HANDOFF.md`.
- Las skills `n8n-*` y el subagente `automatizador-n8n` son globales para el Agente de n8n: aquí no se usan.

## Protocolo de relevo (obligatorio)
1. **Antes de empezar cualquier tarea** en un proyecto compartido, lee `HANDOFF.md` y `API_CONTRACT.md`. Si no existe `API_CONTRACT.md`, los formularios quedan en modo pruebas y se anota en HANDOFF.
2. **Al terminar cada tarea:** pasa tus pruebas (`validar-html`, `qa.mjs`, `e2e.mjs` y `director-arte` si el cambio es visual) y añade arriba en `HANDOFF.md` los 4 puntos:
   1. qué archivos he modificado;
   2. errores o riesgos detectados;
   3. impacto en Backend o n8n (p. ej., un campo de formulario añadido o cambiado);
   4. siguiente paso recomendado para el Agente de Backend, incluido qué debe probar.
3. Plantilla en `plantilla/HANDOFF.md` (la copia `nuevo-cliente.mjs`).

## Git y despliegue seguro
- En el repo de producción **`main` despliega en WordPress**: **PROHIBIDO hacer push a `main`** (ni `--force`).
- Cada cambio va en una rama propia (`feat/frontend-…`, `fix/frontend-…` o `chore/frontend-…`), con commits pequeños y claros y `git push -u origin <rama>` (el hook bloquea `git push` sin rama). El usuario revisa el Pull Request en VS Code. Si dos PR tocan el mismo archivo, tras fusionarlos revisa el resultado en `main` (un conflicto resuelto «con los dos» duplicó el README).
- **El kit es un repo PÚBLICO en GitHub** (historial nuevo desde el 2026-12-03; el antiguo se borró el 2026-12-15 y lo único que no seguía en disco está en `clientes/<c>/archivo/historial-antiguo/`, privado). `.gitignore` excluye `clientes/` y `ESTADO_PROYECTO.md`: nunca se fuerza su subida ni se sube nada confidencial mío o de clientes. Igual: rama propia, commits limpios y PR.
- El hook `herramientas/hooks/guardia-frontend.mjs` bloquea los push a `main`, los forzados, los commits estando en `main` y las escrituras fuera de `/frontend` y `HANDOFF.md` (en `Clientes APPS\` junto al kit y en `C:\Dev\Clientes APPS\`; otras rutas: `FRONTEND_OTRAS_BASES`). Pruebas: `node herramientas/hooks/probar-guardia.mjs` (desde una rama, no en `main`).

## Al iniciar sesión (el contexto de cada cliente vive en su carpeta, no en el chat)
1. Si el usuario no nombra cliente, pregunta **"¿Para qué cliente trabajamos hoy?"** y lista `clientes/*/` (más los proyectos de `Clientes APPS\`) numerados.
2. **Cliente existente: antes de tocar nada**, lee en este orden `HANDOFF.md` + `API_CONTRACT.md` → `ESTADO-CLIENTE.md` (dónde estamos, plan, decisiones, pendientes) → `brief.md` (si no existe, skill `landing-brief`) → `LEEME.md` (qué se edita y qué se genera). Después, resume en 3-5 líneas dónde estamos y confirma el alcance.
3. Cliente nuevo: `node herramientas/nuevo-cliente.mjs NOMBRE [--multipagina]` (crea `brief.md`, `ESTADO-CLIENTE.md`, `HANDOFF.md` y `assets/kit/`; con `--multipagina`, también la portada, `assets/web/sitio.*` y el generador) → skill `landing-brief`.
4. **Al terminar cada bloque de trabajo:** actualiza `ESTADO-CLIENTE.md` (reemplaza lo obsoleto) y `HANDOFF.md`.
5. **Mejora continua:** al empezar o editar un proyecto, busca (GitHub, marketplaces de plugins, MCP, subagentes) skills y herramientas **de frontend** nuevas o mejores (diseño, animación, accesibilidad, rendimiento, QA visual) y propónselas al usuario en 2-3 líneas. No instales nada sin su OK; si lo aprueba, anótalo aquí.

## Flujo (skills en `.claude/skills/`)
| Paso | Skill | Resultado |
|---|---|---|
| 1. Brief | `landing-brief` | `brief.md` aprobado (Agent Reach solo al rediseñar una web existente o con un ejemplo de referencia) |
| 2. Dirección de arte | `landing-direccion-arte` (+ `taste-skill`) | Intensidad según el público → 2-3 moodboards (`moodboards.mjs`) → estética, fuentes, paleta, personalidad de movimiento, 1 efecto firma + ≤ 2 de apoyo |
| 3. Medios | `landing-video` (+ `landing-scroll-video`) | `assets/optimizado/` + plan de vídeo (secuencias para scroll) |
| 4. Construcción | `landing-generar` + `landing-motion-system` (firma: `landing-scroll-video`, `landing-logo-animado`, `landing-escena-portada`) | `landing*.html` / `index.html` + interiores generadas desde `plantilla/` |
| 5. Formularios | `landing-formularios` | Validación en cliente + RGPD + `data-endpoint` según `API_CONTRACT.md` |
| 6. Verificación | `landing-qa` (+ `impeccable` critique/audit) | 0 errores QA y e2e + aprobación del subagente `director-arte` |
| 6b. Auditoría visual | `landing-auditoria-visual` (+ subagente `auditor-visual` si hay muchas capturas) | Tras cada cambio visual y antes de un PR: SOLO las páginas y formatos editados (`--paginas`, `--formatos`) con 0 errores; la web entera solo si el cambio la afecta casi entera |
| 7. Vista previa y cierre | `landing-exportar` | Vista previa para el cliente; con la **aprobación al 100 %**, el repo en `Clientes APPS\` |

Guías de consulta (no se cargan solas; lee solo la necesaria): `.claude/referencias/` (diseño, animación GSAP/Lenis, marketing, SEO, calidad). `_archivo/` = descartadas para este stack.

Skills de terceros adaptadas (complementan los pasos 2 y 4; cada una empieza con «Adaptación al kit», que manda): `frontend-design` (Anthropic: criterio estético), `cinematic-gsap-lenis-motion-system`, `masked-reveal`, `scroll-scrubbed-word-reveal`, `scroll-scrubbed-visual-sequence` (vídeo o fotogramas que avanzan con el scroll), `horizontal-scroll-scenes` y `build-awwwards-quality-sites` (MengTo); criterio: `taste-skill` (paso 2 y revisión final), `impeccable` (critique, audit, polish, typeset, layout… y «refinar conserva» en webs aprobadas) y de Emil Kowalski `emil-design-eng`, `choreograph`, `apple-design`, `animation-performance`, `fix-layout-shift`, `review-animations` e `improve-animations` (movimiento). Solo su texto: sin scripts, hooks ni imágenes (revisión de seguridad del 2026-12-17). Cine y 3D: `.claude/referencias/01-diseno/cine-y-3d.md` y `03-3d/` (Three.js). Además, el plugin oficial `gsap-skills`. Licencias en `.claude/skills/LICENCIAS-TERCEROS.md`.

## Cierre y exportación (regla obligatoria)
- **Durante el diseño y la revisión con el cliente** se trabaja con normalidad en `clientes/<c>/`.
- **Solo cuando el usuario confirme que el cliente ha aprobado la web al 100 %**, se mueve con la skill `landing-exportar` (`node herramientas/exportar-proyecto.mjs clientes/<c> --seco` → OK del usuario → `--mover`).
  - El resultado es `Clientes APPS\<c>\`: un solo repo Git con `/frontend` y `/backend`, más `HANDOFF.md`, `API_CONTRACT.md` y `README.md`.
  - El `.gitignore` deja fuera lo pesado y lo generado: solo se sube lo necesario.
- **Después:** escritura **solo** en `\<c>\frontend\**` y en `\<c>\HANDOFF.md`. Ramas y PR como en «Git». El plugin y el paquete de n8n los genera el backend, nunca antes de la aprobación visual.
- **Proyecto exportado = otra ruta:** el Backend lo mueve a `C:\Dev\Clientes APPS\<c>\` (fuera de OneDrive). La ruta vigente la dan su `HANDOFF.md` y el `MOVIDO.md` que queda en `clientes/<c>/` del kit; la copia antigua no se edita.
- **Al entrar a revisar o editar un proyecto exportado** (nunca durante la creación en el kit), ejecuta primero `code --add "<ruta del proyecto>"`: así aparece en el explorador de VS Code con sus cambios y colores de Git (permitido en `.claude/settings.json`).
- **Mismo directorio que el Backend:** crea tu rama `fix|feat/frontend-…` desde la rama de trabajo que indique el HANDOFF (no desde `main`), haz commit antes de cambiar de rama y, al terminar, deja el directorio en la rama del Backend.
- **Material de diseño que no va a producción** (web antigua, entregables al cliente, originales de medios): fuera del repo, en `clientes/<c>/archivo/` del kit (privado), con un `frontend/.gitignore` que impida volver a subirlo.

## Estructura (fase de diseño, en el kit)
```
clientes/landing-<CLIENTE>/
  brief.md · ESTADO-CLIENTE.md · LEEME.md · HANDOFF.md · API_CONTRACT.md (del backend)
  client-original.html   web original (solo lectura)
  landing.html, gracias.html · landing-v2.html (rediseños = archivos nuevos)
  <páginas>.html         generadas por _fuentes/generar-paginas.mjs (editar el generador, no el .html)
  _parciales/{header,menu,footer}.html · assets/web/{*.css,*.js} · assets/fuentes/ · assets/optimizado/
  _fuentes/docs/ (consulta) · _fuentes/redirecciones.txt (mapa SEO de 301; lo implementa el backend)
  _fuentes/e2e-cliente.mjs   pruebas e2e propias del cliente (las carga e2e.mjs) · herramientas solo de ese cliente
  [backend, solo lectura] _wp/ · _fuentes/n8n/ · emails-html/ · wp-export/ · .env.example
plantilla/base.html · assets/kit/ (motion, scroll-video, logo-animado, escena: probados) · generador/ (motor de interiores + escena.mjs)
plantilla/componentes/ (índice + demo.html) · HANDOFF.md · direcciones.ejemplo.json
herramientas/            scripts Node (npm --prefix herramientas install) · hooks/guardia-frontend.mjs
```

## Comandos
```
node herramientas/nuevo-cliente.mjs NOMBRE [--multipagina]
node herramientas/optimizar-media.mjs clientes/<c> [--solo=x.mp4] [--inicio=1.5] [--duracion=5 --bucle-suave] [--escalar=1.5] [--calidad=22] [--webm] [--recorte=W:H:X:Y] [--movil-horizontal] [--forzar]
  … --secuencia=x.mp4 --frames=120 [--frames-movil=60]  # fotogramas para landing-scroll-video (escritorio + móvil)
node herramientas/moodboards.mjs clientes/<c> · node herramientas/capturar-referencia.mjs <url> [--movil] [--webgl]   # direcciones de arte · cómo se mueve una referencia (--webgl: lienzos 3D con scroll virtual)
node herramientas/probar-componentes.mjs             # assets/kit en Chromium + WebKit (tras tocar plantilla/assets/kit/)
node clientes/<c>/_fuentes/generar-paginas.mjs && node herramientas/sincronizar-parciales.mjs clientes/<c>
node herramientas/validar-html.mjs <pagina>.html     # también como hook: recursos, poster, RGPD, CDN, webhooks/claves (error)
node herramientas/qa.mjs <pagina>.html [--solo=movil|desktop] [--secciones] [--sin-capturas-completas] [--webkit]
node herramientas/e2e.mjs <pagina>.html [--webkit]   # menú, CTA, formularios (modo pruebas), cookies… + _fuentes/e2e-cliente.mjs si existe
node herramientas/revision-visual.mjs clientes/<c> <salida> [--fotos]   # 6 tamaños (requiere servir.mjs en :4183)
node herramientas/auditoria-visual.mjs <carpeta-web> --paginas=… --formatos=movil,ipad-vertical,… [--webkit] [--capturas] [--sin-interaccion]   # lo editado; sin filtros = web entera
node herramientas/servir.mjs clientes/<c>            # http://localhost:4173 (fuentes y transiciones no van con file://)
node herramientas/empaquetar.mjs clientes/<c>/<pagina>.html --vista-previa=clientes/<c>/PARA-NETLIFY/web   # solo si se pide
node herramientas/descargar-pdfs.mjs clientes/<c> · node herramientas/portadas-pdf.mjs clientes/<c>
node herramientas/exportar-proyecto.mjs clientes/<c> --seco | --mover   # SOLO con aprobación al 100 % (prueba: probar-exportar.mjs)
```
Las herramientas aceptan rutas absolutas de `Clientes APPS\<c>\frontend\` (la salida de QA va a `herramientas/salida/<c>/`).

## Stack y versiones (verificadas 2026-11-27)
- HTML/CSS/JS vanilla sin build (CSS/JS compartidos en `assets/web/` para webs multipágina).
- GSAP **3.15.1** cdnjs (`gsap.min.js`, `ScrollTrigger.min.js`, `SplitText.min.js`…). Todos los plugins son gratuitos; la 3.12.5 NO tiene SplitText en cdnjs.
- Lenis **1.3.29** jsDelivr (`lenis.min.js` + `lenis.css`). **En producción, sin CDN:** las mismas versiones en `frontend/assets/vendor/<lib>/<versión>/` (seguridad y RGPD), comprobadas byte a byte contra un 2.º CDN.
- Fuentes auto-alojadas (`assets/fuentes/`, RGPD) o Google Fonts con `display=swap`. Prohibido Inter, Poppins o Montserrat como display.

## Reglas del proyecto
- **Solo datos reales del cliente.** Nada de testimonios, cifras, logos ni notificaciones de actividad inventadas. Lo que falte → `[FALTA: …]` visible y anotado en el brief.
- **Mobile-first real:** base de 375 px + `min-width`. `svh`/`dvh` para alturas. CTA principal visible sin scroll en móvil, marcado con `data-qa="cta"`.
- **Vídeo:** siempre `poster`, versión móvil, `muted playsinline`, nunca GIF; una pantalla de carga solo espera al vídeo con tope (≤ 3,5 s, suavizado por tiempo y no por fotograma; su animación CSS empieza con el primer pintado, así que se espera con `getAnimations()`, no con un tiempo fijo) y con salida por CSS si el JS llega tarde; se marca `[data-cargador]` (qa/e2e esperan a que se retire y e2e falla si pasa de 6 s) (skill `landing-video`).
- **Menos efectos, mejor ejecutados:** sin preloader, exit-intent, tilt 3D ni noise «por defecto». Los decide la dirección de arte.
- **RGPD en todo formulario:** checkbox sin marcar, botón deshabilitado hasta aceptar, privacidad con responsable/finalidad/base legal/derechos/conservación; footer con Aviso legal + Privacidad + Cookies.
- **Formularios:** `data-endpoint` según el contrato, honeypot `web_site` y `t_form`. Sin contrato → modo pruebas (en local y en la vista previa) anotado en HANDOFF; publicada sin endpoint, el formulario muestra error, nunca finge el envío.
- **Nunca entregar sin QA:** 0 errores en `qa.mjs` y `e2e.mjs` + revisión de capturas por `director-arte`. Pruebas solo con datos ficticios.

## Aprendizajes de frontend (no repetir errores)
- Vídeos IA de Veo: marca de agua abajo a la derecha → `--recorte` y revisar el poster con Read (`--bandas` falla con fondos oscuros). Grupos de personas: en móvil `--movil-horizontal` + tarjeta 4:3. Logo PNG con fondo blanco en header fijo: versión transparente (ffmpeg `colorkey`), no `mix-blend-mode`.
- Revisar las capturas por sección (`--secciones`); la de página completa en móvil es demasiado alta.
- Los subagentes, hooks y skills nuevos se cargan **tras reiniciar la sesión**; mientras tanto, usa `general-purpose` con su archivo como instrucciones.
- Web que sustituye a otra: el mapa de URL antiguas → nuevas va en `_fuentes/redirecciones.txt` (lo implementa el backend). Nada de enlaces a la web antigua.
- La herramienta Bash a veces pierde las barras invertidas de heredocs y `node -e`: regex nuevas con Edit/Write, y comprobar con `node --check` + prueba real. Nunca `cat > archivo` sin entrada.
- **Fondos que cambian con el scroll:** el texto usa la paleta del fondo activo (`body[data-fondo]` → `--texto/--texto-2/--linea/--acento`, `--calido`, `--frio`); los componentes con fondo propio fijan su color; nada de `color:var(--blanco)` suelto. `qa.mjs` mide el contraste durante el scroll (< 3:1 = error).
- No reutilizar nombres de variables CSS existentes (`--f-texto` es la fuente): prefijos propios (`--fc-…`). Con `file://` Chrome bloquea las fuentes locales: revisar con `servir.mjs`.
- Apariciones (`data-reveal`, SplitText, anillos, marcadores) SOLO al bajar: `onEnter` anima, `onEnterBack` coloca sin animar, `onLeaveBack` rearma.
- **Vídeo:** nunca borrar el `<video>` (descuadra la página): si fallan todos los formatos se oculta y queda el poster; el error puede llegar antes que el script (comprobar `networkState`); en móvil vertical, solo MP4 H.264 ligero; probar en WebKit (`npx playwright install webkit`) en los puertos 4183/4185 (WebKit bloquea algunos, como el 4190).
- **Cámara lenta:** preprocesar con ffmpeg (`setpts=PTS/0.7,minterpolate=fps=30:mi_mode=mci:…`, crf 14) antes de `optimizar-media`; sin interpolar va a tirones. `--solo` busca por subcadena en TODA la carpeta del cliente (también `_historico/`): los archivados, con otro nombre. Si el vídeo vertical tiene techo vacío arriba, en móvil `translate:0 -X%` + `mask-image` en el `<video>` (no en el contenedor que anima GSAP).
- **Exportar:** el plugin generado (`wp-export/`) y el paquete de n8n (`PARA-N8N*`) van a `/backend` (en disco; zip y plugin fuera de git). Nunca añadir carpetas a «no copiar»: `--mover` borra el origen.
- **Escenas SVG de portada con scroll:** componente `assets/kit/escena.*` + `generador/escena.mjs`; sus reglas de dibujo y maquetación, en la skill `landing-escena-portada`. Un `::after` con `z-index:-1` se pinta ENCIMA de un hijo con el mismo `z-index`; `bottom:%` se mide sobre la altura: en `vw`.
- **WebKit de Playwright en Windows** se cuelga con `<video>` (ni `load` ni capturas) y con `file://` bloquea fuentes: `qa.mjs --webkit` prueba sin vídeo y `e2e.mjs --webkit` sirve por http (4185). El vídeo, en Chromium y en un iPhone real. Su contraste puede medir a mitad de un cambio de fondo: confirmar con la captura.
- `display` en un selector de igual o mayor especificidad anula `[hidden]` (también `.form{display:grid}`): añadir siempre `X[hidden]{display:none}`, y en e2e comprobar lo VISIBLE (`getClientRects().length`), no el atributo. Los selectores de contenedor, precisos (`div.diag[data-diagnostico]`).
- Contadores: fijar el ancho del número al del valor final (en em). Frenada final visible: los últimos ~6 números de uno en uno con intervalos crecientes (0,1 · 1,5^i s) y la 1.ª fase ≤ 0,1·∛N s (el `power2` de GSAP es cúbico; `power1`, cuadrático), con `Math.floor`; si no, «acelera» al empezar a frenar. Triggers de fondo y contadores con `refreshPriority:-1`; contadores con `onEnter/onEnterBack`.
- Menús y paneles con scroll propio: `data-lenis-prevent`. Apartado activo con subpáginas: `data-activo-en="prefijo-"` (lo procesa `sincronizar-parciales.mjs`).
- **Formularios (navegador):** solo hablan con el endpoint interno (`data-endpoint`); en localhost/127.0.0.1/`file:` → modo pruebas (payload en consola y `window.__kitEnvios`); rutas JS con `ruta('x.html')` (las inyecta el backend); `?formularios=off` simula el modo `preview` («Muy pronto»).
- **El kit es genérico:** nada de nombres, reglas ni pruebas de un cliente en `herramientas/`, `plantilla/`, skills o este archivo. Lo propio de un cliente va en su carpeta (`LEEME.md`, `_fuentes/e2e-cliente.mjs`, sus scripts). El repo es público.
- Vista previa de Netlify (`empaquetar --vista-previa`): inyecta `APP_PRUEBAS=true` (modo pruebas, no envía nada).
- `overflow:hidden` deja que el navegador desplace la sección por dentro: usar también `overflow:clip`; en rejillas, `min-width:0` (y `min-height:0` con `aspect-ratio`). Panel de menú sin pseudo-elementos que sobresalgan. Textos variables en un medidor → `min-height`. Palabras largas en tarjetas estrechas: `&shy;` + `hyphens:manual` (`hyphens:auto` parte mal).
- SplitText `mask:'lines'` recorta los descendentes: `linesClass:'sl'` + `.sl-mask{padding-bottom:.2em;margin-bottom:-.2em}`; y la puntuación tras `</em>` queda huérfana («excelencia</em>,»): por JS, antes de SplitText, envolver elemento + signo en `<span class="nw">` (`white-space:nowrap`).
- **iPad Pro vertical (1024 × 1366) no es ordenador:** las reglas de «ordenador» van con `(orientation:landscape)` o `min-width:1367px`, y las de vertical hasta 1366 px. Medir las líneas de los títulos (móvil, iPad vertical/horizontal, 1440, 1920 y los de Safari 1180 × 740 y 390 × 664): h2 ≤ 2, h1 ≤ 3 y sin palabra o signo sueltos. Un subrayado o un efecto por `IntersectionObserver` dentro de un titular de SplitText no se dispara en móvil: pintarlo desde el ScrollTrigger del titular. **Verticales:** la portada entera (hasta las cifras) cabe en `100svh` con las barras del navegador (móvil 390×664, iPad con pestañas 810×970): botones en una fila y alto de vídeo calculado con el texto. En iPad vertical (una columna) los topes en `ch` de ordenador se amplían (~68ch). Medidores y anillos con `pathLength`, sin `non-scaling-stroke`. Detalle: skill `landing-auditoria-visual`.
- **Safari real ≠ Playwright:** SplitText puede partir distinto que el navegador (separaba una `<em>` en su propia línea): comparar con una copia sin partir y, si no coinciden, `revert()`. Al girar la pantalla, anclar al texto visible bajo la cabecera (no a `<section>`) y volver a la misma proporción. No cambiar de rama mientras corre una auditoría (mide los archivos del disco). iOS: el vídeo de fondo lleva su poster ENCIMA (img) hasta que avanza (`::-webkit-media-controls` ya no oculta el play); cabecera fija con fondo SÓLIDO del color de la portada (Safari tiñe su barra con él); sin `@view-transition` en iOS; con «Reducir movimiento» `base.html` apaga casi todo (vídeo en su poster, cintas, fondos, contadores) y quien lo tenga ve la web quieta y «rota»: decidirlo en la dirección de arte (diagnóstico en el dispositivo: panel de estado tras `#diagnostico-video`); el marcado que inyecta el JS dentro de un componente usa una etiqueta propia (`x-r`), no `span` (lo alcanzan reglas como `.tarjeta span`); nada de `non-scaling-stroke` + `pathLength` en trazos que giran; decoraciones con `inset` negativo, `max-width:none`.
- Reglas genéricas tipo `[data-fx]>*` no deben tocar `input` ni capas absolutas: probar la interacción con `e2e.mjs`, no solo el QA visual. `crypto.randomUUID` no existe en http no local: siempre con alternativa. PowerShell 5.1: en reemplazos por lotes, verificar cada cambio; `.NET` usa otro directorio actual → rutas absolutas.
- Componentes de `assets/kit/`: el estado «ya aparecido» es la clase `is-revelado` (la comprueba `e2e.mjs`). Los números en es-ES no llevan punto con 4 cifras («1250»). Inicio de apariciones con `KIT_MOTION.inicio(pct)`, no `clamp()` (que deja sin revelar lo pegado al final y lo visible al cargar); el último `data-reveal` necesita debajo un espacio mayor que `--m-dist`. Implementación de referencia verificada: `ESTADO_PROYECTO.md` §3 (privado).

## Entorno
- Carpeta del kit = raíz del workspace (`Desktop\Agente de FRONTEND\`): ábrela como raíz en VS Code para que se carguen `.claude/` (settings, hooks, skills). PowerShell 5.1: al reescribir archivos con tildes, usa Write (Get-Content/Set-Content corrompen UTF-8).
- MCPs del proyecto (`.mcp.json`): context7, playwright y chrome-devtools (trazas de rendimiento y tirones del scroll; siempre con `--no-usage-statistics`). **playwright-cli** 0.1.26 global (`npm i -g @playwright/cli@0.1.26`): revisiones interactivas rápidas con menos tokens (`playwright-cli open <url>` · `snapshot` · `click <ref>` · `close`); deja `.playwright-cli/` en la carpeta actual (ignorada). Las pruebas oficiales siguen siendo `qa`/`e2e`/`auditoria-visual`.
- Plugins globales: **Ponytail** (código mínimo, modo «lazy senior»: no recorta diseño, accesibilidad ni validación). **Agent Reach** (CLI `agent-reach`, instalado con uv): solo `agent-reach web read <url>` en los casos de `landing-brief`. **Lemo-Opuscar** (películas hechas con código, ffmpeg del sistema): solo si el brief pide vídeo y no hay material; proyecto en `clientes/<c>/_fuentes/`, salida por `optimizar-media`; licencia: los vídeos son nuestros, sus guías NO se copian al kit. `.env` protegido (deny + hook global): el frontend no usa claves. `node_modules/` de `herramientas/` está en OneDrive: excluirlo de la sincronización.

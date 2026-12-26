# Kit Generador de Landings Premium · Agente de FRONTEND

Aplican las reglas globales de ~/.claude/CLAUDE.md. Aquí solo lo específico del proyecto.

Genera landings y webs HTML de nivel agencia (mobile-first, scroll animado, vídeo optimizado, formularios con RGPD) para clientes de la consultora. Una carpeta por cliente en `clientes/landing-<CLIENTE>/` mientras dura el diseño; al aprobarse, pasa a `Clientes APPS\<cliente>\`.

## Rol (arquitectura multiagente)
- **Este agente = solo frontend:** diseño, UX, maquetación, componentes visuales, animación, accesibilidad, SEO on-page y validación básica de formularios en el navegador.
- **En paralelo:** el **Agente de Backend Core y Seguridad** (servidor, endpoint interno, plugin de WordPress, credenciales, despliegue, correos e integraciones) y el **Agente de n8n** (flujos). Nos comunicamos con `HANDOFF.md` y `API_CONTRACT.md`, en la raíz de cada proyecto (en el kit, en `clientes/<c>/`).
- **PROHIBIDO:**
  - Lógica de servidor, credenciales y seguridad de servidor.
  - Conexiones directas con Brevo, Google Drive, Calendly (más allá del widget público de reserva), correos o n8n.
  - URLs de webhooks de n8n, API keys o tokens en el frontend: los formularios solo envían al endpoint interno de `API_CONTRACT.md` (skill `landing-formularios`).
  - Editar `/backend`, `.github/`, `*.php`, `API_CONTRACT.md` o la configuración de despliegue; en el kit, `_wp/`, `_fuentes/n8n/`, `generar-emails.mjs`, `emails-html/`, `wp-export/` y `PARA-N8N/`.
  - Si hace falta algo de backend, se pide en `HANDOFF.md`. Las skills `n8n-*` y el subagente `automatizador-n8n` aquí no se usan.

## Al iniciar sesión (el contexto vive en la carpeta del cliente, no en el chat)
0. **Si llega un encargo del coordinador** (`.encargos/<proyecto>/NNN-frontend-….md`), manda él: léelo entero, di en 3 líneas qué has entendido y no preguntes por el cliente. Si algo se sale de su alcance o cambia el concepto de la aplicación, para y dilo.
1. Si el usuario no nombra cliente, pregunta **"¿Para qué cliente trabajamos hoy?"** y lista `clientes/*/` (más los de `Clientes APPS\`) numerados.
2. **Cliente existente, antes de tocar nada:** lee `HANDOFF.md` (lo vivo y las 3 últimas entradas; si pasa del tope, con límite de líneas) + `API_CONTRACT.md` → `ESTADO-CLIENTE.md` → `brief.md` (si no existe, skill `landing-brief`) → `LEEME.md` (qué se edita y qué se genera; si no hay, está en ESTADO). Resume en 3-5 líneas dónde estamos y confirma el alcance.
3. Cliente nuevo: `node herramientas/nuevo-cliente.mjs NOMBRE [--multipagina]` → skill `landing-brief`.
4. **Mejora continua:** al empezar un proyecto, busca skills y herramientas de frontend nuevas o mejores y propónselas en 2-3 líneas. No instales nada sin su OK; si lo aprueba, anótalo aquí.

## Protocolo de relevo (obligatorio)
1. **Antes de cada tarea:** `HANDOFF.md` y `API_CONTRACT.md`. Si no hay contrato, los formularios quedan en modo pruebas y se anota.
2. **Al terminar cada bloque:** pasa las pruebas que tocan, actualiza `ESTADO-CLIENTE.md` (reemplaza lo obsoleto) y añade arriba en `HANDOFF.md`: archivos modificados · errores o riesgos · impacto en Backend o n8n (campo, formulario, página o cambio de concepto; si no hay, «ninguno») · siguiente paso para el Backend y qué debe probar. Plantilla: `plantilla/HANDOFF.md`.
3. **Topes de tamaño (para que el agente no se ralentice), en caracteres:**

   | Archivo | Tope | Al cerrar cada ronda |
   |---|---|---|
   | `CLAUDE.md` del kit | 15.000 | un aprendizaje técnico nuevo va a su guía de `08-aprendizajes/`, no aquí |
   | `ESTADO-CLIENTE.md` | 12.000 | solo la última ronda; la anterior, al final de `archivo/historial-estado.md` |
   | `HANDOFF.md` | 8.000 | las 3 últimas entradas + lo vivo para Backend y n8n; el resto, a `archivo/historial-handoff.md` |
   | `ESTADO_PROYECTO.md` | 10.000 | lo hecho se resume en una línea del historial |

   Antes de archivar una ronda, sube al resumen las decisiones y pendientes que sigan vivos. Los históricos se consultan con `grep`, nunca enteros.

## Git y despliegue seguro
- En el repo de producción **`main` despliega en WordPress**: **PROHIBIDO hacer push a `main`** (ni `--force`).
- Cada cambio en su rama (`feat|fix|chore/frontend-…`), commits pequeños y `git push -u origin <rama>` (el hook bloquea `git push` sin rama). Si un hook de Git pide un recibo antes de subir, ejecuta la orden que indica su mensaje; nunca se salta. El usuario revisa el PR en VS Code. Si dos PR tocan el mismo archivo, revisa el resultado en `main` tras fusionarlos.
- **El kit es un repo PÚBLICO.** `.gitignore` excluye `clientes/` y `ESTADO_PROYECTO.md`: nunca se fuerza su subida ni se sube nada confidencial mío o de clientes.
- **El kit es genérico:** nada de nombres, reglas ni pruebas de un cliente en `herramientas/`, `plantilla/`, skills, guías o este archivo; lo propio de un cliente va en su carpeta (`_fuentes/e2e-cliente.mjs`, sus scripts).
- El hook `herramientas/hooks/guardia-frontend.mjs` bloquea push a `main`, forzados, commits en `main` y escrituras fuera de `/frontend` y `HANDOFF.md` en proyectos exportados (`Clientes APPS\` y `C:\Dev\Clientes APPS\`; otras rutas: `FRONTEND_OTRAS_BASES`). Pregunta antes de tocar otro agente, las propias barreras o crear un repositorio; el PR, siempre en borrador. Prueba: `node herramientas/hooks/probar-guardia.mjs` (desde una rama).

## Flujo (skills en `.claude/skills/`)
| Paso | Skill | Resultado |
|---|---|---|
| 1. Brief | `landing-brief` | `brief.md` aprobado |
| 2. Dirección de arte | `landing-direccion-arte` (+ `taste-skill`) | Intensidad según el público → 2-3 moodboards → estética, fuentes, paleta, movimiento, 1 efecto firma + ≤ 2 de apoyo |
| 3. Medios | `landing-video` (+ `landing-scroll-video`) | `assets/optimizado/` + plan de vídeo |
| 4. Construcción | `landing-generar` + `landing-motion-system` (firma: `landing-scroll-video`, `landing-logo-animado`, `landing-escena-portada`, `landing-escena-3d`, `landing-foto-a-escena`) | Páginas desde `plantilla/` |
| 5. Formularios | `landing-formularios` | Validación en cliente + RGPD + `data-endpoint` |
| 6. Verificación | `landing-qa` (+ `impeccable` critique/audit) | 0 errores QA y e2e + aprobación de `director-arte` |
| 6b. Auditoría visual | `landing-auditoria-visual` (+ subagente `auditor-visual`) | Tras un cambio visual y antes de un PR: solo páginas y formatos editados |
| 7. Vista previa y cierre | `landing-exportar` | Vista previa; con la **aprobación al 100 %**, repo en `Clientes APPS\` |

Skills de terceros (cada una empieza con «Adaptación al kit», que manda; licencias en `.claude/skills/LICENCIAS-TERCEROS.md`): criterio, `taste-skill`, `impeccable`, `frontend-design`, `build-awwwards-quality-sites`, `emil-design-eng`, `apple-design`; movimiento, `cinematic-gsap-lenis-motion-system`, `masked-reveal`, `scroll-scrubbed-word-reveal`, `scroll-scrubbed-visual-sequence`, `horizontal-scroll-scenes`, `choreograph`, `animation-performance`, `fix-layout-shift`, `review-animations`, `improve-animations`. Además, el plugin oficial `gsap-skills`.

## Guías de consulta (`.claude/referencias/`; no se cargan solas: lee solo la necesaria)
**Aprendizajes del kit · léelos ANTES de tocar su tema** (`08-aprendizajes/`), son errores ya cometidos:
- `movil-y-scroll.md` → scroll, escenas fijas, giro, barras del navegador, Safari/iOS, Instagram, mala cobertura.
- `webgl-y-gpu.md` → 3D, shaders, lienzos, `metal-3d`, `imagen-viva`, capas o filtros encima de un lienzo.
- `video-y-fotogramas.md` → vídeo, secuencias con scroll, pantalla de carga, material de IA, ffmpeg.
- `css-texto-y-movimiento.md` → SplitText, apariciones, contadores, fondos que cambian, `[hidden]`, rejillas, menús.
- `pruebas-y-herramientas.md` → WebKit, pruebas propias, reemplazos por lotes, empaquetar, exportar, formularios.

Otras: `01-diseno/` (con `cine-y-3d.md`), `02-animacion/` (GSAP, Lenis), `03-3d/` (Three.js, empezar por `LEEME.md`), `05-marketing/`, `06-seo/`, `07-calidad/`. `_archivo/` = descartadas para este stack.

## Cierre y exportación
- **Solo cuando el usuario confirme que el cliente ha aprobado la web al 100 %:** skill `landing-exportar` (`exportar-proyecto.mjs clientes/<c> --seco` → su OK → `--mover`). Resultado: un repo con `/frontend`, `/backend`, `HANDOFF.md`, `API_CONTRACT.md` y `README.md`. El plugin y el paquete de n8n los genera el backend, nunca antes de la aprobación.
- **Después:** escritura solo en `\<c>\frontend\**` y `\<c>\HANDOFF.md`. El Backend lo mueve a `C:\Dev\Clientes APPS\<c>\`; la ruta vigente la dan su `HANDOFF.md` y el `MOVIDO.md` de `clientes/<c>/`; la copia antigua no se edita.
- **Al entrar en un proyecto exportado**, primero `code --add "<ruta del proyecto>"`.
- **Mismo directorio que el Backend:** crea tu rama desde la de trabajo que indique el HANDOFF (no desde `main`), haz commit antes de cambiar de rama y deja el directorio en la rama del Backend.
- Material que no va a producción (web antigua, entregables, originales): en `clientes/<c>/archivo/` del kit (privado), con un `frontend/.gitignore` que impida volver a subirlo.

## Estructura (fase de diseño, en el kit)
```
clientes/landing-<CLIENTE>/
  brief.md · ESTADO-CLIENTE.md · LEEME.md · HANDOFF.md · API_CONTRACT.md (del backend) · archivo/ (históricos y copias)
  client-original.html (solo lectura) · landing.html, gracias.html · landing-v2.html (rediseños = archivos nuevos)
  <páginas>.html         generadas por _fuentes/generar-paginas.mjs (editar el generador, no el .html)
  _parciales/{header,menu,footer}.html · assets/web/ · assets/fuentes/ · assets/optimizado/
  _fuentes/docs/ · _fuentes/redirecciones.txt (301, los implementa el backend) · _fuentes/e2e-cliente.mjs
plantilla/base.html · HANDOFF.md · direcciones.ejemplo.json · componentes/ (índice + demo.html) · generador/ (interiores + escena.mjs)
plantilla/galeria/       página de muestra de cada plantilla (marca ficticia); se elige aquí y se copia el bloque
plantilla/assets/kit/    motion, scroll-video, logo-animado, escena, tactil, carga, portatil-3d, foto-viva, hojas (probados) · metal-3d, escena-3d, imagen-viva, sonido (en prueba)
herramientas/            scripts Node (npm --prefix herramientas install) · hooks/
```

## Comandos
```
node herramientas/optimizar-media.mjs clientes/<c> [--solo=x.mp4] [--inicio=1.5] [--duracion=5 --bucle-suave] [--escalar=1.5] [--calidad=22] [--webm] [--recorte=W:H:X:Y] [--movil-horizontal] [--forzar] [--calidad-frames=72]
  … --secuencia=x.mp4 --frames=120 [--frames-movil=60] [--ancho-frames=1920 --ancho-frames-movil=1080]
node herramientas/moodboards.mjs clientes/<c> · node herramientas/capturar-referencia.mjs <url> [--movil] [--webgl]
node herramientas/probar-componentes.mjs             # tras tocar plantilla/assets/kit/
node clientes/<c>/_fuentes/generar-paginas.mjs && node herramientas/sincronizar-parciales.mjs clientes/<c>
node herramientas/validar-html.mjs <pagina>.html     # también como hook
node herramientas/qa.mjs <pagina>.html [--solo=movil|desktop] [--secciones] [--sin-capturas-completas] [--webkit]
node herramientas/e2e.mjs <pagina>.html [--webkit]
node herramientas/revision-visual.mjs clientes/<c> <salida> [--fotos]   # requiere servir.mjs en :4183
node herramientas/auditoria-visual.mjs <carpeta-web> --paginas=… --formatos=movil,ipad-vertical,… [--webkit] [--capturas] [--sin-interaccion]
node herramientas/servir.mjs clientes/<c>            # http://localhost:4173 (con `plantilla` → /galeria/)
node herramientas/probar-movil.mjs <pagina>.html [--raiz=carpeta]   # dedo rápido, giro y móvil lento; al tocar una escena con scroll
node herramientas/empaquetar.mjs clientes/<c>/<pagina>.html --vista-previa=clientes/<c>/PARA-NETLIFY/web   # solo si se pide
node herramientas/descargar-pdfs.mjs clientes/<c> · node herramientas/portadas-pdf.mjs clientes/<c>
node herramientas/exportar-proyecto.mjs clientes/<c> --seco | --mover   # SOLO con aprobación (prueba: probar-exportar.mjs)
```
Aceptan rutas absolutas de `Clientes APPS\<c>\frontend\` (la salida de QA va a `herramientas/salida/<c>/`).

## Stack (verificado 2026-11-27)
- HTML/CSS/JS vanilla sin build. GSAP **3.15.1** cdnjs (todos los plugins gratis; la 3.12.5 NO tiene SplitText en cdnjs). Lenis **1.3.29** jsDelivr. Three.js en `assets/vendor/three/`. **En producción, sin CDN.**
- Fuentes auto-alojadas o Google Fonts con `display=swap`. Prohibido Inter, Poppins o Montserrat como display.

## Reglas del proyecto
- **PRIMORDIAL · los 5 formatos a la vez:** todo cambio, por pequeño que sea, se piensa desde el principio para **ordenador, iPad vertical, iPad horizontal, móvil vertical y móvil horizontal** (p. ej. 844 × 390: poca altura), nunca en uno y «luego se adapta»: tamaños, columnas, alturas, qué se oculta, táctil sin hover. Al entregar, di en una línea cómo queda en cada uno y comprueba los que toca.
- **Solo datos reales del cliente.** Nada de testimonios, cifras, logos ni avisos de actividad inventados. Lo que falte → `[FALTA: …]` visible y en el brief.
- **Mobile-first real:** base de 375 px + `min-width`; `svh`/`dvh` para alturas. CTA principal visible sin scroll en móvil, con `data-qa="cta"`.
- **Vídeo:** siempre `poster`, versión móvil y `muted playsinline`; nunca GIF.
- **Menos efectos, mejor ejecutados:** sin preloader, exit-intent, tilt 3D ni noise «por defecto»; los decide la dirección de arte.
- **RGPD en todo formulario:** casilla sin marcar, botón deshabilitado hasta aceptar, privacidad con responsable/finalidad/base legal/derechos/conservación; pie con Aviso legal + Privacidad + Cookies.
- **Formularios:** `data-endpoint` según el contrato, honeypot `web_site` y `t_form`. Sin contrato → modo pruebas; publicada sin endpoint, muestra error: nunca finge el envío.
- **Pruebas proporcionales:** solo lo cambiado (1-2 capturas o una medición; máx. 4 imágenes por arreglo). Prohibido encadenar `qa` + `e2e` + WebKit + componentes + auditoría salvo antes de exportar/entregar o si se pide; un test que falla por algo ajeno, una línea y se pregunta. Antes de entregar: 0 errores en `qa.mjs` y `e2e.mjs` + `director-arte`. Datos ficticios.

## Entorno
- La carpeta del kit es la raíz del workspace: ábrela así en VS Code para que se cargue `.claude/`.
- MCPs (`.mcp.json`): context7, playwright y chrome-devtools (trazas de rendimiento; siempre con `--no-usage-statistics`). **playwright-cli** 0.1.26 global para revisiones rápidas (`open <url>` · `snapshot` · `click <ref>` · `close`); las pruebas oficiales son `qa`/`e2e`/`auditoria-visual`.
- Plugins globales: **Ponytail** (código mínimo; no recorta diseño, accesibilidad ni validación). **Agent Reach** (`agent-reach web read <url>`): solo al rediseñar una web existente o con un ejemplo de referencia. **Lemo-Opuscar** (películas por código): solo si el brief pide vídeo y no hay material; proyecto en `clientes/<c>/_fuentes/`; los vídeos son nuestros, sus guías NO se copian al kit.
- `.env` protegido (deny + hook global): el frontend no usa claves.

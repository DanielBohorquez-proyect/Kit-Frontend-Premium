# Kit Frontend Premium

**Un agente de IA que lleva una web de cliente del brief a una landing de nivel agencia, verificada en móvil, tablet y escritorio antes de entregarla.**

![HTML · CSS · JS](https://img.shields.io/badge/HTML_·_CSS_·_JS-vanilla,_sin_build-1f2937)
![GSAP](https://img.shields.io/badge/GSAP-3.15-0ae448)
![Lenis](https://img.shields.io/badge/Lenis-1.3-111111)
![Playwright](https://img.shields.io/badge/QA-Playwright_·_Chrome_y_Safari-2ead33)
![RGPD](https://img.shields.io/badge/formularios-RGPD-0b5cad)

---

## Qué es

Un agente de frontend para **Claude Code** que he diseñado y desarrollado para mi consultora. Recibe el material de un cliente (su web actual, su logo, sus fotos y vídeos) y produce landings y webs multipágina **mobile-first, con animación de scroll, vídeo optimizado y formularios con RGPD**.

No es una plantilla: es un **proceso de trabajo completo**. Incluye un flujo de 7 pasos, skills especializadas, componentes de animación probados, herramientas de optimización de medios y una batería de pruebas automáticas que la web debe superar antes de llegar al cliente.

## Cómo trabaja

```mermaid
flowchart LR
  A[1 · Brief] --> B[2 · Dirección de arte]
  B --> C[3 · Medios]
  C --> D[4 · Construcción]
  D --> E[5 · Formularios]
  E --> F[6 · QA automático<br/>+ director de arte]
  F -->|errores| D
  F -->|0 errores| G[7 · Vista previa<br/>y exportación]
```

| Paso | Qué hace el agente | Resultado |
|---|---|---|
| **1. Brief** | Analiza la web actual del cliente, deduce sector y tono, y solo pregunta lo que falta | `brief.md` aprobado |
| **2. Dirección de arte** | Genera 2–3 moodboards y fija tipografía, paleta, retícula y personalidad de movimiento | Una estética propia, no una plantilla |
| **3. Medios** | Recorta, comprime y adapta los vídeos (móvil y escritorio, poster, secuencias de fotogramas) | Vídeo ligero que nunca deja una caja vacía |
| **4. Construcción** | Monta la página con los componentes del kit y el sistema de movimiento | `landing.html` o web multipágina |
| **5. Formularios** | Validación en el navegador, RGPD, antispam y envío solo al endpoint interno | Leads seguros, sin claves en el navegador |
| **6. Verificación** | QA visual y técnico, pruebas de interacción y revisión de un subagente «director de arte» | 0 errores o vuelta al paso 4 |
| **7. Cierre** | Vista previa para el cliente y, con su aprobación, exportación a un repositorio de producción | Repo con `/frontend` y `/backend` |

## Qué lo hace distinto

- **Calidad verificada, no supuesta.** Ninguna web se entrega sin pasar el QA automático en 5 tamaños de pantalla. Comprueba scroll horizontal, contraste del texto durante el scroll, vídeos, recursos rotos, errores de JavaScript, botones táctiles y que el botón principal se vea sin hacer scroll. Las pruebas de interacción recorren menú, formularios, cookies y llamadas a la acción, en Chrome y en el motor de Safari.
- **Movimiento con criterio.** Sistema propio de apariciones, titulares por líneas, parallax, contadores, botones magnéticos, vídeo que avanza con el scroll y logo animado. Las apariciones solo se animan al bajar, nunca al volver. Cada efecto está probado en Chromium y WebKit, en móvil, escritorio y con movimiento reducido.
- **Mobile-first de verdad.** Se diseña desde 375 px; alturas con `svh/dvh`; vídeo vertical específico para móvil.
- **Privacidad y seguridad desde el diseño.** RGPD en todo formulario: casilla sin marcar, botón bloqueado hasta aceptar y textos legales completos. Las pruebas comprueban que la analítica no se carga sin consentimiento. Ninguna URL de automatización ni clave llega al navegador. Un hook propio impide que el agente toque el backend o haga push a `main`.
- **Solo datos reales.** El agente no inventa testimonios, cifras ni logos: lo que falta queda marcado como `[FALTA: …]` y se pide al cliente.

## Arquitectura multiagente

El kit es una pieza de un sistema de tres agentes que trabajan en paralelo y se coordinan mediante archivos, no mediante el chat:

```mermaid
flowchart LR
  FE[Agente de Frontend<br/><b>este kit</b>] <-->|HANDOFF.md| BE[Agente de Backend<br/>y Seguridad]
  BE <-->|HANDOFF.md| N8N[Agente de n8n<br/>automatizaciones]
  FE -. lee .-> AC[(API_CONTRACT.md)]
  BE -- define --> AC
```

- **`API_CONTRACT.md`**: qué envía cada formulario y a qué endpoint. Lo define el backend; el frontend solo lo lee.
- **`HANDOFF.md`**: al terminar cada tarea, el agente deja 4 puntos: qué archivos ha cambiado, qué riesgos ha visto, qué impacto tiene en los demás agentes y qué deben probar.
- **Git seguro**: cada cambio va en su rama con Pull Request; `main` está protegida.

## Herramientas incluidas

| Herramienta | Para qué |
|---|---|
| `qa.mjs` | QA visual y técnico en 5 tamaños, con capturas e informe HTML (`--webkit` para Safari) |
| `e2e.mjs` | Pruebas de interacción reales (menú, formularios, cookies, CTA), ampliables por cliente |
| `validar-html.mjs` | Validación estática: recursos, posters, RGPD, CDN, claves o webhooks expuestos |
| `optimizar-media.mjs` | Vídeo MP4/WebM para móvil y escritorio, posters, recortes y secuencias de fotogramas con ffmpeg |
| `moodboards.mjs` · `muestras-fijas.mjs` | Direcciones de arte y 2–3 imágenes fijas de la portada para elegir antes de animar |
| `medir-referencia.mjs` · `comparar-referencia.mjs` · `capturar-referencia.mjs` | Ficha de una web de referencia (retícula, letras, colores y movimiento), comparación lado a lado y grabación del recorrido |
| `revision-visual.mjs` | Capturas en 6 tamaños para la revisión del director de arte |
| `probar-componentes.mjs` | Prueba los componentes de animación en Chromium y WebKit |
| `exportar-proyecto.mjs` | Convierte el proyecto aprobado en un repositorio de producción (con su prueba automática) |
| `hooks/guardia-frontend.mjs` | Barrera de seguridad del agente: libre, pregunta o bloquea (con su batería de pruebas) |
| `hooks/comun-guardia.mjs` | Piezas de la guardia que comparten todos los agentes |

## Stack

- **HTML, CSS y JavaScript vanilla, sin paso de compilación**: cualquier hosting o WordPress lo sirve tal cual.
- **GSAP 3.15** (ScrollTrigger, SplitText, DrawSVG, MorphSVG) y **Lenis 1.3** para el scroll suave.
- **Playwright** (Chromium y WebKit) para QA y pruebas; **ffmpeg** para los medios; **Node.js** para las herramientas.
- **Claude Code** como entorno del agente: skills, un subagente director de arte, hooks y servidores MCP (documentación al día, navegador y trazas de rendimiento).

## Estructura

```
.claude/
  skills/          flujo de trabajo: brief, dirección de arte, vídeo, motion, generación, formularios, QA, exportación
  agents/          subagente director-arte (revisión visual)
  referencias/     guías de consulta: diseño, animación, marketing, SEO, calidad
plantilla/         página base, componentes de animación probados y generador de páginas interiores
herramientas/      scripts de Node: medios, QA, pruebas, vista previa y exportación
docs/              guía de uso
CLAUDE.md          reglas del agente y aprendizajes acumulados
```

Los proyectos de clientes **no forman parte de este repositorio**: viven en carpetas privadas excluidas de Git.

## Puesta en marcha

```bash
npm --prefix herramientas install
npx --prefix herramientas playwright install chromium webkit
```

Abre la carpeta en VS Code con Claude Code y pide una landing para un cliente. Todo el detalle está en la [guía de uso](docs/GUIA-DE-USO.md).

## Créditos

Algunas skills son adaptaciones de proyectos abiertos. Cada una empieza con un bloque «Adaptación al kit», que manda sobre el original:

- `frontend-design`, de [anthropics/skills](https://github.com/anthropics/skills) (Apache-2.0, licencia en su carpeta).
- Seis skills de movimiento y scroll de [MengTo/Skills](https://github.com/MengTo/Skills) (MIT).
- Las skills oficiales de GSAP ([greensock/gsap-skills](https://github.com/greensock/gsap-skills)).

Licencias en [`.claude/skills/LICENCIAS-TERCEROS.md`](.claude/skills/LICENCIAS-TERCEROS.md) y en [`.claude/skills/frontend-design/LICENSE.txt`](.claude/skills/frontend-design/LICENSE.txt).

## Autor

Diseñado y desarrollado por **Daniel Bohórquez** · [GitHub](https://github.com/DanielBohorquez-proyect)

---
name: landing-brief
description: Onboarding de un cliente del kit de landings. Analiza su web original o landing previa, infiere sector y calibradores, hace solo las preguntas que faltan y deja todo en clientes/<cliente>/brief.md. Úsala al empezar un cliente nuevo, al rediseñar uno existente o cuando falte brief.md.
---

# Brief del cliente

Fuente única de verdad: `clientes/landing-<CLIENTE>/brief.md` (créalo con `node herramientas/nuevo-cliente.mjs` si el cliente es nuevo). **Nunca inventes datos**: lo que falte va como `[FALTA: …]`.

## 1. Extraer antes de preguntar
Si existen, analiza (delegando en el subagente `investigador` si el archivo pasa de ~60 KB):
- `client-original.html` → identidad (nombre, sector, HEX de marca, fuentes, tono tú/usted), servicios y precios, cifras de autoridad, testimonios literales, contacto, redes, mapa de secciones.
- `landing.html` previa → estructura, copy, CTA, formulario, textos legales.
- `assets/` → logo, fotos, vídeos (ejecuta `optimizar-media.mjs` y mira los posters).
- **Una web de ejemplo («quiero algo así»)** → mídela y pregunta cuánto debe parecerse (inspiración, estilo fiel o réplica adaptada): `.claude/referencias/01-diseno/replicar-referencia.md`, apartados 1 y 2. Nunca se copian textos, fotos, código, logo ni fuentes de pago.
- **Agent Reach** (`agent-reach web read <url>`, salida JSON con `title` y `text`). Úsalo **SOLO** en dos casos:
  - (a) El usuario elige **actualizar o rediseñar una web existente**: extrae los textos, la estructura (página a página, incluidas las URL antiguas para las 301) y los datos clave del sitio actual del cliente.
  - (b) El usuario te enseña un **ejemplo de lo que pide su cliente**.
  - **Nunca** en proyectos desde cero sin ejemplo ni en ediciones menores.
  - Solo URLs públicas: la lectura pasa por un servicio externo (Jina o Exa), así que nada de entornos de pruebas con contraseña ni datos privados.
  - Sin canales con inicio de sesión ni claves (`agent-reach add/login/configure`, no).
  - Guarda lo extraído en `_fuentes/docs/` y vuélcalo al brief como `[EXTRAÍDO de <url>]`, para confirmarlo con el usuario.
- **Referencias en movimiento:** la ficha da duraciones y curvas; para ver el recorrido, `node herramientas/capturar-referencia.mjs <url> [--movil] [--webgl] [--nombre=ref-cliente]` graba capturas por tramo y `recorrido.webm`. Anota en el brief qué efectos usa y cuál encaja con el presupuesto de efectos.

Presenta un resumen breve de lo extraído y pide confirmación.

## 2. Preguntas esenciales (solo las no inferidas; en 2–3 tandas con AskUserQuestion)
1. Objetivo de la página (leads / llamadas / citas / venta) y acción principal.
2. ¿Tráfico de pago? (sí → sin fugas, `noindex`, CTA fijo).
3. Ticket medio (< 500 € / > 500 €).
4. Cliente ideal: quién es, dolor principal, deseo, objeción nº 1.
5. Diferenciación real y garantía/oferta (si existe).
6. Prueba social real: nº clientes, años, testimonios literales, logos, certificaciones.
7. Tú o usted, y qué NO debe aparecer.
8. Conversión: campos del formulario, ¿WhatsApp Business? (número) y qué ve el usuario tras enviar. A dónde van los leads (email, CRM, n8n) lo decide el Agente de Backend: anótalo en `HANDOFF.md` si el usuario lo menciona.
9. Ámbito: local (ciudad, dirección, horario) o nacional.
10. Analítica: GA4 / GTM / Meta Pixel IDs (públicos, no secretos).
11. ¿Necesita navegación de web completa o landing sin fugas?
12. Medios: ¿hay vídeo/fotos propias? Si no, propón el plan de vídeo (skill `landing-video`).
13. Si hay web de ejemplo: parecido, qué le gusta en concreto y qué no quiere de ella.
14. **Acabado de cada escena** (portada y cualquier imagen protagonista que haya que crear): **realista** (parece una foto), **3D estilizado** (volumen de juguete) o **ilustrado** (dibujo plano, trazo). Se pregunta **enseñando los tres**: `node herramientas/servir.mjs plantilla` → `/galeria/#acabado`. Con web de ejemplo, propón el suyo. Una escena puede ser realista y otra ilustrada, pero dentro de una página conviene uno solo. Va al brief → «Acabado de cada escena», con la vía (`.claude/referencias/03-3d/render-realista.md`, apartado 1).

## 3. Calibradores (aplícalos y anótalos en el brief)
- **Pago**: sin menú de fugas (salvo petición expresa), CTA visible siempre, formulario 3–4 campos, `noindex,nofollow`.
- **Ticket alto**: sección de proceso, casos con resultados, garantía, sin urgencia agresiva, sin exit-intent; ticket bajo: oferta directa, prueba social en volumen.
- **Local**: schema LocalBusiness, mapa, dirección/horario visibles, ciudad en H1/meta, WhatsApp si lo hay.
- **Prueba social escasa**: proceso detallado, garantía, trayectoria/certificaciones; nunca testimonios inventados.
- **Web existente**: respetar colores/fuentes de marca y elevar el nivel.

## 4. Inferencia por sector (punto de partida)
Consultoría/legal → confianza + experiencia · Salud → cercanía + resultados · Reformas → trabajos visibles + garantía · Restauración → ambiente + reservas · Inmobiliaria → portfolio + confianza · Formación → transformación · Tech/IA → ahorro de tiempo + demo · Estética → transformación + reserva. La dirección visual la decide la skill `landing-direccion-arte`.

## 5. Cierre
Rellena todas las secciones de `brief.md` y presenta la **síntesis** (objetivo, cliente ideal, tono, dirección de arte, efectos, secciones en orden, archivos a generar). No se genera código hasta que el usuario la apruebe.

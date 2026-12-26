---
name: landing-qa
description: Verifica una landing del kit antes de entregarla - validador estático, QA automático con Playwright en 375/390/768/1440 px (scroll horizontal, vídeos, 404, consola, táctil, textos pequeños, CTA visible) y revisión visual de capturas con el subagente director-arte. Úsala tras cualquier cambio en una landing y siempre antes de decir que está terminada o de empaquetarla.
---

# QA de landing

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: `pruebas-y-herramientas.md`.

## 1. Automático
```
node herramientas/validar-html.mjs clientes/<cliente>/<pagina>.html
node herramientas/qa.mjs clientes/<cliente>/<pagina>.html            # 4 viewports
node herramientas/qa.mjs clientes/<cliente>/<pagina>.html --solo=movil   # iteración rápida
node herramientas/e2e.mjs clientes/<cliente>/<pagina>.html          # menú, CTA, formularios (modo pruebas), cookies…
# Antes de entregar, también con el motor de Safari/iPhone (sin vídeo: el vídeo se revisa en Chromium y en un iPhone real)
node herramientas/qa.mjs clientes/<cliente>/<pagina>.html --webkit --secciones
node herramientas/e2e.mjs clientes/<cliente>/<pagina>.html --webkit
```
En un proyecto exportado, usa la ruta absoluta de `…\Clientes APPS\<c>\frontend\<pagina>.html`.
Salida en `herramientas/salida/<cliente>/<pagina>/`: `informe.html`, `informe.json`, `<viewport>-pliegue.png`, `<viewport>-completa.png`.

- **Errores (✗)**: bloquean la entrega. Corregir y repetir hasta 0.
- **Avisos (!)**: revisar uno a uno; los textos legales pequeños pueden marcarse con `data-qa-ignorar`.
- Si falla algo que el script no explica, abre la página con el MCP de Playwright para inspeccionarla.
- Si la web usa componentes de `assets/kit/` y se han tocado: `node herramientas/probar-componentes.mjs` (Chromium + WebKit, móvil, escritorio y movimiento reducido).

## 1b. Rendimiento (MCP `chrome-devtools`; obligatorio antes de entregar y tras añadir un efecto firma)
1. Sirve la web con `node herramientas/servir.mjs clientes/<c>` y ábrela con el MCP en `http://localhost:4173/<pagina>.html`.
2. Traza de carga (`performance_start_trace` con recarga): **LCP ≤ 2,5 s**, **CLS ≤ 0,1**. Revisa también qué recurso es el LCP: debe ser el poster o el titular, nunca un vídeo ni una secuencia.
3. Traza durante el scroll: inicia la traza, recorre la página con `evaluate_script` (scroll por tramos) y analiza. **Sin tareas largas de más de 50 ms** en las secciones con scrub, pin o canvas. Si las hay, reduce los fotogramas, el `scrub` o los efectos simultáneos.
4. Repite con la emulación de móvil (red 4G lenta + CPU ×4) del MCP.
5. Anota las cifras en `ESTADO-CLIENTE.md`. Si el servidor afecta al resultado (caché, compresión o cabeceras), pídeselo al backend en `HANDOFF.md`.

## 2. Visual (obligatorio)
1. Mira con Read `movil-375-pliegue.png`, `movil-375-completa.png` y `desktop-1440-pliegue.png`.
2. Lanza el subagente `director-arte` con la ruta de las capturas y el `brief.md`. Aplica sus correcciones y repite.
3. Para la seguridad del lado del cliente (XSS, secretos o URLs de backend en el HTML/JS) y el RGPD del formulario, lanza el subagente `revisor` sobre la página.
4. **Crítica de oficio** (web nueva o cambio visual grande): skill `impeccable` con `critique` (puntuación y prioridades) y `audit` (accesibilidad, rendimiento y responsive), sobre las mismas capturas. Lista final de `taste-skill` («¿parece hecha por IA?»). Si hay movimiento nuevo, `review-animations`. Aplica lo que no choque con el brief y repite el paso 2.

## 2b. Parecido con la referencia (solo si el brief dice «estilo fiel» o «réplica adaptada»)
Antes del `director-arte`: compara con la ficha (con `--acabado`, mirando si la referencia es foto y la tuya dibujo), corrige y repite, 3 vueltas como máximo; después decide el usuario (`.claude/referencias/01-diseno/replicar-referencia.md`, apartado 4).

## 3. Checklist final
- [ ] 0 errores en QA en los 4 viewports.
- [ ] Rendimiento (§1b): LCP ≤ 2,5 s, CLS ≤ 0,1 y sin tareas largas durante el scroll.
- [ ] Primer pantallazo móvil: titular legible, CTA visible, medio (vídeo/imagen) bien encuadrado con poster.
- [ ] Con referencia: comparación hecha y lo que quede distinto, justificado.
- [ ] Ninguna sección "vacía" mientras cargan animaciones (los reveals parten de contenido visible si JS falla).
- [ ] Formulario: RGPD, honeypot, validación en cliente, `data-endpoint` según `API_CONTRACT.md` (o pendiente en HANDOFF), **sin URLs de n8n ni claves**, redirección a gracias. `e2e.mjs` con 0 fallos.
- [ ] Menú (si hay) operable con teclado y Esc; sección activa marcada.
- [ ] `title`, meta description, OG, schema, un solo H1.
- [ ] `HANDOFF.md` actualizado (archivos, riesgos, impacto en Backend/n8n y qué debe probar el backend).

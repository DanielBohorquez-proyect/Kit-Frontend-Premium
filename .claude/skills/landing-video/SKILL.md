---
name: landing-video
description: Recomienda qué vídeos producir o generar con IA para una landing premium, los optimiza (MP4/WebM, versión móvil, poster, secuencias de frames) y los integra sin pantallas vacías ni encuadres rotos en móvil. Úsala siempre que una landing lleve vídeo, cuando el cliente aporte vídeos o GIFs, o cuando un vídeo "se ve mal", "no carga" o "queda raro en móvil".
---

# Vídeo en landings premium

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: `video-y-fotogramas.md`.

## 1. Qué vídeo recomendar (antes de producir)

| Sector / dirección | Vídeo hero (loop 6–12 s) | Vídeo de apoyo | Scroll-scrub (frames) |
|---|---|---|---|
| Consultoría / B2B | Equipo trabajando en contexto real, manos, pizarras, reuniones con luz natural; cámara lenta en travelling | Testimonio corto subtitulado (≤ 30 s, con controles) | No |
| Salud / residencias | Momentos humanos cálidos, luz suave, poco movimiento | Recorrido por instalaciones | No |
| IA / tecnología | Abstracto: partículas, interfaces, líneas de datos; fondo oscuro con zonas limpias para texto | Demo de producto en pantalla | Sí: objeto/dispositivo girando |
| Producto físico | Producto en macro con luz de estudio | Uso real | Sí: explosión/rotación del producto |
| Inmobiliaria / lujo | Dron lento, interiores con dolly | Tour | Opcional: recorrido de cámara continuo |
| Restauración / oficios | Proceso artesanal en primer plano | Ambiente | No |

**Especificaciones para encargar o generar con IA (Veo, Sora, Runway, Kling):**
- 8–12 s, **loop sin corte** (pedir "seamless loop", mismo encuadre inicio/fin), 24–30 fps, sin audio.
- **Sin texto ni logos quemados** (el texto va en HTML) y **sin marca de agua** (si la hay, se recorta con `--recorte=`).
- Movimiento de cámara **lento y continuo**; nada de cortes rápidos detrás de texto.
- Composición con **zona limpia** donde irá el titular (tercio izquierdo o inferior), contraste bajo en esa zona.
- Generar **dos encuadres**: 16:9 (desktop) y 9:16 o 4:5 (móvil), o uno 16:9 con el sujeto **centrado** para que el recorte central funcione.
- Para scroll-scrub: un único plano continuo (sin cortes), movimiento lineal, 3–6 s.
- **Escena realista con primer y último fotograma** (lugares, personas, ambientes): petición completa lista para pegar en `.claude/referencias/03-3d/render-realista.md`, apartado 6.
- Plantilla de prompt: *"[sujeto] in [entorno], [luz], slow cinematic dolly/pan, shallow depth of field, [paleta de marca], clean negative space on the left third for headline, no text, no logos, seamless loop, 16:9"*.

**Nunca GIF**: pesa 5–10× más que MP4, 256 colores y sin control de carga. Convertir siempre. Gemini/Veo exporta los GIF a 640 px y 10 fps: pedir siempre la descarga en **MP4** (720p/1080p, 24 fps). Los originales van en `assets/originales/`, nunca en `optimizado/`.
**Formatos**: entregar 16:9 (desktop/tablet apaisada/tablet vertical) y 9:16 (solo móvil vertical, `<source media="(orientation: portrait) and (max-width: 767px)">`). En hero: vídeo limpio arriba (logo + caras) y texto en la franja inferior; nunca el titular encima de las caras.

## 2. Optimizar (no toca los originales)

```
node herramientas/optimizar-media.mjs clientes/<cliente> --webm
node herramientas/optimizar-media.mjs clientes/<cliente> --recorte=W:H:X:Y --forzar   # quitar marca de agua (Veo la pone abajo a la derecha: en 1280x720 usar 1180:664:0:0)
node herramientas/optimizar-media.mjs clientes/<cliente> --bandas --forzar            # autodetectar bandas negras (no usar con fondos oscuros)
node herramientas/optimizar-media.mjs clientes/<cliente> --solo=video.mp4 --duracion=5 --bucle-suave --forzar   # recortar a 5 s con loop sin salto (fundido 0,6 s)
node herramientas/optimizar-media.mjs clientes/<cliente> --solo=clip.gif --interpolar=30 --escalar=2 --pingpong   # rescate de clips de baja calidad (solo provisional)
node herramientas/optimizar-media.mjs clientes/<cliente> --secuencia=video.mp4 --frames=120
```
Genera en `assets/optimizado/`: `-desktop.mp4`, `-movil.mp4` (4:5 si el original es horizontal), `-poster.jpg`, `-poster-movil.jpg`, `.webm` opcional, frames WebP y `medios.json` con dimensiones/orientación. **Mira siempre el poster con Read** antes de usarlo para comprobar encuadre, bandas y marcas de agua.

Objetivos de peso: hero desktop ≤ 2 MB, móvil ≤ 1 MB, poster ≤ 150 KB.

## 3. Integrar (patrón obligatorio)

```html
<div class="media-video">
<video data-video autoplay muted loop playsinline preload="metadata"
       poster="assets/optimizado/x-poster.jpg" data-poster-movil="assets/optimizado/x-poster-movil.jpg"
       aria-hidden="true">
  <source src="assets/optimizado/x-movil.mp4" type="video/mp4" media="(max-width: 767px)">
  <source src="assets/optimizado/x-desktop.webm" type="video/webm">
  <source src="assets/optimizado/x-desktop.mp4" type="video/mp4">
</video>
</div>
```
- `poster` SIEMPRE (evita la caja vacía), y `data-video` dentro de `.media-video`: sin ellos el JS del kit no lo gestiona.
- **La foto va ENCIMA del vídeo hasta que avanza** (la pone el JS del kit): en bajo consumo iOS no lo arranca y le pinta un botón de play que el CSS no quita. Detrás o de fondo no lo tapa.
- `object-fit: cover` + `object-position` elegido mirando el poster (p. ej. `50% 30%` para caras).
- JS del kit (`VideoManager` de la plantilla): cambia poster en móvil, reproduce solo en viewport (IntersectionObserver), pausa fuera, si `play()` falla deja la foto encima, reintenta y arranca al primer toque, al girar vuelve a elegir el `<source media>`, si fallan todos los formatos oculta el vídeo (queda el poster y el hueco no cambia), y con `prefers-reduced-motion` no reproduce.
- El preloader **nunca** espera a un vídeo. El hero debe verse con el poster desde el primer frame.
- Vídeo con texto encima: overlay degradado (no un velo plano al 60 %) solo en la zona del texto.
- Vídeo vertical en desktop: no a sangre; en tarjeta enmarcada (p. ej. columna derecha 4:5 o 9:16) junto al texto.

## 4. Scroll-scrub estilo Apple (secuencia de frames)

No arrastrar `video.currentTime` (va a saltos). Usa la skill **`landing-scroll-video`**: `--secuencia` genera los fotogramas de escritorio y móvil, y el componente probado `assets/kit/scroll-video` los dibuja en un canvas.
**Vídeos sin material del cliente:** además de la IA (Veo, Kling…), está el plugin **Lemo-Opuscar** (películas hechas con código, sin marca de agua). Úsalo solo si el brief pide vídeo y no hay material; el proyecto va en `clientes/<c>/_fuentes/` y la salida pasa por `optimizar-media`.

## 5. Verificación
`node herramientas/probar-movil.mjs <pagina>.html --solo=video` (bajo consumo, primer toque, giro, sin JS) sin fallos, y `node herramientas/qa.mjs <pagina>` debe dar 0 errores de vídeo (sin poster, readyState < 2, 404). Revisar las capturas `movil-375-pliegue.png` y `desktop-1440-pliegue.png`.

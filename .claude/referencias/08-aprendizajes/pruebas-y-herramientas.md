# Aprendizajes · pruebas, entorno y empaquetado

Leer antes de: escribir una prueba propia, usar WebKit, empaquetar para Netlify, exportar o editar archivos por lotes.

## Pruebas y capturas
- Revisar las capturas por sección (`--secciones`); la de página completa en móvil es demasiado alta.
- Con `file://` Chrome bloquea las fuentes locales: revisar con `servir.mjs`.
- **WebKit de Playwright en Windows** se cuelga con `<video>` (ni `load` ni capturas) y con `file://` bloquea fuentes: `qa.mjs --webkit` prueba sin vídeo y `e2e.mjs --webkit` sirve por http (4185). El vídeo, en Chromium y en un iPhone real. Su contraste puede medir a mitad de un cambio de fondo: confirmar con la captura.
- Playwright cuenta cada `evaluate` como un gesto del usuario (`navigator.userActivation`): para simular un `play()` rechazado, contar solo los toques reales (`isTrusted`). Y Chrome no dibuja el botón de play de iOS: se mide si el vídeo parado se ve, no se busca el botón.
- Un fallo puesto a propósito tiene que verse: si la prueba no lo caza, primero comprobar que de verdad rompe algo.
- No cambiar de rama mientras corre una auditoría (mide los archivos del disco).
- Páginas de prueba sin el JS de la web: `history.scrollRestoration='manual'` (si no, el móvil las abre a medias al recargar).
- Nota de una web animada: grabarla en marcha (un fotograma cada 0,3 s con su segundo) y dársela así al `director-arte`, no capturas sueltas.
- `playwright-cli` (`npm i -g @playwright/cli@0.1.26`) deja `.playwright-cli/` en la carpeta actual (ignorada por Git).

## Medir el movimiento de una web
- `document.getAnimations()` solo ve CSS y WAAPI: GSAP cambia el estilo en cada fotograma y hay que apuntarlo con un `MutationObserver`. GSAP escribe `translate3d` mientras anima y `translate` al acabar: comparar por eje, no por cantidad de números.
- Una foto hecha de varios trozos con scroll repite lo que lleva parallax: para secciones de hasta dos pantallas, una sola foto desde su final.
- El aviso de cookies de una web ajena se oculta por su contenido (muchos no llevan «cookie» en la clase); no se pulsa nada.
- «Executable doesn't exist» en Playwright: otra herramienta con otra versión borró el navegador del kit → `node herramientas/node_modules/playwright/cli.js install chromium` (y `webkit` para las pruebas de Safari).

## Herramientas y edición
- La herramienta Bash a veces pierde las barras invertidas de heredocs y `node -e`: regex nuevas con Edit/Write, y comprobar con `node --check` + prueba real.
- En reemplazos con node, `s.replace(a, b)` convierte el `$$` de b en `$`: usar `indexOf` + `slice`. Nunca `cat > archivo` sin entrada.
- PowerShell 5.1: en reemplazos por lotes, verificar cada cambio; `.NET` usa otro directorio actual → rutas absolutas. Al reescribir archivos con tildes, usar Write (Get-Content/Set-Content corrompen UTF-8).
- El hook `guardia-frontend` también bloquea un comando cuyo TEXTO nombre la carpeta del backend, aunque no escriba en ella: esos textos, con Edit/Write.
- Los subagentes, hooks y skills nuevos se cargan **tras reiniciar la sesión**; mientras tanto, `general-purpose` con su archivo como instrucciones.

## Empaquetar y exportar
- Vista previa de Netlify (`empaquetar --vista-previa`): inyecta `APP_PRUEBAS=true` (modo pruebas, no envía nada).
- `empaquetar.mjs` sigue `data-*="assets/…"`, `{n}`, imports e importmap. Las rutas montadas por trozos en el JS (`${dir}/x.webp`) NO las ve: escribirlas enteras, y probar siempre el paquete servido, no la carpeta de trabajo.
- El plugin generado (`wp-export/`) y el paquete de n8n (`PARA-N8N*`) van a `/backend` (en disco; zip y plugin fuera de git). Nunca añadir carpetas a «no copiar»: `--mover` borra el origen.
- Web que sustituye a otra: el mapa de URL antiguas → nuevas va en `_fuentes/redirecciones.txt` (lo implementa el backend). Nada de enlaces a la web antigua.
- **En producción, sin CDN:** las mismas versiones en `frontend/assets/vendor/<lib>/<versión>/` (seguridad y RGPD), comprobadas byte a byte contra un 2.º CDN.

## Formularios (navegador)
- Solo hablan con el endpoint interno (`data-endpoint`); en localhost/127.0.0.1/`file:` → modo pruebas (payload en consola y `window.__kitEnvios`).
- Rutas JS con `ruta('x.html')` (las inyecta el backend); `?formularios=off` simula el modo `preview` («Muy pronto»).

## Medir tiempos y fluidez
- `probar-referencia.mjs` y cualquier medida de fluidez van solas: con un render u otra prueba en paralelo dan fallos falsos («copia idéntica: 14 px → 27 px»).
- Chrome baja a un fotograma por segundo si su ventana queda tapada: lanzarlo con `--disable-backgrounding-occluded-windows --disable-features=CalculateNativeWinOcclusion`.

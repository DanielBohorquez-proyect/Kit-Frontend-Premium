# Qué fallo vigila cada prueba

Leer antes de arreglar un fallo visual que ya había salido, y al decidir si un fallo merece prueba. Las vigilancias se prueban con `node herramientas/probar-vigilancia.mjs`: pone cada fallo a propósito y comprueba que se caza.

**Norma:** un fallo visual que aparece por segunda vez se arregla **con** su prueba, y la prueba se ve fallar **antes** del arreglo (pasos en la skill `landing-auditoria-visual`). Con prueba, los que se repiten o rompen la web; el resto se queda en su guía.

## Ya los vigila una prueba
| Fallo | Dónde |
|---|---|
| Vídeo parado con el botón de play (bajo consumo, «Reducir movimiento», foto detrás del vídeo) · se repitió 4 días | `probar-movil` (con vídeo de verdad) · `auditoria-visual`: `video-boton-play`, `video-sin-reintento` |
| Vídeo que no arranca al primer toque, o que al girar sigue con el archivo del otro formato · se repitió | `probar-movil` |
| Portada sin textos si el JS no llega (mala cobertura, Instagram) | `probar-movil` |
| Página en blanco mientras tarda un archivo que casi nadie usa (`diagnostico.js` en el `<head>`) | `probar-vigilancia`: `sana` y `panel-bloquea` |
| Al girar se pierde el sitio · se repitió | `auditoria-visual`: `giro-pierde-sitio` · `probar-movil` |
| Botón o enlace tapado por otra capa (fondo fijo sobre el pie, sección solapada) | `auditoria-visual`: `boton-tapado` · `e2e` (los que pulsa) |
| La página retrocede sola al bajar con el dedo; pantalla de carga de más de 6 s | `probar-movil` · `e2e` |
| Títulos de demasiadas líneas o con una palabra suelta · se repitió | `auditoria-visual`: `titulo-*`, `split-revertido` |
| Portada que no cabe con las barras del navegador · se repitió | `auditoria-visual`: `portada-no-cabe` |
| Página que se abre a medias desde el pie; ancla que no llega · se repitió | `auditoria-visual`: `pie-no-abre-arriba`, `ancla-*` |
| Barra de Safari de otro color, cabecera que parpadea · se repitió | `auditoria-visual`: `cabecera-*` |
| Anillos y trazos que saltan o se redibujan · se repitió | `auditoria-visual`: `trazo-*`, `animacion-se-reinicia` |
| Scroll horizontal, texto recortado, solapes, foto redonda en Safari | `auditoria-visual` |
| Contraste con fondos que cambian; vídeo roto, sin póster o 404 | `qa` · `validar-html` |
| Apariciones, contadores, secuencias con scroll, `[hidden]` que se ve, formularios | `probar-componentes` · `e2e` |
| Rutas que faltan en el paquete | `empaquetar` (avisa) |

## Se podrían vigilar (salieron una vez: solo si vuelven)
- Letra grande del sistema (Instagram): repetir la auditoría con la letra al 140 %.
- JS que llega tarde y devuelve la página arriba: `probar-movil` con los scripts retrasados 8 s.
- Aviso flotante que bloquea el scroll encima de él: rueda y dedo sobre cada elemento fijo.
- `webglcontextlost`: forzarlo con `WEBGL_lose_context` y mirar la foto de respaldo.
- `filter` animado o capa a pantalla completa encima de un lienzo: buscarlo en los estilos calculados.

## Solo se ven en un aparato de verdad
Van en `lista-apple.txt` (sale con la vista previa) y se miran con `#diagnostico`:
- que iOS arranque o no el vídeo de verdad, y el archivo que elige al **recargar** en vertical;
- la vibración con la inercia de iOS y la tira sin pintar al esconderse la barra del navegador;
- el tinte real de la barra de Safari y los cortes de línea exactos de sus fuentes;
- los tirones y la memoria de la tarjeta gráfica del aparato.

Los fallos de dibujo y de criterio (fondo blando, pliegues, grano, cámara) no los ve ninguna prueba: capturas y `director-arte`.

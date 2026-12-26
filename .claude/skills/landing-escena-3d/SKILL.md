---
name: landing-escena-3d
description: Monta en una landing las plantillas 3D y de efectos del kit cambiando solo fotos, textos y colores - portátil 3D que se abre con el scroll, foto viva (la cámara entra en una foto y cambia la hora del día), hojas de informe en abanico, logo de metal, partículas, imagen líquida, objeto realista renderizado (parece foto) que se enciende y se acerca con el scroll, y pantalla de carga con tope. Dice qué fotos hacen falta, qué se cambia y qué no se toca. Úsala cuando pidan «algo 3D», «que se abra un portátil», «entrar en la foto», «de noche a día», «efecto premium», «que parezca una foto», «realista, no dibujado», «quiero algo así, animado, en la portada», o al usar un componente de assets/kit que cite esta skill.
---

# Plantillas 3D y de efectos

**Míralas primero:** `node herramientas/servir.mjs plantilla` → http://localhost:4173/galeria/ (cada página acaba con «Qué se cambia»). Cada una lleva su marcado y todas sus opciones en la cabecera de su `.js` o `.css`: léela, no la adivines.

## Elegir
Una por web, dos como mucho, y nunca dos escenas 3D en la misma página. Que cuente el negocio; si solo adorna, no va.

| Plantilla | Va bien en | Material que hay que pedir | Coste | Archivos |
|---|---|---|---|---|
| **Escena realista** | producto, decoración, cerámica, joyería, bodegones | el objeto (medidas y fotos) para hacerlo en 3D | medio (render propio, sin WebGL) | `scroll-video` + `herramientas/render/` · guía `03-3d/render-realista.md` |
| Portátil 3D | software, apps, servicios digitales | captura o vídeo de la aplicación + logo SVG | medio | `tactil.js`, `portatil-3d` |
| Foto viva | hoteles, inmobiliarias, restaurantes, despachos | 1 foto grande; mejor la misma de noche y de día | bajo | `tactil.js`, `foto-viva` |
| Hojas de informe | consultoras, asesorías, formación | solo textos cortos | muy bajo | `hojas` |
| Vídeo con scroll | producto, industria, obra | vídeo de un plano, 4-8 s | medio (2-6 MB) | skill `landing-scroll-video` |
| Imagen viva | moda, bodegas, gastronomía | 1 foto o vídeo | medio | `imagen-viva` + Three.js |
| Logo de metal | tecnología, motor, eventos | logo SVG de formas simples | alto | `metal-3d` + Three.js |
| Partículas | tecnología, datos | nada, o el logo | alto | `escena-3d` + Three.js |

Si la foto necesita volumen real (objetos que se separan, cruzar a otra foto): `landing-foto-a-escena`.

## Montar
1. Copia el bloque HTML de la página de la galería. Los archivos ya están en `assets/kit/` (clientes antiguos: cópialos de `plantilla/assets/kit/`). Con Three.js, copia también `plantilla/assets/vendor/three/` y su import map.
2. `tactil.js` va antes que los demás. Ponlo también si la escena no lo exige: mantiene el sitio al girar la pantalla.
3. Cambia fotos, textos, tramos (`data-desde`/`data-hasta`) y colores.
4. Pantalla de carga (`carga.css/js`) **solo** si la escena está en la primera pantalla; la escena lleva entonces `data-carga`.
5. «Reducir movimiento»: por defecto queda la imagen fija. `data-reducido="ignorar"` si la dirección de arte decide que se mueva igual.

## Fotos
- **Foto viva, tamaño:** ancho ≥ ancho de pantalla × `data-zoom` (con zoom 2, unos 3.000 px); si no llega, baja el zoom antes que ampliar por IA.
- **Foto viva, dos horas:** mismo encuadre exacto. Si la de día se hace por IA, parte de la de noche, y comprueba que marcos y muebles no se mueven.
- **Foto viva, con profundidad:** la sala en WebP con el hueco de la ventana transparente y, aparte, lo que se ve fuera, al mismo tamaño. Los barrotes estorban al cruzarla: mejor un hueco limpio.
- **Portátil:** la captura, en proporción 1,49 (p. ej. 1600 × 1075) y con letra grande: en el móvil la pantalla mide unos 300 px.
- Nada de cifras ni pantallas inventadas que parezcan reales: «Datos de ejemplo».

## No se toca
- Medidas del modelo y cámaras de `portatil-3d.js`; el motor de `tactil.js`. El scroll nunca se retiene ni se corrige: en iOS vibra.
- Alto de las escenas: `100lvh` fijo con `KIT_TACTIL.alto()`; nunca `innerHeight`.
- `metal-3d` y `escena-3d`: la primera sección, de 1,5 pantallas o más; con menos, la primera forma sale ya deshecha.
- Nada de `filter` ni `backdrop-filter` encima de un lienzo.

## Comprobar
1. Captura en los 5 formatos, al principio, en medio y al final.
2. `node herramientas/probar-movil.mjs <pagina.html>` (dedo rápido, giro y móvil lento): 0 fallos.
3. Respaldo: con «Reducir movimiento» y sin JavaScript se entiende todo.
4. En un teléfono de verdad, abrir la web con `#diagnostico` al final y hacer una captura: aparato, vídeos, tirones y errores.

Guías: `08-aprendizajes/movil-y-scroll.md` y `webgl-y-gpu.md`. Si cambias una plantilla: arréglala en `plantilla/assets/kit/`, comprueba su página de la galería y después cópiala al cliente.

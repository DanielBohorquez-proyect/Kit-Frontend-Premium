---
name: landing-exportar
description: Vista previa para el cliente durante la revisión y CIERRE del proyecto - cuando el usuario confirma que la web está aprobada al 100 % por el cliente, la exporta a "Clientes APPS\<cliente>\" como repositorio Git con /frontend y /backend separados. Úsala cuando pidan enseñar la web al cliente, "publicar", "pasar a producción", "exportar" o "cerrar" un cliente.
---

# Vista previa y cierre

> Antes de empezar, lee en `.claude/referencias/08-aprendizajes/`: `pruebas-y-herramientas.md`.

## A. Durante el diseño y la revisión (trabajo normal en el kit)
Vista previa para el cliente (Netlify Drop, sin envíos, `noindex`), **solo si el usuario la pide**:
```
node herramientas/empaquetar.mjs clientes/<c>/<pagina>.html --vista-previa=clientes/<c>/PARA-NETLIFY/web [--enlace=https://…]
```
Al lado deja `PARA-NETLIFY/lista-apple.txt`: 8 pasos de 2 minutos para un iPhone o iPad de verdad, listos para pegar en WhatsApp. **Dásela al usuario con el enlace** (la siguiente vez el enlace se recuerda) y pide que la pase alguien con iPhone antes de enseñar la web. Si algo falla, manda una captura de la web con `#diagnostico` al final.
El despliegue real NO es tarea de este agente: `main` del repo de producción despliega en WordPress y lo gestiona el backend.

## B. Cierre: SOLO con la confirmación explícita del usuario
Requisitos (si falta alguno, **no exportes**):
1. El usuario dice que el cliente ha aprobado la web **al 100 %** y que está lista para producción.
2. QA completo de todas las páginas: `validar-html` (0 errores), `qa.mjs` (0 errores), `e2e.mjs` y la aprobación de `director-arte`.
3. `HANDOFF.md` al día (y `API_CONTRACT.md`, si el backend ya lo ha definido).

Pasos:
1. Ver qué irá a cada sitio, sin escribir nada:
   ```
   node herramientas/exportar-proyecto.mjs clientes/<c> --seco
   ```
   - `/frontend`: páginas, parciales, fuentes de las páginas, `assets/` y documentos del cliente.
   - `/backend`: `_wp/`, `_fuentes/n8n/`, correos y `.env.example`.
   - Raíz: `HANDOFF.md` y `API_CONTRACT.md`.
   - No se copian (se regeneran): `wp-export/`, `PARA-N8N*` y `PARA-NETLIFY/`.
   - Enséñale el resumen al usuario.
2. Con su OK: `node herramientas/exportar-proyecto.mjs clientes/<c> --mover`.
   - Crea `Clientes APPS\<c>\` (carpeta hermana del kit) con `git init -b main`, un primer commit y la rama `feat/frontend-inicial`.
   - Comprueba que cada archivo se ha copiado con el mismo tamaño.
   - Solo entonces sustituye la carpeta del kit por `MOVIDO.md`.
   - Se niega si el destino ya existe: la exportación se hace una sola vez.
3. Verifica en el destino: `qa.mjs` y `e2e.mjs` sobre `…\<c>\frontend\<pagina>.html` (las herramientas del kit aceptan rutas absolutas).
4. Actualiza `HANDOFF.md` (raíz del repo) con la entrada del cierre y el siguiente paso para el backend (añadir su parte en `/backend`, el remoto de GitHub, la protección de rama en `main` y la CI). Actualiza también `ESTADO_PROYECTO.md` del kit.
5. Recomienda al usuario que, al crear el remoto, active en GitHub la **protección de rama en `main`** (PR obligatorio).

## C. Después del cierre (proyecto exportado)
- Escribo **solo** en `\<c>\frontend\**` y en `\<c>\HANDOFF.md`. **Prohibido:** `/backend`, `.github/`, `*.php`, `API_CONTRACT.md` y la configuración de despliegue. El hook `guardia-frontend.mjs` lo bloquea.
- Git: `git -C "<repo>" switch -c feat/frontend-<tema>` (o `fix/frontend-…`) → commits pequeños y claros → `git push -u origin <esa rama>`. **Nunca** un push a `main` (despliega en WordPress) ni con `--force`. El usuario revisa el Pull Request.
- Tras cada cambio: las pruebas de frontend (`validar-html`, `qa`, `e2e`) y `HANDOFF.md` con sus 4 puntos, diciendo al backend qué debe probar.

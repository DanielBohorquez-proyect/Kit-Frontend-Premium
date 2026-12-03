# Kit Generador de Landings Premium — Guía de uso

Abre **siempre esta carpeta** (`Agente de FRONTEND`) en VS Code con Claude Code y escribe cualquier cosa: Claude te preguntará para qué cliente trabajas. El funcionamiento técnico está en `CLAUDE.md`; aquí solo lo que necesitas como usuario.

## Instalación (una sola vez)
1. Node.js 20+ instalado.
2. Herramientas del kit:
   ```
   npm --prefix herramientas install
   npx --prefix herramientas playwright install chromium
   ```
3. Excluye `herramientas/node_modules` de OneDrive (clic derecho → "Liberar espacio" no basta; mejor mover el kit fuera de OneDrive o pausar la sincronización de esa carpeta).
4. Plugins globales: **Ponytail** (`claude plugin install ponytail@ponytail --scope user`) y **Agent Reach** (`uv tool install https://github.com/Panniantong/Agent-Reach/releases/latest/download/agent-reach.zip`; no desde PyPI).

## Quién hace qué
Este kit es el **Agente de Frontend**: diseño, maquetación, animación y formularios en el navegador. El servidor, los envíos, n8n, los correos y el despliegue son del **Agente de Backend** y del **Agente de n8n**. Se coordinan con `HANDOFF.md` (qué se ha cambiado y qué hay que probar) y `API_CONTRACT.md` (qué envía cada formulario), en la carpeta de cada cliente. Lo que antes hacía este kit de backend está en `_traspaso-backend/`.

## Cliente nuevo
1. Dile a Claude el nombre del cliente (o ejecuta `node herramientas/nuevo-cliente.mjs NOMBRE`).
2. Mete en `clientes/landing-NOMBRE/`: `client-original.html` (su web guardada, opcional), y en `assets/` el logo, fotos y vídeos.
3. Claude analiza lo que hay, te hace solo las preguntas que faltan y te presenta un resumen para aprobar.
4. Propone la dirección de arte y el plan de vídeo, genera la landing, la verifica en móvil/tablet/escritorio y te la abre.

## Qué recibes
- `landing.html` (o `landing-v2.html` en rediseños) + `gracias.html`.
- Informe de QA con capturas en `herramientas/salida/<cliente>/<pagina>/informe.html`.
- Medios optimizados en `assets/optimizado/` (tus originales no se tocan).

## Vídeos: cómo conseguir que se vean premium
- Pide/genera clips de 8–12 s en bucle, sin texto, sin logos y sin marca de agua, con movimiento de cámara lento.
- Mejor dos encuadres: horizontal 16:9 (ordenador) y vertical 9:16 o 4:5 (móvil). Si solo hay uno, que el sujeto esté centrado.
- Nunca GIF. Claude los convierte y genera la imagen de portada (poster) para que nunca se vea una caja vacía.

## Formularios y leads
El formulario valida los datos en el navegador y los envía **solo** al endpoint interno de la web, el que figura en `API_CONTRACT.md`. Qué pasa después (n8n, CRM, correos) lo monta el Agente de Backend. Sin contrato, el formulario funciona en **modo pruebas** en tu ordenador y en la vista previa: no envía nada. Publicado sin endpoint, avisa de que no se ha podido enviar (nunca finge que ha llegado).

## Vista previa y paso a producción
- **Durante la revisión con el cliente:** pide "vista previa de <cliente>" (carpeta para Netlify Drop, sin envíos).
- **Cuando el cliente apruebe la web al 100 %**, dilo explícitamente: Claude la mueve a `Clientes APPS\<cliente>\` (carpeta junto al kit), como repositorio Git con `/frontend` y `/backend`.
- **Desde entonces**, Claude solo cambia `/frontend`, siempre en una rama `feat/frontend-…` o `fix/frontend-…` con su Pull Request. **Nunca hace push a `main`**, que despliega en WordPress.
- Recomendación: en GitHub, activa la protección de rama en `main`.

## Ajustes habituales
> "Cambia el color principal a verde oscuro" · "El precio del básico es 99 €" · "Añade preguntas frecuentes" · "Haz una v3 más editorial"

## Preguntas frecuentes
- **¿Funciona sin servidor?** Sí, para verla. Para que los leads lleguen hace falta el endpoint del backend (`API_CONTRACT.md`).
- **¿Puedo retomar un cliente?** Sí: todo queda en `brief.md` y en sus archivos.
- **¿Y si no hay fotos o vídeos?** Claude propone qué producir (o prompts para generarlos con IA) y deja huecos señalizados.

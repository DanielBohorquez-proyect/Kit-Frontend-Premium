---
name: landing-formularios
description: Formularios de una landing o web del kit en el lado del CLIENTE - maquetación accesible, validación básica en el navegador, RGPD, honeypot y envío SOLO al endpoint interno definido en API_CONTRACT.md (nunca a webhooks de n8n ni con claves). Úsala al crear o cambiar un formulario, al añadir o quitar campos, o cuando pidan "conectar el formulario" o "los leads".
---

# Formularios (solo frontend)

El destino de los datos (n8n, CRM, correos, Calendly, Brevo…) **no es tarea de este agente**: lo decide e implementa el Agente de Backend detrás del endpoint interno. Aquí solo se construye el formulario y se valida en el navegador.

## Antes de empezar
1. Lee `HANDOFF.md` y `API_CONTRACT.md` del proyecto (en el kit: `clientes/<c>/`; exportado: la raíz del repo). El contrato dice la **base del API**, los **tipos** (`lead`, `suscripcion`…) y los **campos** con su nombre exacto.
2. ¿No hay contrato? Construye el formulario igual con `data-endpoint="<tipo>"` y queda en **modo pruebas** (no envía nada). Anótalo en HANDOFF como pendiente para el backend, con los campos que propones.

## Reglas
- `<form data-endpoint="<tipo del contrato>" data-gracias="gracias.html" novalidate>`. La base la inyecta el backend (`window.APP_API`) o va en `<body data-api="…">` según el contrato.
- **PROHIBIDO** escribir en el HTML o el JS: URLs de webhooks de n8n, dominios del servidor n8n, API keys, tokens, `Authorization`, credenciales SMTP, IDs privados de Brevo, Drive o Calendly. `validar-html.mjs` lo marca como error.
- **Validación en el cliente** (comodidad, no seguridad: la de verdad la hace el backend):
  - `required` con su mensaje; email con formato; teléfono con ≥ 9 cifras.
  - `.campo.is-error` + `aria-invalid` + `.campo__error` con `aria-live`; foco en el primer error.
  - `maxlength` razonables, `autocomplete` e `inputmode` correctos.
- **RGPD:**
  - Checkbox `name="rgpd"` sin marcar; el botón queda deshabilitado hasta marcarlo.
  - Enlace a la privacidad (responsable, finalidad, base legal, destinatarios, derechos, conservación).
  - Las casillas comerciales van aparte y son opcionales (nunca de menos de 12 px).
- **Antispam:** honeypot `web_site` oculto (`tabindex="-1"`, `autocomplete="off"`) y `t_form` (milisegundos desde que se cargó la página).
- **Modo pruebas** en localhost, 127.0.0.1, `file:` o con `window.APP_PRUEBAS`: el payload va a la consola y a `window.__kitEnvios`. Las pruebas, solo con datos ficticios.
- **Publicada sin base (`APP_API` / `data-api`) o sin `data-endpoint`:** el formulario muestra el error de envío; nunca finge un envío ni redirige a gracias (así no se pierden leads en silencio).
- El JS de referencia es el bloque «Formularios» de `plantilla/base.html`.

## Si cambias campos
Cualquier campo nuevo, renombrado, eliminado, o que pase a ser obligatorio, **afecta al backend y a n8n**:
1. Comprueba que coincide con `API_CONTRACT.md`. Si no, no inventes: propón el cambio en HANDOFF.
2. En HANDOFF, punto 3 «Impacto en Backend o n8n»: el campo, el tipo, si es obligatorio y en qué formulario está. En el punto 4: qué debe probar el backend (un envío real con datos ficticios).

## Verificación
```
node herramientas/validar-html.mjs <página>     # 0 errores (sin webhooks ni claves, RGPD correcto)
node herramientas/e2e.mjs <página>              # validación, RGPD, envío en modo pruebas, redirección
```

---
name: whatsapp-flotante
description: Botón de WhatsApp flotante y sticky en la esquina inferior. En España es el canal de conversión más efectivo para negocios locales, especialmente desde anuncios. Aplicar cuando el negocio es local o tiene atención directa al cliente. El mensaje de WhatsApp se pre-rellena con contexto de la landing.
---

# WhatsApp Flotante

## Cuándo usar

- **Si el negocio es local** (Calibrador 3) — aplicar siempre
- Si el cliente atiende directamente a sus clientes (no automatizado)
- Sectores donde funciona especialmente: clínicas, reformas, abogados, restaurantes, estética, academia, deporte, eventos
- En móvil es especialmente crítico — el 70%+ del tráfico de anuncios llega desde móvil y prefiere WhatsApp al formulario

## Implementación completa

```html
<!-- Añadir al final del body, antes de los scripts -->
<a
  id="whatsapp-btn"
  class="whatsapp-float"
  href="https://wa.me/34XXXXXXXXX?text=Hola%2C%20he%20visto%20vuestra%20web%20y%20me%20gustar%C3%ADa%20pedir%20m%C3%A1s%20informaci%C3%B3n."
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Contactar por WhatsApp"
>
  <svg class="whatsapp-float__icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
  <span class="whatsapp-float__label">¿Hablamos?</span>
</a>
```

```css
.whatsapp-float {
  position: fixed;
  bottom: 1.75rem;
  right: 1.75rem;
  z-index: 9990;

  display: flex;
  align-items: center;
  gap: 0.6rem;

  background: #25D366;
  color: white;
  text-decoration: none;
  border-radius: 50px;
  padding: 0.75rem 1.25rem 0.75rem 0.75rem;
  font-size: 0.9rem;
  font-weight: 600;
  box-shadow: 0 4px 20px rgba(37, 211, 102, 0.4);

  /* Entrada animada */
  opacity: 0;
  transform: translateY(20px) scale(0.8);
  animation: whatsapp-enter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 2s forwards;

  transition: transform 0.2s ease, box-shadow 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

@keyframes whatsapp-enter {
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.whatsapp-float:hover {
  transform: translateY(-3px) scale(1.05);
  box-shadow: 0 8px 30px rgba(37, 211, 102, 0.5);
}

.whatsapp-float__icon {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
}

/* En móvil: solo el icono, sin texto */
@media (max-width: 480px) {
  .whatsapp-float {
    padding: 0.8rem;
    border-radius: 50%;
    bottom: 1.25rem;
    right: 1.25rem;
  }

  .whatsapp-float__label {
    display: none;
  }
}
```

## Mensaje pre-rellenado por sector

El mensaje de WhatsApp debe personalizarse para que el usuario llegue con contexto:

```javascript
// Generar la URL de WhatsApp con mensaje contextualizado
function buildWhatsAppURL(phone, businessName, service = '') {
  const messages = {
    clinica:       `Hola, he visto la web de ${businessName} y me gustaría pedir cita. ¿Tienen disponibilidad?`,
    reforma:       `Hola, he visto la web de ${businessName}. Me gustaría pedir presupuesto para una reforma.`,
    abogado:       `Hola, he visto la web de ${businessName}. Necesito asesoramiento jurídico. ¿Podemos hablar?`,
    restaurante:   `Hola, me gustaría hacer una reserva en ${businessName}. ¿Tienen mesa disponible?`,
    estetica:      `Hola, he visto la web de ${businessName} y me gustaría reservar un tratamiento.`,
    general:       `Hola, he visto vuestra web y me gustaría obtener más información sobre vuestros servicios.`,
  };

  const msg = messages[service] || messages.general;
  const encoded = encodeURIComponent(msg);
  const cleanPhone = phone.replace(/[\s+\-()]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

// Aplicar al botón
const waBtn = document.getElementById('whatsapp-btn');
if (waBtn) {
  waBtn.href = buildWhatsAppURL('34XXXXXXXXX', 'NombreNegocio', 'general');
}
```

## Efecto de pulso para llamar la atención

```css
/* Anillo que pulsa alrededor del botón */
.whatsapp-float::before {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50px;
  border: 2px solid #25D366;
  opacity: 0;
  animation: whatsapp-pulse 2.5s ease-out 3s infinite;
}

@keyframes whatsapp-pulse {
  0%   { transform: scale(1);    opacity: 0.7; }
  100% { transform: scale(1.15); opacity: 0; }
}
```

## Tracking de clics

```javascript
document.getElementById('whatsapp-btn')?.addEventListener('click', () => {
  // Google Analytics 4
  if (typeof gtag !== 'undefined') {
    gtag('event', 'whatsapp_click', {
      'event_category': 'conversion',
      'event_label': 'whatsapp_float',
    });
  }

  // Facebook Pixel
  if (typeof fbq !== 'undefined') {
    fbq('track', 'Contact', { content_name: 'whatsapp_float' });
  }
});
```

## Posicionamiento si hay CTA sticky

Si la landing tiene un botón CTA sticky en la parte inferior, el WhatsApp se mueve para no solapar:

```css
/* Si hay barra CTA sticky bottom */
@media (max-width: 768px) {
  .whatsapp-float {
    bottom: calc(var(--sticky-cta-height, 70px) + 1rem);
  }
}
```

## Reglas

- ✅ El número de teléfono debe incluir el prefijo internacional: `34XXXXXXXXX` para España
- ✅ Mensaje pre-rellenado siempre — el usuario no debe escribir desde cero
- ✅ `rel="noopener noreferrer"` en el enlace
- ✅ `target="_blank"` para abrir WhatsApp en otra pestaña
- ✅ Tracking de clics para medir conversión
- ✅ Animación de entrada retrasada 2s — no interrumpir la primera lectura del hero
- ❌ Nunca solapar con otros botones flotantes (scroll-to-top, social proof toasts)
- ❌ No poner en `gracias.html` — la conversión ya ocurrió

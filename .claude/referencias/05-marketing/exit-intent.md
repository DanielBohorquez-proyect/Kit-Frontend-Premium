---
name: exit-intent
description: Popup que aparece cuando el usuario intenta abandonar la página (mueve el cursor hacia la barra de navegación en desktop, o hace scroll rápido hacia arriba en móvil). Recupera entre un 5-15% de visitantes que iban a irse sin convertir. Especialmente crítico para tráfico de pago. Aplicar siempre.
---

# Exit Intent Popup

## Cuándo usar

- **Siempre** — en todas las landings
- Especialmente crítico en tráfico de pago (cada visita tiene coste)
- Mostrar solo UNA vez por sesión — nunca ser repetitivo ni molesto

## Qué ofrecer en el popup

Elegir según lo que tenga el cliente:
- **Descuento o promoción** — "Antes de irte: 10% de descuento hoy"
- **Consulta gratuita** — "¿Te vas con dudas? Consulta gratis sin compromiso"
- **Recurso descargable** — "Llévate nuestra guía gratuita"
- **Última oferta** — "¿Seguro? Solo quedan 3 plazas este mes"
- **Garantía reforzada** — "Sin riesgo: si no ves resultados, te devolvemos el dinero"

## Implementación completa

```html
<!-- Overlay y popup — añadir al final del body -->
<div id="exit-popup" class="exit-popup" role="dialog" aria-modal="true" aria-labelledby="exit-popup-title" aria-hidden="true">
  <div class="exit-popup__overlay"></div>
  <div class="exit-popup__box">
    <button class="exit-popup__close" aria-label="Cerrar">&times;</button>

    <div class="exit-popup__content">
      <!-- Personalizar según el cliente -->
      <p class="exit-popup__eyebrow">Espera un momento</p>
      <h2 class="exit-popup__title" id="exit-popup-title">¿Te vas sin saber el precio?</h2>
      <p class="exit-popup__text">
        Cuéntanos lo que necesitas y te damos presupuesto en menos de 24h.
        Sin compromiso, sin sorpresas.
      </p>

      <form class="exit-popup__form" id="exit-form">
        <input
          type="tel"
          name="telefono"
          placeholder="Tu teléfono"
          required
          autocomplete="tel"
          inputmode="tel"
          class="exit-popup__input"
        >
        <button type="submit" class="exit-popup__btn">
          Quiero mi presupuesto gratis
        </button>
        <label class="exit-popup__rgpd">
          <input type="checkbox" required name="rgpd-exit">
          <span>Acepto la <a href="#privacidad">Política de Privacidad</a></span>
        </label>
      </form>

      <p class="exit-popup__trust">
        Más de 200 empresas ya confían en nosotros
      </p>
    </div>
  </div>
</div>
```

```css
.exit-popup {
  position: fixed;
  inset: 0;
  z-index: 99990;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.35s ease, visibility 0.35s ease;
}

.exit-popup.is-open {
  opacity: 1;
  visibility: visible;
  pointer-events: all;
}

.exit-popup__overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  cursor: pointer;
}

.exit-popup__box {
  position: relative;
  z-index: 1;
  background: var(--color-bg);
  border-radius: var(--radius-lg, 1rem);
  padding: clamp(1.5rem, 5vw, 3rem);
  max-width: 520px;
  width: 100%;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.3);
  transform: scale(0.9) translateY(20px);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  border: 1px solid var(--color-border);
}

.exit-popup.is-open .exit-popup__box {
  transform: scale(1) translateY(0);
}

.exit-popup__close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 32px;
  height: 32px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 50%;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
  color: var(--color-text);
}

.exit-popup__close:hover { background: var(--color-border); }

.exit-popup__eyebrow {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-primary);
  font-weight: 700;
  margin-bottom: 0.5rem;
}

.exit-popup__title {
  font-size: clamp(1.4rem, 3vw, 1.9rem);
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 0.75rem;
}

.exit-popup__text {
  color: var(--color-muted);
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

.exit-popup__form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.exit-popup__input {
  padding: 0.9rem 1rem;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-sm, 0.5rem);
  font-size: 1rem;
  background: var(--color-surface);
  color: var(--color-text);
  min-height: 48px;
  outline: none;
  transition: border-color 0.2s ease;
}

.exit-popup__input:focus { border-color: var(--color-primary); }

.exit-popup__btn {
  padding: 0.9rem 1.5rem;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm, 0.5rem);
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  min-height: 52px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.exit-popup__btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
}

.exit-popup__rgpd {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.78rem;
  color: var(--color-muted);
  cursor: pointer;
}

.exit-popup__trust {
  margin-top: 1rem;
  font-size: 0.8rem;
  color: var(--color-muted);
  text-align: center;
}
```

```javascript
class ExitIntent {
  constructor() {
    this.popup = document.getElementById('exit-popup');
    if (!this.popup) return;

    // Clave para sessionStorage — mostrar solo una vez por sesión
    this.storageKey = 'exit_popup_shown';

    // No mostrar si ya se vio en esta sesión
    if (sessionStorage.getItem(this.storageKey)) return;

    // No mostrar antes de 5 segundos en la página
    setTimeout(() => this.attachListeners(), 5000);

    this.bindClose();
    this.bindForm();
  }

  attachListeners() {
    // Desktop: cursor sale por arriba de la ventana
    document.addEventListener('mouseleave', (e) => {
      if (e.clientY <= 0) this.show();
    }, { once: true });

    // Móvil: scroll rápido hacia arriba (intent de volver atrás)
    let lastScrollY = window.scrollY;
    let scrollTimer;
    window.addEventListener('scroll', () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const delta = lastScrollY - window.scrollY;
        // Scroll rápido hacia arriba de 100px+
        if (delta > 100 && window.scrollY > 300) {
          this.show();
        }
        lastScrollY = window.scrollY;
      }, 100);
    });
  }

  show() {
    if (sessionStorage.getItem(this.storageKey)) return;

    this.popup.classList.add('is-open');
    this.popup.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    sessionStorage.setItem(this.storageKey, '1');

    // Foco en el primer input para accesibilidad
    const firstInput = this.popup.querySelector('input:not([type="checkbox"])');
    if (firstInput) setTimeout(() => firstInput.focus(), 400);
  }

  hide() {
    this.popup.classList.remove('is-open');
    this.popup.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  bindClose() {
    // Botón cerrar
    this.popup.querySelector('.exit-popup__close')?.addEventListener('click', () => this.hide());

    // Click en overlay
    this.popup.querySelector('.exit-popup__overlay')?.addEventListener('click', () => this.hide());

    // Tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.popup.classList.contains('is-open')) this.hide();
    });
  }

  bindForm() {
    const form = document.getElementById('exit-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      // Reutilizar la misma lógica de envío del formulario principal
      // o redirigir a gracias.html tras el envío
      this.hide();
      window.location.href = 'gracias.html';
    });
  }
}

// Inicializar
new ExitIntent();
```

## Reglas

- ✅ `sessionStorage` para mostrar solo UNA vez por sesión
- ✅ Esperar mínimo 5 segundos antes de activar el detector
- ✅ El popup necesita su propio checkbox RGPD — es un formulario independiente
- ✅ Tecla Escape cierra el popup
- ✅ `aria-modal="true"` y gestión del foco para accesibilidad
- ❌ No usar `localStorage` — sería recordado para siempre, nunca volvería a aparecer
- ❌ No mostrar en la página `gracias.html`
- ❌ No bloquear el cierre — siempre debe poder cerrarse fácilmente

```javascript
// No mostrar el exit popup en gracias.html
if (window.location.pathname.includes('gracias')) {
  // no inicializar ExitIntent
}
```

---
name: micro-interactions
description: Pequeñas animaciones en cada elemento interactivo — botones, inputs, cards, iconos, enlaces. Lo que separa una landing que parece hecha por IA de una hecha por un estudio profesional. Aplicar SIEMPRE en todas las landings.
---

# Micro-interactions

## Cuándo usar

- **Siempre** — en todas las landings sin excepción
- Cada elemento interactivo debe dar feedback visual al usuario
- Son invisibles cuando funcionan bien, pero su ausencia se nota

## Botones — estados hover, active y focus

```css
/* Botón CTA principal */
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.9em 2em;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius);
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;

  /* Evita parpadeo en mobile */
  -webkit-tap-highlight-color: transparent;
}

/* Hover: sube y añade sombra */
.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  background: var(--color-primary-hover); /* ligeramente más claro/oscuro */
}

/* Active: baja al hacer clic */
.btn-primary:active {
  transform: translateY(0px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* Focus visible para accesibilidad */
.btn-primary:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}

/* Efecto ripple al hacer clic */
.btn-primary::after {
  content: '';
  position: absolute;
  inset: 0;
  background: white;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.btn-primary:active::after {
  opacity: 0.15;
}
```

```css
/* Botón secundario / outline */
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.85em 1.8em;
  background: transparent;
  color: var(--color-primary);
  border: 1.5px solid var(--color-primary);
  border-radius: var(--radius);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.25s ease,
    color 0.25s ease,
    transform 0.2s ease;
}

.btn-secondary:hover {
  background: var(--color-primary);
  color: white;
  transform: translateY(-2px);
}

.btn-secondary:active {
  transform: translateY(0);
}
```

## Botón con flecha animada

```css
.btn-arrow {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
}

.btn-arrow .arrow-icon {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.btn-arrow:hover .arrow-icon {
  transform: translateX(5px);
}
```

## Inputs y formularios

```css
.form-group {
  position: relative;
  margin-bottom: 1.5rem;
}

/* Label flotante */
.form-label {
  position: absolute;
  top: 50%;
  left: 1rem;
  transform: translateY(-50%);
  font-size: 0.95rem;
  color: var(--color-muted);
  pointer-events: none;
  transition:
    top 0.2s ease,
    font-size 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
  background: var(--color-bg);
  padding: 0 0.25rem;
}

.form-input {
  width: 100%;
  padding: 1rem;
  font-size: 1rem;
  background: transparent;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
  outline: none;
  min-height: 48px; /* touch target */
}

/* Focus: borde coloreado + brillo sutil */
.form-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.12);
}

/* Label sube al hacer focus o cuando tiene valor */
.form-input:focus + .form-label,
.form-input:not(:placeholder-shown) + .form-label {
  top: 0;
  font-size: 0.78rem;
  color: var(--color-primary);
  transform: translateY(-50%);
}

/* Estado válido */
.form-input:valid:not(:placeholder-shown) {
  border-color: var(--color-success, #22c55e);
}

/* Estado error */
.form-input.is-error {
  border-color: var(--color-error, #ef4444);
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.12);
  animation: shake 0.4s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}
```

## Cards — hover lift

```css
.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 2rem;
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease,
    border-color 0.3s ease;
  cursor: default;
}

.card:hover {
  transform: translateY(-6px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  border-color: var(--color-primary);
}

/* Icono dentro de la card se anima en hover */
.card__icon {
  width: 48px;
  height: 48px;
  color: var(--color-primary);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.card:hover .card__icon {
  transform: scale(1.2) rotate(-5deg);
}
```

## Links — underline animado

```css
.link-animated {
  display: inline;
  text-decoration: none;
  color: var(--color-primary);
  background-image: linear-gradient(currentColor, currentColor);
  background-position: 0% 100%;
  background-repeat: no-repeat;
  background-size: 0% 1.5px;
  transition: background-size 0.3s ease;
}

.link-animated:hover {
  background-size: 100% 1.5px;
}
```

## Checkbox RGPD — micro-interaction

```css
.rgpd-label {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  cursor: pointer;
  user-select: none;
}

/* Ocultar checkbox nativo */
.rgpd-label input[type="checkbox"] {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

/* Checkbox custom */
.rgpd-label::before {
  content: '';
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border: 1.5px solid var(--color-border);
  border-radius: 4px;
  background: transparent;
  transition:
    border-color 0.2s ease,
    background 0.2s ease;
  margin-top: 2px;
}

.rgpd-label:has(input:checked)::before {
  background: var(--color-primary);
  border-color: var(--color-primary);
  /* Checkmark via background-image */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 10'%3E%3Cpath d='M1 5l3.5 3.5L11 1' stroke='white' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: center;
  background-size: 12px;
}
```

## Icono de carga en botón de envío

```javascript
const form = document.querySelector('.contact-form');
const submitBtn = form.querySelector('button[type="submit"]');

form.addEventListener('submit', (e) => {
  submitBtn.disabled = true;
  submitBtn.innerHTML = `
    <svg class="spin" width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.3"/>
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    </svg>
    Enviando...
  `;
});
```

```css
@keyframes spin {
  to { transform: rotate(360deg); }
}
.spin {
  animation: spin 0.8s linear infinite;
}
```

## Menú de navegación — indicador activo

```css
.nav-link {
  position: relative;
  color: var(--color-text);
  text-decoration: none;
  padding: 0.25rem 0;
  transition: color 0.2s ease;
}

.nav-link::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 0;
  height: 2px;
  background: var(--color-primary);
  transition: width 0.3s ease;
}

.nav-link:hover,
.nav-link.is-active {
  color: var(--color-primary);
}

.nav-link:hover::after,
.nav-link.is-active::after {
  width: 100%;
}
```

## Scroll to top — botón flotante

```javascript
const scrollTopBtn = document.querySelector('.scroll-top');

window.addEventListener('scroll', () => {
  if (window.scrollY > 500) {
    scrollTopBtn.classList.add('is-visible');
  } else {
    scrollTopBtn.classList.remove('is-visible');
  }
});

scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
```

```css
.scroll-top {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  width: 44px;
  height: 44px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: translateY(10px);
  transition: opacity 0.3s ease, transform 0.3s ease;
  z-index: 100;
}

.scroll-top.is-visible {
  opacity: 1;
  transform: translateY(0);
}
```

## Reglas

- Todas las transiciones: entre 0.15s y 0.35s — más rápidas se notan bruscas, más lentas frenan al usuario
- Usar `cubic-bezier(0.34, 1.56, 0.64, 1)` para efectos con rebote (iconos, badges)
- Usar `ease` o `power3.out` para movimientos de posición (cards, botones)
- Nunca animar `width` o `height` directamente — usar `transform: scale()` para rendimiento
- `will-change: transform` solo en elementos que SEGURO se van a animar
- `prefers-reduced-motion`: eliminar todos los transforms y transitions no esenciales

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

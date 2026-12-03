---
name: counter-animations
description: Contadores animados — números que suben desde 0 hasta su valor final cuando el elemento entra en el viewport. Muy efectivo para secciones de estadísticas, logros, métricas de empresa o cualquier dato numérico que deba impresionar al usuario. Implementar con JS nativo o GSAP.
---

# Counter Animations

## Cuándo usar

- Sección de estadísticas: "500+ clientes", "10 años de experiencia", "98% satisfacción"
- Métricas de negocio que demuestran autoridad
- Contadores de proyectos, empleados, países
- Cualquier número que quiera destacar y generar impacto

## Patrón 1 — JS nativo con IntersectionObserver (recomendado)

```javascript
function animateCounter(element, start, end, duration, suffix = '') {
  const startTime = performance.now();
  const range = end - start;

  // Easing función (ease-out)
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeOut(progress);
    const current = Math.floor(start + range * easedProgress);

    element.textContent = current.toLocaleString('es-ES') + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      element.textContent = end.toLocaleString('es-ES') + suffix;
    }
  }

  requestAnimationFrame(update);
}

// Activar con IntersectionObserver al entrar en viewport
const counters = document.querySelectorAll('[data-counter]');

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !entry.target.dataset.animated) {
      entry.target.dataset.animated = 'true'; // solo animar una vez

      const end = parseInt(entry.target.dataset.counter);
      const duration = parseInt(entry.target.dataset.duration) || 2000;
      const suffix = entry.target.dataset.suffix || '';

      animateCounter(entry.target, 0, end, duration, suffix);
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

counters.forEach(counter => observer.observe(counter));
```

```html
<!-- Uso con data attributes -->
<div class="stats-grid">
  <div class="stat">
    <span class="stat-number" data-counter="500" data-suffix="+">0</span>
    <span class="stat-label">Clientes satisfechos</span>
  </div>
  <div class="stat">
    <span class="stat-number" data-counter="10" data-suffix=" años">0</span>
    <span class="stat-label">De experiencia</span>
  </div>
  <div class="stat">
    <span class="stat-number" data-counter="98" data-suffix="%" data-duration="1500">0</span>
    <span class="stat-label">Tasa de satisfacción</span>
  </div>
</div>
```

## Patrón 2 — GSAP (más control sobre el easing)

```javascript
gsap.registerPlugin(ScrollTrigger);

document.querySelectorAll('[data-counter]').forEach(el => {
  const endValue = parseInt(el.dataset.counter);
  const suffix = el.dataset.suffix || '';
  const obj = { value: 0 };

  gsap.to(obj, {
    value: endValue,
    duration: 2,
    ease: "power2.out",
    onUpdate: () => {
      el.textContent = Math.round(obj.value).toLocaleString('es-ES') + suffix;
    },
    scrollTrigger: {
      trigger: el,
      start: "top 80%",
      once: true,
    }
  });
});
```

## Estilos para la sección de estadísticas

```css
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 3rem;
  padding: 5rem 2rem;
  text-align: center;
}

.stat-number {
  display: block;
  font-size: clamp(3rem, 6vw, 5rem);
  font-weight: 900;
  line-height: 1;
  color: var(--color-primary);
  font-variant-numeric: tabular-nums; /* evita que el texto "salte" al cambiar dígitos */
}

.stat-label {
  display: block;
  font-size: 1rem;
  color: var(--color-muted);
  margin-top: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

/* Separador decorativo entre stats */
.stat:not(:last-child) {
  border-right: 1px solid var(--color-border);
}

@media (max-width: 768px) {
  .stat:not(:last-child) {
    border-right: none;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 2rem;
  }
}
```

## Variantes de formato de números

```javascript
// Formatos según el tipo de dato
const formatters = {
  miles:    (n) => n.toLocaleString('es-ES'),          // 1.234
  porciento: (n) => Math.round(n) + '%',               // 98%
  euro:     (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }), // 1.234 €
  abrev:    (n) => n >= 1000 ? (n/1000).toFixed(1) + 'k' : n, // 1.2k
};
```

## Reglas

- ✅ Usar `font-variant-numeric: tabular-nums` para que los números no "bailen" al cambiar
- ✅ Activar solo cuando el elemento es visible en viewport (`once: true` en GSAP, o `observer.unobserve()`)
- ✅ Duración entre 1.5s y 2.5s — ni demasiado rápido ni demasiado lento
- ❌ No empezar desde un número negativo — siempre desde 0 o un valor base lógico
- ❌ No animar números con más de 6 dígitos sin abreviar — se vuelve ilegible

```css
/* Accesibilidad */
@media (prefers-reduced-motion: reduce) {
  [data-counter] { transition: none; }
}
```

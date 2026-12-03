---
name: 3d-card-tilt
description: Efecto de perspectiva 3D en cards al mover el ratón sobre ellas. Las tarjetas de servicios, testimonios y features reaccionan al ratón con una leve inclinación tridimensional. Solo desktop. Aplica siempre en cards de servicios y testimonios.
---

# 3D Card Tilt

## Cuándo usar

- **Siempre en desktop** — cards de servicios, testimonios, features, pricing
- Solo con `@media (pointer: fine)` — nunca en móvil/touch
- Especialmente efectivo en tarjetas que el usuario necesita "leer" — el movimiento llama la atención

## Patrón base — Vanilla JS (sin dependencias)

```javascript
class TiltCard {
  constructor(element, options = {}) {
    this.el = element;
    this.opts = {
      maxTilt: options.maxTilt || 12,        // grados máximos de inclinación
      perspective: options.perspective || 1000, // perspectiva CSS en px
      scale: options.scale || 1.03,           // escala al hacer hover
      speed: options.speed || 400,            // velocidad de transición ms
      glare: options.glare !== false,         // efecto de brillo
      maxGlare: options.maxGlare || 0.2,     // intensidad del brillo (0-1)
    };

    this.init();
  }

  init() {
    this.el.style.transformStyle = 'preserve-3d';
    this.el.style.willChange = 'transform';

    if (this.opts.glare) this.createGlare();

    this.el.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.el.addEventListener('mouseenter', () => this.onMouseEnter());
    this.el.addEventListener('mouseleave', () => this.onMouseLeave());
  }

  createGlare() {
    this.glare = document.createElement('div');
    this.glare.style.cssText = `
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      background: linear-gradient(135deg, rgba(255,255,255,${this.opts.maxGlare}) 0%, transparent 60%);
      opacity: 0;
      transition: opacity ${this.opts.speed}ms ease;
      z-index: 1;
    `;
    this.el.style.position = 'relative';
    this.el.style.overflow = 'hidden';
    this.el.appendChild(this.glare);
  }

  onMouseMove(e) {
    const rect = this.el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Posición del ratón relativa al centro de la card (-1 a 1)
    const percentX = (e.clientX - centerX) / (rect.width / 2);
    const percentY = (e.clientY - centerY) / (rect.height / 2);

    const tiltX = -percentY * this.opts.maxTilt; // invertir Y para efecto natural
    const tiltY = percentX * this.opts.maxTilt;

    this.el.style.transform = `
      perspective(${this.opts.perspective}px)
      rotateX(${tiltX}deg)
      rotateY(${tiltY}deg)
      scale(${this.opts.scale})
    `;

    if (this.glare) {
      const glareX = (percentX + 1) / 2 * 100;
      const glareY = (percentY + 1) / 2 * 100;
      this.glare.style.background = `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,${this.opts.maxGlare}), transparent 60%)`;
      this.glare.style.opacity = '1';
    }
  }

  onMouseEnter() {
    this.el.style.transition = 'none';
  }

  onMouseLeave() {
    this.el.style.transition = `transform ${this.opts.speed}ms ease, box-shadow ${this.opts.speed}ms ease`;
    this.el.style.transform = `perspective(${this.opts.perspective}px) rotateX(0deg) rotateY(0deg) scale(1)`;
    if (this.glare) this.glare.style.opacity = '0';
  }
}

// Inicializar solo en dispositivos con ratón
if (window.matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('[data-tilt]').forEach(card => {
    new TiltCard(card, {
      maxTilt: card.dataset.tiltMax ? parseInt(card.dataset.tiltMax) : 10,
      glare: card.dataset.tiltGlare !== 'false',
    });
  });
}
```

```html
<!-- Uso básico -->
<div class="card" data-tilt>...</div>

<!-- Con opciones personalizadas -->
<div class="card" data-tilt data-tilt-max="8" data-tilt-glare="false">...</div>
```

## CSS requerido

```css
/* Las cards necesitan un contexto 3D */
.cards-grid {
  perspective: 1200px;
}

.card[data-tilt] {
  transform-style: preserve-3d;
  will-change: transform;
  cursor: default;
}

/* Elementos hijos se elevan en el eje Z para profundidad real */
.card[data-tilt] .card__icon {
  transform: translateZ(20px);
}

.card[data-tilt] .card__title {
  transform: translateZ(15px);
}

.card[data-tilt] .card__text {
  transform: translateZ(10px);
}

/* Sombra que se intensifica en hover */
.card[data-tilt] {
  transition: box-shadow 0.4s ease;
}

.card[data-tilt]:hover {
  box-shadow:
    0 20px 40px rgba(0, 0, 0, 0.15),
    0 0 0 1px rgba(var(--color-primary-rgb), 0.1);
}
```

## Variante ligera — solo CSS (sin JS)

Para cuando se quiere el efecto sin JavaScript. Menos dinámico pero funciona.

```css
.card-css-tilt {
  transition: transform 0.4s ease, box-shadow 0.4s ease;
}

@media (pointer: fine) {
  .card-css-tilt:hover {
    transform: perspective(800px) rotateX(-3deg) rotateY(3deg) translateY(-6px);
    box-shadow: 8px 12px 30px rgba(0,0,0,0.12);
  }
}
```

## Con GSAP (máximo control)

```javascript
if (window.matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const yPct = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      gsap.to(card, {
        rotationY: xPct * 10,
        rotationX: -yPct * 10,
        scale: 1.03,
        transformPerspective: 1000,
        ease: 'power2.out',
        duration: 0.4,
      });
    });

    card.addEventListener('mouseleave', () => {
      gsap.to(card, {
        rotationY: 0,
        rotationX: 0,
        scale: 1,
        ease: 'elastic.out(1, 0.5)',
        duration: 0.8,
      });
    });
  });
}
```

## Qué elementos reciben tilt y con qué intensidad

| Elemento | maxTilt | Glare | Notas |
|----------|---------|-------|-------|
| Cards de servicios | 10° | Sí | El más visible, más impacto |
| Cards de testimonios | 6° | No | Más sutil — son texto, no decoración |
| Cards de pricing | 8° | Sí | El plan destacado puede tener más tilt |
| Feature cards | 10° | Sí | Muy efectivo con iconos en Z elevado |
| Imagen hero | 5° | No | Sutil, solo si la imagen está en un contenedor flotante |

## Reglas

- ✅ `@media (pointer: fine)` obligatorio — nunca en táctil
- ✅ `will-change: transform` en las cards que van a recibir tilt
- ✅ Máximo 12° de inclinación — más parece un bug
- ✅ `transform-style: preserve-3d` en la card para que los hijos se eleven con `translateZ`
- ❌ No aplicar a secciones completas, solo a cards individuales
- ❌ No combinar con `overflow: hidden` en la card si se usa `translateZ` en hijos

```css
/* Accesibilidad */
@media (prefers-reduced-motion: reduce) {
  [data-tilt] {
    transform: none !important;
    transition: none !important;
  }
}
```

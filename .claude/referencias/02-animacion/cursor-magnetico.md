---
name: cursor-magnetico
description: Cursor personalizado con efectos magnéticos, seguimiento suave y transformaciones al hacer hover sobre elementos interactivos. Efecto característico de webs de agencias y portfolios premium. Reemplaza el cursor nativo por uno personalizado que sigue al ratón con inercia y se transforma al interactuar. Solo usar en desktop.
---

# Cursor Magnético Premium

## Cuándo usar

- Portfolios y agencias creativas
- Landings de lujo o premium
- Webs con estética muy cuidada donde el cursor es parte del diseño
- **Solo en desktop** — ocultar completamente en móvil/tablet

## Patrón base — Cursor con inercia

```javascript
class MagneticCursor {
  constructor() {
    this.cursor = document.querySelector('.cursor');
    this.cursorDot = document.querySelector('.cursor-dot');
    this.mouse = { x: 0, y: 0 };
    this.cursorPos = { x: 0, y: 0 };
    this.dotPos = { x: 0, y: 0 };
    this.isHovering = false;

    this.init();
  }

  init() {
    // Ocultar cursor nativo
    document.body.style.cursor = 'none';

    // Seguir el ratón
    document.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    // Efectos al hacer hover en elementos interactivos
    const magneticEls = document.querySelectorAll('a, button, [data-magnetic]');
    magneticEls.forEach(el => {
      el.addEventListener('mouseenter', () => this.onEnter(el));
      el.addEventListener('mouseleave', () => this.onLeave(el));
    });

    this.animate();
  }

  onEnter(el) {
    this.cursor.classList.add('cursor--hover');
    // Efecto magnético: el cursor se "pega" al elemento
    const rect = el.getBoundingClientRect();
    this.targetX = rect.left + rect.width / 2;
    this.targetY = rect.top + rect.height / 2;
    this.isHovering = true;
  }

  onLeave(el) {
    this.cursor.classList.remove('cursor--hover');
    this.isHovering = false;
  }

  animate() {
    // Interpolación suave para el círculo grande (lag)
    this.cursorPos.x += (this.mouse.x - this.cursorPos.x) * 0.12;
    this.cursorPos.y += (this.mouse.y - this.cursorPos.y) * 0.12;

    // El punto sigue exactamente al ratón
    this.dotPos.x += (this.mouse.x - this.dotPos.x) * 0.8;
    this.dotPos.y += (this.mouse.y - this.dotPos.y) * 0.8;

    this.cursor.style.transform =
      `translate(${this.cursorPos.x - 20}px, ${this.cursorPos.y - 20}px)`;
    this.cursorDot.style.transform =
      `translate(${this.dotPos.x - 4}px, ${this.dotPos.y - 4}px)`;

    requestAnimationFrame(() => this.animate());
  }
}

// Solo en desktop
if (window.matchMedia('(pointer: fine)').matches) {
  new MagneticCursor();
}
```

```html
<!-- Elementos del cursor (añadir al final del body) -->
<div class="cursor"></div>
<div class="cursor-dot"></div>
```

```css
/* Solo en dispositivos con ratón */
@media (pointer: fine) {
  * { cursor: none !important; }

  .cursor {
    position: fixed;
    width: 40px;
    height: 40px;
    border: 1.5px solid var(--color-primary);
    border-radius: 50%;
    pointer-events: none;
    z-index: 99999;
    transition: transform 0.15s ease, width 0.3s ease, height 0.3s ease, background 0.3s ease, opacity 0.3s ease;
    mix-blend-mode: difference; /* efecto de inversión de color */
    will-change: transform;
  }

  .cursor-dot {
    position: fixed;
    width: 8px;
    height: 8px;
    background: var(--color-primary);
    border-radius: 50%;
    pointer-events: none;
    z-index: 99999;
    will-change: transform;
  }

  /* Estado hover */
  .cursor--hover {
    width: 60px;
    height: 60px;
    background: var(--color-primary);
    opacity: 0.15;
  }

  /* Estado en texto */
  .cursor--text {
    width: 80px;
    height: 80px;
    background: var(--color-primary);
  }
}
```

## Patrón avanzado — Texto dentro del cursor

```javascript
// Mostrar texto dentro del cursor al hacer hover
const viewEls = document.querySelectorAll('[data-cursor-text]');
const cursorLabel = document.createElement('span');
cursorLabel.className = 'cursor-label';
document.querySelector('.cursor').appendChild(cursorLabel);

viewEls.forEach(el => {
  el.addEventListener('mouseenter', () => {
    cursorLabel.textContent = el.dataset.cursorText;
    document.querySelector('.cursor').classList.add('cursor--with-text');
  });
  el.addEventListener('mouseleave', () => {
    cursorLabel.textContent = '';
    document.querySelector('.cursor').classList.remove('cursor--with-text');
  });
});
```

```html
<!-- Uso -->
<div class="proyecto-card" data-cursor-text="Ver proyecto">...</div>
<button data-cursor-text="Enviar">Contactar</button>
```

```css
.cursor--with-text {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-primary);
  opacity: 1;
}

.cursor-label {
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: white;
  position: absolute;
}
```

## Patrón con GSAP (más suave)

```javascript
gsap.registerPlugin(ScrollTrigger);

const cursor = document.querySelector('.cursor');
const dot = document.querySelector('.cursor-dot');

gsap.set([cursor, dot], { xPercent: -50, yPercent: -50 });

window.addEventListener('mousemove', (e) => {
  gsap.to(cursor, { x: e.clientX, y: e.clientY, duration: 0.6, ease: "power3.out" });
  gsap.to(dot,    { x: e.clientX, y: e.clientY, duration: 0.1 });
});
```

## Reglas

- ✅ Usar `pointer-events: none` en el cursor personalizado — nunca bloquear clics
- ✅ Usar `will-change: transform` para GPU acceleration
- ✅ Ocultar con `@media (pointer: coarse)` en móvil/tablet
- ✅ `mix-blend-mode: difference` para el efecto de inversión de color (muy premium)
- ❌ No usar en webs donde el rendimiento es crítico — el cursor consume RAF constantemente
- ❌ No añadir más de 2 elementos de cursor (círculo + punto) — más es distractor

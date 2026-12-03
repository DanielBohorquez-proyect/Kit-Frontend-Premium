---
name: snap-scroll
description: Scroll con snap — secciones que "encajan" automáticamente al scrollear, como presentaciones de diapositivas a pantalla completa. Usar para landings de una sola página con secciones fullscreen, presentaciones de producto, o cuando el cliente quiere una experiencia de navegación controlada y cinematográfica.
---

# Snap Scroll

## Cuándo usar

- Landings de producto con secciones fullscreen (estilo Apple, Tesla)
- Presentaciones paso a paso de un servicio
- Portfolios con proyectos a pantalla completa
- Onboarding o tours de producto

## Patrón 1 — CSS Scroll Snap (recomendado, sin JS)

El más limpio y performante. Nativo del navegador.

```html
<div class="snap-container">
  <section class="snap-section" id="hero">...</section>
  <section class="snap-section" id="servicios">...</section>
  <section class="snap-section" id="testimonios">...</section>
  <section class="snap-section" id="contacto">...</section>
</div>
```

```css
.snap-container {
  height: 100vh;
  overflow-y: scroll;
  scroll-snap-type: y mandatory;   /* mandatory = snap estricto */
  scroll-behavior: smooth;
}

.snap-section {
  height: 100vh;
  scroll-snap-align: start;        /* snap al inicio de la sección */
  scroll-snap-stop: always;        /* no saltar secciones */
}
```

## Patrón 2 — Snap suave (proximity)

Permite scrollear libremente pero encaja si estás cerca del snap point.

```css
.snap-container {
  scroll-snap-type: y proximity;   /* proximity = snap solo si estás cerca */
}
```

## Patrón 3 — GSAP Snap con animaciones de entrada

Combina snap con animaciones cuando cada sección entra en pantalla.

```javascript
gsap.registerPlugin(ScrollTrigger);

const sections = gsap.utils.toArray(".snap-section");

sections.forEach((section) => {
  // Animación de entrada de cada sección
  const content = section.querySelector(".section-content");

  gsap.from(content, {
    opacity: 0,
    y: 60,
    duration: 0.8,
    ease: "power3.out",
    scrollTrigger: {
      trigger: section,
      start: "top 80%",
      toggleActions: "play none none reverse"
    }
  });
});
```

## Patrón 4 — Indicador de progreso (dots de navegación)

```javascript
// Dots de navegación que muestran en qué sección está el usuario
const sections = document.querySelectorAll(".snap-section");
const dots = document.querySelectorAll(".nav-dot");

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const index = Array.from(sections).indexOf(entry.target);
      dots.forEach(d => d.classList.remove("active"));
      if (dots[index]) dots[index].classList.add("active");
    }
  });
}, { threshold: 0.5 });

sections.forEach(section => observer.observe(section));
```

```css
.nav-dots {
  position: fixed;
  right: 2rem;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  z-index: 100;
}

.nav-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255,255,255,0.4);
  cursor: pointer;
  transition: all 0.3s ease;
}

.nav-dot.active {
  background: white;
  transform: scale(1.4);
}
```

## Patrón 5 — Snap horizontal (carrusel a pantalla completa)

```css
.snap-container-h {
  display: flex;
  overflow-x: scroll;
  scroll-snap-type: x mandatory;
  width: 100vw;
  height: 100vh;
}

.snap-slide {
  flex-shrink: 0;
  width: 100vw;
  height: 100vh;
  scroll-snap-align: start;
}
```

## Compatibilidad con Lenis

Lenis y CSS scroll-snap **no son 100% compatibles** por defecto. Si usas Lenis + snap:

```javascript
// Opción A: Desactivar Lenis solo en la sección snap
lenis.stop();
// usar scroll nativo en esa sección

// Opción B: Usar GSAP snap (sin CSS scroll-snap)
ScrollTrigger.create({
  snap: {
    snapTo: 1 / (sections.length - 1),
    duration: { min: 0.2, max: 0.5 },
    delay: 0.1,
    ease: "power1.inOut"
  }
});
```

## Reglas

- ✅ `scroll-snap-stop: always` para no saltar secciones accidentalmente
- ✅ Usar `mandatory` para landings de producto, `proximity` para contenido editorial
- ❌ No mezclar CSS scroll-snap con Lenis sin desactivar uno de los dos
- ❌ No usar scroll-snap en secciones de altura variable — solo fullscreen (100vh)

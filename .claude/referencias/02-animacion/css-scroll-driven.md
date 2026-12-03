---
name: css-scroll-driven
description: Animaciones de scroll nativas en CSS puro sin JavaScript. Disponible en todos los navegadores modernos desde 2024. Usar cuando se quieren efectos de scroll ligeros y performantes: barras de progreso, parallax sutil, fade-in de elementos, transformaciones ligadas al scroll. Más eficiente que GSAP para efectos simples.
---

# CSS Scroll-Driven Animations

## Cuándo usar

- **Barra de progreso de lectura** (muy habitual en blogs/landings largas)
- **Parallax sutil** en imágenes de fondo
- **Fade-in** de elementos al entrar en viewport (sin JS)
- **Efectos de header** al hacer scroll (cambio de color, tamaño)
- **Efectos decorativos** ligeros

Usar CSS cuando el efecto es simple. Usar GSAP cuando necesitas control preciso, scrub complejo o animaciones coordinadas.

## Soporte de navegadores (2026)

Chrome 115+, Edge 115+, Safari 18+, Firefox 116+ — soporte universal en navegadores modernos.

## Conceptos clave

### @scroll-timeline vs animation-timeline

```css
/* Dos tipos de timelines */

/* 1. Scroll Timeline — basado en la posición de scroll del contenedor */
animation-timeline: scroll();        /* scroll del viewport */
animation-timeline: scroll(root);   /* scroll del elemento root */

/* 2. View Timeline — basado en la visibilidad del elemento en el viewport */
animation-timeline: view();         /* cuando el elemento entra/sale del viewport */
animation-timeline: view(block);    /* eje vertical */
animation-timeline: view(inline);   /* eje horizontal */
```

## Patrón 1 — Barra de progreso de lectura

```css
@keyframes progress-grow {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}

.progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: var(--color-primary);
  transform-origin: left;
  transform: scaleX(0);

  animation: progress-grow linear;
  animation-timeline: scroll(root);    /* timeline = scroll total de la página */
  animation-fill-mode: both;
  z-index: 9999;
}
```

## Patrón 2 — Fade-in al entrar en viewport (sin JS)

```css
@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.reveal {
  animation: fade-in-up 0.6s ease-out both;
  animation-timeline: view();
  animation-range: entry 0% entry 40%;  /* animar durante el primer 40% de la entrada */
}
```

## Patrón 3 — Parallax de imagen de fondo

```css
@keyframes parallax-bg {
  from { background-position: 50% 0%; }
  to   { background-position: 50% 30%; }
}

.hero-section {
  background-image: url('assets/hero.jpg');
  background-size: cover;

  animation: parallax-bg linear both;
  animation-timeline: view();
  animation-range: entry exit;
}
```

## Patrón 4 — Header que cambia al hacer scroll

```css
@keyframes header-compact {
  from {
    background: transparent;
    padding: 2rem 3rem;
    backdrop-filter: blur(0px);
  }
  to {
    background: rgba(0, 0, 0, 0.9);
    padding: 1rem 3rem;
    backdrop-filter: blur(20px);
  }
}

header {
  position: fixed;
  width: 100%;
  top: 0;
  z-index: 100;

  animation: header-compact linear both;
  animation-timeline: scroll(root);
  animation-range: 0px 200px;  /* aplicar durante los primeros 200px de scroll */
}
```

## Patrón 5 — Scale y opacity en sección destacada

```css
@keyframes feature-reveal {
  0%   { opacity: 0; transform: scale(0.9) translateY(30px); }
  100% { opacity: 1; transform: scale(1)   translateY(0); }
}

.feature-card {
  animation: feature-reveal ease-out both;
  animation-timeline: view();
  animation-range: entry 10% entry 60%;
}

/* Stagger manual con animation-delay */
.feature-card:nth-child(2) { animation-delay: 0.1s; }
.feature-card:nth-child(3) { animation-delay: 0.2s; }
```

## Patrón 6 — Texto que aparece al scrollear (sin JS)

```css
@keyframes text-reveal {
  from { clip-path: inset(0 100% 0 0); }
  to   { clip-path: inset(0 0% 0 0); }
}

.animated-title {
  animation: text-reveal 1s cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-timeline: view();
  animation-range: entry 0% entry 50%;
}
```

## animation-range — control de cuándo animar

```css
/* Vocabulario de animation-range */
animation-range: entry 0%   entry 100%;   /* durante toda la entrada */
animation-range: entry 0%   cover 50%;    /* desde que entra hasta la mitad */
animation-range: cover 0%   cover 100%;   /* durante toda la visibilidad */
animation-range: contain 0% contain 100%; /* mientras está completamente visible */
animation-range: exit 0%    exit 100%;    /* durante la salida */

/* Combinación más común para fade-in limpio */
animation-range: entry 10% entry 60%;
```

## Reglas

- ✅ Usar CSS scroll-driven para efectos simples (fade, scale, translate, color)
- ✅ Usar GSAP para efectos complejos (timelines coordinados, scrub preciso, pins)
- ✅ Siempre añadir `animation-fill-mode: both` para mantener el estado inicial y final
- ❌ No usar en elementos con `display: none` al cargar — no se calculan bien
- ❌ No abusar de `view()` en muchos elementos simultáneos — puede afectar rendimiento

```css
/* Accesibilidad obligatoria */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
```

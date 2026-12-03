---
name: horizontal-scroll
description: Scroll horizontal — convertir el scroll vertical del usuario en movimiento horizontal de secciones o galerías. Usar para galerías de proyectos, portfolios, showcases de productos o cuando el cliente quiera un efecto cinematográfico de desplazamiento lateral. Compatible con Lenis + GSAP.
---

# Scroll Horizontal con GSAP + Lenis

## Cuándo usar

- Galerías de fotos o proyectos que se desplazan lateralmente
- Showcases de productos (e-commerce, portfolio)
- Secciones "experiencia" que quieren diferenciarse visualmente
- Timelines de empresa o historia de marca

## Patrón 1 — Horizontal Pinned (el más usado)

Convierte scroll vertical en movimiento horizontal. La sección queda fija (pinned) mientras el contenido se desliza lateralmente.

```javascript
// HTML necesario:
// <section class="horizontal-section">
//   <div class="horizontal-track">
//     <div class="panel">Panel 1</div>
//     <div class="panel">Panel 2</div>
//     <div class="panel">Panel 3</div>
//   </div>
// </section>

gsap.registerPlugin(ScrollTrigger);

const track = document.querySelector(".horizontal-track");
const panels = gsap.utils.toArray(".panel");

gsap.to(track, {
  xPercent: -100 * (panels.length - 1),
  ease: "none", // OBLIGATORIO — sin ease para que scroll y posición estén en sync
  scrollTrigger: {
    trigger: ".horizontal-section",
    pin: true,
    scrub: 1,
    snap: 1 / (panels.length - 1), // snap a cada panel
    end: () => "+=" + track.offsetWidth,
  }
});
```

```css
.horizontal-section {
  overflow: hidden;
}

.horizontal-track {
  display: flex;
  width: calc(300vw); /* 100vw × número de paneles */
}

.panel {
  width: 100vw;
  height: 100vh;
  flex-shrink: 0;
}
```

## Patrón 2 — Galería horizontal con animaciones internas

Elementos dentro de cada panel que se animan al llegar al viewport horizontal.

```javascript
const scrollTween = gsap.to(".horizontal-track", {
  xPercent: -100 * (panels.length - 1),
  ease: "none",
  scrollTrigger: {
    trigger: ".horizontal-section",
    pin: true,
    scrub: 1,
    end: () => "+=" + document.querySelector(".horizontal-track").offsetWidth,
  }
});

// Animar elementos DENTRO de los paneles usando containerAnimation
panels.forEach((panel, i) => {
  if (i === 0) return; // primer panel ya visible

  gsap.from(panel.querySelector(".panel-content"), {
    opacity: 0,
    y: 50,
    scrollTrigger: {
      trigger: panel,
      containerAnimation: scrollTween, // referencia al scroll horizontal
      start: "left center",
      toggleActions: "play none none reverse"
    }
  });
});
```

## Patrón 3 — Scroll horizontal nativo CSS (más ligero)

Para galerías simples sin animaciones complejas.

```css
.galeria {
  display: flex;
  overflow-x: scroll;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  gap: 1rem;
  padding: 2rem;
}

.galeria-item {
  scroll-snap-align: start;
  flex-shrink: 0;
  width: 80vw;
  max-width: 600px;
}

/* Ocultar scrollbar pero mantener funcionalidad */
.galeria::-webkit-scrollbar { display: none; }
.galeria { -ms-overflow-style: none; scrollbar-width: none; }
```

## Patrón 4 — Marquee horizontal infinito (logos, testimonios)

```javascript
// Para texto o logos en movimiento continuo — ver skill infinite-marquee
```

## Reglas

- ✅ Usar `ease: "none"` en el tween principal — es crítico
- ✅ Usar `containerAnimation` para ScrollTriggers dentro del scroll horizontal
- ✅ Calcular el `end` dinámicamente con una función arrow
- ❌ NO usar pinning ni snapping en ScrollTriggers con `containerAnimation`
- ❌ NO animar el elemento pinneado directamente, animar un hijo

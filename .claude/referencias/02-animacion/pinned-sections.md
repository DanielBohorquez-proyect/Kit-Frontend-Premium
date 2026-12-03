---
name: pinned-sections
description: Secciones ancladas (pinned) con GSAP ScrollTrigger — la sección queda fija en pantalla mientras el contenido interior se transforma, cambia o cuenta una historia al hacer scroll. Ideal para procesos paso a paso, storytelling de producto, transformaciones antes/después, o features de servicio que merecen atención completa.
---

# Pinned Sections

## Cuándo usar

- Proceso de contratación o metodología ("Paso 1 → Paso 2 → Paso 3") que merece ser explicado despacio
- Comparativa antes/después (especialmente en reformas, estética, fitness)
- Features de un producto o servicio que requieren contexto visual
- Storytelling de marca donde cada capítulo merece pantalla completa
- Ideal para ticket alto — el usuario necesita tiempo para entender y confiar

## Patrón 1 — Panel que hace pin mientras los slides cambian

```html
<section class="pinned-section" data-pin>
  <!-- El lado izquierdo queda fijo -->
  <div class="pin-sticky">
    <h2 class="pin-title">Nuestro proceso</h2>
    <p class="pin-subtitle">Así trabajamos contigo de principio a fin</p>
    <!-- Indicador de paso activo -->
    <div class="pin-progress">
      <div class="pin-progress__bar"></div>
    </div>
  </div>

  <!-- El lado derecho scrollea con los pasos -->
  <div class="pin-slides">
    <div class="pin-slide" data-step="1">
      <span class="step-number">01</span>
      <h3>Primera consulta gratuita</h3>
      <p>Analizamos tu situación sin compromiso y te decimos exactamente qué podemos hacer por ti.</p>
    </div>
    <div class="pin-slide" data-step="2">
      <span class="step-number">02</span>
      <h3>Propuesta personalizada</h3>
      <p>En 24h tienes un presupuesto detallado sin sorpresas ni letra pequeña.</p>
    </div>
    <div class="pin-slide" data-step="3">
      <span class="step-number">03</span>
      <h3>Ejecución y seguimiento</h3>
      <p>Empezamos cuando tú digas. Tienes acceso directo a tu responsable en todo momento.</p>
    </div>
    <div class="pin-slide" data-step="4">
      <span class="step-number">04</span>
      <h3>Resultado garantizado</h3>
      <p>Si no cumplimos lo acordado, te devolvemos el dinero. Sin discusiones.</p>
    </div>
  </div>
</section>
```

```css
.pinned-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 100vh;
  position: relative;
}

.pin-sticky {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 3rem;
  background: var(--color-surface);
}

.pin-title {
  font-size: clamp(2rem, 3vw, 3rem);
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 1rem;
}

.pin-progress {
  width: 60px;
  height: 3px;
  background: var(--color-border);
  margin-top: 2rem;
  border-radius: 2px;
  overflow: hidden;
}

.pin-progress__bar {
  height: 100%;
  background: var(--color-primary);
  width: 0%;
  border-radius: 2px;
  transition: width 0.4s ease;
}

.pin-slides {
  padding: 0;
}

.pin-slide {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 3rem;
  opacity: 0.3;
  transition: opacity 0.3s ease;
  border-left: 1px solid var(--color-border);
}

.pin-slide.is-active {
  opacity: 1;
}

.step-number {
  font-size: 5rem;
  font-weight: 900;
  color: var(--color-primary);
  opacity: 0.2;
  line-height: 1;
  margin-bottom: 1rem;
  font-variant-numeric: tabular-nums;
}

/* Móvil: layout vertical sin pin */
@media (max-width: 768px) {
  .pinned-section {
    grid-template-columns: 1fr;
  }

  .pin-sticky {
    position: relative;
    height: auto;
    padding: 3rem 1.5rem 1.5rem;
  }

  .pin-slides {
    padding: 0;
  }

  .pin-slide {
    min-height: auto;
    padding: 2rem 1.5rem;
    opacity: 1;
    border-left: none;
    border-top: 1px solid var(--color-border);
  }
}
```

```javascript
// Pin section con GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

const pinnedSection = document.querySelector('[data-pin]');
if (pinnedSection && window.matchMedia('(min-width: 769px)').matches) {
  const slides = pinnedSection.querySelectorAll('.pin-slide');
  const progressBar = pinnedSection.querySelector('.pin-progress__bar');
  const totalSlides = slides.length;

  // Activar slide según posición de scroll
  ScrollTrigger.create({
    trigger: pinnedSection,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const progress = self.progress;
      const activeIndex = Math.min(
        Math.floor(progress * totalSlides),
        totalSlides - 1
      );

      // Actualizar slide activo
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === activeIndex);
      });

      // Actualizar barra de progreso
      if (progressBar) {
        progressBar.style.width = `${progress * 100}%`;
      }
    },
  });
}
```

## Patrón 2 — Fullscreen pin con GSAP timeline (máximo control)

```javascript
// La sección queda pinned y ejecuta una timeline completa antes de seguir
gsap.registerPlugin(ScrollTrigger);

function initPinnedTimeline() {
  if (window.matchMedia('(max-width: 768px)').matches) return; // no en móvil

  const section = document.querySelector('.pinned-timeline');
  const steps = gsap.utils.toArray('.timeline-step');

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      pin: true,         // anclar la sección
      scrub: 1,          // sincronizar con el scroll (1 = 1s de suavidad)
      start: 'top top',
      end: `+=${steps.length * window.innerHeight}`, // cada step = 1 viewport
    }
  });

  steps.forEach((step, i) => {
    // Entrada del paso
    tl.fromTo(step,
      { opacity: 0, y: 60 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
      i === 0 ? '>' : '-=0.2'
    );

    // Si no es el último, salida del paso antes del siguiente
    if (i < steps.length - 1) {
      tl.to(step, { opacity: 0, y: -40, duration: 0.3, ease: 'power2.in' }, '>0.3');
    }
  });
}

initPinnedTimeline();
```

```html
<section class="pinned-timeline">
  <div class="timeline-step">
    <div class="step-icon"><!-- SVG icon --></div>
    <h3>Primera visita</h3>
    <p>Viene a vernos sin compromiso...</p>
  </div>
  <div class="timeline-step">
    <div class="step-icon"><!-- SVG icon --></div>
    <h3>Diagnóstico</h3>
    <p>Evaluamos tu situación...</p>
  </div>
  <!-- más pasos -->
</section>
```

## Patrón 3 — Antes/Después con pin

```html
<section class="before-after-pin" data-pin-ba>
  <div class="ba-sticky">
    <div class="ba-label ba-label--before">Antes</div>
    <div class="ba-content ba-content--before">
      <!-- contenido/imagen estado inicial -->
    </div>
    <div class="ba-content ba-content--after">
      <!-- contenido/imagen estado final -->
    </div>
    <div class="ba-label ba-label--after">Después</div>
  </div>
  <div class="ba-scroll-space"></div>
</section>
```

```javascript
ScrollTrigger.create({
  trigger: '[data-pin-ba]',
  pin: '.ba-sticky',
  start: 'top top',
  end: '+=200%',
  scrub: true,
  onUpdate: (self) => {
    const progress = self.progress;
    // Revelar "después" progresivamente con clip-path
    document.querySelector('.ba-content--after').style.clipPath =
      `inset(0 ${(1 - progress) * 100}% 0 0)`;
  }
});
```

## Sectores donde más impacta

| Sector | Qué hacer con el pin |
|--------|---------------------|
| Reforma / construcción | Proceso 4-5 pasos desde presupuesto hasta obra terminada |
| Clínica / estética | Antes → después con reveal progresivo |
| Abogado / asesoría | Fases del proceso legal explicadas con calma |
| Academia / formación | El camino de transformación del alumno |
| Marketing / agencia | Metodología de trabajo paso a paso |
| Tecnología / SaaS | Features del producto reveladas una a una |

## Reglas

- ✅ En móvil: desactivar el pin y mostrar los pasos en vertical (no hacer scroll horizontal en móvil)
- ✅ El contenedor de la sección debe tener altura suficiente: `min-height: calc(${nPasos} * 100vh)`
- ✅ `scrub: 1` para un movimiento suave ligado al scroll — nunca `scrub: true` (demasiado brusco)
- ✅ Incluir indicador visual de progreso (barra, dots, numeración) para que el usuario sepa cuánto queda
- ❌ No usar pin en más de 1 sección por landing — crea desorientación
- ❌ No combinar pin con Lenis sin pausar Lenis durante el pin

```javascript
// Pausar Lenis durante sección pinned para evitar conflictos
ScrollTrigger.create({
  trigger: '.pinned-section',
  onEnter: () => lenis.stop(),
  onLeave: () => lenis.start(),
  onEnterBack: () => lenis.stop(),
  onLeaveBack: () => lenis.start(),
});
```

```css
/* Accesibilidad */
@media (prefers-reduced-motion: reduce) {
  .pin-slide { opacity: 1 !important; }
  /* Desactivar el pin — mostrar todo en vertical */
  .pin-sticky { position: relative !important; height: auto !important; }
}
```

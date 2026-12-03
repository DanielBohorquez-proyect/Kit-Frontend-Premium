---
name: lenis-smooth-scroll
description: Smooth scroll con inercia usando Lenis + integración con GSAP ScrollTrigger. Usar siempre como base de cualquier landing con animaciones de scroll para conseguir el feel de scroll suave que usan las agencias top. Activa cuando el usuario quiera scroll suave, inercia, momentum o cuando se combina con GSAP.
---

# Lenis Smooth Scroll + GSAP Integration

## Cuándo usar

Usar **siempre** como capa base antes de cualquier animación GSAP. Lenis es el estándar de la industria en 2026 para smooth scroll. Transforma el scroll duro del navegador en un scroll con inercia y momentum que se siente premium.

**Stack recomendado:** Lenis (smooth scroll) + GSAP ScrollTrigger (animaciones) = estándar de agencias Awwwards.

## Instalación vía CDN (para HTML standalone)

```html
<script src="https://cdn.jsdelivr.net/npm/lenis@1.3.29/dist/lenis.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.1/ScrollTrigger.min.js"></script>
```

## Inicialización base

```javascript
// 1. Registrar ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// 2. Crear instancia de Lenis
const lenis = new Lenis({
  duration: 1.2,          // duración de la inercia (segundos)
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // ease exponencial
  orientation: 'vertical',
  gestureOrientation: 'vertical',
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 2,
  infinite: false,
});

// 3. Sincronizar Lenis con GSAP ticker
gsap.ticker.add((time) => {
  lenis.raf(time * 1000); // convertir segundos a milisegundos
});

// 4. Desactivar lag smoothing de GSAP (importante)
gsap.ticker.lagSmoothing(0);

// 5. Mantener ScrollTrigger sincronizado con Lenis
lenis.on('scroll', ScrollTrigger.update);
```

## Opciones de configuración

| Opción | Tipo | Default | Descripción |
|--------|------|---------|-------------|
| `duration` | Number | 1.2 | Duración de la inercia en segundos |
| `easing` | Function | exponential | Función de ease personalizada |
| `smoothWheel` | Boolean | true | Suavizar rueda del ratón |
| `wheelMultiplier` | Number | 1 | Multiplicador de velocidad de rueda |
| `touchMultiplier` | Number | 2 | Multiplicador para touch |
| `infinite` | Boolean | false | Scroll infinito |
| `orientation` | String | 'vertical' | 'vertical' o 'horizontal' |

## Presets de sensación según tipo de landing

```javascript
// Landing LENTA y PREMIUM (lujo, fotografía, portfolio)
const lenis = new Lenis({ duration: 1.8, wheelMultiplier: 0.8 });

// Landing ESTÁNDAR (negocio, servicios, SaaS)
const lenis = new Lenis({ duration: 1.2, wheelMultiplier: 1 });

// Landing RÁPIDA y ENÉRGICA (deporte, tecnología, startup)
const lenis = new Lenis({ duration: 0.8, wheelMultiplier: 1.2 });
```

## Parar/reanudar el scroll (útil para modales)

```javascript
// Parar scroll (al abrir modal)
lenis.stop();

// Reanudar scroll (al cerrar modal)
lenis.start();

// Hacer scroll programático a un elemento
lenis.scrollTo('#seccion-contacto', { offset: -80, duration: 1.5 });

// Hacer scroll al principio
lenis.scrollTo(0, { duration: 1 });
```

## Reglas

- ✅ Inicializar Lenis ANTES de crear cualquier ScrollTrigger
- ✅ Usar `gsap.ticker.lagSmoothing(0)` siempre que se use Lenis
- ✅ Usar `lenis.on('scroll', ScrollTrigger.update)` para sincronizar
- ❌ No usar `window.addEventListener('scroll', ...)` — usar `lenis.on('scroll', ...)`
- ❌ No usar `ScrollTrigger.scrollerProxy()` con Lenis moderno (v1.x no lo necesita)
- ❌ No crear instancias múltiples de Lenis

## Estructura HTML recomendada

```html
<html>
<body>
  <!-- Todo el contenido de la landing directamente en body -->
  <section class="hero">...</section>
  <section class="servicios">...</section>
  <!-- NO wrappear en div extra — Lenis usa body por defecto -->
</body>
</html>
```

---
name: infinite-marquee
description: Marquee infinito — texto, logos o tarjetas que se mueven horizontalmente en bucle continuo. Usar para secciones de logos de clientes, tecnologías, testimonios en carrusel, o textos decorativos grandes. Implementar con CSS puro (más performante) o con GSAP para control avanzado.
---

# Infinite Marquee

## Cuándo usar

- Franja de logos de clientes / partners
- Lista de servicios o tecnologías en movimiento
- Testimonios en carrusel continuo
- Texto decorativo grande en la hero (efecto Awwwards)
- Indicadores de "scroll down" o elementos decorativos

## Patrón 1 — CSS puro (más performante, recomendado)

Sin JavaScript. Usa `@keyframes` y `animation`. El más ligero.

```html
<div class="marquee">
  <div class="marquee-track">
    <div class="marquee-item">Logo 1</div>
    <div class="marquee-item">Logo 2</div>
    <div class="marquee-item">Logo 3</div>
    <div class="marquee-item">Logo 4</div>
    <!-- Duplicar para crear el efecto infinito -->
    <div class="marquee-item" aria-hidden="true">Logo 1</div>
    <div class="marquee-item" aria-hidden="true">Logo 2</div>
    <div class="marquee-item" aria-hidden="true">Logo 3</div>
    <div class="marquee-item" aria-hidden="true">Logo 4</div>
  </div>
</div>
```

```css
.marquee {
  overflow: hidden;
  width: 100%;
  mask-image: linear-gradient(
    to right,
    transparent,
    black 10%,
    black 90%,
    transparent
  ); /* fade en los bordes */
}

.marquee-track {
  display: flex;
  gap: 3rem;
  width: max-content;
  animation: marquee-scroll 30s linear infinite;
}

/* Parar al hover */
.marquee:hover .marquee-track {
  animation-play-state: paused;
}

@keyframes marquee-scroll {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); } /* -50% porque los items están duplicados */
}

.marquee-item {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

## Patrón 2 — Doble fila con direcciones opuestas

Muy usado en landings de agencias.

```html
<div class="marquee marquee--left">...</div>
<div class="marquee marquee--right">...</div>
```

```css
.marquee--left .marquee-track  { animation-direction: normal; }
.marquee--right .marquee-track { animation-direction: reverse; }
```

## Patrón 3 — Marquee con velocidad ligada al scroll (GSAP)

El track acelera cuando el usuario scrollea y decelera al parar.

```javascript
gsap.registerPlugin(ScrollTrigger);

const track = document.querySelector(".marquee-track");
let currentX = 0;
let velocity = 0;
let animationId;

// Velocidad base con CSS
track.style.animation = 'none'; // desactivar CSS animation
let progress = 0;

function animateMarquee() {
  progress -= (1 + velocity * 0.1); // velocidad base + extra por scroll
  track.style.transform = `translateX(${progress % (track.offsetWidth / 2)}px)`;
  velocity *= 0.95; // deceleración
  animationId = requestAnimationFrame(animateMarquee);
}
animateMarquee();

// Detectar velocidad de scroll
ScrollTrigger.create({
  onUpdate: (self) => {
    velocity = Math.abs(self.getVelocity()) * 0.01;
  }
});
```

## Patrón 4 — Texto decorativo grande (estilo Awwwards hero)

```html
<div class="marquee-hero">
  <div class="marquee-hero-track">
    <span>DISEÑO WEB &nbsp;•&nbsp; </span>
    <span>DISEÑO WEB &nbsp;•&nbsp; </span>
    <span>DISEÑO WEB &nbsp;•&nbsp; </span>
  </div>
</div>
```

```css
.marquee-hero {
  overflow: hidden;
  padding: 2rem 0;
  border-top: 1px solid currentColor;
  border-bottom: 1px solid currentColor;
}

.marquee-hero-track {
  display: flex;
  width: max-content;
  font-size: clamp(3rem, 8vw, 8rem);
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: -0.03em;
  animation: marquee-scroll 20s linear infinite;
  color: transparent;
  -webkit-text-stroke: 1px currentColor; /* solo contorno, sin relleno */
}
```

## Patrón 5 — Cards de testimonios en marquee

```javascript
// Duplicar las cards por JS (más flexible que HTML duplicado)
const track = document.querySelector('.testimonials-track');
const clone = track.cloneNode(true);
clone.setAttribute('aria-hidden', 'true');
track.parentNode.appendChild(clone);
```

## Velocidades recomendadas

| Tipo de contenido | Duración animación | Sensación |
|---|---|---|
| Logos pequeños (5-8) | 20-25s | Relajado, premium |
| Logos medianos (8-12) | 30-40s | Estándar |
| Texto decorativo grande | 15-20s | Enérgico |
| Testimonios (tarjetas anchas) | 40-60s | Legible |

## Reglas

- ✅ Duplicar contenido en HTML (o JS) para el bucle infinito
- ✅ Usar `mask-image` con gradiente para fade en bordes
- ✅ `aria-hidden="true"` en los duplicados (contenido redundante para lectores de pantalla)
- ✅ `animation-play-state: paused` al hover para accesibilidad
- ❌ No usar `transform: translateX` con valores fijos — calcular con `offsetWidth`

```css
/* Accesibilidad */
@media (prefers-reduced-motion: reduce) {
  .marquee-track { animation: none; }
}
```

---
name: preloader
description: Animación de entrada antes de mostrar la landing. El usuario ve una pantalla de carga de 1-2 segundos con el logo o color de marca antes de que aparezca el contenido. Marca el tono premium desde el primer instante. Incluir SIEMPRE en todas las landings.
---

# Preloader — Intro Animation

## Cuándo usar

- **Siempre** — en todas las landings sin excepción
- Es lo primero que ve el usuario: establece el tono premium antes de ver nada
- Las AI landings nunca tienen esto — diferenciación inmediata

## Cómo funciona

1. Pantalla de preloader cubre toda la ventana al cargar
2. Muestra logo o elemento de marca durante 1-2 segundos
3. Se oculta con animación de salida al terminar
4. El contenido de la landing aparece con animación de entrada

## Patrón base — Logo reveal con fade out

```html
<!-- Preloader — primer elemento del body -->
<div id="preloader" class="preloader">
  <div class="preloader__inner">
    <img src="assets/logo.png" alt="Logo" class="preloader__logo">
    <div class="preloader__bar">
      <div class="preloader__progress"></div>
    </div>
  </div>
</div>
```

```css
.preloader {
  position: fixed;
  inset: 0;
  background: var(--color-bg);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.6s ease, visibility 0.6s ease;
}

.preloader.is-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.preloader__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
}

.preloader__logo {
  width: clamp(120px, 20vw, 200px);
  height: auto;
  opacity: 0;
  transform: translateY(10px);
  animation: preloader-logo-in 0.6s ease 0.2s forwards;
}

.preloader__bar {
  width: 120px;
  height: 2px;
  background: var(--color-border);
  overflow: hidden;
}

.preloader__progress {
  height: 100%;
  background: var(--color-primary);
  width: 0%;
  animation: preloader-progress 1.4s ease forwards;
}

@keyframes preloader-logo-in {
  to { opacity: 1; transform: translateY(0); }
}

@keyframes preloader-progress {
  0%   { width: 0%; }
  60%  { width: 80%; }
  100% { width: 100%; }
}
```

```javascript
// Ocultar preloader cuando la página esté lista
window.addEventListener('load', () => {
  setTimeout(() => {
    const preloader = document.getElementById('preloader');
    preloader.classList.add('is-hidden');

    // Disparar animaciones de entrada de la landing
    document.body.classList.add('is-loaded');

    // Quitar del DOM después de la transición
    preloader.addEventListener('transitionend', () => {
      preloader.remove();
    }, { once: true });
  }, 1600); // mínimo 1.6s para que se vea el 100% de la barra
});
```

## Variante — Color fill (sin logo, solo color)

Ideal cuando no hay logo o se quiere un efecto más abstracto y moderno.

```html
<div id="preloader" class="preloader preloader--fill">
  <div class="preloader__curtain preloader__curtain--top"></div>
  <div class="preloader__curtain preloader__curtain--bottom"></div>
</div>
```

```css
.preloader--fill .preloader__curtain {
  position: absolute;
  left: 0;
  width: 100%;
  height: 50%;
  background: var(--color-primary);
  transition: transform 0.8s cubic-bezier(0.76, 0, 0.24, 1);
}

.preloader__curtain--top    { top: 0; transform-origin: top; }
.preloader__curtain--bottom { bottom: 0; transform-origin: bottom; }

.preloader--fill.is-hidden .preloader__curtain--top    { transform: scaleY(0); }
.preloader--fill.is-hidden .preloader__curtain--bottom { transform: scaleY(0); }
```

## Variante — Contador numérico

```html
<div id="preloader" class="preloader">
  <span class="preloader__count">0</span>
</div>
```

```javascript
const countEl = document.querySelector('.preloader__count');
let count = 0;
const interval = setInterval(() => {
  count += Math.floor(Math.random() * 10) + 1;
  if (count >= 100) {
    count = 100;
    clearInterval(interval);
    setTimeout(() => document.getElementById('preloader').classList.add('is-hidden'), 300);
  }
  countEl.textContent = count;
}, 80);
```

```css
.preloader__count {
  font-size: clamp(4rem, 12vw, 9rem);
  font-weight: 900;
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
```

## Animación de entrada del contenido tras el preloader

```css
/* El contenido empieza invisible */
.hero, .nav, main {
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.8s ease, transform 0.8s ease;
}

/* Cuando body recibe la clase is-loaded, todo entra */
body.is-loaded .hero,
body.is-loaded .nav,
body.is-loaded main {
  opacity: 1;
  transform: translateY(0);
}

/* Stagger: cada sección entra un poco después */
body.is-loaded .nav  { transition-delay: 0.1s; }
body.is-loaded .hero { transition-delay: 0.3s; }
body.is-loaded main  { transition-delay: 0.5s; }
```

## Con GSAP (más control)

```javascript
window.addEventListener('load', () => {
  const tl = gsap.timeline();

  tl.to('.preloader__progress', { width: '100%', duration: 1.2, ease: 'power2.inOut' })
    .to('#preloader', { opacity: 0, duration: 0.5, ease: 'power2.out' })
    .set('#preloader', { display: 'none' })
    .from('.nav', { y: -30, opacity: 0, duration: 0.6, ease: 'power3.out' }, '<')
    .from('.hero__title', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out' }, '-=0.3')
    .from('.hero__subtitle', { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
    .from('.hero__cta', { y: 20, opacity: 0, duration: 0.6, ease: 'power3.out' }, '-=0.4');
});
```

## Reglas

- Tiempo total: máximo 2.5s — por encima empieza a frustrar al usuario
- Barra de progreso o contador: da sensación de control al usuario
- Nunca bloquear si la página ya está cargada — usar `if (document.readyState === 'complete')` para saltar directamente
- El preloader debe usar los mismos colores de marca — nunca colores genéricos
- `prefers-reduced-motion`: saltar animación y mostrar contenido inmediatamente

```css
@media (prefers-reduced-motion: reduce) {
  #preloader { display: none !important; }
  .hero, .nav, main { opacity: 1 !important; transform: none !important; }
}
```

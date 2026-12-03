---
name: noise-texture
description: Capa de ruido/grain sobre fondos sólidos. Hace que los colores parezcan materiales reales en lugar de planos digitales. Sin peso de carga (SVG inline o filtro CSS). Aplicar SIEMPRE en todas las landings para un aspecto premium instantáneo.
---

# Noise Texture — Grain Overlay

## Cuándo usar

- **Siempre** — en todas las landings sin excepción
- Sobre fondos oscuros: efecto de profundidad cinematográfico
- Sobre fondos claros: textura de papel / material premium
- Sobre colores saturados: evita que parezcan digitales y "baratos"

## Técnica 1 — SVG inline (recomendada, cero archivos)

```css
/* Variable con el SVG de ruido generado inline */
:root {
  --noise: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
}

/* Clase de utilidad — aplicar a cualquier sección */
.has-noise {
  position: relative;
  isolation: isolate;
}

.has-noise::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: var(--noise);
  background-repeat: repeat;
  background-size: 256px 256px;
  opacity: 0.035;  /* muy sutil: 3-5% */
  pointer-events: none;
  z-index: 1;
}

/* El contenido siempre encima del noise */
.has-noise > * {
  position: relative;
  z-index: 2;
}
```

```html
<!-- Uso: añadir clase has-noise a cualquier sección -->
<section class="hero has-noise">...</section>
<section class="stats has-noise">...</section>
<footer class="has-noise">...</footer>
```

## Técnica 2 — CSS filter backdrop (más suave)

```css
.noise-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9998; /* debajo del cursor y popups */
  opacity: 0.025;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

```html
<!-- Una sola vez en el body, cubre toda la página -->
<div class="noise-overlay" aria-hidden="true"></div>
```

## Intensidad según sector

```css
/* Fondo oscuro (dark luxury, tecnología) — más intenso */
.section-dark.has-noise::before  { opacity: 0.06; }

/* Fondo claro (salud, bienestar) — muy sutil */
.section-light.has-noise::before { opacity: 0.025; }

/* Hero con color de marca — intensidad media */
.hero.has-noise::before          { opacity: 0.04; }

/* Nunca más de 0.08 — por encima se ve como error de pantalla */
```

## Combinación con gradientes (máximo impacto)

```css
/* El noise sobre un gradiente da profundidad cinematográfica */
.hero-dark {
  background:
    linear-gradient(135deg, #0d0d0d 0%, #1a1a2e 50%, #0d0d0d 100%);
  position: relative;
  isolation: isolate;
}

.hero-dark::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: var(--noise);
  background-size: 256px;
  opacity: 0.05;
  pointer-events: none;
  z-index: 1;
  mix-blend-mode: overlay; /* blending sutil para más integración */
}
```

## Variante — Grain animado (premium máximo)

```css
/* El grain se mueve sutilmente — efecto de película */
@keyframes grain {
  0%, 100% { transform: translate(0, 0); }
  10%  { transform: translate(-2%, -3%); }
  20%  { transform: translate(3%, 2%); }
  30%  { transform: translate(-1%, 4%); }
  40%  { transform: translate(4%, -1%); }
  50%  { transform: translate(-3%, 3%); }
  60%  { transform: translate(2%, -4%); }
  70%  { transform: translate(-4%, 1%); }
  80%  { transform: translate(3%, -2%); }
  90%  { transform: translate(-2%, 4%); }
}

.has-noise-animated::before {
  animation: grain 0.5s steps(1) infinite;
}

/* Solo en secciones de alto impacto (hero, CTA final) */
/* No usar en toda la página — consume CPU */
```

## Texturas adicionales — vignette

```css
/* Viñeta en los bordes — profundidad añadida */
.has-vignette {
  position: relative;
}

.has-vignette::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.4) 100%);
  pointer-events: none;
  z-index: 1;
}
```

## Reglas

- Opacidad siempre entre 0.02 y 0.08 — invisible conscientemente, sentido subconscientemente
- `pointer-events: none` obligatorio — nunca bloquear interacciones
- `isolation: isolate` en el contenedor para crear stacking context correcto
- `mix-blend-mode: overlay` o `soft-light` para integración más orgánica con el fondo
- El grain animado solo en 1-2 secciones máximo (rendimiento)
- `prefers-reduced-motion`: desactivar grain animado, mantener grain estático

```css
@media (prefers-reduced-motion: reduce) {
  .has-noise-animated::before { animation: none; }
}
```

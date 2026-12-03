---
name: section-shapes
description: Separadores visuales entre secciones usando SVG, clip-path y formas orgánicas. Elimina las transiciones rectangulares genéricas entre secciones y hace que la página fluya como un diseño único en lugar de bloques apilados. Aplicar SIEMPRE en todas las landings.
---

# Section Shapes — Separadores visuales entre secciones

## Cuándo usar

- **Siempre** — en todas las landings
- Sustituye los cortes bruscos entre secciones de diferente color
- Elige la forma según el sector: waves para orgánico/salud, diagonal para tech/moderno, angular para construcción/industrial

## Técnica 1 — SVG wave entre secciones

```html
<!-- Al final de una sección clara hacia una oscura -->
<section class="section-light">
  <!-- contenido -->
  <div class="section-divider section-divider--wave-down" aria-hidden="true">
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="var(--color-dark)"/>
    </svg>
  </div>
</section>

<section class="section-dark"><!-- contenido --></section>
```

```css
.section-divider {
  position: absolute;
  bottom: -1px; /* -1px evita líneas blancas entre secciones */
  left: 0;
  width: 100%;
  overflow: hidden;
  line-height: 0;
}

.section-divider svg {
  display: block;
  width: 100%;
  height: 60px; /* ajustar según el diseño */
}

/* Variante arriba (para sección que recibe) */
.section-divider--top {
  top: -1px;
  bottom: auto;
  transform: rotate(180deg);
}
```

## Catálogo de formas SVG

### Wave suave (salud, bienestar, orgánico)
```html
<svg viewBox="0 0 1440 80" preserveAspectRatio="none">
  <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="currentColor"/>
</svg>
```

### Wave doble (más dinámico)
```html
<svg viewBox="0 0 1440 100" preserveAspectRatio="none">
  <path d="M0,50 C200,100 400,0 600,50 C800,100 1000,0 1200,50 C1300,75 1380,60 1440,50 L1440,100 L0,100 Z" fill="currentColor" opacity="0.5"/>
  <path d="M0,60 C300,20 600,100 900,60 C1100,30 1300,80 1440,60 L1440,100 L0,100 Z" fill="currentColor"/>
</svg>
```

### Diagonal (tecnología, agencias, moderno)
```html
<svg viewBox="0 0 1440 60" preserveAspectRatio="none">
  <polygon points="0,0 1440,60 1440,60 0,60" fill="currentColor"/>
</svg>
```

### Diagonal inversa
```html
<svg viewBox="0 0 1440 60" preserveAspectRatio="none">
  <polygon points="0,60 1440,0 1440,60 0,60" fill="currentColor"/>
</svg>
```

### Angular / montaña (construcción, industria)
```html
<svg viewBox="0 0 1440 80" preserveAspectRatio="none">
  <polygon points="0,80 720,0 1440,80" fill="currentColor"/>
</svg>
```

### Curved bottom (premium, lujo)
```html
<svg viewBox="0 0 1440 80" preserveAspectRatio="none">
  <path d="M0,0 Q720,80 1440,0 L1440,80 L0,80 Z" fill="currentColor"/>
</svg>
```

## Técnica 2 — clip-path (sin SVG, solo CSS)

```css
/* Diagonal simple */
.section-diagonal {
  clip-path: polygon(0 0, 100% 0, 100% 90%, 0 100%);
  margin-bottom: -5%;
}

/* Diagonal inversa */
.section-diagonal-inv {
  clip-path: polygon(0 0, 100% 5%, 100% 100%, 0 100%);
  margin-top: -5%;
}

/* Curva inferior */
.section-curved {
  clip-path: ellipse(55% 100% at 50% 0%);
}

/* Punta / chevron */
.section-chevron {
  clip-path: polygon(0 0, 100% 0, 100% 85%, 50% 100%, 0 85%);
}
```

## Técnica 3 — Overlap de secciones (sin corte visual)

En lugar de separarlas con una forma, la siguiente sección se superpone sobre la anterior con border-radius y sombra.

```css
.section-overlap {
  position: relative;
  z-index: 2;
  margin-top: -4rem;
  border-radius: 2rem 2rem 0 0;
  background: var(--color-bg);
  box-shadow: 0 -20px 60px rgba(0, 0, 0, 0.15);
}

/* Las secciones posteriores van subiendo el z-index */
.section-overlap:nth-child(3) { z-index: 3; }
.section-overlap:nth-child(4) { z-index: 4; }
```

## Cuándo usar cada forma según el sector

| Sector | Forma recomendada |
|--------|-------------------|
| Salud / bienestar / orgánico | Wave suave |
| Tecnología / SaaS / agencia | Diagonal o clip-path angular |
| Lujo / premium / belleza | Curved bottom o overlap |
| Construcción / industrial | Angular/montaña |
| Restauración / hostelería | Wave doble o overlap |
| Marketing / ecommerce | Diagonal inversa o clip-path |

## Reglas de implementación

```css
/* Contenedor de sección siempre con position: relative */
section {
  position: relative;
  overflow: hidden; /* evita que el SVG se salga */
}

/* El SVG divider siempre al final del contenido */
/* Su color debe ser el color de FONDO de la sección siguiente */
```

- Una forma por transición — no mezclar wave + diagonal en la misma página
- Elegir 1-2 formas para todo el proyecto (coherencia visual)
- En móvil, reducir la altura del divider: `@media (max-width: 768px) { .section-divider svg { height: 30px; } }`
- `overflow: hidden` en las secciones para evitar artefactos
- Nunca usar clip-path en secciones con `position: sticky`

## Reglas

- ✅ Elegir UNA familia de formas para todo el proyecto
- ✅ El color del SVG siempre debe coincidir con el fondo de la sección de destino
- ✅ `overflow: hidden` en el contenedor de la sección
- ❌ No mezclar más de 2 estilos diferentes de separador en la misma landing
- ❌ No usar clip-path y SVG en la misma transición

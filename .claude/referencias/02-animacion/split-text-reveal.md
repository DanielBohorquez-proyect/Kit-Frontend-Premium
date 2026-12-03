---
name: split-text-reveal
description: Revelado de texto animado — letras, palabras o líneas que aparecen al scrollear. Uno de los efectos más impactantes en landings premium. Usar para títulos hero, claims principales y cualquier texto que deba causar impacto visual. Implementar con GSAP SplitText (CDN Club) o con técnica manual CSS+JS.
---

# Split Text Reveal

## Cuándo usar

- Título hero de la landing
- Claims y propuestas de valor
- Secciones de impacto que deben "sorprender" al usuario
- Cualquier H1, H2 que quiera destacar visualmente

## Técnica A — Manual con CSS (sin plugins, funciona en HTML standalone)

La más ligera y compatible. No requiere GSAP SplitText (que es de pago).

```javascript
// Dividir texto en spans por letra
function splitTextIntoLetters(selector) {
  document.querySelectorAll(selector).forEach(el => {
    const text = el.textContent;
    el.innerHTML = text.split('').map((char, i) =>
      char === ' '
        ? '<span class="char space">&nbsp;</span>'
        : `<span class="char" style="--i:${i}">${char}</span>`
    ).join('');
  });
}

// Dividir por palabras (más limpio para frases largas)
function splitTextIntoWords(selector) {
  document.querySelectorAll(selector).forEach(el => {
    const words = el.textContent.split(' ');
    el.innerHTML = words.map((word, i) =>
      `<span class="word" style="--i:${i}"><span class="word-inner">${word}</span></span>`
    ).join(' ');
  });
}

splitTextIntoWords('.hero-title');
splitTextIntoLetters('.hero-subtitle');
```

```css
/* Revelado por palabras — las palabras "suben" desde abajo */
.word {
  overflow: hidden;
  display: inline-block;
  vertical-align: bottom;
}

.word-inner {
  display: inline-block;
  transform: translateY(110%);
  transition: transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(var(--i) * 0.05s);
}

.hero-title.revealed .word-inner {
  transform: translateY(0);
}

/* Revelado por letras — fade + slide */
.char {
  display: inline-block;
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.4s ease, transform 0.4s ease;
  transition-delay: calc(var(--i) * 0.03s);
}

.revealed .char {
  opacity: 1;
  transform: translateY(0);
}
```

```javascript
// Activar con IntersectionObserver
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      observer.unobserve(entry.target); // solo una vez
    }
  });
}, { threshold: 0.2 });

document.querySelectorAll('.hero-title, .hero-subtitle').forEach(el => {
  observer.observe(el);
});
```

## Técnica B — GSAP con ScrollTrigger (más potente)

```javascript
gsap.registerPlugin(ScrollTrigger);

// Revelar palabras con stagger al entrar en viewport
function animateTextReveal(selector) {
  document.querySelectorAll(selector).forEach(el => {
    const words = el.textContent.split(' ');
    el.innerHTML = words.map(word =>
      `<span class="word-wrap"><span class="word-inner">${word}</span></span>`
    ).join(' ');

    const wordInners = el.querySelectorAll('.word-inner');

    gsap.from(wordInners, {
      yPercent: 110,
      duration: 0.8,
      stagger: 0.06,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 85%",
        toggleActions: "play none none reverse"
      }
    });
  });
}

animateTextReveal('h1, h2, .claim');
```

```css
.word-wrap {
  overflow: hidden;
  display: inline-block;
  vertical-align: bottom;
}

.word-inner {
  display: inline-block;
}
```

## Técnica C — Efecto "typewriter" (máquina de escribir)

```javascript
function typewriter(element, text, speed = 50) {
  element.textContent = '';
  let i = 0;

  ScrollTrigger.create({
    trigger: element,
    start: "top 75%",
    onEnter: () => {
      const interval = setInterval(() => {
        element.textContent += text[i];
        i++;
        if (i >= text.length) clearInterval(interval);
      }, speed);
    },
    once: true
  });
}

typewriter(document.querySelector('.tagline'), 'Tu propuesta de valor aquí');
```

## Técnica D — Revelado línea a línea (más limpio para párrafos)

```javascript
function revealLines(selector) {
  document.querySelectorAll(selector).forEach(el => {
    // Dividir en líneas usando un truco de layout
    const text = el.innerHTML;
    const words = text.split(' ');
    el.innerHTML = words.map(w => `<span class="line-word">${w} </span>`).join('');

    gsap.from(el.querySelectorAll('.line-word'), {
      opacity: 0,
      y: 15,
      stagger: 0.02,
      duration: 0.5,
      ease: "power2.out",
      scrollTrigger: {
        trigger: el,
        start: "top 80%",
      }
    });
  });
}
```

## Reglas

- ✅ Usar `overflow: hidden` en el wrapper para que el efecto de "subida" quede limpio
- ✅ Añadir `will-change: transform` a los elementos animados para mejor rendimiento
- ✅ Respetar `prefers-reduced-motion` para accesibilidad
- ❌ No animar textos con más de 200 palabras por letra — usar por palabras o líneas
- ❌ No olvidar añadir `aria-label` al elemento original para lectores de pantalla

```css
/* Accesibilidad: respetar preferencia de movimiento reducido */
@media (prefers-reduced-motion: reduce) {
  .word-inner, .char { transition: none !important; transform: none !important; opacity: 1 !important; }
}
```

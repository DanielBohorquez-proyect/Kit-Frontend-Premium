---
name: social-proof-toasts
description: Notificaciones tipo toast que aparecen en la esquina inferior mostrando actividad reciente de otros usuarios ("María de Barcelona acaba de pedir presupuesto"). Muy efectivo para conversión por efecto de masa social. Usar SOLO con datos reales del cliente — nunca inventar. Claude debe preguntar exactamente los datos necesarios antes de implementar.
---

# Social Proof Toasts

## Cuándo usar

- **Solo si el cliente tiene casos de éxito o datos reales** — pedirlos explícitamente
- Si tiene testimonios con nombre y ciudad → ideal
- Si tiene leads o contactos recientes que puedan usarse de forma anónima → usar
- Si no tiene datos reales → NO implementar. Nunca inventar notificaciones falsas

## Preguntas OBLIGATORIAS que Claude debe hacer al cliente

Antes de implementar, Claude debe preguntar exactamente esto:

> **Para las notificaciones de actividad reciente, necesito estos datos reales:**
>
> 1. **¿Cuántos contactos/leads recibes aproximadamente por semana o mes?**
>    _(Para calibrar la frecuencia de aparición)_
>
> 2. **¿Tienes nombres de clientes recientes que hayan dado su permiso para mencionarlos?**
>    _(Nombre de pila es suficiente — no hace falta apellido)_
>
> 3. **¿De qué ciudades o zonas suelen venir tus clientes?**
>    _(Ejemplos: Madrid, Barcelona, Valencia, Sevilla... o "de toda España")_
>
> 4. **¿Qué acción realizan más tus clientes al contactarte?**
>    _(Ejemplos: "pedir presupuesto", "reservar cita", "llamar", "descargar la guía", "apuntarse al curso")_
>
> 5. **¿Cuánto tiempo llevas en activo y tienes datos de los últimos 30-60 días?**
>    _(Para que los toasts indiquen "hace X días" con coherencia)_
>
> 6. **¿Prefieres usar nombres y ciudades reales (más creíble) o una versión anonimizada?**
>    _(Ejemplo real: "Carlos de Madrid" vs anonimizado: "un usuario de Madrid")_

Con esas respuestas, construir el array de datos. Si el cliente no puede o no quiere proporcionar datos, no implementar esta función.

## Implementación completa

```javascript
// Array con datos REALES del cliente — nunca inventados
// Rellenar con las respuestas del cliente a las preguntas de arriba
const socialProofData = [
  { name: 'Carlos',   city: 'Madrid',    action: 'ha pedido presupuesto', time: 'hace 2 horas' },
  { name: 'María',    city: 'Barcelona', action: 'ha reservado cita',     time: 'hace 5 horas' },
  { name: 'Antonio',  city: 'Valencia',  action: 'ha pedido presupuesto', time: 'hace 1 día'   },
  { name: 'Lucía',    city: 'Sevilla',   action: 'ha pedido presupuesto', time: 'hace 2 días'  },
  { name: 'Roberto',  city: 'Bilbao',    action: 'ha reservado cita',     time: 'hace 3 días'  },
  // ... añadir tantos como datos reales tenga el cliente
];

class SocialProofToasts {
  constructor(data, options = {}) {
    this.data = data;
    this.opts = {
      delay: options.delay || 8000,        // ms antes de la primera notificación
      interval: options.interval || 18000, // ms entre notificaciones
      duration: options.duration || 5000,  // ms que está visible cada toast
      maxShown: options.maxShown || 4,     // máximo de toasts por sesión
    };

    this.shown = 0;
    this.usedIndices = new Set();

    // No mostrar si ya se han visto en esta sesión
    if (sessionStorage.getItem('sp_toasts_done')) return;

    setTimeout(() => this.showNext(), this.opts.delay);
  }

  getNextItem() {
    // Si ya usamos todos, reiniciar (pero no repetir el último)
    if (this.usedIndices.size >= this.data.length) {
      this.usedIndices.clear();
    }

    let index;
    do {
      index = Math.floor(Math.random() * this.data.length);
    } while (this.usedIndices.has(index));

    this.usedIndices.add(index);
    return this.data[index];
  }

  showNext() {
    if (this.shown >= this.opts.maxShown) {
      sessionStorage.setItem('sp_toasts_done', '1');
      return;
    }

    const item = this.getNextItem();
    this.createToast(item);
    this.shown++;

    if (this.shown < this.opts.maxShown) {
      setTimeout(() => this.showNext(), this.opts.interval);
    }
  }

  createToast(item) {
    const toast = document.createElement('div');
    toast.className = 'sp-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
      <div class="sp-toast__avatar" aria-hidden="true">
        ${item.name.charAt(0).toUpperCase()}
      </div>
      <div class="sp-toast__body">
        <strong>${item.name} de ${item.city}</strong>
        <span>${item.action}</span>
        <time>${item.time}</time>
      </div>
      <button class="sp-toast__close" aria-label="Cerrar notificación">&times;</button>
    `;

    document.body.appendChild(toast);

    // Animar entrada
    requestAnimationFrame(() => {
      requestAnimationFrame(() => toast.classList.add('sp-toast--visible'));
    });

    // Auto-cierre
    const timer = setTimeout(() => this.removeToast(toast), this.opts.duration);

    // Cierre manual
    toast.querySelector('.sp-toast__close').addEventListener('click', () => {
      clearTimeout(timer);
      this.removeToast(toast);
    });
  }

  removeToast(toast) {
    toast.classList.remove('sp-toast--visible');
    toast.classList.add('sp-toast--hiding');
    setTimeout(() => toast.remove(), 400);
  }
}

// Inicializar solo si hay datos
if (socialProofData.length > 0) {
  new SocialProofToasts(socialProofData, {
    delay: 10000,    // 10s antes de la primera — deja que lean el hero
    interval: 20000, // cada 20s
    duration: 6000,  // visible 6s
    maxShown: 4,     // máximo 4 por sesión
  });
}
```

```css
/* Contenedor del toast */
.sp-toast {
  position: fixed;
  bottom: 1.75rem;
  left: 1.75rem;
  z-index: 9980;

  display: flex;
  align-items: center;
  gap: 0.75rem;

  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  padding: 0.9rem 1rem;
  max-width: 300px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);

  /* Estado inicial — invisible y bajado */
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.sp-toast--visible {
  opacity: 1;
  transform: translateY(0);
}

.sp-toast--hiding {
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.sp-toast__avatar {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--color-primary);
  color: white;
  font-size: 1rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sp-toast__body {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  font-size: 0.82rem;
  line-height: 1.4;
  min-width: 0;
}

.sp-toast__body strong {
  font-weight: 700;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sp-toast__body span {
  color: var(--color-muted);
}

.sp-toast__body time {
  font-size: 0.72rem;
  color: var(--color-muted);
  opacity: 0.7;
}

.sp-toast__close {
  flex-shrink: 0;
  align-self: flex-start;
  background: none;
  border: none;
  color: var(--color-muted);
  font-size: 1rem;
  cursor: pointer;
  padding: 0 0.25rem;
  line-height: 1;
  opacity: 0.5;
  transition: opacity 0.2s ease;
}

.sp-toast__close:hover { opacity: 1; }

/* En móvil: colocar arriba para no solapar con WhatsApp */
@media (max-width: 768px) {
  .sp-toast {
    bottom: auto;
    top: 1rem;
    left: 1rem;
    right: 1rem;
    max-width: none;
  }
}
```

## Ejemplo de datos bien construidos según sector

```javascript
// Clínica / salud
{ name: 'Ana',    city: 'Madrid',    action: 'ha reservado consulta',      time: 'hace 3 horas' }

// Reforma / construcción
{ name: 'Javier', city: 'Valencia',  action: 'ha pedido presupuesto',      time: 'hace 1 día'   }

// Abogado / asesoría
{ name: 'Laura',  city: 'Barcelona', action: 'ha solicitado asesoramiento', time: 'hace 4 horas' }

// Academia / formación
{ name: 'Pablo',  city: 'Sevilla',   action: 'se ha apuntado al curso',    time: 'hace 2 días'  }

// Estetica / belleza
{ name: 'Carmen', city: 'Málaga',    action: 'ha reservado tratamiento',   time: 'hace 6 horas' }
```

## Reglas

- ✅ Solo datos reales — preguntar siempre antes de implementar
- ✅ Nombres de pila + ciudad: creíble y respetuoso con la privacidad
- ✅ Primera aparición: mínimo 8-10s tras cargar — no interrumpir la lectura del hero
- ✅ Máximo 4-5 toasts por sesión — más es spam
- ✅ `sessionStorage` para no repetir en la misma sesión
- ✅ Botón de cierre siempre visible
- ✅ `aria-live="polite"` para lectores de pantalla
- ❌ Nunca inventar datos ni usar nombres genéricos sin base real
- ❌ No usar `localStorage` — los toasts deben poder verse en visitas futuras
- ❌ No mostrar si el usuario está rellenando el formulario (detectar focus en inputs)

```javascript
// Pausar toasts si el usuario está en el formulario
document.querySelectorAll('form input, form textarea').forEach(input => {
  input.addEventListener('focus', () => document.body.classList.add('form-focused'));
  input.addEventListener('blur', () => document.body.classList.remove('form-focused'));
});
```

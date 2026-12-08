// ============================================================
// PIEZAS PARA DIBUJAR ESCENAS DE PORTADA (skill landing-escena-portada) · genérico, sin dependencias.
// Devuelven texto SVG para plantilla/assets/kit/escena.{css,js}. Coordenadas libres (habitual: lienzo de 600×600);
// después, recorta el viewBox al dibujo con escena(nombre, svg, '<x y ancho alto>').
// Estilo «línea + color por planos»: cada forma lleva su línea (T al cargar, D con el scroll) y detrás su plano (P/PO)
// con el MISMO trazado; los planos usan las tintas a…e del fondo (--es-a…--es-e), nunca colores sueltos.
// ============================================================
export const f = (n) => String(Math.round(n * 10) / 10);
export const at = (o) => Object.entries(o).map(([k, v]) => ` data-${k}="${v}"`).join('');
const tfm = ([x, y, s = 1, r = 0, k = 1]) => ` transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s * k)} ${f(s)})"`;

/** Grupo colocado en [x, y, escala, giro] (fijo). */
export const en = ([x, y, s = 1, r = 0]) => tfm([x, y, s, r]);
/** Grupo que se mueve con el scroll: empieza en «de» (también sin JS) y acaba en «a» durante el tramo t ('0.2 0.6').
 *  mas: { op: '' } aparece · { sale: '' } desaparece · { flota: 6 } flota hasta que empieza a moverse. Se pueden anidar. */
export const mueve = (de, a, t, html, mas = {}) => `<g${tfm(de)}${at({ mov: `${de.join(' ')}|${a.join(' ')}`, t, ...mas })}>${html}</g>`;
/** Línea que se dibuja al cargar (i = orden de la cascada). cls: grueso, muy-grueso, tenue, e-a, e-b. */
export const T = (d, i, cls = '') => `<path class="t ${cls}" pathLength="1" d="${d}" style="--i:${i}"/>`;
/** Línea que se dibuja con el scroll en el tramo t. */
export const D = (d, t, cls = '') => `<path class="d ${cls}" pathLength="1" d="${d}"${at({ traza: '', t })}/>`;
const cuando = ({ i = 0, t = '' }) => (t ? at({ op: '', t }) : ` style="--i:${i}"`);
/** Plano de color (c = 'a'…'e') con el trazado de su línea: al cargar ({ i }) o con el scroll ({ t }). */
export const P = (d, c, o = {}) => `<path class="pl pl--${c}${o.t ? '' : ' pc'}" d="${d}"${cuando(o)}/>`;
/** Plano circular. */
export const PO = (cx, cy, r, c, o = {}) => `<circle class="pl pl--${c}${o.t ? '' : ' pc'}" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"${cuando(o)}/>`;
/** Disco de fondo que da peso a la escena. */
export const escenario = (cx, cy, r) => `<circle class="pl pl--fondo pc" cx="${cx}" cy="${cy}" r="${r}" style="--i:-3"/>`;
/** Sombra en el suelo (elipse) bajo lo que pisa la línea del suelo. */
export const sombra = (cx, cy, rx) => `<ellipse class="sombra-suelo" cx="${cx}" cy="${cy}" rx="${rx}" ry="${f(Math.max(6, rx * 0.08))}"/>`;
/** Remate de la historia: brilla un instante al terminar (p > 0,96). Envuelve la marca real del cliente. */
export const firma = (html) => `<g class="firma">${html}</g>`;
/** Capa con profundidad para el ratón (0 = quieta … 0,6 = se mueve mucho). */
export const capa = (prof, html) => `<g data-prof="${prof}">${html}</g>`;

// ---------- Personas (pies en 0,0, mirando a la derecha) ----------
export const andante = (baston = false) => '<circle class="relleno-claro" cx="0" cy="-66" r="9"/><path d="M1 -55 Q-3 -40 0 -26"/><path d="M0 -26 L-7 0"/><path d="M0 -26 L7 0"/>'
  + (baston ? '<path d="M0 -48 L12 -33 M12 -33 V0"/>' : '<path d="M0 -50 L10 -34 M0 -50 L-8 -35"/>');
export const dePie = (brazos = 'M0 -52 L-10 -36 M0 -52 L10 -36') => `<circle class="relleno-claro" cx="0" cy="-70" r="9"/><path d="M0 -59 V-28 M0 -28 L-6 0 M0 -28 L6 0 ${brazos}"/>`;
export const sentado = () => '<circle class="relleno-claro" cx="0" cy="-58" r="9"/><path d="M0 -47 V-22 H20 V0 M0 -40 L14 -28"/>';
// Busto (cabeza en 0,0, radio r): cada persona con rasgos propios. Nunca la silueta genérica de «usuario» (parece un hueco de foto).
export const RASGOS = {
  corto: (r) => `<path class="pelo" d="M${f(-r)} ${f(-r * 0.15)} A${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r * 0.15)} C${f(r * 0.55)} ${f(-r * 0.62)} ${f(-r * 0.4)} ${f(-r * 0.5)} ${f(-r)} ${f(-r * 0.15)} Z"/>`,
  canas: (r) => [-1, 1].map((d) => `<circle class="pelo pelo--canas" cx="${f(d * r * 0.86)}" cy="${f(-r * 0.32)}" r="${f(r * 0.3)}"/>`).join(''),
  mono: (r) => RASGOS.corto(r) + `<circle class="pelo" cy="${f(-r * 1.12)}" r="${f(r * 0.36)}"/>`,
  gafas: (r) => `<path class="gafas" d="M${f(-r * 0.08)} ${f(-r * 0.12)} H${f(r * 0.08)}"/><circle class="gafas" cx="${f(-r * 0.32)}" cy="${f(-r * 0.12)}" r="${f(r * 0.24)}"/><circle class="gafas" cx="${f(r * 0.32)}" cy="${f(-r * 0.12)}" r="${f(r * 0.24)}"/>`,
  cascos: (r) => `<path class="gafas" d="M${f(-r * 1.08)} ${f(r * 0.05)} A${f(r * 1.08)} ${f(r * 1.08)} 0 0 1 ${f(r * 1.08)} ${f(r * 0.05)} M${f(r * 1.02)} ${f(r * 0.3)} Q${f(r * 0.85)} ${f(r * 0.85)} ${f(r * 0.25)} ${f(r * 0.72)}"/><rect class="pelo" x="${f(-r * 1.28)}" y="${f(-r * 0.2)}" width="${f(r * 0.36)}" height="${f(r * 0.6)}" rx="${f(r * 0.12)}"/><rect class="pelo" x="${f(r * 0.92)}" y="${f(-r * 0.2)}" width="${f(r * 0.36)}" height="${f(r * 0.6)}" rx="${f(r * 0.12)}"/>`,
  barba: (r) => `<path class="barba" d="M${f(-r * 0.72)} ${f(r * 0.3)} Q0 ${f(r * 1.25)} ${f(r * 0.72)} ${f(r * 0.3)} Q0 ${f(r * 0.72)} ${f(-r * 0.72)} ${f(r * 0.3)} Z"/>`,
  pendiente: (r) => `<circle class="pendiente" cx="${f(-r * 0.98)}" cy="${f(r * 0.35)}" r="${f(r * 0.13)}"/><circle class="pendiente" cx="${f(r * 0.98)}" cy="${f(r * 0.35)}" r="${f(r * 0.13)}"/>`,
  mano: (r) => `<path class="brazo" d="M${f(r * 1.25)} ${f(r * 1.35)} L${f(r * 1.75)} ${f(-r * 0.15)}"/><circle class="palma" cx="${f(r * 1.8)}" cy="${f(-r * 0.4)}" r="${f(r * 0.3)}"/>`,
};
const ATRAS = { melena: (r) => `<path class="pelo" d="M${f(-r * 1.12)} ${f(r * 0.85)} V${f(-r * 0.1)} A${f(r * 1.12)} ${f(r * 1.12)} 0 0 1 ${f(r * 1.12)} ${f(-r * 0.1)} V${f(r * 0.85)} Z"/>` };
export const ojos = (r) => `<circle class="ojo" cx="${f(-r * 0.32)}" cy="${f(-r * 0.12)}" r="${f(Math.max(1.6, r * 0.09))}"/><circle class="ojo" cx="${f(r * 0.32)}" cy="${f(-r * 0.12)}" r="${f(Math.max(1.6, r * 0.09))}"/>`;
export const sonrisa = (r) => `<path class="boca" d="M${f(-r * 0.3)} ${f(r * 0.3)} Q0 ${f(r * 0.55)} ${f(r * 0.3)} ${f(r * 0.3)}"/>`;
/** Busto de línea en un color (p. ej. 'var(--es-b)'). rasgos: corto, canas, mono, melena, gafas, cascos, barba, pendiente, mano. */
export const busto = (r, color, { cara = ojos(r) + sonrisa(r), rasgos = [] } = {}) => {
  const malos = rasgos.filter((k) => !RASGOS[k] && !ATRAS[k]); if (malos.length) throw new Error('busto: rasgos desconocidos: ' + malos.join(', '));
  return `<g class="busto" style="color:${color}">${rasgos.filter((k) => ATRAS[k]).map((k) => ATRAS[k](r)).join('')}<path class="hombros" d="M${f(-r * 1.75)} ${f(r * 2.1)} C${f(-r * 1.75)} ${f(r * 0.95)} ${f(-r * 0.95)} ${f(r * 0.6)} 0 ${f(r * 0.6)} C${f(r * 0.95)} ${f(r * 0.6)} ${f(r * 1.75)} ${f(r * 0.95)} ${f(r * 1.75)} ${f(r * 2.1)} Z"/><circle class="cara" r="${r}"/>${rasgos.filter((k) => RASGOS[k]).map((k) => RASGOS[k](r)).join('')}${cara}</g>`;
};

// ---------- Formas sueltas ----------
export const estrella = (r) => `M${Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; return `${f(q * Math.cos(a))} ${f(q * Math.sin(a))}`; }).join(' L')} Z`;
export const nube = 'M0 0 H70 C80 0 82 -16 70 -18 C68 -32 48 -34 42 -24 C36 -36 14 -34 14 -20 C2 -22 -4 0 0 0 Z';
/** Casa de perfil (base en y, centro x, medio ancho w, alto de pared h, alto de tejado k). */
export const casa = (x, y, w, h, k) => `M${f(x - w)} ${y} V${f(y - h)} L${x} ${f(y - h - k)} L${f(x + w)} ${f(y - h)} V${y} Z`;
export const engranaje = (n, R, r) => { const p = []; for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI, w = Math.PI / n; [[a - w * 0.55, r], [a - w * 0.3, R], [a + w * 0.3, R], [a + w * 0.55, r]].forEach(([b, q]) => p.push(`${f(q * Math.cos(b))} ${f(q * Math.sin(b))}`)); } return `M${p.join(' L')} Z`; };

/** Envoltorio final. viewBox recortado a la zona con dibujo («x y ancho alto»): así llena su sitio en todos los tamaños. */
export const escena = (nombre, svg, viewBox = '0 0 600 600') => {
  const [, , w, h] = viewBox.split(/\s+/);
  return `<div class="escena" data-escena="${nombre}" style="--ar:${w}/${h}" aria-hidden="true"><svg viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet" focusable="false">${svg}</svg></div>`;
};

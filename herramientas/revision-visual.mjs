// Revisión visual de TODAS las páginas: capturas completas + detector de fallos de maquetación.
// Detecta: desborde horizontal, textos cortados, textos que se pisan, imágenes deformadas, botones de 3+ líneas o que se salen, contenedores descentrados.
// Uso: node herramientas/revision-visual.mjs clientes/<c> <carpeta-salida> [--fotos] [--solo=pagina.html]   (requiere servir.mjs clientes/<c> en :4183)
import { chromium } from 'playwright'; import { readdirSync, mkdirSync } from 'node:fs';
const [CLI, S] = process.argv.slice(2); if (!CLI || !S) { console.error('Uso: node herramientas/revision-visual.mjs clientes/<c> <carpeta-salida> [--fotos] [--solo=pagina.html]'); process.exit(1); }
mkdirSync(S, { recursive: true }); const fotos = process.argv.includes('--fotos'); const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7);
const PAG = readdirSync(CLI).filter((x) => x.endsWith('.html') && x !== 'client-original.html' && (!solo || solo === x));
const VP = [['320', 320, 640], ['390', 390, 844], ['820', 820, 1180], ['1180', 1180, 820], ['1440', 1440, 900], ['1920', 1920, 1080]];
const b = await chromium.launch(); let total = 0;
for (const [n, width, height] of VP) {
  const c = await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: width < 900, hasTouch: width < 1200 });
  const p = await c.newPage();
  for (const f of PAG) {
    const errs = []; p.removeAllListeners('pageerror'); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:4183/' + f); await p.waitForTimeout(500);
    await p.click('[data-cookies="rechazar"]', { timeout: 300 }).catch(() => {}); // aviso de cookies fuera (si lo hay)
    await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const out = []; const W = document.documentElement.clientWidth; const vis = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .1 && q.width > 1 && q.height > 1; };
      const id = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ` «${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 34)}»`;
      const desliza = (e) => { for (let k = e.parentElement; k && k !== document.body; k = k.parentElement) if (/auto|scroll/.test(getComputedStyle(k).overflowX)) return true; return false; };
      const fuera = '[aria-hidden="true"], .sr-only, .hp, .menu, dialog, .cookies, svg, .marquee, .skip, [hidden]';
      if (document.documentElement.scrollWidth > W) out.push(`DESBORDE ${document.documentElement.scrollWidth - W}px`);
      const textos = [...document.querySelectorAll('h1,h2,h3,h4,p,a,button,li,span,strong,small,label,td,th,summary,figcaption,cite,dd,dt,time')].filter((e) => !e.closest(fuera) && !e.closest('details:not([open]) > p, .pub__pdf, thead') && vis(e) && [...e.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim().length > 1));
      const cajas = [];
      for (const e of textos) {
        const rg = document.createRange(); rg.selectNodeContents(e); const q = rg.getBoundingClientRect(); if (!q.width || desliza(e)) continue;
        if ((q.right > W + 1 || q.left < -1) && !e.closest('.barra-desliza,[data-desliza]')) out.push(`FUERA ${id(e)} ${Math.round(q.left)}→${Math.round(q.right)}`);
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/hidden|clip/.test(s.overflowX + s.overflowY)) { const k = a.getBoundingClientRect(); if (q.right > k.right + 2 || q.left < k.left - 2 || q.bottom > k.bottom + 2 || q.top < k.top - 2) { out.push(`CORTADO ${id(e)} en ${id(a).split(' «')[0]}`); break; } } }
        if (!e.matches('.pub__txt strong,th') && !e.querySelector('svg,h1,h2,h3,h4,p,a,button,span,strong,small,label,em')) cajas.push([e, q]);
        if (e.matches('.btn')) { const lh = parseFloat(getComputedStyle(e).lineHeight) || 22; if (e.getBoundingClientRect().height > lh * 3 + 34) out.push(`BOTÓN ALTO ${id(e)}`); }
      }
      for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length && j < i + 60; j++) { const [a, x] = cajas[i], [d, y] = cajas[j]; if (a.contains(d) || d.contains(a)) continue; const ox = Math.min(x.right, y.right) - Math.max(x.left, y.left), oy = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
        const fija = (e) => { for (let k = e; k && k !== document.body; k = k.parentElement) if (/fixed|sticky/.test(getComputedStyle(k).position)) return true; return false; };
        if (ox > 6 && oy > 8 && !fija(a) && !fija(d)) out.push(`SE PISAN ${id(a)} ↔ ${id(d)}`); }
      document.querySelectorAll('main img, footer img, header img').forEach((im) => { if (!vis(im) || !im.naturalWidth) { if (im.complete && !im.naturalWidth && im.getAttribute('src')) out.push(`IMAGEN ROTA ${im.getAttribute('src')}`); return; } const q = im.getBoundingClientRect(); const fit = getComputedStyle(im).objectFit; if (fit === 'fill' && !im.closest('[aria-hidden="true"]') && Math.abs((q.width / q.height) / (im.naturalWidth / im.naturalHeight) - 1) > .06) out.push(`DEFORMADA ${im.getAttribute('src')}`); });
      const lados = [...document.querySelectorAll('main .contenedor')].filter(vis).map((e) => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(W - q.right), e]; });
      lados.forEach(([l, d, e]) => { if (Math.abs(l - d) > 2) out.push(`DESCENTRADO ${id(e).split(' «')[0]} ${l}/${d}`); });
      document.querySelectorAll('.formulario,.card,.ticket,.testi2,.paso3,.centro,.persona').forEach((k) => { if (!vis(k) || desliza(k)) return; const a = k.getBoundingClientRect(); [...k.querySelectorAll('*')].forEach((e) => { if (e.closest('svg,.hp,.sr-only,[hidden],[aria-hidden="true"]') || !vis(e)) return; const q = e.getBoundingClientRect(); if (q.right > a.right + 1 || q.left < a.left - 1) out.push(`SE SALE ${id(e)} de ${id(k).split(' «')[0]} (+${Math.round(Math.max(q.right - a.right, a.left - q.left))}px)`); }); });
      document.querySelectorAll('.anillos').forEach((s) => { const k = s.closest('.card,.paso3,.modalidad'); if (!k || !vis(s)) return; const r = s.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2, rad = r.width * .42; [...k.querySelectorAll('h3,p,li,strong')].forEach((e) => { if (e.querySelector('p,li')) return; const rg = document.createRange(); rg.selectNodeContents(e); for (const q of rg.getClientRects()) { const px = Math.max(q.left, Math.min(cx, q.right)), py = Math.max(q.top + 4, Math.min(cy, q.bottom - 4)); if (Math.hypot(px - cx, py - cy) < rad - 3) { out.push(`ANILLO SOBRE TEXTO ${id(e)}`); break; } } }); });
      document.querySelectorAll('.barra-movil').forEach((e) => { if (vis(e)) { const q = e.getBoundingClientRect(); if (q.left < 0 || q.right > W || [...e.children].some((h) => h.getBoundingClientRect().right > q.right + 1)) out.push(`BARRA MÓVIL se sale ${Math.round(q.left)}→${Math.round(q.right)}`); } });
      return [...new Set(out)];
    });
    errs.forEach((e) => r.push('JS ' + e)); total += r.length;
    if (r.length) console.log(`\n${n} · ${f}\n  ` + r.slice(0, 14).join('\n  '));
    if (fotos && ['390', '820', '1440'].includes(n)) { await p.addStyleTag({ content: '.header,.barra-movil,.cookies,.progreso{position:absolute!important}.barra-movil{display:none!important}' }); await p.screenshot({ path: `${S}/${f.replace('.html', '')}-${n}.png`, fullPage: true }); }
  }
  await c.close();
}
await b.close(); console.log(`\n${total} avisos en ${PAG.length} páginas × ${VP.length} tamaños`);

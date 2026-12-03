#!/usr/bin/env node
// Validador rápido de landings. Dos modos:
//  - Hook PostToolUse: recibe JSON por stdin con tool_input.file_path.
//  - CLI: node herramientas/validar-html.mjs <archivo.html> [...]
// Sale con código 2 (feedback para Claude) si encuentra errores; 0 si todo OK.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';

const GSAP_OK = '3.15.1';
const LENIS_OK = '1.3.29';

function validar(file) {
  const errores = [];
  const avisos = [];
  const html = readFileSync(file, 'utf8');
  const dir = dirname(file);

  // 1. Recursos locales referenciados que no existen
  const refs = new Set();
  const re = /\b(?:src|href|poster|data-src)\s*=\s*["']([^"'#]+)["']/gi;
  for (const m of html.matchAll(re)) refs.add(m[1]);
  for (const m of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    m[1].split(',').forEach((p) => refs.add(p.trim().split(/\s+/)[0]));
  }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(m[1]);
  for (const r of refs) {
    if (/^(https?:|data:|mailto:|tel:|javascript:|\/\/|\$\{|#|%23)/i.test(r) || r.includes('{{')) continue;
    let ruta;
    try { ruta = decodeURIComponent(r.split('?')[0]); } catch { ruta = r; }
    if (!ruta || ruta.startsWith('/')) continue;
    if (!existsSync(resolve(dir, ruta))) errores.push(`Recurso local inexistente: ${r}`);
  }

  // 2. Vídeos sin poster (pantalla vacía mientras carga)
  const videos = html.match(/<video\b[^>]*>/gi) || [];
  videos.forEach((v) => {
    if (!/\bposter\s*=/.test(v)) errores.push(`<video> sin poster: ${v.slice(0, 80)}…`);
    if (/\bautoplay\b/.test(v) && !(/\bmuted\b/.test(v) && /\bplaysinline\b/.test(v)))
      errores.push('<video autoplay> sin muted + playsinline (no arrancará en iOS)');
  });

  // 3. Formularios: solo endpoint interno (API_CONTRACT.md); nunca webhooks de n8n en el frontend
  if (/<form\b/i.test(html)) {
    if (/\bdata-webhook\s*=/i.test(html))
      errores.push('Formulario con data-webhook: prohibido en el frontend. Usa data-endpoint="<tipo>" según API_CONTRACT.md.');
    for (const bloque of html.split(/<form\b/i).slice(1)) {
      const apertura = bloque.slice(0, bloque.indexOf('>') + 1);
      const cuerpo = bloque.split(/<\/form>/i)[0];
      if (/name=["']rgpd["']/i.test(cuerpo) && !/\bdata-endpoint\s*=\s*["'][^"']+["']/i.test(apertura))
        avisos.push(`Formulario sin data-endpoint (en local, modo pruebas; publicado, no enviará: tipo según API_CONTRACT.md): <form${apertura.slice(0, 70)}…`);
    }
    if (!/type=["']checkbox["'][^>]*name=["']rgpd["']|name=["']rgpd["'][^>]*type=["']checkbox["']/i.test(html))
      errores.push('Formulario sin checkbox RGPD (name="rgpd").');
    if (/name=["']rgpd["'][^>]*\bchecked\b/i.test(html)) errores.push('Checkbox RGPD marcado por defecto.');
  }

  // 3b. Secretos y URLs de backend en el frontend (HTML + JS local enlazado): siempre error
  const jsLocal = [...html.matchAll(/<script[^>]+src=["']([^"':]+\.m?js)(?:\?[^"']*)?["']/gi)]
    .map((m) => resolve(dir, m[1])).filter(existsSync).map((f) => [basename(f), readFileSync(f, 'utf8')]);
  const PROHIBIDO = [
    [/https?:\/\/[^\s"'`<>]*\/webhook(?:-test)?\/[^\s"'`<>]*/i, 'URL de webhook (n8n)'],
    [/https?:\/\/[^\s"'`<>]*(?:\bn8n\b|hstgr\.cloud)[^\s"'`<>]*/i, 'URL del servidor n8n'],
    [/xkeysib-[A-Za-z0-9]{20,}/, 'clave de API de Brevo'],
    [/\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{10,}/, 'clave secreta de Stripe'],
    [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}/, 'token JWT (API key de n8n, Calendly…)'],
    [/\bBearer\s+[A-Za-z0-9._~+/-]{16,}/, 'cabecera Authorization con token'],
    [/\b(?:api[_-]?key|secret|client[_-]?secret|access[_-]?token|password)\s*[:=]\s*["'`][^"'`\s]{12,}["'`]/i, 'clave o token escrito en el código'],
  ];
  for (const [nombre, texto] of [['HTML', html], ...jsLocal]) {
    for (const [re, que] of PROHIBIDO) {
      const m = texto.match(re);
      if (m) errores.push(`${que} en ${nombre} («${m[0].slice(0, 60)}»): prohibido en el frontend. Los formularios solo hablan con el endpoint interno de API_CONTRACT.md.`);
    }
  }

  // 4. Versiones de CDN
  for (const m of html.matchAll(/gsap\/(\d+\.\d+\.\d+)\//g))
    if (m[1] !== GSAP_OK) errores.push(`GSAP ${m[1]} en CDN; usa ${GSAP_OK}.`);
  for (const m of html.matchAll(/lenis@(\d+\.\d+\.\d+)/g))
    if (m[1] !== LENIS_OK) avisos.push(`Lenis ${m[1]}; versión del kit: ${LENIS_OK}.`);

  // 5. Básicos de calidad
  if (!/<meta[^>]+name=["']viewport["']/i.test(html)) errores.push('Falta <meta name="viewport">.');
  if (!/<html[^>]+lang=/i.test(html)) avisos.push('Falta atributo lang en <html>.');
  // También cuenta el CSS local enlazado (<link rel="stylesheet" href="...">)
  const cssLocal = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"':]+\.css)["']/gi)]
    .map((m) => resolve(dir, m[1])).filter(existsSync).map((f) => readFileSync(f, 'utf8')).join('\n');
  // Llaves del CSS: una «}» de más anula en silencio la regla siguiente (rompió la estantería de la Biblioteca)
  let nivel = 0, linea = 1;
  for (const c of cssLocal.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/"[^"\n]*"/g, '')) {
    if (c === '\n') linea++; else if (c === '{') nivel++;
    else if (c === '}' && --nivel < 0) { errores.push(`CSS local: llave } de más hacia la línea ${linea}`); nivel = 0; }
  }
  if (nivel > 0) errores.push(`CSS local: ${nivel} llave(s) sin cerrar`);
  if (!/prefers-reduced-motion/.test(html + cssLocal)) avisos.push('Sin soporte prefers-reduced-motion.');
  const maxW = (html.match(/@media[^{]*max-width/g) || []).length;
  const minW = (html.match(/@media[^{]*min-width/g) || []).length;
  if (maxW > minW && maxW > 3) avisos.push(`CSS desktop-first (${maxW} max-width vs ${minW} min-width). El kit es mobile-first.`);

  return { errores: [...new Set(errores)], avisos: [...new Set(avisos)] };
}

async function leerStdin() {
  if (process.stdin.isTTY) return null;
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data;
}

const args = process.argv.slice(2);
let archivos = args;
let modoHook = false;
if (!archivos.length) {
  const raw = await leerStdin();
  if (!raw) { console.error('Uso: node herramientas/validar-html.mjs <archivo.html>'); process.exit(1); }
  try {
    const fp = JSON.parse(raw.replace(/^﻿/, ''))?.tool_input?.file_path;
    if (!fp) process.exit(0);
    archivos = [fp];
    modoHook = true;
  } catch { process.exit(0); }
}

let hayErrores = false;
const salida = [];
for (const f of archivos) {
  const norm = f.replace(/\\/g, '/');
  if (!/\.html?$/i.test(norm) || !/(^|\/)(clientes|plantilla|frontend)\//.test(norm) || basename(norm) === 'client-original.html') continue;
  if (/(^|\/)plantilla\/componentes\/|\/_(parciales|fuentes|entregables|historico|traspaso-backend)\/|\/(emails-html|wp-export|PARA-N8N|PARA-NETLIFY)\//.test(norm)) continue; // fragmentos, documentos o generados
  if (!existsSync(f)) continue;
  const { errores, avisos } = validar(f);
  if (errores.length || avisos.length || !modoHook) {
    salida.push(`\n[validar-html] ${norm}`);
    errores.forEach((e) => salida.push(`  ✗ ${e}`));
    avisos.forEach((a) => salida.push(`  ! ${a}`));
    if (!errores.length && !avisos.length) salida.push('  ✓ Sin problemas');
  }
  if (errores.length) hayErrores = true;
}
if (salida.length) (hayErrores ? console.error : console.log)(salida.join('\n'));
process.exit(hayErrores && modoHook ? 2 : hayErrores ? 1 : 0);

#!/usr/bin/env node
// Optimiza vídeos e imágenes de un cliente SIN tocar los originales.
// Salida: clientes/<cliente>/assets/optimizado/ + medios.json (manifiesto)
//
// Uso:
//   node herramientas/optimizar-media.mjs clientes/<c> [--webm] [--secuencia=nombre.mp4] [--frames=120]
//
// Por cada vídeo (mp4/mov/webm/gif) genera:
//   <base>-desktop.mp4   H.264, máx 1920px, sin audio, faststart (arranca antes de descargar entero)
//   <base>-movil.mp4     H.264 720px. Horizontal → recorte central 4:5. Vertical → 9:16.
//   <base>-poster.jpg / <base>-poster-movil.jpg   primer fotograma útil (evita la "caja vacía")
//   <base>-desktop.webm  (solo con --webm, VP9, más ligero en Chrome/Firefox)
// --secuencia genera frames WebP para scroll estilo Apple (canvas), no un MP4 arrastrado:
//   <base>-frames/ (escritorio, --frames=120) y <base>-frames-movil/ (--frames-movil=60, vertical 3:4).
//   --ancho-frames=1920 / --ancho-frames-movil=1080: fotogramas más anchos (por defecto 1440 y 720) si el clip es 4K.
//   --calidad-frames=85: calidad WebP de los fotogramas (por defecto 72; más = más nítido y más peso).
// Por cada imagen jpg/png > 150 KB genera <base>-1920.webp y <base>-800.webp.
import { spawnSync } from 'node:child_process';
import { readdirSync, statSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { join, extname, basename, resolve } from 'node:path';
import ffmpegPath from 'ffmpeg-static';

const args = process.argv.slice(2);
const dirCliente = args.find((a) => !a.startsWith('--'));
if (!dirCliente || !existsSync(dirCliente)) {
  console.error('Uso: node herramientas/optimizar-media.mjs clientes/<carpeta-cliente> [--webm] [--secuencia=video.mp4] [--frames=120]');
  process.exit(1);
}
const conWebm = args.includes('--webm');
const secuencia = args.find((a) => a.startsWith('--secuencia='))?.split('=')[1];
const maxFrames = Number(args.find((a) => a.startsWith('--frames='))?.split('=')[1] || 120);
const forzar = args.includes('--forzar');

const salida = resolve(dirCliente, 'assets', 'optimizado');
mkdirSync(salida, { recursive: true });

const VIDEO = ['.mp4', '.mov', '.webm', '.m4v', '.gif'];
const IMG = ['.jpg', '.jpeg', '.png'];

function ff(argv) {
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-y', ...argv], { encoding: 'utf8', maxBuffer: 1 << 26 });
  return r;
}

function info(file) {
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const t = r.stderr || '';
  const m = t.match(/Video:.*?(\d{2,5})x(\d{2,5})/);
  let w = m ? +m[1] : 0, h = m ? +m[2] : 0;
  const rot = t.match(/rotation of (-?\d+(?:\.\d+)?)/);
  if (rot && Math.abs(Math.round(+rot[1])) % 180 === 90) [w, h] = [h, w];
  const d = t.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
  const dur = d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0;
  const fps = +(t.match(/(\d+(?:\.\d+)?) fps/)?.[1] || 0);
  return { w, h, dur: +dur.toFixed(2), fps, orientacion: w > h ? 'horizontal' : w < h ? 'vertical' : 'cuadrado' };
}

// Detecta bandas negras (letterbox/pillarbox) y devuelve "w:h:x:y" o null
function detectarBandas(file, i) {
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-i', file, '-vf', 'cropdetect=limit=24:round=2:reset=0', '-frames:v', '90', '-f', 'null', '-'], { encoding: 'utf8' });
  const todos = [...(r.stderr || '').matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
  if (!todos.length) return null;
  const [, w, h, x, y] = todos.at(-1).map(Number);
  // Solo recortar si quita al menos un 3 % en algún eje
  if (w >= i.w * 0.97 && h >= i.h * 0.97) return null;
  return { w, h, x, y, filtro: `crop=${w}:${h}:${x}:${y}` };
}

const kb = (f) => Math.round(statSync(f).size / 1024);
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
const yaExiste = (f) => !forzar && existsSync(f);

// Recoge medios del cliente: raíz y assets/ (recursivo, excepto optimizado/)
function recoger(dir, acc = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) { if (n !== 'optimizado' && n !== 'node_modules') recoger(p, acc); continue; }
    acc.push(p);
  }
  return acc;
}

const manifiesto = { generado: new Date().toISOString(), videos: [], imagenes: [] };
const archivos = recoger(resolve(dirCliente));

for (const f of archivos) {
  const ext = extname(f).toLowerCase();
  const base = slug(basename(f, extname(f)));

  const solo = args.find((a) => a.startsWith('--solo='))?.split('=')[1]?.split(',');
  if (solo && !solo.some((s) => basename(f).includes(s))) continue;

  if (VIDEO.includes(ext)) {
    const i = info(f);
    console.log(`▶ Vídeo ${basename(f)} — ${i.w}x${i.h} ${i.orientacion}, ${i.dur}s, ${kb(f)} KB`);
    // --recorte=w:h:x:y fuerza un recorte manual (p. ej. quitar marcas de agua de vídeos IA)
    const manual = args.find((a) => a.startsWith('--recorte='))?.split('=')[1];
    const bandas = manual
      ? (([w, h, x, y]) => ({ w, h, x, y, filtro: `crop=${manual}` }))(manual.split(':').map(Number))
      : args.includes('--bandas') ? detectarBandas(f, i) : null; // opt-in: falla con fondos oscuros reales
    // Mejoras para clips de baja calidad (p. ej. GIF de Gemini a 640 px y 10 fps):
    //   --interpolar=30  fotogramas intermedios por movimiento  · --escalar=2  ampliación lanczos + enfoque suave
    //   --pingpong       adelante + atrás = bucle sin salto
    const interp = args.find((a) => a.startsWith('--interpolar='))?.split('=')[1];
    const escalar = args.find((a) => a.startsWith('--escalar='))?.split('=')[1];
    // --duracion=5 recorta a los N primeros segundos; --bucle-suave funde el final con el inicio (0,6 s) para que el loop no salte
    const duracion = +(args.find((a) => a.startsWith('--duracion='))?.split('=')[1] || 0);
    const fundido = +(args.find((a) => a.startsWith('--fundido='))?.split('=')[1] || 0.6);
    // --inicio=1.5 salta los primeros segundos (p. ej. personas aún quietas) antes de recortar y hacer el bucle
    const inicio = +(args.find((a) => a.startsWith('--inicio='))?.split('=')[1] || 0);
    if (inicio && i.dur < inicio + (duracion || 0) + (args.includes('--bucle-suave') ? fundido : 0)) throw new Error(`${basename(f)} dura ${i.dur}s: no alcanza para --inicio=${inicio} + duración + fundido`);
    if (inicio) i.dur -= inicio;
    const salto = inicio ? `trim=start=${inicio},setpts=PTS-STARTPTS` : '';
    const corte = duracion && (args.includes('--bucle-suave') && i.dur >= duracion + fundido
      ? `trim=0:${duracion + fundido},setpts=PTS-STARTPTS,split[cuerpo][cabeza];[cuerpo]trim=${fundido}:${duracion + fundido},setpts=PTS-STARTPTS[c2];[cabeza]trim=0:${fundido},setpts=PTS-STARTPTS[h2];[c2][h2]xfade=transition=fade:duration=${fundido}:offset=${duracion - fundido}`
      : `trim=0:${duracion},setpts=PTS-STARTPTS`);
    const recorteTiempo = [salto, corte].filter(Boolean).join(',');
    if (duracion) i.dur = Math.min(i.dur, duracion);
    const filtrosPre = [
      recorteTiempo,
      bandas?.filtro,
      interp && `minterpolate=fps=${interp}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`,
      escalar && `scale=iw*${escalar}:ih*${escalar}:flags=lanczos,unsharp=5:5:0.5:5:5:0`,
      args.includes('--pingpong') && 'split[ida][vuelta];[vuelta]reverse[atras];[ida][atras]concat=n=2:v=1',
    ].filter(Boolean);
    const pre = filtrosPre.length ? filtrosPre.join(',') + ',' : '';
    if (escalar) { i.w *= +escalar; i.h *= +escalar; }
    if (bandas) {
      console.log(`  ✂ Bandas negras detectadas → recorte ${bandas.w}x${bandas.h}`);
      i.recorte = bandas.filtro; i.w = bandas.w; i.h = bandas.h;
      i.orientacion = i.w > i.h ? 'horizontal' : i.w < i.h ? 'vertical' : 'cuadrado';
    }
    const out = {
      original: basename(f), ...i,
      desktop: `${base}-desktop.mp4`, movil: `${base}-movil.mp4`,
      poster: `${base}-poster.jpg`, posterMovil: `${base}-poster-movil.jpg`,
    };
    const dsk = join(salida, out.desktop);
    const mov = join(salida, out.movil);
    const comunes = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

    // Desktop: limitar al lado largo 1920 (vertical: alto 1920)
    const escalaDsk = i.orientacion === 'vertical' ? 'scale=-2:min(1920\\,ih)' : 'scale=min(1920\\,iw):-2';
    // --calidad=18 baja el CRF (más nitidez, más peso). Por defecto 24 desktop / 27 móvil.
    const crf = args.find((a) => a.startsWith('--calidad='))?.split('=')[1];
    if (!yaExiste(dsk)) ff(['-i', f, '-vf', pre + escalaDsk, '-r', '30', '-crf', crf || '24', ...comunes, dsk]);

    // Móvil: horizontal → recorte central 4:5 ; vertical → 9:16 720x1280
    // --movil-horizontal: conserva el encuadre (grupos de personas, escenas anchas) en lugar del recorte 4:5
    const vfMov = i.orientacion === 'horizontal' && !args.includes('--movil-horizontal')
      ? 'crop=ih*4/5:ih,scale=720:-2'
      : 'scale=720:-2';
    if (!yaExiste(mov)) ff(['-i', f, '-vf', pre + vfMov, '-r', '30', '-crf', crf ? String(+crf + 2) : '27', ...comunes, mov]);

    // Posters (fotograma a 0,4 s o el primero si es muy corto)
    const ss = i.dur > 1 ? '0.4' : '0';
    if (!yaExiste(join(salida, out.poster))) ff(['-ss', ss, '-i', dsk, '-frames:v', '1', '-q:v', '3', join(salida, out.poster)]);
    if (!yaExiste(join(salida, out.posterMovil))) ff(['-ss', ss, '-i', mov, '-frames:v', '1', '-q:v', '3', join(salida, out.posterMovil)]);

    if (conWebm) {
      out.webm = `${base}-desktop.webm`;
      const wb = join(salida, out.webm);
      if (!yaExiste(wb)) ff(['-i', dsk, '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-deadline', 'good', wb]);
    }

    for (const k of ['desktop', 'movil', 'poster', 'posterMovil', 'webm']) {
      if (out[k] && existsSync(join(salida, out[k]))) out[`${k}KB`] = kb(join(salida, out[k]));
      else if (out[k]) console.warn(`  ✗ No se generó ${out[k]}`);
    }
    out.originalKB = kb(f);

    // Secuencia de frames para scroll-scrub (skill landing-scroll-video): escritorio + móvil (mitad de frames,
    // recorte vertical 3:4 si el original es horizontal, salvo --movil-horizontal). --frames-movil=N lo cambia.
    if (secuencia && basename(f) === secuencia) {
      const calidadFrames = String(Math.min(100, Math.max(1, +(args.find((a) => a.startsWith('--calidad-frames='))?.split('=')[1]) || 72)));
      const framesMovil = +(args.find((a) => a.startsWith('--frames-movil='))?.split('=')[1] || Math.ceil(maxFrames / 2));
      const generar = (carpeta, n, vf) => {
        const dir = join(salida, carpeta);
        mkdirSync(dir, { recursive: true });
        readdirSync(dir).filter((x) => /^f_\d+\.webp$/.test(x)).forEach((x) => rmSync(join(dir, x))); // sin restos de una pasada anterior
        const fpsSec = Math.max(1, Math.min(30, n / Math.max(i.dur, 1))).toFixed(3);
        ff(['-i', f, '-vf', `${pre}fps=${fpsSec},${vf}`, '-c:v', 'libwebp', '-quality', calidadFrames, join(dir, 'f_%04d.webp')]);
        const lista = readdirSync(dir).filter((x) => x.endsWith('.webp'));
        return { carpeta, frames: lista.length, kb: lista.reduce((s, x) => s + kb(join(dir, x)), 0) };
      };
      const ancho = +(args.find((a) => a.startsWith('--ancho-frames='))?.split('=')[1] || (i.orientacion === 'vertical' ? 720 : 1440));
      const anchoMov = +(args.find((a) => a.startsWith('--ancho-frames-movil='))?.split('=')[1] || 720);
      const dsk = generar(`${base}-frames`, maxFrames, `scale=${ancho}:-2`);
      const mov = generar(`${base}-frames-movil`, framesMovil,
        i.orientacion === 'horizontal' && !args.includes('--movil-horizontal') ? `crop=ih*3/4:ih,scale=${anchoMov}:-2` : `scale=${anchoMov}:-2`);
      out.secuencia = { patron: 'f_%04d.webp', carpeta: dsk.carpeta, frames: dsk.frames, kb: dsk.kb, carpetaMovil: mov.carpeta, framesMovil: mov.frames, kbMovil: mov.kb };
      console.log(`  ✓ Secuencia: ${dsk.frames} frames escritorio (${dsk.kb} KB) · ${mov.frames} móvil (${mov.kb} KB)`);
      if (dsk.kb > 8000) console.warn('  ! Secuencia de escritorio > 8 MB: baja --frames o acorta el clip.');
      if (mov.kb > 3500) console.warn('  ! Secuencia móvil > 3,5 MB: baja --frames-movil.');
    }

    console.log(`  ✓ desktop ${out.desktopKB} KB · móvil ${out.movilKB} KB · poster ${out.posterKB} KB (original ${out.originalKB} KB)`);
    manifiesto.videos.push(out);
  }

  if (IMG.includes(ext) && statSync(f).size > 150 * 1024) {
    const r = spawnSync(ffmpegPath, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr;
    const m = r.match(/, (\d{2,5})x(\d{2,5})/);
    const w = m ? +m[1] : 0, h = m ? +m[2] : 0;
    const out = { original: basename(f), w, h, originalKB: kb(f), variantes: [] };
    for (const ancho of [1920, 800]) {
      const nombre = `${base}-${ancho}.webp`;
      const dst = join(salida, nombre);
      if (!yaExiste(dst)) ff(['-i', f, '-vf', `scale=min(${ancho}\\,iw):-2`, '-c:v', 'libwebp', '-quality', '80', dst]);
      if (existsSync(dst)) out.variantes.push({ archivo: nombre, ancho: Math.min(ancho, w || ancho), kb: kb(dst) });
    }
    console.log(`▶ Imagen ${basename(f)} ${w}x${h} ${out.originalKB} KB → ${out.variantes.map((v) => `${v.archivo} ${v.kb} KB`).join(' · ')}`);
    manifiesto.imagenes.push(out);
  }
}

// Fusiona con el manifiesto anterior (útil con --solo)
const rutaMan = join(salida, 'medios.json');
if (existsSync(rutaMan)) {
  try {
    const previo = JSON.parse(readFileSync(rutaMan, 'utf8'));
    for (const k of ['videos', 'imagenes']) {
      const nuevos = new Set(manifiesto[k].map((x) => x.original));
      manifiesto[k] = [...(previo[k] || []).filter((x) => !nuevos.has(x.original)), ...manifiesto[k]];
    }
  } catch {}
}
writeFileSync(rutaMan, JSON.stringify(manifiesto, null, 2));
console.log(`\n✓ Manifiesto: ${join(salida, 'medios.json')}`);

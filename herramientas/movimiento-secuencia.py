# Mide, entre cada fotograma de una secuencia de scroll-video y el siguiente, la ampliación (hacia el punto de fuga) y el desplazamiento que mejor
# los hacen coincidir. scroll-video.js (data-movimiento) lo usa para que el fundido entre fotogramas avance como la cámara
# (sin imagen doble al bajar despacio).
# Uso: python herramientas/movimiento-secuencia.py <carpeta de fotogramas> <cx> <cy> <salida.json>   (numpy + Pillow)
#   cx, cy: el punto de fuga en px del fotograma (hacia donde avanza la cámara; en el móvil, el de su recorte 3:4)
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

carpeta, cx, cy, salida = Path(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
fotos = sorted(carpeta.glob('f_*.webp'))
ANCHO = 480

def gris(p):
    im = Image.open(p).convert('L')
    k = ANCHO / im.width
    return im.resize((ANCHO, round(im.height * k)), Image.LANCZOS), k, im.width, im.height

def escala(im, s, c):
    # amplía s veces alrededor de c (lo que se ve en x sale de c + (x - c) / s)
    a = 1 / s
    return np.asarray(im.transform(im.size, Image.AFFINE, (a, 0, c[0] - a * c[0], 0, a, c[1] - a * c[1]), Image.BILINEAR), np.float32)

def desplazamiento(a, b):
    # correlación de fase: cuánto hay que mover a para que case con b (px enteros, ±8)
    A, B = np.fft.fft2(a - a.mean()), np.fft.fft2(b - b.mean())
    R = A.conj() * B; R /= np.abs(R) + 1e-6
    r = np.fft.ifft2(R).real
    y, x = np.unravel_index(np.argmax(r), r.shape)
    if y > r.shape[0] // 2: y -= r.shape[0]
    if x > r.shape[1] // 2: x -= r.shape[1]
    return int(np.clip(x, -8, 8)), int(np.clip(y, -8, 8))

def error(a, b, dx, dy):
    h, w = a.shape; m = 24
    return float(np.abs(np.roll(a, (dy, dx), (0, 1))[m:h - m, m:w - m] - b[m:h - m, m:w - m]).mean())

res = []
prev = gris(fotos[0])
for i in range(len(fotos) - 1):
    sig = gris(fotos[i + 1])
    k = prev[1]; c = (cx * k, cy * k)
    a0 = np.asarray(prev[0], np.float32); b = np.asarray(sig[0], np.float32)
    mejor = None
    for s in np.arange(0.995, 1.06, 0.0025):
        a = escala(prev[0], s, c); dx, dy = desplazamiento(a, b); e = error(a, b, dx, dy)
        if mejor is None or e < mejor[0]: mejor = (e, s, dx, dy)
    e, s0, dx, dy = mejor
    for s in np.arange(s0 - 0.002, s0 + 0.0021, 0.0005): # afinado
        a = escala(prev[0], s, c)
        for ddx in (dx - 1, dx, dx + 1):
            for ddy in (dy - 1, dy, dy + 1):
                ee = error(a, b, ddx, ddy)
                if ee < mejor[0]: mejor = (ee, s, ddx, ddy)
    e, s, dx, dy = mejor
    sin = error(a0, b, 0, 0)
    # desplazamiento en fracción del ancho y del alto del fotograma
    res.append([round(float(s), 4), round(dx / ANCHO, 5), round(dy / b.shape[0], 5)])
    print(f'{i:3d} s={s:.4f} dx={dx:+d} dy={dy:+d}  error {sin:5.2f} -> {e:5.2f}', flush=True)
    prev = sig

Path(salida).write_text(json.dumps({'centro': [cx / prev[2], cy / prev[3]], 'pasos': res}, separators=(',', ':')))
print('ok', salida, len(res))

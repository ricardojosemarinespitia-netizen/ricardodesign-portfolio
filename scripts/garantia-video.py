# Video de los cuatro objetos de #garantia: vaivén fluido de lado a lado (60 fps) a partir de las hojas de giro de Blender.
#
# Uso (desde la carpeta del sitio):
#   python scripts/garantia-video.py
#   python scripts/garantia-video.py --amp 32 --periodo 8 --hoja entregables=ruta/nueva-gira72.webp
#
# Entrada por objeto: hoja de giro de 72 cuadros (12 columnas x 6 filas, cuadro i = yaw 5° x i, fondo transparente),
#   por defecto assets/web/garantia3d/<nombre>-gira72.webp. Si llegan cuadros nuevos de Blender, basta con reemplazar esa hoja
#   (o pasar --hoja nombre=ruta) y, si el frente no es el cuadro 0, --frente nombre=indice. Cualquier tamaño de cuadro sirve:
#   se lleva a --ficha px (por defecto 256; js/garantia.js lee el tamaño de la ficha de la constante F).
# Entrada alternativa (Blender ya renderiza el vaivén): --cuadros nombre=carpeta con PNG transparentes ordenados por nombre que van
#   de -R° a +R° en pasos iguales (R = --rango nombre=32, por defecto 32). Ej.: --cuadros ajustes=.../garantia/web/ajustes (65 cuadros, 1°).
# Salida: assets/web/garantia3d/gira-objetos.mp4 (H.264). Cuatro fichas de 192 px en fila (entregables, plazos, reportes, ajustes);
#   arriba el color premultiplicado, abajo la máscara de alfa. Fichas de --ficha px. js/g3d.js lo recompone en canvas.
# Movimiento: ángulo(t) = frente + amp · sin(2π t / periodo + desfase del objeto). Los ángulos entre dos cuadros de Blender se
#   generan por flujo óptico (OpenCV DIS) en las dos direcciones, sin mezcla a ciegas: sin fantasmas ni pasos. El bucle cierra exacto.
# Requiere: Python 3 con numpy, opencv-python y Pillow; ffmpeg en el PATH. Después de regenerar, sube ?v= del mp4 en js/garantia.js,
#   corre node scripts/garantia.mjs y sube ?v= de garantia.min.js en index.html.
import argparse, math, os, subprocess, sys
import numpy as np, cv2
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDEN = ['entregables', 'plazos', 'reportes', 'ajustes']
F = 256

ap = argparse.ArgumentParser()
ap.add_argument('--amp', type=float, default=32, help='amplitud del vaivén en grados (no pasar de ~40: se vería de canto)')
ap.add_argument('--periodo', type=float, default=8, help='segundos por ida y vuelta')
ap.add_argument('--fps', type=int, default=60)
ap.add_argument('--hoja', action='append', default=[], help='nombre=ruta de una hoja de giro distinta a la de siempre')
ap.add_argument('--frente', action='append', default=[], help='nombre=índice del cuadro de frente (0-71), por defecto 0')
ap.add_argument('--crf', type=int, default=22)
ap.add_argument('--ficha', type=int, default=256, help='lado de cada ficha en px')
ap.add_argument('--cuadros', action='append', default=[], help='nombre=carpeta de PNG en vaivén (-R..+R)')
ap.add_argument('--rango', action='append', default=[], help='nombre=R grados del vaivén de --cuadros (por defecto 32)')
ap.add_argument('--salida', default=os.path.join(RAIZ, 'assets/web/garantia3d/gira-objetos.mp4'))
a = ap.parse_args()
hojas = {n: os.path.join(RAIZ, f'assets/web/garantia3d/{n}-gira72.webp') for n in ORDEN}
for h in a.hoja: k, v = h.split('=', 1); hojas[k] = v
F = a.ficha
# 17 dic 2026: entregables (caja con visto) y ajustes (rueda de ajuste) ya vienen de Blender en vaivén de -32° a +32° (65 cuadros de 384 px)
V2 = 'D:/DOCUMENTOS/COWORK GENERAL/PROPUESTAS_RICARDODESIGN/LANDING_2026-12-15/3D/v2/garantia/web/'
carpetas = {n: V2 + n for n in ('entregables', 'ajustes') if os.path.isdir(V2 + n)}
for h in a.cuadros: k, v = h.split('=', 1); carpetas[k] = v
rango = {n: 32.0 for n in ORDEN}
for h in a.rango: k, v = h.split('=', 1); rango[k] = float(v)
frente = {n: 0 for n in ORDEN}
for h in a.frente: k, v = h.split('=', 1); frente[k] = int(v)
DESFASE = {n: i * 2 * math.pi / 4.6 for i, n in enumerate(ORDEN)}   # cada objeto va a su tiempo

def premul(f):
    x = np.asarray(f.convert('RGBA').resize((F, F), Image.LANCZOS), np.float32); al = x[..., 3:4] / 255
    return np.concatenate([x[..., :3] * al, x[..., 3:4]], 2)

def cuadros_carpeta(ruta):
    fs = sorted(f for f in os.listdir(ruta) if f.lower().endswith('.png'))
    return [premul(Image.open(os.path.join(ruta, f))) for f in fs]

def cuadros(ruta):
    im = Image.open(ruta).convert('RGBA'); w, h = im.size[0] // 12, im.size[1] // 6; out = []
    for i in range(72):
        c, r = i % 12, i // 12
        f = im.crop((c * w, r * h, c * w + w, r * h + h)).resize((F, F), Image.LANCZOS)
        x = np.asarray(f, np.float32); al = x[..., 3:4] / 255
        out.append(np.concatenate([x[..., :3] * al, x[..., 3:4]], 2))     # color premultiplicado + alfa
    return out

dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
dis.setFinestScale(0); dis.setPatchSize(8); dis.setPatchStride(3); dis.setGradientDescentIterations(25)
dis.setVariationalRefinementIterations(10); dis.setUseSpatialPropagation(True)
def guia(f):
    g = f[..., :3] + 128 * (1 - f[..., 3:4] / 255)                      # objeto oscuro contra gris medio: el flujo lo ve
    g = cv2.cvtColor(np.clip(g, 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    return cv2.resize(g, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
def flujo(g0, g1):
    f = dis.calc(g0, g1, None); return cv2.resize(f, (F, F), interpolation=cv2.INTER_AREA) / 2
GX, GY = np.meshgrid(np.arange(F, dtype=np.float32), np.arange(F, dtype=np.float32))
def warp(img, fl): return cv2.remap(img, GX + fl[..., 0], GY + fl[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)

class Objeto:
    def __init__(s, n):
        s.vaiven = n in carpetas
        s.fr = cuadros_carpeta(carpetas[n]) if s.vaiven else cuadros(hojas[n])
        s.N = len(s.fr); s.R = rango[n]
        s.g = [guia(x) for x in s.fr]; s.f0 = frente[n]; s.cache = {}
        if s.vaiven and a.amp > s.R + 1e-6: sys.exit(f'{n}: --amp {a.amp} pasa el rango renderizado ±{s.R}°')
    def par(s, i):
        if i not in s.cache:
            j = (i + 1) % s.N; s.cache[i] = (flujo(s.g[i], s.g[j]), flujo(s.g[j], s.g[i]))
        return s.cache[i]
    def en(s, grados):
        if s.vaiven: p = (grados + s.R) / (2 * s.R) * (s.N - 1); p = min(max(p, 0), s.N - 1 - 1e-6)
        else: p = s.f0 + grados / 5.0
        i = math.floor(p); t = p - i; i %= s.N
        A, B = s.fr[i], s.fr[(i + 1) % s.N]
        if t < 1e-4: o = A
        elif t > 1 - 1e-4: o = B
        else:
            f01, f10 = s.par(i)
            ft0 = -(1 - t) * t * f01 + t * t * f10; ft1 = (1 - t) ** 2 * f01 - t * (1 - t) * f10
            o = (1 - t) * warp(A, ft0) + t * warp(B, ft1)
        o = np.clip(o, 0, 255); o[..., :3] = np.minimum(o[..., :3], o[..., 3:4])
        return np.concatenate([o[..., :3], np.repeat(o[..., 3:4], 3, 2)], 0)

objs = [Objeto(n) for n in ORDEN]
N = round(a.periodo * a.fps)
ff = subprocess.Popen(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{F * 4}x{F * 2}',
    '-r', str(a.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', str(a.crf), '-tune', 'animation', '-pix_fmt', 'yuv420p',
    '-profile:v', 'main', '-level', '4.0', '-g', str(a.fps * 4), '-movflags', '+faststart', '-an', a.salida], stdin=subprocess.PIPE)
for k in range(N):
    fila = [o.en(a.amp * math.sin(2 * math.pi * k / N + DESFASE[n])) for o, n in zip(objs, ORDEN)]
    ff.stdin.write(np.concatenate(fila, 1).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
print(a.salida, os.path.getsize(a.salida), 'bytes,', N, 'cuadros,', f'±{a.amp}° cada {a.periodo} s a {a.fps} fps')

"""Original embossed tulip relief -> public/brand/emboss-relief.webp (slope x | slope y | cavity) and a lit still.

Every stem, leaf and petal is a curved blade with a sculpted cross-section, so
the light in the hero shader falls on real slopes. Needs Pillow and NumPy.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, Q = 1024, 1360, 2
field = Image.new("F", (W * Q, H * Q), 0.0)
pen = ImageDraw.Draw(field)


def bezier(p, n):
    t = np.linspace(0, 1, n + 1)[:, None]; p = np.array(p, float)
    c = (1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t ** 3 * p[3]
    d = 3 * ((1 - t) ** 2 * (p[1] - p[0]) + 2 * t * (1 - t) * (p[2] - p[1]) + t * t * (p[3] - p[2]))
    d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)[:, None]
    return t[:, 0], c, np.stack([-d[:, 1], d[:, 0]], 1)


def blade(p, width, layer, peak=.5, kind="leaf", lean=0.0):
    """p: cubic spine relative to the plant's foot, y up. Returns quads with heights."""
    n, m = (90, 30) if kind != "stem" else (110, 12)
    t, c, nrm = bezier(p, n)
    if kind == "stem": w = np.full(n + 1, width) * (1 - .25 * t) * np.clip(t * 16, .04, 1) ** .5
    else: w = width * np.sin(np.pi * np.clip(t, 0, 1) ** (math.log(.5) / math.log(peak))) ** .8 + .4
    u = np.linspace(-1, 1, m + 1); a = np.abs(u)
    pillow = np.sqrt(np.maximum(0, 1 - a ** 2.4))
    if kind == "stem": prof = pillow * 9
    else:
        rim = np.exp(-((a - .84) / .13) ** 2)
        crease = np.exp(-(u / .07) ** 2)
        ribs = np.cos(u * math.pi * 4.2) * (1 - a) * .5
        prof = 8 * pillow + 8.5 * rim - (6.5 * crease if kind == "leaf" else 0) + (1.6 if kind == "leaf" else 2.4) * ribs
    scale = np.clip(w / width, 0, 1) ** .6 if kind != "stem" else np.ones(n + 1)
    # petals and leaves dish towards the middle and lift at the tip
    lift = (3.5 * t ** 2) if kind != "stem" else 0 * t
    z = prof[None, :] * scale[:, None] + lift[:, None] + layer + lean * u[None, :] * scale[:, None]
    xy = c[:, None, :] + nrm[:, None, :] * (w[:, None] * u[None, :])[:, :, None]
    return xy, z


def stamp(part, ox, oy, mirror):
    xy, z = part
    x = (ox + (-xy[..., 0] if mirror else xy[..., 0])); y = oy - xy[..., 1]
    for sx in (-W, 0, W):
        for sy in (-H, 0, H):
            if x.max() + sx < -4 or x.min() + sx > W + 4 or y.max() + sy < -4 or y.min() + sy > H + 4: continue
            X, Y = (x + sx) * Q, (y + sy) * Q
            for i in range(X.shape[0] - 1):
                for j in range(X.shape[1] - 1):
                    h = float((z[i, j] + z[i + 1, j] + z[i, j + 1] + z[i + 1, j + 1]) / 4)
                    pen.polygon([(X[i, j], Y[i, j]), (X[i + 1, j], Y[i + 1, j]), (X[i + 1, j + 1], Y[i + 1, j + 1]), (X[i, j + 1], Y[i, j + 1])], fill=h, outline=h)


def tulip(x, y, s, layer, tilt=0.0):
    """Petals around (x, y): (part, mirrored-pair?)"""
    r = math.radians(tilt); co, si = math.cos(r) * s, math.sin(r) * s
    T = lambda pts: [(x + a * co + b * si, y - a * si + b * co) for a, b in pts]
    return T, s, layer


def plant(ox, oy):
    pair = lambda part: (stamp(part, ox, oy, False), stamp(part, ox, oy, True))
    # tall grasses reaching into the space between plants
    pair(blade([(14, 30), (130, 190), (236, 270), (252, 560)], 27, 0, .56))
    pair(blade([(12, 160), (60, 420), (110, 520), (98, 720)], 24, 0, .52))
    pair(blade([(8, 690), (40, 880), (180, 960), (252, 880)], 24, 2, .55))
    # foot: scrolling leaves
    pair(blade([(8, 30), (90, 200), (214, 206), (240, 60)], 40, 1, .55))
    pair(blade([(8, 20), (60, 330), (170, 450), (248, 290)], 43, 2, .55))
    pair(blade([(4, -14), (70, 92), (156, 96), (196, -24)], 31, 4, .5))
    # side stems and buds
    pair(blade([(14, 40), (44, 330), (150, 380), (158, 600)], 6.5, 3, kind="stem"))
    pair(blade([(152, 450), (206, 500), (240, 560), (222, 668)], 20, 4, .5))
    T, s, l = tulip(158, 590, .56, 6, 5)
    pair(blade(T([(0, 0), (92, 14), (84, 140), (70, 250)]), 46 * s, l, .5, "petal"))
    pair(blade(T([(0, 0), (-92, 14), (-84, 140), (-70, 250)]), 46 * s, l, .5, "petal"))
    pair(blade(T([(0, -6), (-8, 60), (8, 150), (0, 246)]), 50 * s, l + 2, .48, "petal"))
    # arching leaves beneath the flower
    pair(blade([(8, 500), (20, 790), (150, 900), (240, 720)], 48, 5, .56))
    pair(blade([(8, 470), (30, 610), (76, 680), (118, 640)], 20, 6, .5))
    # paired main stem
    pair(blade([(9, -8), (16, 300), (8, 640), (8, 950)], 10.5, 7, kind="stem"))
    # the open tulip: two curling outer petals around a tall cup
    pair(blade([(2, 928), (150, 900), (96, 1098), (244, 1096)], 37, 6, .46, "petal"))
    pair(blade([(2, 930), (148, 950), (150, 1110), (116, 1226)], 47, 8, .46, "petal"))
    pair(blade([(0, 930), (72, 960), (84, 1100), (36, 1216)], 50, 10, .48, "petal"))
    stamp(blade([(0, 922), (0, 1000), (0, 1100), (0, 1196)], 50, 13, .42, "petal"), ox, oy, False)
    pair(blade([(2, 912), (44, 900), (70, 930), (92, 968)], 15, 15, .42))


plant(0, H * .5 + 20)
plant(512, H - 10)
h = np.asarray(field.resize((W, H), Image.BOX), np.float64)


def blur(a, s):
    p = int(s * 4) + 2; b = np.pad(a, p, mode="wrap")
    k = np.exp(-np.arange(-p, p + 1) ** 2 / (2 * s * s)); k /= k.sum()
    b = np.apply_along_axis(lambda v: np.convolve(v, k, "same"), 0, b)
    b = np.apply_along_axis(lambda v: np.convolve(v, k, "same"), 1, b)
    return b[p:-p, p:-p]


h = blur(h, 2.1)
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
cav = h - blur(h, 13)
enc = lambda a, k: np.clip(128 + 127 * np.tanh(a / k), 0, 255)
atlas = np.concatenate([enc(gx, 2.6), enc(gy, 2.6), enc(cav, 12)], 1).round().astype("uint8")
Image.fromarray(atlas).save("public/brand/emboss-relief.webp", quality=88, method=6)

# still image, for browsers without WebGL and for reduced motion
lx, ly, lz = np.array([-.55, -.62, .56])
n = np.sqrt(1 + (gx * .62) ** 2 + (gy * .62) ** 2)
lum = (-gx * .62 * lx - gy * .62 * ly + lz) / n / lz
rng = np.random.default_rng(3); grain = blur(rng.normal(0, .12, h.shape), .7)
shade = np.clip(1 + (lum - 1) * .42 + np.clip(cav / 12, -1, 1) * .1 + grain, .3, 2.1)[..., None]
img = np.clip(np.array([75, 27, 26.0]) * shade + np.clip(lum - 1.35, 0, 1)[..., None] * np.array([46, 24, 20]), 0, 255)
Image.fromarray(img.astype("uint8")).save("public/brand/emboss-still.webp", quality=82, method=6)
import os
for f in ("relief", "still"): print(f, os.path.getsize(f"public/brand/emboss-{f}.webp") // 1024, "KB")

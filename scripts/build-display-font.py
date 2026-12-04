"""Builds "Written Dearly Display" from the supplied wordmark.

Letters that occur in the logo are traced from it. The others are drawn with the
logo's own measurements: 320 tall, 171 wide, 35 stroke, D-shaped curves, and the
same slightly hand-cut edge. Uppercase W is the logo's looped W; lowercase w is a
plain W for use inside words. Needs Pillow and NumPy.

    python scripts/build-display-font.py
"""
import math, struct, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LOGO = "public/logo/WRITTEN DEARLY_LOGO-02.png"
OUT = "src/fonts/written-dearly-display.ttf"
Q = 4                      # raster oversampling
H, S, WID = 320, 35, 171   # logo units
UP, DOWN, PAD = 130, 90, 20
UNIT = 700 / H             # font units per logo unit (cap height 700)
SIDE = 27
L, R, T, B = S / 2, WID - S / 2, S / 2, H - S / 2
C, r = WID / 2, (R - L) / 2
rng = np.random.default_rng(27)


def arc(cx, cy, rx, ry, a, b):
    n = max(8, int(abs(b - a) / 4))
    return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)),
             cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def spline(p, n=14):
    p = [p[0]] + p + [p[-1]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(n):
            t = i / n
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
                                   + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [p[-2]]


def bowl(y0, y1, x=R):
    q = (y1 - y0) / 2
    return [(L, y0)] + arc(x - q, (y0 + y1) / 2, q, q, -90, 90) + [(L, y1)]


ring = arc(C, T + r, r, r, 180, 360) + arc(C, B - r, r, r, 0, 180) + [(L, T + r), (L, T + r - 2)]
M = 160
stem = [(L, 0), (L, H)]
# name: (width, [centre-line strokes])
G = {
    "B": (WID, [stem, bowl(T, M), bowl(M, B)]),
    "C": (WID, [[(R, 112)] + arc(C, T + r, r, r, 0, -180) + arc(C, B - r, r, r, 180, 0) + [(R, 208)]]),
    "F": (158, [stem, [(L, T), (158, T)], [(L, M), (105, M)]]),
    "G": (WID, [[(R, 104)] + arc(C, T + r, r, r, 0, -180) + arc(C, B - r, r, r, 180, 0) + [(R, M + 2)], [(R + S / 2, M + 17), (88, M + 17)]]),
    "H": (WID, [stem, [(R, 0), (R, H)], [(L, M), (R, M)]]),
    "J": (150, [[(150 - S / 2, 0)] + arc(75, B - 57.5, 57.5, 57.5, 0, 180) + [(L, 222)]]),
    "K": (WID, [stem, [(L, 215), (173, -38)], [(70, 108), (168, 358)]]),
    "M": (226, [stem, [(226 - L, 0), (226 - L, H)], [(8, -26), (113, 232)], [(218, -26), (113, 232)]]),
    "O": (WID, [ring]),
    "P": (WID, [stem, bowl(T, 172)]),
    "Q": (WID + 8, [ring, [(92, 222), (178, 336)]]),
    "S": (WID, [[(R, 100)] + arc(C, T + r, r, r, 0, -180) + arc(C, T + r, r, M - T - r, 180, 90)
                + arc(C, B - r, r, B - r - M, -90, 0) + arc(C, B - r, r, r, 0, 180) + [(L, 220)]]),
    "U": (WID, [[(L, 0)] + arc(C, B - r, r, r, 180, 0) + [(R, 0)]]),
    "V": (178, [[(8, -40), (95, 345)], [(170, -40), (83, 345)]]),
    "w": (262, [[(10, -40), (80, 345)], [(138, -40), (68, 345)], [(124, -40), (194, 345)], [(252, -40), (182, 345)]]),
    "X": (176, [[(4, -36), (172, 356)], [(172, -36), (4, 356)]]),
    "Z": (WID, [[(4, T), (WID, T)], [(0, B), (WID, B)], [(160, 8), (12, 312)]]),
    "zero": (160, None),
    "one": (84, [[(84 - S / 2, 0), (84 - S / 2, H)], [(2, 74), (72, 10)]]),
    "two": (160, [[(L, 104)] + arc(80, T + 62.5, 62.5, 62.5, 180, 360) + [(142, 112), (22, 300)], [(2, B), (160, B)]]),
    "three": (160, [[(L, 92)] + arc(80, T + 62, 62, 62, 185, 360) + arc(80, 80, 62, 80, 0, 88), [(62, M)] + arc(80, 231, 62, 71.5, -90, 175)]),
    "four": (172, [[(112, -20), (14, 226)], [(0, 228), (172, 228)], [(122, 112), (122, H)]]),
    "five": (160, [[(150, T), (L, T)], [(L + 2, 0), (L + 2, 150)], [(L, 136), (78, 136)] + arc(78, 219.5, 64, 83, -90, 172)]),
    "six": (160, None),
    "seven": (152, [[(0, T), (152, T)], [(140, 6), (42, 346)]]),
    "eight": (160, [arc(80, 86, 56, 68.5, 0, 366), arc(80, 229, 62, 73.5, 0, 366)]),
    "nine": (160, None),
    "ampersand": (212, [spline([(206, 338), (150, 252), (66, 122), (44, 74), (54, 34), (90, 18), (126, 34), (134, 74), (106, 118),
                                (52, 168), (20, 216), (28, 272), (76, 302), (134, 284), (172, 232), (190, 166)])]),
    "period": (40, [[(0, B), (40, B)]]),
    "comma": (44, [[(4, B - 2), (44, B - 2)], [(30, 290), (8, 362)]]),
    "colon": (40, [[(0, B), (40, B)], [(0, 130), (40, 130)]]),
    "semicolon": (44, [[(4, B - 2), (44, B - 2)], [(30, 290), (8, 362)], [(4, 130), (44, 130)]]),
    "exclam": (40, [[(20, 0), (20, 226)], [(0, B), (40, B)]]),
    "question": (150, [[(L, 96)] + arc(75, T + 57.5, 57.5, 57.5, 180, 360) + arc(75, 75, 57.5, 100, 0, 88) + [(75, 226)], [(55, B), (95, B)]]),
    "quoteright": (38, [[(28, 0), (10, 92)]]),
    "quoteleft": (38, [[(10, 0), (28, 92)]]),
    "quotedblright": (102, [[(28, 0), (10, 92)], [(92, 0), (74, 92)]]),
    "quotedblleft": (102, [[(10, 0), (28, 92)], [(74, 0), (92, 92)]]),
    "hyphen": (88, [[(0, 172), (88, 172)]]),
    "endash": (150, [[(0, 172), (150, 172)]]),
    "emdash": (250, [[(0, 172), (250, 172)]]),
    "slash": (140, [[(128, -20), (12, 340)]]),
    "parenleft": (80, [arc(140, M, 122, 196, 232, 128)]),
    "parenright": (80, [arc(-60, M, 122, 196, -52, 52)]),
    "plus": (150, [[(0, 170), (150, 170)], [(75, 95), (75, 245)]]),
    "periodcentered": (40, [[(0, 166), (40, 166)]]),
    "multiply": (140, [[(10, 100), (130, 238)], [(130, 100), (10, 238)]]),
    "numbersign": (190, [[(72, 10), (48, 310)], [(142, 10), (118, 310)], [(8, 108), (184, 108)], [(4, 212), (180, 212)]]),
    "percent": (230, [[(190, -20), (40, 340)], arc(44, 70, 28, 52, 0, 366), arc(186, 250, 28, 52, 0, 366)]),
    "asterisk": (130, [[(65, 4), (65, 126)], [(12, 34), (118, 96)], [(118, 34), (12, 96)]]),
    "underscore": (WID, [[(0, H + 34), (WID, H + 34)]]),
    "equal": (150, [[(0, 128), (150, 128)], [(0, 212), (150, 212)]]),
}
zr = 62.5
zero = arc(80, T + zr, zr, zr, 180, 360) + arc(80, B - zr, zr, zr, 0, 180) + [(L, T + zr), (L, T + zr - 2)]
G["zero"] = (160, [zero])
six = [arc(80, 222, 62.5, 80, 0, 366), [(134, 78)] + arc(80, T + zr, 62.5, zr, -25, -180) + [(L, 226)]]
G["six"] = (160, six)
G["nine"] = (160, [[(160 - x, H - y) for x, y in p] for p in six])
CLIP = set("KMVwXZQ") | {"four", "seven", "slash", "percent", "two", "one", "ampersand"}

# accent marks: strokes relative to the letter's centre, above (or below) the caps
A = {
    "acute": [[(-14, -34), (22, -92)]], "grave": [[(14, -34), (-22, -92)]],
    "circumflex": [[(-42, -32), (0, -84)], [(42, -32), (0, -84)]], "caron": [[(-42, -90), (0, -38)], [(42, -90), (0, -38)]],
    "dieresis": [[(-50, -58), (-16, -58)], [(16, -58), (50, -58)]], "dot": [[(-18, -58), (18, -58)]],
    "tilde": [spline([(-52, -46), (-28, -72), (0, -60), (28, -46), (52, -72)])],
    "ring": [arc(0, -62, 25, 25, 0, 366)], "macron": [[(-48, -56), (48, -56)]],
    "breve": [arc(0, -88, 38, 44, 10, 170)], "dblacute": [[(-32, -34), (-8, -90)], [(22, -34), (48, -90)]],
    "cedilla": [spline([(0, 312), (4, 344), (28, 358), (12, 384), (-24, 380)])], "ogonek": [spline([(44, 312), (20, 346), (28, 378), (58, 376)])],
}
ACC = {}
for names, mark in (("ÁÉÍÓÚÝĆŃŚŹ", "acute"), ("ÀÈÌÒÙ", "grave"), ("ÂÊÎÔÛ", "circumflex"), ("ČŠŽŘĚŇ", "caron"), ("ÄËÏÖÜŸ", "dieresis"),
                    ("İŻ", "dot"), ("ÃÑÕ", "tilde"), ("ÅŮ", "ring"), ("ĀĒĪŌŪ", "macron"), ("ĞĂ", "breve"), ("ŐŰ", "dblacute"), ("ÇŞ", "cedilla"), ("ĄĘ", "ogonek")):
    import unicodedata
    for ch in names:
        ACC[ch] = (unicodedata.normalize("NFD", ch)[0], mark)


def canvas(w):
    return Image.new("L", (int((w + 2 * PAD) * Q), (UP + H + DOWN) * Q), 0)


def pt(p):
    return ((p[0] + PAD) * Q, (p[1] + UP) * Q)


def draw(img, strokes, width=S, dx=0):
    d = ImageDraw.Draw(img)
    for s in strokes:
        d.line([pt((x + dx, y)) for x, y in s], fill=255, width=int(width * Q), joint="curve")


def cut(img):
    """The logo's hand-cut edge: softened corners and a small, slow wobble."""
    noise = Image.fromarray((rng.random((img.height // 22 + 2, img.width // 22 + 2)) * 255).astype("uint8"))
    n = np.asarray(noise.resize(img.size, Image.BICUBIC), float) / 255 - .5
    a = np.asarray(img.filter(ImageFilter.GaussianBlur(1.5 * Q)), float) / 255
    return a + n * .13 > .5


def logo_letters():
    im = Image.open(LOGO).getchannel("A")
    boxes = {"W": (0, 397), "R": (453, 624), "I": (680, 718), "T": (774, 945), "E": (1214, 1385), "N": (1441, 1612),
             "D": (1779, 1949), "A": (2218, 2388), "L": (2656, 2828), "Y": (2827, 2998)}
    out = {}
    for k, (a, b) in boxes.items():
        c = canvas(b - a)
        c.paste(im.crop((a, 0, b, 329)).resize(((b - a) * Q, 329 * Q), Image.LANCZOS), (PAD * Q, (UP - 7) * Q))
        out[k] = (b - a, c)
    return out


def contours(m):
    """Pixel-edge boundaries, ink always on the right (TrueType winding once y is flipped)."""
    m = np.pad(m, 1)
    nxt = {}
    def add(a, b): nxt.setdefault(a, []).append(b)
    for y, x in zip(*np.where(m & ~np.roll(m, 1, 0))): add((x, y), (x + 1, y))
    for y, x in zip(*np.where(m & ~np.roll(m, -1, 0))): add((x + 1, y + 1), (x, y + 1))
    for y, x in zip(*np.where(m & ~np.roll(m, 1, 1))): add((x, y + 1), (x, y))
    for y, x in zip(*np.where(m & ~np.roll(m, -1, 1))): add((x + 1, y), (x + 1, y + 1))
    out = []
    while nxt:
        start = cur = next(iter(nxt)); path = []
        while True:
            path.append(cur); opts = nxt[cur]; n = opts.pop()
            if not opts: del nxt[cur]
            cur = n
            if cur == start: break
        out.append(path)
    return out


def rdp(p, eps):
    keep = np.zeros(len(p), bool); keep[[0, -1]] = True
    stack = [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1: continue
        d = p[b] - p[a]; q = p[a + 1:b] - p[a]; n = math.hypot(*d)
        dist = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n else np.hypot(q[:, 0], q[:, 1])
        i = int(dist.argmax())
        if dist[i] > eps: keep[a + 1 + i] = True; stack += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]


def outline(mask):
    res = []
    for c in contours(mask):
        p = np.array(c, float) - 1
        p = (p + np.roll(p, 1, 0)) / 2            # midpoints halve the staircase
        area = abs(np.dot(p[:, 0], np.roll(p[:, 1], 1)) - np.dot(p[:, 1], np.roll(p[:, 0], 1))) / 2 / Q / Q
        if area < 60: continue               # specks from neighbouring logo letters
        h = len(p) // 2
        s = np.vstack([rdp(p[:h + 1], .34 * Q)[:-1], rdp(np.vstack([p[h:], p[:1]]), .34 * Q)[:-1]])
        x = (s[:, 0] / Q - PAD + SIDE) * UNIT; y = (H + UP - s[:, 1] / Q) * UNIT
        pts = [(int(round(a)), int(round(b))) for a, b in zip(x, y)]
        pts = [q for i, q in enumerate(pts) if q != pts[i - 1]]
        if len(pts) > 2: res.append(pts)
    return res


logo = logo_letters()
raw, width = {}, {}
for k, (w, im) in logo.items(): raw[k], width[k] = np.asarray(im.filter(ImageFilter.GaussianBlur(2.4 * Q))) > 127, w
for k, (w, strokes) in G.items():
    im = canvas(w); draw(im, strokes)
    if k in CLIP:
        a = np.array(im); a[:UP * Q] = 0; a[(UP + H) * Q:] = 0
        a[:, :int((PAD - 3) * Q)] = 0; a[:, int((PAD + w + 3) * Q):] = 0
        im = Image.fromarray(a)
    raw[k], width[k] = cut(im), w
for ch, (base, mark) in ACC.items():
    im = canvas(width[base]); draw(im, A[mark], 29, width[base] / 2)
    raw[ch], width[ch] = raw[base] | cut(im), width[base]
im = canvas(width["L"]); draw(im, [[(-14, 214), (84, 138)]], 28); raw["Ł"], width["Ł"] = raw["L"] | cut(im), width["L"]
im = canvas(WID); draw(im, [[(6, 334), (165, -14)]], 24); raw["Ø"], width["Ø"] = raw["O"] | cut(im), WID

punct = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9",
         "ampersand": "&", "period": ".", "comma": ",", "colon": ":", "semicolon": ";", "exclam": "!", "question": "?", "quoteright": "’'",
         "quoteleft": "‘", "quotedblright": "”\"", "quotedblleft": "“", "hyphen": "-\u2011", "endash": "–", "emdash": "—", "slash": "/",
         "parenleft": "(", "parenright": ")", "plus": "+", "periodcentered": "·", "multiply": "×", "numbersign": "#", "percent": "%",
         "asterisk": "*", "underscore": "_", "equal": "="}
glyphs = [([], 500), ([], 235)]
cmap = {32: 1, 160: 1}
ids = {}
for k in raw:
    ids[k] = len(glyphs)
    glyphs.append((outline(raw[k]), int(round((width[k] + 2 * SIDE) * UNIT))))
    if k in punct:
        for ch in punct[k]: cmap[ord(ch)] = ids[k]
    elif k == "w": cmap[ord("w")] = ids[k]
    else:
        cmap[ord(k)] = ids[k]
        low = k.lower()
        if k != "W" and len(low) == 1: cmap.setdefault(ord(low), ids[k])
cmap[ord("ı")] = ids["I"]

# --- TrueType writer -------------------------------------------------------
glyf, loca, hmtx = b"", [0], b""
maxpts = maxcon = 0
boxes = []
for cs, adv in glyphs:
    if cs:
        allp = [p for c in cs for p in c]
        x0, x1 = min(p[0] for p in allp), max(p[0] for p in allp); y0, y1 = min(p[1] for p in allp), max(p[1] for p in allp)
        maxpts, maxcon = max(maxpts, len(allp)), max(maxcon, len(cs)); boxes.append((x0, y0, x1, y1, adv))
        d = struct.pack(">hhhhh", len(cs), x0, y0, x1, y1)
        e = -1
        for c in cs: e += len(c); d += struct.pack(">H", e)
        d += struct.pack(">H", 0) + b"\x01" * len(allp)
        for ax in (0, 1):
            prev = 0
            for p in allp: d += struct.pack(">h", p[ax] - prev); prev = p[ax]
        glyf += d + b"\0" * (-len(d) % 4); lsb = x0
    else: lsb = 0
    loca.append(len(glyf)); hmtx += struct.pack(">Hh", adv, lsb)
ASC, DSC = 960, -240
segs = []
for code in sorted(cmap):
    segs.append((code, code, (cmap[code] - code) & 0xFFFF))
segs.append((0xFFFF, 0xFFFF, 1))
n = len(segs); sr = 2 * 2 ** int(math.log2(n))
sub = struct.pack(">HHHHHHH", 4, 16 + 8 * n, 0, 2 * n, sr, int(math.log2(sr / 2)), 2 * n - sr)
sub += b"".join(struct.pack(">H", s[1]) for s in segs) + b"\0\0" + b"".join(struct.pack(">H", s[0]) for s in segs)
sub += b"".join(struct.pack(">H", s[2]) for s in segs) + b"\0\0" * n
names = {1: "Written Dearly Display", 2: "Regular", 3: "WrittenDearlyDisplay-1.0", 4: "Written Dearly Display", 5: "Version 1.000", 6: "WrittenDearlyDisplay-Regular"}
rec = st = b""
for i, v in names.items():
    v = v.encode("utf-16-be"); rec += struct.pack(">HHHHHH", 3, 1, 0x409, i, len(v), len(st)); st += v
pairs = {}
for a, b, v in [("L", "T", 70), ("L", "Y", 60), ("L", "V", 60), ("A", "T", 45), ("A", "V", 45), ("A", "Y", 35), ("A", "w", 30), ("P", "A", 55), ("F", "A", 50),
                ("R", "T", 12), ("R", "Y", 12), ("O", "V", 12), ("O", "X", 12), ("T", "O", 10), ("K", "O", 15), ("T", "J", 40), ("L", "quoteright", 70)]:
    pairs[(ids[a], ids[b])] = -v
    if b in "TVYw" and a == "A": pairs[(ids[b], ids[a])] = -v
kp = b"".join(struct.pack(">HHh", a, b, v) for (a, b), v in sorted(pairs.items())); kn = len(pairs); ks = 6 * 2 ** int(math.log2(kn))
kern = struct.pack(">HHHHHHHHH", 0, 1, 0, 14 + len(kp), 1, kn, ks, int(math.log2(ks / 6)), kn * 6 - ks) + kp
now = int(time.time()) + 2082844800
X0, Y0, X1, Y1 = min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)
advs = [g[1] for g in glyphs]
tables = {
    "OS/2": struct.pack(">HhHHH11h10s4I4sHHHhhhHHIIhhHHH", 4, sum(advs) // len(advs), 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 260, 0,
                        b"\0" * 10, 7, 0, 0, 0, b"WRDL", 0x40, min(cmap), max(cmap), ASC, DSC, 0, ASC, -DSC, 1, 0, 700, 700, 0, 32, 2),
    "cmap": struct.pack(">HHHHI", 0, 1, 3, 1, 12) + sub, "glyf": glyf,
    "head": struct.pack(">IIIIHHQQhhhhHHhhh", 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, 1000, now, now, X0, Y0, X1, Y1, 0, 8, 2, 1, 0),
    "hhea": struct.pack(">IhhhHhhhhhhhhhhhH", 0x10000, ASC, DSC, 0, max(advs), X0, min(b[4] - b[2] for b in boxes), X1, 1, 0, 0, 0, 0, 0, 0, 0, len(glyphs)),
    "hmtx": hmtx, "kern": kern, "loca": b"".join(struct.pack(">I", v) for v in loca),
    "maxp": struct.pack(">IHHHHHHHHHHHHHH", 0x10000, len(glyphs), maxpts, maxcon, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
    "name": struct.pack(">HHH", 0, len(names), 6 + len(rec)) + rec + st, "post": struct.pack(">IIhhIIIII", 0x30000, 0, -80, 40, 0, 0, 0, 0, 0),
}
def checksum(b):
    b += b"\0" * (-len(b) % 4); return sum(struct.unpack(f">{len(b) // 4}I", b)) & 0xFFFFFFFF
nt = len(tables); s = 16 * 2 ** int(math.log2(nt))
head = struct.pack(">IHHHH", 0x10000, nt, s, int(math.log2(s / 16)), nt * 16 - s); off = 12 + 16 * nt; body = b""; hoff = 0
for tag in sorted(tables):
    d = tables[tag]
    if tag == "head": hoff = off + len(body)
    head += struct.pack(">4sIII", tag.encode(), checksum(d), off + len(body), len(d)); body += d + b"\0" * (-len(d) % 4)
f = bytearray(head + body); f[hoff + 8:hoff + 12] = struct.pack(">I", (0xB1B0AFBA - checksum(bytes(f))) & 0xFFFFFFFF)
open(OUT, "wb").write(f); print(OUT, len(f), "bytes", len(glyphs), "glyphs, max points", maxpts)

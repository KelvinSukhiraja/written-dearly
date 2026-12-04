"""Original botanical and curtain artwork in the Written Dearly palette -> public/brand/*.svg"""
import math, random
OX, OLIVE, LEAF, DARK, BLUSH, GOLD = "#4b1b1a", "#5f512b", "#8d7f3d", "#2b3324", "#e6bfaa", "#c48d35"


def spine(p, n=40):
    """Cubic bezier sampled with unit normals."""
    out = []
    for i in range(n + 1):
        t = i / n; a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
        x, y = (a * p[0][k] + b * p[1][k] + c * p[2][k] + d * p[3][k] for k in (0, 1))
        dx, dy = (3 * ((1 - t) ** 2 * (p[1][k] - p[0][k]) + 2 * t * (1 - t) * (p[2][k] - p[1][k]) + t * t * (p[3][k] - p[2][k])) for k in (0, 1))
        m = math.hypot(dx, dy) or 1
        out.append((x, y, -dy / m, dx / m, t))
    return out


def path(pts, close=False):
    """Smooth path through points (Catmull-Rom as beziers)."""
    n = len(pts); g = lambda i: pts[i % n] if close else pts[max(0, min(n - 1, i))]
    s = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(n if close else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        s += "C" + " ".join(f"{v:.1f}" for v in (b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]))
    return s + ("Z" if close else "")


def blade(sp, width, peak=.42, wave=0, seed=0, uneven=1.0):
    def w(t): return width * math.sin(math.pi * t ** (math.log(.5) / math.log(peak))) ** .85 if 0 < t < 1 else 0
    def edge(side): return [(x + nx * side * w(t) * (1 + wave * math.sin(t * 15 + seed + side)) * (uneven if side > 0 else 1),
                             y + ny * side * w(t) * (1 + wave * math.sin(t * 15 + seed + side)) * (uneven if side > 0 else 1)) for x, y, nx, ny, t in sp]
    l, r = edge(1), edge(-1)
    return (l[::2] + r[::-2]), w


def leaf(p, width, rnd, fill=LEAF):
    sp = spine(p, 48); pts, w = blade(sp, width, .45, .07, rnd.random() * 6)
    s = f'<path d="{path(pts, True)}" fill="{fill}"/>'
    marks = ""
    for x, y, nx, ny, t in sp[3:-3]:
        for k in (-.72, -.48, -.24, .24, .48, .72):
            if rnd.random() < .3: continue
            j = k + rnd.uniform(-.06, .06); q = w(t) * j; a, b = x + nx * q, y + ny * q
            ln = rnd.uniform(4, 9); tx, ty = ny, -nx
            marks += f"M{a:.1f} {b:.1f}l{tx * ln + rnd.uniform(-2, 2):.1f} {ty * ln + rnd.uniform(-2, 2):.1f}"
    s += f'<path d="{marks}" stroke="{DARK}" stroke-width="4.2" stroke-linecap="square" fill="none"/>'
    return s + f'<path d="{path([(a[0], a[1]) for a in sp[::4]])}" stroke="{DARK}" stroke-opacity=".55" stroke-width="2" fill="none"/>'


def petal(p, width, rnd, fill=BLUSH, n=4, peak=.55):
    sp = spine(p, 40); pts, w = blade(sp, width, peak, .05, rnd.random() * 6)
    s = f'<path d="{path(pts, True)}" fill="{fill}"/>'
    for i in range(-n, n + 1):
        k = i / (n + .8); end = 1 - .12 * abs(i) / n - rnd.uniform(.02, .1)
        ln = [(x + nx * w(t) * k, y + ny * w(t) * k) for x, y, nx, ny, t in sp if .05 < t < end]
        s += f'<path d="{path(ln[::3])}" stroke="{OX}" stroke-width="{1.5 + .5 * rnd.random():.1f}" stroke-linecap="round" fill="none"/>'
    return s


def bell(x, y, scale, angle, seed):
    """A drooping striped lily."""
    r = random.Random(seed); s = f'<g transform="translate({x} {y}) rotate({angle}) scale({scale})">'
    s += petal([(0, 0), (-34, 30), (-92, 90), (-128, 196)], 25, r, "#d9a78f")
    s += petal([(0, 0), (34, 30), (92, 84), (140, 180)], 25, r, "#d9a78f")
    for dx in (-26, 4, 32):
        s += f'<path d="M0 60C{dx * .4:.0f} 130 {dx} 190 {dx * 1.4:.0f} 236" stroke="{GOLD}" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="{dx * 1.4:.0f}" cy="240" rx="6" ry="11" fill="{GOLD}"/>'
    s += petal([(0, 0), (-30, 50), (-66, 120), (-62, 214)], 36, r)
    s += petal([(0, 0), (30, 50), (66, 120), (70, 206)], 36, r)
    s += petal([(0, 0), (0, 50), (4, 120), (0, 200)], 40, r, "#efcfbd", 5)
    s += f'<path d="M-24 22C-18 4 -10 -8 0 -12C10 -8 18 4 24 22L12 14L4 30L-6 13Z" fill="{DARK}"/></g>'
    return s


def stem(p, w=8): return f'<path d="M{p[0][0]} {p[0][1]}C{p[1][0]} {p[1][1]} {p[2][0]} {p[2][1]} {p[3][0]} {p[3][1]}" stroke="{DARK}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'


def svg(name, w, h, body, extra="", attrs=""):
    open(f"public/brand/{name}.svg", "w", encoding="utf-8", newline="").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"{attrs}>{extra}{body}</svg>'); print(name, len(body) // 1024, "KB")


r = random.Random(4)
# grows up from a bottom corner
svg("botanical-rise", 560, 760,
    stem([(60, 780), (70, 500), (40, 250), (190, 170)]) + stem([(150, 780), (180, 680), (200, 560), (318, 540)])
    + leaf([(-30, 780), (-50, 560), (120, 480), (70, 300)], 62, r) + bell(196, 168, 1.02, -8, 1)
    + leaf([(110, 790), (170, 660), (300, 730), (420, 640)], 44, r, "#7c6f35") + bell(322, 540, .68, -12, 2)
    + leaf([(40, 800), (100, 700), (230, 780), (330, 740)], 42, r))
# hangs from a top corner
svg("botanical-hang", 620, 520,
    stem([(120, -20), (150, 90), (230, 60), (290, 130)]) + leaf([(-40, 60), (90, 10), (80, 250), (30, 420)], 58, r)
    + leaf([(90, -30), (260, -20), (420, 60), (590, 30)], 46, r, "#7c6f35") + bell(294, 128, 1.12, 10, 3)
    + leaf([(-30, -20), (60, 60), (190, 120), (170, 300)], 36, r))

# tied-back velvet curtain, left side; the right side is mirrored in CSS
W, Hh, N, TIE = 300, 800, 11, 560
tone = ["#a3963f", "#837733", "#6a5f29", "#93873a", "#4e451e"]
body = ""
top = [i / N * W for i in range(N + 1)]; tie = [4 + (i / N) ** 1.05 * 74 for i in range(N + 1)]; bot = [(i / N) * 150 for i in range(N + 1)]
for i in range(N):
    def side(k): return f"C{top[k]:.0f} 260 {tie[k] + (top[k] - tie[k]) * .55:.0f} 430 {tie[k]:.0f} {TIE}", f"C{tie[k] + 4:.0f} 640 {bot[k]:.0f} 700 {bot[k]:.0f} {Hh}"
    a, b = side(i + 1), side(i)
    def rev(k): return f"C{bot[k]:.0f} 700 {tie[k] + 4:.0f} 640 {tie[k]:.0f} {TIE}C{tie[k] + (top[k] - tie[k]) * .55:.0f} 430 {top[k]:.0f} 260 {top[k]:.0f} 0"
    body += f'<path d="M{top[i]:.0f} 0H{top[i + 1]:.0f}{a[0]}{a[1]}H{bot[i]:.0f}{rev(i)}Z" fill="url(#f{i % 5})"/>'
defs = "<defs>" + "".join(f'<linearGradient id="f{i}" x1="0" x2="1" y1="0" y2=".04"><stop stop-color="{tone[i]}"/><stop offset=".5" stop-color="{tone[(i + 1) % 5]}"/><stop offset="1" stop-color="{tone[(i + 2) % 5]}"/></linearGradient>' for i in range(5)) + "</defs>"
body += f'<path d="M-6 {TIE - 16}Q44 {TIE + 8} 90 {TIE - 10}V{TIE + 14}Q44 {TIE + 32} -6 {TIE + 10}Z" fill="{GOLD}"/><path d="M-6 {TIE - 4}Q44 {TIE + 20} 90 {TIE + 2}" stroke="#8a5f1e" stroke-width="2" fill="none"/>'
body += f'<path d="M70 {TIE + 14}L62 {TIE + 36}H88L80 {TIE + 12}Z" fill="#a97526"/><path d="M60 {TIE + 36}L50 {TIE + 120}H100L90 {TIE + 36}Z" fill="{GOLD}"/>' + "".join(f'<path d="M{62 + k * 6} {TIE + 38}L{53 + k * 10} {TIE + 119}" stroke="#8a5f1e" stroke-width="1.6"/>' for k in range(5))
svg("curtain", W, Hh, body, defs, ' preserveAspectRatio="none"')

"""The five arenas, painted from noise fields at S pixels per world unit and quantised to stepped ramps.

Each arena is a stack of layers that scroll at different speeds (see LAYERS), plus animated props listed in src/art/props.json.
"""
import json, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, distance_transform_edt, gaussian_filter as blur
from scipy.spatial import cKDTree
from pix import S, hexc, Part, ramp, GOLD, RED, BONE, STEEL, WOOD, LEATHER

H, GY = 360, 300
LAYERS = dict(far=760, sway=840, mid=800, near=860, front=1000)   # name -> width; scroll speeds live in src/view/scene.ts
_b = np.array([[0]])
for _ in range(3): _b = np.block([[4*_b, 4*_b+2], [4*_b+3, 4*_b+1]])
BAYER = (_b+.5)/64

def stretch(cols, n):
    """n colours interpolated along a ramp."""
    c = np.array([hexc(x) if isinstance(x, str) else x for x in (cols.split() if isinstance(cols, str) else cols)], float); t = np.linspace(0, len(c)-1, n)
    return np.stack([np.interp(t, range(len(c)), c[:, i]) for i in range(3)], 1).round().astype(int)
def edt(m): return distance_transform_edt(m)/S
def roll(a, n, ax): return np.roll(a, int(n*S), ax)
def slope(t): return np.gradient(t)*S
def noise(w, h, sx, sy, seed, shift=(0, 0), wrap=None):
    """Smooth value noise with cells sx by sy pixels."""
    gw, gh = wrap or (int(w/sx)+4, int(h/sy)+4); r = np.random.default_rng(seed).random((gh, gw)); Y, X = np.mgrid[0:h*S, 0:w*S]/S
    return map_coordinates(r, [Y/sy+shift[1], X/sx+shift[0]], order=2, mode='grid-wrap')
def fbm(w, h, sx, sy, seed, o=5):
    n = sum(noise(w, h, max(sx/2**i, .5), max(sy/2**i, .5), seed+i*17)*.5**i for i in range(o)); return np.clip(.5+(n-n.mean())/(n.std()*4), 0, 1)
def line(w, base, amp, sx, seed, o=4): return base + (fbm(w, 1, sx, 1, seed, o)[0]-.5)*2*amp
def rock(w, h, size, seed, squash=1.0):
    """Chiselled stone: every Voronoi cell is a facet with its own tilt; returns brightness 0..1, dark in the cracks."""
    r = np.random.default_rng(seed); n = int(w*h/(size*size)*squash*1.2)+8; P = np.stack([r.uniform(-size, w+size, n), r.uniform(-size, h+size, n)*squash], 1)
    Y, X = np.mgrid[0:h*S, 0:w*S]/S; wx, wy = (fbm(w, h, size, size, seed+5, 3)-.5)*size*.9, (fbm(w, h, size, size, seed+6, 3)-.5)*size*.9
    d, i = cKDTree(P).query(np.stack([X+wx, (Y+wy)*squash], -1), k=2); a, i = d[..., 1]-d[..., 0], i[..., 0]
    ang, tone = r.uniform(0, 6.28, n)[i], r.uniform(-.13, .13, n)[i]; tilt = (np.cos(ang)*(X-P[i, 0]) + np.sin(ang)*(Y-P[i, 1]/squash))/size
    up = np.clip(-(Y-P[i, 1]/squash)/size, -1, 1)
    return np.clip(.5 + tone + .22*tilt + .2*up + .30*(fbm(w, h, 7, 5, seed+9, 4)-.5) - .16*(np.abs(fbm(w, h, 16, 12, seed+13, 4)-.5) < .02) - .38*np.clip(1-a/1.1, 0, 1) - .1*np.clip(1-a/4, 0, 1), 0, 1)

GLYPHS = ['..#..|.#.#.|..#..|#####|..#..|..#..|..#..', '.###.|#...#|#.#.#|.###.|..#..|.#...|#....', '.....|#.#.#|.#.#.|.....|#.#.#|.#.#.|.....', '.##..|###..|.###.|.####|..##.|..#..|.##..', '..#..|.###.|#####|.###.|..#..|.....|#####', '#....|.#...|..#..|...#.|..#..|.#...|#....', '#####|#...#|#.#.#|#...#|#####|.....|.....', '.#.#.|.#.#.|.###.|..#..|..#..|.###.|.....']
RUNES = ['#..|##.|#.#|##.|#..|#..|#..', '#.#|#.#|###|#.#|#.#|#.#|#.#', '.#.|###|#.#|.#.|.#.|.#.|.#.', '##.|#.#|##.|#.#|#.#|#..|#..', '#..|#.#|##.|#..|##.|#.#|#..', '..#|.#.|#..|.#.|..#|...|...']

class Layer:
    def __init__(s, w, h=H): s.w, s.h = w, h; s.a = np.zeros((h*S, w*S, 4), np.uint8); s.Y, s.X = np.mgrid[0:h*S, 0:w*S]/S; s.x = np.arange(w*S)/S; s.B = np.tile(BAYER, (h*S//8+1, w*S//8+1))[:h*S, :w*S]
    def put(s, m, v, cols, dither=.6):
        c = np.array([hexc(x) for x in cols.split()]) if isinstance(cols, str) else np.asarray(cols); c = stretch([tuple(q) for q in c], len(c)*2-1); n = len(c); dither *= .8; v = np.broadcast_to(v, s.B.shape); i = np.clip(np.floor(v*n + (s.B-.5)*dither), 0, n-1).astype(int)
        s.a[m, :3] = c[i][m]; s.a[m, 3] = 255
    def veil(s, k, c, mix=.5):
        """Dithered mist or light: where strength k beats the threshold, pull the pixel toward colour c."""
        c = np.array(hexc(c)); on = s.a[..., 3] > 0
        for j, off in enumerate((0, .5)): m = on & (np.broadcast_to(k, s.B.shape) > (s.B*.5+off)); s.a[m, :3] = (s.a[m, :3]*(1-mix*.5) + c*mix*.5).round()
    def draw(s, f):
        im = Image.fromarray(s.a, 'RGBA'); f(Pen(im)); s.a = np.array(im)
    def part(s, p, x, y, haze=None, k=0, flip=False):
        im = p.img(); px = p.pivot[0]
        if flip: im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT); px = p.w-px
        if haze: a = np.array(im); a[..., :3] = (a[..., :3]*(1-k) + np.array(hexc(haze))*k).astype(np.uint8); im = Image.fromarray(a, 'RGBA')
        base = Image.fromarray(s.a, 'RGBA'); base.paste(im, (int((x-px)*S), int((y-p.pivot[1])*S)), im); s.a = np.array(base)
    def glyph(s, g, x, y, c, k=1):
        x, y = int(x*S), int(y*S); k *= S
        for j, r in enumerate(g.split('|')):
            for i, q in enumerate(r):
                if q == '#':
                    m = s.a[max(0, y+j*k):y+j*k+k, max(0, x+i*k):x+i*k+k]
                    if m.size and m[0, 0, 3]: m[..., :3] = hexc(c)
    def save(s, name, q=88):
        """WebP: these layers are too rich for a palette, and ten of them must fit in one HTML file."""
        a = s.a.copy(); a[a[..., 3] == 0] = 0; im = Image.fromarray(a, 'RGBA'); im = im if (a[..., 3] == 0).any() else im.convert('RGB'); im.save(name.replace('.png', '.webp'), quality=q, method=6, alpha_quality=100)

class Pen:
    """ImageDraw in world units."""
    def __init__(s, im): s.d = ImageDraw.Draw(im)
    def __getattr__(s, n):
        def f(xy, *a, fill=None, width=1):
            sc = lambda v: tuple(sc(q) for q in v) if isinstance(v, (tuple, list)) else v*S
            k = dict(fill=hexc(fill) if isinstance(fill, str) else fill)
            if n in ('line', 'arc'): k['width'] = max(1, round(width*S*.8))
            if n == 'point': return s.d.rectangle((xy[0]*S, xy[1]*S, xy[0]*S+1, xy[1]*S+1), **k)
            return getattr(s.d, n)(list(sc(xy)) if n in ('line', 'polygon') else sc(xy), *a, **k)
        return f

# ---------------------------------------------------------------- shared scenery
def sky(L, cols, y1=GY, n=16): L.put(L.Y < H, np.clip(L.Y/y1, 0, 1), stretch(cols, n), 1.0)
def stars(L, n, seed, cols=('6a7ab0', 'b8c8f0', 'ffffff'), y1=190):
    r = random.Random(seed)
    for _ in range(n*2):
        x, y, q = r.randrange(2, L.w*S-2), r.randrange(2, y1*S), r.random(); L.a[y, x, :3] = hexc(cols[0 if q < .6 else 1 if q < .92 else 2])
        if q > .97: L.a[y-1:y+2, x, :3] = hexc(cols[1]); L.a[y, x-1:x+2, :3] = hexc(cols[1]); L.a[y, x, :3] = hexc(cols[2])
def clouds(L, cols, seed, sx=110, sy=20, thr=.56, y0=0, y1=200, up=1):
    d = fbm(L.w, L.h, sx, sy, seed, 5) - np.abs((L.Y-(y0+y1)/2)/((y1-y0)/2))**3*.3; lit = d - roll(d, -3*up, 0); lit = np.where((L.Y < 4) | (L.Y > H-4), 0, lit)
    L.put((d > thr) & (L.Y > y0) & (L.Y < y1), np.clip(.42 + lit*5 + (thr+.1-d)*1.2, 0, .999), cols, .7)
def mountains(L, top, cols, seed, sun=1, sx=46, sy=60, snow=None, fade=90):
    """Ridges lit from one side; optional snow above a ragged line."""
    dep = L.Y-top[None, :]; m = dep >= 0; wx = (fbm(L.w, L.h, 40, 30, seed+5, 3)-.5)*15; h = np.zeros(L.Y.shape)
    for i in range(6): q = noise(L.w, L.h, sx*.8/1.9**i, sy*1.15/1.9**i, seed+i*7, (wx/(sx*.8/1.9**i), 0)); h += np.clip(1-np.abs(2*q-1), 0, 1)**1.6*.56**i   # ridged noise: spurs running down from the crest
    g = np.clip((roll(h, 1, 1)-roll(h, -1, 1))*sun*-1.0/np.maximum(.02, np.abs(roll(h, 1, 1)-roll(h, -1, 1)).max())*5.5, -1, 1); h = h/h.max()
    v = .40+g*.30+(h-.55)*.42-np.clip(dep/fade, 0, 1)*.06; L.put(m, np.clip(v, 0, .999), cols, .45)
    if snow is not None: s = m & (dep < 20+80*h**1.5+26*fbm(L.w, L.h, 14, 18, seed+8, 4)-22) & (g > -.55); L.put(s, np.clip(.62+g*.42+(h-.5)*.25, 0, .999), snow, .4)
def column(L, x, y0, y1, w, cols, seed, broken=False, light=-.45, flutes=9, joints=46):
    """Fluted marble drum column lit as a cylinder."""
    c = x+w/2; u = np.clip((L.X+.5-c)/(w/2), -1, 1); th = np.arcsin(u); r = np.random.default_rng(seed); n = fbm(L.w, L.h, 9, 14, seed, 4)
    top = y0 + (np.interp(L.x, np.linspace(x, x+w, 7), r.uniform(0, w*.55, 7)) if broken else 0); m = (np.abs(L.X+.5-c) < w/2) & (L.Y >= top) & (L.Y <= y1)
    v = .16 + .62*np.clip(np.cos(th-light*1.6), 0, 1) + .11*np.cos(th*flutes*1.6) + (n-.5)*.35; v = v - .3*((L.Y-y0+seed*7) % joints < 1) + .1*(np.abs((L.Y-y0+seed*7) % joints-1.5) < .5)
    v = v - .3*(np.abs(fbm(L.w, L.h, 22, 40, seed+4, 4)-.5) < .012); L.put(m, np.clip(v, 0, .999), cols, .4)
    slabs = [(y1-7, w/2+4), (y1-3, w/2+7)] + ([] if broken else [(y0-5, w/2+4), (y0-11, w/2+8)])
    for y, hw in slabs: m = (np.abs(L.X+.5-c) < hw) & (L.Y >= y) & (L.Y < y+(6 if y < y1-8 else 5)); L.put(m, np.clip(.78 - (L.Y-y)*.13 - u*.18 + (n-.5)*.3, 0, .999), cols, .3)
def boulders(L, seed, spots, cols, size=9, rim=.25):
    """Rounded rocks piled at (x, base, rx, ry)."""
    t = rock(L.w, L.h, size, seed)
    for x, y, rx, ry in spots:
        e = 1-((L.X-x)/rx)**2-((L.Y-y)/ry)**2 + (fbm(L.w, L.h, 12, 9, seed+int(x), 3)-.5)*.7; m = (e > 0) & (L.Y <= y); d = edt(m); L.put(m, np.clip(t*.75 + rim*np.clip((y-L.Y)/ry, 0, 1) - (L.X-x)/rx*.12 - .3*(d < 1.5)*(L.X > x), 0, .999), cols, .4)
def pine(L, x, base, h, cols, snow, seed):
    """A conifer row by row: saw-toothed boughs, snow resting on their upper sides."""
    r = np.random.default_rng(seed); tiers = max(5, int(h/11)); x, base, h = x*S, base*S, h*S; lean = r.uniform(-.03, .03); K, N = stretch([tuple(c) for c in cols], 9), stretch([tuple(c) for c in snow], 7); W = L.a.shape[1]; jl, jr = 0, 0
    for y in range(int(base-h), int(base)):
        if not 0 <= y < L.a.shape[0]: continue
        t = (y-(base-h))/h; q = (t*tiers) % 1; hw = (t*.88+.05)*h*.27*(.38+.62*q**.8); jl, jr = jl*.6+r.uniform(-3, 3), jr*.6+r.uniform(-3, 3); c = x+lean*(base-y); a, b = int(c-hw-jl), int(c+hw+jr); xs = np.arange(max(0, a), min(W, b+1))
        if not len(xs): continue
        u = (xs-c)/(hw+1); v = .60-u*.33-.42*(q > .84)-.12*q+r.uniform(-.13, .13, len(xs)); sn = (q < .30+.32*np.abs(u)) & (np.abs(u) > .12) & (r.random(len(xs)) < .9); L.a[y, xs, :3] = np.where(sn[:, None], N[(np.clip(v+.12, 0, .99)*7).astype(int)], K[(np.clip(v, 0, .99)*9).astype(int)]); L.a[y, xs, 3] = 255
def ground(cols, seed, surf, kind):
    """The 900x60 floor strip. kind: dirt, slab, block, snow or marble."""
    L = Layer(900, 60); n = fbm(900, 60, 26, 6, seed, 4); on = L.Y >= 0
    if kind in ('block', 'marble'):
        bh, bw = (17, 44) if kind == 'block' else (26, 64); row = (L.Y-6)//bh; off = (row % 2)*bw//2; q = (L.X+off) % bw; e = (L.Y-6) % bh; idx = (row*37 + (L.X+off)//bw*91) % 17
        v = .42 + (idx/17-.5)*.24 + (n-.5)*.4 + .22*(e < 2) + .1*(q < 2) - .4*((e == bh-1) | (q == bw-1)) - .16*(e > bh-4); v = v - .3*(np.abs(fbm(900, 60, 30, 18, seed+7, 4)-.5) < .012)
    elif kind == 'slab': v = rock(900, 60, 15, seed, 2.4)*.95
    else: v = .4 + (n-.5)*.7 - .1*(np.sin(L.Y*.9 + n*9) > .6)
    fade = 1-np.clip((L.Y-14)/46, 0, 1)*.55; L.put(on, np.clip(v*fade, 0, .999), cols, .5)
    if kind in ('dirt', 'slab', 'snow'):   # scattered stones, each with a lit top and a shadow
        r = np.random.default_rng(seed); K = stretch(cols, 9)
        for _ in range(230): x, y, a, b = r.uniform(0, 900), r.uniform(9, 54), r.uniform(.8, 3.6), r.uniform(.6, 1.7); m = ((L.X-x)/a)**2+((L.Y-y)/b)**2 <= 1; L.a[(((L.X-x-.8)/a)**2+((L.Y-y-.9)/b)**2 <= 1) & ~m, :3] = K[0]; i = np.clip(((.74-(L.Y-y)/b*.24)*(1-(y-9)/80)*9).astype(int), 0, 8); L.a[m, :3] = K[i][m]
    s = [hexc(x) for x in surf.split()]; e = 3.5 + 1.8*(fbm(900, 1, 7, 1, seed+2, 3)[0]-.5)*2*(kind != 'block'); L.put(L.Y < e[None, :]+3, np.clip(.85 - L.Y/9 + (n-.5)*.7, 0, .999), np.array(s), .5); L.a[0, :, :3] = s[-1]
    return L

# ---------------------------------------------------------------- 1. The Hot Gates
def hoplite(d, x, y, s, c, r):
    """A soldier in the host: spear, crest, helmet, shield. c = body, shade, rim, shield."""
    ln = r.randint(32, 42)*s; P = lambda *q: [(x+a*s, y+b*s) for a, b in q]
    d.polygon(P((-3, -11), (-4.6, 0), (-1.6, 0), (-.6, -9)), fill=c[1]); d.polygon(P((3, -11), (4.4, 0), (1.4, 0), (.4, -9)), fill=c[1]); d.line(P((-4, -4), (-2.4, -4)), fill=c[2]); d.line(P((2, -4), (4, -4)), fill=c[2])
    d.polygon(P((-5, -21), (5, -21), (4.4, -9), (-4.4, -9)), fill=c[0]); d.line(P((-4.6, -20.4), (4, -20.4)), fill=c[2]); d.polygon(P((-5, -11), (5, -11), (5.6, -7), (-5.6, -7)), fill=c[3])
    d.line((x+6*s, y-ln, x+6*s, y), fill=c[1]); d.polygon(P((6, -ln/s-6), (7.5, -ln/s), (4.5, -ln/s)), fill=c[2]); d.polygon(P((-3, -26), (0, -28), (3, -26), (2.6, -21), (-2.6, -21)), fill=c[2]); d.polygon(P((-.4, -25.6), (3, -26), (2.6, -21), (.4, -21)), fill=c[0]); d.line(P((-1.8, -24), (-.6, -24)), fill=c[1]); d.arc((x-4*s, y-31*s, x+5*s, y-20*s), 190, 345, fill=c[3], width=1.6*s)
    d.ellipse((x-9*s, y-19*s, x+1*s, y-8*s), fill=c[2]); d.ellipse((x-8.2*s, y-18.2*s, x+.4*s, y-8.8*s), fill=c[3]); d.line(P((-6, -11), (-4, -16), (-2, -11)), fill=c[2])
def sp(o, props):
    L = o['far']; sky(L, '150c2a 24133c 40194a 6c2650 a03a48 cf5a3c ee8c46 fbc06a', 262, 18); stars(L, 60, 2, ('5a3a70', '9a6a98', 'e8c8d8'), 70); sx, sy = 330, 196; d = np.hypot(L.X-sx, L.Y-sy)
    L.veil(np.clip(1.1-d/190, 0, 1)*.8, 'ffc468', .55); L.put(d < 47, np.clip(1.05-d/70 - (L.Y-sy)/190, 0, .999), 'f07a3c f8a04c fdc868 ffe49a fff4cc', .7)
    clouds(L, stretch('3a1a44 642650 a03c4c dc6840 f8a858 ffe09a', 8), 11, 130, 13, .55, 20, 190, -1); clouds(L, stretch('5a2448 98384a d8643e f8b060', 6), 21, 90, 7, .6, 150, 226, -1)
    mountains(L, line(L.w, 214, 26, 120, 5), stretch('5c2a4c 74344e 96464e b45c50', 6), 31, 1, 40, 40); mountains(L, line(L.w, 232, 15, 70, 9), stretch('3e1e40 542844 74384a 9a4e4c c87050', 7), 41, 1, 30, 30)
    s = L.Y >= 246; w = fbm(L.w, H, 34, 2.2, 51, 3); L.put(s, np.clip(.2 + (w-.5)*.9 + .75*np.exp(-((L.X-sx)/(16+np.clip(L.Y-246, 0, 99)*1.5))**2) - (L.Y-246)/190, 0, .999), stretch('2a163a 4a2246 7c3448 bc5440 f09a50 ffdc94', 9), .7)
    L = o['mid']; r = random.Random(4)   # the pass itself: cliffs left and right, the Persian host between them
    tex = rock(L.w, H, 26, 61, .6); L.veil(0, 'ffffff')
    for y, s, c in ((262, .72, ('6a3448', '4a2440', 'e08850', '8a3444')), (275, .9, ('6e3440', '40203a', 'f09a58', '9a303c')), (291, 1.15, ('6a2e34', '30162a', 'ffb868', 'a82c38'))):
        t = y-4+line(L.w, 0, 2.5, 50, y); L.put(L.Y >= t[None, :], np.clip(.62-(L.Y-t[None, :])/26+(fbm(L.w, H, 16, 4, y)-.5)*.8, 0, .999), stretch('2a1428 42202e 64303a 8c4a44 b8684c', 7), .5)   # the ground each rank stands on
        L.draw(lambda d: [hoplite(d, x+r.randint(-3, 3), y+r.randint(-2, 2), s, c, r) for x in range(110, 720, int(17*s)+2)]); L.veil((L.Y > y-6)*.38, '6a2c40', .5)
    L.veil((L.Y > 228)*np.clip(.58+(L.Y-262)/200, 0, .8), '5a2438', .4)   # dust: keeps the host behind the duel
    l = 168-90*np.clip(1-np.abs(L.x-400)/400, 0, 1)**.5; prof = np.minimum(L.x*3.3-10, (L.w-L.x)*3.0-30); top = 330-line(L.w, 0, 26, 30, 71)-np.clip(300-np.clip(prof, 0, 330), 0, 300)
    m = (L.Y >= top[None, :]) & ((L.X < 130) | (L.X > L.w-140)); e = np.clip((L.X/130 if 1 else 0), 0, 1); L.put(m, np.clip(tex*.8 + .16*np.where(L.X < 200, L.X/130, (L.w-L.X)/140) - (L.Y-top)/900, 0, .999), stretch('180c1c 2a1426 44202e 6c3234 a04c3a d8764a', 9), .45)
    L = o['near']; stone = stretch('1c1018 341c24 583030 885040 b87850 e4a870', 9)
    column(L, 36, 70, 300, 40, stone, 3, False, .5); column(L, 700, 150, 300, 40, stone, 4, True, -.5); column(L, 786, 60, 300, 42, stone, 6, False, -.5)
    L.put((L.Y > 30) & (L.Y < 60) & (L.X < 118 - (L.Y-30)*.9 + 10*noise(L.w, H, 5, 5, 8)), np.clip(rock(L.w, H, 14, 9)*.75+.1-((L.Y-30) % 15 < 1.5)*.25, 0, .999), stone, .4)
    boulders(L, 14, [(0, 302, 44, 30), (110, 302, 34, 16), (690, 302, 36, 20), (770, 302, 30, 13), (856, 302, 40, 34)], stone)
    r = random.Random(9)
    def junk(d):
        for x in (150, 236, 520, 590, 664): a = r.uniform(-.5, .5); ln = r.randint(34, 58); d.line((x, 302, x+ln*a, 302-ln), fill=hexc('2a161c'), width=2); d.line((x+1, 302, x+1+ln*a, 302-ln), fill=hexc('8a5040')); d.polygon([(x+ln*a-2, 302-ln), (x+ln*a+3, 302-ln), (x+(ln+9)*a, 302-ln-9)], fill=hexc('c8a890'))
        for x in (205, 560, 630): d.ellipse((x-11, 283, x+11, 305), fill=hexc('2a1218')); d.ellipse((x-9, 285, x+8, 303), fill=hexc('7a2028')); d.arc((x-9, 285, x+8, 303), 150, 320, fill=hexc('e08848')); d.ellipse((x-3, 291, x+2, 297), fill=hexc('c87840'))
    L.draw(junk); props += [dict(f='x_flag', n=6, x=x, y=y, s=.8, d=1.2, r=6) for x, y in ((180, 300), (480, 300), (640, 300))] + [dict(f='x_brazier', n=1, x=x, y=302, s=.8, d=1.2) for x in (268, 742)] + [dict(f='x_fire', n=6, x=x, y=262, s=.8, d=1.3, r=11, glow='ff8a3a') for x in (268, 742)]
    return ground('1c1016 2e1a1c 452622 60382a 7c4c34', 7, '3a2220 5e3626 8a5434 b87848 e0a864', 'dirt')

# ---------------------------------------------------------------- 2. Cave of the Cyclops
def cy(o, props):
    L = o['far']; cx, cy_ = 385, 196; sky(L, '0a1830 10284a 1c4668 347488 6ab0a8 a8dcc0', 250, 16); stars(L, 90, 5, y1=170); d = np.hypot(L.X-(cx+36), L.Y-112); L.veil(np.clip(1-d/120, 0, 1)*.8, 'c8f4dc', .5)
    L.put(d < 25, np.clip(.95-d/70-.28*(fbm(L.w, H, 11, 11, 3, 3) > .6), 0, .999), '88b8a8 b4d8bc d8f0d0 f4ffe8', .6); clouds(L, stretch('1c4060 34708a 70b0b0 b8e8cc', 6), 7, 90, 9, .58, 90, 200, 1)
    mountains(L, line(L.w, 222, 14, 90, 8), stretch('1a4058 265870 387888', 5), 12, -1, 30, 30); w = fbm(L.w, H, 26, 2.2, 15, 3); L.put(L.Y >= 236, np.clip(.25+(w-.5)*.9+.7*np.exp(-((L.X-cx-36)/(9+np.clip(L.Y-236, 0, 99)*.9))**2), 0, .999), stretch('0e2c48 1c5068 3a8890 80c8b8 d8ffe4', 8), .7)
    # Cave mouth: light spills over the rim and dies away on the wall.
    ang = np.arctan2((L.Y-cy_)*1.1, L.X-cx); f = fbm(720, 1, 60, 1, 9, 4)[0]; f = f-(f[-1]-f[0])*np.linspace(-.5, .5, len(f)); R = 142 + 30*(f[np.clip(((ang+math.pi)/6.2832*719).astype(int), 0, 719)*S]-.5)*2 + 7*(fbm(L.w, H, 14, 14, 10, 3)-.5)*2; q = np.hypot((L.X-cx)*.82, (L.Y-cy_)*1.12); wall = (q > R) | (L.Y > 292)
    t = rock(L.w, H, 34, 21, .8); fine = rock(L.w, H, 13, 22); dist = edt(wall); fall = np.exp(-dist/46); v = (t*.65+fine*.35)*(.3+.75*fall) + .3*np.exp(-dist/5)*(t > .35); L.put(wall, np.clip(v, 0, .999), stretch('05080e 0a121a 101e28 1a323c 2a5054 4c8078 90c4a8', 12), .5)
    L = o['mid']; t = rock(L.w, H, 20, 31); r = np.random.default_rng(3)   # stalactites and boulders with a cool rim
    top = np.zeros(L.w*S)
    for x in r.uniform(0, L.w, 46): c = abs(x-405)/400; ln, bw = r.uniform(18, 60)+r.uniform(60, 130)*c**1.4, r.uniform(7, 17); top = np.maximum(top, ln*np.clip(1-np.abs(L.x-x)/bw, 0, 1)**1.5)
    top = top+14+44*np.clip(np.abs(L.x-405)/400-.25, 0, 1)+line(L.w, 0, 6, 12, 5); m = L.Y < top[None, :]; edge = np.exp(-(top[None, :]-L.Y)/9); g = slope(top)[None, :]; L.put(m, np.clip(t*.42 + .3*edge*(t > .3) + np.clip(-g*np.sign(405-L.X), -1, 1)*.09, 0, .999), stretch('060a10 0c151d 14262e 21403f 3c6a62 78a88c', 10), .45)
    boulders(L, 36, [(20, 304, 74, 70), (112, 304, 48, 30), (186, 304, 34, 14), (640, 304, 44, 17), (712, 304, 62, 44), (800, 304, 70, 92)], stretch('080d14 101c24 1a3036 2c4e4e 4e7e72 8abc9c', 9), 12); L.veil(np.clip((L.Y-250)/50, 0, 1)*.5, '2a5a5c', .5)
    L = o['near']; r = random.Random(6); bone = [hexc(x) for x in '2a2a30 5c5a58 948c7c c8bea4 eee6cc'.split()]
    boulders(L, 46, [(0, 303, 46, 40), (860, 303, 54, 58), (560, 303, 22, 9)], stretch('0a0f16 14222a 22383c 38585a 5e8a80', 8), 10)
    def bones(d):
        for x in (96, 250, 612, 762):
            for i in range(5): px, py = x+r.randint(-28, 28), 303-r.randint(0, 5); a = r.uniform(-.6, .6); ln = r.randint(9, 17); q = (px+ln*math.cos(a), py-abs(ln*math.sin(a))); d.line((px, py, *q), fill=bone[2], width=2); d.line((px, py-1, q[0], q[1]-1), fill=bone[3]); [d.ellipse((u-2, w-2, u+1, w+1), fill=bone[3]) for u, w in ((px, py), q)]
            d.ellipse((x-8, 284, x+8, 299), fill=bone[0]); d.ellipse((x-7, 285, x+7, 298), fill=bone[2]); d.ellipse((x-6, 285, x+3, 293), fill=bone[3]); d.rectangle((x-4, 296, x+4, 302), fill=bone[2]); d.rectangle((x-5, 290, x-2, 294), fill=bone[0]); d.rectangle((x+2, 290, x+5, 294), fill=bone[0]); d.point((x, 295), fill=bone[0]); [d.line((x-3+i*2, 299, x-3+i*2, 302), fill=bone[0]) for i in range(4)]
        for i in range(8): x = 660+i*11; d.arc((x-14, 262-i*2, x+14, 330), 200, 300, fill=bone[1], width=3); d.arc((x-13, 262-i*2, x+15, 330), 200, 290, fill=bone[3])   # ribs of something large
        d.line((650, 272, 752, 254), fill=bone[2], width=4); d.line((650, 270, 752, 252), fill=bone[3])
        for x in range(392, 432, 7): d.line((x, 303, x+r.randint(-9, 9), 294), fill=hexc('3a2018'), width=3)
        d.line((372, 303, 380, 258), fill=hexc('4a2c1c'), width=2); d.line((452, 303, 444, 258), fill=hexc('4a2c1c'), width=2); d.line((374, 262, 450, 262), fill=hexc('6a4228'), width=2); d.ellipse((398, 260, 426, 280), fill=hexc('14141c')); d.arc((398, 260, 426, 280), 100, 250, fill=hexc('5a6a78')); d.rectangle((396, 262, 428, 265), fill=hexc('28303a'))   # his cooking pot
    L.draw(bones); props += [dict(f='x_fire', n=6, x=412, y=304, s=.8, d=1.3, r=10, glow='ff8a3a')]
    return ground('080c12 101820 1a262e 26363e 36494e 4a6062', 9, '1c2c34 32484c 507070 7ca098 a8ccb8', 'slab')

# ---------------------------------------------------------------- 3. Temple of Sand
def jackal(cols=ramp('0c0c16 181a2c 282c48 40466c 666e98 a0a8cc')):
    """A recumbent guardian on its shrine."""
    p = Part(104, 96, (52, 95)); p.shade(p.poly((8,58),(96,58),(98,95),(6,95)), ramp('2c1c24 4c3030 6e4a3c 94684a bc8e60 e4c088'), 6); p.trim(p.rect(6,56,92,5), GOLD)
    for i in range(7): p.flat(p.rect(13+i*12,66,8,22), hexc('3c2830')); p.flat(p.rect(14+i*12,67,6,1), hexc('94684a'))
    p.shade(p.poly((18,57),(14,46),(22,38),(48,34),(78,36),(90,46),(94,57)), cols, 8, 'fur'); p.shade(p.ell(80,47,12,10), cols, 7, ink=False); p.shade(p.poly((26,42),(26,20),(34,12),(46,16),(48,40)), cols, 6); p.shade(p.poly((4,24),(20,14),(36,8),(44,16),(38,26),(20,28),(6,29)), cols, 6)
    p.shade(p.poly((32,12),(32,-4+4),(38,2),(41,13)), cols, 3); p.shade(p.poly((38,13),(42,0),(46,4),(46,16)), cols, 3); p.trim(p.poly((27,30),(47,28),(48,36),(26,38)), GOLD); p.flat(p.rect(24,18,5,2), hexc('ffd060')); p.shade(p.poly((4,52),(26,50),(28,57),(2,57)), cols, 3); return p.outline()
def an(o, props):
    L = o['far']; sky(L, '070a1e 0c1230 141c46 24285c 45386c 7a4c68 b87060', 262, 18); band = np.exp(-((L.Y-60-(L.X-300)*.16)/34)**2)*fbm(L.w, H, 60, 26, 3, 5); L.veil(band*.95, '5a68b8', .5); L.veil(np.clip(band-.42, 0, 1)*1.6, 'b8b8f0', .5); stars(L, 330, 8, y1=215)
    d = np.hypot(L.X-520, L.Y-66); L.veil(np.clip(1-d/110, 0, 1)*.8, 'a8b0e8', .45); L.put(d < 27, np.clip(1.02-np.hypot(L.X-512, L.Y-60)/54-.3*(fbm(L.w, H, 10, 10, 6, 3) > .6), 0, .999), '7a7898 b0a8b4 dcd0c4 f8f0dc fffcf0', .6)
    for px, hgt, c in ((130, 96, '3a3058 4a3a60 5e4868 745870'), (330, 150, '2e2850 42345c 5c4666 7c5c6c a07a74'), (600, 122, '342c54 48385e 604a66 7e606c')):   # courses of stone, moonlit on one face
        y = L.Y-(262-hgt); e = (fbm(L.w, H, 5, 5, px, 2)-.5)*5; m = (y >= 0) & (np.abs(L.X-px)*.78 < y+e) & (L.Y < 266); s = (L.X > px+y*.22+e).astype(float); L.put(m, np.clip(.16+.5*s-.13*(y % 6 < .8)+(fbm(L.w, H, 8, 5, px+1, 3)-.5)*.35+(L.Y-160)/700, 0, .999), stretch(c, 7), .5)
    for b, a, c, sd in ((252, 9, '3c2c50 54405c 745664 987468', 3), (272, 8, '2c2040 443048 644650 8a6258 b48668', 5)): t = line(L.w, b, a, 130, sd, 2); f = slope(t)[None, :]; L.put(L.Y >= t[None, :], np.clip(.52-f*.9+.1*np.sin((L.Y-t[None, :])*1.6+fbm(L.w, H, 40, 12, sd, 2)*14)-(L.Y-t[None, :])/150, 0, .999), stretch(c, 8), .6)
    st = stretch('1a1220 2e2030 4a3440 6e5048 987254 c89c6c ecc890', 11)
    def papyrus(L, x, w, seed, y0=40):
        """Giant painted column carved with hieroglyphs."""
        c = x+w/2; u = np.clip((L.X+.5-c)/(w/2), -1, 1); th = np.arcsin(u); y = L.Y; n = fbm(L.w, H, 8, 11, seed, 4); hw = np.where(y < y0+34, w/2+3+np.clip(y0+34-y, 0, 34)*.28*np.sin(np.clip((y0+34-y)/34, 0, 1)*2.4), w/2); u = np.clip((L.X+.5-c)/hw, -1, 1); m = (np.abs(L.X+.5-c) < hw) & (y >= y0) & (y <= 302)
        v = .1+.66*np.clip(np.cos(np.arcsin(u)+.55), 0, 1)+(n-.5)*.32-.3*((y+seed*11) % 52 < 1.2)-.3*(np.abs(fbm(L.w, H, 24, 36, seed+2, 4)-.5) < .012); L.put(m, np.clip(v, 0, .999), st, .4)
        for yy, h, cs in ((y0+34, 5, '14304c 1e6080 3a9ab0'), (y0+41, 3, '5a1c24 943030 c85840'), (y0+46, 5, '6a4418 b07c2c f0c860'), (240, 4, '14304c 1e6080 3a9ab0'), (246, 3, '6a4418 b07c2c f0c860'), (y0+2, 4, '6a4418 b07c2c f0c860')): L.put(m & (y >= yy) & (y < yy+h), np.clip(v+.05, 0, .999), cs, .3)
        L.put(m & (y > y0+7) & (y < y0+32) & (np.sin(u*9) > np.cos((y-y0)/8)), np.clip(v, 0, .999), stretch('122a3c 1c4a5c 2e7a84 5ab0a8', 6), .4)
        r = random.Random(seed)
        for j, yy in enumerate(range(y0+58, 232, 12)):
            for i, xx in enumerate(range(int(x+w*.2), int(x+w*.8)-3, 9)): g = r.choice(GLYPHS); L.glyph(g, xx+1, yy+1, 'b08a5c' if xx < c+4 else '6a4c44'); L.glyph(g, xx, yy, '2a1c28')
    L = o['mid']; [papyrus(L, x, 34, 20+i, 58) for i, x in enumerate((60, 210, 556, 706))]; L.veil((L.Y > 0)*.42, '241c44', .6); m = L.Y < 58; L.put(m, np.clip(.12+(rock(L.w, H, 14, 5)-.5)*.3+((L.Y > 50)*.18), 0, .999), st, .4)
    L = o['near']; papyrus(L, 8, 52, 3); papyrus(L, 770, 54, 4); y = L.Y; n = fbm(L.w, H, 9, 6, 7, 3); m = y < 42; L.put(m, np.clip(.36+(n-.5)*.4-.25*(L.X % 58 < 1)+.2*(y > 37)-.22*(y < 3), 0, .999), st, .4)
    for i in range(0, L.w, 24):
        L.put(m & (y > 6) & (y < 13) & (np.abs(L.X-i-12) < 9-(y-6)*.2) & ((L.X-i) % 6 < 4), np.clip(.9-(y-6)/9, 0, .999), ('14304c 1e6080 3a9ab0' if i//24 % 2 else '5a1c24 943030 c85840'), .2)
        L.glyph(GLYPHS[(i//24*5) % 8], i+9, 18, '241824'); L.glyph(GLYPHS[(i//24*3+1) % 8], i+9, 27, '241824')
    L.put(m & (y > 34) & (y < 37), .7, '6a4418 b07c2c f0c860', .4); s = np.abs(L.X-430)   # winged sun over the lintel
    L.put((y > 12) & (y < 32) & (s < 92) & (y-14 < 17-s*.1) & (s > 8), np.clip(.85-((s+y*1.5) % 9)/12-(y-12)/50, 0, .999), stretch('14304c 1e6080 3a9ab0 e8c060', 7), .3); L.put(np.hypot(L.X-430, y-21) < 10, np.clip(1-np.hypot(L.X-426, y-17)/16, 0, .999), 'a03020 d86030 f8a848 ffe090', .5)
    j = jackal(); L.part(j, 158, 303, '2a2038', .18); L.part(j, 672, 303, '2a2038', .18, True)
    t = 301-14*np.exp(-((L.x-60)/60)**2)-11*np.exp(-((L.x-790)/70)**2)-5*np.exp(-((L.x-420)/110)**2); L.put(L.Y >= t[None, :], np.clip(.75-(L.Y-t[None, :])/22+(n-.5)*.5, 0, .999), stretch('4a3440 7a5648 ac7e58 dcb078', 6), .6)
    props += [dict(f='x_brazier', n=1, x=x, y=303, s=.8, d=1.2) for x in (262, 566)] + [dict(f='x_firec', n=6, x=x, y=263, s=.8, d=1.3, r=11, glow='3ae0d0') for x in (262, 566)]
    return ground('1e1420 32222a 4c3436 6a4a40 8a6450', 11, '5a4038 8a6448 b88c5c e0b87c f8dca0', 'block')

# ---------------------------------------------------------------- 4. Peaks of Jotunheim
def th(o, props):
    L = o['far']; sky(L, '040818 070e26 0c1838 14284e 22406a 3a6484', 270, 16); stars(L, 300, 3, y1=210)
    mountains(L, line(L.w, 176, 46, 120, 14), stretch('12203c 1a2e50 26426a 3a5c84', 7), 17, 1, 44, 50, stretch('4a6a94 7296b8 a8c8dc d8ecf4', 6)); L.veil(np.clip((L.Y-200)/90, 0, 1)*.7, '3a6484', .6); mountains(L, line(L.w, 228, 26, 80, 24), stretch('0c1830 12243e 1c3854 2c5070', 7), 27, 1, 34, 40, stretch('3a5c84 6488a8 9cc0d4 d0e8f0', 6)); L.veil(np.clip((L.Y-240)/60, 0, 1)*.7, '4a7c98', .6)
    # Aurora: folded curtains with vertical rays, on its own layer so it can drift.
    L = o['sway']; X = L.x; a = np.zeros(L.Y.shape); hue = np.zeros(L.Y.shape)
    for i, (b, k) in enumerate(((84, 1.0), (118, .8), (56, .6))): c = b+line(L.w, 0, 34, 120, 40+i, 3); ray = fbm(L.w, 1, 7, 1, 50+i, 4)[0]; hgt = 34+70*ray; q = (c[None, :]-L.Y)/hgt[None, :]; f = np.where(q < 0, np.exp(q*9), np.exp(-q*2.1))*(.35+ray)[None, :]*k; hue = np.where(f > a, np.clip(q, 0, 1), hue); a = np.maximum(a, f)
    v = np.clip(a*.95, 0, .999); m = v > .2+(L.B-.5)*.34; L.put(m, np.clip(v*1.1-.12, 0, .999), stretch('0c3a4a 12605c 1f9a74 48d08c a0f8b0', 8), .8); pk = m & (hue+(L.B-.5)*.3 > .62); L.put(pk, v, stretch('1a2a58 3a3c80 6a4c9c a070b8', 5), .8)
    L = o['mid']; r = random.Random(5); C, S = stretch('081424 0e2034 183048 28465e', 5), stretch('4a7090 7aa0b8 b0d0dc', 4)
    for x in sorted(range(-6, L.w+10, 17), key=lambda _: r.random()): edge = abs(x-400)/400; pine(L, x+r.randint(-6, 6), 300, r.randint(44, 74)+70*edge**2, C, S, x+900)
    L.veil(np.clip((L.Y-236)/64, 0, 1)*.75, '3a6484', .6)
    L = o['near']; C, S = stretch('040a14 08121e 0e1e2e 183044', 5), stretch('6a90ac a4c4d4 dcf0f4 ffffff', 5)
    for x, h in ((4, 230), (66, 170), (118, 110), (742, 120), (800, 190), (856, 240)): pine(L, x, 302, h, C, S, x+7)
    for i, (x, w, h) in enumerate(((210, 38, 96), (640, 42, 112), (300, 26, 50))):   # rune stones
        e = (fbm(L.w, H, 8, 8, 70+i, 3)-.5)*7; m = (np.abs(L.X-x)+e < w/2-np.clip((302-h+14-L.Y)*.7, 0, 99)) & (L.Y > 302-h+e) & (L.Y < 303); d = edt(m); L.put(m, np.clip(rock(L.w, H, 11, 80+i)*.72+.12*(L.X < x)-.2*(d < 2)*(L.X > x), 0, .999), stretch('0c1420 182432 2a3a4a 46586a 6c8292 9cb4c0', 8), .4); L.put(m & (d < 5+4*noise(L.w, H, 5, 5, i)) & (L.Y < 302-h+18), .9, S, .3)
        for j in range((h-34)//16): g = RUNES[(i*2+j) % 6]; [L.glyph(g, x-3+a, 302-h+26+j*16+b, '1a6a90', 2) for a, b in ((-1, 0), (1, 0), (0, 1), (0, -1))]; L.glyph(g, x-3, 302-h+26+j*16, '9af0ff', 2)
    t = 299-7*np.abs(np.sin(L.x/47))-4*fbm(L.w, 1, 20, 1, 5)[0]; L.put(L.Y >= t[None, :], np.clip(.95-(L.Y-t[None, :])/14, 0, .999), stretch('5a88a8 90b8cc c8e4ec ffffff', 6), .7)
    return ground('101c30 1a2c46 284260 3a5c7c 54809c', 13, '5a88a8 8ab4cc bcdce8 e4f6fa ffffff', 'snow')

# ---------------------------------------------------------------- 5. The sunken temple
def swell(L, base, amp, cols, seed, foam='c8ece8', sx=70):
    """One row of storm waves with lit crests and foam."""
    x = L.x; t = base-amp*np.abs(np.sin(x/sx*math.pi/2+seed))**.7*(.6+.8*fbm(L.w, 1, 60, 1, seed, 2)[0])+line(L.w, 0, amp*.3, 14, seed+2, 3); d = L.Y-t[None, :]; n = fbm(L.w, H, 20, 3.4, seed+4, 4); f = slope(t)[None, :]
    L.put(d >= 0, np.clip(.56-d/70+(n-.5)*.85-f*.35, 0, .999), cols, .5); fo = (d >= 0) & (d < 2+7*np.clip(n-.42, 0, 1)*4) & (fbm(L.w, H, 6, 3, seed+5, 3) > .4); L.put(fo, np.clip(.9-d/14, 0, .999), stretch([cols[-1], hexc(foam), (255, 255, 255)], 5), .8)
def po(o, props):
    L = o['far']; sky(L, '060c16 0a1622 12242f 1c3a42 2e5656 4c7a70', 250, 14); clouds(L, stretch('080e18 0e1a26 182c36 284650 446a6c 74a094', 9), 5, 170, 46, .4, -60, 190, -1); clouds(L, stretch('0a1420 14262f 24424a 3e6466 6e9a8e', 8), 15, 120, 22, .52, 60, 226, -1)
    r = random.Random(8); x, y = 520, 40; pts = [(x, y)]
    while y < 236: y += r.randint(8, 18); x += r.randint(-15, 11); pts.append((x, y))
    d = np.min([np.hypot(L.X-a, L.Y-b) for a, b in pts], 0); L.veil(np.clip(1-d/85, 0, 1)*.8, '9adcd0', .5)
    def bolt(q):
        for c, w in (('5ab4b4', 4), ('b8f0e0', 2), ('ffffff', 1)): q.line(pts, fill=hexc(c), width=w)
        for i in (4, 8, 11): a, b = pts[min(i, len(pts)-1)]; q.line((a, b, a+18, b+14, a+14, b+26, a+30, b+40), fill=hexc('8ad0c8'))
    L.draw(bolt); swell(L, 246, 9, stretch('0a1c28 102e3a 1c4a52 34706e 62a092', 8), 3, sx=60); swell(L, 268, 13, stretch('0a1a26 0e2a38 184650 2c6c70 5aa29a', 8), 5, sx=80)
    L = o['sway']; swell(L, 278, 15, stretch('081622 0c2432 143e4a 24646a 4a9a96', 8), 9, sx=95)
    mb = stretch('0c1620 182a34 2a444c 446468 6c8e8a a0bcb0 d8e8d8', 11); L = o['mid']; [column(L, x, y, 302, 28, mb, 30+i, b, -.4) for i, (x, y, b) in enumerate(((40, 60, 0), (130, 60, 0), (240, 176, 1), (560, 200, 1), (650, 60, 0), (742, 60, 0)))]
    n = rock(L.w, H, 16, 33); 
    for a, b in ((14, 186), (626, 790)): m = (L.X > a) & (L.X < b+8*n[0]) & (L.Y > 22) & (L.Y < 50); L.put(m, np.clip(.3+(n-.5)*.5+.25*(L.Y > 45)-.2*((L.X-a) % 22 < 6)*(L.Y > 28)*(L.Y < 43), 0, .999), mb, .4)
    L.veil(np.full(L.Y.shape, .4), '16303a', .6); L.veil(np.clip((L.Y-250)/50, 0, 1)*.6, '2e5656', .5)
    L = o['near']; [column(L, *a) for a in ((16, 34, 302, 42, mb, 41, False, -.4), (96, 190, 302, 40, mb, 42, True, -.4), (700, 214, 302, 40, mb, 44, True, .4), (784, 34, 302, 44, mb, 43, False, .4))]; r = random.Random(3); cor = ('8a2c48', 'd05a60', 'f8a088')
    boulders(L, 55, [(0, 303, 30, 26), (150, 303, 38, 18), (640, 303, 34, 14), (690, 303, 26, 26), (858, 303, 34, 30)], mb)
    def life(d):
        for x, y in [(20, 60), (40, 110), (100, 214), (118, 230), (706, 236), (726, 250), (790, 80), (812, 140), (800, 200)]:   # weed
            for k in range(4): px = x+k*4; ln = r.randint(18, 52); p = [(px+int(3*math.sin(q/6+k)), y+q) for q in range(0, ln, 3)]; d.line(p, fill=hexc(r.choice(('12382c', '1c5038', '2e7048'))), width=2)
        for x in (128, 176, 246, 600, 664, 756):   # coral and starfish
            for k in range(5): a = -1.57+(k-2)*.38; ln = r.randint(9, 22); q = (x+ln*math.cos(a), 303+ln*math.sin(a)); d.line((x, 303, *q), fill=hexc(cor[0]), width=3); d.line((x, 302, q[0], q[1]), fill=hexc(cor[1])); d.ellipse((q[0]-2, q[1]-2, q[0]+1, q[1]+1), fill=hexc(cor[2]))
        for x, y in ((34, 170), (802, 262), (114, 268)): [d.line((x, y, x+5*math.cos(k*1.257), y+5*math.sin(k*1.257)), fill=hexc('e89850'), width=2) for k in range(5)]
        for x in (300, 330, 520): d.ellipse((x-7, 290, x+7, 303), fill=hexc('3a2018')); d.ellipse((x-5, 288, x+5, 292), fill=hexc('8a5834')); d.arc((x-7, 290, x+7, 303), 110, 250, fill=hexc('c07c48')); d.line((x-6, 296, x+6, 296), fill=hexc('1c1014'))   # amphorae
    L.draw(life); return ground('0a1820 12282e 1e3e42 2e5856 46786e', 17, '24484a 3e6e6a 68a090 a0d4bc d8fce4', 'marble')

ALL = dict(sp=sp, cy=cy, an=an, th=th, po=po)
FRONT = dict(sp='0a0608 1a0e12 34181a 6a3428', cy='020406 060a0e 0c1418 1c3034', an='080610 120e1c 221a2a 4a3a44', th='02060c 060e18 0c1a28 7aa0b8', po='03080c 081218 0e2026 2a5450')
def front(k):
    """Dark, out-of-focus shapes nearest the viewer. They stay below the fighters' feet."""
    L = Layer(LAYERS['front']); c = stretch(FRONT[k], 6); r = random.Random(len(k)+ord(k[0])); spots = [(x+r.randint(-30, 30), H+6, r.randint(34, 80), r.randint(12, 26)) for x in range(20, L.w, 150)]; boulders(L, ord(k[1]), spots, c, 12, .5)
    if k in ('sp', 'th', 'po'):
        def grass(d):
            g = noise(L.w, 1, 40, 1, 5)[0]
            for x in range(0, L.w, 3):
                if g[x*S] > .5: d.line((x, H, x+r.randint(-7, 7), H-r.randint(6, 24)), fill=tuple(int(v) for v in c[r.choice((0, 1, 2))]), width=2)
        if k != 'th': L.draw(grass)
    return L
def one(k):
    o = {n: Layer(w) for n, w in LAYERS.items() if n != 'front'}; props = []; ALL[k](o, props).save(f'src/art/{k}_ground.webp'); o['front'] = front(k)
    for n, L in o.items():
        if (L.a[..., 3] > 0).any(): L.save(f'src/art/{k}_{n}.webp', 80 if n == 'front' else 88)
    return k, props
def build():
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor() as e: json.dump(dict(e.map(one, ALL)), open('src/art/props.json', 'w'), separators=(',', ':'))
if __name__ == '__main__':
    import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); build()

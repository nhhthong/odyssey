"""python3 art/toon.py -> src/toon/art. Gouache and watercolour backdrops for the 1930s cartoon look."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter as blur, map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pix import S, hexc
from arenas import fbm, noise
H = 360; C = lambda x: np.array(hexc(x))/255
BIG = fbm(1000, H, 90, 60, 1, 4); FINE = fbm(1000, H, 7, 7, 2, 5); DRY = fbm(1000, H, 46, 3.2, 3, 4); GRAIN = np.random.default_rng(1).normal(0, 1, BIG.shape)

class Sheet:
    def __init__(s, w, h=H): s.w, s.h = w, h; s.c = np.ones((h*S, w*S, 3)); s.al = np.zeros((h*S, w*S)); s.Y, s.X = np.mgrid[0:h*S, 0:w*S]/S; s.r = np.random.default_rng(w+h)
    def mask(s, f, wob=1.0, box=None):
        """Draw with PIL at 4x, then let the edge wander like a wet brush. Works on a crop for speed."""
        x0, y0, x1, y1 = box or (0, 0, s.w, s.h); x0, y0 = max(0, int(x0)-6), max(0, int(y0)-6); x1, y1 = min(s.w, int(x1)+7), min(s.h, int(y1)+7)
        if x1 <= x0 or y1 <= y0: return None
        K = 4; im = Image.new('L', ((x1-x0)*K, (y1-y0)*K)); d = ImageDraw.Draw(im); f(lambda pts: d.polygon([((x-x0)*K, (y-y0)*K) for x, y in pts], fill=255)); m = np.asarray(im.resize(((x1-x0)*S, (y1-y0)*S), Image.BOX), float)/255
        if wob: a, b = np.mgrid[0:m.shape[0], 0:m.shape[1]]; o = s.r.integers(0, 200, 2); n = FINE[o[0]:o[0]+m.shape[0], o[1]:o[1]+m.shape[1]]; q = BIG[o[1]:o[1]+m.shape[0], o[0]:o[0]+m.shape[1]]; h, w = min(n.shape[0], q.shape[0], m.shape[0]), min(n.shape[1], q.shape[1], m.shape[1]); m = m[:h, :w]; m = map_coordinates(m, [a[:h, :w]+(n[:h, :w]-.5)*9*wob, b[:h, :w]+(q[:h, :w]-.5)*9*wob], order=1, mode='nearest')
        return m, x0*S, y0*S
    def wash(s, m, col, vary=.35, edge=.55, soft=1.7, tone=None, dry=.0, a=1.0):
        """Pigment thickens where the paint pooled and at the rim of the stroke, and thins where the brush ran dry."""
        if m is None: return
        m, x0, y0 = m if isinstance(m, tuple) else (m, 0, 0); h, w = m.shape; o = s.r.integers(0, 60, 2) if h < 600 and w < 1700 else (0, 0); cut = lambda n: np.roll(n, (-o[0]*3, -o[1]*7), (0, 1))[:h, :w]
        d = distance_transform_edt(m > .5)/S; dens = 1+vary*(cut(BIG)-.5)*2+.22*(cut(FINE)-.5)*2+dry*(cut(DRY)-.5)*2+edge*np.exp(-d/soft)+.018*GRAIN[:h, :w]
        if tone is not None: dens = dens+(tone(s.X[y0:y0+h, x0:x0+w], s.Y[y0:y0+h, x0:x0+w]) if callable(tone) else tone)
        c = C(col) if isinstance(col, str) else col; rgb = np.clip(c, .02, .985)**np.clip(dens, .15, 4)[..., None]; q = (m*a)[..., None]; V = (slice(y0, y0+h), slice(x0, x0+w)); al = s.al[V]
        out = m*a+al*(1-m*a); s.c[V] = np.where(out[..., None] > 0, (rgb*q+s.c[V]*al[..., None]*(1-q))/np.maximum(out, 1e-6)[..., None], s.c[V]); s.al[V] = out
    def shade(s, m, col, a):
        """Glaze over what is already there."""
        m = np.broadcast_to(m, s.al.shape)*a; s.c = s.c*(1-m[..., None])+s.c*C(col)*m[..., None]
    def light(s, m, col, a): m = np.broadcast_to(m, s.al.shape)*a; s.c = s.c*(1-m[..., None])+(1-(1-s.c)*(1-C(col)))*m[..., None]
    def save(s, name, q=86):
        a = np.clip(s.c, 0, 1); A = np.clip(s.al, 0, 1); im = Image.fromarray(np.dstack([a*255, A*255]).round().astype(np.uint8), 'RGBA'); im = im if A.min() < 1 else im.convert('RGB'); p = f'src/toon/art/{name}.webp'; im.save(p, quality=q, method=6); print(name, im.size, os.path.getsize(p)//1024, 'KB')

def smooth(pts, n=8, closed=True):
    o = []; N = len(pts)
    for i in range(N if closed else N-1):
        a, b, c, d = (pts[(i+k-1) % N] if closed else pts[min(max(i+k-1, 0), N-1)] for k in range(4))
        for j in range(n): t = j/n; o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in (0, 1)))
    return o
def pebble(x, y, rx, ry, r, n=9, j=.16): q = r.uniform(0, 6); return smooth([(x+rx*(1+r.uniform(-j, j))*math.cos(q+i*6.283/n), y+ry*(1+r.uniform(-j, j))*math.sin(q+i*6.283/n)) for i in range(n)])
def bb(p): xs, ys = zip(*p); return min(xs), min(ys), max(xs), max(ys)
def oval(x, y, rx, ry, n=40): return [(x+rx*math.cos(i*6.283/n), y+ry*math.sin(i*6.283/n)) for i in range(n)]

def far():
    s = Sheet(760); full = np.ones(s.al.shape); t = np.clip(s.Y/232, 0, 1)[..., None]; sky = C('3f6f78')*(1-t)**1.2+C('f0dca4')*(1-(1-t)**1.2); s.wash(full, sky, .28, 0, dry=.10)
    s.light(np.exp(-(np.hypot(s.X-408, s.Y-104)/70)**2), 'f6e6b4', .75)
    for i in range(3): s.shade(np.exp(-((np.hypot(s.X-408, s.Y-104)-62-i*24)/5)**2), '8fb0a4', .20)   # painted rings round the moon
    r = np.random.default_rng(4)
    for x, y, k in ((236, 92, 1.0), (560, 74, 1.15), (330, 168, .8), (520, 176, .9)):   # clouds curl like wood shavings
        puffs = [(x+(i-2.5)*17*k, y-abs(math.sin(i*1.3+x))*9*k, (12+7*math.sin(i*2.1+x))*k) for i in range(6)]
        def f(p, puffs=puffs): [p(oval(a, b, c, c*.8)) for a, b, c in puffs]; p([(x-52*k, y), (x+52*k, y), (x+58*k, y+9*k), (x-58*k, y+9*k)])
        s.wash(s.mask(f, .5, (x-80*k, y-40*k, x+80*k, y+20*k)), 'e8d6aa', .25, .5, 2.2, lambda X, Y, y=y: np.clip((Y-y+6)/22, -.2, 1)*1.1)
        for a, b, c in puffs[1:5:2]: q = [(a+c*.62*(1-j/22)*math.cos(j*.42), b+c*.5*(1-j/22)*math.sin(j*.42)) for j in range(18)]; s.wash(s.mask(lambda p, q=q: [p([u, v, (v[0]+.9, v[1]+.9), (u[0]+.9, u[1]+.9)]) for u, v in zip(q, q[1:])], .2, bb(q)), 'a89a78', .1, .1, a=.8)
    s.wash(s.mask(lambda p: p(smooth([(-20, 250), (80, 214), (170, 222), (250, 232), (330, 236), (440, 232), (540, 218), (640, 206), (790, 224), (790, 260), (-20, 260)], 10)), .8), '6f8f86', .3, .5, dry=.3)
    s.wash(s.mask(lambda p: p([(0, 233), (760, 233), (760, 360), (0, 360)]), .3), '3c7078', .3, .3, dry=.4, tone=lambda X, Y: (Y-233)/90)
    for i in range(15): y = 238+i*4.4; w = 34-abs(i-5)*2.2; x = 408+r.uniform(-1, 1)*(5+i*.9); q = [(x-w, y), (x-w*.3, y-1.1), (x+w*.5, y-.5), (x+w, y+.3), (x+w*.2, y+1.2), (x-w*.6, y+1)]; s.wash(s.mask(lambda p, q=q: p(smooth(q, 5)), .3, bb(q)), 'f4e4b0', .2, .2, a=.9)
    for i in range(64): x, y = r.uniform(120, 660), r.uniform(240, 304); w = 5+(y-236)*.22; q = [(x+j*w/4-w, y-1.5*abs(math.sin(j*.785))) for j in range(9)]+[(x+j*w/4-w, y+1.1-1.2*abs(math.sin(j*.785))) for j in range(8, -1, -1)]; s.wash(s.mask(lambda p, q=q: p(q), .1, bb(q)), 'b8cdb4', .1, .1, a=.55)
    # Odysseus's ship at anchor
    hull = smooth([(286, 226), (292, 236), (306, 240), (330, 240), (344, 235), (350, 222), (344, 228), (326, 231), (302, 231)], 6); s.wash(s.mask(lambda p: (p(hull), p([(317, 192), (319, 192), (319, 232), (317, 232)])), .2, (280, 185, 355, 245)), '3a2c2c', .2, .3); s.wash(s.mask(lambda p: p(smooth([(303, 197), (318, 194), (334, 197), (337, 212), (331, 222), (318, 219), (305, 222), (300, 210)], 6)), .2, (295, 190, 342, 226)), 'c85a3c', .2, .6); s.wash(s.mask(lambda p: [p(oval(325-3*k, 229, .9, 1.5)) for k in range(1)], 0, (320, 225, 330, 233)), 'f0dca4', .1, .1); s.save('far', 84)

def mouth(s, cx=385, cy=196, R0=146):
    ang = np.arctan2((s.Y-cy)*1.1, s.X-cx); f = fbm(720, 1, 60, 1, 9, 4)[0]; f = f-(f[-1]-f[0])*np.linspace(-.5, .5, len(f)); R = R0+26*(f[np.clip(((ang+math.pi)/6.2832*719).astype(int), 0, 719)*S]-.5)*2+5*np.abs(np.sin(ang*11)); return np.maximum(np.hypot((s.X-cx)*.82, (s.Y-cy)*1.12)-R, s.Y-296)
def mid():
    s = Sheet(800); q = blur(mouth(s), 2); s.wash(np.clip(q*S+.5, 0, 1), '34464a', .35, .2, tone=.4); r = np.random.default_rng(7); lumps = []
    for _ in range(900):
        x, y = r.uniform(-20, 820), r.uniform(-20, 330); d = q[int(np.clip(y, 0, 359)*S), int(np.clip(x, 0, 799)*S)]
        if d > 4: lumps.append((d, x, y))
    lumps.sort(reverse=True); kept = []
    for d, x, y in lumps:
        rad = 13+min(d, 120)*.24
        if all((x-a)**2+(y-b)**2 > (.62*(rad+c))**2 for a, b, c in kept): kept.append((x, y, rad)); k = math.exp(-d/52); c = C('2c3b42')*(1-k)+C('8fa99a')*k; p = pebble(x, y, rad*1.12, rad*.92, r); s.wash(s.mask(lambda f: f(p), .7, bb(p)), c, .35, .75, 2.4, lambda X, Y, x=x, y=y, rad=rad, k=k: ((X-x)*.35*np.sign(x-385)+(Y-y))/rad*.55+.25, dry=.35)
    cut = np.clip(q*S+.5, 0, 1); s.al = s.al*cut
    for i in range(30):   # stalactites, fat and round-tipped
        x = 8+i*27.4+r.uniform(-7, 7); c = abs(x-395)/400; ln = r.uniform(16, 34)+r.uniform(40, 96)*c**1.2; w = r.uniform(8, 15); p = smooth([(x-w, -8), (x-w*.7, ln*.4), (x-w*.32, ln*.85), (x+r.uniform(-2, 2), ln+3), (x+w*.32, ln*.85), (x+w*.7, ln*.4), (x+w, -8)], 8); s.wash(s.mask(lambda f: f(p), .5, bb(p)), '5a726e' if i % 2 else '465c5c', .3, .8, 2, lambda X, Y, x=x, w=w: np.sign(x-395)*(X-x)/w*.45+(1-Y/90)*.7, dry=.3)
    s.shade(np.clip((np.abs(s.X-395)-190)/230, 0, 1)*.9, '6a7c8c', .75); s.shade(np.clip((s.Y-262)/50, 0, 1), '8a8c84', .5); s.save('mid', 84)

def near():
    s = Sheet(860); r = np.random.default_rng(5); W = ('8a5c3c', 'a06c44', '74503a')
    def plank(pts, i=0): s.wash(s.mask(lambda f: f(pts), .45, bb(pts)), W[i % 3], .3, .9, 1.4, dry=.75)
    for i, x in enumerate(range(150, 420, 27)):   # the sheep pen
        if 7 <= i <= 7: continue
        h = 46+r.uniform(-5, 5); t = r.uniform(-3, 3); plank([(x-4.5, 303), (x-4+t, 303-h), (x+t, 303-h-6), (x+4.5+t, 303-h+1), (x+4.5, 303)], i)
    for y in (272, 288): plank([(140, y+2), (240, y-1), (328, y+1), (328, y+7), (240, y+5), (140, y+8)], 1); plank([(340, y-2), (408, y+2), (407, y+8), (340, y+4)], 2)
    def rocks(x0, x1, y, n, big):
        for i in range(n): x = x0+(x1-x0)*(i+.5)/n+r.uniform(-6, 6); rad = r.uniform(.6, 1)*big; p = pebble(x, y-rad*.35, rad*1.2, rad*.85, r); s.wash(s.mask(lambda f: f(p), .6, bb(p)), '56696a' if i % 2 else '6b7d78', .3, .85, 2, lambda X, Y, y=y, rad=rad: (Y-y+rad*.7)/rad*.6, dry=.4)
    rocks(-10, 70, 300, 4, 42); rocks(-6, 92, 306, 7, 17); rocks(790, 880, 298, 4, 50); rocks(746, 870, 306, 8, 17)
    def jar(x, y, k, pat):   # amphora, black figures on clay
        prof = [(.10, -1), (.24, -.98), (.17, -.90), (.15, -.76), (.36, -.66), (.47, -.48), (.42, -.28), (.24, -.10), (.13, -.04), (.22, 0)]; L = [(x-a*k, y+b*k) for a, b in prof]; R = [(x+a*k, y+b*k) for a, b in reversed(prof)]; body = smooth(L, 5, False)+smooth(R, 5, False)
        for d in (-1, 1): q = smooth([(x+d*.18*k, y-.92*k), (x+d*.42*k, y-.90*k), (x+d*.44*k, y-.70*k), (x+d*.34*k, y-.62*k), (x+d*.31*k, y-.68*k), (x+d*.35*k, y-.72*k), (x+d*.33*k, y-.83*k), (x+d*.18*k, y-.85*k)], 5); s.wash(s.mask(lambda f: f(q), .2, bb(q)), '3a2a2a', .2, .4)
        s.wash(s.mask(lambda f: f(body), .3, bb(body)), 'cc7844', .25, .8, 2, lambda X, Y: np.clip((X-x)/(k*.45), -1, 1)*.55); a, x0, y0 = s.mask(lambda f: f(body), .3, bb(body)); hh, ww = a.shape; X, Y = s.X[y0:y0+hh, x0:x0+ww], s.Y[y0:y0+hh, x0:x0+ww]; v = (Y-y)/k; u = (X-x)/k
        band = (np.abs(v+.72) < .035) | (np.abs(v+.24) < .03) | (v > -.06) | (v < -.95) | ((np.abs(v+.18) < .022) & (np.sin(u*60) > 0)); s.wash((a*blur(band.astype(float), .6), x0, y0), '2c2022', .2, .2)
        if pat == 'ram': fig = lambda f: (f(oval(x, y-.46*k, .17*k, .095*k)), f(oval(x-.2*k, y-.53*k, .07*k, .06*k)), [f([(x+a*k, y-.45*k), (x+(a+.03)*k, y-.45*k), (x+(a+.03)*k, y-.30*k), (x+a*k, y-.30*k)]) for a in (-.13, -.06, .05, .12)])
        else: fig = lambda f: (f(oval(x, y-.47*k, .13*k, .13*k)),)
        s.wash(s.mask(fig, .15, (x-.4*k, y-.7*k, x+.4*k, y-.2*k)), '2c2022', .2, .2)
        if pat == 'eye': s.wash(s.mask(lambda f: f(oval(x, y-.47*k, .08*k, .08*k)), .1, (x-.3*k, y-.7*k, x+.3*k, y-.2*k)), 'e8c890', .1, .1); s.wash(s.mask(lambda f: f(oval(x, y-.47*k, .035*k, .035*k)), 0, (x-.3*k, y-.7*k, x+.3*k, y-.2*k)), '2c2022', .1, .1)
    jar(112, 304, 74, 'ram'); jar(610, 305, 88, 'eye'); jar(662, 306, 56, 'ram')
    def cheese(x, y, w):   # he keeps cheeses, says Homer
        p = [(x-w, y), (x-w, y-w*.42)]+[(x+w*math.cos(a), y-w*.42+w*.2*math.sin(a)) for a in np.linspace(math.pi, 0, 14)]+[(x+w, y), (x, y+w*.14)]; s.wash(s.mask(lambda f: f(p), .3, bb(p)), 'd8b060', .25, .8, 1.6, lambda X, Y: np.clip((X-x)/w, -1, 1)*.4+.2); o = oval(x, y-w*.42, w, w*.2); s.wash(s.mask(lambda f: f(o), .3, bb(o)), 'f0d48c', .2, .6); [s.wash(s.mask(lambda f, a=a, b=b, c=c: f(oval(x+a*w, y+b*w, c*w, c*w*.7)), .1, (x-w, y-w, x+w, y)), 'a87838', .1, .3) for a, b, c in ((-.5, -.2, .11), (.1, -.1, .08), (.55, -.24, .12), (-.1, -.44, .09))]
    cheese(708, 304, 25); cheese(712, 293, 21); cheese(560, 305, 18)
    s.shade(np.clip((s.Y-255)/60, 0, 1), '9a948c', .35); s.save('near', 86)

def ground():
    s = Sheet(900, 60); full = np.ones(s.al.shape); s.wash(full, 'c06c3e', .3, 0, dry=.25); r = np.random.default_rng(8); u = 3.05   # clay frieze under a stone lip
    M = ['########', '#......#', '#.####.#', '#.#..#.#', '#.#.##.#', '#.#....#', '#.######']
    def key(f):
        for i in range(38):
            for y, row in enumerate(M):
                for x, c in enumerate(row):
                    if c == '#': f([(i*24.4+x*u, 20+y*u), (i*24.4+x*u+u+.1, 20+y*u), (i*24.4+x*u+u+.1, 20+y*u+u+.1), (i*24.4+x*u, 20+y*u+u+.1)])
    def rows(f): f([(0, 13.5), (900, 13.5), (900, 16), (0, 16)]); f([(0, 45.5), (900, 45.5), (900, 48), (0, 48)]); [f([(x, 60), (x+6, 50), (x+12, 60)]) for x in range(0, 900, 12)]
    s.wash(s.mask(key, .22), '2a1e22', .3, .1, dry=.5); s.wash(s.mask(rows, .25), '2a1e22', .3, .1, dry=.4)
    x = -10
    while x < 900: w = r.uniform(34, 66); p = smooth([(x+1, 1), (x+w*.5, 0), (x+w-1, 1), (x+w, 6), (x+w-2, 11.5+r.uniform(-1, 1)), (x+w*.5, 12.5+r.uniform(-1, 1)), (x+2, 11.5)], 6); s.wash(s.mask(lambda f: f(p), .4, bb(p)), 'b9b398' if r.random() > .4 else 'a5a590', .3, 1.0, 1.3, lambda X, Y: (Y-3)/9*.8, dry=.5); x += w
    s.light(s.Y < 1.6, 'f0e6c0', .6); s.shade(np.clip((s.Y-12)/6, 0, 1)*np.clip(1-(s.Y-12)/14, 0, 1), '6a5050', .6); s.shade(np.clip((s.Y-24)/40, 0, 1), '8a6a64', .6); s.save('ground', 88)

def front():
    s = Sheet(1000); r = np.random.default_rng(12)
    for x0, n, k in ((40, 5, 1.0), (430, 3, .55), (960, 5, 1.1)):
        for i in range(n): x = x0+(i-n/2)*26*k; rad = r.uniform(22, 36)*k; p = pebble(x, 366, rad*1.2, rad*.9, r); s.wash(s.mask(lambda f: f(p), .6, bb(p)), '26262e', .3, .5, 2, dry=.3)
    s.c = blur(s.c, (2.2, 2.2, 0)); s.al = blur(s.al, 2.2); s.save('front', 70)

if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor() as e: [f.result() for f in [e.submit(f) for f in (far, mid, near, ground, front)]]

"""python3 art/vase.py -> src/toon/art/clay_*.webp. Black-figure vase backdrops: scenery in thin brown slip, so the black fighters stand out."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); K = 6; BLACK = (27, 19, 17); CLAY = (217, 126, 66); SLIP = (166, 84, 42); PALE = (238, 196, 134); RED = (142, 46, 30)
r = np.random.default_rng(3)
def noise(w, h, s, seed): n = blur(np.random.default_rng(seed).normal(0, 1, (h, w)), s); return n/np.abs(n).max()
class Sheet:
    def __init__(s, w, h=360): s.w, s.h = w, h; s.im = Image.new('RGBA', (w*K, h*K)); s.d = ImageDraw.Draw(s.im)
    def poly(s, p, c): s.d.polygon([(x*K, y*K) for x, y in p], fill=c+(255,))
    def disc(s, x, y, q, c, ry=None): ry = ry or q; s.d.ellipse([(x-q)*K, (y-ry)*K, (x+q)*K, (y+ry)*K], fill=c+(255,))
    def line(s, p, w, c): s.d.line([(x*K, y*K) for x, y in p], fill=c+(255,), width=int(w*K), joint='curve'); [s.disc(x, y, w/2, c) for x, y in (p[0], p[-1])]
    def rect(s, a, b, c, d, col): s.d.rectangle([a*K, b*K, c*K, d*K], fill=col+(255,))
    def save(s, name, wear=True, q=84):
        a = np.asarray(s.im.resize((s.w*2, s.h*2), Image.LANCZOS), float); h, w = a.shape[:2]; rgb = a[..., :3]*(1+.05*noise(w, h, 14, 5)+.05*noise(w, h, 1.2, 6))[..., None]; al = a[..., 3]*(1-.55*np.clip(noise(w, h, 3, 8)-.5, 0, 1)*2) if wear else a[..., 3]
        im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(al, 0, 255)]).astype(np.uint8), 'RGBA'); im = im if al.min() < 250 else im.convert('RGB'); im.save(f'src/toon/art/clay_{name}.webp', quality=q, method=6); print(name, os.path.getsize(f'src/toon/art/clay_{name}.webp')//1024, 'KB')
def curl(x, y, q, d=1, turns=1.6, a0=math.pi): return [(x+d*q*(1-t/26)*math.cos(a0+t/26*turns*6.283), y+q*(1-t/26)*math.sin(a0+t/26*turns*6.283)) for t in range(24)]
def meander(s, y, u, c, w): # one continuous key
    p = []; n = 0
    while n*8*u < w+20: p += [((n*8+a)*u, y+b*u) for a, b in ((0, 6), (0, 0), (6, 0), (6, 4), (3, 4), (3, 2.2), (4.2, 2.2)) ]; q = p[-7:]; s.line(q, u*.85, c); s.line([q[0], (q[0][0]+8*u, q[0][1])], u*.85, c); n += 1

def far():
    s = Sheet(760); s.rect(0, 0, 760, 360, CLAY)
    s.disc(408, 128, 46, SLIP); s.disc(408, 128, 43, CLAY); s.disc(408, 128, 39, tuple(int(a*.55+b*.45) for a, b in zip(RED, CLAY))); [s.poly([(408+math.cos(i*.3927+e)*q, 128+math.sin(i*.3927+e)*q) for e, q in ((-.07, 49), (0, 62), (.07, 49))], SLIP) for i in range(16)]
    s.rect(0, 0, 760, 46, BLACK); s.rect(0, 47.5, 760, 48.7, BLACK); [s.poly([(x, 50.5), (x+5.4, 50.5), (x+5.4, 57), (x+2.7, 61.5), (x, 57)], BLACK if i % 2 else RED) for i, x in enumerate(np.arange(0, 760, 7))]; s.rect(0, 62.6, 760, 63.6, BLACK)
    a = np.asarray(s.im.resize((1520, 720), Image.LANCZOS), float)[..., :3]; Y, X = np.mgrid[0:720, 0:1520]; a *= (1+.10*noise(1520, 720, 60, 1)+.05*noise(1520, 720, 6, 2)+.03*noise(1520, 720, 1, 3))[..., None]; g = np.exp(-(((X-800)/620)**2+((Y-330)/330)**2)); m = (Y > 98)[..., None]; a = np.where(m, a*(.80+.26*g[..., None]), a)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('src/toon/art/clay_far.webp', quality=82, method=6)
def mid():
    s = Sheet(800); C = SLIP
    for sd in (0, 1): # the cave: two rock masses with drawn strata
        X = (lambda x: x) if not sd else (lambda x: 800-x); e = [(0, 64), (190, 64), (150, 82), (168, 104), (118, 122), (132, 150), (84, 172), (100, 204), (62, 226), (74, 256), (40, 276), (46, 302), (0, 302)]; e = [(X(x+(14 if sd else 0)*(i % 2)), y) for i, (x, y) in enumerate(e)]; s.poly(e, C)
        for k in (12, 24): s.line([(X(max(0, (x if not sd else 800-x)-k)), y+k*.25) for x, y in e[2:-1]], 1.2, CLAY)
    s.line([(110, 300), (690, 300)], 1.6, C)
    for i in range(20): x = 118+i*29; s.line(curl(x, 288, 8.5)+[], 2.2, C); s.line([(x-8.5, 288), (x-14, 297), (x-22, 299)], 2.2, C)
    x, y = 352, 262  # his ship, with an eye on the prow
    s.poly([(x-62, y-20), (x-52, y-6), (x-30, y+2), (x+34, y+2), (x+58, y-8), (x+70, y-30), (x+62, y-34), (x+56, y-20), (x+36, y-10), (x-36, y-10), (x-54, y-16)], C); s.line(curl(x+61, y-34, 6, -1, 1.2), 2.4, C); s.disc(x-42, y-7, 3.4, PALE); s.disc(x-42, y-7, 1.6, C); s.line([(x, y-8), (x, y-84)], 2.6, C); s.poly([(x-40, y-80), (x+40, y-80), (x+46, y-52), (x+34, y-28), (x, y-22), (x-34, y-28), (x-46, y-52)], C); [s.line([(x+a, y-78), (x+a*1.1, y-50), (x+a*.9, y-27)], 1, CLAY) for a in (-26, -13, 0, 13, 26)]; s.line([(x-44, y-55), (x, y-50), (x+44, y-55)], 1, CLAY)
    for i in range(9): s.line([(x-26+i*7, y-4), (x-34+i*7, y+15)], 1.3, C); s.disc(x-24+i*7, y-13, 2.6, C)
    for x, y, d in ((236, 226, 1), (500, 236, -1), (560, 206, -1)): # dolphins
        f = lambda a, b: (x+d*a, y+b); s.poly([f(-26, 8), f(-14, -5), f(0, -10), f(14, -7), f(24, 1), (f(32, 4)), f(24, 5), f(12, 4), f(0, 0), f(-14, 5), f(-22, 14)], C); s.poly([f(-26, 8), f(-37, 5), f(-31, 11), f(-33, 19), f(-21, 13)], C); s.poly([f(-3, -9), f(-8, -17), f(5, -9)], C); s.disc(*f(17, -2), 1.2, PALE); s.line([f(-14, 0), f(0, -5), f(13, -1)], .9, CLAY)
    F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13*K)
    for t, x, y in (('ΟΥΤΙΣ', 210, 150), ('ΠΟΛΥΦΗΜΟΣ', 520, 146)): [s.d.text(((x+i*12)*K, (y+3*math.sin(i*.8))*K), c, font=F, anchor='ms', fill=C+(255,)) for i, c in enumerate(t)]
    s.save('mid')
def near():
    s = Sheet(860); C = (150, 72, 36)
    def leaf(x, y, a, k=1): s.poly([(x+k*(u*math.cos(a)-v*math.sin(a)), y+k*(u*math.sin(a)+v*math.cos(a))) for u, v in ((0, 0), (4, -3.4), (9, -3), (15, 0), (9, 3), (4, 3.4))], C)
    def tree(x, h, d): # olive
        p = [(x+math.sin(i*.8)*5, 301-i*h/9) for i in range(10)]; s.line(p, 7, C); s.line(p[:5], 10, C); s.line([(a+1, b) for a, b in p], 1, CLAY)
        for i in range(3, 10):
            for e in (-1, 1): bx, by = p[i]; q = [(bx+e*t*9, by-math.sin(t*.5)*15+t*t*.9) for t in range(8)]; s.line(q, 2, C); [leaf(a, b, (math.pi if e < 0 else 0)+g, .8) for a, b in q[2:] for g in (-.8, .8)]
    tree(96, 168, 1); tree(790, 176, -1)
    def ram(x, y, d, k=1): f = lambda a, b: (x+d*a*k, y+b*k); s.disc(x, y-22*k, 21*k, C, 13*k); [s.line([f(a, -14), f(a+b, 0)], 4*k, C) for a, b in ((-14, 1), (-8, -2), (9, 2), (15, -1))]; s.poly([f(14, -30), f(24, -40), (f(33, -35)), f(38, -27), f(32, -26), f(22, -18)], C); s.line(curl(*f(25, -34), 6*k, d, 1.3), 2.2*k, PALE); [s.line(curl(x+a*k, y+b*k, 3.4*k, 1, 1), .9, CLAY) for a, b in ((-12, -24), (-3, -28), (6, -24), (-4, -18), (-14, -17), (11, -17))]
    ram(190, 301, 1); ram(252, 301, 1, .86); ram(330, 301, -1, .92)
    def jar(x, k): L = [(-.10, -1), (-.24, -.98), (-.17, -.9), (-.15, -.76), (-.38, -.64), (-.46, -.46), (-.38, -.26), (-.2, -.08), (-.13, -.04), (-.22, 0)]; s.poly([(x+a*k, 301+b*k) for a, b in L]+[(x-a*k, 301+b*k) for a, b in L[::-1]], C); [s.line([(x+e*.17*k, 301-.9*k), (x+e*.4*k, 301-.88*k), (x+e*.36*k, 301-.62*k)], 3, C) for e in (-1, 1)]; [s.rect(x-w*k, 301-b*k, x+w*k, 301-b*k+1.4, CLAY) for w, b in ((.38, .6), (.38, .3))]; [s.line(curl(x+e*.17*k, 301-.45*k, .1*k, e, 1.4), 1.6, CLAY) for e in (-1, 1)]
    jar(640, 84); jar(700, 60); s.save('near')
def ground():
    s = Sheet(900, 60); s.rect(0, 0, 900, 60, BLACK); s.rect(0, 0, 900, 3.4, (92, 36, 26)); s.rect(0, 8, 900, 9.4, CLAY); s.rect(0, 12, 900, 38, CLAY); meander(s, 16.6, 2.9, BLACK, 900); s.rect(0, 41, 900, 42.4, CLAY); [s.poly([(x, 60), (x+4.5, 45), (x+9, 60)], CLAY) for x in np.arange(0, 900, 9)]; s.save('ground', False)
def crack():
    W, H = 1280, 720; Y, X = np.mgrid[0:H, 0:W]; w = noise(W, H, 22, 11)*9; pts = r.uniform((-40, -40), (W+40, H+40), (330, 2)); d, _ = cKDTree(pts).query(np.stack([X+w, Y+w[::-1]], -1), k=2); e = d[..., 1]-d[..., 0]; keep = np.clip(noise(W, H, 60, 12)*2.2+.55, 0, 1); a = np.clip(1.5-e, 0, 1)*keep
    lt = np.roll(a, (1, 1), (0, 1)); c = np.where((a >= lt*.7)[..., None], (30, 14, 8), (255, 214, 160)); Image.fromarray(np.dstack([c, np.maximum(a*105, lt*45)]).astype(np.uint8), 'RGBA').save('src/toon/art/clay_front.webp', quality=70, method=6); print('crack', os.path.getsize('src/toon/art/clay_front.webp')//1024, 'KB')
if __name__ == '__main__': [f() for f in (far, mid, near, ground, crack)]

"""Pixel-art toolkit: hard-edged masks lit as rounded solids, quantised to hue-shifted ramps, with material textures.

Shapes are authored in world units; S is how many pixels each unit gets. Lighting, grain and engraving work at pixel level.
"""
import math, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

S = 2
INK = (14, 10, 16)
def hexc(s): return tuple(int(s[i:i+2], 16) for i in (0, 2, 4))
def ramp(s): return [hexc(x) for x in s.split()]   # dark -> light

GOLD = ramp('4a1f1c 7a3a1c ad6422 dc9a34 fbd064 fff4b8')
RED = ramp('3a0c1c 6a1322 9c1f24 cf3a26 f0683a ffb070')
BONE = ramp('4a3a40 7f6e6c b3a296 d8ccba f2ead8 ffffff')
STEEL = ramp('1e2236 3a4260 60708e 93a8c0 cadce6 ffffff')
WOOD = ramp('24121a 40211c 643824 8c5530 b57c44 dcae6c')
LEATHER = ramp('201018 3c1c1c 5e2f22 82482c a86a3c cc9458')
LIGHT = np.array([-.52, -.62, .59])

def grow(m):
    p = np.pad(m, 1); return p[1:-1,1:-1]|p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]

def expand(r, n=11):
    """Extra in-between steps for a ramp, so big forms turn smoothly."""
    c = np.array(r, float); t = np.linspace(0, len(c)-1, n); return np.stack([np.interp(t, range(len(c)), c[:, i]) for i in range(3)], 1).round().astype(np.uint8)
def grain(shape, sig, seed):
    n = blur(np.random.default_rng(seed).random(shape), sig, mode='wrap'); return (n-n.mean())/n.std()
def shift(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape; o[max(0, dy):h+min(0, dy), max(0, dx):w+min(0, dx)] = m[max(0, -dy):h-max(0, dy), max(0, -dx):w-max(0, dx)]; return o

class Part:
    def __init__(s, w, h, pivot, q=1):
        s.w, s.h, s.pivot, s.S, s.edge = int(w), int(h), pivot, S*q, None   # q rescales a part without redrawing it
        s.a = np.zeros((int(s.h*s.S), int(s.w*s.S), 4), np.uint8); s.Y, s.X = np.mgrid[0:s.a.shape[0], 0:s.a.shape[1]]/s.S
    # ---- masks
    def _m(s, f):
        im = Image.new('1', s.a.shape[1::-1]); f(ImageDraw.Draw(im)); return np.array(im)
    def poly(s, *p):
        """Straight-sided shape with its corners eased, so it does not look like cut paper."""
        k = 4; im = Image.new('L', (s.a.shape[1]*k, s.a.shape[0]*k)); ImageDraw.Draw(im).polygon([((x+.5)*s.S*k, (y+.5)*s.S*k) for x, y in p], fill=255, outline=255, width=round(s.S*k))
        a = blur(np.array(im, float), 1.15*s.S*k*.62); return a[k//2::k, k//2::k] > 118
    def sharp(s, *p): return s._m(lambda d: d.polygon([(x*s.S, y*s.S) for x, y in p], fill=1, outline=1))
    def ell(s, cx, cy, rx, ry): return ((s.X-cx)/(rx+.3))**2 + ((s.Y-cy)/(ry+.3))**2 <= 1
    def rect(s, x, y, w, h): return (s.X >= x) & (s.X < x+w) & (s.Y >= y) & (s.Y < y+h)
    def line(s, *p, w=1): return s._m(lambda d: d.line([(x*s.S, y*s.S) for x, y in p], fill=1, width=max(1, round(w*s.S)), joint='curve'))
    def hair(s, *p): return s._m(lambda d: d.line([(x*s.S, y*s.S) for x, y in p], fill=1, width=1))
    def ring(s, cx, cy, r0, r1): return s.ell(cx, cy, r1, r1) & ~s.ell(cx, cy, r0, r0)
    def limb(s, *pts):
        m = np.zeros(s.X.shape, bool)
        for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
            n = int(max(abs(x1-x0), abs(y1-y0), 1))*2
            for i in range(n+1):
                t = i/n; r = r0+(r1-r0)*t; m |= (s.X-(x0+(x1-x0)*t))**2 + (s.Y-(y0+(y1-y0)*t))**2 <= r*r+.5
        return m
    # ---- paint
    def flat(s, m, c, over=False):
        if over: m = m & (s.a[..., 3] > 0)
        s.a[m] = (*c, 255)
    def shade(s, m, r, R=6, tex=None, bias=0.0, ink=True, k=1.0):
        """Light mask m as a bevelled solid of radius R. ink=False blends the shape into what is under it."""
        if not m.any(): return
        on = s.a[..., 3] > 0; seed = zlib.crc32(np.packbits(m).tobytes())
        if ink:   # contact shadow on whatever lies behind, then a dark seam
            for q, f in ((3, .80), (2, .78), (1, .80)): e = shift(m, q, q+1) & ~m & on; s.a[e, :3] = (s.a[e, :3]*f).astype(np.uint8)
            s.a[grow(m) & ~m & on] = (*(int(c*.42) for c in r[0]), 255)
        d = np.minimum(edt(np.pad(m, 1))[1:-1, 1:-1]/s.S, R)/R; h = blur(np.sqrt(np.maximum(0, 1-(1-d)**2))*R, .8*s.S)*s.S; X, Y = s.X, s.Y; sh = m.shape
        # Fine relief goes into the height field so grain catches the light instead of being painted on.
        if tex == 'fur': h = h + .5*grain(sh, (3.2, .75), seed) + .35*grain(sh, (7, 1.6), seed+1)
        elif tex == 'skin': h = h + .05*grain(sh, 1.0, seed) + .16*grain(sh, 4.5, seed+1)
        elif tex == 'bark': h = h + .55*grain(sh, (7, .9), seed) + .3*grain(sh, 1.2, seed+1)
        elif tex == 'metal': h = h + .03*grain(sh, 1.1, seed) + .14*grain(sh, 6, seed+1)
        elif tex == 'cloth': h = h + 1.5*np.sin((X + 3*np.sin(Y/11) + 2*grain(sh, 14, seed))/3.1) + .10*(((X*s.S).astype(int) + (Y*s.S).astype(int)) % 2)
        elif tex == 'scale':
            row = Y//3; q = (X + (row % 2)*2) % 4; h = h + 1.1*np.sqrt(np.maximum(0, 1-((q-2)/2.1)**2)) - .5*(Y % 3)
        elif tex == 'water': h = h*.8 + 1.7*np.sin((Y*1.3 + 4*np.sin(X/7) + X*.35)/3.4) + .8*np.sin((Y*2.9 + 3*np.sin(X/4.3) + X*.8)/2.6)
        else: h = h + .05*grain(sh, 1.6, seed)
        gy, gx = np.gradient(h); n = np.stack([-gx, -gy, np.ones_like(gx)*.9], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        L = (n @ LIGHT)*k + bias
        if tex in ('metal', 'water'): hv = LIGHT + np.array([0, 0, 1]); hv /= np.linalg.norm(hv); L = L*.93 + .34*np.clip(n @ hv, 0, 1)**22 - .10*np.exp(-((L-.52)/.06)**2)   # broad sheen, dark reflection band
        if tex == 'metal': bl = np.array([.62, .55, .56]); L = L + .16*np.clip(n @ bl, 0, 1)**6
        if tex == 'cloth': L = L*.86+.06
        idx = np.clip(np.interp(L, [0, .12, .34, .58, .79, .945, 1.12], [0, .5, 1.5, 2.5, 3.5, 4.5, 5.4])*2 + .22*(((X*s.S).astype(int)+(Y*s.S).astype(int)) % 2)-.11, 0, 10).round().astype(int)
        s.a[m] = np.concatenate([expand(r)[idx], np.full((*sh, 1), 255, np.uint8)], -1)[m]
    def trim(s, m, r, bias=.05): s.shade(m, r, 2, 'metal', bias)
    def engrave(s, r, *p):
        """A cut line: dark groove with a lit lower lip, one pixel each."""
        g = s.hair(*p); s.flat(shift(g, 1, 1) | shift(g, 0, 1), r[4], True); s.flat(g, r[0], True)
    def rivet(s, x, y, r=GOLD):
        s.flat(s.ell(x+.4, y+.4, 1.5, 1.5), r[0], True); s.flat(s.ell(x, y, 1.2, 1.2), r[2], True); s.flat(s.ell(x-.2, y-.3, .8, .8), r[4], True); s.flat(s.rect(x-.5, y-.5, .5, .5), r[5], True)
    def band(s, pat, x0, x1, y, c, lo=None, u=.5):
        """Repeat a pattern (rows split by |) along a path y(x), one pattern cell per u units. lo is the shadow under it."""
        rows = pat.split('|'); n = len(rows[0]); f = y if callable(y) else (lambda x: y); m = np.zeros(s.X.shape, bool); X = np.arange(s.a.shape[1])/s.S
        for i, x in enumerate(X):
            if x0 <= x < x1:
                q = int((x-x0)/u) % n; b = f(x)
                for j, w in enumerate(rows):
                    if w[q] == '#': a = int(round((b+j*u)*s.S)); m[max(0, a):max(0, a+round(u*s.S)), i] = True
        if lo is not None: s.flat(shift(m, 1, 1), lo, True)
        s.flat(m, c, True); return m
    def scratch(s, m, r, n, seed=0, ln=6):
        """Wear on armour: short bright cuts with a dark twin."""
        rng = np.random.default_rng(seed); ys, xs = np.nonzero(m)
        for _ in range(n):
            i = rng.integers(len(ys)); x, y = xs[i]/s.S, ys[i]/s.S; a = rng.uniform(-.9, .9); q = rng.uniform(.3, 1)*ln; g = s.hair((x, y), (x+q*math.cos(a), y+q*math.sin(a))) & m; s.flat(shift(g, 0, 1) & m, r[1], True); s.flat(g, r[5], True)
    def glow(s, m, core, halo):
        """Emissive line: bright core with one pixel of bleed onto the surface."""
        on = s.a[..., 3] > 0; e = grow(m) & on & ~m; s.a[e, :3] = (s.a[e, :3]*.35 + np.array(halo)*.65).astype(np.uint8); s.flat(m & on, core)
    def rim(s, c, amt=.55):
        """Cool bounce light along lower-right silhouette edges, fading inward."""
        on = s.a[..., 3] > 0
        for q, f in ((3, .25), (2, .45), (1, .8)): e = on & ~shift(on, -q, -(q//2)); s.a[e, :3] = (s.a[e, :3]*(1-amt*f) + np.array(c)*amt*f).astype(np.uint8)
    def outline(s, rim=None):
        if rim: s.rim(rim)
        on = s.a[..., 3] > 0; s.a[grow(on) & ~on] = (*INK, 255); return s
    def edged(s, c=None): s.edge = c; return s
    def copy(s): p = Part(s.w, s.h, s.pivot, s.S/S); p.a = s.a.copy(); return p
    def dim(s, k=.62, c=(40, 34, 70)):
        """Far-side limb: darker and cooler, outline kept."""
        p = s.copy(); m = p.a[..., 3] > 0; p.a[m, :3] = (p.a[m, :3]*k + np.array(c)*(1-k)*.55).astype(np.uint8); return p
    def img(s): return Image.fromarray(s.a, 'RGBA')

def sway(p, n=6, amp=5, wave=26, power=1.3, pad=6):
    """n looping frames of hanging cloth: rows below the pivot slide further the lower they are."""
    out = []
    for f in range(n):
        q = Part(p.w+2*pad, p.h, (p.pivot[0]+pad, p.pivot[1]), p.S/S); a = np.zeros_like(q.a); o = int(pad*p.S); a[:, o:o+p.a.shape[1]] = p.a
        for y in range(len(p.a)):
            t = max(0, (y/p.S-p.pivot[1])/max(1, p.h-p.pivot[1]))**power; q.a[y] = np.roll(a[y], int(round(p.S*amp*t*math.sin(2*math.pi*f/n - y/p.S/wave*2))), axis=0)
        out.append(q)
    return out

def pack(parts, width=2048):
    items = sorted(parts.items(), key=lambda kv: -len(kv[1].a)); x = y = row = 0; pos = {}
    for n, p in items:
        h, w = p.a.shape[:2]
        if x + w > width: x = 0; y += row + 2; row = 0
        pos[n] = (x, y); x += w + 2; row = max(row, h)
    im = Image.new('RGBA', (width, y + row + 1)); fr = {}
    for n, p in items:
        im.paste(p.img(), pos[n]); fr[n] = dict(x=pos[n][0], y=pos[n][1], w=p.a.shape[1], h=p.a.shape[0], px=int(p.pivot[0]*p.S), py=int(p.pivot[1]*p.S))
    return im, fr

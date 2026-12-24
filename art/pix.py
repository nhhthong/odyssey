"""Pixel-art toolkit: hard-edged masks lit as rounded solids, quantised to short hue-shifted ramps, with material textures."""
import math, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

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

class Part:
    def __init__(s, w, h, pivot):
        s.w, s.h, s.pivot = int(w), int(h), pivot
        s.a = np.zeros((s.h, s.w, 4), np.uint8); s.Y, s.X = np.mgrid[0:s.h, 0:s.w]
    # ---- masks
    def _m(s, f):
        im = Image.new('1', (s.w, s.h)); f(ImageDraw.Draw(im)); return np.array(im)
    def poly(s, *p): return s._m(lambda d: d.polygon(p, fill=1, outline=1))
    def ell(s, cx, cy, rx, ry): return s._m(lambda d: d.ellipse((cx-rx, cy-ry, cx+rx, cy+ry), fill=1))
    def rect(s, x, y, w, h): return s._m(lambda d: d.rectangle((x, y, x+w-1, y+h-1), fill=1))
    def line(s, *p, w=1): return s._m(lambda d: d.line(p, fill=1, width=w, joint='curve'))
    def ring(s, cx, cy, r0, r1): return s.ell(cx, cy, r1, r1) & ~s.ell(cx, cy, r0, r0)
    def limb(s, *pts):
        m = np.zeros((s.h, s.w), bool)
        for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
            n = int(max(abs(x1-x0), abs(y1-y0), 1))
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
        if ink: s.a[grow(m) & ~m & (s.a[..., 3] > 0)] = (*(int(c*.45) for c in r[0]), 255)
        d = np.minimum(edt(np.pad(m, 1))[1:-1, 1:-1], R)/R; h = blur(np.sqrt(np.maximum(0, 1-(1-d)**2))*R, .8)
        gy, gx = np.gradient(h); n = np.stack([-gx, -gy, np.ones_like(gx)*.9], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        L = (n @ LIGHT)*k + bias; X, Y = s.X, s.Y; rng = np.random.default_rng(zlib.crc32(m.tobytes()))
        if tex == 'metal': L = L + .20*np.exp(-((L-.80)/.05)**2) - .10*np.exp(-((L-.52)/.05)**2)
        elif tex == 'cloth': L = L*.75 + .15 + .20*np.sin((X + 3*np.sin(Y/11))/3.1) - .05*np.sin(Y/13)
        elif tex == 'fur':
            nz = blur(rng.random(m.shape), (2.2, .5)); nz = (nz-nz.mean())/nz.std(); L = L + .14*nz
        elif tex == 'skin':
            nz = blur(rng.random(m.shape), 1.6); nz = (nz-nz.mean())/nz.std(); L = L + .035*nz
        elif tex == 'bark':
            nz = blur(rng.random(m.shape), (4, .6)); nz = (nz-nz.mean())/nz.std(); L = L + .15*nz
        elif tex == 'scale':
            row = Y//4; q = (X + (row % 2)*3) % 6; e = (Y % 4 == 3) | ((q == 0) & (Y % 4 > 0)); L = L - .22*e + .12*((Y % 4 == 0) & (q == 2))
        elif tex == 'water': L = L*.7 + .15 + .22*np.sin((Y*1.3 + 4*np.sin(X/7) + X*.35)/3.4)
        idx = np.clip(np.digitize(L, [.12, .34, .58, .79, .945]), 0, 5)
        c = np.array(r, np.uint8)[idx]; s.a[m] = np.concatenate([c, np.full((*m.shape, 1), 255, np.uint8)], -1)[m]
    def trim(s, m, r, bias=.05): s.shade(m, r, 2, 'metal', bias)
    def engrave(s, r, *p):
        s.flat(s.line(*[(x+1, y+1) for x, y in p]), r[4], True); s.flat(s.line(*p), r[1], True)
    def rivet(s, x, y, r=GOLD):
        s.flat(s.rect(x-1, y-1, 3, 3), r[1], True); s.flat(s.rect(x-1, y-1, 2, 2), r[4], True); s.flat(s.rect(x-1, y-1, 1, 1), r[5], True)
    def glow(s, m, core, halo):
        """Emissive line: bright core with one pixel of bleed onto the surface."""
        on = s.a[..., 3] > 0; e = grow(m) & on & ~m; s.a[e, :3] = (s.a[e, :3]*.35 + np.array(halo)*.65).astype(np.uint8); s.flat(m & on, core)
    def rim(s, c, amt=.55):
        """Cool bounce light along lower-right silhouette edges."""
        on = s.a[..., 3] > 0; p = np.pad(on, 1); e = on & (~p[1:-1, 2:] | ~p[2:, 2:])
        s.a[e, :3] = (s.a[e, :3]*(1-amt) + np.array(c)*amt).astype(np.uint8)
    def outline(s, rim=None):
        if rim: s.rim(rim)
        on = s.a[..., 3] > 0; s.a[grow(on) & ~on] = (*INK, 255); return s
    def copy(s): p = Part(s.w, s.h, s.pivot); p.a = s.a.copy(); return p
    def dim(s, k=.62, c=(40, 34, 70)):
        """Far-side limb: darker and cooler, outline kept."""
        p = s.copy(); m = p.a[..., 3] > 0; p.a[m, :3] = (p.a[m, :3]*k + np.array(c)*(1-k)*.55).astype(np.uint8); return p
    def img(s): return Image.fromarray(s.a, 'RGBA')

def sway(p, n=4, amp=5, wave=26, power=1.3, pad=6):
    """n looping frames of hanging cloth: rows below the pivot slide further the lower they are."""
    out = []
    for f in range(n):
        q = Part(p.w+2*pad, p.h, (p.pivot[0]+pad, p.pivot[1])); a = np.zeros_like(q.a); a[:, pad:pad+p.w] = p.a
        for y in range(p.h):
            t = max(0, (y-p.pivot[1])/max(1, p.h-p.pivot[1]))**power; q.a[y] = np.roll(a[y], int(round(amp*t*math.sin(2*math.pi*f/n - y/wave*2))), axis=0)
        out.append(q)
    return out

def pack(parts, width=1024):
    items = sorted(parts.items(), key=lambda kv: -kv[1].h); x = y = row = 0; pos = {}
    for n, p in items:
        if x + p.w > width: x = 0; y += row + 1; row = 0
        pos[n] = (x, y); x += p.w + 1; row = max(row, p.h)
    im = Image.new('RGBA', (width, y + row + 1)); fr = {}
    for n, p in items:
        im.paste(p.img(), pos[n]); fr[n] = dict(x=pos[n][0], y=pos[n][1], w=p.w, h=p.h, px=int(p.pivot[0]), py=int(p.pivot[1]))
    return im, fr

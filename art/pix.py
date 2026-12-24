"""Small pixel-art toolkit: hard-edged masks, banded top-left shading, one-pixel outline."""
import math
import numpy as np
from PIL import Image, ImageDraw

INK = (14, 10, 16)

def hexc(s): return tuple(int(s[i:i+2], 16) for i in (0, 2, 4))
def ramp(s): return [hexc(x) for x in s.split()]   # dark -> light, 4 steps

GOLD = ramp('70370f 91501a cf8c2c fcc758')
RED = ramp('5c1610 821a16 cc3621 e8603a')
BONE = ramp('8f7f78 c8b6ac e6ddd3 ffffff')

def dist(m, cap=12):
    d = np.zeros(m.shape, float); cur = m.copy()
    for _ in range(cap):
        if not cur.any(): break
        d += cur
        p = np.pad(cur, 1)
        cur = cur & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return d

class Part:
    def __init__(s, w, h, pivot):
        s.w, s.h, s.pivot = int(w), int(h), pivot
        s.a = np.zeros((h, w, 4), np.uint8)
    def _m(s, f):
        im = Image.new('1', (s.w, s.h)); f(ImageDraw.Draw(im)); return np.array(im)
    def poly(s, *p): return s._m(lambda d: d.polygon(p, fill=1, outline=1))
    def ell(s, cx, cy, rx, ry): return s._m(lambda d: d.ellipse((cx-rx, cy-ry, cx+rx, cy+ry), fill=1))
    def rect(s, x, y, w, h): return s._m(lambda d: d.rectangle((x, y, x+w-1, y+h-1), fill=1))
    def line(s, *p, w=1): return s._m(lambda d: d.line(p, fill=1, width=w, joint='curve'))
    def limb(s, pts):
        """pts: (x, y, radius) joined into a tapered limb."""
        m = np.zeros((s.h, s.w), bool)
        for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
            n = int(max(abs(x1-x0), abs(y1-y0), 1))
            for i in range(n+1):
                t = i/n; m |= s.ell(x0+(x1-x0)*t, y0+(y1-y0)*t, r0+(r1-r0)*t, r0+(r1-r0)*t)
        return m
    def flat(s, m, c): s.a[m] = (*c, 255)
    def shade(s, m, r, k=5, ink=True, bias=0.0):
        """Banded shading, light from the top left. ink draws a dark seam around the shape."""
        if ink:
            p = np.pad(m, 1); d = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            on = s.a[..., 3] > 0
            s.a[d & ~m & on] = (*INK, 255)
        D = np.pad(dist(m, k), 2)
        g = D[4:, 4:] - D[:-4, :-4] + .5*(D[4:, 2:-2] - D[:-4, 2:-2])
        v = g/(k*1.1) + bias
        idx = np.digitize(v, [-.45, -.12, .5])
        for i in range(4): s.a[m & (idx == i)] = (*r[i], 255)
    def outline(s):
        on = s.a[..., 3] > 0; p = np.pad(on, 1)
        d = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
        s.a[d & ~on] = (*INK, 255); return s
    def img(s): return Image.fromarray(s.a, 'RGBA')

def pack(parts, width=512):
    items = sorted(parts.items(), key=lambda kv: -kv[1].h)
    x = y = row = 0; pos = {}
    for n, p in items:
        if x + p.w > width: x = 0; y += row + 1; row = 0
        pos[n] = (x, y); x += p.w + 1; row = max(row, p.h)
    im = Image.new('RGBA', (width, y + row + 1)); fr = {}
    for n, p in items:
        im.paste(p.img(), pos[n])
        fr[n] = dict(x=pos[n][0], y=pos[n][1], w=int(p.w), h=int(p.h), px=int(p.pivot[0]), py=int(p.pivot[1]))
    return im, fr
